const db = require('../database/db');

exports.login = (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ success: false, message: 'Email and password are required.' });
  }

  const users = db.getAll('users');
  const user = users.find(u => u.email.toLowerCase() === email.toLowerCase().trim() && u.password === password);

  if (!user) {
    return res.status(401).json({ success: false, message: 'Invalid email or password.' });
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

  // Generate lightweight base64 auth token
  const token = Buffer.from(JSON.stringify(sessionUser)).toString('base64');

  // Log activity
  db.insert('activity', {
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

exports.register = (req, res) => {
  const { name, email, password, role } = req.body;
  if (!name || !email || !password) {
    return res.status(400).json({ success: false, message: 'Name, email, and password are required.' });
  }

  const existing = db.findOne('users', u => u.email.toLowerCase() === email.toLowerCase().trim());
  if (existing) {
    return res.status(400).json({ success: false, message: 'Email is already registered.' });
  }

  const newUser = db.insert('users', {
    name,
    email: email.toLowerCase().trim(),
    password,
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

exports.me = (req, res) => {
  if (!req.user) {
    return res.status(401).json({ success: false, message: 'Not authenticated' });
  }
  const { password, ...safeUser } = req.user;
  res.json({ success: true, data: safeUser });
};

exports.getAllUsers = (req, res) => {
  const users = db.getAll('users').map(({ password, ...u }) => u);
  res.json({ success: true, data: users });
};

