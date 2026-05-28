/** reports.js — Analytics & Reports Module */

let reportCharts = [];

function renderReports() {
  // Destroy old charts
  reportCharts.forEach(c => { try { c.destroy(); } catch(e){} });
  reportCharts = [];

  const patients     = DB.getAll('patients');
  const appointments = DB.getAll('appointments');
  const billing      = DB.getAll('billing');
  const labs         = DB.getAll('labs');
  const doctors      = DB.getAll('doctors');

  // ── Data prep ──
  const months = [];
  const now    = new Date();
  for (let i = 11; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth()-i, 1);
    months.push({ key: d.toISOString().substring(0,7), label: d.toLocaleDateString('en-US',{month:'short',year:'2-digit'}) });
  }

  const revByMonth  = months.map(m => billing.filter(b=>b.status==='paid'&&b.date?.startsWith(m.key)).reduce((s,b)=>s+b.total,0));
  const aptByMonth  = months.map(m => appointments.filter(a=>a.date?.startsWith(m.key)).length);
  const patByMonth  = months.map(m => patients.filter(p=>p.createdAt?.startsWith(m.key)).length);

  const aptStatus   = ['scheduled','confirmed','completed','cancelled'].map(s=>appointments.filter(a=>a.status===s).length);

  const genderData  = [patients.filter(p=>p.gender==='Male').length, patients.filter(p=>p.gender==='Female').length, patients.filter(p=>p.gender==='Other').length];

  const specMap     = {};
  doctors.forEach(d => { specMap[d.specialty] = (specMap[d.specialty]||0) + DB.count('appointments', a=>a.doctorId===d.id); });
  const topSpecs    = Object.entries(specMap).sort((a,b)=>b[1]-a[1]).slice(0,6);

  const bloodGroups = ['A+','A-','B+','B-','AB+','AB-','O+','O-'].map(g=>({ g, count: patients.filter(p=>p.bloodGroup===g).length })).filter(x=>x.count>0);

  const labStatus   = ['pending','in-progress','completed'].map(s=>labs.filter(l=>l.status===s).length);

  // KPIs
  const totalRev    = billing.filter(b=>b.status==='paid').reduce((s,b)=>s+b.total,0);
  const avgFee      = appointments.length ? (billing.reduce((s,b)=>s+b.total,0)/billing.length) : 0;
  const compRate    = appointments.length ? Math.round(appointments.filter(a=>a.status==='completed').length/appointments.length*100) : 0;

  const el = document.getElementById('page-reports');
  el.innerHTML = `
    <div class="page-header">
      <div class="page-header-left"><h2>Reports & Analytics</h2><p>Hospital performance insights</p></div>
      <div class="flex gap-2">
        <button class="btn btn-ghost btn-sm" onclick="printSummaryReport()"><i class="fa-solid fa-print"></i> Print Report</button>
      </div>
    </div>

    <!-- KPI Row -->
    <div class="stats-grid" style="grid-template-columns:repeat(4,1fr);margin-bottom:24px">
      <div class="stat-card">
        <div class="stat-icon" style="background:rgba(16,185,129,0.15)"><i class="fa-solid fa-dollar-sign" style="color:#10b981"></i></div>
        <div class="stat-info"><div class="value" style="font-size:1.2rem">${formatCurrency(totalRev)}</div><div class="label">Total Revenue</div></div>
      </div>
      <div class="stat-card">
        <div class="stat-icon" style="background:rgba(79,142,247,0.15)"><i class="fa-solid fa-users" style="color:#4f8ef7"></i></div>
        <div class="stat-info"><div class="value">${patients.length}</div><div class="label">Total Patients</div></div>
      </div>
      <div class="stat-card">
        <div class="stat-icon" style="background:rgba(6,214,160,0.15)"><i class="fa-solid fa-calendar-check" style="color:#06d6a0"></i></div>
        <div class="stat-info"><div class="value">${compRate}%</div><div class="label">Completion Rate</div></div>
      </div>
      <div class="stat-card">
        <div class="stat-icon" style="background:rgba(124,58,237,0.15)"><i class="fa-solid fa-file-invoice" style="color:#7c3aed"></i></div>
        <div class="stat-info"><div class="value">${formatCurrency(avgFee)}</div><div class="label">Avg Invoice Value</div></div>
      </div>
    </div>

    <!-- Row 1 -->
    <div class="grid-2" style="gap:20px;margin-bottom:20px">
      <div class="card">
        <div class="card-header"><div class="card-title"><i class="fa-solid fa-chart-line"></i> Revenue (12 Months)</div></div>
        <div class="card-body"><div class="chart-wrap"><canvas id="rRevChart"></canvas></div></div>
      </div>
      <div class="card">
        <div class="card-header"><div class="card-title"><i class="fa-solid fa-chart-bar"></i> Appointments (12 Months)</div></div>
        <div class="card-body"><div class="chart-wrap"><canvas id="rAptChart"></canvas></div></div>
      </div>
    </div>

    <!-- Row 2 -->
    <div class="grid-3" style="gap:20px;margin-bottom:20px">
      <div class="card">
        <div class="card-header"><div class="card-title"><i class="fa-solid fa-chart-pie"></i> Appointment Status</div></div>
        <div class="card-body"><div class="chart-wrap" style="height:200px"><canvas id="rAptStatus"></canvas></div></div>
      </div>
      <div class="card">
        <div class="card-header"><div class="card-title"><i class="fa-solid fa-venus-mars"></i> Patient Gender</div></div>
        <div class="card-body"><div class="chart-wrap" style="height:200px"><canvas id="rGender"></canvas></div></div>
      </div>
      <div class="card">
        <div class="card-header"><div class="card-title"><i class="fa-solid fa-flask"></i> Lab Test Status</div></div>
        <div class="card-body"><div class="chart-wrap" style="height:200px"><canvas id="rLabStatus"></canvas></div></div>
      </div>
    </div>

    <!-- Row 3 -->
    <div class="grid-2" style="gap:20px;margin-bottom:20px">
      <div class="card">
        <div class="card-header"><div class="card-title"><i class="fa-solid fa-chart-bar"></i> Top Specialties by Appointments</div></div>
        <div class="card-body"><div class="chart-wrap"><canvas id="rSpecChart"></canvas></div></div>
      </div>
      <div class="card">
        <div class="card-header"><div class="card-title"><i class="fa-solid fa-droplet"></i> Blood Group Distribution</div></div>
        <div class="card-body"><div class="chart-wrap"><canvas id="rBloodChart"></canvas></div></div>
      </div>
    </div>

    <!-- Row 4: Numeric Patient Growth -->
    <div class="card" style="margin-bottom:20px">
      <div class="card-header"><div class="card-title"><i class="fa-solid fa-user-plus"></i> New Patient Registrations (12 Months)</div></div>
      <div class="card-body"><div class="chart-wrap"><canvas id="rPatChart"></canvas></div></div>
    </div>

    <!-- Summary Table -->
    <div class="card">
      <div class="card-header"><div class="card-title"><i class="fa-solid fa-table"></i> Doctor Performance Summary</div></div>
      <div class="card-body" style="padding:0">
        <div class="table-wrapper">
          <table>
            <thead><tr><th>Doctor</th><th>Specialty</th><th>Total Appointments</th><th>Completed</th><th>Completion Rate</th><th>Total Revenue</th></tr></thead>
            <tbody>
              ${doctors.map(d => {
                const dApts = appointments.filter(a=>a.doctorId===d.id);
                const dComp = dApts.filter(a=>a.status==='completed');
                const dRev  = billing.filter(b=>b.doctorId===d.id&&b.status==='paid').reduce((s,b)=>s+b.total,0);
                const rate  = dApts.length ? Math.round(dComp.length/dApts.length*100) : 0;
                return `<tr>
                  <td><div class="flex items-center gap-2"><div class="avatar" style="background:${avatarColor(d.name)}">${getInitials(d.name)}</div><span style="font-weight:600;font-size:0.85rem">${d.name}</span></div></td>
                  <td><span class="badge badge-blue">${d.specialty}</span></td>
                  <td>${dApts.length}</td>
                  <td>${dComp.length}</td>
                  <td><div style="display:flex;align-items:center;gap:8px"><div class="progress-bar" style="width:80px"><div class="progress-bar-fill" style="width:${rate}%"></div></div><span style="font-size:0.82rem">${rate}%</span></div></td>
                  <td style="color:var(--success);font-weight:600">${formatCurrency(dRev)}</td>
                </tr>`;
              }).join('')}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  `;

  // Render charts
  setTimeout(() => {
    const gridColor   = 'rgba(255,255,255,0.05)';
    const tickColor   = '#8892a4';
    const chartFont   = { family:'Inter', size:11 };
    const scaleOpts   = { ticks:{ color:tickColor, font:chartFont }, grid:{ color:gridColor } };
    const legendOpts  = { labels:{ color:tickColor, font:chartFont, boxWidth:10, padding:10 } };

    const CHART_COLORS = ['#4f8ef7','#06d6a0','#f72585','#ff9f1c','#7c3aed','#3b82f6','#10b981','#ef4444'];

    // Revenue line
    reportCharts.push(new Chart(document.getElementById('rRevChart'), {
      type:'line',
      data:{ labels:months.map(m=>m.label), datasets:[{ label:'Revenue ($)', data:revByMonth, borderColor:'#10b981', backgroundColor:'rgba(16,185,129,0.08)', fill:true, tension:0.4, pointBackgroundColor:'#10b981', pointRadius:4 }] },
      options:{ responsive:true, maintainAspectRatio:false, plugins:{ legend:{ display:false } }, scales:{ x:scaleOpts, y:scaleOpts } }
    }));

    // Appointments bar
    reportCharts.push(new Chart(document.getElementById('rAptChart'), {
      type:'bar',
      data:{ labels:months.map(m=>m.label), datasets:[{ label:'Appointments', data:aptByMonth, backgroundColor:'rgba(79,142,247,0.7)', borderRadius:5, borderSkipped:false }] },
      options:{ responsive:true, maintainAspectRatio:false, plugins:{ legend:{ display:false } }, scales:{ x:scaleOpts, y:scaleOpts } }
    }));

    // Appointment status donut
    reportCharts.push(new Chart(document.getElementById('rAptStatus'), {
      type:'doughnut',
      data:{ labels:['Scheduled','Confirmed','Completed','Cancelled'], datasets:[{ data:aptStatus, backgroundColor:['#f59e0b','#7c3aed','#10b981','#ef4444'], borderWidth:2, borderColor:'#0f1628' }] },
      options:{ responsive:true, maintainAspectRatio:false, cutout:'65%', plugins:{ legend:{ position:'right', labels:legendOpts.labels } } }
    }));

    // Gender donut
    reportCharts.push(new Chart(document.getElementById('rGender'), {
      type:'doughnut',
      data:{ labels:['Male','Female','Other'], datasets:[{ data:genderData, backgroundColor:['#4f8ef7','#f72585','#06d6a0'], borderWidth:2, borderColor:'#0f1628' }] },
      options:{ responsive:true, maintainAspectRatio:false, cutout:'65%', plugins:{ legend:{ position:'right', labels:legendOpts.labels } } }
    }));

    // Lab status donut
    reportCharts.push(new Chart(document.getElementById('rLabStatus'), {
      type:'doughnut',
      data:{ labels:['Pending','In Progress','Completed'], datasets:[{ data:labStatus, backgroundColor:['#f59e0b','#4f8ef7','#10b981'], borderWidth:2, borderColor:'#0f1628' }] },
      options:{ responsive:true, maintainAspectRatio:false, cutout:'65%', plugins:{ legend:{ position:'right', labels:legendOpts.labels } } }
    }));

    // Top specialties bar (horizontal)
    reportCharts.push(new Chart(document.getElementById('rSpecChart'), {
      type:'bar',
      data:{ labels:topSpecs.map(s=>s[0]), datasets:[{ label:'Appointments', data:topSpecs.map(s=>s[1]), backgroundColor:CHART_COLORS.slice(0,topSpecs.length), borderRadius:6, borderSkipped:false }] },
      options:{ indexAxis:'y', responsive:true, maintainAspectRatio:false, plugins:{ legend:{ display:false } }, scales:{ x:scaleOpts, y:scaleOpts } }
    }));

    // Blood groups bar
    reportCharts.push(new Chart(document.getElementById('rBloodChart'), {
      type:'bar',
      data:{ labels:bloodGroups.map(b=>b.g), datasets:[{ label:'Patients', data:bloodGroups.map(b=>b.count), backgroundColor:CHART_COLORS, borderRadius:6, borderSkipped:false }] },
      options:{ responsive:true, maintainAspectRatio:false, plugins:{ legend:{ display:false } }, scales:{ x:scaleOpts, y:scaleOpts } }
    }));

    // Patient growth line
    reportCharts.push(new Chart(document.getElementById('rPatChart'), {
      type:'line',
      data:{ labels:months.map(m=>m.label), datasets:[{ label:'New Patients', data:patByMonth, borderColor:'#7c3aed', backgroundColor:'rgba(124,58,237,0.08)', fill:true, tension:0.4, pointBackgroundColor:'#7c3aed', pointRadius:4 }] },
      options:{ responsive:true, maintainAspectRatio:false, plugins:{ legend:{ display:false } }, scales:{ x:scaleOpts, y:scaleOpts } }
    }));
  }, 50);
}

function printSummaryReport() {
  const patients = DB.getAll('patients');
  const apts     = DB.getAll('appointments');
  const billing  = DB.getAll('billing');
  const settings = DB.getAll('settings')[0] || {};
  const totalRev = billing.filter(b=>b.status==='paid').reduce((s,b)=>s+b.total,0);
  printContent(`
    <h1>${settings.hospitalName||'MediCare Hospital'} — Summary Report</h1>
    <p>Generated: ${new Date().toLocaleString()}</p><hr/>
    <h2>Key Metrics</h2>
    <table><thead><tr><th>Metric</th><th>Value</th></tr></thead>
    <tbody>
      <tr><td>Total Patients</td><td>${patients.length}</td></tr>
      <tr><td>Total Appointments</td><td>${apts.length}</td></tr>
      <tr><td>Completed Appointments</td><td>${apts.filter(a=>a.status==='completed').length}</td></tr>
      <tr><td>Total Revenue</td><td>${formatCurrency(totalRev)}</td></tr>
      <tr><td>Pending Bills</td><td>${billing.filter(b=>b.status==='pending').length}</td></tr>
    </tbody></table>`, 'HMS Summary Report');
}
