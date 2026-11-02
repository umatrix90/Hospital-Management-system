/** prescriptions.js — Prescription Management */

let rxPage = 1, rxSearch = '';
const RX_PER_PAGE = 8;

function renderPrescriptions() {
  const el = document.getElementById('page-prescriptions');
  el.innerHTML = `
    <div class="page-header">
      <div class="page-header-left"><h2>Prescriptions</h2><p>Create and manage patient prescriptions</p></div>
      <div class="flex gap-2">
        <button class="btn btn-ghost" onclick="navigate('ai-analyzer')" style="border:1px solid rgba(124,58,237,0.3)"><i class="fa-solid fa-wand-magic-sparkles" style="color:#a78bfa"></i> AI Prescription Helper</button>
        <button class="btn btn-primary" onclick="openRxModal()"><i class="fa-solid fa-plus"></i> New Prescription</button>
      </div>
    </div>
    <div class="card">
      <div class="card-header">
        <div class="card-title"><i class="fa-solid fa-prescription-bottle-medical"></i> All Prescriptions</div>
      </div>
      <div class="card-body" style="padding-bottom:0">
        <div class="list-controls">
          <div class="search-box">
            <i class="fa-solid fa-search"></i>
            <input type="text" placeholder="Search by patient, doctor, diagnosis..." oninput="rxSearch=this.value;rxPage=1;loadRxTable()"/>
          </div>
        </div>
        <div class="table-wrapper">
          <table>
            <thead><tr><th>Patient</th><th>Doctor</th><th>Diagnosis</th><th>Medications</th><th>Date</th><th>Actions</th></tr></thead>
            <tbody id="rxTableBody"></tbody>
          </table>
        </div>
        <div class="pagination" id="rxPagination"></div>
      </div>
    </div>`;
  loadRxTable();
}

function loadRxTable() {
  const q   = rxSearch.toLowerCase();
  const all = DB.getAll('prescriptions').filter(r =>
    !q || r.patientName.toLowerCase().includes(q) || r.doctorName.toLowerCase().includes(q) || (r.diagnosis||'').toLowerCase().includes(q)
  ).sort((a,b) => b.date.localeCompare(a.date));

  const { items, total, pages } = paginateArray(all, rxPage, RX_PER_PAGE);
  const tbody = document.getElementById('rxTableBody');
  if (!tbody) return;
  tbody.innerHTML = items.length === 0
    ? `<tr><td colspan="6"><div class="empty-state"><i class="fa-solid fa-prescription-bottle"></i><p>No prescriptions found</p></div></td></tr>`
    : items.map(r => `
      <tr>
        <td>
          <div class="flex items-center gap-2">
            <div class="avatar" style="background:${avatarColor(r.patientName)}">${getInitials(r.patientName)}</div>
            <span style="font-weight:600;font-size:0.87rem">${r.patientName}</span>
          </div>
        </td>
        <td style="font-size:0.83rem">${r.doctorName}<br><span style="color:var(--text-secondary);font-size:0.72rem">${r.doctorSpecialty}</span></td>
        <td><span class="badge badge-purple">${r.diagnosis||'—'}</span></td>
        <td style="font-size:0.78rem">${r.medications.map(m=>`<div>${m.name} ${m.dose}</div>`).join('')}</td>
        <td style="font-size:0.82rem;color:var(--text-secondary)">${formatDate(r.date)}</td>
        <td>
          <div class="flex gap-2">
            <button class="btn btn-ghost btn-sm btn-icon" onclick="viewRx('${r.id}')" title="View"><i class="fa-solid fa-eye"></i></button>
            <button class="btn btn-ghost btn-sm btn-icon" onclick="printRx('${r.id}')" title="Print"><i class="fa-solid fa-print"></i></button>
            <button class="btn btn-ghost btn-sm btn-icon" style="color:var(--danger)" onclick="deleteRx('${r.id}')" title="Delete"><i class="fa-solid fa-trash"></i></button>
          </div>
        </td>
      </tr>`).join('');
  renderPagination('rxPagination', rxPage, pages, total, RX_PER_PAGE, 'setRxPage');
}

function setRxPage(p) { rxPage = p; loadRxTable(); }

function openRxModal(id = null, prefill = null) {
  const rx       = id ? DB.getById('prescriptions', id) : (prefill || null);
  const patients = DB.getAll('patients').filter(p=>p.status==='active');
  const doctors  = DB.getAll('doctors').filter(d=>d.status==='active');
  const meds     = rx?.medications?.length ? rx.medications : [{ name:'', dose:'', freq:'', dur:'' }];
  const body = `
    <div class="form-grid">
      <div class="form-group">
        <label>Patient *</label>
        <select id="rxPatient">
          <option value="" disabled ${!rx?'selected':''}>Select patient</option>
          ${patients.map(p=>`<option value="${p.id}|${p.name}" ${rx?.patientId===p.id?'selected':''}>${p.name}</option>`).join('')}
        </select>
      </div>
      <div class="form-group">
        <label>Doctor *</label>
        <select id="rxDoctor">
          <option value="" disabled ${!rx?'selected':''}>Select doctor</option>
          ${doctors.map(d=>`<option value="${d.id}|${d.name}|${d.specialty}" ${rx?.doctorId===d.id?'selected':''}>${d.name}</option>`).join('')}
        </select>
      </div>
      <div class="form-group">
        <label>Date *</label>
        <input id="rxDate" type="date" value="${rx?.date||new Date().toISOString().split('T')[0]}"/>
      </div>
      <div class="form-group">
        <label>Diagnosis *</label>
        <input id="rxDiag" value="${rx?.diagnosis||''}" placeholder="e.g. Hypertension"/>
      </div>
      <div class="form-group form-full">
        <label>Notes / Instructions</label>
        <textarea id="rxNotes" placeholder="Additional instructions for patient...">${rx?.notes||''}</textarea>
      </div>
    </div>
    <div style="margin-top:8px">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px">
        <label style="font-size:0.78rem;font-weight:600;color:var(--text-secondary);text-transform:uppercase;letter-spacing:.4px">Medications</label>
        <button class="btn btn-ghost btn-sm" type="button" onclick="addMedRow()"><i class="fa-solid fa-plus"></i> Add</button>
      </div>
      <div id="medRows">
        ${meds.map((m,i) => medRowHTML(i, m)).join('')}
      </div>
    </div>`;
  const footer = `
    <button class="btn btn-ghost" onclick="closeModal()">Cancel</button>
    <button class="btn btn-primary" onclick="saveRx('${id||''}')"><i class="fa-solid fa-save"></i> Save Prescription</button>`;
  openModal('Prescription', body, footer, 'lg');
}

function medRowHTML(i, m = {}) {
  return `<div class="form-grid" id="medRow${i}" style="grid-template-columns:2fr 1fr 1fr 1fr auto;gap:8px;margin-bottom:8px;align-items:end">
    <input placeholder="Medication name" value="${m.name||''}" id="mName${i}" style="background:rgba(255,255,255,0.05);border:1px solid var(--glass-border);border-radius:8px;padding:8px 12px;color:var(--text-primary);font-size:0.83rem;outline:none;width:100%"/>
    <input placeholder="Dose" value="${m.dose||''}" id="mDose${i}" style="background:rgba(255,255,255,0.05);border:1px solid var(--glass-border);border-radius:8px;padding:8px 12px;color:var(--text-primary);font-size:0.83rem;outline:none;width:100%"/>
    <input placeholder="Frequency" value="${m.freq||''}" id="mFreq${i}" style="background:rgba(255,255,255,0.05);border:1px solid var(--glass-border);border-radius:8px;padding:8px 12px;color:var(--text-primary);font-size:0.83rem;outline:none;width:100%"/>
    <input placeholder="Duration" value="${m.dur||''}" id="mDur${i}" style="background:rgba(255,255,255,0.05);border:1px solid var(--glass-border);border-radius:8px;padding:8px 12px;color:var(--text-primary);font-size:0.83rem;outline:none;width:100%"/>
    <button type="button" onclick="document.getElementById('medRow${i}').remove()" style="background:rgba(239,68,68,0.1);border:none;border-radius:8px;padding:8px 10px;color:var(--danger);cursor:pointer"><i class="fa-solid fa-xmark"></i></button>
  </div>`;
}

let medRowCount = 1;
function addMedRow() {
  document.getElementById('medRows').insertAdjacentHTML('beforeend', medRowHTML(Date.now()));
}

function saveRx(id) {
  const patParts = document.getElementById('rxPatient').value.split('|');
  const docParts = document.getElementById('rxDoctor').value.split('|');
  const date     = document.getElementById('rxDate').value;
  const diag     = document.getElementById('rxDiag').value.trim();
  if (!patParts[0] || !docParts[0] || !date || !diag) { showToast('Fill required fields', 'warning'); return; }

  // Collect meds
  const rows = document.querySelectorAll('#medRows [id^="mName"]');
  const medications = [];
  rows.forEach(el => {
    const idx = el.id.replace('mName','');
    const name = el.value.trim();
    if (name) medications.push({
      name, dose: document.getElementById('mDose'+idx)?.value||'',
      freq: document.getElementById('mFreq'+idx)?.value||'',
      dur:  document.getElementById('mDur'+idx)?.value||''
    });
  });
  if (!medications.length) { showToast('Add at least one medication', 'warning'); return; }

  const data = {
    patientId: patParts[0], patientName: patParts[1],
    doctorId:  docParts[0], doctorName:  docParts[1], doctorSpecialty: docParts[2],
    date, diagnosis: diag, medications,
    notes: document.getElementById('rxNotes').value,
  };
  if (id) { DB.update('prescriptions', id, data); showToast('Prescription updated', 'success'); }
  else    { DB.insert('prescriptions', data);     showToast('Prescription saved', 'success');
    DB.insert('activity', { type:'prescription', msg:`Prescription created for ${data.patientName}`, time:new Date().toISOString() }); }
  closeModal(); loadRxTable();
}

function viewRx(id) {
  const rx = DB.getById('prescriptions', id);
  const settings = DB.getAll('settings')[0] || {};
  const body = `
    <div style="text-align:center;padding-bottom:14px;border-bottom:1px solid var(--glass-border);margin-bottom:16px">
      <div style="font-size:1.1rem;font-weight:800;color:var(--accent)">${settings.hospitalName||'MediCare Hospital'}</div>
      <div style="font-size:0.78rem;color:var(--text-secondary)">${settings.address||''}</div>
    </div>
    <div class="grid-2" style="gap:12px;margin-bottom:14px">
      <div><div class="text-xs text-muted">Patient</div><div style="font-weight:600">${rx.patientName}</div></div>
      <div><div class="text-xs text-muted">Date</div><div style="font-weight:600">${formatDate(rx.date)}</div></div>
      <div><div class="text-xs text-muted">Doctor</div><div style="font-weight:600">${rx.doctorName}</div></div>
      <div><div class="text-xs text-muted">Specialty</div><div style="font-weight:600">${rx.doctorSpecialty}</div></div>
    </div>
    <div style="background:rgba(124,58,237,0.1);border-radius:8px;padding:10px 14px;margin-bottom:14px">
      <span class="text-xs text-muted">Diagnosis: </span><strong>${rx.diagnosis}</strong>
    </div>
    <div style="font-size:0.78rem;font-weight:600;color:var(--text-secondary);text-transform:uppercase;letter-spacing:.5px;margin-bottom:8px">Medications</div>
    <table style="width:100%;border-collapse:collapse;font-size:0.83rem">
      <thead><tr style="background:rgba(255,255,255,0.04)">
        <th style="padding:8px;text-align:left;color:var(--text-secondary);font-size:0.72rem">Medicine</th>
        <th style="padding:8px;text-align:left;color:var(--text-secondary);font-size:0.72rem">Dose</th>
        <th style="padding:8px;text-align:left;color:var(--text-secondary);font-size:0.72rem">Frequency</th>
        <th style="padding:8px;text-align:left;color:var(--text-secondary);font-size:0.72rem">Duration</th>
      </tr></thead>
      <tbody>${rx.medications.map(m=>`<tr><td style="padding:8px">${m.name}</td><td style="padding:8px">${m.dose}</td><td style="padding:8px">${m.freq}</td><td style="padding:8px">${m.dur}</td></tr>`).join('')}</tbody>
    </table>
    ${rx.notes?`<div style="margin-top:14px;padding:10px 14px;background:var(--glass);border-radius:8px;font-size:0.83rem"><b>Notes:</b> ${rx.notes}</div>`:''}`;
  openModal('Prescription Details', body,
    `<button class="btn btn-ghost" onclick="closeModal()">Close</button>
     <button class="btn btn-primary" onclick="printRx('${id}')"><i class="fa-solid fa-print"></i> Print</button>`, 'lg');
}

function printRx(id) {
  const rx = DB.getById('prescriptions', id);
  const settings = DB.getAll('settings')[0] || {};
  printContent(`
    <h1>${settings.hospitalName||'MediCare Hospital'}</h1>
    <p>${settings.address||''} | ${settings.phone||''}</p>
    <hr/>
    <p><b>Patient:</b> ${rx.patientName} &nbsp;&nbsp; <b>Date:</b> ${formatDate(rx.date)}</p>
    <p><b>Doctor:</b> ${rx.doctorName} (${rx.doctorSpecialty})</p>
    <p><b>Diagnosis:</b> ${rx.diagnosis}</p>
    <table><thead><tr><th>Medication</th><th>Dose</th><th>Frequency</th><th>Duration</th></tr></thead>
    <tbody>${rx.medications.map(m=>`<tr><td>${m.name}</td><td>${m.dose}</td><td>${m.freq}</td><td>${m.dur}</td></tr>`).join('')}</tbody></table>
    ${rx.notes?`<p><b>Instructions:</b> ${rx.notes}</p>`:''}
    <p style="margin-top:40px;border-top:1px solid #ccc;padding-top:10px"><b>Doctor's Signature:</b> ____________________</p>`, 'Prescription');
}

function deleteRx(id) {
  if (!confirm('Delete this prescription?')) return;
  DB.remove('prescriptions', id);
  showToast('Prescription deleted', 'success');
  loadRxTable();
}
