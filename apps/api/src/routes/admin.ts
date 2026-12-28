import type { FastifyInstance } from 'fastify';
import { prisma } from '@ptb/db';
import { AdminToggleUserStatusSchema, AdminVerifyEmployerSchema } from '@ptb/shared';
import { requireRole } from '../plugins/auth.js';
import { parseOrReply } from '../utils/validation.js';

export async function adminRoutes(app: FastifyInstance) {
  app.get('/overview', { preHandler: requireRole('admin') }, async (_request, reply) => {
    const [totalUsers, totalJobs, activeJobs, totalApplications, employers, users] =
      await Promise.all([
        prisma.user.count(),
        prisma.job.count(),
        prisma.job.count({ where: { status: 'active' } }),
        prisma.application.count(),
        prisma.user.findMany({
          where: { role: 'employer' },
          select: {
            id: true,
            email: true,
            fullName: true,
            isActive: true,
            createdAt: true,
            employerProfile: true,
            _count: { select: { postedJobs: true } },
          },
          orderBy: { createdAt: 'desc' },
          take: 50,
        }),
        prisma.user.findMany({
          select: {
            id: true,
            email: true,
            fullName: true,
            role: true,
            isActive: true,
            createdAt: true,
          },
          orderBy: { createdAt: 'desc' },
          take: 50,
        }),
      ]);

    return reply.send({
      stats: { totalUsers, totalJobs, activeJobs, totalApplications },
      employers,
      users,
    });
  });

  app.patch(
    '/employers/:userId/verify',
    { preHandler: requireRole('admin') },
    async (request, reply) => {
      const { userId } = request.params as { userId: string };
      const body = parseOrReply(AdminVerifyEmployerSchema, request.body, reply);
      if (!body) return;

      const profile = await prisma.employerProfile.upsert({
        where: { userId },
        create: { userId, verified: body.verified },
        update: { verified: body.verified },
      });

      return reply.send({ message: 'Cập nhật xác minh thành công', employerProfile: profile });
    }
  );

  app.patch(
    '/users/:userId/status',
    { preHandler: requireRole('admin') },
    async (request, reply) => {
      const { userId } = request.params as { userId: string };
      const body = parseOrReply(AdminToggleUserStatusSchema, request.body, reply);
      if (!body) return;

      const user = await prisma.user.update({
        where: { id: userId },
        data: { isActive: body.isActive },
        select: { id: true, email: true, isActive: true },
      });

      return reply.send({ message: 'Cập nhật trạng thái tài khoản thành công', user });
    }
  );
}
