import bcrypt from 'bcryptjs';
import { PrismaClient, JobCategory, SalaryType, WorkScheduleType } from '@ptb/db';

const prisma = new PrismaClient();

async function main() {
  const passwordHash = await bcrypt.hash('password123', 12);

  await prisma.user.upsert({
    where: { email: 'admin@parttimebuddy.com' },
    update: {},
    create: {
      email: 'admin@parttimebuddy.com',
      passwordHash,
      role: 'admin',
      fullName: 'Quản trị viên Hệ thống',
      isVerified: true,
    },
  });

  const student1 = await prisma.user.upsert({
    where: { email: 'student1@example.com' },
    update: {},
    create: {
      email: 'student1@example.com',
      passwordHash,
      role: 'student',
      fullName: 'Nguyễn Văn An',
      phone: '0901234567',
      city: 'Hồ Chí Minh',
      district: 'Quận 1',
      latitude: 10.762622,
      longitude: 106.660172,
      studentProfile: {
        create: {
          university: 'Đại học Bách Khoa TP.HCM',
          major: 'Công nghệ thông tin',
          year: 3,
          skills: ['Giao tiếp', 'Tin học văn phòng', 'JavaScript', 'React'],
          bio: 'Sinh viên năm 3 năng động, có thể làm ca tối các ngày trong tuần và cuối tuần.',
          points: 250,
          level: 2,
          badges: ['Newbie', 'First Job'],
          completedJobs: 3,
          availabilities: {
            create: [
              { dayOfWeek: 2, startTime: '17:30', endTime: '22:00' },
              { dayOfWeek: 4, startTime: '17:30', endTime: '22:00' },
              { dayOfWeek: 6, startTime: '08:00', endTime: '22:00' },
              { dayOfWeek: 0, startTime: '08:00', endTime: '22:00' },
            ],
          },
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
      phone: '0909888777',
      city: 'Hồ Chí Minh',
      district: 'Quận 3',
      latitude: 10.786834,
      longitude: 106.692337,
      employerProfile: {
        create: {
          companyName: 'Nhà hàng Phố Cổ',
          companySize: '10-50 nhân viên',
          industry: 'Dịch vụ ăn uống',
          description: 'Chuỗi nhà hàng ẩm thực Việt tại trung tâm TP.HCM, môi trường thân thiện cho sinh viên.',
          verified: true,
        },
      },
    },
  });

  const employer2 = await prisma.user.upsert({
    where: { email: 'employer2@example.com' },
    update: {},
    create: {
      email: 'employer2@example.com',
      passwordHash,
      role: 'employer',
      fullName: 'Phạm Minh Tú',
      phone: '0912345999',
      city: 'Hồ Chí Minh',
      district: 'Quận 1',
      latitude: 10.774636,
      longitude: 106.701447,
      employerProfile: {
        create: {
          companyName: 'Katinat Saigon Kafe',
          companySize: '50-200 nhân viên',
          industry: 'Cà phê & Đồ uống',
          description: 'Tuyển dụng Barista và Thu ngân part-time linh hoạt theo lịch học.',
          verified: false,
        },
      },
    },
  });

  const existingJobs = await prisma.job.count();
  if (existingJobs === 0) {
    const job1 = await prisma.job.create({
      data: {
        employerId: employer1.id,
        title: 'Nhân viên phục vụ bàn ca tối',
        description:
          'Phục vụ khách hàng tại nhà hàng Phố Cổ, hỗ trợ order và dọn bàn. Có đào tạo cho sinh viên chưa có kinh nghiệm.',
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
        benefits: ['Bao ăn ca', 'Thưởng tip', 'Xét tăng lương 3 tháng'],
        maxApplicants: 5,
        shifts: {
          create: [
            { dayOfWeek: 2, startTime: '18:00', endTime: '22:00', slotsNeeded: 2 },
            { dayOfWeek: 4, startTime: '18:00', endTime: '22:00', slotsNeeded: 2 },
            { dayOfWeek: 6, startTime: '17:00', endTime: '22:00', slotsNeeded: 3 },
          ],
        },
      },
    });

    await prisma.job.create({
      data: {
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
        benefits: ['Phụ cấp gửi xe', 'Thưởng doanh thu'],
        maxApplicants: 3,
        shifts: {
          create: [
            { dayOfWeek: 6, startTime: '09:00', endTime: '17:00', slotsNeeded: 1 },
            { dayOfWeek: 0, startTime: '09:00', endTime: '17:00', slotsNeeded: 1 },
          ],
        },
      },
    });

    await prisma.job.create({
      data: {
        employerId: employer2.id,
        title: 'Trợ giảng Tiếng Anh / Tin học cuối tuần',
        description: 'Hỗ trợ học viên thực hành bài tập tại trung tâm gần khu vực Quận 1.',
        category: JobCategory.tutoring,
        address: '45 Nguyễn Huệ, Bến Nghé',
        city: 'Hồ Chí Minh',
        district: 'Quận 1',
        latitude: 10.774636,
        longitude: 106.701447,
        salaryType: SalaryType.hourly,
        salaryAmount: 65000,
        workScheduleType: WorkScheduleType.flexible,
        totalHoursPerWeek: 12,
        requiredSkills: ['Giao tiếp', 'Tin học văn phòng', 'JavaScript'],
        benefits: ['Môi trường chuyên nghiệp', 'Hỗ trợ chứng nhận thực tập'],
        maxApplicants: 4,
        shifts: {
          create: [{ dayOfWeek: 6, startTime: '14:00', endTime: '18:00', slotsNeeded: 2 }],
        },
      },
    });

    await prisma.conversation.create({
      data: {
        jobId: job1.id,
        studentId: student1.id,
        employerId: employer1.id,
        messages: {
          create: [
            {
              senderId: student1.id,
              content: 'Chào anh Cường, em có thể làm ca tối T3, T5 và T7 ạ!',
            },
            {
              senderId: employer1.id,
              content: 'Chào An, hồ sơ em rất phù hợp. Em nộp đơn để anh xếp lịch trao đổi nhé!',
            },
          ],
        },
      },
    });
  }

  console.log('✅ Seed v3 completed');
}

main()
  .catch((e) => {
    console.error('❌ Seed error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
