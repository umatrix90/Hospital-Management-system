/** app.js — Bootstrap, routing, shared utilities */

// ── AUTH GUARD ──
const session = Auth.requireAuth();
if (session) {
  document.getElementById('userAvatar').textContent = session.avatar || 'A';
  document.getElementById('userName').textContent   = session.name;
  document.getElementById('userRole').textContent   = session.role.charAt(0).toUpperCase() + session.role.slice(1);
  if (session.role !== 'admin') {
    const settingsLink = document.querySelector('[data-page="settings"]');
    if (settingsLink) settingsLink.style.display = 'none';
  }
}

// ── CLOCK ──
function updateClock() {
  const now = new Date();
  document.getElementById('clockDisplay').textContent =
    now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
}
updateClock();
setInterval(updateClock, 1000);

// ── NAVIGATION ──
let currentPage = 'dashboard';
const pageMeta = {
  dashboard:    { title: 'Dashboard',     sub: 'Overview' },
  patients:     { title: 'Patients',      sub: 'Manage patient records' },
  doctors:      { title: 'Doctors',       sub: 'Manage medical staff' },
  appointments: { title: 'Appointments',  sub: 'Schedule & manage appointments' },
  prescriptions:{ title: 'Prescriptions', sub: 'Patient prescriptions' },
  labs:         { title: 'Lab Tests',     sub: 'Test orders & results' },
  wards:        { title: 'Wards & Rooms', sub: 'Bed & ward management' },
  billing:      { title: 'Billing',       sub: 'Invoices & payments' },
  reports:      { title: 'Reports',       sub: 'Analytics & insights' },
  settings:     { title: 'Settings',      sub: 'System configuration' },
  'ai-analyzer':{ title: 'AI Report Analyzer', sub: 'Instant Disease Diagnosis & Prescription Recommendations' },
};

const pageRenderers = {
  dashboard:    () => renderDashboard(),
  patients:     () => renderPatients(),
  doctors:      () => renderDoctors(),
  appointments: () => renderAppointments(),
  prescriptions:() => renderPrescriptions(),
  labs:         () => renderLabs(),
  wards:        () => renderWards(),
  billing:      () => renderBilling(),
  reports:      () => renderReports(),
  settings:     () => renderSettings(),
  'ai-analyzer':() => renderAIAnalyzer(),
};

function navigate(page) {
  if (!pageMeta[page]) return;
  if (page === 'settings' && !Auth.isAdmin()) return;
  // Hide all pages
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));

  // Show target
  document.getElementById('page-' + page).classList.add('active');
  document.querySelector(`[data-page="${page}"]`).classList.add('active');

  // Update topbar
  const meta = pageMeta[page];
  document.getElementById('topbarTitle').innerHTML = meta.title + ` <span id="topbarSub">${meta.sub}</span>`;

  currentPage = page;

  // Close sidebar on mobile
  if (window.innerWidth <= 900) document.getElementById('sidebar').classList.remove('open');

  // Render page
  if (pageRenderers[page]) pageRenderers[page]();
  if (page === 'wards') refreshWardData();
}

function toggleSidebar() {
  document.getElementById('sidebar').classList.toggle('open');
}

// Show hamburger on small screens
function checkResponsive() {
  const btn = document.getElementById('menuToggle');
  btn.style.display = window.innerWidth <= 900 ? 'flex' : 'none';
}
window.addEventListener('resize', checkResponsive);
checkResponsive();

// ── MODAL SYSTEM ──
function openModal(title, bodyHTML, footerHTML = '', size = '') {
  const box = document.getElementById('globalModalBox');
  box.className = 'modal' + (size ? ' modal-' + size : '');
  document.getElementById('globalModalTitle').textContent = title;
  document.getElementById('globalModalBody').innerHTML   = bodyHTML;
  document.getElementById('globalModalFooter').innerHTML = footerHTML;
  document.getElementById('globalModal').classList.add('open');
}
function closeModal() {
  document.getElementById('globalModal').classList.remove('open');
}
document.getElementById('globalModal').addEventListener('click', function(e) {
  if (e.target === this) closeModal();
});

// Recent activity is used for the notification list; it is not a push alert.
const seenActivityKey = 'hms_seen_activity_ids';
function getSeenActivityIds() {
  try {
    const ids = JSON.parse(localStorage.getItem(seenActivityKey) || '[]');
    return Array.isArray(ids) ? ids : [];
  } catch { return []; }
}
async function getRecentActivity() {
  const res = await fetch(`${API_BASE}/activity?limit=30`);
  if (!res.ok) throw new Error('Unable to load recent activity');
  const data = await res.json();
  if (!data.success || !Array.isArray(data.data)) throw new Error('Invalid activity response');
  return data.data;
}
async function updateNotificationDot() {
  const dot = document.getElementById('notifDot');
  if (!dot) return;
  try {
    const activity = await getRecentActivity();
    const seen = new Set(getSeenActivityIds());
    dot.hidden = !activity.some(item => item.id && !seen.has(String(item.id)));
  } catch {
    dot.hidden = true;
  }
}
async function showNotifications() {
  openModal('Recent Activity', '<p class="text-muted">Loading activity...</p>', '<button class="btn btn-ghost" onclick="closeModal()">Close</button>');
  const body = document.getElementById('globalModalBody');
  try {
    const activity = await getRecentActivity();
    if (!document.getElementById('globalModal').classList.contains('open') || document.getElementById('globalModalTitle').textContent !== 'Recent Activity') return;
    body.replaceChildren();
    if (!activity.length) {
      const empty = document.createElement('p');
      empty.className = 'text-muted';
      empty.textContent = 'No recent activity yet.';
      body.appendChild(empty);
    } else {
      const list = document.createElement('ul');
      list.className = 'timeline';
      activity.forEach(item => {
        const entry = document.createElement('li');
        const time = document.createElement('div');
        const message = document.createElement('div');
        time.className = 'tl-time';
        time.textContent = item.time && !Number.isNaN(new Date(item.time).getTime()) ? formatDateTime(item.time) : '';
        message.className = 'tl-text';
        message.textContent = item.msg || 'Activity recorded';
        entry.append(time, message);
        list.appendChild(entry);
      });
      body.appendChild(list);
    }
    localStorage.setItem(seenActivityKey, JSON.stringify(activity.filter(item => item.id).map(item => String(item.id))));
    document.getElementById('notifDot').hidden = true;
  } catch {
    if (document.getElementById('globalModalTitle').textContent === 'Recent Activity') body.textContent = 'Unable to load activity. Please check the server connection.';
  }
}
function openAppointmentCalendar() {
  navigate('appointments');
  const calendar = document.getElementById('miniCal');
  if (calendar) calendar.scrollIntoView({ behavior: 'smooth', block: 'center' });
}

// ── TOAST SYSTEM ──
function showToast(msg, type = 'info', duration = 3500) {
  const icons = { success: 'fa-circle-check', error: 'fa-circle-xmark', info: 'fa-circle-info', warning: 'fa-triangle-exclamation' };
  const el = document.createElement('div');
  el.className = `toast ${type}`;
  el.innerHTML = `<i class="fa-solid ${icons[type] || icons.info}"></i><span class="toast-msg">${msg}</span>`;
  document.getElementById('toastContainer').appendChild(el);
  setTimeout(() => {
    el.classList.add('hide');
    setTimeout(() => el.remove(), 350);
  }, duration);
}

// ── GLOBAL SEARCH ──
function globalSearchHandler(q) {
  if (!q.trim()) return;
  const term = q.toLowerCase();
  const patients = DB.query('patients', p => p.name.toLowerCase().includes(term) || (p.phone||'').includes(term));
  const doctors  = DB.query('doctors',  d => d.name.toLowerCase().includes(term) || (d.specialty||'').toLowerCase().includes(term));
  // Simple: navigate to patients or doctors if matches
  if (patients.length > 0) navigate('patients');
  else if (doctors.length > 0) navigate('doctors');
}

// ── SHARED HELPERS ──
function formatDate(dateStr) {
  if (!dateStr) return '—';
  const d = new Date(dateStr);
  return d.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
}

function formatCurrency(amount) {
  const settings = DB.getAll('settings')[0] || {};
  const sym = settings.currency === 'INR' ? '₹' : settings.currency === 'EUR' ? '€' : settings.currency === 'GBP' ? '£' : '₹';
  return sym + Number(amount || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function formatDateTime(isoStr) {
  if (!isoStr) return '—';
  const d = new Date(isoStr);
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) + ' ' +
         d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
}

function getInitials(name) {
  return (name || '').split(' ').slice(0,2).map(n => n[0]).join('').toUpperCase();
}

function avatarColor(name) {
  const colors = ['#4f8ef7','#7c3aed','#06d6a0','#f72585','#ff9f1c','#3b82f6','#10b981','#ef4444'];
  let hash = 0;
  for (let c of (name||'')) hash = c.charCodeAt(0) + ((hash<<5)-hash);
  return colors[Math.abs(hash) % colors.length];
}

function statusBadge(status) {
  const map = {
    active:       'badge-green', inactive:  'badge-gray',
    completed:    'badge-green', scheduled: 'badge-blue',
    confirmed:    'badge-purple',cancelled: 'badge-red',
    pending:      'badge-yellow','in-progress':'badge-blue',
    paid:         'badge-green', available: 'badge-green',
    occupied:     'badge-red',  maintenance:'badge-yellow',
    partial:      'badge-yellow',urgent:    'badge-red',
    routine:      'badge-blue', discharged:'badge-gray',
  };
  return `<span class="badge ${map[status]||'badge-gray'}">${status}</span>`;
}

function paginateArray(arr, page, perPage) {
  const start = (page-1)*perPage;
  return { items: arr.slice(start, start+perPage), total: arr.length, pages: Math.ceil(arr.length/perPage) };
}

function renderPagination(containerId, currentPage, totalPages, totalItems, perPage, onPageChange) {
  const start = (currentPage-1)*perPage+1;
  const end   = Math.min(currentPage*perPage, totalItems);
  let btns = '';
  for (let i = 1; i <= totalPages; i++) {
    if (totalPages > 7 && i > 2 && i < totalPages-1 && Math.abs(i-currentPage) > 1) {
      if (i===3 || i===totalPages-2) btns += `<span style="padding:0 4px;color:var(--text-muted)">…</span>`;
      continue;
    }
    btns += `<button class="pg-btn ${i===currentPage?'active':''}" onclick="${onPageChange}(${i})">${i}</button>`;
  }
  const el = document.getElementById(containerId);
  if (!el) return;
  el.innerHTML = `
    <span>Showing ${totalItems===0?0:start}–${end} of ${totalItems}</span>
    <div class="pagination-btns">
      <button class="pg-btn" onclick="${onPageChange}(${currentPage-1})" ${currentPage===1?'disabled':''}>
        <i class="fa-solid fa-chevron-left"></i>
      </button>
      ${btns}
      <button class="pg-btn" onclick="${onPageChange}(${currentPage+1})" ${currentPage===totalPages||totalPages===0?'disabled':''}>
        <i class="fa-solid fa-chevron-right"></i>
      </button>
    </div>`;
}

function printContent(html, title = 'HMS Print') {
  const w = window.open('', '_blank');
  w.document.write(`<!DOCTYPE html><html><head><title>${title}</title>
  <style>
    body{font-family:Arial,sans-serif;padding:30px;color:#111;background:#fff;}
    h1{color:#1a3a6b;border-bottom:2px solid #1a3a6b;padding-bottom:8px;margin-bottom:16px;}
    table{width:100%;border-collapse:collapse;margin-top:12px;}
    th{background:#f0f4ff;padding:10px;text-align:left;font-size:12px;border:1px solid #ddd;}
    td{padding:10px;font-size:13px;border:1px solid #ddd;}
    .badge{padding:3px 10px;border-radius:100px;font-size:11px;font-weight:600;}
    @media print{button{display:none}}
  </style></head><body>${html}<br/><button onclick="window.print()">🖨️ Print</button></body></html>`);
  w.document.close();
}

// ── BACKEND STATUS MONITOR ──
async function checkBackendConnection() {
  const badge = document.getElementById('backendBadge');
  if (!badge) return;
  try {
    const res = await fetch(`${API_BASE}/health`);
    if (res.ok) {
      badge.style.display = 'inline-flex';
      badge.innerHTML = `<span style="width:7px;height:7px;border-radius:50%;background:#10b981;box-shadow:0 0 6px #10b981"></span><span>Backend Online</span>`;
      badge.style.background = 'rgba(16,185,129,0.12)';
      badge.style.color = '#10b981';
      badge.style.borderColor = 'rgba(16,185,129,0.25)';
      badge.title = 'Connected to Node.js Express REST Backend API';
    } else {
      throw new Error();
    }
  } catch {
    badge.style.display = 'inline-flex';
    badge.innerHTML = `<span style="width:7px;height:7px;border-radius:50%;background:#94a3b8"></span><span>Backend Offline</span>`;
    badge.style.background = 'rgba(148,163,184,0.1)';
    badge.style.color = '#94a3b8';
    badge.style.borderColor = 'rgba(148,163,184,0.2)';
    badge.title = 'HMS server or database is unavailable';
  }
}

// ── INIT ──
renderDashboard();
checkBackendConnection();
setInterval(checkBackendConnection, 15000);
updateNotificationDot();
setInterval(updateNotificationDot, 30000);
setInterval(() => {
  if (currentPage === 'wards' && !document.getElementById('globalModal').classList.contains('open')) refreshWardData();
}, 15000);
