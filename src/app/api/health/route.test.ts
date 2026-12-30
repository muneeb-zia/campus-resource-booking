/** @jest-environment node */
import { NextRequest } from 'next/server';
import { GET } from './route';

const call = () => GET(new NextRequest('http://localhost:3001/api/health'), {});

describe('GET /api/health', () => {
  beforeEach(() => {
    process.env.API_URL = 'http://api.test';
  });

  test('200 and api "up" when the booking API answers', async () => {
    jest.spyOn(global, 'fetch').mockResolvedValue(Response.json({ status: 'ok' }));
    const res = await call();
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({
      status: 'healthy',
      uptime: expect.any(Number),
      timestamp: expect.stringMatching(/^\d{4}-\d\d-\d\dT/),
      dependencies: { api: 'up' },
    });
  });

  test('503 and api "down" when it cannot be reached', async () => {
    jest.spyOn(global, 'fetch').mockRejectedValue(new TypeError('fetch failed'));
    const res = await call();
    expect(res.status).toBe(503);
    expect(await res.json()).toMatchObject({ status: 'unhealthy', dependencies: { api: 'down' } });
  });
});
