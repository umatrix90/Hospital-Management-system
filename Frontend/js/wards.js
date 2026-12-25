/** wards.js — Ward & Bed Management */

let wardFilter = 'all', wardTypeFilter = '';
const wardExpandedTypes = new Set();
let wardDataVersion = 0, wardRefreshSequence = 0, lastWardRefresh = 0;

function wardRate(bed) {
  return bed.ratePending ? 'Rate not set' : `${formatCurrency(bed.pricePerDay)}/day`;
}

function selectWardType(type) {
  wardTypeFilter = wardTypeFilter === type ? '' : type;
  renderWards();
}

function toggleWardBeds(type) {
  if (wardExpandedTypes.has(type)) wardExpandedTypes.delete(type); else wardExpandedTypes.add(type);
  renderWardGrid();
}

function wardText(value) {
  return String(value ?? '').replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
}

function todayLocal() {
  const date = new Date();
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

async function wardRequest(method, path, body) {
  const token = Auth.getToken();
  const response = await fetch(`${API_BASE}/wards${path}`, {
    method,
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: body ? JSON.stringify(body) : undefined
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok || !result.success) throw new Error(result.message || 'Unable to save bed details.');
  return result.data;
}

function storeWard(bed) {
  wardDataVersion++;
  const beds = DB.getAll('wards');
  const index = beds.findIndex(item => item.id === bed.id);
  if (index < 0) beds.push(bed); else beds[index] = bed;
  DB.setAll('wards', beds);
}

async function refreshWardData() {
  const sequence = ++wardRefreshSequence;
  const version = wardDataVersion;
  try {
    const beds = await wardRequest('GET', '');
    if (!Array.isArray(beds) || version !== wardDataVersion || sequence < lastWardRefresh) return;
    lastWardRefresh = sequence;
    DB.setAll('wards', beds);
    if (typeof currentPage !== 'undefined' && currentPage === 'wards') renderWards();
  } catch (error) {
    console.error('[HMS] Unable to refresh bed availability:', error);
  }
}

async function submitWardAction(button, action) {
  if (button) button.disabled = true;
  try { await action(); }
  catch (error) { showToast(wardText(error.message || 'Unable to connect to the server.'), 'error'); }
  finally { if (button) button.disabled = false; }
}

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

    <div class="stats-grid ward-stats">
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

    <div class="ward-overview-heading"><div><h3>Ward-wise Bed Availability</h3><p>Click a ward type to view its beds</p></div></div>
    <div class="ward-overview">
      ${types.map(type => {
        const group = all.filter(bed => bed.type === type);
        const occupied = group.filter(bed => bed.status === 'occupied').length;
        const available = group.filter(bed => bed.status === 'available').length;
        const maintenance = group.filter(bed => bed.status === 'maintenance').length;
        const percent = group.length ? Math.round(occupied / group.length * 100) : 0;
        return `<button type="button" class="ward-summary ${wardTypeFilter === type ? 'selected' : ''}" data-type="${wardText(type)}" onclick="selectWardType(this.dataset.type)">
          <div class="ward-summary-heading"><span>${wardText(type)}</span><strong>${group.length} beds</strong></div>
          <div class="ward-summary-counts"><span class="text-success">${available} Available</span><span class="text-danger">${occupied} Occupied</span>${maintenance ? `<span>${maintenance} Maintenance</span>` : ''}</div>
          <div class="progress-bar"><div class="progress-bar-fill" style="width:${percent}%"></div></div>
        </button>`;
      }).join('')}
    </div>
    ${all.some(bed => bed.ratePending) ? '<p class="ward-label-note">Generated bed labels are temporary. Open a bed and select Edit Details to set its actual room number and daily rate.</p>' : ''}

    <div class="list-controls" style="margin-bottom:16px">
      <div class="flex gap-2" style="flex-wrap:wrap">
        ${['all','available','occupied','maintenance'].map(s=>`
          <button onclick="wardFilter='${s}';renderWardGrid()" class="btn btn-sm ${s==='all'?'btn-primary':'btn-ghost'}" id="wfBtn_${s}">${s.charAt(0).toUpperCase()+s.slice(1)}</button>
        `).join('')}
        <select onchange="wardTypeFilter=this.value;renderWards()" style="background:var(--glass);border:1px solid var(--glass-border);border-radius:7px;padding:6px 10px;color:var(--text-primary);font-size:0.8rem;outline:none">
          <option value="">All Ward Types</option>
          ${types.map(t=>`<option value="${wardText(t)}" ${wardTypeFilter === t ? 'selected' : ''}>${wardText(t)}</option>`).join('')}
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

  const allBeds = DB.getAll('wards');
  let beds = allBeds;
  if (wardFilter !== 'all') beds = beds.filter(b => b.status === wardFilter);
  if (wardTypeFilter)       beds = beds.filter(b => b.type === wardTypeFilter);

  // Group by ward type so availability remains clear even with multiple wards.
  const grouped = Object.create(null);
  beds.forEach(b => { const type = b.type || 'Other'; if (!grouped[type]) grouped[type] = []; grouped[type].push(b); });

  const container = document.getElementById('wardGrid');
  if (!container) return;

  if (!Object.keys(grouped).length) {
    const emptyMessage = DB.getAll('wards').length ? 'No beds match your filter.' : 'No beds are configured yet.';
    container.innerHTML = `<div class="empty-state"><i class="fa-solid fa-bed"></i><p>${emptyMessage}</p></div>`;
    return;
  }

  container.innerHTML = Object.entries(grouped).map(([wardType, wardBeds]) => {
    const allTypeBeds = allBeds.filter(b => (b.type || 'Other') === wardType);
    const occ   = allTypeBeds.filter(b=>b.status==='occupied').length;
    const available = allTypeBeds.filter(b=>b.status==='available').length;
    const maintenance = allTypeBeds.filter(b=>b.status==='maintenance').length;
    const total = allTypeBeds.length;
    const rate  = Math.round(occ/total*100);
    const expanded = wardExpandedTypes.has(wardType);
    const shown = expanded ? wardBeds : wardBeds.slice(0, 12);
    return `
      <div class="card" style="margin-bottom:20px">
        <div class="card-header">
          <div class="card-title">
            <i class="fa-solid fa-door-open"></i> ${wardText(wardType)} Beds
          </div>
          <div class="flex items-center gap-3">
            <span style="font-size:0.78rem;color:var(--text-secondary)">${available} available · ${occ} occupied${maintenance ? ` · ${maintenance} maintenance` : ''} (${rate}% occupied)</span>
          </div>
        </div>
        <div class="card-body">
          <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(160px,1fr));gap:10px">
            ${shown.map(bed => `
              <div style="
                background:${bed.status==='occupied'?'rgba(239,68,68,0.08)':bed.status==='maintenance'?'rgba(245,158,11,0.08)':'rgba(16,185,129,0.08)'};
                border:1px solid ${bed.status==='occupied'?'rgba(239,68,68,0.25)':bed.status==='maintenance'?'rgba(245,158,11,0.25)':'rgba(16,185,129,0.25)'};
                border-radius:10px;padding:12px;cursor:pointer;transition:var(--transition)
              " data-bed-id="${wardText(bed.id)}" onclick="viewBed(this.dataset.bedId)" title="${wardText(bed.status==='occupied'?'Patient: '+bed.patientName:'Available')}">
                <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px">
                  <span style="font-size:0.72rem;font-weight:700;color:var(--text-secondary)">${wardText(bed.roomNo)} · Bed ${wardText(bed.bedNo)}</span>
                  <i class="fa-solid fa-${bed.status==='occupied'?'person-dots-from-line':bed.status==='maintenance'?'wrench':'bed'}" 
                     style="color:${bed.status==='occupied'?'var(--danger)':bed.status==='maintenance'?'var(--warning)':'var(--success)'};font-size:0.9rem"></i>
                </div>
                ${bed.status==='occupied'
                  ? `<div style="font-size:0.75rem;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${wardText(bed.patientName)}</div>
                     <div style="font-size:0.68rem;color:var(--text-secondary)">Since ${formatDate(bed.admittedDate)}</div>`
                  : `<div style="font-size:0.75rem;color:${bed.status==='maintenance'?'var(--warning)':'var(--success)'};font-weight:600">${bed.status.charAt(0).toUpperCase()+bed.status.slice(1)}</div>`}
              </div>`).join('')}
          </div>
          ${wardBeds.length > 12 ? `<button class="btn btn-ghost btn-sm" style="margin-top:14px" data-type="${wardText(wardType)}" onclick="toggleWardBeds(this.dataset.type)">${expanded ? 'Show fewer' : `Show all ${wardBeds.length} matching beds`}</button>` : ''}
        </div>
      </div>`;
  }).join('');
}

function viewBed(id) {
  const bed = DB.getById('wards', id);
  if (!bed) { showToast('Bed not found. Please refresh.', 'warning'); return; }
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
        <div style="font-weight:700;font-size:1rem">${wardText(bed.roomNo)} — ${wardText(bed.ward)} · Bed ${wardText(bed.bedNo)}</div>
        <div style="color:var(--text-secondary);font-size:0.82rem">${wardText(bed.type)} Ward • ${wardText(wardRate(bed))}</div>
      </div>
      <div style="margin-left:auto">${statusBadge(bed.status)}</div>
    </div>

    ${isOccupied ? `
      <div style="background:rgba(239,68,68,0.08);border:1px solid rgba(239,68,68,0.2);border-radius:10px;padding:14px;margin-bottom:14px">
        <div style="font-weight:700;margin-bottom:8px">Currently Admitted Patient</div>
        <div class="grid-2" style="gap:8px;font-size:0.84rem">
          <div><b>Patient:</b> ${wardText(bed.patientName)}</div>
          <div><b>Admitted:</b> ${formatDate(bed.admittedDate)}</div>
          <div><b>Days:</b> ${daysAdmitted} day(s)</div>
          <div><b>Accrued Cost:</b> <span style="color:var(--warning);font-weight:700">${bed.ratePending ? 'Rate not set' : formatCurrency(totalCost)}</span></div>
        </div>
      </div>
      <div class="flex gap-2" style="justify-content:center">
        <button class="btn btn-warning" data-bed-id="${wardText(id)}" onclick="dischargeBed(this.dataset.bedId, this)"><i class="fa-solid fa-right-from-bracket"></i> Discharge Patient</button>
      </div>
    ` : `
      ${bed.status === 'available' ? `<div class="form-group" style="margin-bottom:12px">
        <label>Admit Patient</label>
        <select id="admitPatSel" style="width:100%;background:rgba(255,255,255,0.05);border:1px solid var(--glass-border);border-radius:8px;padding:10px;color:var(--text-primary);font-size:0.87rem;outline:none">
          <option value="" disabled selected>Select patient to admit</option>
          ${patients.map(p=>`<option value="${wardText(p.id)}">${wardText(p.name)}</option>`).join('')}
        </select>
      </div>` : '<p class="text-muted">Mark this bed available before admitting a patient.</p>'}
      <div class="flex gap-2" style="justify-content:center">
        ${bed.status==='available'?`<button class="btn btn-success" data-bed-id="${wardText(id)}" onclick="admitPatientToBed(this.dataset.bedId, this)"><i class="fa-solid fa-bed-pulse"></i> Admit Patient</button>`:''}
        ${bed.status==='available'?`<button class="btn btn-ghost btn-sm" data-bed-id="${wardText(id)}" onclick="setBedMaintenance(this.dataset.bedId, this)"><i class="fa-solid fa-wrench"></i> Set Maintenance</button>`:''}
        ${bed.status==='maintenance'?`<button class="btn btn-ghost btn-sm" data-bed-id="${wardText(id)}" onclick="setBedAvailable(this.dataset.bedId, this)"><i class="fa-solid fa-check"></i> Mark Available</button>`:''}
      </div>
    `}`;

  openModal('Bed Details', body, `<button class="btn btn-ghost" onclick="closeModal()">Close</button><button class="btn btn-primary" data-bed-id="${wardText(id)}" onclick="openEditBedModal(this.dataset.bedId)">Edit Details</button>`);
}

function openEditBedModal(id) {
  const bed = DB.getById('wards', id);
  if (!bed) { showToast('Bed not found. Please refresh.', 'warning'); return; }
  const body = `<div class="form-grid">
    <div class="form-group"><label for="editWard">Ward Name *</label><input id="editWard" value="${wardText(bed.ward)}" maxlength="100"/></div>
    <div class="form-group"><label for="editRoom">Room Number *</label><input id="editRoom" value="${wardText(bed.roomNo)}" maxlength="50"/></div>
    <div class="form-group"><label for="editBedNo">Bed Number *</label><input id="editBedNo" type="number" min="1" step="1" value="${wardText(bed.bedNo)}"/></div>
    <div class="form-group"><label for="editBedPrice">Price per Day (₹) *</label><input id="editBedPrice" type="number" min="0" step="0.01" value="${bed.ratePending ? '' : wardText(bed.pricePerDay)}" placeholder="Enter daily price"/></div>
  </div><p class="text-muted text-sm mt-3">Ward type and any current admission stay the same.</p>`;
  openModal('Edit Bed Details', body, `<button class="btn btn-ghost" onclick="closeModal()">Cancel</button><button class="btn btn-primary" data-bed-id="${wardText(id)}" onclick="saveBedDetails(this.dataset.bedId, this)">Save Details</button>`);
}

function saveBedDetails(id, button) {
  const ward = document.getElementById('editWard').value.trim();
  const roomNo = document.getElementById('editRoom').value.trim();
  const bedNo = document.getElementById('editBedNo').value;
  const price = document.getElementById('editBedPrice').value;
  if (!ward || !roomNo || !bedNo || !Number.isInteger(Number(bedNo)) || Number(bedNo) < 1 || price === '' || !Number.isFinite(Number(price)) || Number(price) < 0) {
    showToast('Enter a ward, room, valid bed number and daily price.', 'warning'); return;
  }
  submitWardAction(button, async () => {
    const updated = await wardRequest('PUT', `/${encodeURIComponent(id)}/details`, { ward, roomNo, bedNo: Number(bedNo), pricePerDay: Number(price) });
    storeWard(updated); closeModal(); renderWards(); showToast('Bed details updated.', 'success');
  });
}

function openAdmitModal() {
  const patients  = DB.getAll('patients').filter(p=>p.status==='active');
  const availBeds = DB.getAll('wards').filter(b=>b.status==='available');
  const availableTypes = [...new Set(availBeds.map(b => b.type))];
  const body = `
    <div class="form-grid">
      <div class="form-group">
        <label>Patient *</label>
        <select id="admPat">
          <option value="" disabled selected>Select patient</option>
          ${patients.map(p=>`<option value="${wardText(p.id)}">${wardText(p.name)}</option>`).join('')}
        </select>
        ${patients.length ? '' : '<div class="text-muted text-sm mt-2">Add an active patient first.</div>'}
      </div>
      <div class="form-group">
        <label>Ward Type</label>
        <select id="admWardType" onchange="filterAdmissionBeds()">
          <option value="">All ward types</option>
          ${availableTypes.map(type=>`<option value="${wardText(type)}">${wardText(type)}</option>`).join('')}
        </select>
      </div>
      <div class="form-group">
        <label>Available Bed *</label>
        <select id="admBed">
          <option value="" disabled selected>Select bed</option>
          ${availBeds.map(b=>`<option value="${wardText(b.id)}">${wardText(b.roomNo)} — ${wardText(b.ward)}, Bed ${wardText(b.bedNo)} (${wardText(wardRate(b))})</option>`).join('')}
        </select>
        ${availBeds.length ? '' : '<div class="text-muted text-sm mt-2">No beds are currently available.</div>'}
      </div>
      <div class="form-group">
        <label>Admission Date</label>
        <input id="admDate" type="date" value="${todayLocal()}"/>
      </div>
    </div>`;
  openModal('Admit Patient', body,
    `<button class="btn btn-ghost" onclick="closeModal()">Cancel</button>
     <button class="btn btn-success" onclick="admitFromModal(this)" ${!availBeds.length || !patients.length ? 'disabled' : ''}><i class="fa-solid fa-bed-pulse"></i> Admit</button>`);
}

function filterAdmissionBeds() {
  const type = document.getElementById('admWardType').value;
  const select = document.getElementById('admBed');
  const beds = DB.getAll('wards').filter(bed => bed.status === 'available' && (!type || bed.type === type));
  select.replaceChildren();
  const placeholder = document.createElement('option');
  placeholder.value = ''; placeholder.disabled = true; placeholder.selected = true; placeholder.textContent = 'Select bed';
  select.appendChild(placeholder);
  beds.forEach(bed => {
    const option = document.createElement('option');
    option.value = bed.id;
    option.textContent = `${bed.roomNo} — ${bed.ward}, Bed ${bed.bedNo} (${wardRate(bed)})`;
    select.appendChild(option);
  });
}

function admitFromModal(button) {
  const patientId = document.getElementById('admPat').value;
  const bedId    = document.getElementById('admBed').value;
  const date     = document.getElementById('admDate').value;
  if (!patientId || !bedId || !date) { showToast('Select a patient, bed and admission date.', 'warning'); return; }
  admitBed(bedId, patientId, date, button);
}

function admitPatientToBed(bedId, button) {
  const sel = document.getElementById('admitPatSel');
  if (!sel?.value) { showToast('Select a patient', 'warning'); return; }
  admitBed(bedId, sel.value, todayLocal(), button);
}

function admitBed(bedId, patientId, date, button) {
  submitWardAction(button, async () => {
    const bed = await wardRequest('POST', `/${encodeURIComponent(bedId)}/admit`, { patientId, admittedDate: date });
    storeWard(bed); closeModal(); renderWards(); showToast('Patient admitted successfully.', 'success');
  });
}

function dischargeBed(bedId, button) {
  const bed = DB.getById('wards', bedId);
  if (!bed) { showToast('Bed not found. Please refresh.', 'warning'); return; }
  if (!confirm(`Discharge ${bed.patientName} from ${bed.roomNo}?`)) return;
  submitWardAction(button, async () => {
    const updated = await wardRequest('POST', `/${encodeURIComponent(bedId)}/discharge`);
    storeWard(updated); closeModal(); renderWards(); showToast('Patient discharged successfully.', 'success');
  });
}

function setBedMaintenance(bedId, button) {
  changeBedStatus(bedId, 'maintenance', button);
}

function setBedAvailable(bedId, button) {
  changeBedStatus(bedId, 'available', button);
}

function changeBedStatus(bedId, status, button) {
  submitWardAction(button, async () => {
    const updated = await wardRequest('PUT', `/${encodeURIComponent(bedId)}`, { status });
    storeWard(updated); closeModal(); renderWards(); showToast(status === 'available' ? 'Bed marked available.' : 'Bed set to maintenance.', 'success');
  });
}
