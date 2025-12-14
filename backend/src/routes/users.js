const express = require('express');
const multer = require('multer');
const Joi = require('joi');
const User = require('../models/User');
const Job = require('../models/Job');
const auth = require('../middleware/auth');

const router = express.Router();

// Multer config cho upload avatar
const storage = multer.memoryStorage();
const upload = multer({ 
  storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB
  fileFilter: (req, file, cb) => {
    if (file.mimetype.startsWith('image/')) {
      cb(null, true);
    } else {
      cb(new Error('Chỉ chấp nhận file hình ảnh'), false);
    }
  }
});

// Validation schemas
const updateProfileSchema = Joi.object({
  profile: Joi.object({
    fullName: Joi.string().optional(),
    phone: Joi.string().optional(),
    dateOfBirth: Joi.date().optional(),
    gender: Joi.string().valid('male', 'female', 'other').optional(),
    address: Joi.object({
      street: Joi.string().optional(),
      city: Joi.string().optional(),
      district: Joi.string().optional(),
      coordinates: Joi.object({
        lat: Joi.number().optional(),
        lng: Joi.number().optional()
      }).optional()
    }).optional()
  }).optional(),
  studentProfile: Joi.object({
    university: Joi.string().optional(),
    major: Joi.string().optional(),
    year: Joi.number().optional(),
    skills: Joi.array().items(Joi.string()).optional(),
    availability: Joi.object().optional(),
    cv: Joi.object({
      education: Joi.array().items(Joi.string()).optional(),
      experience: Joi.array().items(Joi.string()).optional(),
      achievements: Joi.array().items(Joi.string()).optional()
    }).optional()
  }).optional(),
  employerProfile: Joi.object({
    companyName: Joi.string().optional(),
    companySize: Joi.string().optional(),
    industry: Joi.string().optional(),
    description: Joi.string().optional(),
    website: Joi.string().optional()
  }).optional()
});

// Cập nhật profile
router.put('/profile', auth, async (req, res) => {
  try {
    const { error } = updateProfileSchema.validate(req.body);
    if (error) {
      return res.status(400).json({ error: error.details[0].message });
    }

    const user = await User.findById(req.user.userId);
    if (!user) {
      return res.status(404).json({ error: 'Không tìm thấy user' });
    }

    // Cập nhật thông tin
    Object.keys(req.body).forEach(key => {
      if (req.body[key] && typeof req.body[key] === 'object') {
        user[key] = { ...user[key], ...req.body[key] };
      } else {
        user[key] = req.body[key];
      }
    });

    await user.save();

    res.json({
      message: 'Cập nhật profile thành công',
      user: user.toObject({ transform: (doc, ret) => { delete ret.password; return ret; } })
    });
  } catch (error) {
    console.error('Update profile error:', error);
    res.status(500).json({ error: 'Lỗi server' });
  }
});

// Upload avatar
router.post('/avatar', auth, upload.single('avatar'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'Không có file được upload' });
    }

    // Trong thực tế, bạn sẽ upload lên cloud storage (AWS S3, Cloudinary, etc.)
    // Ở đây chỉ mock response
    const avatarUrl = `https://api.example.com/avatars/${req.user.userId}.jpg`;

    const user = await User.findById(req.user.userId);
    user.profile.avatar = avatarUrl;
    await user.save();

    res.json({
      message: 'Upload avatar thành công',
      avatarUrl
    });
  } catch (error) {
    console.error('Upload avatar error:', error);
    res.status(500).json({ error: 'Lỗi server' });
  }
});

// Lấy danh sách đơn ứng tuyển (cho student)
router.get('/applications', auth, async (req, res) => {
  try {
    if (req.user.role !== 'student') {
      return res.status(403).json({ error: 'Chỉ sinh viên mới có thể xem đơn ứng tuyển' });
    }

    const jobs = await Job.find({
      'applications.applicant': req.user.userId
    })
    .populate('employer', 'profile.fullName employerProfile.companyName')
    .select('title location salary applications createdAt');

    const applications = jobs.map(job => {
      const application = job.applications.find(
        app => app.applicant.toString() === req.user.userId
      );
      
      return {
        jobId: job._id,
        jobTitle: job.title,
        employer: job.employer,
        location: job.location,
        salary: job.salary,
        applicationStatus: application.status,
        appliedAt: application.appliedAt,
        message: application.message
      };
    });

    res.json({ applications });
  } catch (error) {
    console.error('Get applications error:', error);
    res.status(500).json({ error: 'Lỗi server' });
  }
});

// Lấy danh sách ứng viên (cho employer)
router.get('/applicants', auth, async (req, res) => {
  try {
    if (req.user.role !== 'employer') {
      return res.status(403).json({ error: 'Chỉ nhà tuyển dụng mới có thể xem ứng viên' });
    }

    const jobs = await Job.find({ employer: req.user.userId })
      .populate('applications.applicant', 'profile studentProfile ratings');

    const applicants = [];
    jobs.forEach(job => {
      job.applications.forEach(application => {
        applicants.push({
          jobId: job._id,
          jobTitle: job.title,
          applicant: application.applicant,
          status: application.status,
          appliedAt: application.appliedAt,
          message: application.message
        });
      });
    });

    res.json({ applicants });
  } catch (error) {
    console.error('Get applicants error:', error);
    res.status(500).json({ error: 'Lỗi server' });
  }
});

// Đánh giá user
router.post('/:userId/rate', auth, async (req, res) => {
  try {
    const { rating, comment } = req.body;
    
    if (!rating || rating < 1 || rating > 5) {
      return res.status(400).json({ error: 'Rating phải từ 1 đến 5' });
    }

    const targetUser = await User.findById(req.params.userId);
    if (!targetUser) {
      return res.status(404).json({ error: 'Không tìm thấy user' });
    }

    // Kiểm tra đã đánh giá chưa
    const existingReview = targetUser.ratings.reviews.find(
      review => review.reviewer.toString() === req.user.userId
    );

    if (existingReview) {
      return res.status(400).json({ error: 'Bạn đã đánh giá user này rồi' });
    }

    // Thêm đánh giá mới
    targetUser.ratings.reviews.push({
      rating,
      comment,
      reviewer: req.user.userId
    });

    // Cập nhật rating trung bình
    const totalRating = targetUser.ratings.reviews.reduce((sum, review) => sum + review.rating, 0);
    targetUser.ratings.average = totalRating / targetUser.ratings.reviews.length;
    targetUser.ratings.count = targetUser.ratings.reviews.length;

    await targetUser.save();

    res.json({ message: 'Đánh giá thành công' });
  } catch (error) {
    console.error('Rate user error:', error);
    res.status(500).json({ error: 'Lỗi server' });
  }
});

// Cập nhật gamification points (cho student)
router.post('/gamification/complete-job', auth, async (req, res) => {
  try {
    if (req.user.role !== 'student') {
      return res.status(403).json({ error: 'Chỉ sinh viên mới có gamification' });
    }

    const user = await User.findById(req.user.userId);
    
    // Cộng điểm và cập nhật thống kê
    user.studentProfile.gamification.points += 100;
    user.studentProfile.gamification.completedJobs += 1;
    
    // Cập nhật level dựa trên điểm
    const newLevel = Math.floor(user.studentProfile.gamification.points / 500) + 1;
    if (newLevel > user.studentProfile.gamification.level) {
      user.studentProfile.gamification.level = newLevel;
      user.studentProfile.gamification.badges.push(`Level ${newLevel}`);
    }

    await user.save();

    res.json({
      message: 'Cập nhật gamification thành công',
      gamification: user.studentProfile.gamification
    });
  } catch (error) {
    console.error('Update gamification error:', error);
    res.status(500).json({ error: 'Lỗi server' });
  }
});

module.exports = router;