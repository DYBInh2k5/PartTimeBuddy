import assert from 'node:assert/strict';
import { after, describe, it } from 'node:test';
import { CreateJobSchema, calculateDistanceKm } from '@ptb/shared';
import { buildApp } from '../src/app.js';
import { signAccessToken } from '../src/plugins/auth.js';

describe('Part-Time Buddy API v2', () => {
  const app = buildApp();

  after(async () => {
    await app.close();
  });

  it('GET /api/status returns 200 and version 2.0.0', async () => {
    const res = await app.inject({ method: 'GET', url: '/api/status' });
    assert.equal(res.statusCode, 200);
    const body = res.json();
    assert.equal(body.api, 'Part-Time Buddy');
    assert.equal(body.version, '2.0.0');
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

  it('shared CreateJobSchema validates coordinates and calculateDistanceKm works', () => {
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
    });
    assert.equal(parsed.success, true);

    const dist = calculateDistanceKm(10.762622, 106.660172, 10.786834, 106.692337);
    assert.ok(dist > 3 && dist < 6);
  });
});
