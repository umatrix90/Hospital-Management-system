const db = require('./postgresDb');

async function seed() {
  await db.initializeSchema();
  for (const name of db.collections) {
    if (await db.count(name)) throw new Error(`Refusing to seed non-empty ${name} collection.`);
  }

  const today = new Date().toISOString().slice(0, 10);
  const now = new Date().toISOString();
  const patient = await db.insert('patients', {
    id: 'demo-patient-001',
    name: 'Aarav Demo',
    dob: '1990-04-15',
    gender: 'Male',
    bloodGroup: 'O+',
    phone: '000-000-0000',
    email: 'aarav.demo@example.test',
    address: 'Demo address - not a real patient',
    insurance: 'Demo only',
    status: 'active',
    avatar: 'AD'
  });
  const doctor = await db.insert('doctors', {
    id: 'demo-doctor-001',
    name: 'Dr. Kavya Example',
    specialty: 'General Medicine',
    qualification: 'MD',
    phone: '000-000-0001',
    email: 'kavya.demo@example.test',
    experience: 5,
    consultFee: 500,
    schedule: 'Mon-Fri 09:00 - 17:00',
    status: 'active',
    avatar: 'KE'
  });
  const appointment = await db.insert('appointments', {
    id: 'demo-appointment-001',
    patientId: patient.id,
    patientName: patient.name,
    doctorId: doctor.id,
    doctorName: doctor.name,
    specialty: doctor.specialty,
    date: today,
    time: '10:00',
    reason: 'Demo consultation',
    status: 'scheduled',
    fee: doctor.consultFee,
    notes: 'Synthetic data for deployment verification.'
  });
  await db.insert('prescriptions', {
    id: 'demo-prescription-001',
    patientId: patient.id,
    patientName: patient.name,
    doctorId: doctor.id,
    doctorName: doctor.name,
    doctorSpecialty: doctor.specialty,
    date: today,
    diagnosis: 'Demo diagnosis',
    medications: [{ name: 'Demo medication', dosage: 'As directed', duration: '3 days' }],
    notes: 'Synthetic demo record.'
  });
  await db.insert('labs', {
    id: 'demo-lab-001',
    patientId: patient.id,
    patientName: patient.name,
    doctorId: doctor.id,
    doctorName: doctor.name,
    testName: 'Demo blood panel',
    category: 'General',
    date: today,
    status: 'pending',
    result: '',
    normalRange: '',
    unit: '',
    notes: 'Synthetic demo record.'
  });
  await db.insert('billing', {
    id: 'demo-invoice-001',
    patientId: patient.id,
    patientName: patient.name,
    doctorId: doctor.id,
    doctorName: doctor.name,
    appointmentId: appointment.id,
    date: today,
    items: [{ desc: 'Demo consultation', amount: doctor.consultFee }],
    subtotal: doctor.consultFee,
    tax: 0,
    total: doctor.consultFee,
    status: 'pending',
    paymentMethod: null,
    paidAt: null
  });
  await db.insert('wards', {
    id: 'demo-bed-001',
    ward: 'Demo General Ward',
    type: 'General',
    roomNo: 'DEMO-1',
    bedNo: 1,
    pricePerDay: 0,
    ratePending: true,
    status: 'available',
    patientId: null,
    patientName: null,
    admittedDate: null
  });
  await db.insert('settings', {
    id: 'main',
    hospitalName: 'MediCare HMS Demo',
    address: 'Demo address',
    phone: '000-000-0002',
    email: 'demo@example.test',
    website: 'example.test',
    emergencyNo: '000',
    currency: 'INR',
    timezone: 'Asia/Kolkata',
    beds: 1
  });
  await db.insert('activity', {
    id: 'demo-activity-001',
    type: 'system',
    msg: 'Demo database seed created.',
    time: now
  });
  console.log('Inserted linked synthetic records only. Create the first admin through the login page.');
}

seed()
  .catch(error => {
    console.error('PostgreSQL seed failed:', error.message);
    process.exitCode = 1;
  })
  .finally(() => db.close().catch(error => {
    console.error('Could not close the PostgreSQL connection pool:', error.message);
    process.exitCode = 1;
  }));
