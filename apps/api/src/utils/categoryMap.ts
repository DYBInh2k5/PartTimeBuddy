import { JobCategory as PrismaJobCategory } from '@ptb/db';
import type { JobCategory } from '@ptb/shared';

const TO_PRISMA_CATEGORY: Record<JobCategory, PrismaJobCategory> = {
  'food-service': PrismaJobCategory.food_service,
  retail: PrismaJobCategory.retail,
  tutoring: PrismaJobCategory.tutoring,
  delivery: PrismaJobCategory.delivery,
  'office-work': PrismaJobCategory.office_work,
  'event-staff': PrismaJobCategory.event_staff,
  other: PrismaJobCategory.other,
};

const FROM_PRISMA_CATEGORY: Record<PrismaJobCategory, JobCategory> = {
  [PrismaJobCategory.food_service]: 'food-service',
  [PrismaJobCategory.retail]: 'retail',
  [PrismaJobCategory.tutoring]: 'tutoring',
  [PrismaJobCategory.delivery]: 'delivery',
  [PrismaJobCategory.office_work]: 'office-work',
  [PrismaJobCategory.event_staff]: 'event-staff',
  [PrismaJobCategory.other]: 'other',
};

export function toPrismaCategory(category: JobCategory): PrismaJobCategory {
  return TO_PRISMA_CATEGORY[category];
}

export function fromPrismaCategory(category: PrismaJobCategory): JobCategory {
  return FROM_PRISMA_CATEGORY[category];
}
