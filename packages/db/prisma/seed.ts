import bcrypt from 'bcryptjs';
import { PrismaClient, JobCategory, SalaryType, WorkScheduleType } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  const passwordHash = await bcrypt.hash('password123', 12);

  const student1 = await prisma.user.upsert({
    where: { email: 'student1@example.com' },
    update: {},
    create: {
      email: 'student1@example.com',
      passwordHash,
      role: 'student',
      fullName: 'Nguyễn Văn An',
      phone: '0123456789',
      city: 'Hồ Chí Minh',
      district: 'Quận 1',
      latitude: 10.762622,
      longitude: 106.660172,
      studentProfile: {
        create: {
          university: 'Đại học Bách Khoa TP.HCM',
          major: 'Công nghệ thông tin',
          year: 3,
          skills: ['JavaScript', 'React', 'Node.js', 'Python'],
          points: 250,
          level: 2,
          badges: ['Newbie', 'First Job'],
          completedJobs: 3,
        },
      },
    },
  });

  const employer1 = await prisma.user.upsert({
    where: { email: 'employer1@example.com' },
    update: {},
    create: {
      email: 'employer1@example.com',
      passwordHash,
      role: 'employer',
      fullName: 'Lê Văn Cường',
      phone: '0123456788',
      city: 'Hồ Chí Minh',
      district: 'Quận 3',
      latitude: 10.786834,
      longitude: 106.692337,
      employerProfile: {
        create: {
          companyName: 'Nhà hàng Phố Cổ',
          companySize: '10-50 nhân viên',
          industry: 'Dịch vụ ăn uống',
          description: 'Nhà hàng chuyên phục vụ món ăn truyền thống Việt Nam',
          verified: true,
        },
      },
    },
  });

  const existingJobs = await prisma.job.count({ where: { employerId: employer1.id } });
  if (existingJobs === 0) {
    await prisma.job.createMany({
      data: [
        {
          employerId: employer1.id,
          title: 'Nhân viên phục vụ bàn ca tối',
          description: 'Phục vụ khách hàng tại nhà hàng Phố Cổ, hỗ trợ order và dọn bàn. Có đào tạo cho sinh viên chưa có kinh nghiệm.',
          category: JobCategory.food_service,
          address: '789 Điện Biên Phủ, Phường Võ Thị Sáu',
          city: 'Hồ Chí Minh',
          district: 'Quận 3',
          latitude: 10.786834,
          longitude: 106.692337,
          salaryType: SalaryType.hourly,
          salaryAmount: 35000,
          workScheduleType: WorkScheduleType.flexible,
          totalHoursPerWeek: 20,
          requiredSkills: ['Giao tiếp', 'Nhanh nhẹn'],
          benefits: ['Bao ăn ca', 'Thưởng tip'],
          maxApplicants: 5,
        },
        {
          employerId: employer1.id,
          title: 'Thu ngân part-time cuối tuần',
          description: 'Quản lý hóa đơn POS, thanh toán cho khách hàng vào thứ 7 và Chủ nhật.',
          category: JobCategory.retail,
          address: '123 Lê Lợi, Bến Thành',
          city: 'Hồ Chí Minh',
          district: 'Quận 1',
          latitude: 10.772109,
          longitude: 106.698278,
          salaryType: SalaryType.hourly,
          salaryAmount: 42000,
          workScheduleType: WorkScheduleType.fixed,
          totalHoursPerWeek: 16,
          requiredSkills: ['Cẩn thận', 'Tin học văn phòng'],
          benefits: ['Phụ cấp gửi xe'],
          maxApplicants: 3,
        },
      ],
    });
  }

  console.log('✅ Seed completed:', { student1: student1.email, employer1: employer1.email });
}

main()
  .catch((e) => {
    console.error('❌ Seed error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
