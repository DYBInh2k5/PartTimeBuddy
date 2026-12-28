import cors from '@fastify/cors';
import helmet from '@fastify/helmet';
import rateLimit from '@fastify/rate-limit';
import Fastify from 'fastify';
import { env } from './config/env.js';
import { adminRoutes } from './routes/admin.js';
import { attendanceRoutes } from './routes/attendance.js';
import { authRoutes } from './routes/auth.js';
import { conversationRoutes } from './routes/conversations.js';
import { healthRoutes } from './routes/health.js';
import { jobRoutes } from './routes/jobs.js';
import { notificationRoutes } from './routes/notifications.js';
import { userRoutes } from './routes/users.js';

export function buildApp() {
  const app = Fastify({
    logger: env.NODE_ENV !== 'test',
  });

  app.register(helmet);
  app.register(cors, {
    origin: env.CORS_ORIGINS.split(',').map((o) => o.trim()),
    credentials: true,
  });
  app.register(rateLimit, {
    max: env.NODE_ENV === 'production' ? 100 : 1000,
    timeWindow: '15 minutes',
  });

  app.register(healthRoutes);
  app.register(authRoutes, { prefix: '/api/auth' });
  app.register(jobRoutes, { prefix: '/api/jobs' });
  app.register(userRoutes, { prefix: '/api/users' });
  app.register(notificationsRoutesCompat);
  app.register(conversationRoutes, { prefix: '/api/conversations' });
  app.register(attendanceRoutes, { prefix: '/api/attendance' });
  app.register(adminRoutes, { prefix: '/api/admin' });

  app.setErrorHandler((error, _request, reply) => {
    app.log.error(error);
    const err = error as Error & { statusCode?: number };
    const statusCode = err.statusCode ?? 500;
    return reply.status(statusCode).send({
      error:
        env.NODE_ENV === 'production' && statusCode >= 500
          ? 'Có lỗi xảy ra trên server'
          : err.message,
    });
  });

  return app;
}

async function notificationsRoutesCompat(app: ReturnType<typeof Fastify>) {
  await app.register(notificationRoutes, { prefix: '/api/notifications' });
}
