// Clear the old browser copy once after the requested full reset.
const emptyResetKey = 'hms_empty_reset_20261225';
if (!localStorage.getItem(emptyResetKey)) {
  Object.keys(localStorage).filter(key => key.startsWith('hms_')).forEach(key => localStorage.removeItem(key));
  sessionStorage.removeItem('hms_session');
  sessionStorage.removeItem('hms_token');
  localStorage.setItem(emptyResetKey, 'done');
}

/**
 * db.js — LocalStorage CRUD abstraction layer
 * All data is stored as JSON in localStorage.
 */

/**
 * db.js — Hybrid Client Data Layer & REST Backend Synchronization
 * Maintains instant synchronous local state while syncing seamlessly with the Node.js Express backend.
 */

const API_BASE = String(window.HMS_API_BASE || '/api').replace(/\/+$/, '');

const DB = (() => {
  const PREFIX = 'hms_';
  let isBackendConnected = false;

  const key = (table) => PREFIX + table;

  function requireConnection() {
    if (!isBackendConnected) {
      alert('Server se connection nahi hai. HMS service ka connection check karke page refresh karein.');
      throw new Error('HMS server connection is unavailable');
    }
  }

  function getAll(table) {
    try {
      return JSON.parse(localStorage.getItem(key(table))) || [];
    } catch { return []; }
  }

  function setAll(table, data) {
    localStorage.setItem(key(table), JSON.stringify(data));
  }

  function getById(table, id) {
    return getAll(table).find(r => r.id === id) || null;
  }

  function insert(table, record) {
    requireConnection();
    const data = getAll(table);
    const newRecord = {
      ...record,
      id: record.id || generateId(),
      createdAt: record.createdAt || new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    data.push(newRecord);
    setAll(table, data);

    // Sync to Backend asynchronously in the background
    syncToBackend('POST', table, '', newRecord);

    return newRecord;
  }

  function update(table, id, updates) {
    requireConnection();
    const data = getAll(table);
    const idx = data.findIndex(r => r.id === id);
    if (idx === -1) return null;
    data[idx] = { ...data[idx], ...updates, updatedAt: new Date().toISOString() };
    setAll(table, data);

    // Sync to Backend asynchronously in the background
    syncToBackend('PUT', table, id, updates);

    return data[idx];
  }

  function remove(table, id) {
    requireConnection();
    const data = getAll(table).filter(r => r.id !== id);
    setAll(table, data);

    // Sync to Backend asynchronously in the background
    syncToBackend('DELETE', table, id);
  }

  function query(table, filterFn) {
    return getAll(table).filter(filterFn);
  }

  function count(table, filterFn) {
    const data = getAll(table);
    return filterFn ? data.filter(filterFn).length : data.length;
  }

  function generateId() {
    return Date.now().toString(36) + Math.random().toString(36).substr(2, 6);
  }

  function clearAll() {
    const tables = ['patients','doctors','appointments','prescriptions','labs','wards','billing','settings','users','activity','ai_reports'];
    tables.forEach(t => localStorage.removeItem(key(t)));
  }

  // ── Background Network Sync ──
  function syncToBackend(method, table, id = '', body = null) {
    const endpointMap = {
      patients: '/patients',
      doctors: '/doctors',
      appointments: '/appointments',
      prescriptions: '/prescriptions',
      labs: '/labs',
      wards: '/wards',
      billing: '/billing',
      settings: '/settings',
      activity: '/activity',
      users: '/auth/register'
    };

    const route = table === 'users' && method !== 'POST' ? '/auth/users' : endpointMap[table];
    if (!route) return;

    const url = `${API_BASE}${route}${id && table !== 'settings' ? '/' + encodeURIComponent(id) : ''}`;
    const token = sessionStorage.getItem('hms_token');
    const headers = { 'Content-Type': 'application/json' };
    if (token) headers['Authorization'] = `Bearer ${token}`;

    fetch(url, {
      method: table === 'settings' ? 'PUT' : method,
      headers,
      body: body ? JSON.stringify(body) : undefined
    }).then(async response => {
      if (!response.ok) {
        const result = await response.json().catch(() => ({}));
        throw new Error(result.message || `HTTP ${response.status}`);
      }
    }).catch(err => {
      console.error('[HMS] Save failed:', err);
      alert('Data save nahi ho paya. Page refresh karne se pehle server connection aur entry check karein.');
    });
  }

  // Auto-synchronize full database with live backend on startup
  async function syncWithBackend() {
    try {
      const token = sessionStorage.getItem('hms_token');
      if (!token) {
        await fetch(`${API_BASE}/health`, { method: 'GET' });
        return false;
      }
      const res = await fetch(`${API_BASE}/sync`, {
        method: 'GET',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (!res.ok) return false;
      const json = await res.json();
      if (json && json.success && json.data) {
        isBackendConnected = true;
        const serverData = json.data;
        clearAll();
        Object.keys(serverData).forEach(table => {
          if (Array.isArray(serverData[table])) {
            setAll(table, serverData[table]);
          }
        });
        console.log('[HMS] Successfully synchronized local database with Live Backend API.');
        return true;
      }
    } catch {
      console.log('[HMS] Running in standalone offline/localStorage mode.');
    }
    return false;
  }

  function isConnected() {
    return isBackendConnected;
  }

  return { getAll, setAll, getById, insert, update, remove, query, count, generateId, clearAll, syncWithBackend, isConnected };
})();

// Trigger background synchronization with the backend server
// Never render another account's cached records while a fresh session is loading.
DB.clearAll();
DB.syncWithBackend().then(connected => {
  if (!connected) return;
  let session = null;
  try { session = JSON.parse(sessionStorage.getItem('hms_session')); } catch {}
  if (session && !DB.getById('users', session.userId || session.id)) {
    sessionStorage.removeItem('hms_session');
    sessionStorage.removeItem('hms_token');
    if (/dashboard(?:\.html)?$/i.test(window.location.pathname)) window.location.href = 'index.html';
    return;
  }
  if (typeof navigate === 'function' && typeof currentPage !== 'undefined') navigate(currentPage);
});
