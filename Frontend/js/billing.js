/** billing.js — Billing & Invoicing Module */

let billPage = 1, billSearch = '', billFilter = 'all';
const BILLS_PER_PAGE = 10;

function renderBilling() {
  const all = DB.getAll('billing');
  const totalRev  = all.filter(b=>b.status==='paid').reduce((s,b)=>s+b.total,0);
  const pendingAmt = all.filter(b=>b.status==='pending').reduce((s,b)=>s+b.total,0);
  const el = document.getElementById('page-billing');

  el.innerHTML = `
    <div class="page-header">
      <div class="page-header-left"><h2>Billing & Invoicing</h2><p>Manage patient bills and payments</p></div>
      <button class="btn btn-primary" onclick="openBillModal()"><i class="fa-solid fa-plus"></i> Create Invoice</button>
    </div>

    <div class="stats-grid" style="grid-template-columns:repeat(4,1fr);margin-bottom:20px">
      <div class="stat-card">
        <div class="stat-icon" style="background:rgba(16,185,129,0.15)"><i class="fa-solid fa-indian-rupee-sign" style="color:#10b981"></i></div>
        <div class="stat-info"><div class="value" style="font-size:1.3rem">${formatCurrency(totalRev)}</div><div class="label">Total Revenue</div></div>
      </div>
      <div class="stat-card">
        <div class="stat-icon" style="background:rgba(245,158,11,0.15)"><i class="fa-solid fa-clock" style="color:#f59e0b"></i></div>
        <div class="stat-info"><div class="value" style="font-size:1.3rem">${formatCurrency(pendingAmt)}</div><div class="label">Pending Amount</div></div>
      </div>
      <div class="stat-card">
        <div class="stat-icon" style="background:rgba(79,142,247,0.15)"><i class="fa-solid fa-file-invoice" style="color:#4f8ef7"></i></div>
        <div class="stat-info"><div class="value">${all.length}</div><div class="label">Total Invoices</div></div>
      </div>
      <div class="stat-card">
        <div class="stat-icon" style="background:rgba(239,68,68,0.15)"><i class="fa-solid fa-triangle-exclamation" style="color:#ef4444"></i></div>
        <div class="stat-info"><div class="value">${all.filter(b=>b.status==='pending').length}</div><div class="label">Unpaid Bills</div></div>
      </div>
    </div>

    <div class="card">
      <div class="card-header">
        <div class="card-title"><i class="fa-solid fa-file-invoice"></i> Invoices</div>
        <button class="btn btn-ghost btn-sm" onclick="exportBills()"><i class="fa-solid fa-download"></i> Export</button>
      </div>
      <div class="card-body" style="padding-bottom:0">
        <div class="list-controls">
          <div class="search-box">
            <i class="fa-solid fa-search"></i>
            <input type="text" placeholder="Search patient or doctor..." oninput="billSearch=this.value;billPage=1;loadBillTable()"/>
          </div>
          <select onchange="billFilter=this.value;billPage=1;loadBillTable()" style="background:var(--glass);border:1px solid var(--glass-border);border-radius:7px;padding:6px 10px;color:var(--text-primary);font-size:0.8rem;outline:none">
            <option value="all">All Status</option>
            <option value="paid">Paid</option>
            <option value="pending">Pending</option>
            <option value="partial">Partial</option>
          </select>
        </div>
        <div class="table-wrapper">
          <table>
            <thead><tr><th>Invoice #</th><th>Patient</th><th>Doctor</th><th>Date</th><th>Items</th><th>Subtotal</th><th>Tax</th><th>Total</th><th>Status</th><th>Actions</th></tr></thead>
            <tbody id="billTableBody"></tbody>
          </table>
        </div>
        <div class="pagination" id="billPagination"></div>
      </div>
    </div>`;
  loadBillTable();
}

function getInvoiceNum(id) {
  const all = DB.getAll('billing').sort((a,b) => new Date(a.createdAt) - new Date(b.createdAt));
  const idx = all.findIndex(b => b.id === id);
  return 'INV-' + String(idx + 1).padStart(4, '0');
}

function loadBillTable() {
  const q   = billSearch.toLowerCase();
  const all = DB.getAll('billing').filter(b => {
    const mQ = !q || b.patientName.toLowerCase().includes(q) || (b.doctorName||'').toLowerCase().includes(q);
    const mF = billFilter === 'all' || b.status === billFilter;
    return mQ && mF;
  }).sort((a,b) => new Date(b.createdAt) - new Date(a.createdAt));

  const { items, total, pages } = paginateArray(all, billPage, BILLS_PER_PAGE);
  const tbody = document.getElementById('billTableBody');
  if (!tbody) return;

  tbody.innerHTML = items.length === 0
    ? `<tr><td colspan="10"><div class="empty-state"><i class="fa-solid fa-file-invoice"></i><p>No invoices found</p></div></td></tr>`
    : items.map((b, idx) => `
      <tr>
        <td style="font-weight:700;color:var(--accent);font-size:0.82rem">${getInvoiceNum(b.id)}</td>
        <td>
          <div class="flex items-center gap-2">
            <div class="avatar" style="background:${avatarColor(b.patientName)}">${getInitials(b.patientName)}</div>
            <span style="font-weight:600;font-size:0.85rem">${b.patientName}</span>
          </div>
        </td>
        <td style="font-size:0.82rem">${b.doctorName||'—'}</td>
        <td style="font-size:0.82rem;color:var(--text-secondary)">${formatDate(b.date)}</td>
        <td style="font-size:0.78rem;color:var(--text-secondary)">${b.items?.length||0} item(s)</td>
        <td>${formatCurrency(b.subtotal)}</td>
        <td style="color:var(--text-secondary)">${formatCurrency(b.tax)}</td>
        <td style="font-weight:700;color:var(--text-primary)">${formatCurrency(b.total)}</td>
        <td>${statusBadge(b.status)}</td>
        <td>
          <div class="flex gap-2">
            <button class="btn btn-ghost btn-sm btn-icon" onclick="viewBill('${b.id}')" title="View"><i class="fa-solid fa-eye"></i></button>
            ${b.status!=='paid'?`<button class="btn btn-ghost btn-sm btn-icon" onclick="markPaid('${b.id}')" title="Mark Paid" style="color:var(--success)"><i class="fa-solid fa-circle-check"></i></button>`:''}
            <button class="btn btn-ghost btn-sm btn-icon" onclick="printBill('${b.id}')" title="Print"><i class="fa-solid fa-print"></i></button>
            <button class="btn btn-ghost btn-sm btn-icon" style="color:var(--danger)" onclick="deleteBill('${b.id}')" title="Delete"><i class="fa-solid fa-trash"></i></button>
          </div>
        </td>
      </tr>`).join('');
  renderPagination('billPagination', billPage, pages, total, BILLS_PER_PAGE, 'setBillPage');
}

function setBillPage(p) { billPage = p; loadBillTable(); }

function openBillModal() {
  const patients = DB.getAll('patients').filter(p=>p.status==='active');
  const doctors  = DB.getAll('doctors').filter(d=>d.status==='active');
  const body = `
    <div class="form-grid">
      <div class="form-group">
        <label>Patient *</label>
        <select id="bPatient">
          <option value="" disabled selected>Select patient</option>
          ${patients.map(p=>`<option value="${p.id}|${p.name}">${p.name}</option>`).join('')}
        </select>
      </div>
      <div class="form-group">
        <label>Doctor</label>
        <select id="bDoctor">
          <option value="|">-- None --</option>
          ${doctors.map(d=>`<option value="${d.id}|${d.name}">${d.name}</option>`).join('')}
        </select>
      </div>
      <div class="form-group">
        <label>Date *</label>
        <input id="bDate" type="date" value="${new Date().toISOString().split('T')[0]}"/>
      </div>
      <div class="form-group">
        <label>Tax Rate (%)</label>
        <input id="bTaxRate" type="number" value="8" min="0" max="50" onchange="recalcBill()"/>
      </div>
    </div>
    <div style="margin-top:12px">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px">
        <label style="font-size:0.78rem;font-weight:600;color:var(--text-secondary);text-transform:uppercase;letter-spacing:.4px">Line Items</label>
        <button type="button" class="btn btn-ghost btn-sm" onclick="addBillRow()"><i class="fa-solid fa-plus"></i> Add Item</button>
      </div>
      <div id="billRows">
        <div id="billRow0" style="display:grid;grid-template-columns:3fr 1fr auto;gap:8px;margin-bottom:8px;align-items:end">
          <input placeholder="Description" id="bDesc0" onchange="recalcBill()" style="background:rgba(255,255,255,0.05);border:1px solid var(--glass-border);border-radius:8px;padding:8px 12px;color:var(--text-primary);font-size:0.83rem;outline:none;width:100%"/>
          <input placeholder="Amount" type="number" id="bAmt0" value="0" onchange="recalcBill()" style="background:rgba(255,255,255,0.05);border:1px solid var(--glass-border);border-radius:8px;padding:8px 12px;color:var(--text-primary);font-size:0.83rem;outline:none;width:100%"/>
          <button type="button" onclick="document.getElementById('billRow0').remove();recalcBill()" style="background:rgba(239,68,68,0.1);border:none;border-radius:8px;padding:8px 10px;color:var(--danger);cursor:pointer"><i class="fa-solid fa-xmark"></i></button>
        </div>
      </div>
      <div style="margin-top:14px;border-top:1px solid var(--glass-border);padding-top:14px">
        <div style="display:flex;justify-content:space-between;font-size:0.85rem;margin-bottom:6px"><span style="color:var(--text-secondary)">Subtotal</span><span id="bSubtotal">₹0.00</span></div>
        <div style="display:flex;justify-content:space-between;font-size:0.85rem;margin-bottom:6px"><span style="color:var(--text-secondary)">Tax</span><span id="bTaxAmt">₹0.00</span></div>
        <div style="display:flex;justify-content:space-between;font-size:1rem;font-weight:700"><span>Total</span><span id="bTotal" style="color:var(--accent)">₹0.00</span></div>
      </div>
    </div>`;
  openModal('Create Invoice', body,
    `<button class="btn btn-ghost" onclick="closeModal()">Cancel</button>
     <button class="btn btn-primary" onclick="saveBill()"><i class="fa-solid fa-save"></i> Save Invoice</button>`, 'lg');
}

let billRowIdx = 1;
function addBillRow() {
  const id = billRowIdx++;
  document.getElementById('billRows').insertAdjacentHTML('beforeend', `
    <div id="billRow${id}" style="display:grid;grid-template-columns:3fr 1fr auto;gap:8px;margin-bottom:8px;align-items:end">
      <input placeholder="Description" id="bDesc${id}" onchange="recalcBill()" style="background:rgba(255,255,255,0.05);border:1px solid var(--glass-border);border-radius:8px;padding:8px 12px;color:var(--text-primary);font-size:0.83rem;outline:none;width:100%"/>
      <input placeholder="Amount" type="number" id="bAmt${id}" value="0" onchange="recalcBill()" style="background:rgba(255,255,255,0.05);border:1px solid var(--glass-border);border-radius:8px;padding:8px 12px;color:var(--text-primary);font-size:0.83rem;outline:none;width:100%"/>
      <button type="button" onclick="document.getElementById('billRow${id}').remove();recalcBill()" style="background:rgba(239,68,68,0.1);border:none;border-radius:8px;padding:8px 10px;color:var(--danger);cursor:pointer"><i class="fa-solid fa-xmark"></i></button>
    </div>`);
}

function recalcBill() {
  let subtotal = 0;
  document.querySelectorAll('#billRows [id^="bAmt"]').forEach(el => { subtotal += parseFloat(el.value)||0; });
  const taxRate = parseFloat(document.getElementById('bTaxRate')?.value)||0;
  const tax   = Math.round(subtotal * taxRate / 100 * 100) / 100;
  const total = subtotal + tax;
  if (document.getElementById('bSubtotal')) document.getElementById('bSubtotal').textContent = formatCurrency(subtotal);
  if (document.getElementById('bTaxAmt'))  document.getElementById('bTaxAmt').textContent  = formatCurrency(tax);
  if (document.getElementById('bTotal'))   document.getElementById('bTotal').textContent   = formatCurrency(total);
}

function saveBill() {
  const patParts = document.getElementById('bPatient').value.split('|');
  const docParts = document.getElementById('bDoctor').value.split('|');
  if (!patParts[0]) { showToast('Select a patient', 'warning'); return; }

  const descEls = document.querySelectorAll('#billRows [id^="bDesc"]');
  const amtEls  = document.querySelectorAll('#billRows [id^="bAmt"]');
  const items   = [];
  descEls.forEach((el, i) => {
    const desc = el.value.trim();
    const amt  = parseFloat(amtEls[i]?.value)||0;
    if (desc) items.push({ desc, amount: amt });
  });
  if (!items.length) { showToast('Add at least one line item', 'warning'); return; }

  const taxRate  = parseFloat(document.getElementById('bTaxRate').value)||0;
  const subtotal = items.reduce((s,i)=>s+i.amount,0);
  const tax      = Math.round(subtotal * taxRate / 100 * 100) / 100;
  const total    = subtotal + tax;

  DB.insert('billing', {
    patientId: patParts[0], patientName: patParts[1],
    doctorId:  docParts[0], doctorName:  docParts[1],
    date:      document.getElementById('bDate').value,
    items, subtotal, tax, total,
    status:        'pending',
    paymentMethod: null,
    paidAt:        null,
  });
  showToast('Invoice created', 'success');
  DB.insert('activity', { type:'billing', msg:`Invoice created for ${patParts[1]}`, time:new Date().toISOString() });
  closeModal(); renderBilling();
}

function markPaid(id) {
  const methods = ['Cash','Card','Insurance','Online Transfer','Cheque'];
  const body = `
    <p style="margin-bottom:12px;color:var(--text-secondary)">Select payment method to mark invoice as paid.</p>
    <div class="form-group">
      <label>Payment Method</label>
      <select id="payMethod" style="width:100%;background:rgba(255,255,255,0.05);border:1px solid var(--glass-border);border-radius:8px;padding:10px;color:var(--text-primary);font-size:0.87rem;outline:none">
        ${methods.map(m=>`<option value="${m}">${m}</option>`).join('')}
      </select>
    </div>`;
  openModal('Mark as Paid', body,
    `<button class="btn btn-ghost" onclick="closeModal()">Cancel</button>
     <button class="btn btn-success" onclick="confirmPaid('${id}')"><i class="fa-solid fa-circle-check"></i> Confirm Payment</button>`);
}

function confirmPaid(id) {
  const method = document.getElementById('payMethod').value;
  DB.update('billing', id, { status:'paid', paymentMethod:method, paidAt:new Date().toISOString() });
  showToast('Payment recorded', 'success');
  DB.insert('activity', { type:'billing', msg:'Invoice marked as paid', time:new Date().toISOString() });
  closeModal(); renderBilling();
}

function viewBill(id) {
  const b = DB.getById('billing', id);
  const settings = DB.getAll('settings')[0] || {};
  const invNum   = getInvoiceNum(id);
  const body = `
    <div style="text-align:center;margin-bottom:16px;padding-bottom:14px;border-bottom:1px solid var(--glass-border)">
      <div style="font-size:1.1rem;font-weight:800;color:var(--accent)">${settings.hospitalName||'MediCare Hospital'}</div>
      <div style="font-size:0.78rem;color:var(--text-secondary)">${settings.address||''}</div>
    </div>
    <div style="display:flex;justify-content:space-between;margin-bottom:16px">
      <div>
        <div class="text-xs text-muted">Bill To</div>
        <div style="font-weight:700">${b.patientName}</div>
        <div style="font-size:0.8rem;color:var(--text-secondary)">Doctor: ${b.doctorName||'—'}</div>
      </div>
      <div style="text-align:right">
        <div style="font-weight:700;color:var(--accent)">${invNum}</div>
        <div style="font-size:0.8rem;color:var(--text-secondary)">${formatDate(b.date)}</div>
        <div style="margin-top:4px">${statusBadge(b.status)}</div>
      </div>
    </div>
    <table style="width:100%;border-collapse:collapse;font-size:0.85rem;margin-bottom:14px">
      <thead><tr style="background:rgba(255,255,255,0.04)">
        <th style="padding:10px;text-align:left;color:var(--text-secondary);font-size:0.72rem">Description</th>
        <th style="padding:10px;text-align:right;color:var(--text-secondary);font-size:0.72rem">Amount</th>
      </tr></thead>
      <tbody>${(b.items||[]).map(i=>`<tr><td style="padding:10px;border-bottom:1px solid rgba(255,255,255,0.04)">${i.desc}</td><td style="padding:10px;text-align:right;border-bottom:1px solid rgba(255,255,255,0.04)">${formatCurrency(i.amount)}</td></tr>`).join('')}</tbody>
    </table>
    <div style="margin-left:auto;max-width:220px">
      <div style="display:flex;justify-content:space-between;font-size:0.85rem;padding:4px 0"><span style="color:var(--text-secondary)">Subtotal</span><span>${formatCurrency(b.subtotal)}</span></div>
      <div style="display:flex;justify-content:space-between;font-size:0.85rem;padding:4px 0"><span style="color:var(--text-secondary)">Tax</span><span>${formatCurrency(b.tax)}</span></div>
      <div style="display:flex;justify-content:space-between;font-size:1rem;font-weight:800;padding:8px 0;border-top:1px solid var(--glass-border);margin-top:4px"><span>Total</span><span style="color:var(--accent)">${formatCurrency(b.total)}</span></div>
    </div>
    ${b.status==='paid'?`<div style="text-align:center;margin-top:12px;padding:8px;background:rgba(16,185,129,0.1);border-radius:8px;color:var(--success);font-weight:600;font-size:0.85rem"><i class="fa-solid fa-circle-check"></i> Paid via ${b.paymentMethod} on ${formatDateTime(b.paidAt)}</div>`:''}`;
  openModal('Invoice Details', body,
    `<button class="btn btn-ghost" onclick="closeModal()">Close</button>
     ${b.status!=='paid'?`<button class="btn btn-success" onclick="closeModal();markPaid('${id}')"><i class="fa-solid fa-circle-check"></i> Mark Paid</button>`:''}
     <button class="btn btn-primary" onclick="printBill('${id}')"><i class="fa-solid fa-print"></i> Print</button>`, 'lg');
}

function printBill(id) {
  const b = DB.getById('billing', id);
  const settings = DB.getAll('settings')[0] || {};
  const invNum   = getInvoiceNum(id);
  printContent(`
    <h1>${settings.hospitalName||'MediCare Hospital'}</h1>
    <p>${settings.address||''} | ${settings.phone||''}</p>
    <hr/>
    <div style="display:flex;justify-content:space-between">
      <div><p><b>Patient:</b> ${b.patientName}</p><p><b>Doctor:</b> ${b.doctorName||'—'}</p></div>
      <div style="text-align:right"><p><b>${invNum}</b></p><p>Date: ${formatDate(b.date)}</p></div>
    </div>
    <table><thead><tr><th>Description</th><th style="text-align:right">Amount</th></tr></thead>
    <tbody>${(b.items||[]).map(i=>`<tr><td>${i.desc}</td><td style="text-align:right">${formatCurrency(i.amount)}</td></tr>`).join('')}
    <tr><td><b>Subtotal</b></td><td style="text-align:right">${formatCurrency(b.subtotal)}</td></tr>
    <tr><td><b>Tax</b></td><td style="text-align:right">${formatCurrency(b.tax)}</td></tr>
    <tr style="font-size:1.1em"><td><b>Total</b></td><td style="text-align:right"><b>${formatCurrency(b.total)}</b></td></tr>
    </tbody></table>
    <p style="margin-top:20px"><b>Status:</b> ${b.status.toUpperCase()}${b.paymentMethod?` via ${b.paymentMethod}`:''}</p>`, 'Invoice ' + invNum);
}

function deleteBill(id) {
  if (!confirm('Delete this invoice?')) return;
  DB.remove('billing', id);
  showToast('Invoice deleted', 'success');
  renderBilling();
}

function exportBills() {
  const all = DB.getAll('billing');
  const rows = [['Patient','Doctor','Date','Subtotal','Tax','Total','Status','Payment Method'],
    ...all.map(b=>[b.patientName,b.doctorName,b.date,b.subtotal,b.tax,b.total,b.status,b.paymentMethod||''])];
  const csv = rows.map(r=>r.map(c=>`"${c||''}"`).join(',')).join('\n');
  const link = document.createElement('a');
  link.href = 'data:text/csv;charset=utf-8,' + encodeURIComponent(csv);
  link.download = 'billing_export.csv';
  link.click();
  showToast('Exported as CSV', 'success');
}
