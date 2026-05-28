/** auth.js — Session management */
const Auth = (() => {
  const SESSION_KEY = 'hms_session';

  function login(email, password) {
    const users = DB.getAll('users');
    const user = users.find(u => u.email === email && u.password === password);
    if (!user) return { ok: false, msg: 'Invalid email or password.' };
    const session = { userId: user.id, name: user.name, role: user.role, avatar: user.avatar || user.name.substring(0,2).toUpperCase(), loginAt: new Date().toISOString() };
    sessionStorage.setItem(SESSION_KEY, JSON.stringify(session));
    return { ok: true, user: session };
  }

  function logout() {
    sessionStorage.removeItem(SESSION_KEY);
    window.location.href = 'index.html';
  }

  function getSession() {
    try { return JSON.parse(sessionStorage.getItem(SESSION_KEY)); } catch { return null; }
  }

  function requireAuth() {
    const s = getSession();
    if (!s) { window.location.href = 'index.html'; return null; }
    return s;
  }

  function isAdmin() { const s = getSession(); return s && s.role === 'admin'; }

  return { login, logout, getSession, requireAuth, isAdmin };
})();
