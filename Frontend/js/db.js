/**
 * db.js — LocalStorage CRUD abstraction layer
 * All data is stored as JSON in localStorage.
 */

/**
 * db.js — Hybrid Client Data Layer & REST Backend Synchronization
 * Maintains instant synchronous local state while syncing seamlessly with the Node.js Express backend.
 */

const API_BASE = (window.location.protocol.startsWith('http') && window.location.port === '5000')
  ? '/api'
  : 'http://localhost:5000/api';

const DB = (() => {
  const PREFIX = 'hms_';
  let isBackendConnected = false;

  const key = (table) => PREFIX + table;

  function getAll(table) {
    try {
      return JSON.parse(localStorage.getItem(key(table))) || [];
    } catch { return []; }
  }

  function setAll(table, data) {
    localStorage.setItem(key(table), JSON.stringify(data));
  }

  function getById(table, id) {
    return getAll(table).find(r => r.id === id) || null;
  }

  function insert(table, record) {
    const data = getAll(table);
    const newRecord = {
      ...record,
      id: record.id || generateId(),
      createdAt: record.createdAt || new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    data.push(newRecord);
    setAll(table, data);

    // Sync to Backend asynchronously in the background
    syncToBackend('POST', table, '', newRecord);

    return newRecord;
  }

  function update(table, id, updates) {
    const data = getAll(table);
    const idx = data.findIndex(r => r.id === id);
    if (idx === -1) return null;
    data[idx] = { ...data[idx], ...updates, updatedAt: new Date().toISOString() };
    setAll(table, data);

    // Sync to Backend asynchronously in the background
    syncToBackend('PUT', table, id, updates);

    return data[idx];
  }

  function remove(table, id) {
    const data = getAll(table).filter(r => r.id !== id);
    setAll(table, data);

    // Sync to Backend asynchronously in the background
    syncToBackend('DELETE', table, id);
  }

  function query(table, filterFn) {
    return getAll(table).filter(filterFn);
  }

  function count(table, filterFn) {
    const data = getAll(table);
    return filterFn ? data.filter(filterFn).length : data.length;
  }

  function generateId() {
    return Date.now().toString(36) + Math.random().toString(36).substr(2, 6);
  }

  function clearAll() {
    const tables = ['patients','doctors','appointments','prescriptions','labs','wards','billing','settings','users','activity'];
    tables.forEach(t => localStorage.removeItem(key(t)));
  }

  // ── Background Network Sync ──
  function syncToBackend(method, table, id = '', body = null) {
    const endpointMap = {
      patients: '/patients',
      doctors: '/doctors',
      appointments: '/appointments',
      prescriptions: '/prescriptions',
      labs: '/labs',
      wards: '/wards',
      billing: '/billing',
      settings: '/settings',
      activity: '/activity',
      users: '/auth/register'
    };

    const route = endpointMap[table];
    if (!route) return;

    const url = `${API_BASE}${route}${id ? '/' + id : ''}`;
    const token = sessionStorage.getItem('hms_token');
    const headers = { 'Content-Type': 'application/json' };
    if (token) headers['Authorization'] = `Bearer ${token}`;

    fetch(url, {
      method,
      headers,
      body: body ? JSON.stringify(body) : undefined
    }).catch(() => {
      // Offline fallback: continues running locally seamlessly
    });
  }

  // Auto-synchronize full database with live backend on startup
  async function syncWithBackend() {
    try {
      const res = await fetch(`${API_BASE}/sync`, { method: 'GET' });
      if (!res.ok) return false;
      const json = await res.json();
      if (json && json.success && json.data) {
        isBackendConnected = true;
        const serverData = json.data;
        Object.keys(serverData).forEach(table => {
          if (Array.isArray(serverData[table])) {
            setAll(table, serverData[table]);
          }
        });
        console.log('[HMS] Successfully synchronized local database with Live Backend API.');
        return true;
      }
    } catch {
      console.log('[HMS] Running in standalone offline/localStorage mode.');
    }
    return false;
  }

  function isConnected() {
    return isBackendConnected;
  }

  return { getAll, setAll, getById, insert, update, remove, query, count, generateId, clearAll, syncWithBackend, isConnected };
})();

// Trigger background synchronization with the backend server
DB.syncWithBackend();


/**
 * Seed initial data if database is empty
 */
function seedDatabase() {
  // Seed users if missing
  if (DB.count('users') === 0) {
    DB.insert('users', { id: 'admin', name: 'Dr. Admin', role: 'admin', email: 'admin@hms.com', password: 'admin123', avatar: 'A' });
    DB.insert('users', { id: 'rec1',  name: 'Sarah Johnson', role: 'receptionist', email: 'sarah@hms.com', password: 'pass123', avatar: 'S' });
  }

  // Seed settings if missing
  if (DB.count('settings') === 0) {
    DB.setAll('settings', [{
      id: 'main',
      hospitalName: 'MediCare General Hospital',
      address: '123 Healthcare Blvd, Medical City, HC 45678',
      phone: '+1 (555) 123-4567',
      email: 'info@medicarehospital.com',
      website: 'www.medicarehospital.com',
      emergencyNo: '+1 (555) 911-0000',
      currency: 'USD',
      timezone: 'America/New_York',
      beds: 150
    }]);
  }

  // Seed doctors
  const doctors = [
    { name: 'Dr. Emily Carter',   specialty: 'Cardiology',    qualification: 'MD, FACC', phone: '555-0101', email: 'emily@hms.com',   experience: 12, consultFee: 150, schedule: 'Mon,Wed,Fri', status: 'active', avatar: 'EC' },
    { name: 'Dr. James Patel',    specialty: 'Neurology',     qualification: 'MD, PhD',  phone: '555-0102', email: 'james@hms.com',   experience: 9,  consultFee: 200, schedule: 'Tue,Thu,Sat', status: 'active', avatar: 'JP' },
    { name: 'Dr. Sophia Lee',     specialty: 'Pediatrics',    qualification: 'MD',       phone: '555-0103', email: 'sophia@hms.com',  experience: 7,  consultFee: 120, schedule: 'Mon,Tue,Wed', status: 'active', avatar: 'SL' },
    { name: 'Dr. Marcus Brown',   specialty: 'Orthopedics',   qualification: 'MD, FACS', phone: '555-0104', email: 'marcus@hms.com',  experience: 15, consultFee: 180, schedule: 'Wed,Thu,Fri', status: 'active', avatar: 'MB' },
    { name: 'Dr. Priya Sharma',   specialty: 'Dermatology',   qualification: 'MD',       phone: '555-0105', email: 'priya@hms.com',   experience: 5,  consultFee: 100, schedule: 'Mon,Thu,Fri', status: 'active', avatar: 'PS' },
    { name: 'Dr. William Foster', specialty: 'General Surgery','qualification': 'MD, FACS',phone: '555-0106', email: 'william@hms.com', experience: 20, consultFee: 250, schedule: 'Tue,Wed,Fri', status: 'active', avatar: 'WF' },
  ];
  doctors.forEach(d => DB.insert('doctors', d));

  // Seed patients
  const patients = [
    { name: 'Alice Thompson',  age: 34, gender: 'Female', dob: '1990-03-15', phone: '555-1001', email: 'alice@email.com',  bloodGroup: 'A+', address: '45 Maple St', insurance: 'BlueCross #BC123', status: 'active', avatar: 'AT' },
    { name: 'Bob Martinez',    age: 52, gender: 'Male',   dob: '1972-07-22', phone: '555-1002', email: 'bob@email.com',    bloodGroup: 'O-', address: '78 Oak Ave',  insurance: 'Aetna #AE456',     status: 'active', avatar: 'BM' },
    { name: 'Carol White',     age: 28, gender: 'Female', dob: '1996-11-08', phone: '555-1003', email: 'carol@email.com',  bloodGroup: 'B+', address: '12 Pine Rd',  insurance: 'UHC #UH789',       status: 'active', avatar: 'CW' },
    { name: 'David Clark',     age: 45, gender: 'Male',   dob: '1979-05-30', phone: '555-1004', email: 'david@email.com',  bloodGroup: 'AB+', address: '90 Elm Blvd', insurance: 'Cigna #CI012',    status: 'active', avatar: 'DC' },
    { name: 'Emma Wilson',     age: 61, gender: 'Female', dob: '1963-09-14', phone: '555-1005', email: 'emma@email.com',   bloodGroup: 'O+', address: '33 Cedar Ln', insurance: 'Medicare #MC345', status: 'active', avatar: 'EW' },
    { name: 'Frank Davis',     age: 38, gender: 'Male',   dob: '1986-01-25', phone: '555-1006', email: 'frank@email.com',  bloodGroup: 'A-', address: '56 Birch Way', insurance: 'None',            status: 'active', avatar: 'FD' },
    { name: 'Grace Lee',       age: 7,  gender: 'Female', dob: '2017-06-12', phone: '555-1007', email: 'grace@email.com',  bloodGroup: 'B-', address: '22 Willow Dr', insurance: 'Humana #HU678',  status: 'active', avatar: 'GL' },
    { name: 'Henry Johnson',   age: 73, gender: 'Male',   dob: '1951-12-03', phone: '555-1008', email: 'henry@email.com',  bloodGroup: 'A+', address: '67 Ash Ct',   insurance: 'Medicare #MC901', status: 'active', avatar: 'HJ' },
  ];
  patients.forEach(p => DB.insert('patients', p));

  // Seed appointments (last 30 days + next 7 days)
  const allPatients = DB.getAll('patients');
  const allDoctors  = DB.getAll('doctors');
  const reasons = ['Regular Checkup','Follow-up Visit','Consultation','Chest Pain','Headache','Skin Rash','Joint Pain','Fever','Vaccination','Lab Review'];
  const statuses = ['completed','completed','completed','confirmed','scheduled','cancelled'];

  const today = new Date();
  for (let i = 0; i < 40; i++) {
    const offset = Math.floor(Math.random() * 37) - 30;
    const apptDate = new Date(today);
    apptDate.setDate(today.getDate() + offset);
    const pat = allPatients[Math.floor(Math.random() * allPatients.length)];
    const doc = allDoctors[Math.floor(Math.random() * allDoctors.length)];
    const hours = ['09:00','09:30','10:00','10:30','11:00','11:30','14:00','14:30','15:00','15:30','16:00'];
    const status = offset < 0 ? 'completed' : offset === 0 ? 'confirmed' : statuses[Math.floor(Math.random() * statuses.length)];
    DB.insert('appointments', {
      patientId: pat.id,
      patientName: pat.name,
      doctorId: doc.id,
      doctorName: doc.name,
      specialty: doc.specialty,
      date: apptDate.toISOString().split('T')[0],
      time: hours[Math.floor(Math.random() * hours.length)],
      reason: reasons[Math.floor(Math.random() * reasons.length)],
      status,
      fee: doc.consultFee,
      notes: ''
    });
  }

  // Seed wards/rooms
  const wardTypes = [
    { ward: 'General Ward A',  type: 'General',    beds: 20, pricePerDay: 80  },
    { ward: 'General Ward B',  type: 'General',    beds: 20, pricePerDay: 80  },
    { ward: 'ICU',             type: 'ICU',         beds: 8,  pricePerDay: 500 },
    { ward: 'Private Suite',   type: 'Private',    beds: 10, pricePerDay: 300 },
    { ward: 'Pediatric Ward',  type: 'Pediatric',  beds: 12, pricePerDay: 120 },
    { ward: 'Maternity Ward',  type: 'Maternity',  beds: 10, pricePerDay: 200 },
    { ward: 'Surgical Ward',   type: 'Surgical',   beds: 15, pricePerDay: 150 },
    { ward: 'Emergency Ward',  type: 'Emergency',  beds: 6,  pricePerDay: 400 },
  ];
  wardTypes.forEach(w => {
    for (let b = 1; b <= w.beds; b++) {
      const occupied = Math.random() < 0.35;
      const admittedPat = occupied ? allPatients[Math.floor(Math.random() * allPatients.length)] : null;
      DB.insert('wards', {
        ward: w.ward,
        type: w.type,
        roomNo: `${w.ward.replace(/\s+/g,'').substring(0,3).toUpperCase()}-${String(b).padStart(3,'0')}`,
        bedNo: b,
        pricePerDay: w.pricePerDay,
        status: occupied ? 'occupied' : 'available',
        patientId: admittedPat ? admittedPat.id : null,
        patientName: admittedPat ? admittedPat.name : null,
        admittedDate: occupied ? new Date(Date.now() - Math.random()*7*86400000).toISOString().split('T')[0] : null,
      });
    }
  });

  // Seed lab tests
  // Labs: destructive reset requested — clear any existing lab records
  // NOTE: This intentionally removes all lab entries so the counts show zero.
  // If you want to re-enable seeding in future, restore the previous block.
  DB.setAll('labs', []);

  // Seed prescriptions
  const meds = [
    {name:'Amoxicillin',dose:'500mg',freq:'3x daily',dur:'7 days'},
    {name:'Ibuprofen',dose:'400mg',freq:'2x daily',dur:'5 days'},
    {name:'Metformin',dose:'1000mg',freq:'2x daily',dur:'Ongoing'},
    {name:'Lisinopril',dose:'10mg',freq:'Once daily',dur:'Ongoing'},
    {name:'Atorvastatin',dose:'20mg',freq:'Once nightly',dur:'Ongoing'},
    {name:'Omeprazole',dose:'20mg',freq:'Once daily',dur:'14 days'},
  ];
  for (let i = 0; i < 15; i++) {
    const pat = allPatients[Math.floor(Math.random() * allPatients.length)];
    const doc = allDoctors[Math.floor(Math.random() * allDoctors.length)];
    const offset = Math.floor(Math.random() * 20) - 15;
    const d = new Date(today); d.setDate(today.getDate() + offset);
    const numMeds = Math.floor(Math.random() * 3) + 1;
    const selectedMeds = [];
    for (let m = 0; m < numMeds; m++) selectedMeds.push(meds[Math.floor(Math.random() * meds.length)]);
    DB.insert('prescriptions', {
      patientId: pat.id, patientName: pat.name,
      doctorId: doc.id, doctorName: doc.name, doctorSpecialty: doc.specialty,
      date: d.toISOString().split('T')[0],
      diagnosis: ['Hypertension','Type 2 Diabetes','Upper Respiratory Infection','GERD','Hyperlipidemia'][Math.floor(Math.random()*5)],
      medications: selectedMeds,
      notes: 'Take medications as prescribed. Return if symptoms worsen.'
    });
  }

  // Seed billing
  const allAppointments = DB.getAll('appointments').filter(a => a.status === 'completed');
  allAppointments.slice(0, 15).forEach(apt => {
    const extra = Math.random() < 0.4 ? [{ desc: 'Lab Tests', amount: 150 }] : [];
    const subtotal = apt.fee + extra.reduce((s,e) => s+e.amount, 0);
    const tax = Math.round(subtotal * 0.08);
    const total = subtotal + tax;
    const isPaid = Math.random() < 0.7;
    DB.insert('billing', {
      patientId: apt.patientId, patientName: apt.patientName,
      doctorId: apt.doctorId, doctorName: apt.doctorName,
      appointmentId: apt.id,
      date: apt.date,
      items: [{ desc: `Consultation – ${apt.reason}`, amount: apt.fee }, ...extra],
      subtotal, tax, total,
      status: isPaid ? 'paid' : 'pending',
      paymentMethod: isPaid ? ['Cash','Card','Insurance','Online'][Math.floor(Math.random()*4)] : null,
      paidAt: isPaid ? new Date().toISOString() : null,
    });
  });

  // Seed activity log
  DB.insert('activity', { type: 'patient',    msg: 'New patient Alice Thompson registered',   time: new Date(Date.now()-3600000).toISOString() });
  DB.insert('activity', { type: 'appointment',msg: 'Appointment confirmed for Bob Martinez',  time: new Date(Date.now()-7200000).toISOString() });
  DB.insert('activity', { type: 'billing',    msg: 'Invoice #001 marked as paid',             time: new Date(Date.now()-10800000).toISOString() });
  DB.insert('activity', { type: 'lab',        msg: 'Lab results ready for Carol White',       time: new Date(Date.now()-14400000).toISOString() });

  console.log('[HMS] Database seeded successfully.');
}
