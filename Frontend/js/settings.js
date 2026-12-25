/** settings.js — System Settings Module */

function renderSettings() {
  const settings = DB.getAll('settings')[0] || {};
  const users    = DB.getAll('users');
  const el       = document.getElementById('page-settings');

  el.innerHTML = `
    <div class="page-header">
      <div class="page-header-left"><h2>Settings</h2><p>Configure hospital information and system preferences</p></div>
    </div>

    <div class="tabs" id="settingsTabs">
      <button class="tab-btn active" onclick="switchSettingsTab('hospital',this)"><i class="fa-solid fa-hospital"></i> Hospital Profile</button>
      <button class="tab-btn" onclick="switchSettingsTab('users',this)"><i class="fa-solid fa-users-gear"></i> User Management</button>
      <button class="tab-btn" onclick="switchSettingsTab('system',this)"><i class="fa-solid fa-sliders"></i> System</button>
      <button class="tab-btn" onclick="switchSettingsTab('ai',this)"><i class="fa-solid fa-wand-magic-sparkles"></i> AI Diagnostics</button>
      <button class="tab-btn" onclick="switchSettingsTab('data',this)"><i class="fa-solid fa-database"></i> Data</button>
    </div>

    <!-- Hospital Profile Tab -->
    <div id="stab-hospital" class="tab-pane active">
      <div class="card">
        <div class="card-header"><div class="card-title"><i class="fa-solid fa-building-columns"></i> Hospital Information</div></div>
        <div class="card-body">
          <div class="form-grid">
            <div class="form-group form-full">
              <label>Hospital Name *</label>
              <input id="sHospName" value="${settings.hospitalName||''}" placeholder="MediCare General Hospital"/>
            </div>
            <div class="form-group form-full">
              <label>Address</label>
              <input id="sAddress" value="${settings.address||''}" placeholder="123 Healthcare Blvd, City"/>
            </div>
            <div class="form-group">
              <label>Phone</label>
              <input id="sPhone" value="${settings.phone||''}" placeholder="+1 (555) 123-4567"/>
            </div>
            <div class="form-group">
              <label>Email</label>
              <input id="sEmail" type="email" value="${settings.email||''}" placeholder="info@hospital.com"/>
            </div>
            <div class="form-group">
              <label>Website</label>
              <input id="sWebsite" value="${settings.website||''}" placeholder="www.hospital.com"/>
            </div>
            <div class="form-group">
              <label>Emergency Number</label>
              <input id="sEmergency" value="${settings.emergencyNo||''}" placeholder="+1 (555) 911-0000"/>
            </div>
            <div class="form-group">
              <label>Currency</label>
              <select id="sCurrency">
                <option value="USD" ${settings.currency==='USD'||!settings.currency?'selected':''}>USD ($)</option>
                <option value="INR" ${settings.currency==='INR'?'selected':''}>INR (₹)</option>
                <option value="EUR" ${settings.currency==='EUR'?'selected':''}>EUR (€)</option>
                <option value="GBP" ${settings.currency==='GBP'?'selected':''}>GBP (£)</option>
              </select>
            </div>
            <div class="form-group">
              <label>Total Beds Capacity</label>
              <input id="sBeds" type="number" value="${settings.beds||150}" min="1"/>
            </div>
          </div>
          <div style="margin-top:20px">
            <button class="btn btn-primary" onclick="saveHospitalSettings()"><i class="fa-solid fa-save"></i> Save Settings</button>
          </div>
        </div>
      </div>
    </div>

    <!-- Users Tab -->
    <div id="stab-users" class="tab-pane">
      <div class="card">
        <div class="card-header">
          <div class="card-title"><i class="fa-solid fa-users"></i> System Users</div>
          <button class="btn btn-primary btn-sm" onclick="openUserModal()"><i class="fa-solid fa-plus"></i> Add User</button>
        </div>
        <div class="card-body" style="padding:0">
          <table>
            <thead><tr><th>User</th><th>Email</th><th>Role</th><th>Actions</th></tr></thead>
            <tbody id="usersTableBody"></tbody>
          </table>
        </div>
      </div>
    </div>

    <!-- System Tab -->
    <div id="stab-system" class="tab-pane">
      <div class="grid-2" style="gap:20px">
        <div class="card">
          <div class="card-header"><div class="card-title"><i class="fa-solid fa-palette"></i> Appearance</div></div>
          <div class="card-body">
            <p style="color:var(--text-secondary);font-size:0.85rem;margin-bottom:16px">Customize the look of your dashboard.</p>
            <div class="form-group">
              <label>Accent Color</label>
              <div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:6px">
                ${[['#4f8ef7','Blue'],['#7c3aed','Purple'],['#06d6a0','Teal'],['#f72585','Pink'],['#ff9f1c','Orange']].map(([c,name])=>`
                  <div onclick="setAccentColor('${c}')" title="${name}" style="width:32px;height:32px;border-radius:50%;background:${c};cursor:pointer;border:3px solid transparent;transition:all 0.2s" id="accent_${c.replace('#','')}"></div>
                `).join('')}
              </div>
            </div>
          </div>
        </div>
        <div class="card">
          <div class="card-header"><div class="card-title"><i class="fa-solid fa-circle-info"></i> System Info</div></div>
          <div class="card-body">
            <div style="display:flex;flex-direction:column;gap:10px;font-size:0.85rem">
              <div class="flex justify-between"><span style="color:var(--text-secondary)">Version</span><span class="badge badge-green">HMS v1.0.0</span></div>
              <div class="flex justify-between"><span style="color:var(--text-secondary)">Patients</span><span>${DB.count('patients')}</span></div>
              <div class="flex justify-between"><span style="color:var(--text-secondary)">Doctors</span><span>${DB.count('doctors')}</span></div>
              <div class="flex justify-between"><span style="color:var(--text-secondary)">Appointments</span><span>${DB.count('appointments')}</span></div>
              <div class="flex justify-between"><span style="color:var(--text-secondary)">Storage Used</span><span>${getStorageSize()} KB</span></div>
              <div class="flex justify-between"><span style="color:var(--text-secondary)">Last Login</span><span>${formatDateTime(Auth.getSession()?.loginAt)}</span></div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Data Tab -->
    <div id="stab-data" class="tab-pane">
      <div class="grid-2" style="gap:20px">
        <div class="card">
          <div class="card-header"><div class="card-title"><i class="fa-solid fa-file-export"></i> Export Data</div></div>
          <div class="card-body">
            <p style="color:var(--text-secondary);font-size:0.85rem;margin-bottom:16px">Export all hospital data as a JSON backup file.</p>
            <button class="btn btn-primary" onclick="exportAllData()"><i class="fa-solid fa-download"></i> Export All Data</button>
          </div>
        </div>
        <div class="card">
          <div class="card-header"><div class="card-title"><i class="fa-solid fa-triangle-exclamation" style="color:var(--danger)"></i> Danger Zone</div></div>
          <div class="card-body">
            <p style="color:var(--text-secondary);font-size:0.85rem;margin-bottom:16px">Reset all data and start fresh. <strong style="color:var(--danger)">This cannot be undone.</strong></p>
            <button class="btn btn-danger" onclick="resetDatabase()"><i class="fa-solid fa-trash"></i> Reset All Data</button>
          </div>
        </div>
      </div>
    </div>

    <!-- AI Diagnostics Tab -->
    <div id="stab-ai" class="tab-pane">
      <div class="card">
        <div class="card-header">
          <div class="card-title"><i class="fa-solid fa-robot"></i> AI Medical Diagnostic Engine Configuration</div>
          <span class="ai-badge">SMART ENGINE</span>
        </div>
        <div class="card-body">
          <p style="color:var(--text-secondary);font-size:0.85rem;margin-bottom:20px">
            Configure Google Gemini multimodal API keys, analysis models, and default language for report interpretations.
          </p>
          <div class="form-grid">
            <div class="form-group form-full">
              <label>Google Gemini API Key (Optional for Live Gemini 1.5/2.5)</label>
              <input type="password" id="stgAiApiKey" placeholder="AIzaSy... (Leave empty to use built-in Smart Clinical AI)"/>
              <div style="font-size:0.75rem;color:var(--text-secondary);margin-top:4px">
                When left blank, the system automatically uses the built-in clinical rule engine with 150+ biomarkers locally without needing any API key.
              </div>
            </div>
            <div class="form-group">
              <label>Gemini AI Model</label>
              <select id="stgAiModel">
                <option value="gemini-1.5-flash">gemini-1.5-flash (Fast & Accurate)</option>
                <option value="gemini-1.5-pro">gemini-1.5-pro (In-depth Medical Reasoning)</option>
                <option value="gemini-2.0-flash">gemini-2.0-flash (Gemini 2.0 Next-Gen)</option>
              </select>
            </div>
            <div class="form-group">
              <label>Default Diagnostic Language</label>
              <select id="stgAiLang">
                <option value="en">English (Clinical Terms)</option>
                <option value="hi">Hindi (सरल हिंदी में समझें)</option>
              </select>
            </div>
          </div>
          <div style="margin-top:20px;display:flex;gap:12px;align-items:center">
            <button class="btn btn-primary" onclick="saveAISettingsFromTab()"><i class="fa-solid fa-save"></i> Save AI Settings</button>
            <button class="btn btn-ghost" onclick="navigate('ai-analyzer')"><i class="fa-solid fa-arrow-up-right-from-square"></i> Open AI Analyzer</button>
          </div>
        </div>
      </div>
    </div>
  `;
  loadUsersTable();
  initAISettingsTab();
}

function initAISettingsTab() {
  try {
    const cfg = JSON.parse(localStorage.getItem('hms_ai_config')) || {};
    const keyEl = document.getElementById('stgAiApiKey');
    const modEl = document.getElementById('stgAiModel');
    const lngEl = document.getElementById('stgAiLang');
    if (keyEl && cfg.apiKey) keyEl.value = cfg.apiKey;
    if (modEl && cfg.model) modEl.value = cfg.model;
    if (lngEl && cfg.defaultLang) lngEl.value = cfg.defaultLang;
  } catch(e){}
}

function saveAISettingsFromTab() {
  const apiKey = document.getElementById('stgAiApiKey').value.trim();
  const model = document.getElementById('stgAiModel').value;
  const defaultLang = document.getElementById('stgAiLang').value;
  localStorage.setItem('hms_ai_config', JSON.stringify({ apiKey, model, defaultLang }));
  showToast('AI Diagnostic settings saved successfully!', 'success');
}

function switchSettingsTab(tab, btn) {
  document.querySelectorAll('.tab-pane').forEach(p => p.classList.remove('active'));
  document.querySelectorAll('#settingsTabs .tab-btn').forEach(b => b.classList.remove('active'));
  document.getElementById('stab-'+tab).classList.add('active');
  btn.classList.add('active');
}

function loadUsersTable() {
  const users = DB.getAll('users');
  const tbody = document.getElementById('usersTableBody');
  if (!tbody) return;
  tbody.innerHTML = users.map(u => `
    <tr>
      <td>
        <div class="flex items-center gap-2">
          <div class="avatar" style="background:${avatarColor(u.name)}">${getInitials(u.name)}</div>
          <span style="font-weight:600;font-size:0.87rem">${u.name}</span>
        </div>
      </td>
      <td style="font-size:0.83rem">${u.email}</td>
      <td><span class="badge ${u.role==='admin'?'badge-purple':u.role==='doctor'?'badge-blue':'badge-gray'}">${u.role}</span></td>
      <td>
        <div class="flex gap-2">
          <button class="btn btn-ghost btn-sm btn-icon" onclick="openUserModal('${u.id}')" title="Edit"><i class="fa-solid fa-pen"></i></button>
          ${u.id!=='admin'?`<button class="btn btn-ghost btn-sm btn-icon" style="color:var(--danger)" onclick="deleteUser('${u.id}')" title="Delete"><i class="fa-solid fa-trash"></i></button>`:'<span style="font-size:0.72rem;color:var(--text-muted)">Protected</span>'}
        </div>
      </td>
    </tr>`).join('');
}

function saveHospitalSettings() {
  const data = {
    id: 'main',
    hospitalName: document.getElementById('sHospName').value.trim(),
    address:      document.getElementById('sAddress').value,
    phone:        document.getElementById('sPhone').value,
    email:        document.getElementById('sEmail').value,
    website:      document.getElementById('sWebsite').value,
    emergencyNo:  document.getElementById('sEmergency').value,
    currency:     document.getElementById('sCurrency').value,
    beds:         parseInt(document.getElementById('sBeds').value)||150,
  };
  if (DB.getById('settings', data.id)) DB.update('settings', data.id, data);
  else DB.insert('settings', data);
  showToast('Settings saved successfully', 'success');
}

function openUserModal(id = null) {
  const u = id ? DB.getById('users', id) : null;
  const body = `
    <div class="form-grid">
      <div class="form-group">
        <label>Full Name *</label>
        <input id="uName" value="${u?.name||''}" placeholder="John Doe"/>
      </div>
      <div class="form-group">
        <label>Role *</label>
        <select id="uRole">
          <option value="admin"        ${u?.role==='admin'?'selected':''}>Admin</option>
          <option value="doctor"       ${u?.role==='doctor'?'selected':''}>Doctor</option>
          <option value="receptionist" ${(!u||u.role==='receptionist')?'selected':''}>Receptionist</option>
        </select>
      </div>
      <div class="form-group">
        <label>Email *</label>
        <input id="uEmail" type="email" value="${u?.email||''}" placeholder="user@hms.com"/>
      </div>
      <div class="form-group">
        <label>${u?'New Password (leave blank to keep)':'Password *'}</label>
        <input id="uPassword" type="password" placeholder="••••••••"/>
      </div>
    </div>`;
  openModal(u?'Edit User':'Add User', body,
    `<button class="btn btn-ghost" onclick="closeModal()">Cancel</button>
     <button class="btn btn-primary" onclick="saveUser('${id||''}')"><i class="fa-solid fa-save"></i> ${u?'Update':'Add'} User</button>`);
}

async function saveUser(id) {
  const name  = document.getElementById('uName').value.trim();
  const email = document.getElementById('uEmail').value.trim();
  const role  = document.getElementById('uRole').value;
  const pass  = document.getElementById('uPassword').value;
  if (!name || !email) { showToast('Name and email are required', 'warning'); return; }
  if (!id && !pass)    { showToast('Password is required for new users', 'warning'); return; }
  const data = { name, email, role, avatar: name.substring(0,2).toUpperCase() };
  if (pass) data.password = pass;
  try {
    const response = await fetch(`${API_BASE}/auth/${id ? `users/${encodeURIComponent(id)}` : 'register'}`, {
      method: id ? 'PUT' : 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${Auth.getToken()}` },
      body: JSON.stringify(data)
    });
    const result = await response.json();
    if (!response.ok) throw new Error(result.message || 'Unable to save user');
    if (!await DB.syncWithBackend()) throw new Error('User saved, but the user list could not be refreshed.');
    showToast(id ? 'User updated' : 'User added', 'success');
    closeModal(); loadUsersTable();
  } catch (error) { showToast(error.message || 'Unable to save user', 'error'); }
}

async function deleteUser(id) {
  const u = DB.getById('users', id);
  if (!confirm(`Delete user "${u?.name}"?`)) return;
  try {
    const response = await fetch(`${API_BASE}/auth/users/${encodeURIComponent(id)}`, { method: 'DELETE', headers: { 'Authorization': `Bearer ${Auth.getToken()}` } });
    const result = await response.json();
    if (!response.ok) throw new Error(result.message || 'Unable to delete user');
    if (!await DB.syncWithBackend()) throw new Error('User deleted, but the user list could not be refreshed.');
    showToast('User deleted', 'success');
    loadUsersTable();
  } catch (error) { showToast(error.message || 'Unable to delete user', 'error'); }
}

function setAccentColor(color) {
  document.documentElement.style.setProperty('--accent', color);
  // Update selection indicators
  document.querySelectorAll('[id^="accent_"]').forEach(el => {
    el.style.border = '3px solid transparent';
  });
  const key = color.replace('#','');
  const sel = document.getElementById('accent_'+key);
  if (sel) sel.style.border = '3px solid white';
  showToast('Accent color updated', 'success');
}

function getStorageSize() {
  let total = 0;
  for (let k in localStorage) {
    if (k.startsWith('hms_')) total += (localStorage[k]?.length || 0);
  }
  return Math.round(total / 1024);
}

function exportAllData() {
  const tables = ['patients','doctors','appointments','prescriptions','labs','wards','billing','settings','users','activity'];
  const dump = {};
  tables.forEach(t => { dump[t] = DB.getAll(t); });
  dump.exportedAt = new Date().toISOString();
  dump.version = '1.0.0';
  const json = JSON.stringify(dump, null, 2);
  const link = document.createElement('a');
  link.href = 'data:application/json;charset=utf-8,' + encodeURIComponent(json);
  link.download = `hms_backup_${new Date().toISOString().split('T')[0]}.json`;
  link.click();
  showToast('Data exported successfully', 'success');
}

async function resetDatabase() {
  if (!confirm('Are you SURE you want to delete ALL hospital data? This action cannot be undone.')) return;
  if (!confirm('FINAL WARNING: All patients, appointments, billing, and records will be permanently deleted.')) return;
  try {
    const response = await fetch(`${API_BASE}/sync/reset`, { method: 'POST', headers: { 'Authorization': `Bearer ${Auth.getToken()}` } });
    if (!response.ok) throw new Error('Reset failed');
    DB.clearAll();
    Auth.logout();
  } catch {
    showToast('Unable to reset data. Check the server connection.', 'danger');
  }
}
