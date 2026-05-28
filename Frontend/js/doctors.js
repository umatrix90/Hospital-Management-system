/** doctors.js — Doctor Management Module */

let doctorPage = 1, doctorSearch = '';
const DOCTORS_PER_PAGE = 8;

function renderDoctors() {
  const el = document.getElementById('page-doctors');
  el.innerHTML = `
    <div class="page-header">
      <div class="page-header-left"><h2>Doctor Management</h2><p>Manage medical staff and schedules</p></div>
      <button class="btn btn-primary" onclick="openDoctorModal()"><i class="fa-solid fa-user-plus"></i> Add Doctor</button>
    </div>

    <div class="stats-grid-4">
      <div class="stat-card">
        <div class="stat-icon" style="background:rgba(79,142,247,0.15)"><i class="fa-solid fa-user-doctor" style="color:#4f8ef7"></i></div>
        <div class="stat-info"><div class="value" id="dStat1">0</div><div class="label">Total Doctors</div></div>
      </div>
      <div class="stat-card">
        <div class="stat-icon" style="background:rgba(16,185,129,0.15)"><i class="fa-solid fa-stethoscope" style="color:#10b981"></i></div>
        <div class="stat-info"><div class="value" id="dStat2">0</div><div class="label">Active</div></div>
      </div>
      <div class="stat-card">
        <div class="stat-icon" style="background:rgba(124,58,237,0.15)"><i class="fa-solid fa-briefcase-medical" style="color:#7c3aed"></i></div>
        <div class="stat-info"><div class="value" id="dStat3">0</div><div class="label">Specialties</div></div>
      </div>
      <div class="stat-card">
        <div class="stat-icon" style="background:rgba(255,159,28,0.15)"><i class="fa-solid fa-calendar-day" style="color:#ff9f1c"></i></div>
        <div class="stat-info"><div class="value" id="dStat4">0</div><div class="label">Today's Consultations</div></div>
      </div>
    </div>

    <div class="card">
      <div class="card-header">
        <div class="card-title"><i class="fa-solid fa-list"></i> All Doctors</div>
      </div>
      <div class="card-body" style="padding-bottom:0">
        <div class="list-controls">
          <div class="search-box">
            <i class="fa-solid fa-search"></i>
            <input type="text" placeholder="Search by name or specialty..." oninput="doctorSearch=this.value;doctorPage=1;loadDoctorTable()"/>
          </div>
          <select onchange="loadDoctorTable()" id="doctorSpecFilter" style="background:var(--glass);border:1px solid var(--glass-border);border-radius:7px;padding:6px 10px;color:var(--text-primary);font-size:0.8rem;outline:none">
            <option value="">All Specialties</option>
            ${[...new Set(DB.getAll('doctors').map(d=>d.specialty))].map(s=>`<option value="${s}">${s}</option>`).join('')}
          </select>
        </div>
        <div class="table-wrapper">
          <table>
            <thead><tr><th>Doctor</th><th>Specialty</th><th>Qualification</th><th>Experience</th><th>Schedule</th><th>Consult Fee</th><th>Status</th><th>Actions</th></tr></thead>
            <tbody id="doctorTableBody"></tbody>
          </table>
        </div>
        <div class="pagination" id="doctorPagination"></div>
      </div>
    </div>`;
  updateDoctorStats();
  loadDoctorTable();
}

function updateDoctorStats() {
  const all   = DB.getAll('doctors');
  const today = new Date().toISOString().split('T')[0];
  const apts  = DB.getAll('appointments').filter(a=>a.date===today);
  const specs = [...new Set(all.map(d=>d.specialty))];
  document.getElementById('dStat1').textContent = all.length;
  document.getElementById('dStat2').textContent = all.filter(d=>d.status==='active').length;
  document.getElementById('dStat3').textContent = specs.length;
  document.getElementById('dStat4').textContent = apts.length;
}

function loadDoctorTable() {
  const specFilter = document.getElementById('doctorSpecFilter')?.value || '';
  const q = doctorSearch.toLowerCase();
  let docs = DB.getAll('doctors').filter(d => {
    const matchQ    = !q || d.name.toLowerCase().includes(q) || d.specialty.toLowerCase().includes(q);
    const matchSpec = !specFilter || d.specialty === specFilter;
    return matchQ && matchSpec;
  });
  docs.sort((a,b) => a.name.localeCompare(b.name));
  const { items, total, pages } = paginateArray(docs, doctorPage, DOCTORS_PER_PAGE);
  const tbody = document.getElementById('doctorTableBody');
  if (!tbody) return;
  tbody.innerHTML = items.length === 0
    ? `<tr><td colspan="8"><div class="empty-state"><i class="fa-solid fa-user-doctor"></i><p>No doctors found</p></div></td></tr>`
    : items.map(d => `
      <tr>
        <td>
          <div class="flex items-center gap-2">
            <div class="avatar" style="background:${avatarColor(d.name)}">${getInitials(d.name)}</div>
            <div>
              <div style="font-weight:600;font-size:0.87rem">${d.name}</div>
              <div style="font-size:0.72rem;color:var(--text-secondary)">${d.email||'—'}</div>
            </div>
          </div>
        </td>
        <td><span class="badge badge-blue">${d.specialty}</span></td>
        <td style="font-size:0.82rem">${d.qualification||'—'}</td>
        <td>${d.experience||0} yrs</td>
        <td style="font-size:0.78rem;color:var(--text-secondary)">${(d.schedule||'').replace(/,/g,' • ')}</td>
        <td style="color:var(--success);font-weight:600">${formatCurrency(d.consultFee)}</td>
        <td>${statusBadge(d.status)}</td>
        <td>
          <div class="flex gap-2">
            <button class="btn btn-ghost btn-sm btn-icon" onclick="viewDoctor('${d.id}')" title="View"><i class="fa-solid fa-eye"></i></button>
            <button class="btn btn-ghost btn-sm btn-icon" onclick="openDoctorModal('${d.id}')" title="Edit"><i class="fa-solid fa-pen"></i></button>
            <button class="btn btn-ghost btn-sm btn-icon" style="color:var(--danger)" onclick="deleteDoctor('${d.id}')" title="Delete"><i class="fa-solid fa-trash"></i></button>
          </div>
        </td>
      </tr>`).join('');
  renderPagination('doctorPagination', doctorPage, pages, total, DOCTORS_PER_PAGE, 'setDoctorPage');
}

function setDoctorPage(p) { doctorPage = p; loadDoctorTable(); }

function openDoctorModal(id = null) {
  const d = id ? DB.getById('doctors', id) : null;
  const specialties = ['Cardiology','Neurology','Pediatrics','Orthopedics','Dermatology','General Surgery','Gynecology','Psychiatry','Radiology','Oncology','Urology','ENT','Ophthalmology','General Medicine'];
  const body = `
    <div class="form-grid">
      <div class="form-group">
        <label>Full Name *</label>
        <input id="dName" value="${d?.name||''}" placeholder="Dr. John Smith"/>
      </div>
      <div class="form-group">
        <label>Specialty *</label>
        <select id="dSpec">
          <option value="" disabled ${!d?'selected':''}>Select specialty</option>
          ${specialties.map(s=>`<option value="${s}" ${d?.specialty===s?'selected':''}>${s}</option>`).join('')}
        </select>
      </div>
      <div class="form-group">
        <label>Qualification</label>
        <input id="dQual" value="${d?.qualification||''}" placeholder="MD, FACC"/>
      </div>
      <div class="form-group">
        <label>Experience (years)</label>
        <input id="dExp" type="number" min="0" value="${d?.experience||''}" placeholder="10"/>
      </div>
      <div class="form-group">
        <label>Phone</label>
        <input id="dPhone" value="${d?.phone||''}" placeholder="555-0101"/>
      </div>
      <div class="form-group">
        <label>Email</label>
        <input id="dEmail" type="email" value="${d?.email||''}" placeholder="doctor@hms.com"/>
      </div>
      <div class="form-group">
        <label>Consultation Fee ($)</label>
        <input id="dFee" type="number" min="0" value="${d?.consultFee||''}" placeholder="150"/>
      </div>
      <div class="form-group">
        <label>Status</label>
        <select id="dStatus">
          <option value="active"   ${(!d||d.status==='active')?'selected':''}>Active</option>
          <option value="inactive" ${d?.status==='inactive'?'selected':''}>Inactive</option>
        </select>
      </div>
      <div class="form-group form-full">
        <label>Schedule Days (comma-separated: Mon,Wed,Fri)</label>
        <input id="dSchedule" value="${d?.schedule||''}" placeholder="Mon,Wed,Fri"/>
      </div>
    </div>`;
  const footer = `
    <button class="btn btn-ghost" onclick="closeModal()">Cancel</button>
    <button class="btn btn-primary" onclick="saveDoctor('${id||''}')"><i class="fa-solid fa-save"></i> ${d?'Update':'Add'} Doctor</button>`;
  openModal(d?'Edit Doctor':'Add Doctor', body, footer);
}

function saveDoctor(id) {
  const name  = document.getElementById('dName').value.trim();
  const spec  = document.getElementById('dSpec').value;
  if (!name || !spec) { showToast('Name and specialty are required', 'warning'); return; }
  const data = {
    name, specialty: spec,
    qualification: document.getElementById('dQual').value,
    experience:    parseInt(document.getElementById('dExp').value)||0,
    phone:         document.getElementById('dPhone').value,
    email:         document.getElementById('dEmail').value,
    consultFee:    parseFloat(document.getElementById('dFee').value)||0,
    schedule:      document.getElementById('dSchedule').value,
    status:        document.getElementById('dStatus').value,
    avatar:        name.substring(0,2).toUpperCase()
  };
  if (id) { DB.update('doctors', id, data); showToast('Doctor updated', 'success'); }
  else     { DB.insert('doctors', data);    showToast('Doctor added', 'success'); }
  closeModal(); loadDoctorTable(); updateDoctorStats();
}

function viewDoctor(id) {
  const d    = DB.getById('doctors', id);
  const apts = DB.query('appointments', a=>a.doctorId===id).sort((a,b)=>b.date.localeCompare(a.date)).slice(0,5);
  const body = `
    <div class="profile-hero">
      <div class="avatar-lg" style="background:${avatarColor(d.name)}">${getInitials(d.name)}</div>
      <div>
        <h3>${d.name}</h3>
        <div class="meta">${d.specialty} • ${d.qualification||''}</div>
        <div class="meta">${d.phone||''} • ${d.email||''}</div>
        <div style="margin-top:8px">${statusBadge(d.status)}</div>
      </div>
    </div>
    <div class="grid-2" style="gap:12px;margin-bottom:16px">
      <div style="background:var(--glass);border-radius:10px;padding:14px">
        <div class="text-xs text-muted mb-2">Professional Info</div>
        <div class="text-sm"><b>Experience:</b> ${d.experience} years</div>
        <div class="text-sm mt-1"><b>Consult Fee:</b> ${formatCurrency(d.consultFee)}</div>
        <div class="text-sm mt-1"><b>Schedule:</b> ${(d.schedule||'').replace(/,/g,' • ')||'—'}</div>
      </div>
      <div style="background:var(--glass);border-radius:10px;padding:14px">
        <div class="text-xs text-muted mb-2">Stats</div>
        <div class="text-sm"><b>Total Appointments:</b> ${DB.count('appointments', a=>a.doctorId===id)}</div>
        <div class="text-sm mt-1"><b>Completed:</b> ${DB.count('appointments', a=>a.doctorId===id&&a.status==='completed')}</div>
        <div class="text-sm mt-1"><b>Prescriptions:</b> ${DB.count('prescriptions', r=>r.doctorId===id)}</div>
      </div>
    </div>
    ${apts.length>0?`<div class="text-xs text-muted mb-2" style="text-transform:uppercase;letter-spacing:.5px">Recent Appointments</div>
    ${apts.map(a=>`<div style="display:flex;justify-content:space-between;align-items:center;padding:8px 0;border-bottom:1px solid rgba(255,255,255,0.05);font-size:0.83rem">
      <span>${a.patientName}</span><span style="color:var(--text-secondary)">${a.reason} • ${formatDate(a.date)}</span>${statusBadge(a.status)}</div>`).join('')}`:''}`;
  openModal('Doctor Profile', body, `<button class="btn btn-ghost" onclick="closeModal()">Close</button><button class="btn btn-primary" onclick="closeModal();openDoctorModal('${id}')"><i class="fa-solid fa-pen"></i> Edit</button>`, 'lg');
}

function deleteDoctor(id) {
  const d = DB.getById('doctors', id);
  if (!confirm(`Delete Dr. ${d.name}?`)) return;
  DB.remove('doctors', id);
  showToast('Doctor removed', 'success');
  loadDoctorTable(); updateDoctorStats();
}
