/** appointments.js — Appointment Management Module */

let aptPage = 1, aptSearch = '', aptFilter = 'all';
const APTS_PER_PAGE = 10;

function renderAppointments() {
  const today = new Date().toISOString().split('T')[0];
  const all   = DB.getAll('appointments');
  const el    = document.getElementById('page-appointments');
  el.innerHTML = `
    <div class="page-header">
      <div class="page-header-left"><h2>Appointments</h2><p>Schedule and manage patient appointments</p></div>
      <button class="btn btn-primary" onclick="openAptModal()"><i class="fa-solid fa-plus"></i> Book Appointment</button>
    </div>

    <div class="stats-grid" style="grid-template-columns:repeat(5,1fr);margin-bottom:20px">
      <div class="stat-card">
        <div class="stat-icon" style="background:rgba(79,142,247,0.15)"><i class="fa-solid fa-calendar" style="color:#4f8ef7"></i></div>
        <div class="stat-info"><div class="value">${all.length}</div><div class="label">Total</div></div>
      </div>
      <div class="stat-card">
        <div class="stat-icon" style="background:rgba(245,158,11,0.15)"><i class="fa-solid fa-clock" style="color:#f59e0b"></i></div>
        <div class="stat-info"><div class="value">${all.filter(a=>a.status==='scheduled').length}</div><div class="label">Scheduled</div></div>
      </div>
      <div class="stat-card">
        <div class="stat-icon" style="background:rgba(124,58,237,0.15)"><i class="fa-solid fa-circle-check" style="color:#7c3aed"></i></div>
        <div class="stat-info"><div class="value">${all.filter(a=>a.status==='confirmed').length}</div><div class="label">Confirmed</div></div>
      </div>
      <div class="stat-card">
        <div class="stat-icon" style="background:rgba(16,185,129,0.15)"><i class="fa-solid fa-check-double" style="color:#10b981"></i></div>
        <div class="stat-info"><div class="value">${all.filter(a=>a.status==='completed').length}</div><div class="label">Completed</div></div>
      </div>
      <div class="stat-card">
        <div class="stat-icon" style="background:rgba(239,68,68,0.15)"><i class="fa-solid fa-ban" style="color:#ef4444"></i></div>
        <div class="stat-info"><div class="value">${all.filter(a=>a.status==='cancelled').length}</div><div class="label">Cancelled</div></div>
      </div>
    </div>

    <div class="grid-2" style="gap:20px;margin-bottom:20px">
      <div class="card">
        <div class="card-header"><div class="card-title"><i class="fa-solid fa-calendar-day"></i> Today's Schedule</div></div>
        <div class="card-body" style="padding:0">
          ${renderTodaySchedule(today)}
        </div>
      </div>
      <div class="card">
        <div class="card-header"><div class="card-title"><i class="fa-solid fa-calendar"></i> Calendar View</div></div>
        <div class="card-body"><div id="miniCal"></div></div>
      </div>
    </div>

    <div class="card">
      <div class="card-header">
        <div class="card-title"><i class="fa-solid fa-list"></i> All Appointments</div>
        <button class="btn btn-ghost btn-sm" onclick="exportAppointments()"><i class="fa-solid fa-download"></i> Export</button>
      </div>
      <div class="card-body" style="padding-bottom:0">
        <div class="list-controls">
          <div class="search-box">
            <i class="fa-solid fa-search"></i>
            <input type="text" placeholder="Search patient or doctor..." oninput="aptSearch=this.value;aptPage=1;loadAptTable()"/>
          </div>
          <select onchange="aptFilter=this.value;aptPage=1;loadAptTable()" style="background:var(--glass);border:1px solid var(--glass-border);border-radius:7px;padding:6px 10px;color:var(--text-primary);font-size:0.8rem;outline:none">
            <option value="all">All Status</option>
            <option value="scheduled">Scheduled</option>
            <option value="confirmed">Confirmed</option>
            <option value="completed">Completed</option>
            <option value="cancelled">Cancelled</option>
          </select>
          <input type="date" id="aptDateFilter" onchange="aptPage=1;loadAptTable()" style="background:var(--glass);border:1px solid var(--glass-border);border-radius:7px;padding:6px 10px;color:var(--text-primary);font-size:0.8rem;outline:none"/>
        </div>
        <div class="table-wrapper">
          <table>
            <thead><tr><th>Patient</th><th>Doctor</th><th>Date & Time</th><th>Reason</th><th>Fee</th><th>Status</th><th>Actions</th></tr></thead>
            <tbody id="aptTableBody"></tbody>
          </table>
        </div>
        <div class="pagination" id="aptPagination"></div>
      </div>
    </div>`;
  loadAptTable();
  renderMiniCalendar();
}

function renderTodaySchedule(today) {
  const apts = DB.query('appointments', a => a.date === today).sort((a,b) => a.time.localeCompare(b.time));
  if (!apts.length) return `<div class="empty-state"><i class="fa-solid fa-calendar-xmark"></i><p>No appointments today</p></div>`;
  return apts.map(a => `
    <div style="display:flex;align-items:center;gap:12px;padding:12px 18px;border-bottom:1px solid rgba(255,255,255,0.04)">
      <div style="text-align:center;min-width:44px;background:rgba(79,142,247,0.1);border-radius:8px;padding:6px">
        <div style="font-size:0.8rem;font-weight:700;color:var(--accent)">${a.time}</div>
      </div>
      <div class="avatar" style="background:${avatarColor(a.patientName)}">${getInitials(a.patientName)}</div>
      <div style="flex:1">
        <div style="font-size:0.85rem;font-weight:600">${a.patientName}</div>
        <div style="font-size:0.72rem;color:var(--text-secondary)">${a.doctorName} • ${a.reason}</div>
      </div>
      ${statusBadge(a.status)}
    </div>`).join('');
}

function loadAptTable() {
  const dateF = document.getElementById('aptDateFilter')?.value || '';
  const q = aptSearch.toLowerCase();
  let all = DB.getAll('appointments').filter(a => {
    const mQ = !q || a.patientName.toLowerCase().includes(q) || a.doctorName.toLowerCase().includes(q);
    const mF = aptFilter === 'all' || a.status === aptFilter;
    const mD = !dateF || a.date === dateF;
    return mQ && mF && mD;
  });
  all.sort((a,b) => (b.date+b.time).localeCompare(a.date+a.time));
  const { items, total, pages } = paginateArray(all, aptPage, APTS_PER_PAGE);
  const tbody = document.getElementById('aptTableBody');
  if (!tbody) return;
  tbody.innerHTML = items.length === 0
    ? `<tr><td colspan="7"><div class="empty-state"><i class="fa-solid fa-calendar"></i><p>No appointments found</p></div></td></tr>`
    : items.map(a => `
      <tr>
        <td>
          <div class="flex items-center gap-2">
            <div class="avatar" style="background:${avatarColor(a.patientName)}">${getInitials(a.patientName)}</div>
            <span style="font-weight:600;font-size:0.87rem">${a.patientName}</span>
          </div>
        </td>
        <td>
          <div style="font-size:0.85rem">${a.doctorName}</div>
          <div style="font-size:0.72rem;color:var(--text-secondary)">${a.specialty}</div>
        </td>
        <td>
          <div style="font-weight:600;font-size:0.85rem">${formatDate(a.date)}</div>
          <div style="font-size:0.72rem;color:var(--text-secondary)">${a.time}</div>
        </td>
        <td style="font-size:0.83rem">${a.reason}</td>
        <td style="color:var(--success);font-weight:600">${formatCurrency(a.fee)}</td>
        <td>${statusBadge(a.status)}</td>
        <td>
          <div class="flex gap-2">
            ${a.status!=='completed'&&a.status!=='cancelled'?`
              <button class="btn btn-ghost btn-sm btn-icon" title="Confirm" onclick="updateAptStatus('${a.id}','confirmed')" style="color:var(--accent)"><i class="fa-solid fa-circle-check"></i></button>
              <button class="btn btn-ghost btn-sm btn-icon" title="Complete" onclick="updateAptStatus('${a.id}','completed')" style="color:var(--success)"><i class="fa-solid fa-check-double"></i></button>
              <button class="btn btn-ghost btn-sm btn-icon" title="Cancel" onclick="updateAptStatus('${a.id}','cancelled')" style="color:var(--danger)"><i class="fa-solid fa-ban"></i></button>`:''}
            <button class="btn btn-ghost btn-sm btn-icon" onclick="openAptModal('${a.id}')" title="Edit"><i class="fa-solid fa-pen"></i></button>
            <button class="btn btn-ghost btn-sm btn-icon" style="color:var(--danger)" onclick="deleteApt('${a.id}')" title="Delete"><i class="fa-solid fa-trash"></i></button>
          </div>
        </td>
      </tr>`).join('');
  renderPagination('aptPagination', aptPage, pages, total, APTS_PER_PAGE, 'setAptPage');
}

function setAptPage(p) { aptPage = p; loadAptTable(); }

function updateAptStatus(id, status) {
  DB.update('appointments', id, { status });
  showToast(`Appointment ${status}`, 'success');
  DB.insert('activity', { type:'appointment', msg:`Appointment marked as ${status}`, time:new Date().toISOString() });
  loadAptTable();
  renderAppointments();
}

function openAptModal(id = null) {
  const a = id ? DB.getById('appointments', id) : null;
  const patients = DB.getAll('patients').filter(p=>p.status==='active');
  const doctors  = DB.getAll('doctors').filter(d=>d.status==='active');
  const reasons  = ['Regular Checkup','Follow-up Visit','Consultation','Emergency','Vaccination','Lab Review','Surgery Consultation','Other'];
  const body = `
    <div class="form-grid">
      <div class="form-group">
        <label>Patient *</label>
        <select id="aPatient">
          <option value="" disabled ${!a?'selected':''}>Select patient</option>
          ${patients.map(p=>`<option value="${p.id}|${p.name}" ${a?.patientId===p.id?'selected':''}>${p.name}</option>`).join('')}
        </select>
      </div>
      <div class="form-group">
        <label>Doctor *</label>
        <select id="aDoctor" onchange="updateAptFee(this)">
          <option value="" disabled ${!a?'selected':''}>Select doctor</option>
          ${doctors.map(d=>`<option value="${d.id}|${d.name}|${d.specialty}|${d.consultFee}" ${a?.doctorId===d.id?'selected':''}>${d.name} (${d.specialty})</option>`).join('')}
        </select>
      </div>
      <div class="form-group">
        <label>Date *</label>
        <input id="aDate" type="date" value="${a?.date||new Date().toISOString().split('T')[0]}"/>
      </div>
      <div class="form-group">
        <label>Time *</label>
        <select id="aTime">
          ${['09:00','09:30','10:00','10:30','11:00','11:30','12:00','14:00','14:30','15:00','15:30','16:00','16:30','17:00'].map(t=>`<option value="${t}" ${a?.time===t?'selected':''}>${t}</option>`).join('')}
        </select>
      </div>
      <div class="form-group">
        <label>Reason *</label>
        <select id="aReason">
          ${reasons.map(r=>`<option value="${r}" ${a?.reason===r?'selected':''}>${r}</option>`).join('')}
        </select>
      </div>
      <div class="form-group">
        <label>Consultation Fee (₹)</label>
        <input id="aFee" type="number" value="${a?.fee||''}" placeholder="0"/>
      </div>
      <div class="form-group">
        <label>Status</label>
        <select id="aStatus">
          <option value="scheduled" ${(!a||a.status==='scheduled')?'selected':''}>Scheduled</option>
          <option value="confirmed" ${a?.status==='confirmed'?'selected':''}>Confirmed</option>
          <option value="completed" ${a?.status==='completed'?'selected':''}>Completed</option>
          <option value="cancelled" ${a?.status==='cancelled'?'selected':''}>Cancelled</option>
        </select>
      </div>
      <div class="form-group form-full">
        <label>Notes</label>
        <textarea id="aNotes" placeholder="Additional notes...">${a?.notes||''}</textarea>
      </div>
    </div>`;
  const footer = `
    <button class="btn btn-ghost" onclick="closeModal()">Cancel</button>
    <button class="btn btn-primary" onclick="saveApt('${id||''}')"><i class="fa-solid fa-save"></i> ${a?'Update':'Book'} Appointment</button>`;
  openModal(a?'Edit Appointment':'Book Appointment', body, footer);
}

function updateAptFee(sel) {
  const parts = sel.value.split('|');
  if (parts[3]) document.getElementById('aFee').value = parts[3];
}

function saveApt(id) {
  const patParts = document.getElementById('aPatient').value.split('|');
  const docParts = document.getElementById('aDoctor').value.split('|');
  const date     = document.getElementById('aDate').value;
  const time     = document.getElementById('aTime').value;
  if (!patParts[0] || !docParts[0] || !date) { showToast('Please fill required fields', 'warning'); return; }
  const data = {
    patientId: patParts[0], patientName: patParts[1],
    doctorId:  docParts[0], doctorName:  docParts[1], specialty: docParts[2],
    date, time,
    reason: document.getElementById('aReason').value,
    fee:    parseFloat(document.getElementById('aFee').value)||0,
    status: document.getElementById('aStatus').value,
    notes:  document.getElementById('aNotes').value,
  };
  if (id) { DB.update('appointments', id, data); showToast('Appointment updated', 'success'); }
  else    { DB.insert('appointments', data);     showToast('Appointment booked', 'success');
    DB.insert('activity', { type:'appointment', msg:`Appointment booked for ${data.patientName}`, time:new Date().toISOString() }); }
  closeModal(); renderAppointments();
}

function deleteApt(id) {
  if (!confirm('Delete this appointment?')) return;
  DB.remove('appointments', id);
  showToast('Appointment deleted', 'success');
  loadAptTable();
}

function exportAppointments() {
  const all = DB.getAll('appointments');
  const rows = [['Patient','Doctor','Specialty','Date','Time','Reason','Fee','Status'],
    ...all.map(a=>[a.patientName,a.doctorName,a.specialty,a.date,a.time,a.reason,a.fee,a.status])];
  const csv = rows.map(r=>r.map(c=>`"${c||''}"`).join(',')).join('\n');
  const link = document.createElement('a');
  link.href = 'data:text/csv;charset=utf-8,' + encodeURIComponent(csv);
  link.download = 'appointments_export.csv';
  link.click();
  showToast('Exported as CSV', 'success');
}

function renderMiniCalendar() {
  const container = document.getElementById('miniCal');
  if (!container) return;
  const now    = new Date();
  const year   = now.getFullYear();
  const month  = now.getMonth();
  const first  = new Date(year, month, 1).getDay();
  const days   = new Date(year, month+1, 0).getDate();
  const apts   = DB.getAll('appointments');
  const aptDates = new Set(apts.map(a=>a.date));

  const names = ['Su','Mo','Tu','We','Th','Fr','Sa'];
  let html = `<div style="text-align:center;font-weight:700;margin-bottom:10px;font-size:0.9rem">
    ${now.toLocaleDateString('en-US',{month:'long',year:'numeric'})}
  </div>
  <div class="cal-grid">
    ${names.map(n=>`<div class="cal-day-name">${n}</div>`).join('')}
    ${Array(first).fill('<div></div>').join('')}
    ${Array.from({length:days},(_,i)=>{
      const d = i+1;
      const ds = `${year}-${String(month+1).padStart(2,'0')}-${String(d).padStart(2,'0')}`;
      const isToday = d===now.getDate();
      const hasApt  = aptDates.has(ds);
      return `<div class="cal-day ${isToday?'today':''} ${hasApt?'has-apt':''}" onclick="filterByDate('${ds}')" title="${hasApt?'Has appointments':''}">${d}</div>`;
    }).join('')}
  </div>`;
  container.innerHTML = html;
}

function filterByDate(ds) {
  document.getElementById('aptDateFilter').value = ds;
  aptPage = 1;
  loadAptTable();
}
