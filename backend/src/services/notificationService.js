const admin = require('firebase-admin');
const User = require('../models/User');
const mongoose = require('mongoose');

// Notification model
const notificationSchema = new mongoose.Schema({
  recipient: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  title: {
    type: String,
    required: true
  },
  body: {
    type: String,
    required: true
  },
  type: {
    type: String,
    enum: ['job_match', 'application_update', 'new_applicant', 'system', 'reminder'],
    required: true
  },
  data: {
    jobId: String,
    applicationId: String,
    userId: String,
    url: String
  },
  read: {
    type: Boolean,
    default: false
  },
  readAt: Date,
  priority: {
    type: String,
    enum: ['low', 'medium', 'high'],
    default: 'medium'
  }
}, {
  timestamps: true
});

const Notification = mongoose.model('Notification', notificationSchema);

class NotificationService {
  constructor() {
    this.initFirebase();
  }

  initFirebase() {
    if (!admin.apps.length && process.env.FIREBASE_PROJECT_ID) {
      try {
        admin.initializeApp({
          credential: admin.credential.cert({
            projectId: process.env.FIREBASE_PROJECT_ID,
            privateKey: process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, '\n'),
            clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
          }),
        });
        console.log('✅ Firebase Admin initialized for notifications');
      } catch (error) {
        console.error('❌ Firebase Admin initialization error:', error);
      }
    } else {
      console.log('⚠️  Firebase configuration not found, push notifications disabled');
    }
  }

  async createNotification(recipientId, title, body, type, data = {}, priority = 'medium') {
    try {
      const notification = new Notification({
        recipient: recipientId,
        title,
        body,
        type,
        data,
        priority
      });
      
      await notification.save();
      
      // Send push notification
      await this.sendPushNotification(recipientId, title, body, data);
      
      return notification;
    } catch (error) {
      console.error('Create notification error:', error);
      throw error;
    }
  }

  async sendPushNotification(userId, title, body, data = {}) {
    try {
      const user = await User.findById(userId);
      
      if (!user || !user.fcmToken) {
        console.log('No FCM token found for user:', userId);
        return;
      }

      const message = {
        notification: {
          title,
          body
        },
        data: {
          ...data,
          type: data.type || 'general',
          click_action: 'FLUTTER_NOTIFICATION_CLICK'
        },
        token: user.fcmToken,
        android: {
          notification: {
            icon: 'ic_notification',
            color: '#2196F3',
            sound: 'default'
          }
        },
        apns: {
          payload: {
            aps: {
              sound: 'default',
              badge: await this.getUnreadCount(userId)
            }
          }
        }
      };

      const response = await admin.messaging().send(message);
      console.log('Push notification sent successfully:', response);
      return response;
    } catch (error) {
      console.error('Send push notification error:', error);
      
      // Handle invalid tokens
      if (error.code === 'messaging/registration-token-not-registered' ||
          error.code === 'messaging/invalid-registration-token') {
        await User.findByIdAndUpdate(userId, { $unset: { fcmToken: 1 } });
        console.log('Removed invalid FCM token for user:', userId);
      }
      
      throw error;
    }
  }

  async sendBulkNotifications(userIds, title, body, type, data = {}) {
    try {
      const users = await User.find({ 
        _id: { $in: userIds },
        fcmToken: { $exists: true, $ne: null }
      });

      if (users.length === 0) {
        console.log('No users with FCM tokens found');
        return;
      }

      // Create notifications in database
      const notifications = userIds.map(userId => ({
        recipient: userId,
        title,
        body,
        type,
        data
      }));
      
      await Notification.insertMany(notifications);

      // Send push notifications
      const tokens = users.map(user => user.fcmToken);
      const message = {
        notification: { title, body },
        data: {
          ...data,
          type: type || 'general',
          click_action: 'FLUTTER_NOTIFICATION_CLICK'
        },
        tokens
      };

      const response = await admin.messaging().sendMulticast(message);
      console.log(`Bulk notifications sent: ${response.successCount}/${tokens.length}`);

      // Handle failed tokens
      if (response.failureCount > 0) {
        const failedTokens = [];
        response.responses.forEach((resp, idx) => {
          if (!resp.success) {
            failedTokens.push(tokens[idx]);
          }
        });
        
        // Remove invalid tokens
        await User.updateMany(
          { fcmToken: { $in: failedTokens } },
          { $unset: { fcmToken: 1 } }
        );
      }

      return response;
    } catch (error) {
      console.error('Send bulk notifications error:', error);
      throw error;
    }
  }

  async getUnreadCount(userId) {
    try {
      return await Notification.countDocuments({
        recipient: userId,
        read: false
      });
    } catch (error) {
      console.error('Get unread count error:', error);
      return 0;
    }
  }

  async markAsRead(notificationId, userId) {
    try {
      const notification = await Notification.findOneAndUpdate(
        { _id: notificationId, recipient: userId },
        { read: true, readAt: new Date() },
        { new: true }
      );
      
      return notification;
    } catch (error) {
      console.error('Mark as read error:', error);
      throw error;
    }
  }

  async markAllAsRead(userId) {
    try {
      await Notification.updateMany(
        { recipient: userId, read: false },
        { read: true, readAt: new Date() }
      );
      
      return true;
    } catch (error) {
      console.error('Mark all as read error:', error);
      throw error;
    }
  }

  async getNotifications(userId, page = 1, limit = 20) {
    try {
      const notifications = await Notification.find({ recipient: userId })
        .sort({ createdAt: -1 })
        .limit(limit)
        .skip((page - 1) * limit)
        .lean();

      const total = await Notification.countDocuments({ recipient: userId });
      const unreadCount = await this.getUnreadCount(userId);

      return {
        notifications,
        pagination: {
          page,
          limit,
          total,
          pages: Math.ceil(total / limit)
        },
        unreadCount
      };
    } catch (error) {
      console.error('Get notifications error:', error);
      throw error;
    }
  }

  // Specific notification types
  async notifyJobMatch(studentId, job) {
    const title = '🎯 Việc làm phù hợp!';
    const body = `Có việc làm "${job.title}" phù hợp với bạn tại ${job.location.city}`;
    
    await this.createNotification(studentId, title, body, 'job_match', {
      jobId: job._id.toString(),
      url: `/jobs/${job._id}`
    }, 'high');
  }

  async notifyApplicationUpdate(studentId, job, status) {
    const statusText = {
      accepted: '✅ được chấp nhận',
      rejected: '❌ bị từ chối',
      pending: '⏳ đang xem xét'
    };
    
    const title = 'Cập nhật đơn ứng tuyển';
    const body = `Đơn ứng tuyển "${job.title}" của bạn đã ${statusText[status]}`;
    const priority = status === 'accepted' ? 'high' : 'medium';
    
    await this.createNotification(studentId, title, body, 'application_update', {
      jobId: job._id.toString(),
      status,
      url: `/jobs/${job._id}`
    }, priority);
  }

  async notifyNewApplicant(employerId, job, student) {
    const title = '👤 Ứng viên mới!';
    const body = `${student.profile.fullName} đã ứng tuyển vào "${job.title}"`;
    
    await this.createNotification(employerId, title, body, 'new_applicant', {
      jobId: job._id.toString(),
      userId: student._id.toString(),
      url: `/jobs/${job._id}/applicants`
    }, 'high');
  }

  async notifyJobDeadline(studentId, job, daysLeft) {
    const title = '⏰ Sắp hết hạn ứng tuyển!';
    const body = `Việc làm "${job.title}" sẽ hết hạn ứng tuyển trong ${daysLeft} ngày`;
    
    await this.createNotification(studentId, title, body, 'reminder', {
      jobId: job._id.toString(),
      daysLeft,
      url: `/jobs/${job._id}`
    }, 'medium');
  }

  async notifySystemMaintenance(userIds, startTime, duration) {
    const title = '🔧 Bảo trì hệ thống';
    const body = `Hệ thống sẽ bảo trì từ ${startTime} trong ${duration} phút`;
    
    await this.sendBulkNotifications(userIds, title, body, 'system', {
      startTime,
      duration,
      type: 'maintenance'
    });
  }

  async notifyNewFeature(userIds, featureName, description) {
    const title = '🎉 Tính năng mới!';
    const body = `${featureName}: ${description}`;
    
    await this.sendBulkNotifications(userIds, title, body, 'system', {
      featureName,
      type: 'new_feature'
    });
  }

  // Cleanup old notifications
  async cleanupOldNotifications(daysOld = 30) {
    try {
      const cutoffDate = new Date();
      cutoffDate.setDate(cutoffDate.getDate() - daysOld);
      
      const result = await Notification.deleteMany({
        createdAt: { $lt: cutoffDate },
        read: true
      });
      
      console.log(`Cleaned up ${result.deletedCount} old notifications`);
      return result.deletedCount;
    } catch (error) {
      console.error('Cleanup notifications error:', error);
      throw error;
    }
  }
}

module.exports = new NotificationService();