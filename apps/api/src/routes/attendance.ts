import crypto from 'node:crypto';
import type { FastifyInstance } from 'fastify';
import { prisma } from '@ptb/db';
import { CheckInQrSchema } from '@ptb/shared';
import { authenticate, requireRole } from '../plugins/auth.js';
import { parseOrReply } from '../utils/validation.js';

export async function attendanceRoutes(app: FastifyInstance) {
  // List attendance records for logged-in student or employer
  app.get('/', { preHandler: authenticate }, async (request, reply) => {
    const userId = request.authUser!.userId;
    const role = request.authUser!.role;

    const attendances = await prisma.shiftAttendance.findMany({
      where:
        role === 'student'
          ? { studentId: userId }
          : { job: { employerId: userId } },
      include: {
        job: { select: { id: true, title: true } },
        student: { select: { id: true, fullName: true } },
      },
      orderBy: { createdAt: 'desc' },
      take: 30,
    });

    return reply.send({ attendances });
  });

  // Employer issues a QR / check-in code for an accepted student
  app.post('/issue', { preHandler: requireRole('employer') }, async (request, reply) => {
    const { jobId, studentId } = (request.body ?? {}) as { jobId?: string; studentId?: string };
    if (!jobId || !studentId) {
      return reply.status(400).send({ error: 'Thiếu jobId hoặc studentId' });
    }

    const job = await prisma.job.findUnique({ where: { id: jobId } });
    if (!job || job.employerId !== request.authUser!.userId) {
      return reply.status(403).send({ error: 'Bạn không có quyền tạo mã chấm công cho tin này' });
    }

    const accepted = await prisma.application.findUnique({
      where: { jobId_studentId: { jobId, studentId } },
    });
    if (!accepted || accepted.status !== 'accepted') {
      return reply.status(400).send({ error: 'Sinh viên chưa ở trạng thái đã nhận (accepted)' });
    }

    const qrToken = `PTB-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
    const attendance = await prisma.shiftAttendance.create({
      data: {
        jobId,
        studentId,
        qrToken,
        status: 'issued',
      },
    });

    return reply.status(201).send({ message: 'Đã tạo mã QR chấm công', attendance });
  });

  // Student checks in using QR token
  app.post('/check-in', { preHandler: requireRole('student') }, async (request, reply) => {
    const body = parseOrReply(CheckInQrSchema, request.body, reply);
    if (!body) return;

    const record = await prisma.shiftAttendance.findUnique({
      where: { qrToken: body.qrToken },
    });

    if (!record || record.studentId !== request.authUser!.userId) {
      return reply.status(404).send({ error: 'Mã chấm công không hợp lệ' });
    }
    if (record.status !== 'issued') {
      return reply.status(400).send({ error: 'Mã chấm công này đã được check-in trước đó' });
    }

    const updated = await prisma.shiftAttendance.update({
      where: { id: record.id },
      data: { checkInAt: new Date(), status: 'checked_in' },
    });

    return reply.send({ message: 'Check-in ca làm thành công', attendance: updated });
  });

  // Student checks out using QR token and earns gamification points
  app.post('/check-out', { preHandler: requireRole('student') }, async (request, reply) => {
    const body = parseOrReply(CheckInQrSchema, request.body, reply);
    if (!body) return;

    const record = await prisma.shiftAttendance.findUnique({
      where: { qrToken: body.qrToken },
    });

    if (!record || record.studentId !== request.authUser!.userId) {
      return reply.status(404).send({ error: 'Mã chấm công không hợp lệ' });
    }
    if (record.status !== 'checked_in' || !record.checkInAt) {
      return reply.status(400).send({ error: 'Bạn cần check-in trước khi check-out' });
    }

    const now = new Date();
    const diffHours = Math.max(
      0.5,
      Number(((now.getTime() - record.checkInAt.getTime()) / (1000 * 60 * 60)).toFixed(2))
    );
    const pointsAwarded = Math.round(diffHours * 20);

    const updated = await prisma.$transaction(async (tx) => {
      const att = await tx.shiftAttendance.update({
        where: { id: record.id },
        data: {
          checkOutAt: now,
          hoursWorked: diffHours,
          pointsAwarded,
          status: 'completed',
        },
      });

      const profile = await tx.studentProfile.upsert({
        where: { userId: record.studentId },
        create: {
          userId: record.studentId,
          points: pointsAwarded,
          completedJobs: 1,
          level: 1,
        },
        update: {
          points: { increment: pointsAwarded },
          completedJobs: { increment: 1 },
        },
      });

      const newLevel = Math.max(1, Math.floor(profile.points / 200) + 1);
      if (newLevel !== profile.level) {
        await tx.studentProfile.update({
          where: { userId: record.studentId },
          data: { level: newLevel },
        });
      }

      return att;
    });

    return reply.send({
      message: `Check-out thành công! Bạn nhận được +${pointsAwarded} điểm uy tín.`,
      attendance: updated,
    });
  });
}
