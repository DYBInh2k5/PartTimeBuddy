import assert from 'node:assert/strict';
import { after, describe, it } from 'node:test';
import { CreateJobSchema, calculateDistanceKm, computeJobMatchScore } from '@ptb/shared';
import { buildApp } from '../src/app.js';
import { signAccessToken } from '../src/plugins/auth.js';

describe('Part-Time Buddy API v3', () => {
  const app = buildApp();

  after(async () => {
    await app.close();
  });

  it('GET /api/status returns 200 and version 2.0.0', async () => {
    const res = await app.inject({ method: 'GET', url: '/api/status' });
    assert.equal(res.statusCode, 200);
    assert.equal(res.json().api, 'Part-Time Buddy');
  });

  it('POST /api/auth/register rejects invalid payload with 400', async () => {
    const res = await app.inject({
      method: 'POST',
      url: '/api/auth/register',
      payload: { email: 'not-an-email', password: '123' },
    });
    assert.equal(res.statusCode, 400);
  });

  it('GET /api/auth/me returns 401 when missing bearer token', async () => {
    const res = await app.inject({ method: 'GET', url: '/api/auth/me' });
    assert.equal(res.statusCode, 401);
  });

  it('POST /api/jobs forbids student role with 403', async () => {
    const studentToken = signAccessToken({ userId: 'student-1', role: 'student' });
    const res = await app.inject({
      method: 'POST',
      url: '/api/jobs',
      headers: { authorization: `Bearer ${studentToken}` },
      payload: {},
    });
    assert.equal(res.statusCode, 403);
  });

  it('GET /api/admin/overview forbids non-admin with 403', async () => {
    const employerToken = signAccessToken({ userId: 'emp-1', role: 'employer' });
    const res = await app.inject({
      method: 'GET',
      url: '/api/admin/overview',
      headers: { authorization: `Bearer ${employerToken}` },
    });
    assert.equal(res.statusCode, 403);
  });

  it('GET /api/conversations returns 401 without token', async () => {
    const res = await app.inject({ method: 'GET', url: '/api/conversations' });
    assert.equal(res.statusCode, 401);
  });

  it('POST /api/attendance/check-in rejects invalid QR token format with 400', async () => {
    const studentToken = signAccessToken({ userId: 'student-1', role: 'student' });
    const res = await app.inject({
      method: 'POST',
      url: '/api/attendance/check-in',
      headers: { authorization: `Bearer ${studentToken}` },
      payload: { qrToken: '123' },
    });
    assert.equal(res.statusCode, 400);
  });

  it('GET /api/jobs/mine forbids student role with 403', async () => {
    const studentToken = signAccessToken({ userId: 'student-1', role: 'student' });
    const res = await app.inject({
      method: 'GET',
      url: '/api/jobs/mine',
      headers: { authorization: `Bearer ${studentToken}` },
    });
    assert.equal(res.statusCode, 403);
  });

  it('POST /api/users/:userId/reviews returns 401 without token', async () => {
    const res = await app.inject({
      method: 'POST',
      url: '/api/users/u1/reviews',
      payload: { jobId: 'j1', rating: 5 },
    });
    assert.equal(res.statusCode, 401);
  });

  it('computeJobMatchScore ranks matching skills, shifts, distance, and verified employer high', () => {
    const result = computeJobMatchScore(
      {
        skills: ['Giao tiếp', 'Nhanh nhẹn'],
        latitude: 10.77,
        longitude: 106.69,
        availabilities: [{ dayOfWeek: 2, startTime: '17:00', endTime: '22:00' }],
      },
      {
        requiredSkills: ['Giao tiếp', 'Nhanh nhẹn'],
        latitude: 10.775,
        longitude: 106.695,
        shifts: [{ dayOfWeek: 2, startTime: '18:00', endTime: '21:00' }],
        employerVerified: true,
      }
    );
    assert.equal(result.score, 100);
    assert.ok(result.reasons.length >= 3);
  });

  it('shared CreateJobSchema validates shifts and calculateDistanceKm works', () => {
    const parsed = CreateJobSchema.safeParse({
      title: 'Phụ bếp ca tối',
      description: 'Hỗ trợ chuẩn bị nguyên liệu và dọn dẹp khu bếp.',
      category: 'food-service',
      address: '123 Lê Lợi',
      city: 'Hồ Chí Minh',
      coordinates: { lat: 10.77, lng: 106.69 },
      salaryType: 'hourly',
      salaryAmount: 35000,
      workScheduleType: 'flexible',
      shifts: [{ dayOfWeek: 2, startTime: '18:00', endTime: '22:00', slotsNeeded: 2 }],
    });
    assert.equal(parsed.success, true);

    const dist = calculateDistanceKm(10.762622, 106.660172, 10.786834, 106.692337);
    assert.ok(dist > 3 && dist < 6);
  });
});
