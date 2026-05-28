/** wards.js — Ward & Bed Management */

let wardFilter = 'all', wardTypeFilter = '';

function renderWards() {
  const all   = DB.getAll('wards');
  const types = [...new Set(all.map(w => w.type))];
  const el    = document.getElementById('page-wards');

  const totalBeds    = all.length;
  const occupiedBeds = all.filter(w => w.status === 'occupied').length;
  const availBeds    = all.filter(w => w.status === 'available').length;
  const maintBeds    = all.filter(w => w.status === 'maintenance').length;
  const occRate      = totalBeds ? Math.round(occupiedBeds / totalBeds * 100) : 0;

  el.innerHTML = `
    <div class="page-header">
      <div class="page-header-left"><h2>Wards & Rooms</h2><p>Bed management and patient admissions</p></div>
      <div class="flex gap-2">
        <button class="btn btn-success" onclick="openAdmitModal()"><i class="fa-solid fa-bed-pulse"></i> Admit Patient</button>
      </div>
    </div>

    <div class="stats-grid" style="grid-template-columns:repeat(5,1fr);margin-bottom:20px">
      <div class="stat-card">
        <div class="stat-icon" style="background:rgba(79,142,247,0.15)"><i class="fa-solid fa-hospital" style="color:#4f8ef7"></i></div>
        <div class="stat-info"><div class="value">${totalBeds}</div><div class="label">Total Beds</div></div>
      </div>
      <div class="stat-card">
        <div class="stat-icon" style="background:rgba(239,68,68,0.15)"><i class="fa-solid fa-bed-pulse" style="color:#ef4444"></i></div>
        <div class="stat-info"><div class="value">${occupiedBeds}</div><div class="label">Occupied</div></div>
      </div>
      <div class="stat-card">
        <div class="stat-icon" style="background:rgba(16,185,129,0.15)"><i class="fa-solid fa-bed" style="color:#10b981"></i></div>
        <div class="stat-info"><div class="value">${availBeds}</div><div class="label">Available</div></div>
      </div>
      <div class="stat-card">
        <div class="stat-icon" style="background:rgba(245,158,11,0.15)"><i class="fa-solid fa-wrench" style="color:#f59e0b"></i></div>
        <div class="stat-info"><div class="value">${maintBeds}</div><div class="label">Maintenance</div></div>
      </div>
      <div class="stat-card">
        <div class="stat-icon" style="background:rgba(124,58,237,0.15)"><i class="fa-solid fa-percent" style="color:#7c3aed"></i></div>
        <div class="stat-info"><div class="value">${occRate}%</div><div class="label">Occupancy Rate</div>
          <div style="margin-top:6px"><div class="progress-bar"><div class="progress-bar-fill" style="width:${occRate}%;background:${occRate>80?'var(--danger)':occRate>60?'var(--warning)':'var(--success)'}"></div></div></div>
        </div>
      </div>
    </div>

    <div class="list-controls" style="margin-bottom:16px">
      <div class="flex gap-2" style="flex-wrap:wrap">
        ${['all','available','occupied','maintenance'].map(s=>`
          <button onclick="wardFilter='${s}';renderWardGrid()" class="btn btn-sm ${s==='all'?'btn-primary':'btn-ghost'}" id="wfBtn_${s}">${s.charAt(0).toUpperCase()+s.slice(1)}</button>
        `).join('')}
        <select onchange="wardTypeFilter=this.value;renderWardGrid()" style="background:var(--glass);border:1px solid var(--glass-border);border-radius:7px;padding:6px 10px;color:var(--text-primary);font-size:0.8rem;outline:none">
          <option value="">All Ward Types</option>
          ${types.map(t=>`<option value="${t}">${t}</option>`).join('')}
        </select>
      </div>
    </div>

    <!-- Ward sections -->
    <div id="wardGrid"></div>
  `;
  renderWardGrid();
}

function renderWardGrid() {
  // Update filter button styles
  ['all','available','occupied','maintenance'].forEach(s => {
    const b = document.getElementById('wfBtn_'+s);
    if (b) b.className = `btn btn-sm ${s===wardFilter?'btn-primary':'btn-ghost'}`;
  });

  let beds = DB.getAll('wards');
  if (wardFilter !== 'all') beds = beds.filter(b => b.status === wardFilter);
  if (wardTypeFilter)       beds = beds.filter(b => b.type === wardTypeFilter);

  // Group by ward name
  const grouped = {};
  beds.forEach(b => { if (!grouped[b.ward]) grouped[b.ward] = []; grouped[b.ward].push(b); });

  const container = document.getElementById('wardGrid');
  if (!container) return;

  if (!Object.keys(grouped).length) {
    container.innerHTML = `<div class="empty-state"><i class="fa-solid fa-bed"></i><p>No beds match your filter</p></div>`;
    return;
  }

  container.innerHTML = Object.entries(grouped).map(([wardName, wardBeds]) => {
    const occ   = wardBeds.filter(b=>b.status==='occupied').length;
    const total = wardBeds.length;
    const rate  = Math.round(occ/total*100);
    return `
      <div class="card" style="margin-bottom:20px">
        <div class="card-header">
          <div class="card-title">
            <i class="fa-solid fa-door-open"></i> ${wardName}
            <span class="badge badge-gray" style="margin-left:8px">${wardBeds[0]?.type||''}</span>
          </div>
          <div class="flex items-center gap-3">
            <span style="font-size:0.78rem;color:var(--text-secondary)">${occ}/${total} beds occupied (${rate}%)</span>
            <span style="color:var(--success);font-size:0.78rem;font-weight:600">${formatCurrency(wardBeds[0]?.pricePerDay)}/day</span>
          </div>
        </div>
        <div class="card-body">
          <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(160px,1fr));gap:10px">
            ${wardBeds.map(bed => `
              <div style="
                background:${bed.status==='occupied'?'rgba(239,68,68,0.08)':bed.status==='maintenance'?'rgba(245,158,11,0.08)':'rgba(16,185,129,0.08)'};
                border:1px solid ${bed.status==='occupied'?'rgba(239,68,68,0.25)':bed.status==='maintenance'?'rgba(245,158,11,0.25)':'rgba(16,185,129,0.25)'};
                border-radius:10px;padding:12px;cursor:pointer;transition:var(--transition)
              " onclick="viewBed('${bed.id}')" title="${bed.status==='occupied'?'Patient: '+bed.patientName:'Available'}">
                <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px">
                  <span style="font-size:0.72rem;font-weight:700;color:var(--text-secondary)">${bed.roomNo}</span>
                  <i class="fa-solid fa-${bed.status==='occupied'?'person-dots-from-line':bed.status==='maintenance'?'wrench':'bed'}" 
                     style="color:${bed.status==='occupied'?'var(--danger)':bed.status==='maintenance'?'var(--warning)':'var(--success)'};font-size:0.9rem"></i>
                </div>
                ${bed.status==='occupied'
                  ? `<div style="font-size:0.75rem;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${bed.patientName}</div>
                     <div style="font-size:0.68rem;color:var(--text-secondary)">Since ${formatDate(bed.admittedDate)}</div>`
                  : `<div style="font-size:0.75rem;color:${bed.status==='maintenance'?'var(--warning)':'var(--success)'};font-weight:600">${bed.status.charAt(0).toUpperCase()+bed.status.slice(1)}</div>`}
              </div>`).join('')}
          </div>
        </div>
      </div>`;
  }).join('');
}

function viewBed(id) {
  const bed = DB.getById('wards', id);
  const patients = DB.getAll('patients').filter(p=>p.status==='active');
  const isOccupied = bed.status === 'occupied';

  let daysAdmitted = 0, totalCost = 0;
  if (isOccupied && bed.admittedDate) {
    daysAdmitted = Math.max(1, Math.ceil((new Date() - new Date(bed.admittedDate)) / 86400000));
    totalCost = daysAdmitted * bed.pricePerDay;
  }

  const body = `
    <div style="display:flex;gap:12px;align-items:center;margin-bottom:16px;padding:14px;background:var(--glass);border-radius:10px">
      <i class="fa-solid fa-door-open" style="font-size:1.5rem;color:var(--accent)"></i>
      <div>
        <div style="font-weight:700;font-size:1rem">${bed.roomNo} — ${bed.ward}</div>
        <div style="color:var(--text-secondary);font-size:0.82rem">${bed.type} Ward • ${formatCurrency(bed.pricePerDay)}/day</div>
      </div>
      <div style="margin-left:auto">${statusBadge(bed.status)}</div>
    </div>

    ${isOccupied ? `
      <div style="background:rgba(239,68,68,0.08);border:1px solid rgba(239,68,68,0.2);border-radius:10px;padding:14px;margin-bottom:14px">
        <div style="font-weight:700;margin-bottom:8px">Currently Admitted Patient</div>
        <div class="grid-2" style="gap:8px;font-size:0.84rem">
          <div><b>Patient:</b> ${bed.patientName}</div>
          <div><b>Admitted:</b> ${formatDate(bed.admittedDate)}</div>
          <div><b>Days:</b> ${daysAdmitted} day(s)</div>
          <div><b>Accrued Cost:</b> <span style="color:var(--warning);font-weight:700">${formatCurrency(totalCost)}</span></div>
        </div>
      </div>
      <div class="flex gap-2" style="justify-content:center">
        <button class="btn btn-warning" onclick="dischargeBed('${id}')"><i class="fa-solid fa-right-from-bracket"></i> Discharge Patient</button>
        <button class="btn btn-ghost btn-sm" onclick="setBedMaintenance('${id}')"><i class="fa-solid fa-wrench"></i> Set Maintenance</button>
      </div>
    ` : `
      <div class="form-group" style="margin-bottom:12px">
        <label>Admit Patient</label>
        <select id="admitPatSel" style="width:100%;background:rgba(255,255,255,0.05);border:1px solid var(--glass-border);border-radius:8px;padding:10px;color:var(--text-primary);font-size:0.87rem;outline:none">
          <option value="" disabled selected>Select patient to admit</option>
          ${patients.map(p=>`<option value="${p.id}|${p.name}">${p.name}</option>`).join('')}
        </select>
      </div>
      <div class="flex gap-2" style="justify-content:center">
        <button class="btn btn-success" onclick="admitPatientToBed('${id}')"><i class="fa-solid fa-bed-pulse"></i> Admit Patient</button>
        ${bed.status!=='maintenance'?`<button class="btn btn-ghost btn-sm" onclick="setBedMaintenance('${id}')"><i class="fa-solid fa-wrench"></i> Set Maintenance</button>`:''}
        ${bed.status==='maintenance'?`<button class="btn btn-ghost btn-sm" onclick="setBedAvailable('${id}')"><i class="fa-solid fa-check"></i> Mark Available</button>`:''}
      </div>
    `}`;

  openModal('Bed Details', body, `<button class="btn btn-ghost" onclick="closeModal()">Close</button>`);
}

function openAdmitModal() {
  const patients  = DB.getAll('patients').filter(p=>p.status==='active');
  const availBeds = DB.getAll('wards').filter(b=>b.status==='available');
  const body = `
    <div class="form-grid">
      <div class="form-group">
        <label>Patient *</label>
        <select id="admPat">
          <option value="" disabled selected>Select patient</option>
          ${patients.map(p=>`<option value="${p.id}|${p.name}">${p.name}</option>`).join('')}
        </select>
      </div>
      <div class="form-group">
        <label>Available Bed *</label>
        <select id="admBed">
          <option value="" disabled selected>Select bed</option>
          ${availBeds.map(b=>`<option value="${b.id}">${b.roomNo} — ${b.ward} (${formatCurrency(b.pricePerDay)}/day)</option>`).join('')}
        </select>
      </div>
      <div class="form-group">
        <label>Admission Date</label>
        <input id="admDate" type="date" value="${new Date().toISOString().split('T')[0]}"/>
      </div>
    </div>`;
  openModal('Admit Patient', body,
    `<button class="btn btn-ghost" onclick="closeModal()">Cancel</button>
     <button class="btn btn-success" onclick="admitFromModal()"><i class="fa-solid fa-bed-pulse"></i> Admit</button>`);
}

function admitFromModal() {
  const patParts = document.getElementById('admPat').value.split('|');
  const bedId    = document.getElementById('admBed').value;
  const date     = document.getElementById('admDate').value;
  if (!patParts[0] || !bedId) { showToast('Select patient and bed', 'warning'); return; }
  DB.update('wards', bedId, { status:'occupied', patientId:patParts[0], patientName:patParts[1], admittedDate:date });
  showToast(`${patParts[1]} admitted successfully`, 'success');
  DB.insert('activity', { type:'ward', msg:`${patParts[1]} admitted to bed`, time:new Date().toISOString() });
  closeModal(); renderWards();
}

function admitPatientToBed(bedId) {
  const sel = document.getElementById('admitPatSel');
  if (!sel?.value) { showToast('Select a patient', 'warning'); return; }
  const parts = sel.value.split('|');
  DB.update('wards', bedId, { status:'occupied', patientId:parts[0], patientName:parts[1], admittedDate:new Date().toISOString().split('T')[0] });
  showToast(`${parts[1]} admitted`, 'success');
  DB.insert('activity', { type:'ward', msg:`${parts[1]} admitted to bed`, time:new Date().toISOString() });
  closeModal(); renderWards();
}

function dischargeBed(bedId) {
  const bed = DB.getById('wards', bedId);
  if (!confirm(`Discharge ${bed.patientName} from ${bed.roomNo}?`)) return;
  DB.update('wards', bedId, { status:'available', patientId:null, patientName:null, admittedDate:null });
  showToast('Patient discharged successfully', 'success');
  DB.insert('activity', { type:'ward', msg:`${bed.patientName} discharged`, time:new Date().toISOString() });
  closeModal(); renderWards();
}

function setBedMaintenance(bedId) {
  DB.update('wards', bedId, { status:'maintenance', patientId:null, patientName:null, admittedDate:null });
  showToast('Bed set to maintenance', 'warning');
  closeModal(); renderWards();
}

function setBedAvailable(bedId) {
  DB.update('wards', bedId, { status:'available' });
  showToast('Bed marked as available', 'success');
  closeModal(); renderWards();
}
