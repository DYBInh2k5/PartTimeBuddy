import bcrypt from 'bcryptjs';
import type { FastifyInstance } from 'fastify';
import { prisma } from '@ptb/db';
import { LoginSchema, RefreshTokenSchema, RegisterSchema } from '@ptb/shared';
import {
  authenticate,
  hashToken,
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
} from '../plugins/auth.js';
import { parseOrReply } from '../utils/validation.js';

const REFRESH_TTL_MS = 7 * 24 * 60 * 60 * 1000;

async function issueTokenPair(userId: string, role: 'student' | 'employer' | 'admin') {
  const accessToken = signAccessToken({ userId, role });
  const refreshToken = signRefreshToken({ userId, role });

  await prisma.refreshToken.create({
    data: {
      userId,
      tokenHash: hashToken(refreshToken),
      expiresAt: new Date(Date.now() + REFRESH_TTL_MS),
    },
  });

  return { accessToken, refreshToken };
}

export async function authRoutes(app: FastifyInstance) {
  app.post('/register', async (request, reply) => {
    const body = parseOrReply(RegisterSchema, request.body, reply);
    if (!body) return;

    const existing = await prisma.user.findUnique({ where: { email: body.email } });
    if (existing) {
      return reply.status(409).send({ error: 'Email đã được sử dụng' });
    }

    const passwordHash = await bcrypt.hash(body.password, 12);

    const user = await prisma.user.create({
      data: {
        email: body.email,
        passwordHash,
        role: body.role,
        fullName: body.fullName,
        phone: body.phone,
        ...(body.role === 'student'
          ? { studentProfile: { create: {} } }
          : { employerProfile: { create: {} } }),
      },
      select: {
        id: true,
        email: true,
        role: true,
        fullName: true,
        phone: true,
        avatarUrl: true,
      },
    });

    const tokens = await issueTokenPair(user.id, user.role);

    return reply.status(201).send({
      message: 'Đăng ký thành công',
      ...tokens,
      user,
    });
  });

  app.post('/login', async (request, reply) => {
    const body = parseOrReply(LoginSchema, request.body, reply);
    if (!body) return;

    const user = await prisma.user.findUnique({ where: { email: body.email } });
    if (!user || !user.isActive) {
      return reply.status(401).send({ error: 'Email hoặc mật khẩu không đúng' });
    }

    const valid = await bcrypt.compare(body.password, user.passwordHash);
    if (!valid) {
      return reply.status(401).send({ error: 'Email hoặc mật khẩu không đúng' });
    }

    await prisma.user.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date() },
    });

    const tokens = await issueTokenPair(user.id, user.role);

    return reply.send({
      message: 'Đăng nhập thành công',
      ...tokens,
      user: {
        id: user.id,
        email: user.email,
        role: user.role,
        fullName: user.fullName,
        phone: user.phone,
        avatarUrl: user.avatarUrl,
      },
    });
  });

  app.post('/refresh', async (request, reply) => {
    const body = parseOrReply(RefreshTokenSchema, request.body, reply);
    if (!body) return;

    try {
      const payload = verifyRefreshToken(body.refreshToken);
      const tokenHash = hashToken(body.refreshToken);

      const stored = await prisma.refreshToken.findUnique({ where: { tokenHash } });
      if (!stored || stored.revokedAt || stored.expiresAt < new Date()) {
        return reply.status(401).send({ error: 'Refresh token không hợp lệ hoặc đã hết hạn' });
      }

      // Rotate refresh token
      await prisma.refreshToken.update({
        where: { id: stored.id },
        data: { revokedAt: new Date() },
      });

      const tokens = await issueTokenPair(payload.userId, payload.role);
      return reply.send(tokens);
    } catch {
      return reply.status(401).send({ error: 'Refresh token không hợp lệ' });
    }
  });

  app.post('/logout', async (request, reply) => {
    const body = parseOrReply(RefreshTokenSchema, request.body, reply);
    if (!body) return;

    await prisma.refreshToken.updateMany({
      where: { tokenHash: hashToken(body.refreshToken), revokedAt: null },
      data: { revokedAt: new Date() },
    });

    return reply.send({ message: 'Đã đăng xuất' });
  });

  app.get('/me', { preHandler: authenticate }, async (request, reply) => {
    const user = await prisma.user.findUnique({
      where: { id: request.authUser!.userId },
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
        isVerified: true,
        createdAt: true,
        studentProfile: { include: { availabilities: true } },
        employerProfile: true,
      },
    });

    if (!user) {
      return reply.status(404).send({ error: 'Không tìm thấy người dùng' });
    }

    return reply.send({ user });
  });
}
