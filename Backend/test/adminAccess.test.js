const test = require('node:test');
const assert = require('node:assert/strict');

const dbPath = require.resolve('../database/db');
let users = [];
const db = {
  withLock: async (_name, action) => action({}),
  getAll: async () => users,
  count: async () => users.length,
  insert: async (_table, user) => { users.push(user); return user; }
};
require.cache[dbPath] = { id: dbPath, filename: dbPath, loaded: true, exports: db };
const auth = require('../controllers/authController');
const { requireAdmin, authenticate } = require('../middleware/authMiddleware');

function response() {
  return { code: 200, status(code) { this.code = code; return this; }, json(body) { this.body = body; return this; } };
}

test('only a local request can create the first admin and setup cannot be repeated', async () => {
  users = [];
  const request = { socket: { remoteAddress: '127.0.0.1' }, headers: {}, body: { name: 'Owner', email: 'owner@example.test', password: 'a strong test password' } };
  const remote = response();
  await auth.setupAdmin({ ...request, headers: { 'x-forwarded-for': '192.0.2.1' } }, remote);
  assert.equal(remote.code, 403);
  assert.equal(users.length, 0);
  const first = response();
  await auth.setupAdmin(request, first);
  assert.equal(first.code, 201);
  assert.equal(users[0].role, 'admin');
  assert.notEqual(users[0].password, request.body.password);
  const again = response();
  await auth.setupAdmin(request, again);
  assert.equal(again.code, 403);
  assert.equal(users.length, 1);
});

test('admin access rejects non-admins and accepts admins', () => {
  const denied = response();
  requireAdmin({ user: { role: 'receptionist' } }, denied, () => assert.fail('non-admin admitted'));
  assert.equal(denied.code, 403);
  let admitted = false;
  requireAdmin({ user: { role: 'admin' } }, response(), () => { admitted = true; });
  assert.equal(admitted, true);
});

test('an X-User-Id header does not authenticate', async () => {
  const request = { headers: { 'x-user-id': 'admin-id' } };
  await authenticate(request, response(), () => {});
  assert.equal(request.user, undefined);
});
