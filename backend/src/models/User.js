const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema({
  email: {
    type: String,
    required: true,
    unique: true,
    lowercase: true
  },
  password: {
    type: String,
    required: true,
    minlength: 6
  },
  role: {
    type: String,
    enum: ['student', 'employer'],
    required: true
  },
  profile: {
    fullName: { type: String, required: true },
    phone: String,
    avatar: String,
    dateOfBirth: Date,
    gender: { type: String, enum: ['male', 'female', 'other'] },
    address: {
      street: String,
      city: String,
      district: String,
      coordinates: {
        type: [Number], // [longitude, latitude] format for MongoDB
        index: '2dsphere'
      }
    }
  },
  // Dành cho sinh viên
  studentProfile: {
    university: String,
    major: String,
    year: Number,
    skills: [String],
    availability: {
      monday: { available: Boolean, hours: [String] },
      tuesday: { available: Boolean, hours: [String] },
      wednesday: { available: Boolean, hours: [String] },
      thursday: { available: Boolean, hours: [String] },
      friday: { available: Boolean, hours: [String] },
      saturday: { available: Boolean, hours: [String] },
      sunday: { available: Boolean, hours: [String] }
    },
    cv: {
      education: [String],
      experience: [String],
      achievements: [String]
    },
    gamification: {
      points: { type: Number, default: 0 },
      badges: [String],
      level: { type: Number, default: 1 },
      completedJobs: { type: Number, default: 0 }
    }
  },
  // Dành cho nhà tuyển dụng
  employerProfile: {
    companyName: String,
    companySize: String,
    industry: String,
    description: String,
    website: String,
    verified: { type: Boolean, default: false }
  },
  ratings: {
    average: { type: Number, default: 0 },
    count: { type: Number, default: 0 },
    reviews: [{
      rating: Number,
      comment: String,
      reviewer: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
      createdAt: { type: Date, default: Date.now }
    }]
  },
  fcmToken: String,
  isActive: { type: Boolean, default: true },
  lastLogin: Date
}, {
  timestamps: true
});

// Hash password trước khi lưu
userSchema.pre('save', async function(next) {
  if (!this.isModified('password')) return next();
  this.password = await bcrypt.hash(this.password, 12);
  next();
});

// So sánh password
userSchema.methods.comparePassword = async function(candidatePassword) {
  return bcrypt.compare(candidatePassword, this.password);
};

module.exports = mongoose.model('User', userSchema);