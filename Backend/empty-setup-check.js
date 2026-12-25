const http = require('http');
const { spawn } = require('child_process');
const mysql = require('mysql2/promise');
const config = require('./config/config');
const database = 'hms_empty_setup_validation_20261225';
const tables = ['users','settings','patients','doctors','appointments','prescriptions','labs','wards','billing','activity','ai_reports'];
const env = { ...process.env, MYSQL_DATABASE: database, PORT: '5018' };
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
function request(method, path, body) {
  return new Promise((resolve, reject) => {
    const req = http.request({ host: '127.0.0.1', port: 5018, path, method, headers: { 'Content-Type': 'application/json' } }, res => {
      let data = ''; res.on('data', chunk => data += chunk); res.on('end', () => { try { resolve({ status: res.statusCode, body: JSON.parse(data) }); } catch (err) { reject(err); } });
    });
    req.on('error', reject); if (body) req.write(JSON.stringify(body)); req.end();
  });
}
function migrate() {
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, ['database/migratePatientColumns.js'], { env, stdio: 'ignore' });
    child.on('error', reject); child.on('exit', code => code === 0 ? resolve() : reject(new Error('Patient column migration failed')));
  });
}
function setupBeds() {
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, ['database/setup500Beds.js'], { env, stdio: 'ignore' });
    child.on('error', reject); child.on('exit', code => code === 0 ? resolve() : reject(new Error('500-bed setup failed')));
  });
}
(async () => {
  const db = await mysql.createConnection({ ...config.mysql, database: undefined, dateStrings: true });
  let created = false, server;
  try {
    const [schemas] = await db.execute('SELECT SCHEMA_NAME FROM INFORMATION_SCHEMA.SCHEMATA WHERE SCHEMA_NAME=?', [database]);
    if (schemas.length) throw new Error('Test database already exists; refusing to change it');
    await db.query(`CREATE DATABASE \`${database}\``); created = true;
    await db.query(`USE \`${database}\``);
    for (const table of tables) await db.query(`CREATE TABLE \`${table}\` (row_order BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY, id VARCHAR(191) NOT NULL UNIQUE, record JSON NOT NULL) ENGINE=InnoDB`);
    const initial = { id: 'legacy', name: 'Test Person', dob: '1990-05-03', gender: 'Female', bloodGroup: 'O+', phone: '123', email: 'test@example.test', address: 'Test address', insurance: 'Policy 123', status: 'active', extra: 'preserved' };
    await db.execute('INSERT INTO patients (id,record) VALUES (?,?)', [initial.id, JSON.stringify(initial)]);
    await migrate();
    const [[migrated]] = await db.query('SELECT * FROM patients WHERE id = ?', ['legacy']);
    if (migrated.full_name !== initial.name || migrated.date_of_birth !== initial.dob || migrated.insurance !== initial.insurance) throw new Error('Patient migration mismatch');
    server = spawn(process.execPath, ['server.js'], { env, stdio: 'ignore' });
    let state; for (let i=0; i<40; i++) { try { state=await request('GET','/api/auth/setup-status'); break; } catch { await sleep(250); } }
    if (!state || !state.body.needsSetup) throw new Error('Setup status failed');
    const admin = { name:'Test Admin', email:'test@example.test', password:'test-password-123' };
    if ((await request('POST','/api/auth/setup',admin)).status !== 201 || (await request('POST','/api/auth/setup',admin)).status !== 403 || (await request('POST','/api/auth/login',admin)).status !== 200) throw new Error('Admin setup or login failed');
    const createdPatient = { id:'new-patient', name:'Test New', dob:'1992-02-01', gender:'Male', bloodGroup:'A+', phone:'987', email:'new@example.test', address:'New address', insurance:'New policy', status:'active' };
    if ((await request('POST','/api/patients',createdPatient)).status !== 201) throw new Error('Patient create failed');
    const invoice = await request('POST','/api/billing',{patientId:'new-patient',patientName:'Test New',date:'2026-12-25',items:[{desc:'Consultation',amount:230}],taxRate:0.18});
    if (invoice.status !== 201 || invoice.body.data.tax !== 41.4 || invoice.body.data.total !== 271.4 || Object.hasOwn(invoice.body.data,'status')) throw new Error('Status-free invoice or selected tax calculation failed');
    const [[sqlRecord]] = await db.query('SELECT full_name, date_of_birth, blood_group, phone, email, address, insurance, status FROM patients WHERE id=?', [createdPatient.id]);
    if (sqlRecord.full_name !== createdPatient.name || sqlRecord.date_of_birth !== createdPatient.dob || sqlRecord.blood_group !== createdPatient.bloodGroup || sqlRecord.insurance !== createdPatient.insurance) throw new Error('Patient SQL columns were not saved');
    if ((await request('PUT','/api/patients/new-patient',{phone:'456'})).status !== 200) throw new Error('Patient update failed');
    const [[updated]] = await db.query('SELECT phone FROM patients WHERE id=?', [createdPatient.id]);
    if (updated.phone !== '456') throw new Error('Patient column update failed');
    await db.execute('UPDATE patients SET full_name=? WHERE id=?', ['SQL Edited', createdPatient.id]);
    await migrate();
    const fromApi = await request('GET','/api/patients/new-patient');
    if (fromApi.body.data.name !== 'SQL Edited') throw new Error('SQL edits were not reflected in API');
    if ((await request('GET','/api/patients/legacy')).body.data.extra !== 'preserved') throw new Error('Extra patient fields were lost');
    const bedInput = { ward:'General Ward', type:'General', roomNo:'101', bedNo:1, pricePerDay:0 };
    const createdBed = await request('POST','/api/wards',bedInput);
    if (createdBed.status !== 201 || createdBed.body.data.pricePerDay !== 0) throw new Error('Bed creation or zero price failed');
    if ((await request('POST','/api/wards',bedInput)).status !== 409) throw new Error('Duplicate bed was accepted');
    const bedPath = '/api/wards/' + encodeURIComponent(createdBed.body.data.id);
    if ((await request('POST',bedPath+'/admit',{patientId:'missing'})).status !== 400) throw new Error('Missing patient was accepted');
    const admissions = await Promise.all([request('POST',bedPath+'/admit',{patientId:'new-patient',admittedDate:'2026-12-25'}),request('POST',bedPath+'/admit',{patientId:'legacy',admittedDate:'2026-12-25'})]);
    if (admissions.filter(result=>result.status === 200).length !== 1 || admissions.filter(result=>result.status === 409).length !== 1) throw new Error('Concurrent admissions did not protect the bed');
    if ((await request('PUT',bedPath,{status:'maintenance'})).status !== 409) throw new Error('Occupied bed was set to maintenance');
    await setupBeds();
    await setupBeds();
    const stats = await request('GET','/api/wards/stats');
    if (stats.body.data.totalBeds !== 500 || stats.body.data.occupiedBeds !== 1 || stats.body.data.availableBeds !== 499 || stats.body.data.byType.General.total !== 250 || stats.body.data.byType.Private.total !== 100) throw new Error('Bed capacity or preservation failed');
    if ((await request('POST','/api/wards',{ward:'General Ward',roomNo:'999',bedNo:1,type:'General',pricePerDay:0})).status !== 409) throw new Error('Bed capacity was exceeded');
    const edited = await request('PUT',bedPath+'/details',{ward:'General Ward',roomNo:'101',bedNo:1,pricePerDay:200});
    if (edited.status !== 200 || edited.body.data.status !== 'occupied' || edited.body.data.pricePerDay !== 200 || edited.body.data.ratePending !== false) throw new Error('Editing occupied bed details failed');
    const discharge = await request('POST',bedPath+'/discharge');
    if (discharge.status !== 200 || discharge.body.data.status !== 'available') throw new Error('Bed discharge failed');
    if ((await request('POST',bedPath+'/discharge')).status !== 409) throw new Error('Available bed was discharged');
    console.log('Passed: patient migration, admin setup, invoice and tax, SQL columns, bed setup, capacity, admission, editing and discharge.');
  } finally {
    if (server) server.kill();
    if (created) await db.query(`DROP DATABASE \`${database}\``);
    await db.end();
  }
})().catch(error => { console.error(error.message); process.exitCode=1; });
