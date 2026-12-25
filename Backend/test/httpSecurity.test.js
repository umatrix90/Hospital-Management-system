const test = require('node:test');
const assert = require('node:assert/strict');
const express = require('express');
require('express-async-errors');
const { hashPassword } = require('../security/passwords');
const dbPath = require.resolve('../database/db');
const user = { id: 'owner', email: 'owner@example.test', role: 'admin', password: 'not-a-real-hash' };
const doctor = { id: 'doc1', name: 'Doctor', email: 'doctor@example.test', role: 'doctor', password: hashPassword('test-password-123') };
const receptionist = { id: 'rec1', name: 'Receptionist', email: 'reception@example.test', role: 'receptionist', password: hashPassword('test-password-123') };
const users = [user, doctor, receptionist];
let resetData;
const db = {
  getAll: async table => table === 'users' ? users : [],
  getById: async (_table, id) => users.find(item => item.id === id) || null,
  insert: async (_table, data) => data,
  exportAll: async () => ({ users, patients: [], settings: [{ id: 'hospital', hospitalName: 'Hospital', apiKey: 'secret-value' }] }),
  replaceData: async data => { resetData = data; }
};
require.cache[dbPath] = { id: dbPath, filename: dbPath, loaded: true, exports: db };
const { authenticate, requireAuth, requireAdmin } = require('../middleware/authMiddleware');
const { signToken } = require('../security/tokens');
const config = require('../config/config');
const app = express();
app.use(express.json());
app.use(authenticate);
app.use('/auth', require('../routes/authRoutes'));
app.use('/sync', requireAuth, requireAdmin, require('../routes/syncRoutes'));
app.use('/api', require('../routes'));

test('HTTP routes enforce admin access, hide password hashes, and limit failed logins', async () => {
  const server = await new Promise(resolve => {
    const instance = app.listen(0, '127.0.0.1', () => resolve(instance));
  });
  try {
    const base = `http://127.0.0.1:${server.address().port}`;
    const post = { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}' };
    assert.equal((await fetch(`${base}/auth/register`, post)).status, 401);
    assert.equal((await fetch(`${base}/sync/reset`, post)).status, 401);
    const token = signToken(user.id, config.jwtSecret);
    const sync = await fetch(`${base}/sync`, { headers: { authorization: `Bearer ${token}` } });
    assert.equal(sync.status, 200);
    assert.equal('password' in (await sync.json()).data.users[0], false);
    for (const staff of [doctor, receptionist]) {
      const login = await fetch(`${base}/api/auth/login`, {
        method: 'POST', headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ email: staff.email, password: 'test-password-123' })
      });
      assert.equal(login.status, 200);
      const staffToken = (await login.json()).token;
      const headers = { authorization: `Bearer ${staffToken}` };
      const staffSync = await fetch(`${base}/api/sync`, { headers });
      assert.equal(staffSync.status, 200);
      const staffData = (await staffSync.json()).data;
      assert.deepEqual(staffData.users.map(item => item.id), [staff.id]);
      assert.equal('password' in staffData.users[0], false);
      assert.equal('apiKey' in staffData.settings[0], false);
      assert.equal((await fetch(`${base}/api/patients`, { headers })).status, 200);
      assert.equal((await fetch(`${base}/api/settings`, { headers })).status, 403);
      assert.equal((await fetch(`${base}/api/auth/users`, { headers })).status, 403);
      assert.equal((await fetch(`${base}/api/sync/backup`, { headers })).status, 403);
      assert.equal((await fetch(`${base}/api/sync/reset`, { method: 'POST', headers })).status, 403);
      assert.equal((await fetch(`${base}/api/sync/restore`, { method: 'POST', headers })).status, 403);
      assert.equal((await fetch(`${base}/api/sync`, { method: 'POST', headers })).status, 403);
      assert.equal((await fetch(`${base}/api/auth/register`, { ...post, headers: { ...post.headers, ...headers } })).status, 403);
    }
    const reset = await fetch(`${base}/sync/reset`, { ...post, headers: { ...post.headers, authorization: `Bearer ${token}` } });
    assert.equal(reset.status, 200);
    assert.equal('users' in resetData, false);
    for (let attempt = 0; attempt < 10; attempt++) {
      const response = await fetch(`${base}/auth/login`, {
        method: 'POST', headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ email: 'unknown@example.test', password: 'incorrect' })
      });
      assert.equal(response.status, 401);
    }
    const blocked = await fetch(`${base}/auth/login`, post);
    assert.equal(blocked.status, 429);
  } finally {
    await new Promise((resolve, reject) => server.close(error => error ? reject(error) : resolve()));
  }
});
