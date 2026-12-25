/** auth.js — Session & Token management */
const Auth = (() => {
  const SESSION_KEY = 'hms_session';
  const TOKEN_KEY = 'hms_token';

  async function login(email, password) {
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
        if (!await DB.syncWithBackend()) {
          sessionStorage.removeItem(SESSION_KEY);
          sessionStorage.removeItem(TOKEN_KEY);
          return { ok: false, msg: 'Unable to load HMS data from the server. Please try again.' };
        }
        return { ok: true, user: data.user };
      } else {
        return { ok: false, msg: data.message || 'Invalid email or password.' };
      }
    } catch {
      return { ok: false, msg: 'Server unavailable. Please try again after the HMS service is online.' };
    }
  }

  function logout() {
    sessionStorage.removeItem(SESSION_KEY);
    sessionStorage.removeItem(TOKEN_KEY);
    DB.clearAll();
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
