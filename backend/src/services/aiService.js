// Simplified AI service without TensorFlow for Windows compatibility
const User = require('../models/User');
const Job = require('../models/Job');

class AIService {
  constructor() {
    this.skillsClassifier = null;
    this.jobMatcher = null;
    this.initializeModels();
  }

  async initializeModels() {
    try {
      // Load or create ML models
      await this.loadSkillsClassifier();
      await this.loadJobMatcher();
      
      console.log('✅ AI Service initialized successfully');
    } catch (error) {
      console.error('❌ AI Service initialization error:', error);
    }
  }

  async loadSkillsClassifier() {
    // Simple skills classification model
    this.skillsClassifier = {
      categories: {
        'technical': ['programming', 'coding', 'software', 'web', 'mobile', 'database', 'api'],
        'sales': ['sales', 'selling', 'customer', 'retail', 'marketing', 'communication'],
        'service': ['service', 'hospitality', 'restaurant', 'food', 'waiter', 'cashier'],
        'education': ['teaching', 'tutoring', 'education', 'training', 'academic'],
        'creative': ['design', 'creative', 'art', 'writing', 'content', 'photography'],
        'logistics': ['delivery', 'driver', 'logistics', 'warehouse', 'shipping']
      }
    };
  }

  async loadJobMatcher() {
    // Job matching algorithm using TensorFlow.js
    this.jobMatcher = {
      weights: {
        skills: 0.4,
        location: 0.3,
        salary: 0.2,
        schedule: 0.1
      }
    };
  }

  // Phân tích kỹ năng từ text
  extractSkills(text) {
    if (!text) return [];
    
    const skills = [];
    const lowerText = text.toLowerCase();
    
    // Classify skills by category
    Object.entries(this.skillsClassifier.categories).forEach(([category, keywords]) => {
      keywords.forEach(keyword => {
        if (lowerText.includes(keyword)) {
          skills.push({ skill: keyword, category, confidence: 0.8 });
        }
      });
    });
    
    return skills;
  }

  // Gợi ý việc làm cho sinh viên
  async recommendJobs(studentId, limit = 10) {
    try {
      const student = await User.findById(studentId);
      if (!student || student.role !== 'student') {
        throw new Error('Invalid student');
      }

      const studentProfile = student.studentProfile;
      const studentLocation = student.profile.address?.coordinates;
      
      // Get all active jobs
      const jobs = await Job.find({ status: 'active' })
        .populate('employer', 'profile employerProfile ratings');

      // Calculate match scores
      const jobScores = jobs.map(job => {
        const score = this.calculateJobMatchScore(studentProfile, studentLocation, job);
        return { job, score };
      });

      // Sort by score and return top matches
      return jobScores
        .sort((a, b) => b.score - a.score)
        .slice(0, limit)
        .map(item => ({
          ...item.job.toObject(),
          matchScore: item.score,
          matchReasons: this.getMatchReasons(studentProfile, item.job)
        }));
    } catch (error) {
      console.error('Recommend jobs error:', error);
      return [];
    }
  }

  calculateJobMatchScore(studentProfile, studentLocation, job) {
    let score = 0;
    const weights = this.jobMatcher.weights;

    // Skills matching
    const skillsScore = this.calculateSkillsMatch(studentProfile.skills || [], job.requirements.skills || []);
    score += skillsScore * weights.skills;

    // Location matching
    if (studentLocation && job.location.coordinates) {
      const distance = this.calculateDistance(
        studentLocation.lat, studentLocation.lng,
        job.location.coordinates.lat, job.location.coordinates.lng
      );
      const locationScore = Math.max(0, 1 - (distance / 50)); // 50km max distance
      score += locationScore * weights.location;
    }

    // Salary matching (prefer higher salary)
    const salaryScore = Math.min(1, job.salary.amount / 100000); // Normalize to 100k VND
    score += salaryScore * weights.salary;

    // Schedule matching
    const scheduleScore = this.calculateScheduleMatch(studentProfile.availability, job.workingHours);
    score += scheduleScore * weights.schedule;

    return Math.min(1, score); // Cap at 1.0
  }

  calculateSkillsMatch(studentSkills, jobSkills) {
    if (!studentSkills.length || !jobSkills.length) return 0;
    
    const matches = studentSkills.filter(skill => 
      jobSkills.some(jobSkill => 
        skill.toLowerCase().includes(jobSkill.toLowerCase()) ||
        jobSkill.toLowerCase().includes(skill.toLowerCase())
      )
    );
    
    return matches.length / jobSkills.length;
  }

  calculateDistance(lat1, lon1, lat2, lon2) {
    const R = 6371; // Earth's radius in km
    const dLat = this.deg2rad(lat2 - lat1);
    const dLon = this.deg2rad(lon2 - lon1);
    const a = 
      Math.sin(dLat/2) * Math.sin(dLat/2) +
      Math.cos(this.deg2rad(lat1)) * Math.cos(this.deg2rad(lat2)) * 
      Math.sin(dLon/2) * Math.sin(dLon/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    return R * c;
  }

  deg2rad(deg) {
    return deg * (Math.PI/180);
  }

  calculateScheduleMatch(studentAvailability, jobHours) {
    if (!studentAvailability || !jobHours.schedule) return 0.5;
    
    const days = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];
    let matchingDays = 0;
    
    days.forEach(day => {
      if (studentAvailability[day]?.available && jobHours.schedule[day]?.available) {
        matchingDays++;
      }
    });
    
    return matchingDays / 7;
  }

  getMatchReasons(studentProfile, job) {
    const reasons = [];
    
    // Skills match
    const skillMatches = (studentProfile.skills || []).filter(skill => 
      (job.requirements.skills || []).some(jobSkill => 
        skill.toLowerCase().includes(jobSkill.toLowerCase())
      )
    );
    
    if (skillMatches.length > 0) {
      reasons.push(`Kỹ năng phù hợp: ${skillMatches.join(', ')}`);
    }
    
    // Location
    if (job.location.city) {
      reasons.push(`Vị trí: ${job.location.city}`);
    }
    
    // Salary
    if (job.salary.amount >= 50000) {
      reasons.push(`Mức lương hấp dẫn: ${job.salary.amount.toLocaleString()} VND`);
    }
    
    return reasons;
  }

  // Phân tích sentiment của reviews (simplified)
  analyzeSentiment(text) {
    const positiveWords = ['tốt', 'xuất sắc', 'tuyệt vời', 'hài lòng', 'good', 'excellent', 'great', 'amazing'];
    const negativeWords = ['tệ', 'kém', 'không tốt', 'thất vọng', 'bad', 'poor', 'terrible', 'awful'];
    
    const lowerText = text.toLowerCase();
    let score = 0;
    
    positiveWords.forEach(word => {
      if (lowerText.includes(word)) score += 0.1;
    });
    
    negativeWords.forEach(word => {
      if (lowerText.includes(word)) score -= 0.1;
    });
    
    let sentiment = 'neutral';
    if (score > 0.1) sentiment = 'positive';
    else if (score < -0.1) sentiment = 'negative';
    
    return { score, sentiment };
  }

  // Gợi ý cải thiện profile
  async suggestProfileImprovements(userId) {
    try {
      const user = await User.findById(userId);
      if (!user) return [];
      
      const suggestions = [];
      
      if (user.role === 'student') {
        const profile = user.studentProfile;
        
        if (!profile.skills || profile.skills.length < 3) {
          suggestions.push({
            type: 'skills',
            message: 'Thêm ít nhất 3 kỹ năng để tăng cơ hội tìm việc',
            priority: 'high'
          });
        }
        
        if (!profile.cv.experience || profile.cv.experience.length === 0) {
          suggestions.push({
            type: 'experience',
            message: 'Thêm kinh nghiệm làm việc hoặc dự án để nổi bật hơn',
            priority: 'medium'
          });
        }
        
        if (!user.profile.avatar) {
          suggestions.push({
            type: 'avatar',
            message: 'Thêm ảnh đại diện để tăng độ tin cậy',
            priority: 'medium'
          });
        }
        
        if (!profile.availability) {
          suggestions.push({
            type: 'availability',
            message: 'Cập nhật lịch rảnh để nhà tuyển dụng dễ tìm thấy bạn',
            priority: 'high'
          });
        }
      }
      
      return suggestions;
    } catch (error) {
      console.error('Profile suggestions error:', error);
      return [];
    }
  }

  // Dự đoán xu hướng việc làm
  async predictJobTrends() {
    try {
      const jobs = await Job.find({ 
        createdAt: { $gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) } 
      });
      
      const categoryCount = {};
      const locationCount = {};
      const salaryRanges = [];
      
      jobs.forEach(job => {
        // Category trends
        categoryCount[job.category] = (categoryCount[job.category] || 0) + 1;
        
        // Location trends
        locationCount[job.location.city] = (locationCount[job.location.city] || 0) + 1;
        
        // Salary trends
        salaryRanges.push(job.salary.amount);
      });
      
      const avgSalary = salaryRanges.reduce((a, b) => a + b, 0) / salaryRanges.length;
      
      return {
        trendingCategories: Object.entries(categoryCount)
          .sort(([,a], [,b]) => b - a)
          .slice(0, 5),
        trendingLocations: Object.entries(locationCount)
          .sort(([,a], [,b]) => b - a)
          .slice(0, 5),
        averageSalary: Math.round(avgSalary),
        totalJobs: jobs.length,
        period: '30 days'
      };
    } catch (error) {
      console.error('Job trends error:', error);
      return null;
    }
  }
}

module.exports = new AIService();