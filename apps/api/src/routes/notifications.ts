import type { FastifyInstance } from 'fastify';
import { prisma } from '@ptb/db';
import { authenticate } from '../plugins/auth.js';

export async function notificationRoutes(app: FastifyInstance) {
  app.get('/', { preHandler: authenticate }, async (request, reply) => {
    const userId = request.authUser!.userId;

    const [notifications, unreadCount] = await Promise.all([
      prisma.notification.findMany({
        where: { recipientId: userId },
        orderBy: { createdAt: 'desc' },
        take: 30,
      }),
      prisma.notification.count({
        where: { recipientId: userId, readAt: null },
      }),
    ]);

    return reply.send({ notifications, unreadCount });
  });

  app.patch('/:id/read', { preHandler: authenticate }, async (request, reply) => {
    const { id } = request.params as { id: string };
    const updated = await prisma.notification.updateMany({
      where: { id, recipientId: request.authUser!.userId, readAt: null },
      data: { readAt: new Date() },
    });

    if (updated.count === 0) {
      return reply.status(404).send({ error: 'Không tìm thấy thông báo' });
    }

    return reply.send({ message: 'Đã đánh dấu đã đọc' });
  });

  app.patch('/read-all', { preHandler: authenticate }, async (request, reply) => {
    await prisma.notification.updateMany({
      where: { recipientId: request.authUser!.userId, readAt: null },
      data: { readAt: new Date() },
    });

    return reply.send({ message: 'Đã đánh dấu tất cả là đã đọc' });
  });
}
