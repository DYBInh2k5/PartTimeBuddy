const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
require('dotenv').config();

const User = require('../models/User');
const Job = require('../models/Job');

// Sample data
const sampleUsers = [
  // Students
  {
    email: 'student1@example.com',
    password: 'password123',
    role: 'student',
    profile: {
      fullName: 'Nguyễn Văn An',
      phone: '0123456789',
      dateOfBirth: new Date('2002-05-15'),
      gender: 'male',
      address: {
        street: '123 Đường Lê Lợi',
        city: 'Hồ Chí Minh',
        district: 'Quận 1',
        coordinates: [106.660172, 10.762622] // [longitude, latitude]
      }
    },
    studentProfile: {
      university: 'Đại học Bách Khoa TP.HCM',
      major: 'Công nghệ thông tin',
      year: 3,
      skills: ['JavaScript', 'React', 'Node.js', 'Python'],
      availability: {
        monday: { available: false },
        tuesday: { available: true, hours: ['18:00', '22:00'] },
        wednesday: { available: true, hours: ['18:00', '22:00'] },
        thursday: { available: false },
        friday: { available: true, hours: ['18:00', '22:00'] },
        saturday: { available: true, hours: ['08:00', '18:00'] },
        sunday: { available: true, hours: ['08:00', '18:00'] }
      },
      cv: {
        education: ['Đại học Bách Khoa TP.HCM - Công nghệ thông tin (2020-2024)'],
        experience: ['Intern tại công ty ABC (6 tháng)', 'Freelance web developer'],
        achievements: ['Giải nhất cuộc thi lập trình 2023', 'Học bổng xuất sắc']
      },
      gamification: {
        points: 250,
        badges: ['Newbie', 'First Job'],
        level: 2,
        completedJobs: 3
      }
    },
    isActive: true
  },
  {
    email: 'student2@example.com',
    password: 'password123',
    role: 'student',
    profile: {
      fullName: 'Trần Thị Bình',
      phone: '0987654321',
      dateOfBirth: new Date('2003-08-20'),
      gender: 'female',
      address: {
        street: '456 Đường Nguyễn Huệ',
        city: 'Hồ Chí Minh',
        district: 'Quận 1',
        coordinates: [106.701447, 10.774636] // [longitude, latitude]
      }
    },
    studentProfile: {
      university: 'Đại học Kinh tế TP.HCM',
      major: 'Marketing',
      year: 2,
      skills: ['Marketing', 'Social Media', 'Content Writing', 'Photoshop'],
      availability: {
        monday: { available: true, hours: ['19:00', '22:00'] },
        tuesday: { available: false },
        wednesday: { available: true, hours: ['19:00', '22:00'] },
        thursday: { available: true, hours: ['19:00', '22:00'] },
        friday: { available: false },
        saturday: { available: true, hours: ['09:00', '17:00'] },
        sunday: { available: true, hours: ['09:00', '17:00'] }
      },
      cv: {
        education: ['Đại học Kinh tế TP.HCM - Marketing (2021-2025)'],
        experience: ['Part-time tại cửa hàng thời trang', 'Content creator cho brand nhỏ'],
        achievements: ['Top 10 cuộc thi Marketing Challenge 2023']
      },
      gamification: {
        points: 150,
        badges: ['Newbie'],
        level: 1,
        completedJobs: 1
      }
    },
    isActive: true
  },
  // Employers
  {
    email: 'employer1@example.com',
    password: 'password123',
    role: 'employer',
    profile: {
      fullName: 'Lê Văn Cường',
      phone: '0123456788',
      address: {
        street: '789 Đường Điện Biên Phủ',
        city: 'Hồ Chí Minh',
        district: 'Quận 3',
        coordinates: [106.692337, 10.786834] // [longitude, latitude]
      }
    },
    employerProfile: {
      companyName: 'Nhà hàng Phố Cổ',
      companySize: '10-50 nhân viên',
      industry: 'Dịch vụ ăn uống',
      description: 'Nhà hàng chuyên phục vụ món ăn truyền thống Việt Nam',
      website: 'https://nhahangphoco.com',
      verified: true
    },
    isActive: true
  },
  {
    email: 'employer2@example.com',
    password: 'password123',
    role: 'employer',
    profile: {
      fullName: 'Phạm Thị Dung',
      phone: '0987654322',
      address: {
        street: '321 Đường Võ Văn Tần',
        city: 'Hồ Chí Minh',
        district: 'Quận 3',
        coordinates: [106.693323, 10.779738] // [longitude, latitude]
      }
    },
    employerProfile: {
      companyName: 'Cửa hàng thời trang Trendy',
      companySize: '5-10 nhân viên',
      industry: 'Bán lẻ',
      description: 'Cửa hàng thời trang dành cho giới trẻ',
      website: 'https://trendyfashion.com',
      verified: true
    },
    isActive: true
  }
];

const sampleJobs = [
  {
    title: 'Nhân viên phục vụ part-time',
    description: 'Tìm nhân viên phục vụ part-time cho nhà hàng. Yêu cầu thái độ thân thiện, chăm chỉ. Sẽ được đào tạo kỹ năng phục vụ.',
    category: 'food-service',
    location: {
      address: '789 Đường Điện Biên Phủ, Quận 3',
      city: 'Hồ Chí Minh',
      district: 'Quận 3',
      coordinates: [106.692337, 10.786834] // [longitude, latitude]
    },
    salary: {
      type: 'hourly',
      amount: 35000,
      currency: 'VND'
    },
    workingHours: {
      type: 'flexible',
      schedule: {
        monday: { available: false },
        tuesday: { available: true, startTime: '18:00', endTime: '22:00' },
        wednesday: { available: true, startTime: '18:00', endTime: '22:00' },
        thursday: { available: true, startTime: '18:00', endTime: '22:00' },
        friday: { available: true, startTime: '18:00', endTime: '23:00' },
        saturday: { available: true, startTime: '11:00', endTime: '23:00' },
        sunday: { available: true, startTime: '11:00', endTime: '22:00' }
      },
      totalHoursPerWeek: 25
    },
    requirements: {
      skills: ['giao tiếp', 'phục vụ khách hàng'],
      experience: 'Không yêu cầu kinh nghiệm',
      education: 'Tốt nghiệp THPT',
      age: { min: 18, max: 25 },
      gender: 'any'
    },
    benefits: ['Được đào tạo', 'Môi trường thân thiện', 'Tip từ khách hàng'],
    applicationDeadline: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000),
    startDate: new Date(Date.now() + 21 * 24 * 60 * 60 * 1000),
    duration: '3 tháng',
    maxApplicants: 5,
    status: 'active',
    tags: ['part-time', 'nhà hàng', 'phục vụ'],
    urgency: 'medium',
    featured: true
  },
  {
    title: 'Nhân viên bán hàng thời trang',
    description: 'Cần tuyển nhân viên bán hàng part-time cho cửa hàng thời trang. Ưu tiên ứng viên có kinh nghiệm bán hàng và am hiểu thời trang.',
    category: 'retail',
    location: {
      address: '321 Đường Võ Văn Tần, Quận 3',
      city: 'Hồ Chí Minh',
      district: 'Quận 3',
      coordinates: [106.693323, 10.779738] // [longitude, latitude]
    },
    salary: {
      type: 'hourly',
      amount: 40000,
      currency: 'VND'
    },
    workingHours: {
      type: 'fixed',
      schedule: {
        monday: { available: false },
        tuesday: { available: false },
        wednesday: { available: false },
        thursday: { available: false },
        friday: { available: false },
        saturday: { available: true, startTime: '09:00', endTime: '18:00' },
        sunday: { available: true, startTime: '09:00', endTime: '18:00' }
      },
      totalHoursPerWeek: 18
    },
    requirements: {
      skills: ['bán hàng', 'tư vấn khách hàng', 'thời trang'],
      experience: 'Ưu tiên có kinh nghiệm',
      education: 'Tốt nghiệp THPT',
      age: { min: 18, max: 30 },
      gender: 'female'
    },
    benefits: ['Hoa hồng bán hàng', 'Giảm giá sản phẩm', 'Môi trường năng động'],
    applicationDeadline: new Date(Date.now() + 10 * 24 * 60 * 60 * 1000),
    startDate: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000),
    duration: '6 tháng',
    maxApplicants: 3,
    status: 'active',
    tags: ['part-time', 'bán hàng', 'thời trang'],
    urgency: 'high',
    featured: true
  },
  {
    title: 'Gia sư Toán - Lý cấp 3',
    description: 'Tìm gia sư dạy Toán và Lý cho học sinh cấp 3. Yêu cầu có kiến thức vững, kinh nghiệm dạy học.',
    category: 'tutoring',
    location: {
      address: '123 Đường Lê Lợi, Quận 1',
      city: 'Hồ Chí Minh',
      district: 'Quận 1',
      coordinates: [106.660172, 10.762622] // [longitude, latitude]
    },
    salary: {
      type: 'hourly',
      amount: 150000,
      currency: 'VND'
    },
    workingHours: {
      type: 'flexible',
      schedule: {
        monday: { available: true, startTime: '19:00', endTime: '21:00' },
        tuesday: { available: true, startTime: '19:00', endTime: '21:00' },
        wednesday: { available: true, startTime: '19:00', endTime: '21:00' },
        thursday: { available: true, startTime: '19:00', endTime: '21:00' },
        friday: { available: true, startTime: '19:00', endTime: '21:00' },
        saturday: { available: true, startTime: '14:00', endTime: '17:00' },
        sunday: { available: true, startTime: '14:00', endTime: '17:00' }
      },
      totalHoursPerWeek: 12
    },
    requirements: {
      skills: ['toán học', 'vật lý', 'giảng dạy'],
      experience: 'Có kinh nghiệm dạy học',
      education: 'Sinh viên năm cuối hoặc đã tốt nghiệp đại học',
      age: { min: 20, max: 35 }
    },
    benefits: ['Lương cao', 'Lịch linh hoạt', 'Môi trường học tập tốt'],
    applicationDeadline: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    startDate: new Date(Date.now() + 10 * 24 * 60 * 60 * 1000),
    duration: 'dài hạn',
    maxApplicants: 2,
    status: 'active',
    tags: ['gia sư', 'toán', 'lý', 'cấp 3'],
    urgency: 'high'
  }
];

async function seedDatabase() {
  try {
    // Connect to MongoDB
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/part-time-buddy');
    console.log('✅ Connected to MongoDB');

    // Clear existing data
    await User.deleteMany({});
    await Job.deleteMany({});
    console.log('🗑️ Cleared existing data');

    // Hash passwords and create users
    const users = [];
    for (const userData of sampleUsers) {
      const hashedPassword = await bcrypt.hash(userData.password, 12);
      const user = new User({
        ...userData,
        password: hashedPassword
      });
      await user.save();
      users.push(user);
      console.log(`👤 Created user: ${user.profile.fullName} (${user.role})`);
    }

    // Create jobs and assign to employers
    const employers = users.filter(user => user.role === 'employer');
    for (let i = 0; i < sampleJobs.length; i++) {
      const jobData = sampleJobs[i];
      const employer = employers[i % employers.length];
      
      const job = new Job({
        ...jobData,
        employer: employer._id
      });
      await job.save();
      console.log(`💼 Created job: ${job.title}`);
    }

    // Add some sample applications
    const students = users.filter(user => user.role === 'student');
    const jobs = await Job.find();
    
    for (let i = 0; i < Math.min(students.length, jobs.length); i++) {
      const job = jobs[i];
      const student = students[i];
      
      job.applications.push({
        applicant: student._id,
        status: i % 3 === 0 ? 'accepted' : i % 3 === 1 ? 'pending' : 'rejected',
        appliedAt: new Date(Date.now() - Math.random() * 7 * 24 * 60 * 60 * 1000),
        message: `Tôi rất quan tâm đến vị trí ${job.title} và tin rằng mình phù hợp với công việc này.`
      });
      
      await job.save();
      console.log(`📝 Added application: ${student.profile.fullName} -> ${job.title}`);
    }

    console.log('🎉 Database seeded successfully!');
    console.log('\n📊 Summary:');
    console.log(`👥 Users: ${users.length}`);
    console.log(`👨‍🎓 Students: ${students.length}`);
    console.log(`👔 Employers: ${employers.length}`);
    console.log(`💼 Jobs: ${jobs.length}`);
    
    console.log('\n🔑 Test Accounts:');
    console.log('Students:');
    sampleUsers.filter(u => u.role === 'student').forEach(u => {
      console.log(`  📧 ${u.email} | 🔒 password123`);
    });
    console.log('Employers:');
    sampleUsers.filter(u => u.role === 'employer').forEach(u => {
      console.log(`  📧 ${u.email} | 🔒 password123`);
    });

  } catch (error) {
    console.error('❌ Error seeding database:', error);
  } finally {
    await mongoose.connection.close();
    console.log('🔌 Database connection closed');
    process.exit(0);
  }
}

// Run the seed function
if (require.main === module) {
  seedDatabase();
}

module.exports = seedDatabase;