import type { FastifyInstance } from 'fastify';
import { prisma, Prisma } from '@ptb/db';
import {
  ApplyJobSchema,
  CreateJobSchema,
  JobFilterSchema,
  UpdateApplicationStatusSchema,
  UpdateJobSchema,
  calculateDistanceKm,
  computeJobMatchScore,
} from '@ptb/shared';
import { requireRole } from '../plugins/auth.js';
import { fromPrismaCategory, toPrismaCategory } from '../utils/categoryMap.js';
import { parseOrReply } from '../utils/validation.js';

function serializeJob<T extends { category: Parameters<typeof fromPrismaCategory>[0] }>(job: T) {
  return {
    ...job,
    category: fromPrismaCategory(job.category),
  };
}

export async function jobRoutes(app: FastifyInstance) {
  // List jobs with filters + optional geo radius
  app.get('/', async (request, reply) => {
    const query = parseOrReply(JobFilterSchema, request.query, reply);
    if (!query) return;

    const where: Prisma.JobWhereInput = {
      status: query.status,
      ...(query.category ? { category: toPrismaCategory(query.category) } : {}),
      ...(query.workScheduleType ? { workScheduleType: query.workScheduleType } : {}),
      ...(query.city ? { city: { contains: query.city, mode: 'insensitive' } } : {}),
      ...(query.salaryMin !== undefined || query.salaryMax !== undefined
        ? {
            salaryAmount: {
              ...(query.salaryMin !== undefined ? { gte: query.salaryMin } : {}),
              ...(query.salaryMax !== undefined ? { lte: query.salaryMax } : {}),
            },
          }
        : {}),
      ...(query.search
        ? {
            OR: [
              { title: { contains: query.search, mode: 'insensitive' } },
              { description: { contains: query.search, mode: 'insensitive' } },
            ],
          }
        : {}),
    };

    const rawJobs = await prisma.job.findMany({
      where,
      include: {
        employer: {
          select: {
            id: true,
            fullName: true,
            avatarUrl: true,
            employerProfile: {
              select: { companyName: true, verified: true },
            },
          },
        },
        shifts: true,
        _count: { select: { applications: true } },
      },
      orderBy: { createdAt: 'desc' },
    });

    const page = query.page ?? 1;
    const limit = query.limit ?? 12;
    const radiusKm = query.radiusKm ?? 10;

    const filteredJobs =
      query.lat !== undefined && query.lng !== undefined
        ? rawJobs.filter(
            (job) =>
              job.latitude !== null &&
              job.longitude !== null &&
              calculateDistanceKm(query.lat!, query.lng!, job.latitude, job.longitude) <= radiusKm
          )
        : rawJobs;

    const total = filteredJobs.length;
    const start = (page - 1) * limit;
    const paginated = filteredJobs.slice(start, start + limit).map(serializeJob);

    return reply.send({
      jobs: paginated,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit),
      },
    });
  });

  // Smart recommended jobs for logged-in student
  app.get('/recommended', { preHandler: requireRole('student') }, async (request, reply) => {
    const student = await prisma.user.findUnique({
      where: { id: request.authUser!.userId },
      include: {
        studentProfile: { include: { availabilities: true } },
      },
    });

    if (!student) {
      return reply.status(404).send({ error: 'Không tìm thấy sinh viên' });
    }

    const activeJobs = await prisma.job.findMany({
      where: { status: 'active' },
      include: {
        employer: {
          select: {
            id: true,
            fullName: true,
            avatarUrl: true,
            employerProfile: { select: { companyName: true, verified: true } },
          },
        },
        shifts: true,
        _count: { select: { applications: true } },
      },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });

    const ranked = activeJobs
      .map((job) => {
        const match = computeJobMatchScore(
          {
            skills: student.studentProfile?.skills ?? [],
            latitude: student.latitude,
            longitude: student.longitude,
            availabilities: student.studentProfile?.availabilities ?? [],
          },
          {
            requiredSkills: job.requiredSkills,
            latitude: job.latitude,
            longitude: job.longitude,
            shifts: job.shifts,
            employerVerified: job.employer.employerProfile?.verified ?? false,
          }
        );

        return {
          ...serializeJob(job),
          matchScore: match.score,
          matchReasons: match.reasons,
          distanceKm: match.distanceKm,
        };
      })
      .sort((a, b) => b.matchScore - a.matchScore);

    return reply.send({ jobs: ranked });
  });

  // List jobs posted by logged-in employer (all statuses)
  app.get('/mine', { preHandler: requireRole('employer') }, async (request, reply) => {
    const jobs = await prisma.job.findMany({
      where: { employerId: request.authUser!.userId },
      include: {
        shifts: true,
        _count: { select: { applications: true } },
      },
      orderBy: { createdAt: 'desc' },
    });

    return reply.send({ jobs: jobs.map(serializeJob) });
  });

  // Get job detail
  app.get('/:id', async (request, reply) => {
    const { id } = request.params as { id: string };

    const job = await prisma.job.findUnique({
      where: { id },
      include: {
        employer: {
          select: {
            id: true,
            fullName: true,
            avatarUrl: true,
            employerProfile: true,
          },
        },
        shifts: true,
        _count: { select: { applications: true } },
      },
    });

    if (!job) {
      return reply.status(404).send({ error: 'Không tìm thấy việc làm' });
    }

    await prisma.job.update({
      where: { id },
      data: { views: { increment: 1 } },
    });

    return reply.send({ job: serializeJob(job) });
  });

  // Create job (employer only)
  app.post('/', { preHandler: requireRole('employer') }, async (request, reply) => {
    const body = parseOrReply(CreateJobSchema, request.body, reply);
    if (!body) return;

    const shifts = body.shifts ?? [];

    const job = await prisma.job.create({
      data: {
        employerId: request.authUser!.userId,
        title: body.title,
        description: body.description,
        category: toPrismaCategory(body.category),
        address: body.address,
        city: body.city,
        district: body.district,
        latitude: body.coordinates?.lat,
        longitude: body.coordinates?.lng,
        salaryType: body.salaryType,
        salaryAmount: body.salaryAmount,
        workScheduleType: body.workScheduleType,
        totalHoursPerWeek: body.totalHoursPerWeek,
        requiredSkills: body.requiredSkills,
        benefits: body.benefits,
        maxApplicants: body.maxApplicants,
        applicationDeadline: body.applicationDeadline ? new Date(body.applicationDeadline) : undefined,
        ...(shifts.length > 0
          ? {
              shifts: {
                create: shifts.map((s) => ({
                  dayOfWeek: s.dayOfWeek,
                  startTime: s.startTime,
                  endTime: s.endTime,
                  slotsNeeded: s.slotsNeeded,
                })),
              },
            }
          : {}),
      },
      include: {
        employer: {
          select: {
            id: true,
            fullName: true,
            employerProfile: { select: { companyName: true, verified: true } },
          },
        },
        shifts: true,
      },
    });

    return reply.status(201).send({
      message: 'Tạo việc làm thành công',
      job: serializeJob(job),
    });
  });

  // Update job (owner employer only)
  app.put('/:id', { preHandler: requireRole('employer') }, async (request, reply) => {
    const { id } = request.params as { id: string };
    const body = parseOrReply(UpdateJobSchema, request.body, reply);
    if (!body) return;

    const existing = await prisma.job.findUnique({ where: { id } });
    if (!existing) {
      return reply.status(404).send({ error: 'Không tìm thấy việc làm' });
    }
    if (existing.employerId !== request.authUser!.userId) {
      return reply.status(403).send({ error: 'Bạn không phải người đăng tin này' });
    }

    const updated = await prisma.job.update({
      where: { id },
      data: {
        ...(body.title !== undefined ? { title: body.title } : {}),
        ...(body.description !== undefined ? { description: body.description } : {}),
        ...(body.category !== undefined ? { category: toPrismaCategory(body.category) } : {}),
        ...(body.address !== undefined ? { address: body.address } : {}),
        ...(body.city !== undefined ? { city: body.city } : {}),
        ...(body.district !== undefined ? { district: body.district } : {}),
        ...(body.coordinates !== undefined
          ? { latitude: body.coordinates.lat, longitude: body.coordinates.lng }
          : {}),
        ...(body.salaryType !== undefined ? { salaryType: body.salaryType } : {}),
        ...(body.salaryAmount !== undefined ? { salaryAmount: body.salaryAmount } : {}),
        ...(body.workScheduleType !== undefined ? { workScheduleType: body.workScheduleType } : {}),
        ...(body.totalHoursPerWeek !== undefined ? { totalHoursPerWeek: body.totalHoursPerWeek } : {}),
        ...(body.requiredSkills !== undefined ? { requiredSkills: body.requiredSkills } : {}),
        ...(body.benefits !== undefined ? { benefits: body.benefits } : {}),
        ...(body.maxApplicants !== undefined ? { maxApplicants: body.maxApplicants } : {}),
        ...(body.status !== undefined ? { status: body.status } : {}),
      },
    });

    return reply.send({ message: 'Cập nhật việc làm thành công', job: serializeJob(updated) });
  });

  // Delete job (owner employer only)
  app.delete('/:id', { preHandler: requireRole('employer') }, async (request, reply) => {
    const { id } = request.params as { id: string };
    const existing = await prisma.job.findUnique({ where: { id } });

    if (!existing) {
      return reply.status(404).send({ error: 'Không tìm thấy việc làm' });
    }
    if (existing.employerId !== request.authUser!.userId) {
      return reply.status(403).send({ error: 'Bạn không phải người đăng tin này' });
    }

    await prisma.job.delete({ where: { id } });
    return reply.send({ message: 'Đã xóa việc làm' });
  });

  // Save / Unsave job (student)
  app.post('/:id/save', { preHandler: requireRole('student') }, async (request, reply) => {
    const { id } = request.params as { id: string };
    const job = await prisma.job.findUnique({ where: { id } });
    if (!job) return reply.status(404).send({ error: 'Không tìm thấy việc làm' });

    await prisma.savedJob.upsert({
      where: { userId_jobId: { userId: request.authUser!.userId, jobId: id } },
      create: { userId: request.authUser!.userId, jobId: id },
      update: {},
    });

    return reply.send({ message: 'Đã lưu việc làm', saved: true });
  });

  app.delete('/:id/save', { preHandler: requireRole('student') }, async (request, reply) => {
    const { id } = request.params as { id: string };
    await prisma.savedJob.deleteMany({
      where: { userId: request.authUser!.userId, jobId: id },
    });
    return reply.send({ message: 'Đã bỏ lưu việc làm', saved: false });
  });

  // Apply to job (student only)
  app.post('/:id/apply', { preHandler: requireRole('student') }, async (request, reply) => {
    const { id } = request.params as { id: string };
    const body = parseOrReply(ApplyJobSchema, request.body ?? {}, reply);
    if (!body) return;

    const [job, student] = await Promise.all([
      prisma.job.findUnique({
        where: { id },
        include: {
          shifts: true,
          employer: { select: { employerProfile: { select: { verified: true } } } },
        },
      }),
      prisma.user.findUnique({
        where: { id: request.authUser!.userId },
        include: { studentProfile: { include: { availabilities: true } } },
      }),
    ]);

    if (!job || job.status !== 'active') {
      return reply.status(404).send({ error: 'Việc làm không tồn tại hoặc đã đóng' });
    }

    const existing = await prisma.application.findUnique({
      where: {
        jobId_studentId: { jobId: id, studentId: request.authUser!.userId },
      },
    });
    if (existing) {
      return reply.status(409).send({ error: 'Bạn đã ứng tuyển việc làm này rồi' });
    }

    const match = computeJobMatchScore(
      {
        skills: student?.studentProfile?.skills ?? [],
        latitude: student?.latitude,
        longitude: student?.longitude,
        availabilities: student?.studentProfile?.availabilities ?? [],
      },
      {
        requiredSkills: job.requiredSkills,
        latitude: job.latitude,
        longitude: job.longitude,
        shifts: job.shifts,
        employerVerified: job.employer.employerProfile?.verified ?? false,
      }
    );

    const application = await prisma.$transaction(async (tx) => {
      const created = await tx.application.create({
        data: {
          jobId: id,
          studentId: request.authUser!.userId,
          coverMessage: body.coverMessage,
          matchScore: match.score,
        },
      });

      await tx.notification.create({
        data: {
          recipientId: job.employerId,
          type: 'new_applicant',
          title: 'Có ứng viên mới!',
          body: `${student?.fullName ?? 'Một sinh viên'} vừa ứng tuyển "${job.title}" (${match.score}% phù hợp).`,
          payload: { jobId: job.id, applicationId: created.id },
        },
      });

      return created;
    });

    return reply.status(201).send({ message: 'Ứng tuyển thành công', application });
  });

  // Withdraw application (student only)
  app.patch('/:id/withdraw', { preHandler: requireRole('student') }, async (request, reply) => {
    const { id } = request.params as { id: string };
    const updated = await prisma.application.updateMany({
      where: {
        jobId: id,
        studentId: request.authUser!.userId,
        status: { in: ['pending', 'shortlisted', 'interview'] },
      },
      data: { status: 'withdrawn', reviewedAt: new Date() },
    });

    if (updated.count === 0) {
      return reply.status(404).send({ error: 'Không thể rút đơn ứng tuyển này' });
    }

    return reply.send({ message: 'Đã rút đơn ứng tuyển' });
  });

  // List applications for a job (owner employer only)
  app.get('/:id/applications', { preHandler: requireRole('employer') }, async (request, reply) => {
    const { id } = request.params as { id: string };
    const job = await prisma.job.findUnique({ where: { id } });

    if (!job) {
      return reply.status(404).send({ error: 'Không tìm thấy việc làm' });
    }
    if (job.employerId !== request.authUser!.userId) {
      return reply.status(403).send({ error: 'Bạn không có quyền xem ứng viên của tin này' });
    }

    const applications = await prisma.application.findMany({
      where: { jobId: id },
      include: {
        student: {
          select: {
            id: true,
            fullName: true,
            email: true,
            phone: true,
            avatarUrl: true,
            studentProfile: true,
          },
        },
      },
      orderBy: [{ matchScore: 'desc' }, { appliedAt: 'desc' }],
    });

    return reply.send({ applications });
  });

  // Update application status (owner employer only)
  app.patch(
    '/:id/applications/:applicationId',
    { preHandler: requireRole('employer') },
    async (request, reply) => {
      const { id, applicationId } = request.params as { id: string; applicationId: string };
      const body = parseOrReply(UpdateApplicationStatusSchema, request.body, reply);
      if (!body) return;

      const job = await prisma.job.findUnique({ where: { id } });
      if (!job) {
        return reply.status(404).send({ error: 'Không tìm thấy việc làm' });
      }
      if (job.employerId !== request.authUser!.userId) {
        return reply.status(403).send({ error: 'Bạn không có quyền cập nhật đơn ứng tuyển này' });
      }

      const application = await prisma.application.findFirst({
        where: { id: applicationId, jobId: id },
      });
      if (!application) {
        return reply.status(404).send({ error: 'Không tìm thấy đơn ứng tuyển' });
      }

      const updated = await prisma.$transaction(async (tx) => {
        const res = await tx.application.update({
          where: { id: applicationId },
          data: { status: body.status, reviewedAt: new Date() },
        });

        await tx.notification.create({
          data: {
            recipientId: application.studentId,
            type: 'application_update',
            title: 'Cập nhật đơn ứng tuyển',
            body: `Đơn ứng tuyển "${job.title}" đã chuyển sang trạng thái: ${body.status}.`,
            payload: { jobId: job.id, applicationId: res.id, status: body.status },
          },
        });

        return res;
      });

      return reply.send({ message: 'Cập nhật trạng thái thành công', application: updated });
    }
  );
}
