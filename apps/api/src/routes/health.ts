import type { FastifyInstance } from 'fastify';
import { prisma } from '@ptb/db';

export async function healthRoutes(app: FastifyInstance) {
  app.get('/health', async (_request, reply) => {
    let database = 'disconnected';
    try {
      await prisma.$queryRaw`SELECT 1`;
      database = 'connected';
    } catch {
      database = 'disconnected';
    }

    return reply.send({
      status: 'OK',
      message: 'Part-Time Buddy API v2 đang hoạt động',
      version: '2.0.0',
      database,
      timestamp: new Date().toISOString(),
    });
  });

  app.get('/api/status', async () => ({
    api: 'Part-Time Buddy',
    version: '2.0.0',
    timestamp: new Date().toISOString(),
  }));
}
