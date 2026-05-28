/** patients.js — Patient Management Module */

let patientPage = 1, patientSearch = '', patientFilter = 'all';
const PATIENTS_PER_PAGE = 8;

function renderPatients() {
  const el = document.getElementById('page-patients');
  el.innerHTML = `
    <div class="page-header">
      <div class="page-header-left">
        <h2>Patient Management</h2>
        <p>Register and manage patient records</p>
      </div>
      <button class="btn btn-primary" onclick="openPatientModal()">
        <i class="fa-solid fa-user-plus"></i> Add Patient
      </button>
    </div>

    <!-- Stats -->
    <div class="stats-grid-4">
      <div class="stat-card">
        <div class="stat-icon" style="background:rgba(79,142,247,0.15)"><i class="fa-solid fa-users" style="color:#4f8ef7"></i></div>
        <div class="stat-info"><div class="value" id="pStat1">0</div><div class="label">Total Patients</div></div>
      </div>
      <div class="stat-card">
        <div class="stat-icon" style="background:rgba(16,185,129,0.15)"><i class="fa-solid fa-user-check" style="color:#10b981"></i></div>
        <div class="stat-info"><div class="value" id="pStat2">0</div><div class="label">Active</div></div>
      </div>
      <div class="stat-card">
        <div class="stat-icon" style="background:rgba(247,37,133,0.15)"><i class="fa-solid fa-bed-pulse" style="color:#f72585"></i></div>
        <div class="stat-info"><div class="value" id="pStat3">0</div><div class="label">Admitted</div></div>
      </div>
      <div class="stat-card">
        <div class="stat-icon" style="background:rgba(255,159,28,0.15)"><i class="fa-solid fa-calendar-day" style="color:#ff9f1c"></i></div>
        <div class="stat-info"><div class="value" id="pStat4">0</div><div class="label">Appointments Today</div></div>
      </div>
    </div>

    <div class="card">
      <div class="card-header">
        <div class="card-title"><i class="fa-solid fa-list"></i> All Patients</div>
        <div class="flex gap-2">
          <select id="patientFilterStatus" onchange="patientFilter=this.value;patientPage=1;loadPatientTable()" style="background:var(--glass);border:1px solid var(--glass-border);border-radius:7px;padding:6px 10px;color:var(--text-primary);font-size:0.8rem;outline:none">
            <option value="all">All Status</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </select>
          <button class="btn btn-ghost btn-sm" onclick="exportPatients()"><i class="fa-solid fa-download"></i> Export</button>
        </div>
      </div>
      <div class="card-body" style="padding-bottom:0">
        <div class="list-controls">
          <div class="search-box">
            <i class="fa-solid fa-search"></i>
            <input type="text" id="patientSearchInput" placeholder="Search by name, phone, blood group..." oninput="patientSearch=this.value;patientPage=1;loadPatientTable()"/>
          </div>
        </div>
        <div class="table-wrapper">
          <table>
            <thead>
              <tr>
                <th>Patient</th>
                <th>Age / Gender</th>
                <th>Blood Group</th>
                <th>Phone</th>
                <th>Insurance</th>
                <th>Status</th>
                <th>Registered</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody id="patientTableBody"></tbody>
          </table>
        </div>
        <div class="pagination" id="patientPagination"></div>
      </div>
    </div>
  `;
  updatePatientStats();
  loadPatientTable();
}

function updatePatientStats() {
  const all = DB.getAll('patients');
  const wards = DB.getAll('wards');
  const apts = DB.getAll('appointments');
  const today = new Date().toISOString().split('T')[0];
  document.getElementById('pStat1').textContent = all.length;
  document.getElementById('pStat2').textContent = all.filter(p=>p.status==='active').length;
  document.getElementById('pStat3').textContent = wards.filter(w=>w.status==='occupied').length;
  document.getElementById('pStat4').textContent = apts.filter(a=>a.date===today).length;
}

function loadPatientTable() {
  const all = DB.getAll('patients');
  const q = patientSearch.toLowerCase();
  let filtered = all.filter(p => {
    const matchSearch = !q || p.name.toLowerCase().includes(q) || (p.phone||'').includes(q) || (p.bloodGroup||'').toLowerCase().includes(q) || (p.email||'').toLowerCase().includes(q);
    const matchFilter = patientFilter === 'all' || p.status === patientFilter;
    return matchSearch && matchFilter;
  });
  filtered.sort((a,b) => new Date(b.createdAt) - new Date(a.createdAt));
  const { items, total, pages } = paginateArray(filtered, patientPage, PATIENTS_PER_PAGE);
  const tbody = document.getElementById('patientTableBody');

  if (items.length === 0) {
    tbody.innerHTML = `<tr><td colspan="8"><div class="empty-state"><i class="fa-solid fa-user-slash"></i><p>No patients found</p></div></td></tr>`;
  } else {
    tbody.innerHTML = items.map(p => `
      <tr>
        <td>
          <div class="flex items-center gap-2">
            <div class="avatar" style="background:${avatarColor(p.name)}">${getInitials(p.name)}</div>
            <div>
              <div style="font-weight:600;font-size:0.87rem">${p.name}</div>
              <div style="font-size:0.72rem;color:var(--text-secondary)">${p.email||'—'}</div>
            </div>
          </div>
        </td>
        <td>${p.age} / ${p.gender}</td>
        <td><span class="badge badge-red">${p.bloodGroup||'—'}</span></td>
        <td>${p.phone||'—'}</td>
        <td style="font-size:0.78rem;color:var(--text-secondary)">${p.insurance||'None'}</td>
        <td>${statusBadge(p.status)}</td>
        <td style="font-size:0.78rem;color:var(--text-secondary)">${formatDate(p.createdAt)}</td>
        <td>
          <div class="flex gap-2">
            <button class="btn btn-ghost btn-sm btn-icon" onclick="viewPatient('${p.id}')" title="View"><i class="fa-solid fa-eye"></i></button>
            <button class="btn btn-ghost btn-sm btn-icon" onclick="openPatientModal('${p.id}')" title="Edit"><i class="fa-solid fa-pen"></i></button>
            <button class="btn btn-ghost btn-sm btn-icon" style="color:var(--danger)" onclick="deletePatient('${p.id}')" title="Delete"><i class="fa-solid fa-trash"></i></button>
          </div>
        </td>
      </tr>`).join('');
  }
  renderPagination('patientPagination', patientPage, pages, total, PATIENTS_PER_PAGE, 'setPatientPage');
}

function setPatientPage(p) { patientPage = p; loadPatientTable(); }

function openPatientModal(id = null) {
  const p = id ? DB.getById('patients', id) : null;
  const title = p ? 'Edit Patient' : 'Register New Patient';
  const body = `
    <div class="form-grid">
      <div class="form-group">
        <label>Full Name *</label>
        <input id="pName" type="text" value="${p?.name||''}" placeholder="John Doe"/>
      </div>
      <div class="form-group">
        <label>Date of Birth *</label>
        <input id="pDob" type="date" value="${p?.dob||''}"/>
      </div>
      <div class="form-group">
        <label>Gender *</label>
        <select id="pGender">
          <option value="" disabled ${!p?'selected':''}>Select gender</option>
          <option value="Male"   ${p?.gender==='Male'?'selected':''}>Male</option>
          <option value="Female" ${p?.gender==='Female'?'selected':''}>Female</option>
          <option value="Other"  ${p?.gender==='Other'?'selected':''}>Other</option>
        </select>
      </div>
      <div class="form-group">
        <label>Blood Group</label>
        <select id="pBlood">
          <option value="" disabled ${!p?.bloodGroup?'selected':''}>Select</option>
          ${['A+','A-','B+','B-','AB+','AB-','O+','O-'].map(g=>`<option value="${g}" ${p?.bloodGroup===g?'selected':''}>${g}</option>`).join('')}
        </select>
      </div>
      <div class="form-group">
        <label>Phone</label>
        <input id="pPhone" type="tel" value="${p?.phone||''}" placeholder="555-1234"/>
      </div>
      <div class="form-group">
        <label>Email</label>
        <input id="pEmail" type="email" value="${p?.email||''}" placeholder="patient@email.com"/>
      </div>
      <div class="form-group form-full">
        <label>Address</label>
        <input id="pAddress" type="text" value="${p?.address||''}" placeholder="123 Main St, City"/>
      </div>
      <div class="form-group form-full">
        <label>Insurance (Provider & Policy #)</label>
        <input id="pInsurance" type="text" value="${p?.insurance||''}" placeholder="BlueCross #BC123"/>
      </div>
      <div class="form-group">
        <label>Status</label>
        <select id="pStatus">
          <option value="active"   ${(!p||p.status==='active')?'selected':''}>Active</option>
          <option value="inactive" ${p?.status==='inactive'?'selected':''}>Inactive</option>
        </select>
      </div>
    </div>`;
  const footer = `
    <button class="btn btn-ghost" onclick="closeModal()">Cancel</button>
    <button class="btn btn-primary" onclick="savePatient('${id||''}')"><i class="fa-solid fa-save"></i> ${p?'Update':'Register'} Patient</button>`;
  openModal(title, body, footer);
}

function savePatient(id) {
  const name    = document.getElementById('pName').value.trim();
  const dob     = document.getElementById('pDob').value;
  const gender  = document.getElementById('pGender').value;
  if (!name || !dob || !gender) { showToast('Please fill required fields', 'warning'); return; }
  const age = Math.floor((new Date() - new Date(dob)) / (365.25*24*3600*1000));
  const data = {
    name, dob, age, gender,
    bloodGroup: document.getElementById('pBlood').value,
    phone:      document.getElementById('pPhone').value,
    email:      document.getElementById('pEmail').value,
    address:    document.getElementById('pAddress').value,
    insurance:  document.getElementById('pInsurance').value,
    status:     document.getElementById('pStatus').value,
    avatar:     name.substring(0,2).toUpperCase()
  };
  if (id) {
    DB.update('patients', id, data);
    showToast('Patient updated successfully', 'success');
    DB.insert('activity', { type:'patient', msg:`Patient ${name} record updated`, time: new Date().toISOString() });
  } else {
    DB.insert('patients', data);
    showToast('Patient registered successfully', 'success');
    DB.insert('activity', { type:'patient', msg:`New patient ${name} registered`, time: new Date().toISOString() });
  }
  closeModal();
  loadPatientTable();
  updatePatientStats();
}

function viewPatient(id) {
  const p = DB.getById('patients', id);
  if (!p) return;
  const apts = DB.query('appointments', a => a.patientId === id).sort((a,b) => b.date.localeCompare(a.date)).slice(0,5);
  const rxs  = DB.query('prescriptions', r => r.patientId === id).sort((a,b) => b.date.localeCompare(a.date)).slice(0,3);
  const labs = DB.query('labs', l => l.patientId === id).sort((a,b) => b.date.localeCompare(a.date)).slice(0,3);

  const body = `
    <div class="profile-hero">
      <div class="avatar-lg" style="background:${avatarColor(p.name)}">${getInitials(p.name)}</div>
      <div>
        <h3>${p.name}</h3>
        <div class="meta">${p.age} years • ${p.gender} • ${p.bloodGroup||'—'}</div>
        <div class="meta" style="margin-top:4px">${p.phone||''} • ${p.email||''}</div>
        <div style="margin-top:8px">${statusBadge(p.status)}</div>
      </div>
    </div>

    <div class="grid-2" style="gap:12px;margin-bottom:16px">
      <div style="background:var(--glass);border-radius:10px;padding:14px">
        <div class="text-xs text-muted" style="text-transform:uppercase;letter-spacing:.5px;margin-bottom:8px">Details</div>
        <div class="text-sm"><b>DOB:</b> ${formatDate(p.dob)}</div>
        <div class="text-sm mt-1"><b>Address:</b> ${p.address||'—'}</div>
        <div class="text-sm mt-1"><b>Insurance:</b> ${p.insurance||'None'}</div>
        <div class="text-sm mt-1"><b>Registered:</b> ${formatDate(p.createdAt)}</div>
      </div>
      <div style="background:var(--glass);border-radius:10px;padding:14px">
        <div class="text-xs text-muted" style="text-transform:uppercase;letter-spacing:.5px;margin-bottom:8px">Quick Stats</div>
        <div class="text-sm"><b>Appointments:</b> ${DB.count('appointments', a=>a.patientId===id)}</div>
        <div class="text-sm mt-1"><b>Prescriptions:</b> ${DB.count('prescriptions', r=>r.patientId===id)}</div>
        <div class="text-sm mt-1"><b>Lab Tests:</b> ${DB.count('labs', l=>l.patientId===id)}</div>
        <div class="text-sm mt-1"><b>Bills:</b> ${DB.count('billing', b=>b.patientId===id)}</div>
      </div>
    </div>

    ${apts.length>0?`
    <div class="text-xs text-muted" style="text-transform:uppercase;letter-spacing:.5px;margin-bottom:8px">Recent Appointments</div>
    ${apts.map(a=>`<div style="display:flex;justify-content:space-between;align-items:center;padding:8px 0;border-bottom:1px solid rgba(255,255,255,0.05);font-size:0.83rem">
      <span>${a.reason}</span><span style="color:var(--text-secondary)">${a.doctorName} • ${formatDate(a.date)}</span>${statusBadge(a.status)}</div>`).join('')}`:''}
    ${rxs.length>0?`
    <div class="text-xs text-muted" style="text-transform:uppercase;letter-spacing:.5px;margin:14px 0 8px">Recent Prescriptions</div>
    ${rxs.map(r=>`<div style="padding:8px 0;border-bottom:1px solid rgba(255,255,255,0.05);font-size:0.83rem">
      <div style="font-weight:600">${r.diagnosis}</div>
      <div style="color:var(--text-secondary);font-size:0.75rem">${r.doctorName} • ${formatDate(r.date)} • ${r.medications.length} med(s)</div>
    </div>`).join('')}`:''}
  `;
  const footer = `
    <button class="btn btn-ghost" onclick="closeModal()">Close</button>
    <button class="btn btn-primary" onclick="closeModal();openPatientModal('${id}')"><i class="fa-solid fa-pen"></i> Edit</button>`;
  openModal('Patient Profile', body, footer, 'lg');
}

function deletePatient(id) {
  const p = DB.getById('patients', id);
  if (!p) return;
  if (!confirm(`Delete patient "${p.name}"? This cannot be undone.`)) return;
  DB.remove('patients', id);
  showToast('Patient deleted', 'success');
  loadPatientTable();
  updatePatientStats();
}

function exportPatients() {
  const all = DB.getAll('patients');
  const rows = [['Name','Age','Gender','Blood Group','Phone','Email','Insurance','Status','Registered'],
    ...all.map(p=>[p.name,p.age,p.gender,p.bloodGroup,p.phone,p.email,p.insurance,p.status,formatDate(p.createdAt)])];
  const csv = rows.map(r=>r.map(c=>`"${c||''}"`).join(',')).join('\n');
  const a = document.createElement('a');
  a.href = 'data:text/csv;charset=utf-8,' + encodeURIComponent(csv);
  a.download = 'patients_export.csv';
  a.click();
  showToast('Patients exported as CSV', 'success');
}
