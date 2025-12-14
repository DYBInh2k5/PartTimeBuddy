const mongoose = require('mongoose');

const jobSchema = new mongoose.Schema({
  title: {
    type: String,
    required: true,
    trim: true
  },
  description: {
    type: String,
    required: true
  },
  employer: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  category: {
    type: String,
    required: true,
    enum: ['food-service', 'retail', 'tutoring', 'delivery', 'office-work', 'event-staff', 'other']
  },
  location: {
    address: { type: String, required: true },
    city: { type: String, required: true },
    district: String,
    coordinates: {
      type: [Number], // [longitude, latitude] format for MongoDB
      index: '2dsphere'
    }
  },
  salary: {
    type: { type: String, enum: ['hourly', 'daily', 'fixed'], required: true },
    amount: { type: Number, required: true },
    currency: { type: String, default: 'VND' }
  },
  workingHours: {
    type: { type: String, enum: ['flexible', 'fixed'], required: true },
    schedule: {
      monday: { available: Boolean, startTime: String, endTime: String },
      tuesday: { available: Boolean, startTime: String, endTime: String },
      wednesday: { available: Boolean, startTime: String, endTime: String },
      thursday: { available: Boolean, startTime: String, endTime: String },
      friday: { available: Boolean, startTime: String, endTime: String },
      saturday: { available: Boolean, startTime: String, endTime: String },
      sunday: { available: Boolean, startTime: String, endTime: String }
    },
    totalHoursPerWeek: Number
  },
  requirements: {
    skills: [String],
    experience: String,
    education: String,
    age: {
      min: Number,
      max: Number
    },
    gender: { type: String, enum: ['male', 'female', 'any'] }
  },
  benefits: [String],
  applicationDeadline: Date,
  startDate: Date,
  duration: String, // "1 tháng", "3 tháng", "dài hạn"
  maxApplicants: { type: Number, default: 10 },
  status: {
    type: String,
    enum: ['active', 'paused', 'closed', 'expired'],
    default: 'active'
  },
  applications: [{
    applicant: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    status: { type: String, enum: ['pending', 'accepted', 'rejected'], default: 'pending' },
    appliedAt: { type: Date, default: Date.now },
    message: String
  }],
  tags: [String],
  urgency: { type: String, enum: ['low', 'medium', 'high'], default: 'medium' },
  views: { type: Number, default: 0 },
  featured: { type: Boolean, default: false }
}, {
  timestamps: true
});

// Index cho tìm kiếm địa lý - sửa format coordinates
jobSchema.index({ 'location.coordinates': '2dsphere' });

// Index cho tìm kiếm text
jobSchema.index({ title: 'text', description: 'text', tags: 'text' });

module.exports = mongoose.model('Job', jobSchema);