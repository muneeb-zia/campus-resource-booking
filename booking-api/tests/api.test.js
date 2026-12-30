// Contract tests against a running API (API_URL, default http://localhost:4000).
import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';

const BASE = process.env.API_URL || 'http://localhost:4000';
const tokens = {};
const created = [];

async function call(path, { method = 'GET', token, body, headers = {} } = {}) {
  const res = await fetch(`${BASE}/api/v1${path}`, {
    method,
    headers: {
      ...(body !== undefined && { 'Content-Type': 'application/json' }),
      ...(token && { Authorization: `Bearer ${token}` }),
      ...headers,
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  return { status: res.status, headers: res.headers, body: await res.json() };
}
const login = (username, password = 'pass1234') => call('/auth/login', { method: 'POST', body: { username, password } });
const book = async (resourceId, units, token = tokens.student) => {
  const r = await call('/bookings', { method: 'POST', token, body: { resourceId, units } });
  if (r.status === 201) created.push(r.body.data.id);
  return r;
};
const move = (id, status, token = tokens.staff) => call(`/bookings/${id}/status`, { method: 'PATCH', token, body: { status } });
const find = async (q) => (await call(`/resources?q=${encodeURIComponent(q)}`)).body.data[0];

before(async () => {
  tokens.student = (await login('student1')).body.accessToken;
  tokens.student2 = (await login('student2')).body.accessToken;
  tokens.staff = (await login('staff1')).body.accessToken;
});
// Give back every unit the tests took.
after(() => Promise.all(created.map((id) => move(id, 'cancelled'))));

test('login returns accessToken and the user with a role', async () => {
  const r = await login('student1');
  assert.equal(r.status, 200);
  assert.ok(r.body.accessToken);
  assert.equal(r.body.user.role, 'student');
  assert.equal(r.body.user.password_hash, undefined);
  assert.equal((await login('staff1')).body.user.role, 'staff');
});

test('login: wrong password and unknown user give the same 401, empty body gives 422', async () => {
  const wrong = await login('student2', 'nope');
  const unknown = await login('nobody', 'nope');
  assert.equal(wrong.status, 401);
  assert.deepEqual(wrong.body, unknown.body);
  assert.equal((await call('/auth/login', { method: 'POST', body: {} })).status, 422);
});

test('resources are public, paginated and searchable', async () => {
  const p1 = await call('/resources?page=1&limit=6');
  assert.equal(p1.status, 200);
  assert.equal(p1.body.data.length, 6);
  assert.deepEqual(p1.body.meta, { page: 1, limit: 6, total: 14, totalPages: 3 });
  const p2 = await call('/resources?page=2&limit=6');
  assert.notEqual(p1.body.data[0].id, p2.body.data[0].id);
  assert.equal((await call('/resources?q=arduino')).body.meta.total, 1);
  assert.equal((await call('/resources?q=%25')).body.meta.total, 0, '% is text, not a wildcard');
  assert.equal((await call('/resources?page=0')).status, 422);
});

test('one resource, and 404 for ids that do not exist', async () => {
  const r = await call('/resources/1');
  assert.equal(r.status, 200);
  assert.equal(typeof r.body.data.available, 'number');
  for (const id of ['999999', 'abc', '-1', '99999999999']) {
    assert.equal((await call(`/resources/${id}`)).status, 404, id);
  }
});

test('roles: 401 without a token, 403 for the wrong role', async () => {
  assert.equal((await call('/bookings/mine')).status, 401);
  assert.equal((await call('/bookings/mine', { token: 'not-a-token' })).status, 401);
  assert.equal((await call('/bookings/mine', { token: tokens.staff })).status, 403);
  assert.equal((await book(1, 1, tokens.staff)).status, 403);
  assert.equal((await call('/bookings', { token: tokens.student })).status, 403);
  assert.equal((await move(1, 'confirmed', tokens.student)).status, 403);
});

test('a booking is 201, takes units, and only its owner sees it in /mine', async () => {
  const item = await find('ESP32');
  const r = await book(item.id, 2);
  assert.equal(r.status, 201);
  assert.equal(r.body.data.status, 'pending');
  assert.equal((await find('ESP32')).available, item.available - 2);
  const has = async (token) => (await call('/bookings/mine', { token })).body.data.some((b) => b.id === r.body.data.id);
  assert.equal(await has(tokens.student), true);
  assert.equal(await has(tokens.student2), false);
});

test('invalid bookings are 422 and name the field', async () => {
  const item = await find('ESP32');
  for (const [body, field] of [
    [{}, 'resourceId'],
    [{ resourceId: item.id, units: 0 }, 'units'],
    [{ resourceId: item.id, units: 1.5 }, 'units'],
    [{ resourceId: item.id, units: '2' }, 'units'],
    [{ resourceId: 999999, units: 1 }, 'resourceId'],
  ]) {
    const r = await call('/bookings', { method: 'POST', token: tokens.student, body });
    assert.equal(r.status, 422, JSON.stringify(body));
    assert.ok(r.body.error.details.some((d) => d.field === field));
  }
});

test('409 when there are not enough units left', async () => {
  const item = await find('Saleae');
  const r = await book(item.id, item.available + 1);
  assert.equal(r.status, 409);
  assert.equal(r.body.error.code, 'NOT_ENOUGH_UNITS');
  assert.match(r.body.error.message, /^Not enough units left/);
});

test('8 parallel requests for the last unit: exactly one wins', async () => {
  const item = await find('RealSense');
  if (item.available > 1) await book(item.id, item.available - 1);
  const results = await Promise.all(Array.from({ length: 8 }, () => book(item.id, 1)));
  const statuses = results.map((r) => r.status).sort();
  assert.deepEqual(statuses, [201, ...Array(7).fill(409)]);
});

test('status only moves forward, and cancelling frees the units', async () => {
  const before = (await find('Hakko')).available;
  const id = (await book((await find('Hakko')).id, 1)).body.data.id;
  assert.equal((await move(id, 'completed')).status, 409, 'pending cannot skip to completed');
  assert.equal((await move(id, 'confirmed')).body.data.status, 'confirmed');
  assert.equal((await move(id, 'confirmed')).status, 409);
  assert.equal((await move(id, 'completed')).body.data.status, 'completed');
  assert.equal((await move(id, 'cancelled')).status, 409, 'completed is final');
  assert.equal((await find('Hakko')).available, before);
  assert.equal((await move(id, 'pending')).status, 422);
  assert.equal((await move(999999, 'confirmed')).status, 404);
});

test('correlation id is echoed, and an unsafe one is replaced', async () => {
  const good = await call('/resources', { headers: { 'x-correlation-id': 'trace-001' } });
  assert.equal(good.headers.get('x-correlation-id'), 'trace-001');
  const bad = await call('/resources', { headers: { 'x-correlation-id': 'bad id!' } });
  assert.match(bad.headers.get('x-correlation-id'), /^req-/);
});
