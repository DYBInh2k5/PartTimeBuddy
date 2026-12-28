export const USER_ROLES = ['student', 'employer', 'admin'] as const;
export type UserRole = (typeof USER_ROLES)[number];

export const GENDER_OPTIONS = ['male', 'female', 'other'] as const;
export type Gender = (typeof GENDER_OPTIONS)[number];

export const JOB_CATEGORIES = [
  'food-service',
  'retail',
  'tutoring',
  'delivery',
  'office-work',
  'event-staff',
  'other',
] as const;
export type JobCategory = (typeof JOB_CATEGORIES)[number];

export const JOB_CATEGORY_LABELS: Record<JobCategory, string> = {
  'food-service': 'F&B / Nhà hàng',
  retail: 'Bán lẻ / Cửa hàng',
  tutoring: 'Gia sư / Giảng dạy',
  delivery: 'Giao hàng',
  'office-work': 'Văn phòng / Admin',
  'event-staff': 'Sự kiện / PG-PB',
  other: 'Khác',
};

export const SALARY_TYPES = ['hourly', 'daily', 'fixed'] as const;
export type SalaryType = (typeof SALARY_TYPES)[number];

export const WORK_SCHEDULE_TYPES = ['flexible', 'fixed'] as const;
export type WorkScheduleType = (typeof WORK_SCHEDULE_TYPES)[number];

export const JOB_STATUSES = ['active', 'paused', 'closed', 'expired'] as const;
export type JobStatus = (typeof JOB_STATUSES)[number];

export const APPLICATION_STATUSES = [
  'pending',
  'shortlisted',
  'interview',
  'accepted',
  'rejected',
  'withdrawn',
] as const;
export type ApplicationStatus = (typeof APPLICATION_STATUSES)[number];

export const NOTIFICATION_TYPES = [
  'job_match',
  'application_update',
  'new_applicant',
  'new_message',
  'system',
] as const;
export type NotificationType = (typeof NOTIFICATION_TYPES)[number];

export const DAY_LABELS = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'] as const;
