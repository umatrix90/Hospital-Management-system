/** dashboard.js — Dashboard summary page */

function renderDashboard() {
  const patients     = DB.getAll('patients');
  const doctors      = DB.getAll('doctors');
  const appointments = DB.getAll('appointments');
  const billing      = DB.getAll('billing');
  const wards        = DB.getAll('wards');
  const labs         = DB.getAll('labs');

  const today        = new Date().toISOString().split('T')[0];
  const todayApts    = appointments.filter(a => a.date === today);
  const totalBilled = billing.reduce((sum, bill) => sum + (Number(bill.total) || 0), 0);
  const occupiedBeds = wards.filter(w => w.status === 'occupied').length;
  const totalBeds    = wards.length;
  const pendingLabs  = labs.filter(l => l.status === 'pending' || l.status === 'in-progress').length;

  // Last 7 days appointments
  const last7 = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date(); d.setDate(d.getDate()-i);
    const ds = d.toISOString().split('T')[0];
    last7.push({ label: d.toLocaleDateString('en-US',{weekday:'short'}), count: appointments.filter(a => a.date===ds).length });
  }

  // Revenue last 6 months
  const rev6 = [];
  for (let i = 5; i >= 0; i--) {
    const d = new Date(); d.setMonth(d.getMonth()-i);
    const m = d.toISOString().substring(0,7);
    const label = d.toLocaleDateString('en-US',{month:'short'});
    const amount = billing.filter(b => b.date && b.date.startsWith(m)).reduce((sum, bill) => sum + (Number(bill.total) || 0), 0);
    rev6.push({ label, amount });
  }

  // Specialty distribution
  const specialties = {};
  doctors.forEach(d => { specialties[d.specialty] = (specialties[d.specialty]||0)+1; });

  // Activity
  const activity = DB.getAll('activity').slice(-8).reverse();

  const recentApts = appointments
    .filter(a => a.date >= today)
    .sort((a,b) => (a.date+a.time).localeCompare(b.date+b.time))
    .slice(0,5);

  const el = document.getElementById('page-dashboard');
  el.innerHTML = `
    <div class="page-header">
      <div class="page-header-left">
        <h2>Good ${getGreeting()}, ${session ? session.name.split(' ')[0] : 'Doctor'} 👋</h2>
        <p>${new Date().toLocaleDateString('en-US',{weekday:'long',year:'numeric',month:'long',day:'numeric'})}</p>
      </div>
      <div class="flex gap-2">
        <button class="btn btn-ghost btn-sm" onclick="navigate('reports')"><i class="fa-solid fa-chart-line"></i> View Reports</button>
        <button class="btn btn-primary btn-sm" onclick="navigate('appointments')"><i class="fa-solid fa-plus"></i> New Appointment</button>
      </div>
    </div>

    <!-- AI Quick Action Banner -->
    <div class="ai-hero-banner" style="margin-bottom:20px;padding:18px 24px">
      <div class="ai-hero-content">
        <div style="display:flex;align-items:center;gap:14px">
          <div class="ai-hero-sparkle"><i class="fa-solid fa-wand-magic-sparkles"></i></div>
          <div>
            <div style="display:flex;align-items:center;gap:8px">
              <h3 style="font-size:1.15rem;font-weight:700;color:#ffffff;margin:0">AI Doctor Report Analyzer & Diagnosis Assistant</h3>
              <span class="ai-badge">SMART AI</span>
            </div>
            <p style="color:rgba(255,255,255,0.7);font-size:0.83rem;margin-top:2px">
              Upload any medical report or prescription to detect diseases, recommended medicines, diet precautions & Hindi explanation.
            </p>
          </div>
        </div>
        <div style="display:flex;gap:10px">
          <button class="btn btn-primary" onclick="navigate('ai-analyzer')">
            <i class="fa-solid fa-wand-magic-sparkles"></i> Open AI Analyzer
          </button>
        </div>
      </div>
    </div>

    <!-- Stats -->
    <div class="stats-grid dashboard-stats stagger">
      <a class="stat-card animate-fade-in" href="#page-patients" onclick="navigate('patients'); return false" aria-label="Open patients">
        <div class="stat-icon" style="background:rgba(79,142,247,0.15)"><i class="fa-solid fa-users" style="color:#4f8ef7"></i></div>
        <div class="stat-info">
          <div class="value">${patients.length}</div>
          <div class="label">Total Patients</div>
          <div class="change up"><i class="fa-solid fa-arrow-trend-up"></i> Active records</div>
        </div>
      </a>
      <a class="stat-card animate-fade-in" href="#page-appointments" onclick="navigate('appointments'); return false" aria-label="Open appointments">
        <div class="stat-icon" style="background:rgba(6,214,160,0.15)"><i class="fa-solid fa-calendar-check" style="color:#06d6a0"></i></div>
        <div class="stat-info">
          <div class="value">${todayApts.length}</div>
          <div class="label">Today's Appointments</div>
          <div class="change ${todayApts.length>0?'up':''}"><i class="fa-solid fa-clock"></i> ${todayApts.filter(a=>a.status==='confirmed').length} confirmed</div>
        </div>
      </a>
      <a class="stat-card animate-fade-in" href="#page-doctors" onclick="navigate('doctors'); return false" aria-label="Open doctors">
        <div class="stat-icon" style="background:rgba(124,58,237,0.15)"><i class="fa-solid fa-user-doctor" style="color:#7c3aed"></i></div>
        <div class="stat-info">
          <div class="value">${doctors.filter(d=>d.status==='active').length}</div>
          <div class="label">Active Doctors</div>
          <div class="change up"><i class="fa-solid fa-stethoscope"></i> ${doctors.length} total staff</div>
        </div>
      </a>
      <a class="stat-card animate-fade-in" href="#page-billing" onclick="navigate('billing'); return false" aria-label="Open billing">
        <div class="stat-icon" style="background:rgba(16,185,129,0.15)"><i class="fa-solid fa-indian-rupee-sign" style="color:#10b981"></i></div>
        <div class="stat-info">
          <div class="value">${formatCurrency(totalBilled).replace(/\.00$/,'')}</div>
          <div class="label">Total Billed</div>
          <div class="change"><i class="fa-solid fa-file-invoice"></i> ${billing.length} invoices</div>
        </div>
      </a>
      <a class="stat-card animate-fade-in" href="#page-wards" onclick="navigate('wards'); return false" aria-label="Open wards and rooms">
        <div class="stat-icon" style="background:rgba(247,37,133,0.15)"><i class="fa-solid fa-bed-pulse" style="color:#f72585"></i></div>
        <div class="stat-info">
          <div class="value">${occupiedBeds}/${totalBeds}</div>
          <div class="label">Beds Occupied</div>
          <div class="change"><i class="fa-solid fa-percent"></i> ${totalBeds ? Math.round(occupiedBeds/totalBeds*100) : 0}% occupancy</div>
        </div>
      </a>
      <a class="stat-card animate-fade-in" href="#page-labs" onclick="navigate('labs'); return false" aria-label="Open lab tests">
        <div class="stat-icon" style="background:rgba(255,159,28,0.15)"><i class="fa-solid fa-flask" style="color:#ff9f1c"></i></div>
        <div class="stat-info">
          <div class="value">${pendingLabs}</div>
          <div class="label">Pending Lab Tests</div>
          <div class="change ${pendingLabs>0?'down':'up'}"><i class="fa-solid fa-vial"></i> ${labs.filter(l=>l.status==='completed').length} completed</div>
        </div>
      </a>
    </div>

    <!-- Charts Row -->
    <div class="grid-2 dashboard-charts mb-4">
      <div class="card animate-fade-in">
        <div class="card-header">
          <div class="card-title"><i class="fa-solid fa-chart-bar"></i> Appointments (Last 7 Days)</div>
        </div>
        <div class="card-body">
          <div class="chart-wrap"><canvas id="apptChart"></canvas></div>
        </div>
      </div>
      <div class="card animate-fade-in">
        <div class="card-header">
          <div class="card-title"><i class="fa-solid fa-chart-line"></i> Billed Amount (Last 6 Months)</div>
        </div>
        <div class="card-body">
          <div class="chart-wrap"><canvas id="revChart"></canvas></div>
        </div>
      </div>
    </div>

    <!-- Bottom Row -->
    <div class="grid-2" style="gap:20px">
      <!-- Upcoming Appointments -->
      <div class="card animate-fade-in">
        <div class="card-header">
          <div class="card-title"><i class="fa-solid fa-calendar"></i> Upcoming Appointments</div>
          <button class="btn btn-ghost btn-sm" onclick="navigate('appointments')">View All</button>
        </div>
        <div class="card-body" style="padding:0">
          ${recentApts.length === 0
            ? `<div class="empty-state"><i class="fa-solid fa-calendar-xmark"></i><p>No upcoming appointments</p></div>`
            : recentApts.map(a => `
              <div style="display:flex;align-items:center;gap:12px;padding:13px 20px;border-bottom:1px solid rgba(255,255,255,0.04)">
                <div class="avatar" style="background:${avatarColor(a.patientName)}">${getInitials(a.patientName)}</div>
                <div style="flex:1">
                  <div style="font-size:0.85rem;font-weight:600">${a.patientName}</div>
                  <div style="font-size:0.75rem;color:var(--text-secondary)">${a.doctorName} • ${a.time}</div>
                </div>
                <div style="text-align:right">
                  <div style="font-size:0.75rem;color:var(--text-secondary)">${formatDate(a.date)}</div>
                  ${statusBadge(a.status)}
                </div>
              </div>`).join('')}
        </div>
      </div>

      <!-- Activity Feed -->
      <div class="card animate-fade-in">
        <div class="card-header">
          <div class="card-title"><i class="fa-solid fa-bolt"></i> Recent Activity</div>
        </div>
        <div class="card-body">
          ${activity.length === 0
            ? `<div class="empty-state"><i class="fa-solid fa-inbox"></i><p>No recent activity</p></div>`
            : `<ul class="timeline">
              ${activity.map(a => `
                <li>
                  <div class="tl-time">${formatDateTime(a.time)}</div>
                  <div class="tl-text">${a.msg}</div>
                </li>`).join('')}
              </ul>`}
          <!-- Specialty Donut -->
          <div style="margin-top:20px">
            <div style="font-size:0.82rem;font-weight:600;color:var(--text-secondary);margin-bottom:10px;text-transform:uppercase;letter-spacing:0.5px">Doctors by Specialty</div>
            <div class="chart-wrap" style="height:160px"><canvas id="specChart"></canvas></div>
          </div>
        </div>
      </div>
    </div>
  `;

  // Render Charts after DOM
  setTimeout(() => {
    const chartDefaults = {
      color: '#8892a4',
      plugins: { legend: { labels: { color: '#8892a4', font: { family: 'Inter', size: 11 } } } },
      scales: {
        x: { ticks: { color: '#8892a4', font:{family:'Inter',size:10} }, grid: { color: 'rgba(255,255,255,0.04)' } },
        y: { ticks: { color: '#8892a4', font:{family:'Inter',size:10} }, grid: { color: 'rgba(255,255,255,0.06)' } }
      }
    };

    // Appointment bar chart
    new Chart(document.getElementById('apptChart'), {
      type: 'bar',
      data: {
        labels: last7.map(d=>d.label),
        datasets: [{
          label: 'Appointments',
          data: last7.map(d=>d.count),
          backgroundColor: 'rgba(79,142,247,0.7)',
          borderRadius: 6,
          borderSkipped: false,
        }]
      },
      options: { ...chartDefaults, plugins: { ...chartDefaults.plugins, legend:{ display:false } }, responsive:true, maintainAspectRatio:false }
    });

    // Revenue line chart
    new Chart(document.getElementById('revChart'), {
      type: 'line',
      data: {
        labels: rev6.map(d=>d.label),
        datasets: [{
          label: 'Billed Amount',
          data: rev6.map(d=>d.amount),
          borderColor: '#06d6a0',
          backgroundColor: 'rgba(6,214,160,0.08)',
          fill: true,
          tension: 0.4,
          pointBackgroundColor: '#06d6a0',
          pointRadius: 4,
        }]
      },
      options: { ...chartDefaults, responsive:true, maintainAspectRatio:false,
        plugins: { ...chartDefaults.plugins, legend:{ display:false } }
      }
    });

    // Specialty donut
    const specLabels = Object.keys(specialties);
    const specColors = ['#4f8ef7','#7c3aed','#06d6a0','#f72585','#ff9f1c','#3b82f6'];
    new Chart(document.getElementById('specChart'), {
      type: 'doughnut',
      data: {
        labels: specLabels,
        datasets: [{ data: specLabels.map(s=>specialties[s]), backgroundColor: specColors, borderWidth: 2, borderColor: '#0f1628' }]
      },
      options: {
        responsive: true, maintainAspectRatio: false,
        plugins: { legend: { position: 'right', labels: { color: '#8892a4', font:{family:'Inter',size:10}, boxWidth:10, padding:10 } } },
        cutout: '65%'
      }
    });
  }, 50);
}

function getGreeting() {
  const h = new Date().getHours();
  return h < 12 ? 'Morning' : h < 17 ? 'Afternoon' : 'Evening';
}
