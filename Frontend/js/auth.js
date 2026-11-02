/** auth.js — Session & Token management */
const Auth = (() => {
  const SESSION_KEY = 'hms_session';
  const TOKEN_KEY = 'hms_token';

  async function login(email, password) {
    // 1. Try Backend API first if reachable
    try {
      const res = await fetch(`${API_BASE}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      });
      const data = await res.json();
      if (res.ok && data.success && data.user) {
        sessionStorage.setItem(SESSION_KEY, JSON.stringify(data.user));
        if (data.token) sessionStorage.setItem(TOKEN_KEY, data.token);
        return { ok: true, user: data.user };
      } else if (res.status === 400 || res.status === 401) {
        return { ok: false, msg: data.message || 'Invalid email or password.' };
      }
    } catch {
      // Backend is offline or not running; fallback to local DB
    }

    // 2. Offline / Local fallback
    const users = DB.getAll('users');
    const user = users.find(u => u.email.toLowerCase() === email.toLowerCase() && u.password === password);
    if (!user) return { ok: false, msg: 'Invalid email or password.' };

    const session = {
      userId: user.id,
      id: user.id,
      name: user.name,
      role: user.role,
      avatar: user.avatar || user.name.substring(0,2).toUpperCase(),
      loginAt: new Date().toISOString()
    };
    sessionStorage.setItem(SESSION_KEY, JSON.stringify(session));
    return { ok: true, user: session };
  }

  function logout() {
    sessionStorage.removeItem(SESSION_KEY);
    sessionStorage.removeItem(TOKEN_KEY);
    window.location.href = 'index.html';
  }

  function getSession() {
    try { return JSON.parse(sessionStorage.getItem(SESSION_KEY)); } catch { return null; }
  }

  function getToken() {
    return sessionStorage.getItem(TOKEN_KEY) || '';
  }

  function requireAuth() {
    const s = getSession();
    if (!s) { window.location.href = 'index.html'; return null; }
    return s;
  }

  function isAdmin() { const s = getSession(); return s && s.role === 'admin'; }

  return { login, logout, getSession, getToken, requireAuth, isAdmin };
})();
