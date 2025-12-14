const express = require('express');
const Joi = require('joi');
const Job = require('../models/Job');
const User = require('../models/User');
const auth = require('../middleware/auth');

const router = express.Router();

// Validation schema cho tạo job
const createJobSchema = Joi.object({
  title: Joi.string().required(),
  description: Joi.string().required(),
  category: Joi.string().valid('food-service', 'retail', 'tutoring', 'delivery', 'office-work', 'event-staff', 'other').required(),
  location: Joi.object({
    address: Joi.string().required(),
    city: Joi.string().required(),
    district: Joi.string().optional(),
    coordinates: Joi.object({
      lat: Joi.number().required(),
      lng: Joi.number().required()
    }).required()
  }).required(),
  salary: Joi.object({
    type: Joi.string().valid('hourly', 'daily', 'fixed').required(),
    amount: Joi.number().required()
  }).required(),
  workingHours: Joi.object({
    type: Joi.string().valid('flexible', 'fixed').required(),
    totalHoursPerWeek: Joi.number().optional()
  }).required(),
  requirements: Joi.object({
    skills: Joi.array().items(Joi.string()).optional(),
    experience: Joi.string().optional(),
    education: Joi.string().optional()
  }).optional(),
  applicationDeadline: Joi.date().optional(),
  startDate: Joi.date().optional()
});

// Tạo job mới (chỉ employer)
router.post('/', auth, async (req, res) => {
  try {
    // Kiểm tra role
    if (req.user.role !== 'employer') {
      return res.status(403).json({ error: 'Chỉ nhà tuyển dụng mới có thể tạo việc làm' });
    }

    const { error } = createJobSchema.validate(req.body);
    if (error) {
      return res.status(400).json({ error: error.details[0].message });
    }

    const job = new Job({
      ...req.body,
      employer: req.user.userId
    });

    await job.save();
    await job.populate('employer', 'profile.fullName employerProfile.companyName');

    res.status(201).json({
      message: 'Tạo việc làm thành công',
      job
    });
  } catch (error) {
    console.error('Create job error:', error);
    res.status(500).json({ error: 'Lỗi server' });
  }
});

// Lấy danh sách jobs với filter và pagination
router.get('/', async (req, res) => {
  try {
    const {
      page = 1,
      limit = 10,
      category,
      city,
      salaryMin,
      salaryMax,
      lat,
      lng,
      radius = 10, // km
      search
    } = req.query;

    const filter = { status: 'active' };

    // Filter theo category
    if (category) {
      filter.category = category;
    }

    // Filter theo city
    if (city) {
      filter['location.city'] = new RegExp(city, 'i');
    }

    // Filter theo salary
    if (salaryMin || salaryMax) {
      filter['salary.amount'] = {};
      if (salaryMin) filter['salary.amount'].$gte = Number(salaryMin);
      if (salaryMax) filter['salary.amount'].$lte = Number(salaryMax);
    }

    // Tìm kiếm theo vị trí
    if (lat && lng) {
      filter['location.coordinates'] = {
        $near: {
          $geometry: {
            type: 'Point',
            coordinates: [Number(lng), Number(lat)]
          },
          $maxDistance: Number(radius) * 1000 // convert km to meters
        }
      };
    }

    // Text search
    if (search) {
      filter.$text = { $search: search };
    }

    const jobs = await Job.find(filter)
      .populate('employer', 'profile.fullName employerProfile.companyName employerProfile.verified')
      .sort({ createdAt: -1 })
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
    console.error('Get jobs error:', error);
    res.status(500).json({ error: 'Lỗi server' });
  }
});

// Lấy chi tiết job
router.get('/:id', async (req, res) => {
  try {
    const job = await Job.findById(req.params.id)
      .populate('employer', 'profile.fullName employerProfile.companyName employerProfile.verified ratings')
      .populate('applications.applicant', 'profile.fullName studentProfile.university ratings');

    if (!job) {
      return res.status(404).json({ error: 'Không tìm thấy việc làm' });
    }

    // Tăng view count
    job.views += 1;
    await job.save();

    res.json({ job });
  } catch (error) {
    console.error('Get job error:', error);
    res.status(500).json({ error: 'Lỗi server' });
  }
});

// Apply job (chỉ student)
router.post('/:id/apply', auth, async (req, res) => {
  try {
    if (req.user.role !== 'student') {
      return res.status(403).json({ error: 'Chỉ sinh viên mới có thể ứng tuyển' });
    }

    const job = await Job.findById(req.params.id);
    if (!job) {
      return res.status(404).json({ error: 'Không tìm thấy việc làm' });
    }

    // Kiểm tra đã apply chưa
    const existingApplication = job.applications.find(
      app => app.applicant.toString() === req.user.userId
    );

    if (existingApplication) {
      return res.status(400).json({ error: 'Bạn đã ứng tuyển việc làm này rồi' });
    }

    // Thêm application
    job.applications.push({
      applicant: req.user.userId,
      message: req.body.message || ''
    });

    await job.save();

    res.json({ message: 'Ứng tuyển thành công' });
  } catch (error) {
    console.error('Apply job error:', error);
    res.status(500).json({ error: 'Lỗi server' });
  }
});

module.exports = router;