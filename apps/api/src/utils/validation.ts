import type { FastifyReply } from 'fastify';
import type { ZodSchema } from 'zod';

export function parseOrReply<T>(schema: ZodSchema<T>, data: unknown, reply: FastifyReply): T | null {
  const result = schema.safeParse(data);
  if (!result.success) {
    reply.status(400).send({
      error: 'Dữ liệu không hợp lệ',
      details: result.error.flatten().fieldErrors,
    });
    return null;
  }
  return result.data;
}
