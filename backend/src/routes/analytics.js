const express = require('express');
const User = require('../models/User');
const Job = require('../models/Job');
const auth = require('../middleware/auth');
const cacheService = require('../services/cacheService');
const aiService = require('../services/aiService');

const router = express.Router();

/**
 * @swagger
 * /api/analytics/job-trends:
 *   get:
 *     summary: Get job market trends
 *     tags: [Analytics]
 *     responses:
 *       200:
 *         description: Job market trends data
 */
router.get('/job-trends', async (req, res) => {
  try {
    // Check cache first
    let trends = await cacheService.getCachedTrends();
    
    if (!trends) {
      trends = await aiService.predictJobTrends();
      await cacheService.cacheTrends(trends);
    }

    res.json(trends);
  } catch (error) {
    console.error('Get job trends error:', error);
    res.status(500).json({ error: 'Lỗi server' });
  }
});

/**
 * @swagger
 * /api/analytics/salary-insights:
 *   get:
 *     summary: Get salary insights by category and location
 *     tags: [Analytics]
 */
router.get('/salary-insights', async (req, res) => {
  try {
    const { category, city } = req.query;
    
    const matchStage = { status: 'active' };
    if (category) matchStage.category = category;
    if (city) matchStage['location.city'] = city;

    const salaryData = await Job.aggregate([
      { $match: matchStage },
      {
        $group: {
          _id: {
            category: '$category',
            city: '$location.city',
            salaryType: '$salary.type'
          },
          avgSalary: { $avg: '$salary.amount' },
          minSalary: { $min: '$salary.amount' },
          maxSalary: { $max: '$salary.amount' },
          count: { $sum: 1 }
        }
      },
      { $sort: { avgSalary: -1 } }
    ]);

    // Calculate percentiles
    const allSalaries = await Job.find(matchStage).select('salary.amount');
    const amounts = allSalaries.map(job => job.salary.amount).sort((a, b) => a - b);
    
    const percentiles = {
      p25: amounts[Math.floor(amounts.length * 0.25)],
      p50: amounts[Math.floor(amounts.length * 0.5)],
      p75: amounts[Math.floor(amounts.length * 0.75)],
      p90: amounts[Math.floor(amounts.length * 0.9)]
    };

    res.json({
      salaryData,
      percentiles,
      totalJobs: amounts.length
    });
  } catch (error) {
    console.error('Get salary insights error:', error);
    res.status(500).json({ error: 'Lỗi server' });
  }
});

/**
 * @swagger
 * /api/analytics/user-activity:
 *   get:
 *     summary: Get user activity analytics
 *     tags: [Analytics]
 *     security:
 *       - bearerAuth: []
 */
router.get('/user-activity', auth, async (req, res) => {
  try {
    const { period = '30d' } = req.query;
    
    let startDate;
    switch (period) {
      case '7d':
        startDate = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
        break;
      case '30d':
        startDate = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
        break;
      case '90d':
        startDate = new Date(Date.now() - 90 * 24 * 60 * 60 * 1000);
        break;
      default:
        startDate = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    }

    // User registration trends
    const registrationTrends = await User.aggregate([
      { $match: { createdAt: { $gte: startDate } } },
      {
        $group: {
          _id: {
            date: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
            role: '$role'
          },
          count: { $sum: 1 }
        }
      },
      { $sort: { '_id.date': 1 } }
    ]);

    // Job posting trends
    const jobPostingTrends = await Job.aggregate([
      { $match: { createdAt: { $gte: startDate } } },
      {
        $group: {
          _id: {
            date: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
            category: '$category'
          },
          count: { $sum: 1 }
        }
      },
      { $sort: { '_id.date': 1 } }
    ]);

    // Application trends
    const applicationTrends = await Job.aggregate([
      { $unwind: '$applications' },
      { $match: { 'applications.appliedAt': { $gte: startDate } } },
      {
        $group: {
          _id: {
            date: { $dateToString: { format: '%Y-%m-%d', date: '$applications.appliedAt' } },
            status: '$applications.status'
          },
          count: { $sum: 1 }
        }
      },
      { $sort: { '_id.date': 1 } }
    ]);

    // Active users
    const activeUsers = await User.countDocuments({
      lastLogin: { $gte: startDate }
    });

    res.json({
      period,
      registrationTrends,
      jobPostingTrends,
      applicationTrends,
      activeUsers
    });
  } catch (error) {
    console.error('Get user activity error:', error);
    res.status(500).json({ error: 'Lỗi server' });
  }
});

/**
 * @swagger
 * /api/analytics/location-heatmap:
 *   get:
 *     summary: Get job location heatmap data
 *     tags: [Analytics]
 */
router.get('/location-heatmap', async (req, res) => {
  try {
    const locationData = await Job.aggregate([
      { $match: { status: 'active' } },
      {
        $group: {
          _id: {
            city: '$location.city',
            district: '$location.district',
            coordinates: '$location.coordinates'
          },
          jobCount: { $sum: 1 },
          avgSalary: { $avg: '$salary.amount' },
          categories: { $addToSet: '$category' }
        }
      },
      { $sort: { jobCount: -1 } }
    ]);

    // Format for heatmap visualization
    const heatmapData = locationData.map(item => ({
      lat: item._id.coordinates?.lat,
      lng: item._id.coordinates?.lng,
      city: item._id.city,
      district: item._id.district,
      intensity: item.jobCount,
      jobCount: item.jobCount,
      avgSalary: Math.round(item.avgSalary),
      categories: item.categories
    })).filter(item => item.lat && item.lng);

    res.json({
      heatmapData,
      totalLocations: heatmapData.length,
      maxIntensity: Math.max(...heatmapData.map(d => d.intensity))
    });
  } catch (error) {
    console.error('Get location heatmap error:', error);
    res.status(500).json({ error: 'Lỗi server' });
  }
});

/**
 * @swagger
 * /api/analytics/skill-demand:
 *   get:
 *     summary: Get skill demand analytics
 *     tags: [Analytics]
 */
router.get('/skill-demand', async (req, res) => {
  try {
    // Get skills from job requirements
    const skillDemand = await Job.aggregate([
      { $match: { status: 'active' } },
      { $unwind: '$requirements.skills' },
      {
        $group: {
          _id: '$requirements.skills',
          demand: { $sum: 1 },
          avgSalary: { $avg: '$salary.amount' },
          categories: { $addToSet: '$category' }
        }
      },
      { $sort: { demand: -1 } },
      { $limit: 20 }
    ]);

    // Get skills from student profiles
    const skillSupply = await User.aggregate([
      { $match: { role: 'student', 'studentProfile.skills': { $exists: true } } },
      { $unwind: '$studentProfile.skills' },
      {
        $group: {
          _id: '$studentProfile.skills',
          supply: { $sum: 1 }
        }
      },
      { $sort: { supply: -1 } },
      { $limit: 20 }
    ]);

    // Combine demand and supply data
    const skillAnalysis = skillDemand.map(skill => {
      const supplyData = skillSupply.find(s => s._id === skill._id);
      return {
        skill: skill._id,
        demand: skill.demand,
        supply: supplyData?.supply || 0,
        ratio: supplyData ? (skill.demand / supplyData.supply).toFixed(2) : 'N/A',
        avgSalary: Math.round(skill.avgSalary),
        categories: skill.categories
      };
    });

    res.json({
      skillAnalysis,
      topDemandSkills: skillDemand.slice(0, 10),
      topSupplySkills: skillSupply.slice(0, 10)
    });
  } catch (error) {
    console.error('Get skill demand error:', error);
    res.status(500).json({ error: 'Lỗi server' });
  }
});

/**
 * @swagger
 * /api/analytics/success-metrics:
 *   get:
 *     summary: Get platform success metrics
 *     tags: [Analytics]
 */
router.get('/success-metrics', async (req, res) => {
  try {
    // Application success rate
    const applicationStats = await Job.aggregate([
      { $unwind: '$applications' },
      {
        $group: {
          _id: '$applications.status',
          count: { $sum: 1 }
        }
      }
    ]);

    const totalApplications = applicationStats.reduce((sum, stat) => sum + stat.count, 0);
    const acceptedApplications = applicationStats.find(stat => stat._id === 'accepted')?.count || 0;
    const successRate = totalApplications > 0 ? (acceptedApplications / totalApplications * 100).toFixed(2) : 0;

    // Average time to hire
    const hiredApplications = await Job.aggregate([
      { $unwind: '$applications' },
      { $match: { 'applications.status': 'accepted' } },
      {
        $project: {
          timeToHire: {
            $divide: [
              { $subtract: ['$applications.appliedAt', '$createdAt'] },
              1000 * 60 * 60 * 24 // Convert to days
            ]
          }
        }
      },
      {
        $group: {
          _id: null,
          avgTimeToHire: { $avg: '$timeToHire' }
        }
      }
    ]);

    // User retention (users who logged in within last 30 days)
    const totalUsers = await User.countDocuments();
    const activeUsers = await User.countDocuments({
      lastLogin: { $gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) }
    });
    const retentionRate = totalUsers > 0 ? (activeUsers / totalUsers * 100).toFixed(2) : 0;

    // Job completion rate (for students with gamification data)
    const studentStats = await User.aggregate([
      { $match: { role: 'student' } },
      {
        $group: {
          _id: null,
          totalStudents: { $sum: 1 },
          totalCompletedJobs: { $sum: '$studentProfile.gamification.completedJobs' },
          avgCompletedJobs: { $avg: '$studentProfile.gamification.completedJobs' }
        }
      }
    ]);

    res.json({
      applicationSuccessRate: `${successRate}%`,
      totalApplications,
      acceptedApplications,
      avgTimeToHire: hiredApplications[0]?.avgTimeToHire?.toFixed(1) || 'N/A',
      userRetentionRate: `${retentionRate}%`,
      activeUsers,
      totalUsers,
      studentMetrics: {
        totalStudents: studentStats[0]?.totalStudents || 0,
        totalCompletedJobs: studentStats[0]?.totalCompletedJobs || 0,
        avgCompletedJobsPerStudent: studentStats[0]?.avgCompletedJobs?.toFixed(1) || 0
      }
    });
  } catch (error) {
    console.error('Get success metrics error:', error);
    res.status(500).json({ error: 'Lỗi server' });
  }
});

module.exports = router;