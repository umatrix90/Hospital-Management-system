/** labs.js — Lab Test Management */

let labPage = 1, labSearch = '', labFilter = 'all';
const LABS_PER_PAGE = 10;

function renderLabs() {
  const all = DB.getAll('labs');
  const el  = document.getElementById('page-labs');
  el.innerHTML = `
    <div class="page-header">
      <div class="page-header-left"><h2>Lab Tests</h2><p>Order tests and record results</p></div>
      <button class="btn btn-primary" onclick="openLabModal()"><i class="fa-solid fa-plus"></i> Order Test</button>
    </div>
    <div class="stats-grid" style="grid-template-columns:repeat(4,1fr);margin-bottom:20px">
      <div class="stat-card">
        <div class="stat-icon" style="background:rgba(79,142,247,0.15)"><i class="fa-solid fa-flask" style="color:#4f8ef7"></i></div>
        <div class="stat-info"><div class="value">${all.length}</div><div class="label">Total Tests</div></div>
      </div>
      <div class="stat-card">
        <div class="stat-icon" style="background:rgba(245,158,11,0.15)"><i class="fa-solid fa-hourglass-half" style="color:#f59e0b"></i></div>
        <div class="stat-info"><div class="value">${all.filter(l=>l.status==='pending').length}</div><div class="label">Pending</div></div>
      </div>
      <div class="stat-card">
        <div class="stat-icon" style="background:rgba(79,142,247,0.15)"><i class="fa-solid fa-spinner" style="color:#4f8ef7"></i></div>
        <div class="stat-info"><div class="value">${all.filter(l=>l.status==='in-progress').length}</div><div class="label">In Progress</div></div>
      </div>
      <div class="stat-card">
        <div class="stat-icon" style="background:rgba(16,185,129,0.15)"><i class="fa-solid fa-check" style="color:#10b981"></i></div>
        <div class="stat-info"><div class="value">${all.filter(l=>l.status==='completed').length}</div><div class="label">Completed</div></div>
      </div>
    </div>
    <div class="card">
      <div class="card-header">
        <div class="card-title"><i class="fa-solid fa-vials"></i> Lab Orders</div>
      </div>
      <div class="card-body" style="padding-bottom:0">
        <div class="list-controls">
          <div class="search-box">
            <i class="fa-solid fa-search"></i>
            <input type="text" placeholder="Search patient, test name..." oninput="labSearch=this.value;labPage=1;loadLabTable()"/>
          </div>
          <select onchange="labFilter=this.value;labPage=1;loadLabTable()" style="background:var(--glass);border:1px solid var(--glass-border);border-radius:7px;padding:6px 10px;color:var(--text-primary);font-size:0.8rem;outline:none">
            <option value="all">All Status</option>
            <option value="pending">Pending</option>
            <option value="in-progress">In Progress</option>
            <option value="completed">Completed</option>
          </select>
          <select onchange="labPage=1;loadLabTable()" id="labPriFilter" style="background:var(--glass);border:1px solid var(--glass-border);border-radius:7px;padding:6px 10px;color:var(--text-primary);font-size:0.8rem;outline:none">
            <option value="">All Priority</option>
            <option value="urgent">Urgent</option>
            <option value="routine">Routine</option>
          </select>
        </div>
        <div class="table-wrapper">
          <table>
            <thead><tr><th>Patient</th><th>Test</th><th>Doctor</th><th>Date</th><th>Priority</th><th>Fee</th><th>Status</th><th>Actions</th></tr></thead>
            <tbody id="labTableBody"></tbody>
          </table>
        </div>
        <div class="pagination" id="labPagination"></div>
      </div>
    </div>`;
  loadLabTable();
}

function loadLabTable() {
  const priF = document.getElementById('labPriFilter')?.value || '';
  const q    = labSearch.toLowerCase();
  let all    = DB.getAll('labs').filter(l => {
    const mQ = !q || l.patientName.toLowerCase().includes(q) || l.testName.toLowerCase().includes(q);
    const mS = labFilter === 'all' || l.status === labFilter;
    const mP = !priF || l.priority === priF;
    return mQ && mS && mP;
  }).sort((a,b) => b.date.localeCompare(a.date));
  const { items, total, pages } = paginateArray(all, labPage, LABS_PER_PAGE);
  const tbody = document.getElementById('labTableBody');
  if (!tbody) return;
  tbody.innerHTML = items.length === 0
    ? `<tr><td colspan="8"><div class="empty-state"><i class="fa-solid fa-flask"></i><p>No tests found</p></div></td></tr>`
    : items.map(l => `
      <tr>
        <td>
          <div class="flex items-center gap-2">
            <div class="avatar" style="background:${avatarColor(l.patientName)}">${getInitials(l.patientName)}</div>
            <span style="font-weight:600;font-size:0.85rem">${l.patientName}</span>
          </div>
        </td>
        <td style="font-weight:600;font-size:0.85rem">${l.testName}</td>
        <td style="font-size:0.82rem">${l.doctorName}</td>
        <td style="font-size:0.82rem;color:var(--text-secondary)">${formatDate(l.date)}</td>
        <td>${statusBadge(l.priority)}</td>
        <td style="color:var(--success);font-weight:600">${formatCurrency(l.fee)}</td>
        <td>${statusBadge(l.status)}</td>
        <td>
          <div class="flex gap-2">
            <button class="btn btn-ghost btn-sm btn-icon" onclick="analyzeLabWithAI('${l.id}')" title="Analyze with AI" style="color:#a78bfa"><i class="fa-solid fa-wand-magic-sparkles"></i></button>
            ${l.status!=='completed'?`<button class="btn btn-ghost btn-sm" onclick="openLabResult('${l.id}')" title="Add Result" style="color:var(--accent)"><i class="fa-solid fa-flask-vial"></i></button>`:''}
            <button class="btn btn-ghost btn-sm btn-icon" onclick="viewLabResult('${l.id}')" title="View"><i class="fa-solid fa-eye"></i></button>
            <button class="btn btn-ghost btn-sm btn-icon" style="color:var(--danger)" onclick="deleteLab('${l.id}')" title="Delete"><i class="fa-solid fa-trash"></i></button>
          </div>
        </td>
      </tr>`).join('');
  renderPagination('labPagination', labPage, pages, total, LABS_PER_PAGE, 'setLabPage');
}

function setLabPage(p) { labPage = p; loadLabTable(); }

function openLabModal() {
  const patients = DB.getAll('patients').filter(p=>p.status==='active');
  const doctors  = DB.getAll('doctors').filter(d=>d.status==='active');
  const tests    = ['Complete Blood Count','Lipid Panel','Blood Glucose','HbA1c','Thyroid Function','Liver Function','Kidney Function','Urinalysis','Chest X-Ray','ECG','MRI Brain','CT Scan Abdomen','Blood Culture','Urine Culture','Coagulation Panel'];
  const body = `
    <div class="form-grid">
      <div class="form-group">
        <label>Patient *</label>
        <select id="lPatient">
          <option value="" disabled selected>Select patient</option>
          ${patients.map(p=>`<option value="${p.id}|${p.name}">${p.name}</option>`).join('')}
        </select>
      </div>
      <div class="form-group">
        <label>Ordering Doctor *</label>
        <select id="lDoctor">
          <option value="" disabled selected>Select doctor</option>
          ${doctors.map(d=>`<option value="${d.id}|${d.name}">${d.name}</option>`).join('')}
        </select>
      </div>
      <div class="form-group">
        <label>Test Name *</label>
        <select id="lTest">
          ${tests.map(t=>`<option value="${t}">${t}</option>`).join('')}
        </select>
      </div>
      <div class="form-group">
        <label>Date *</label>
        <input id="lDate" type="date" value="${new Date().toISOString().split('T')[0]}"/>
      </div>
      <div class="form-group">
        <label>Priority</label>
        <select id="lPriority">
          <option value="routine">Routine</option>
          <option value="urgent">Urgent</option>
        </select>
      </div>
      <div class="form-group">
        <label>Fee ($)</label>
        <input id="lFee" type="number" value="75" min="0"/>
      </div>
    </div>`;
  openModal('Order Lab Test', body,
    `<button class="btn btn-ghost" onclick="closeModal()">Cancel</button>
     <button class="btn btn-primary" onclick="saveLab()"><i class="fa-solid fa-flask"></i> Order Test</button>`);
}

function saveLab() {
  const patParts = document.getElementById('lPatient').value.split('|');
  const docParts = document.getElementById('lDoctor').value.split('|');
  if (!patParts[0] || !docParts[0]) { showToast('Select patient and doctor', 'warning'); return; }
  DB.insert('labs', {
    patientId: patParts[0], patientName: patParts[1],
    doctorId:  docParts[0], doctorName:  docParts[1],
    testName:  document.getElementById('lTest').value,
    date:      document.getElementById('lDate').value,
    priority:  document.getElementById('lPriority').value,
    fee:       parseFloat(document.getElementById('lFee').value)||0,
    status:    'pending', result: ''
  });
  showToast('Test ordered', 'success');
  DB.insert('activity', { type:'lab', msg:`Lab test ordered for ${patParts[1]}`, time:new Date().toISOString() });
  closeModal(); renderLabs();
}

function openLabResult(id) {
  const l = DB.getById('labs', id);
  const body = `
    <p style="margin-bottom:14px;color:var(--text-secondary);font-size:0.85rem"><b>${l.patientName}</b> — ${l.testName}</p>
    <div class="form-group">
      <label>Status</label>
      <select id="lrStatus">
        <option value="in-progress" ${l.status==='in-progress'?'selected':''}>In Progress</option>
        <option value="completed"   ${l.status==='completed'?'selected':''}>Completed</option>
      </select>
    </div>
    <div class="form-group" style="margin-top:12px">
      <label>Result / Findings *</label>
      <textarea id="lrResult" style="min-height:120px" placeholder="Enter test results and observations...">${l.result||''}</textarea>
    </div>`;
  openModal('Record Lab Result', body,
    `<button class="btn btn-ghost" onclick="closeModal()">Cancel</button>
     <button class="btn btn-success" onclick="saveLabResult('${id}')"><i class="fa-solid fa-save"></i> Save Result</button>`);
}

function saveLabResult(id) {
  const result = document.getElementById('lrResult').value.trim();
  const status = document.getElementById('lrStatus').value;
  if (!result) { showToast('Please enter result', 'warning'); return; }
  DB.update('labs', id, { result, status });
  showToast('Result recorded', 'success');
  DB.insert('activity', { type:'lab', msg:'Lab results updated', time:new Date().toISOString() });
  closeModal(); loadLabTable();
}

function viewLabResult(id) {
  const l = DB.getById('labs', id);
  const body = `
    <div class="grid-2" style="gap:12px;margin-bottom:16px">
      <div><div class="text-xs text-muted">Patient</div><div style="font-weight:600">${l.patientName}</div></div>
      <div><div class="text-xs text-muted">Test</div><div style="font-weight:600">${l.testName}</div></div>
      <div><div class="text-xs text-muted">Doctor</div><div style="font-weight:600">${l.doctorName}</div></div>
      <div><div class="text-xs text-muted">Date</div><div style="font-weight:600">${formatDate(l.date)}</div></div>
      <div><div class="text-xs text-muted">Priority</div>${statusBadge(l.priority)}</div>
      <div><div class="text-xs text-muted">Status</div>${statusBadge(l.status)}</div>
    </div>
    <div style="background:var(--glass);border-radius:10px;padding:14px">
      <div class="text-xs text-muted mb-2" style="text-transform:uppercase;letter-spacing:.5px">Result / Findings</div>
    </div>`;
  openModal('Lab Test Details', body, `
    <button class="btn btn-ghost" onclick="closeModal()">Close</button>
    <button class="btn btn-primary" onclick="closeModal();analyzeLabWithAI('${id}')"><i class="fa-solid fa-wand-magic-sparkles"></i> AI Diagnosis & Medicines</button>
    ${l.status!=='completed'?`<button class="btn btn-primary" onclick="closeModal();openLabResult('${id}')"><i class="fa-solid fa-pen"></i> Add Result</button>`:''}`);
}

function analyzeLabWithAI(id) {
  const l = DB.getById('labs', id);
  if (!l) return;
  navigate('ai-analyzer');
  setTimeout(() => {
    const text = `PATIENT: ${l.patientName}\nTEST: ${l.testName}\nDOCTOR: ${l.doctorName}\nDATE: ${l.date}\nFINDINGS & RESULTS:\n${l.result || 'Test ordered for ' + l.testName + '. Evaluating clinical biomarkers and indications.'}`;
    const txtArea = document.getElementById('aiReportText');
    if (txtArea) txtArea.value = text;
    AIAnalyzer.startAnalysis();
    showToast(`Analyzing ${l.testName} report for ${l.patientName} with AI...`, 'info');
  }, 300);
}

function deleteLab(id) {
  if (!confirm('Delete this lab test?')) return;
  DB.remove('labs', id);
  showToast('Test deleted', 'success');
  renderLabs();
}
