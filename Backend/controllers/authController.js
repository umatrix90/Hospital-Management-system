const db = require('../database/db');
const crypto = require('crypto');
const config = require('../config/config');
const { hashPassword, verifyPassword } = require('../security/passwords');
const { signToken } = require('../security/tokens');

exports.setupStatus = async (req, res) => {
  res.json({ success: true, needsSetup: (await db.count('users')) === 0 });
};

exports.setupAdmin = async (req, res) => {
  const address = req.socket.remoteAddress;
  if (config.nodeEnv === 'production' || req.headers['x-forwarded-for'] || !['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(address)) {
    return res.status(403).json({ success: false, message: 'Initial setup is only available locally before deployment.' });
  }
  const { name, email, password } = req.body;
  if (typeof name !== 'string' || !name.trim() || typeof email !== 'string' || !email.trim() || typeof password !== 'string' || password.length < 8) {
    return res.status(400).json({ success: false, message: 'Name, email and a password of at least 8 characters are required.' });
  }
  try {
    const created = await db.withLock('first-admin', async connection => {
      if ((await db.getAll('users', connection)).length !== 0) return false;
      await db.insert('users', { id: `admin_${crypto.randomUUID()}`, name: name.trim(), email: email.trim().toLowerCase(), password: hashPassword(password), role: 'admin', avatar: name.trim().substring(0, 2).toUpperCase() }, connection);
      return true;
    });
    if (!created) return res.status(403).json({ success: false, message: 'Setup has already been completed.' });
  } catch (err) {
    if (err.code === '23505') return res.status(409).json({ success: false, message: 'Setup has already been completed.' });
    throw err;
  }
  res.status(201).json({ success: true, message: 'Admin account created.' });
};

exports.login = async (req, res) => {
  const { email, password } = req.body;
  if (typeof email !== 'string' || typeof password !== 'string' || !email.trim() || !password || email.length > 254 || password.length > 1024) {
    return res.status(400).json({ success: false, message: 'Email and password are required.' });
  }

  let user = (await db.getAll('users')).find(u => u.email.toLowerCase() === email.toLowerCase().trim());
  if (!user || !['admin', 'doctor', 'receptionist'].includes(user.role)) return res.status(401).json({ success: false, message: 'Invalid email or password.' });
  const passwordCheck = verifyPassword(password, user.password);

  if (!passwordCheck.valid) {
    return res.status(401).json({ success: false, message: 'Invalid email or password.' });
  }
  if (passwordCheck.needsUpgrade) {
    user = await db.update('users', user.id, { password: hashPassword(password) });
  }

  const sessionUser = {
    userId: user.id,
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    avatar: user.avatar || user.name.substring(0, 2).toUpperCase(),
    loginAt: new Date().toISOString()
  };

  const token = signToken(user.id, config.jwtSecret);

  // Log activity
  await db.insert('activity', {
    type: 'auth',
    msg: `User ${user.name} (${user.role}) logged in`,
    time: new Date().toISOString()
  });

  res.json({
    success: true,
    message: 'Login successful',
    token,
    user: sessionUser
  });
};

exports.register = async (req, res) => {
  const { name, email, password, role } = req.body;
  if (typeof name !== 'string' || !name.trim() || typeof email !== 'string' || !email.trim() || typeof password !== 'string' || password.length < 8 || !['admin', 'doctor', 'receptionist'].includes(role)) {
    return res.status(400).json({ success: false, message: 'Name, email, and a password of at least 8 characters are required.' });
  }

  const existing = await db.findOne('users', u => u.email.toLowerCase() === email.toLowerCase().trim());
  if (existing) {
    return res.status(400).json({ success: false, message: 'Email is already registered.' });
  }

  const newUser = await db.insert('users', {
    id: req.body.id,
    name,
    email: email.toLowerCase().trim(),
    password: hashPassword(password),
    role: role || 'receptionist',
    avatar: name.substring(0, 2).toUpperCase()
  });

  const { password: _, ...userSafe } = newUser;
  res.status(201).json({
    success: true,
    message: 'User registered successfully',
    data: userSafe
  });
};

exports.me = async (req, res) => {
  if (!req.user) {
    return res.status(401).json({ success: false, message: 'Not authenticated' });
  }
  const { password, ...safeUser } = req.user;
  res.json({ success: true, data: safeUser });
};

exports.getAllUsers = async (req, res) => {
  const users = (await db.getAll('users')).map(({ password, ...u }) => u);
  res.json({ success: true, data: users });
};

exports.updateUser = async (req, res) => {
  const existing = await db.getById('users', req.params.id);
  if (!existing) return res.status(404).json({ success: false, message: 'User not found.' });
  const { name, email, role, password, avatar } = req.body;
  if (role !== undefined && !['admin', 'doctor', 'receptionist'].includes(role)) return res.status(400).json({ success: false, message: 'Invalid role.' });
  if (req.params.id === req.user.id && role !== undefined && role !== 'admin') return res.status(400).json({ success: false, message: 'You cannot remove your own admin access.' });
  const updates = {};
  if (name !== undefined) updates.name = name;
  if (role !== undefined) updates.role = role;
  if (password !== undefined) {
    if (typeof password !== 'string' || password.length < 8) {
      return res.status(400).json({ success: false, message: 'Password must be at least 8 characters.' });
    }
    updates.password = hashPassword(password);
  }
  if (avatar !== undefined) updates.avatar = avatar;
  if (email !== undefined) {
    const normalized = email.toLowerCase().trim();
    const duplicate = await db.findOne('users', user => user.id !== existing.id && user.email.toLowerCase() === normalized);
    if (duplicate) return res.status(400).json({ success: false, message: 'Email is already registered.' });
    updates.email = normalized;
  }
  const { password: ignored, ...user } = await db.update('users', existing.id, updates);
  res.json({ success: true, data: user });
};

exports.deleteUser = async (req, res) => {
  if (req.params.id === req.user.id) return res.status(400).json({ success: false, message: 'You cannot delete your own account.' });
  if (!await db.remove('users', req.params.id)) return res.status(404).json({ success: false, message: 'User not found.' });
  res.json({ success: true, message: 'User deleted.' });
};

