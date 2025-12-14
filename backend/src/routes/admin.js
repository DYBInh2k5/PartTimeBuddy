const express = require('express');
const User = require('../models/User');
const Job = require('../models/Job');
const auth = require('../middleware/auth');
const adminAuth = require('../middleware/adminAuth');
const queueService = require('../services/queueService');
const cacheService = require('../services/cacheService');
const aiService = require('../services/aiService');

const router = express.Router();

// Admin authentication middleware
router.use(auth);
router.use(adminAuth);

/**
 * @swagger
 * /api/admin/dashboard:
 *   get:
 *     summary: Get admin dashboard statistics
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Dashboard statistics
 */
router.get('/dashboard', async (req, res) => {
  try {
    const now = new Date();
    const lastMonth = new Date(now.getFullYear(), now.getMonth() - 1, now.getDate());
    const lastWeek = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

    // User statistics
    const totalUsers = await User.countDocuments();
    const totalStudents = await User.countDocuments({ role: 'student' });
    const totalEmployers = await User.countDocuments({ role: 'employer' });
    const newUsersThisMonth = await User.countDocuments({ 
      createdAt: { $gte: lastMonth } 
    });
    const activeUsersThisWeek = await User.countDocuments({
      lastLogin: { $gte: lastWeek }
    });

    // Job statistics
    const totalJobs = await Job.countDocuments();
    const activeJobs = await Job.countDocuments({ status: 'active' });
    const newJobsThisMonth = await Job.countDocuments({
      createdAt: { $gte: lastMonth }
    });

    // Application statistics
    const totalApplications = await Job.aggregate([
      { $unwind: '$applications' },
      { $count: 'total' }
    ]);

    const pendingApplications = await Job.aggregate([
      { $unwind: '$applications' },
      { $match: { 'applications.status': 'pending' } },
      { $count: 'total' }
    ]);

    // Queue statistics
    const queueStats = await queueService.getQueueStats();

    // Top categories
    const topCategories = await Job.aggregate([
      { $group: { _id: '$category', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 5 }
    ]);

    // Top locations
    const topLocations = await Job.aggregate([
      { $group: { _id: '$location.city', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 5 }
    ]);

    res.json({
      users: {
        total: totalUsers,
        students: totalStudents,
        employers: totalEmployers,
        newThisMonth: newUsersThisMonth,
        activeThisWeek: activeUsersThisWeek
      },
      jobs: {
        total: totalJobs,
        active: activeJobs,
        newThisMonth: newJobsThisMonth
      },
      applications: {
        total: totalApplications[0]?.total || 0,
        pending: pendingApplications[0]?.total || 0
      },
      queues: queueStats,
      trends: {
        topCategories,
        topLocations
      }
    });
  } catch (error) {
    console.error('Admin dashboard error:', error);
    res.status(500).json({ error: 'Lỗi server' });
  }
});

/**
 * @swagger
 * /api/admin/users:
 *   get:
 *     summary: Get all users with pagination
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
 */
router.get('/users', async (req, res) => {
  try {
    const {
      page = 1,
      limit = 20,
      role,
      search,
      sortBy = 'createdAt',
      sortOrder = 'desc'
    } = req.query;

    const filter = {};
    if (role) filter.role = role;
    if (search) {
      filter.$or = [
        { 'profile.fullName': new RegExp(search, 'i') },
        { email: new RegExp(search, 'i') }
      ];
    }

    const users = await User.find(filter)
      .select('-password')
      .sort({ [sortBy]: sortOrder === 'desc' ? -1 : 1 })
      .limit(Number(limit))
      .skip((Number(page) - 1) * Number(limit));

    const total = await User.countDocuments(filter);

    res.json({
      users,
      pagination: {
        page: Number(page),
        limit: Number(limit),
        total,
        pages: Math.ceil(total / Number(limit))
      }
    });
  } catch (error) {
    console.error('Admin get users error:', error);
    res.status(500).json({ error: 'Lỗi server' });
  }
});

/**
 * @swagger
 * /api/admin/users/{id}/toggle-status:
 *   put:
 *     summary: Toggle user active status
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
 */
router.put('/users/:id/toggle-status', async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ error: 'Không tìm thấy user' });
    }

    user.isActive = !user.isActive;
    await user.save();

    // Invalidate user cache
    await cacheService.invalidateUserCache(user._id);

    res.json({
      message: `User đã được ${user.isActive ? 'kích hoạt' : 'vô hiệu hóa'}`,
      user: { id: user._id, isActive: user.isActive }
    });
  } catch (error) {
    console.error('Toggle user status error:', error);
    res.status(500).json({ error: 'Lỗi server' });
  }
});

/**
 * @swagger
 * /api/admin/jobs:
 *   get:
 *     summary: Get all jobs with pagination
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
 */
router.get('/jobs', async (req, res) => {
  try {
    const {
      page = 1,
      limit = 20,
      status,
      category,
      search,
      sortBy = 'createdAt',
      sortOrder = 'desc'
    } = req.query;

    const filter = {};
    if (status) filter.status = status;
    if (category) filter.category = category;
    if (search) {
      filter.$or = [
        { title: new RegExp(search, 'i') },
        { description: new RegExp(search, 'i') }
      ];
    }

    const jobs = await Job.find(filter)
      .populate('employer', 'profile.fullName employerProfile.companyName')
      .sort({ [sortBy]: sortOrder === 'desc' ? -1 : 1 })
      .limit(Number(limit))
      .skip((Number(page) - 1) * Number(limit));

    const total = await Job.countDocuments(filter);

    res.json({
      jobs,
      pagination: {
        page: Number(page),
        limit: Number(limit),
        total,
        pages: Math.ceil(total / Number(limit))
      }
    });
  } catch (error) {
    console.error('Admin get jobs error:', error);
    res.status(500).json({ error: 'Lỗi server' });
  }
});

/**
 * @swagger
 * /api/admin/jobs/{id}/toggle-status:
 *   put:
 *     summary: Toggle job status
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
 */
router.put('/jobs/:id/toggle-status', async (req, res) => {
  try {
    const { status } = req.body;
    const validStatuses = ['active', 'paused', 'closed', 'expired'];
    
    if (!validStatuses.includes(status)) {
      return res.status(400).json({ error: 'Status không hợp lệ' });
    }

    const job = await Job.findById(req.params.id);
    if (!job) {
      return res.status(404).json({ error: 'Không tìm thấy job' });
    }

    job.status = status;
    await job.save();

    // Invalidate job cache
    await cacheService.invalidateJobCache();

    res.json({
      message: `Job đã được cập nhật status thành ${status}`,
      job: { id: job._id, status: job.status }
    });
  } catch (error) {
    console.error('Toggle job status error:', error);
    res.status(500).json({ error: 'Lỗi server' });
  }
});

/**
 * @swagger
 * /api/admin/analytics/trends:
 *   get:
 *     summary: Get job trends and analytics
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
 */
router.get('/analytics/trends', async (req, res) => {
  try {
    const trends = await aiService.predictJobTrends();
    res.json(trends);
  } catch (error) {
    console.error('Get trends error:', error);
    res.status(500).json({ error: 'Lỗi server' });
  }
});

/**
 * @swagger
 * /api/admin/system/queues:
 *   get:
 *     summary: Get queue statistics
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
 */
router.get('/system/queues', async (req, res) => {
  try {
    const stats = await queueService.getQueueStats();
    res.json(stats);
  } catch (error) {
    console.error('Get queue stats error:', error);
    res.status(500).json({ error: 'Lỗi server' });
  }
});

/**
 * @swagger
 * /api/admin/system/cache/clear:
 *   post:
 *     summary: Clear cache
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
 */
router.post('/system/cache/clear', async (req, res) => {
  try {
    const { pattern } = req.body;
    
    if (pattern) {
      await cacheService.clearPattern(pattern);
    } else {
      await cacheService.clearPattern('*');
    }

    res.json({ message: 'Cache đã được xóa thành công' });
  } catch (error) {
    console.error('Clear cache error:', error);
    res.status(500).json({ error: 'Lỗi server' });
  }
});

/**
 * @swagger
 * /api/admin/notifications/broadcast:
 *   post:
 *     summary: Send broadcast notification
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
 */
router.post('/notifications/broadcast', async (req, res) => {
  try {
    const { title, body, targetRole, targetUsers } = req.body;

    if (!title || !body) {
      return res.status(400).json({ error: 'Title và body là bắt buộc' });
    }

    let userIds = [];

    if (targetUsers && targetUsers.length > 0) {
      userIds = targetUsers;
    } else if (targetRole) {
      const users = await User.find({ role: targetRole, isActive: true }).select('_id');
      userIds = users.map(user => user._id);
    } else {
      const users = await User.find({ isActive: true }).select('_id');
      userIds = users.map(user => user._id);
    }

    // Queue broadcast notification
    await queueService.addNotificationJob('send-bulk-notification', {
      userIds,
      title,
      body,
      type: 'system'
    });

    res.json({
      message: 'Broadcast notification đã được gửi',
      targetCount: userIds.length
    });
  } catch (error) {
    console.error('Broadcast notification error:', error);
    res.status(500).json({ error: 'Lỗi server' });
  }
});

/**
 * @swagger
 * /api/admin/reports/export:
 *   get:
 *     summary: Export data reports
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
 */
router.get('/reports/export', async (req, res) => {
  try {
    const { type, format = 'json', startDate, endDate } = req.query;

    const dateFilter = {};
    if (startDate) dateFilter.$gte = new Date(startDate);
    if (endDate) dateFilter.$lte = new Date(endDate);

    let data = {};

    switch (type) {
      case 'users':
        data.users = await User.find(
          dateFilter.createdAt ? { createdAt: dateFilter } : {}
        ).select('-password');
        break;
      
      case 'jobs':
        data.jobs = await Job.find(
          dateFilter.createdAt ? { createdAt: dateFilter } : {}
        ).populate('employer', 'profile.fullName employerProfile.companyName');
        break;
      
      case 'applications':
        data.applications = await Job.aggregate([
          { $unwind: '$applications' },
          ...(Object.keys(dateFilter).length > 0 ? [
            { $match: { 'applications.appliedAt': dateFilter } }
          ] : []),
          {
            $lookup: {
              from: 'users',
              localField: 'applications.applicant',
              foreignField: '_id',
              as: 'applicant'
            }
          },
          {
            $lookup: {
              from: 'users',
              localField: 'employer',
              foreignField: '_id',
              as: 'employer'
            }
          }
        ]);
        break;
      
      default:
        return res.status(400).json({ error: 'Type không hợp lệ' });
    }

    if (format === 'csv') {
      // Convert to CSV format (simplified)
      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', `attachment; filename="${type}-export.csv"`);
      // Implement CSV conversion logic here
      res.send('CSV export not implemented yet');
    } else {
      res.json(data);
    }
  } catch (error) {
    console.error('Export report error:', error);
    res.status(500).json({ error: 'Lỗi server' });
  }
});

module.exports = router;