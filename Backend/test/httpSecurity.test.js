const test = require('node:test');
const assert = require('node:assert/strict');
const express = require('express');
require('express-async-errors');
const dbPath = require.resolve('../database/db');
const user = { id: 'owner', email: 'owner@example.test', role: 'admin', password: 'not-a-real-hash' };
let resetData;
const db = {
  getAll: async () => [user],
  getById: async (_table, id) => id === user.id ? user : null,
  exportAll: async () => ({ users: [user], patients: [] }),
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
