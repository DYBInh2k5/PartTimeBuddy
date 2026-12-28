import type { FastifyInstance } from 'fastify';
import { prisma } from '@ptb/db';
import { CreateConversationSchema, SendMessageSchema } from '@ptb/shared';
import { authenticate } from '../plugins/auth.js';
import { parseOrReply } from '../utils/validation.js';

export async function conversationRoutes(app: FastifyInstance) {
  app.get('/', { preHandler: authenticate }, async (request, reply) => {
    const userId = request.authUser!.userId;

    const conversations = await prisma.conversation.findMany({
      where: {
        OR: [{ studentId: userId }, { employerId: userId }],
      },
      include: {
        job: { select: { id: true, title: true } },
        student: { select: { id: true, fullName: true, avatarUrl: true } },
        employer: {
          select: {
            id: true,
            fullName: true,
            avatarUrl: true,
            employerProfile: { select: { companyName: true, verified: true } },
          },
        },
        messages: {
          orderBy: { createdAt: 'desc' },
          take: 1,
        },
      },
      orderBy: { updatedAt: 'desc' },
    });

    return reply.send({ conversations });
  });

  app.post('/', { preHandler: authenticate }, async (request, reply) => {
    const body = parseOrReply(CreateConversationSchema, request.body, reply);
    if (!body) return;

    const userId = request.authUser!.userId;
    const role = request.authUser!.role;

    const job = await prisma.job.findUnique({ where: { id: body.jobId } });
    if (!job) {
      return reply.status(404).send({ error: 'Không tìm thấy việc làm' });
    }

    const studentId = role === 'student' ? userId : body.recipientId;
    const employerId = job.employerId;

    if (!studentId) {
      return reply.status(400).send({ error: 'Thiếu thông tin sinh viên để tạo hội thoại' });
    }

    const conversation = await prisma.conversation.upsert({
      where: {
        jobId_studentId_employerId: {
          jobId: job.id,
          studentId,
          employerId,
        },
      },
      create: {
        jobId: job.id,
        studentId,
        employerId,
        ...(body.initialMessage
          ? {
              messages: {
                create: {
                  senderId: userId,
                  content: body.initialMessage,
                },
              },
            }
          : {}),
      },
      update: {},
      include: {
        job: { select: { id: true, title: true } },
        student: { select: { id: true, fullName: true } },
        employer: { select: { id: true, fullName: true } },
      },
    });

    return reply.status(201).send({ conversation });
  });

  app.get('/:id/messages', { preHandler: authenticate }, async (request, reply) => {
    const { id } = request.params as { id: string };
    const userId = request.authUser!.userId;

    const conversation = await prisma.conversation.findUnique({
      where: { id },
      include: {
        job: { select: { id: true, title: true } },
        student: { select: { id: true, fullName: true } },
        employer: {
          select: {
            id: true,
            fullName: true,
            employerProfile: { select: { companyName: true } },
          },
        },
      },
    });

    if (!conversation || (conversation.studentId !== userId && conversation.employerId !== userId)) {
      return reply.status(404).send({ error: 'Không tìm thấy hội thoại' });
    }

    await prisma.message.updateMany({
      where: { conversationId: id, senderId: { not: userId }, readAt: null },
      data: { readAt: new Date() },
    });

    const messages = await prisma.message.findMany({
      where: { conversationId: id },
      orderBy: { createdAt: 'asc' },
      take: 100,
    });

    return reply.send({ conversation, messages });
  });

  app.post('/:id/messages', { preHandler: authenticate }, async (request, reply) => {
    const { id } = request.params as { id: string };
    const body = parseOrReply(SendMessageSchema, request.body, reply);
    if (!body) return;

    const userId = request.authUser!.userId;
    const conversation = await prisma.conversation.findUnique({ where: { id } });

    if (!conversation || (conversation.studentId !== userId && conversation.employerId !== userId)) {
      return reply.status(404).send({ error: 'Không tìm thấy hội thoại' });
    }

    const recipientId =
      conversation.studentId === userId ? conversation.employerId : conversation.studentId;

    const message = await prisma.$transaction(async (tx) => {
      const created = await tx.message.create({
        data: {
          conversationId: id,
          senderId: userId,
          content: body.content,
        },
      });

      await tx.conversation.update({
        where: { id },
        data: { updatedAt: new Date() },
      });

      await tx.notification.create({
        data: {
          recipientId,
          type: 'new_message',
          title: 'Tin nhắn mới',
          body: body.content.slice(0, 100),
          payload: { conversationId: id, jobId: conversation.jobId },
        },
      });

      return created;
    });

    return reply.status(201).send({ message });
  });
}
