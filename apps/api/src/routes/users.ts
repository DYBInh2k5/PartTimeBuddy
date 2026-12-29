import type { FastifyInstance } from 'fastify';
import { prisma } from '@ptb/db';
import { CreateReviewSchema, UpdateMediaUrlSchema, UpdateProfileSchema } from '@ptb/shared';
import { authenticate, requireRole } from '../plugins/auth.js';
import { fromPrismaCategory } from '../utils/categoryMap.js';
import { parseOrReply } from '../utils/validation.js';

export async function userRoutes(app: FastifyInstance) {
  app.get('/dashboard', { preHandler: authenticate }, async (request, reply) => {
    const userId = request.authUser!.userId;
    const role = request.authUser!.role;

    if (role === 'student') {
      const [applicationsCount, acceptedCount, savedCount, unreadNotifications, profile] =
        await Promise.all([
          prisma.application.count({ where: { studentId: userId } }),
          prisma.application.count({ where: { studentId: userId, status: 'accepted' } }),
          prisma.savedJob.count({ where: { userId } }),
          prisma.notification.count({ where: { recipientId: userId, readAt: null } }),
          prisma.studentProfile.findUnique({ where: { userId } }),
        ]);

      return reply.send({
        role,
        stats: {
          applicationsCount,
          acceptedCount,
          savedCount,
          unreadNotifications,
          points: profile?.points ?? 0,
          level: profile?.level ?? 1,
        },
      });
    }

    if (role === 'employer') {
      const [jobsCount, activeJobsCount, totalApplicants, pendingApplicants, employerProfile] =
        await Promise.all([
          prisma.job.count({ where: { employerId: userId } }),
          prisma.job.count({ where: { employerId: userId, status: 'active' } }),
          prisma.application.count({ where: { job: { employerId: userId } } }),
          prisma.application.count({
            where: { job: { employerId: userId }, status: 'pending' },
          }),
          prisma.employerProfile.findUnique({ where: { userId } }),
        ]);

      return reply.send({
        role,
        stats: {
          jobsCount,
          activeJobsCount,
          totalApplicants,
          pendingApplicants,
          verified: employerProfile?.verified ?? false,
        },
      });
    }

    return reply.send({ role, stats: {} });
  });

  app.get('/saved-jobs', { preHandler: requireRole('student') }, async (request, reply) => {
    const saved = await prisma.savedJob.findMany({
      where: { userId: request.authUser!.userId },
      include: {
        job: {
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
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    return reply.send({
      jobs: saved.map((s) => ({
        ...s.job,
        category: fromPrismaCategory(s.job.category),
        savedAt: s.createdAt,
      })),
    });
  });

  app.put('/profile', { preHandler: authenticate }, async (request, reply) => {
    const body = parseOrReply(UpdateProfileSchema, request.body, reply);
    if (!body) return;

    const userId = request.authUser!.userId;
    const role = request.authUser!.role;

    const updated = await prisma.$transaction(async (tx) => {
      await tx.user.update({
        where: { id: userId },
        data: {
          ...(body.fullName !== undefined ? { fullName: body.fullName } : {}),
          ...(body.phone !== undefined ? { phone: body.phone } : {}),
          ...(body.gender !== undefined ? { gender: body.gender } : {}),
          ...(body.address !== undefined ? { address: body.address } : {}),
          ...(body.city !== undefined ? { city: body.city } : {}),
          ...(body.district !== undefined ? { district: body.district } : {}),
          ...(body.coordinates !== undefined
            ? { latitude: body.coordinates.lat, longitude: body.coordinates.lng }
            : {}),
        },
      });

      if (role === 'student' && body.studentProfile) {
        const sp = body.studentProfile;
        await tx.studentProfile.upsert({
          where: { userId },
          create: {
            userId,
            university: sp.university,
            major: sp.major,
            year: sp.year,
            skills: sp.skills ?? [],
            bio: sp.bio,
          },
          update: {
            ...(sp.university !== undefined ? { university: sp.university } : {}),
            ...(sp.major !== undefined ? { major: sp.major } : {}),
            ...(sp.year !== undefined ? { year: sp.year } : {}),
            ...(sp.skills !== undefined ? { skills: sp.skills } : {}),
            ...(sp.bio !== undefined ? { bio: sp.bio } : {}),
          },
        });

        if (sp.availabilities) {
          await tx.studentAvailability.deleteMany({ where: { studentId: userId } });
          if (sp.availabilities.length > 0) {
            await tx.studentAvailability.createMany({
              data: sp.availabilities.map((slot) => ({
                studentId: userId,
                dayOfWeek: slot.dayOfWeek,
                startTime: slot.startTime,
                endTime: slot.endTime,
              })),
            });
          }
        }
      }

      if (role === 'employer' && body.employerProfile) {
        const ep = body.employerProfile;
        await tx.employerProfile.upsert({
          where: { userId },
          create: {
            userId,
            companyName: ep.companyName,
            companySize: ep.companySize,
            industry: ep.industry,
            description: ep.description,
            website: ep.website || undefined,
          },
          update: {
            ...(ep.companyName !== undefined ? { companyName: ep.companyName } : {}),
            ...(ep.companySize !== undefined ? { companySize: ep.companySize } : {}),
            ...(ep.industry !== undefined ? { industry: ep.industry } : {}),
            ...(ep.description !== undefined ? { description: ep.description } : {}),
            ...(ep.website !== undefined ? { website: ep.website || null } : {}),
          },
        });
      }

      return tx.user.findUnique({
        where: { id: userId },
        select: {
          id: true,
          email: true,
          role: true,
          fullName: true,
          phone: true,
          avatarUrl: true,
          gender: true,
          address: true,
          city: true,
          district: true,
          latitude: true,
          longitude: true,
          studentProfile: { include: { availabilities: true } },
          employerProfile: true,
        },
      });
    });

    return reply.send({ message: 'Cập nhật hồ sơ thành công', user: updated });
  });

  app.post('/avatar', { preHandler: authenticate }, async (request, reply) => {
    const body = parseOrReply(UpdateMediaUrlSchema, request.body, reply);
    if (!body) return;

    const user = await prisma.user.update({
      where: { id: request.authUser!.userId },
      data: { avatarUrl: body.url },
      select: { id: true, avatarUrl: true },
    });

    return reply.send({ message: 'Cập nhật ảnh đại diện thành công', avatarUrl: user.avatarUrl });
  });

  app.post('/cv', { preHandler: requireRole('student') }, async (request, reply) => {
    const body = parseOrReply(UpdateMediaUrlSchema, request.body, reply);
    if (!body) return;

    const profile = await prisma.studentProfile.upsert({
      where: { userId: request.authUser!.userId },
      create: { userId: request.authUser!.userId, cvUrl: body.url },
      update: { cvUrl: body.url },
      select: { cvUrl: true },
    });

    return reply.send({ message: 'Cập nhật CV thành công', cvUrl: profile.cvUrl });
  });

  app.get('/applications', { preHandler: requireRole('student') }, async (request, reply) => {
    const applications = await prisma.application.findMany({
      where: { studentId: request.authUser!.userId },
      include: {
        job: {
          select: {
            id: true,
            title: true,
            city: true,
            district: true,
            salaryType: true,
            salaryAmount: true,
            employer: {
              select: {
                id: true,
                fullName: true,
                employerProfile: { select: { companyName: true, verified: true } },
              },
            },
          },
        },
      },
      orderBy: { appliedAt: 'desc' },
    });

    return reply.send({ applications });
  });

  app.get('/applicants', { preHandler: requireRole('employer') }, async (request, reply) => {
    const applications = await prisma.application.findMany({
      where: { job: { employerId: request.authUser!.userId } },
      include: {
        job: { select: { id: true, title: true } },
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

    return reply.send({ applicants: applications });
  });

  app.post('/:userId/reviews', { preHandler: authenticate }, async (request, reply) => {
    const { userId: targetUserId } = request.params as { userId: string };
    const body = parseOrReply(CreateReviewSchema, request.body, reply);
    if (!body) return;

    if (targetUserId === request.authUser!.userId) {
      return reply.status(400).send({ error: 'Không thể tự đánh giá chính mình' });
    }

    const review = await prisma.review.create({
      data: {
        jobId: body.jobId,
        reviewerId: request.authUser!.userId,
        targetUserId,
        rating: body.rating,
        comment: body.comment,
      },
    });

    return reply.status(201).send({ message: 'Đánh giá thành công', review });
  });

  app.get('/:userId/reviews', async (request, reply) => {
    const { userId } = request.params as { userId: string };
    const [reviews, agg] = await Promise.all([
      prisma.review.findMany({
        where: { targetUserId: userId },
        include: {
          reviewer: { select: { id: true, fullName: true, role: true } },
          job: { select: { id: true, title: true } },
        },
        orderBy: { createdAt: 'desc' },
        take: 20,
      }),
      prisma.review.aggregate({
        where: { targetUserId: userId },
        _avg: { rating: true },
        _count: { rating: true },
      }),
    ]);

    return reply.send({
      average: agg._avg.rating ? Number(agg._avg.rating.toFixed(1)) : 0,
      count: agg._count.rating,
      reviews,
    });
  });

  app.get('/leaderboard', async (_request, reply) => {
    const leaders = await prisma.studentProfile.findMany({
      include: {
        user: { select: { id: true, fullName: true, city: true, avatarUrl: true } },
      },
      orderBy: [{ points: 'desc' }, { completedJobs: 'desc' }],
      take: 10,
    });

    return reply.send({ leaders });
  });
}
