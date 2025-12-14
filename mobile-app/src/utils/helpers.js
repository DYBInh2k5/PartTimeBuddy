import moment from 'moment';
import 'moment/locale/vi';

moment.locale('vi');

// Format salary display
export const formatSalary = (salary) => {
  if (!salary) return 'Thỏa thuận';
  
  const { amount, type, currency = 'VND' } = salary;
  const formattedAmount = amount.toLocaleString('vi-VN');
  
  const typeText = {
    hourly: '/giờ',
    daily: '/ngày',
    fixed: ''
  };
  
  return `${formattedAmount} ${currency}${typeText[type] || ''}`;
};

// Format time ago
export const formatTimeAgo = (date) => {
  return moment(date).fromNow();
};

// Format date
export const formatDate = (date, format = 'DD/MM/YYYY') => {
  return moment(date).format(format);
};

// Get category icon
export const getCategoryIcon = (category) => {
  const icons = {
    'food-service': 'restaurant',
    'retail': 'store',
    'tutoring': 'school',
    'delivery': 'delivery-dining',
    'office-work': 'business',
    'event-staff': 'event',
    'other': 'work'
  };
  
  return icons[category] || 'work';
};

// Get category display name
export const getCategoryName = (category) => {
  const names = {
    'food-service': 'Dịch vụ ăn uống',
    'retail': 'Bán lẻ',
    'tutoring': 'Gia sư',
    'delivery': 'Giao hàng',
    'office-work': 'Văn phòng',
    'event-staff': 'Nhân viên sự kiện',
    'other': 'Khác'
  };
  
  return names[category] || 'Khác';
};

// Validate email
export const validateEmail = (email) => {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
};

// Validate phone number (Vietnam)
export const validatePhone = (phone) => {
  const phoneRegex = /^(0|\+84)[3|5|7|8|9][0-9]{8}$/;
  return phoneRegex.test(phone);
};

// Format phone number
export const formatPhone = (phone) => {
  if (!phone) return '';
  
  // Remove all non-digits
  const cleaned = phone.replace(/\D/g, '');
  
  // Format as xxx-xxx-xxxx
  if (cleaned.length === 10) {
    return cleaned.replace(/(\d{3})(\d{3})(\d{4})/, '$1-$2-$3');
  }
  
  return phone;
};

// Truncate text
export const truncateText = (text, maxLength = 100) => {
  if (!text) return '';
  if (text.length <= maxLength) return text;
  return text.substring(0, maxLength) + '...';
};

// Calculate reading time
export const calculateReadingTime = (text) => {
  if (!text) return 0;
  const wordsPerMinute = 200;
  const words = text.split(' ').length;
  return Math.ceil(words / wordsPerMinute);
};

// Generate random color
export const generateRandomColor = () => {
  const colors = [
    '#FF6B6B', '#4ECDC4', '#45B7D1', '#96CEB4', 
    '#FFEAA7', '#DDA0DD', '#98D8C8', '#F7DC6F'
  ];
  return colors[Math.floor(Math.random() * colors.length)];
};

// Get initials from name
export const getInitials = (name) => {
  if (!name) return '';
  return name
    .split(' ')
    .map(word => word.charAt(0))
    .join('')
    .toUpperCase()
    .substring(0, 2);
};

// Format file size
export const formatFileSize = (bytes) => {
  if (bytes === 0) return '0 Bytes';
  
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
};

// Debounce function
export const debounce = (func, wait) => {
  let timeout;
  return function executedFunction(...args) {
    const later = () => {
      clearTimeout(timeout);
      func(...args);
    };
    clearTimeout(timeout);
    timeout = setTimeout(later, wait);
  };
};

// Throttle function
export const throttle = (func, limit) => {
  let inThrottle;
  return function() {
    const args = arguments;
    const context = this;
    if (!inThrottle) {
      func.apply(context, args);
      inThrottle = true;
      setTimeout(() => inThrottle = false, limit);
    }
  };
};

// Deep clone object
export const deepClone = (obj) => {
  return JSON.parse(JSON.stringify(obj));
};

// Check if object is empty
export const isEmpty = (obj) => {
  if (obj == null) return true;
  if (Array.isArray(obj) || typeof obj === 'string') return obj.length === 0;
  return Object.keys(obj).length === 0;
};

// Generate UUID
export const generateUUID = () => {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
    const r = Math.random() * 16 | 0;
    const v = c === 'x' ? r : (r & 0x3 | 0x8);
    return v.toString(16);
  });
};

// Format currency
export const formatCurrency = (amount, currency = 'VND') => {
  if (currency === 'VND') {
    return amount.toLocaleString('vi-VN') + ' ₫';
  }
  return amount.toLocaleString('en-US', {
    style: 'currency',
    currency: currency
  });
};

// Get job status color
export const getJobStatusColor = (status) => {
  const colors = {
    active: '#4CAF50',
    paused: '#FF9800',
    closed: '#F44336',
    expired: '#9E9E9E'
  };
  return colors[status] || '#9E9E9E';
};

// Get application status color
export const getApplicationStatusColor = (status) => {
  const colors = {
    pending: '#FF9800',
    accepted: '#4CAF50',
    rejected: '#F44336'
  };
  return colors[status] || '#9E9E9E';
};

// Calculate match percentage
export const calculateMatchPercentage = (userSkills, jobSkills) => {
  if (!userSkills || !jobSkills || userSkills.length === 0 || jobSkills.length === 0) {
    return 0;
  }
  
  const matches = userSkills.filter(skill => 
    jobSkills.some(jobSkill => 
      skill.toLowerCase().includes(jobSkill.toLowerCase()) ||
      jobSkill.toLowerCase().includes(skill.toLowerCase())
    )
  );
  
  return Math.round((matches.length / jobSkills.length) * 100);
};

// Get rating stars
export const getRatingStars = (rating) => {
  const stars = [];
  const fullStars = Math.floor(rating);
  const hasHalfStar = rating % 1 !== 0;
  
  for (let i = 0; i < fullStars; i++) {
    stars.push('★');
  }
  
  if (hasHalfStar) {
    stars.push('☆');
  }
  
  while (stars.length < 5) {
    stars.push('☆');
  }
  
  return stars.join('');
};

// Validate password strength
export const validatePasswordStrength = (password) => {
  const minLength = 8;
  const hasUpperCase = /[A-Z]/.test(password);
  const hasLowerCase = /[a-z]/.test(password);
  const hasNumbers = /\d/.test(password);
  const hasSpecialChar = /[!@#$%^&*(),.?":{}|<>]/.test(password);
  
  let score = 0;
  let feedback = [];
  
  if (password.length >= minLength) score++;
  else feedback.push('Ít nhất 8 ký tự');
  
  if (hasUpperCase) score++;
  else feedback.push('Có chữ hoa');
  
  if (hasLowerCase) score++;
  else feedback.push('Có chữ thường');
  
  if (hasNumbers) score++;
  else feedback.push('Có số');
  
  if (hasSpecialChar) score++;
  else feedback.push('Có ký tự đặc biệt');
  
  const strength = ['Rất yếu', 'Yếu', 'Trung bình', 'Mạnh', 'Rất mạnh'][score];
  
  return {
    score,
    strength,
    feedback,
    isValid: score >= 3
  };
};