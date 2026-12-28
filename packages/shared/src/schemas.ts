import { z } from 'zod';
import {
  APPLICATION_STATUSES,
  GENDER_OPTIONS,
  JOB_CATEGORIES,
  JOB_STATUSES,
  SALARY_TYPES,
  USER_ROLES,
  WORK_SCHEDULE_TYPES,
} from './enums.js';

export const CoordinatesSchema = z.object({
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
});

export const RegisterSchema = z.object({
  email: z.string().email('Email không hợp lệ').toLowerCase().trim(),
  password: z.string().min(6, 'Mật khẩu tối thiểu 6 ký tự').max(100),
  role: z.enum(['student', 'employer']),
  fullName: z.string().min(2, 'Họ tên tối thiểu 2 ký tự').max(100).trim(),
  phone: z.string().min(8).max(20).optional(),
});

export const LoginSchema = z.object({
  email: z.string().email('Email không hợp lệ').toLowerCase().trim(),
  password: z.string().min(1, 'Vui lòng nhập mật khẩu'),
});

export const RefreshTokenSchema = z.object({
  refreshToken: z.string().min(1),
});

export const AvailabilitySlotSchema = z.object({
  dayOfWeek: z.number().int().min(0).max(6),
  startTime: z.string().regex(/^\d{2}:\d{2}$/, 'Định dạng HH:mm'),
  endTime: z.string().regex(/^\d{2}:\d{2}$/, 'Định dạng HH:mm'),
});

export const JobShiftSchema = AvailabilitySlotSchema.extend({
  slotsNeeded: z.number().int().min(1).max(100).default(1),
});

export const UpdateProfileSchema = z.object({
  fullName: z.string().min(2).max(100).trim().optional(),
  phone: z.string().max(20).optional(),
  gender: z.enum(GENDER_OPTIONS).optional(),
  address: z.string().max(255).optional(),
  city: z.string().max(100).optional(),
  district: z.string().max(100).optional(),
  coordinates: CoordinatesSchema.optional(),
  studentProfile: z
    .object({
      university: z.string().max(150).optional(),
      major: z.string().max(150).optional(),
      year: z.number().int().min(1).max(7).optional(),
      skills: z.array(z.string().trim().min(1)).max(30).optional(),
      bio: z.string().max(1000).optional(),
      availabilities: z.array(AvailabilitySlotSchema).max(21).optional(),
    })
    .optional(),
  employerProfile: z
    .object({
      companyName: z.string().max(150).optional(),
      companySize: z.string().max(50).optional(),
      industry: z.string().max(100).optional(),
      description: z.string().max(2000).optional(),
      website: z.string().url().optional().or(z.literal('')),
    })
    .optional(),
});

export const CreateJobSchema = z.object({
  title: z.string().min(3, 'Tiêu đề tối thiểu 3 ký tự').max(150).trim(),
  description: z.string().min(10, 'Mô tả tối thiểu 10 ký tự').max(5000),
  category: z.enum(JOB_CATEGORIES),
  address: z.string().min(3).max(255),
  city: z.string().min(2).max(100),
  district: z.string().max(100).optional(),
  coordinates: CoordinatesSchema.optional(),
  salaryType: z.enum(SALARY_TYPES),
  salaryAmount: z.number().positive('Mức lương phải lớn hơn 0'),
  workScheduleType: z.enum(WORK_SCHEDULE_TYPES),
  totalHoursPerWeek: z.number().int().min(1).max(60).optional(),
  requiredSkills: z.array(z.string().trim().min(1)).max(20).default([]),
  benefits: z.array(z.string().trim().min(1)).max(20).default([]),
  shifts: z.array(JobShiftSchema).max(21).default([]),
  maxApplicants: z.number().int().min(1).max(500).default(10),
  applicationDeadline: z.string().datetime().optional(),
});

export const UpdateJobSchema = CreateJobSchema.partial().extend({
  status: z.enum(JOB_STATUSES).optional(),
});

export const JobFilterSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(12),
  category: z.enum(JOB_CATEGORIES).optional(),
  city: z.string().optional(),
  salaryMin: z.coerce.number().nonnegative().optional(),
  salaryMax: z.coerce.number().nonnegative().optional(),
  workScheduleType: z.enum(WORK_SCHEDULE_TYPES).optional(),
  lat: z.coerce.number().min(-90).max(90).optional(),
  lng: z.coerce.number().min(-180).max(180).optional(),
  radiusKm: z.coerce.number().positive().max(100).default(10),
  search: z.string().trim().optional(),
  status: z.enum(JOB_STATUSES).default('active'),
});

export const ApplyJobSchema = z.object({
  coverMessage: z.string().max(1000).optional(),
});

export const UpdateApplicationStatusSchema = z.object({
  status: z.enum(APPLICATION_STATUSES),
});

export const CreateReviewSchema = z.object({
  jobId: z.string().min(1),
  rating: z.number().int().min(1).max(5),
  comment: z.string().max(1000).optional(),
});

export const CreateConversationSchema = z.object({
  jobId: z.string().min(1),
  recipientId: z.string().min(1).optional(),
  initialMessage: z.string().min(1).max(2000).optional(),
});

export const SendMessageSchema = z.object({
  content: z.string().min(1, 'Tin nhắn không được rỗng').max(2000).trim(),
});

export const AdminVerifyEmployerSchema = z.object({
  verified: z.boolean(),
});

export const AdminToggleUserStatusSchema = z.object({
  isActive: z.boolean(),
});

export const CheckInQrSchema = z.object({
  qrToken: z.string().min(6, 'Mã QR không hợp lệ'),
});

export const UpdateMediaUrlSchema = z.object({
  url: z
    .string()
    .min(1)
    .max(500_000)
    .refine(
      (v) => v.startsWith('https://') || v.startsWith('http://') || v.startsWith('data:'),
      'URL hoặc Data URI không hợp lệ'
    ),
});

export type RegisterInput = z.infer<typeof RegisterSchema>;
export type LoginInput = z.infer<typeof LoginSchema>;
export type UpdateProfileInput = z.infer<typeof UpdateProfileSchema>;
export type CreateJobInput = z.infer<typeof CreateJobSchema>;
export type UpdateJobInput = z.infer<typeof UpdateJobSchema>;
export type JobFilterInput = z.infer<typeof JobFilterSchema>;
export type ApplyJobInput = z.infer<typeof ApplyJobSchema>;
export type UpdateApplicationStatusInput = z.infer<typeof UpdateApplicationStatusSchema>;
export type CreateReviewInput = z.infer<typeof CreateReviewSchema>;
export type CreateConversationInput = z.infer<typeof CreateConversationSchema>;
export type SendMessageInput = z.infer<typeof SendMessageSchema>;
export type UserRoleType = (typeof USER_ROLES)[number];
