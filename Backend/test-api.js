const http = require('http');

const PORT = 5001; // Use 5001 for automated test to avoid conflict
process.env.PORT = PORT;
const { app, server } = require('./server');

function request(options, data = null) {
  return new Promise((resolve, reject) => {
    const req = http.request(options, (res) => {
      let body = '';
      res.on('data', chunk => { body += chunk; });
      res.on('end', () => {
        let json = null;
        try { json = JSON.parse(body); } catch (e) { json = body; }
        resolve({ statusCode: res.statusCode, headers: res.headers, data: json });
      });
    });

    req.on('error', reject);

    if (data) {
      const payload = typeof data === 'string' ? data : JSON.stringify(data);
      req.setHeader('Content-Type', 'application/json');
      req.setHeader('Content-Length', Buffer.byteLength(payload));
      req.write(payload);
    }

    req.end();
  });
}

async function runTests() {
  console.log('\n--- STARTING HMS BACKEND API TEST SUITE ---');
  let passed = 0;
  let failed = 0;

  async function test(name, fn) {
    try {
      await fn();
      console.log(` ✅ PASS: ${name}`);
      passed++;
    } catch (err) {
      console.error(` ❌ FAIL: ${name} ->`, err);
      failed++;
    }
  }

  // 1. Health check
  await test('GET /api/health should return status ok', async () => {
    const res = await request({ host: 'localhost', port: PORT, path: '/api/health', method: 'GET' });
    if (res.statusCode !== 200 || res.data.status !== 'ok') {
      throw new Error(`Expected 200 ok, got ${res.statusCode}: ${JSON.stringify(res.data)}`);
    }
  });

  // 2. Auth Login
  let authToken = '';
  await test('POST /api/auth/login with valid credentials', async () => {
    const res = await request(
      { host: 'localhost', port: PORT, path: '/api/auth/login', method: 'POST' },
      { email: 'admin@hms.com', password: 'admin123' }
    );
    if (res.statusCode !== 200 || !res.data.token) {
      throw new Error(`Login failed with status ${res.statusCode}: ${JSON.stringify(res.data)}`);
    }
    authToken = res.data.token;
  });

  // 3. Patients - List & Stats
  await test('GET /api/patients should return list of patients', async () => {
    const res = await request({ host: 'localhost', port: PORT, path: '/api/patients', method: 'GET' });
    if (res.statusCode !== 200 || !Array.isArray(res.data.data)) {
      throw new Error(`Expected array of patients, got ${res.statusCode}`);
    }
  });

  await test('GET /api/patients/stats should return stats', async () => {
    const res = await request({ host: 'localhost', port: PORT, path: '/api/patients/stats', method: 'GET' });
    if (res.statusCode !== 200 || res.data.data.total === undefined) {
      throw new Error(`Expected stats object, got ${res.statusCode}`);
    }
  });

  // 4. Patients - Create, Update, Delete
  let testPatientId = '';
  await test('POST /api/patients should create new patient', async () => {
    const res = await request(
      { host: 'localhost', port: PORT, path: '/api/patients', method: 'POST' },
      { name: 'Test Patient Kumar', dob: '1995-05-12', gender: 'Male', phone: '555-9988', bloodGroup: 'O+' }
    );
    if (res.statusCode !== 201 || !res.data.data.id) {
      throw new Error(`Failed to create patient: ${JSON.stringify(res.data)}`);
    }
    testPatientId = res.data.data.id;
  });

  await test('PUT /api/patients/:id should update patient', async () => {
    const res = await request(
      { host: 'localhost', port: PORT, path: `/api/patients/${testPatientId}`, method: 'PUT' },
      { phone: '555-7777', address: 'Updated Address Street 10' }
    );
    if (res.statusCode !== 200 || res.data.data.phone !== '555-7777') {
      throw new Error(`Failed to update patient: ${JSON.stringify(res.data)}`);
    }
  });

  // 5. Doctors
  await test('GET /api/doctors should return doctors list', async () => {
    const res = await request({ host: 'localhost', port: PORT, path: '/api/doctors', method: 'GET' });
    if (res.statusCode !== 200 || res.data.total < 1) {
      throw new Error(`Expected doctors list, got ${res.statusCode}`);
    }
  });

  // 6. Appointments
  await test('GET /api/appointments should return appointments', async () => {
    const res = await request({ host: 'localhost', port: PORT, path: '/api/appointments', method: 'GET' });
    if (res.statusCode !== 200 || !Array.isArray(res.data.data)) {
      throw new Error(`Expected appointments list, got ${res.statusCode}`);
    }
  });

  // 7. Prescriptions
  await test('GET /api/prescriptions should return prescriptions', async () => {
    const res = await request({ host: 'localhost', port: PORT, path: '/api/prescriptions', method: 'GET' });
    if (res.statusCode !== 200 || !Array.isArray(res.data.data)) {
      throw new Error(`Expected prescriptions list, got ${res.statusCode}`);
    }
  });

  // 8. Labs
  await test('GET /api/labs should return lab tests', async () => {
    const res = await request({ host: 'localhost', port: PORT, path: '/api/labs', method: 'GET' });
    if (res.statusCode !== 200 || !Array.isArray(res.data.data)) {
      throw new Error(`Expected lab tests list, got ${res.statusCode}`);
    }
  });

  // 9. Wards
  await test('GET /api/wards/stats should return bed occupancy stats', async () => {
    const res = await request({ host: 'localhost', port: PORT, path: '/api/wards/stats', method: 'GET' });
    if (res.statusCode !== 200 || res.data.data.totalBeds === undefined) {
      throw new Error(`Expected wards stats, got ${res.statusCode}`);
    }
  });

  // 10. Billing
  await test('GET /api/billing/stats should return billing statistics', async () => {
    const res = await request({ host: 'localhost', port: PORT, path: '/api/billing/stats', method: 'GET' });
    if (res.statusCode !== 200 || res.data.data.totalRevenue === undefined) {
      throw new Error(`Expected billing stats, got ${res.statusCode}`);
    }
  });

  // 11. Reports
  await test('GET /api/reports/dashboard should return dashboard summary', async () => {
    const res = await request({ host: 'localhost', port: PORT, path: '/api/reports/dashboard', method: 'GET' });
    if (res.statusCode !== 200 || !res.data.data.stats) {
      throw new Error(`Expected dashboard summary stats, got ${res.statusCode}`);
    }
  });

  // 12. Settings
  await test('GET /api/settings should return hospital settings', async () => {
    const res = await request({ host: 'localhost', port: PORT, path: '/api/settings', method: 'GET' });
    if (res.statusCode !== 200 || !res.data.data.hospitalName) {
      throw new Error(`Expected hospital name in settings, got ${res.statusCode}`);
    }
  });

  // 13. AI Report Analyzer
  await test('POST /api/ai/analyze should analyze report text and return diagnosis & meds', async () => {
    const res = await request(
      { host: 'localhost', port: PORT, path: '/api/ai/analyze', method: 'POST' },
      { reportText: 'Patient CBC: Platelets 28,000 /uL, Dengue NS1 positive, high fever 103F.' }
    );
    if (res.statusCode !== 200 || !res.data.data.primaryDiagnosis || !res.data.data.medications) {
      throw new Error(`AI Analyzer failed: ${JSON.stringify(res.data)}`);
    }
  });

  // 14. Full Sync
  await test('GET /api/sync should return full database collections', async () => {
    const res = await request({ host: 'localhost', port: PORT, path: '/api/sync', method: 'GET' });
    if (res.statusCode !== 200 || !res.data.data.patients || !res.data.data.doctors) {
      throw new Error(`Full sync failed: ${res.statusCode}`);
    }
  });

  // 15. Delete Test Patient
  await test('DELETE /api/patients/:id should delete patient', async () => {
    const res = await request({ host: 'localhost', port: PORT, path: `/api/patients/${testPatientId}`, method: 'DELETE' });
    if (res.statusCode !== 200) {
      throw new Error(`Delete failed: ${res.statusCode}`);
    }
  });

  console.log(`\n--- TEST RUN COMPLETE: ${passed} PASSED, ${failed} FAILED ---`);
  server.close(() => {
    process.exit(failed > 0 ? 1 : 0);
  });
}

runTests().catch(err => {
  console.error('Fatal test error:', err);
  server.close(() => process.exit(1));
});
