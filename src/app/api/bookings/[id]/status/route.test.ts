/** @jest-environment node */
import { NextRequest } from 'next/server';
import { PATCH } from './route';

const mockAuth = jest.fn();
jest.mock('@/auth', () => ({ auth: () => mockAuth() }));
jest.mock('next-auth/jwt', () => ({ getToken: async () => ({ accessToken: 'api-token' }) }));
jest.mock('next/cache', () => ({ revalidatePath: jest.fn() }));

const call = () =>
  PATCH(
    new NextRequest('http://localhost:3001/api/bookings/5/status', { method: 'PATCH', body: '{"status":"confirmed"}' }),
    { params: Promise.resolve({ id: '5' }) },
  );

describe('PATCH /api/bookings/:id/status checks the role itself, without the middleware', () => {
  let api: jest.SpyInstance;
  beforeEach(() => {
    process.env.API_URL = 'http://api.test';
    api = jest.spyOn(global, 'fetch').mockResolvedValue(Response.json({ data: { id: 5, resourceId: 2, status: 'confirmed' } }));
  });

  test('401 when nobody is logged in', async () => {
    mockAuth.mockResolvedValue(null);
    expect((await call()).status).toBe(401);
    expect(api).not.toHaveBeenCalled();
  });

  test('403 for a student', async () => {
    mockAuth.mockResolvedValue({ user: { name: 'Student One', role: 'student' } });
    expect((await call()).status).toBe(403);
    expect(api).not.toHaveBeenCalled();
  });

  test('200 for staff', async () => {
    mockAuth.mockResolvedValue({ user: { name: 'Lab Staff One', role: 'staff' } });
    expect((await call()).status).toBe(200);
    expect(api).toHaveBeenCalledTimes(1);
  });
});
