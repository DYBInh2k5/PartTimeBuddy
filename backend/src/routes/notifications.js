const express = require('express');
const admin = require('firebase-admin');
const User = require('../models/User');
const auth = require('../middleware/auth');

const router = express.Router();

// Initialize Firebase Admin (nếu chưa được khởi tạo)
if (!admin.apps.length && process.env.FIREBASE_PROJECT_ID) {
  try {
    admin.initializeApp({
      credential: admin.credential.cert({
        projectId: process.env.FIREBASE_PROJECT_ID,
        privateKey: process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, '\n'),
        clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
      }),
    });
    console.log('✅ Firebase Admin initialized');
  } catch (error) {
    console.log('⚠️  Firebase admin initialization skipped:', error.message);
  }
} else {
  console.log('⚠️  Firebase configuration not found, push notifications disabled');
}

// Model cho Notification
const mongoose = require('mongoose');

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
    enum: ['job_match', 'application_update', 'new_applicant', 'system'],
    required: true
  },
  data: {
    jobId: String,
    applicationId: String,
    userId: String
  },
  read: {
    type: Boolean,
    default: false
  },
  readAt: Date
}, {
  timestamps: true
});

const Notification = mongoose.model('Notification', notificationSchema);

// Lấy danh sách thông báo
router.get('/', auth, async (req, res) => {
  try {
    const { page = 1, limit = 20 } = req.query;
    
    const notifications = await Notification.find({ recipient: req.user.userId })
      .sort({ createdAt: -1 })
      .limit(Number(limit))
      .skip((Number(page) - 1) * Number(limit));

    const unreadCount = await Notification.countDocuments({
      recipient: req.user.userId,
      read: false
    });

    res.json({
      notifications,
      unreadCount,
      pagination: {
        page: Number(page),
        limit: Number(limit)
      }
    });
  } catch (error) {
    console.error('Get notifications error:', error);
    res.status(500).json({ error: 'Lỗi server' });
  }
});

// Đánh dấu thông báo đã đọc
router.put('/:id/read', auth, async (req, res) => {
  try {
    const notification = await Notification.findOne({
      _id: req.params.id,
      recipient: req.user.userId
    });

    if (!notification) {
      return res.status(404).json({ error: 'Không tìm thấy thông báo' });
    }

    notification.read = true;
    notification.readAt = new Date();
    await notification.save();

    res.json({ message: 'Đánh dấu đã đọc thành công' });
  } catch (error) {
    console.error('Mark notification read error:', error);
    res.status(500).json({ error: 'Lỗi server' });
  }
});

// Đánh dấu tất cả thông báo đã đọc
router.put('/read-all', auth, async (req, res) => {
  try {
    await Notification.updateMany(
      { recipient: req.user.userId, read: false },
      { read: true, readAt: new Date() }
    );

    res.json({ message: 'Đánh dấu tất cả đã đọc thành công' });
  } catch (error) {
    console.error('Mark all notifications read error:', error);
    res.status(500).json({ error: 'Lỗi server' });
  }
});

// Cập nhật FCM token
router.post('/fcm-token', auth, async (req, res) => {
  try {
    const { token } = req.body;
    
    if (!token) {
      return res.status(400).json({ error: 'FCM token là bắt buộc' });
    }

    await User.findByIdAndUpdate(req.user.userId, { fcmToken: token });

    res.json({ message: 'Cập nhật FCM token thành công' });
  } catch (error) {
    console.error('Update FCM token error:', error);
    res.status(500).json({ error: 'Lỗi server' });
  }
});

// Utility functions để gửi notification
const createNotification = async (recipientId, title, body, type, data = {}) => {
  try {
    const notification = new Notification({
      recipient: recipientId,
      title,
      body,
      type,
      data
    });
    
    await notification.save();
    
    // Gửi push notification
    await sendPushNotification(recipientId, title, body, data);
    
    return notification;
  } catch (error) {
    console.error('Create notification error:', error);
  }
};

const sendPushNotification = async (userId, title, body, data = {}) => {
  try {
    const user = await User.findById(userId);
    
    if (!user || !user.fcmToken) {
      return;
    }

    const message = {
      notification: {
        title,
        body
      },
      data: {
        ...data,
        click_action: 'FLUTTER_NOTIFICATION_CLICK'
      },
      token: user.fcmToken
    };

    await admin.messaging().send(message);
  } catch (error) {
    console.error('Send push notification error:', error);
    // Nếu token không hợp lệ, xóa khỏi database
    if (error.code === 'messaging/registration-token-not-registered') {
      await User.findByIdAndUpdate(userId, { $unset: { fcmToken: 1 } });
    }
  }
};

// Gửi thông báo việc làm phù hợp
const notifyJobMatch = async (studentId, job) => {
  const title = 'Việc làm phù hợp!';
  const body = `Có việc làm "${job.title}" phù hợp với bạn tại ${job.location.city}`;
  
  await createNotification(studentId, title, body, 'job_match', {
    jobId: job._id.toString()
  });
};

// Gửi thông báo cập nhật đơn ứng tuyển
const notifyApplicationUpdate = async (studentId, job, status) => {
  const statusText = {
    accepted: 'được chấp nhận',
    rejected: 'bị từ chối'
  };
  
  const title = 'Cập nhật đơn ứng tuyển';
  const body = `Đơn ứng tuyển "${job.title}" của bạn đã ${statusText[status]}`;
  
  await createNotification(studentId, title, body, 'application_update', {
    jobId: job._id.toString()
  });
};

// Gửi thông báo có ứng viên mới
const notifyNewApplicant = async (employerId, job, student) => {
  const title = 'Ứng viên mới!';
  const body = `${student.profile.fullName} đã ứng tuyển vào "${job.title}"`;
  
  await createNotification(employerId, title, body, 'new_applicant', {
    jobId: job._id.toString(),
    userId: student._id.toString()
  });
};

// Export utility functions
router.notifyJobMatch = notifyJobMatch;
router.notifyApplicationUpdate = notifyApplicationUpdate;
router.notifyNewApplicant = notifyNewApplicant;

module.exports = router;