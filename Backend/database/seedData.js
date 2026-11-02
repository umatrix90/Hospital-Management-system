/**
 * Initial seed data for MediCare General Hospital HMS
 */

function generateSeedData() {
  const users = [
    { id: 'admin', name: 'Dr. Admin', role: 'admin', email: 'admin@hms.com', password: 'admin123', avatar: 'AD' },
    { id: 'rec1', name: 'Sarah Johnson', role: 'receptionist', email: 'sarah@hms.com', password: 'pass123', avatar: 'SJ' },
    { id: 'doc1', name: 'Dr. Emily Carter', role: 'doctor', email: 'emily@hms.com', password: 'doc123', avatar: 'EC' },
    { id: 'doc2', name: 'Dr. James Patel', role: 'doctor', email: 'james@hms.com', password: 'doc123', avatar: 'JP' }
  ];

  const settings = [
    {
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
    }
  ];

  const doctors = [
    { id: 'doc_1', name: 'Dr. Emily Carter', specialty: 'Cardiology', qualification: 'MD, FACC', phone: '555-0101', email: 'emily@hms.com', experience: 12, consultFee: 150, schedule: 'Mon,Wed,Fri', status: 'active', avatar: 'EC', createdAt: new Date(Date.now() - 60*86400000).toISOString() },
    { id: 'doc_2', name: 'Dr. James Patel', specialty: 'Neurology', qualification: 'MD, PhD', phone: '555-0102', email: 'james@hms.com', experience: 9, consultFee: 200, schedule: 'Tue,Thu,Sat', status: 'active', avatar: 'JP', createdAt: new Date(Date.now() - 55*86400000).toISOString() },
    { id: 'doc_3', name: 'Dr. Sophia Lee', specialty: 'Pediatrics', qualification: 'MD', phone: '555-0103', email: 'sophia@hms.com', experience: 7, consultFee: 120, schedule: 'Mon,Tue,Wed', status: 'active', avatar: 'SL', createdAt: new Date(Date.now() - 50*86400000).toISOString() },
    { id: 'doc_4', name: 'Dr. Marcus Brown', specialty: 'Orthopedics', qualification: 'MD, FACS', phone: '555-0104', email: 'marcus@hms.com', experience: 15, consultFee: 180, schedule: 'Wed,Thu,Fri', status: 'active', avatar: 'MB', createdAt: new Date(Date.now() - 45*86400000).toISOString() },
    { id: 'doc_5', name: 'Dr. Priya Sharma', specialty: 'Dermatology', qualification: 'MD', phone: '555-0105', email: 'priya@hms.com', experience: 5, consultFee: 100, schedule: 'Mon,Thu,Fri', status: 'active', avatar: 'PS', createdAt: new Date(Date.now() - 40*86400000).toISOString() },
    { id: 'doc_6', name: 'Dr. William Foster', specialty: 'General Surgery', qualification: 'MD, FACS', phone: '555-0106', email: 'william@hms.com', experience: 20, consultFee: 250, schedule: 'Tue,Wed,Fri', status: 'active', avatar: 'WF', createdAt: new Date(Date.now() - 35*86400000).toISOString() }
  ];

  const patients = [
    { id: 'pat_1', name: 'Alice Thompson', age: 34, gender: 'Female', dob: '1990-03-15', phone: '555-1001', email: 'alice@email.com', bloodGroup: 'A+', address: '45 Maple St', insurance: 'BlueCross #BC123', status: 'active', avatar: 'AT', createdAt: new Date(Date.now() - 30*86400000).toISOString() },
    { id: 'pat_2', name: 'Bob Martinez', age: 52, gender: 'Male', dob: '1972-07-22', phone: '555-1002', email: 'bob@email.com', bloodGroup: 'O-', address: '78 Oak Ave', insurance: 'Aetna #AE456', status: 'active', avatar: 'BM', createdAt: new Date(Date.now() - 25*86400000).toISOString() },
    { id: 'pat_3', name: 'Carol White', age: 28, gender: 'Female', dob: '1996-11-08', phone: '555-1003', email: 'carol@email.com', bloodGroup: 'B+', address: '12 Pine Rd', insurance: 'UHC #UH789', status: 'active', avatar: 'CW', createdAt: new Date(Date.now() - 20*86400000).toISOString() },
    { id: 'pat_4', name: 'David Clark', age: 45, gender: 'Male', dob: '1979-05-30', phone: '555-1004', email: 'david@email.com', bloodGroup: 'AB+', address: '90 Elm Blvd', insurance: 'Cigna #CI012', status: 'active', avatar: 'DC', createdAt: new Date(Date.now() - 18*86400000).toISOString() },
    { id: 'pat_5', name: 'Emma Wilson', age: 61, gender: 'Female', dob: '1963-09-14', phone: '555-1005', email: 'emma@email.com', bloodGroup: 'O+', address: '33 Cedar Ln', insurance: 'Medicare #MC345', status: 'active', avatar: 'EW', createdAt: new Date(Date.now() - 15*86400000).toISOString() },
    { id: 'pat_6', name: 'Frank Davis', age: 38, gender: 'Male', dob: '1986-01-25', phone: '555-1006', email: 'frank@email.com', bloodGroup: 'A-', address: '56 Birch Way', insurance: 'None', status: 'active', avatar: 'FD', createdAt: new Date(Date.now() - 10*86400000).toISOString() },
    { id: 'pat_7', name: 'Grace Lee', age: 7, gender: 'Female', dob: '2017-06-12', phone: '555-1007', email: 'grace@email.com', bloodGroup: 'B-', address: '22 Willow Dr', insurance: 'Humana #HU678', status: 'active', avatar: 'GL', createdAt: new Date(Date.now() - 7*86400000).toISOString() },
    { id: 'pat_8', name: 'Henry Johnson', age: 73, gender: 'Male', dob: '1951-12-03', phone: '555-1008', email: 'henry@email.com', bloodGroup: 'A+', address: '67 Ash Ct', insurance: 'Medicare #MC901', status: 'active', avatar: 'HJ', createdAt: new Date(Date.now() - 4*86400000).toISOString() }
  ];

  const today = new Date();
  const todayStr = today.toISOString().split('T')[0];

  const appointments = [
    { id: 'apt_1', patientId: 'pat_1', patientName: 'Alice Thompson', doctorId: 'doc_1', doctorName: 'Dr. Emily Carter', specialty: 'Cardiology', date: todayStr, time: '09:30', reason: 'Regular Cardiac Checkup', status: 'confirmed', fee: 150, notes: 'Follow up on ECG report', createdAt: new Date().toISOString() },
    { id: 'apt_2', patientId: 'pat_2', patientName: 'Bob Martinez', doctorId: 'doc_2', doctorName: 'Dr. James Patel', specialty: 'Neurology', date: todayStr, time: '10:30', reason: 'Migraine Headache', status: 'confirmed', fee: 200, notes: '', createdAt: new Date().toISOString() },
    { id: 'apt_3', patientId: 'pat_3', patientName: 'Carol White', doctorId: 'doc_5', doctorName: 'Dr. Priya Sharma', specialty: 'Dermatology', date: todayStr, time: '11:00', reason: 'Skin Allergy Review', status: 'scheduled', fee: 100, notes: '', createdAt: new Date().toISOString() },
    { id: 'apt_4', patientId: 'pat_4', patientName: 'David Clark', doctorId: 'doc_4', doctorName: 'Dr. Marcus Brown', specialty: 'Orthopedics', date: todayStr, time: '14:30', reason: 'Knee Pain Consultation', status: 'scheduled', fee: 180, notes: '', createdAt: new Date().toISOString() },
    { id: 'apt_5', patientId: 'pat_5', patientName: 'Emma Wilson', doctorId: 'doc_1', doctorName: 'Dr. Emily Carter', specialty: 'Cardiology', date: new Date(Date.now() - 2*86400000).toISOString().split('T')[0], time: '10:00', reason: 'Hypertension Management', status: 'completed', fee: 150, notes: 'BP stabilized, continued meds', createdAt: new Date().toISOString() },
    { id: 'apt_6', patientId: 'pat_6', patientName: 'Frank Davis', doctorId: 'doc_6', doctorName: 'Dr. William Foster', specialty: 'General Surgery', date: new Date(Date.now() - 4*86400000).toISOString().split('T')[0], time: '15:00', reason: 'Pre-op Assessment', status: 'completed', fee: 250, notes: 'Cleared for minor surgery', createdAt: new Date().toISOString() }
  ];

  const prescriptions = [
    {
      id: 'rx_1',
      patientId: 'pat_1',
      patientName: 'Alice Thompson',
      doctorId: 'doc_1',
      doctorName: 'Dr. Emily Carter',
      doctorSpecialty: 'Cardiology',
      date: todayStr,
      diagnosis: 'Hypertension & Mild Arrhythmia',
      medications: [
        { name: 'Amlodipine', dose: '5mg', freq: 'Once daily', dur: '30 days' },
        { name: 'Metoprolol', dose: '25mg', freq: 'Twice daily', dur: '30 days' }
      ],
      notes: 'Check blood pressure every morning and avoid heavy sodium intake.'
    },
    {
      id: 'rx_2',
      patientId: 'pat_5',
      patientName: 'Emma Wilson',
      doctorId: 'doc_1',
      doctorName: 'Dr. Emily Carter',
      doctorSpecialty: 'Cardiology',
      date: new Date(Date.now() - 2*86400000).toISOString().split('T')[0],
      diagnosis: 'Type 2 Diabetes & Hyperlipidemia',
      medications: [
        { name: 'Metformin', dose: '500mg', freq: 'Twice daily with meals', dur: '60 days' },
        { name: 'Atorvastatin', dose: '20mg', freq: 'Once nightly', dur: '30 days' }
      ],
      notes: 'Routine fasting sugar check every two weeks.'
    }
  ];

  const labs = [
    {
      id: 'lab_1',
      patientId: 'pat_1',
      patientName: 'Alice Thompson',
      doctorId: 'doc_1',
      doctorName: 'Dr. Emily Carter',
      testName: 'Complete Blood Count (CBC)',
      category: 'Hematology',
      date: todayStr,
      status: 'completed',
      result: 'Normal',
      normalRange: 'Hb: 12-16 g/dL, WBC: 4000-11000',
      unit: 'Standard',
      notes: 'All parameters within normal baseline limits.'
    },
    {
      id: 'lab_2',
      patientId: 'pat_2',
      patientName: 'Bob Martinez',
      doctorId: 'doc_2',
      doctorName: 'Dr. James Patel',
      testName: 'Brain MRI & EEG',
      category: 'Neurology',
      date: todayStr,
      status: 'pending',
      result: 'Awaiting Scan',
      normalRange: 'N/A',
      unit: '',
      notes: 'Scheduled for scan room B at 14:00'
    },
    {
      id: 'lab_3',
      patientId: 'pat_5',
      patientName: 'Emma Wilson',
      doctorId: 'doc_1',
      doctorName: 'Dr. Emily Carter',
      testName: 'HbA1c & Fasting Glucose',
      category: 'Biochemistry',
      date: new Date(Date.now() - 2*86400000).toISOString().split('T')[0],
      status: 'completed',
      result: 'HbA1c: 7.1%',
      normalRange: '< 5.7%',
      unit: '%',
      notes: 'Mildly elevated, diabetic monitoring advised.'
    }
  ];

  const wardTypes = [
    { ward: 'General Ward A', type: 'General', beds: 8, pricePerDay: 80 },
    { ward: 'General Ward B', type: 'General', beds: 8, pricePerDay: 80 },
    { ward: 'ICU', type: 'ICU', beds: 4, pricePerDay: 500 },
    { ward: 'Private Suite', type: 'Private', beds: 6, pricePerDay: 300 },
    { ward: 'Pediatric Ward', type: 'Pediatric', beds: 6, pricePerDay: 120 },
    { ward: 'Maternity Ward', type: 'Maternity', beds: 6, pricePerDay: 200 },
    { ward: 'Surgical Ward', type: 'Surgical', beds: 6, pricePerDay: 150 },
    { ward: 'Emergency Ward', type: 'Emergency', beds: 4, pricePerDay: 400 }
  ];

  const wards = [];
  let bedCounter = 1;
  wardTypes.forEach(w => {
    for (let b = 1; b <= w.beds; b++) {
      const isOccupied = (b === 1 || b === 3) && ['General Ward A', 'ICU', 'Private Suite'].includes(w.ward);
      const pat = isOccupied ? patients[bedCounter % patients.length] : null;
      wards.push({
        id: `ward_${bedCounter}`,
        ward: w.ward,
        type: w.type,
        roomNo: `${w.ward.replace(/\s+/g,'').substring(0,3).toUpperCase()}-${String(b).padStart(3,'0')}`,
        bedNo: b,
        pricePerDay: w.pricePerDay,
        status: isOccupied ? 'occupied' : 'available',
        patientId: pat ? pat.id : null,
        patientName: pat ? pat.name : null,
        admittedDate: isOccupied ? new Date(Date.now() - 3*86400000).toISOString().split('T')[0] : null
      });
      bedCounter++;
    }
  });

  const billing = [
    {
      id: 'inv_101',
      patientId: 'pat_5',
      patientName: 'Emma Wilson',
      doctorId: 'doc_1',
      doctorName: 'Dr. Emily Carter',
      appointmentId: 'apt_5',
      date: new Date(Date.now() - 2*86400000).toISOString().split('T')[0],
      items: [
        { desc: 'Consultation – Cardiology', amount: 150 },
        { desc: 'HbA1c & Fasting Glucose Lab', amount: 85 }
      ],
      subtotal: 235,
      tax: 18.80,
      total: 253.80,
      status: 'paid',
      paymentMethod: 'Insurance',
      paidAt: new Date(Date.now() - 2*86400000).toISOString()
    },
    {
      id: 'inv_102',
      patientId: 'pat_6',
      patientName: 'Frank Davis',
      doctorId: 'doc_6',
      doctorName: 'Dr. William Foster',
      appointmentId: 'apt_6',
      date: new Date(Date.now() - 4*86400000).toISOString().split('T')[0],
      items: [
        { desc: 'Pre-op Surgical Consultation', amount: 250 }
      ],
      subtotal: 250,
      tax: 20.00,
      total: 270.00,
      status: 'paid',
      paymentMethod: 'Card',
      paidAt: new Date(Date.now() - 4*86400000).toISOString()
    },
    {
      id: 'inv_103',
      patientId: 'pat_1',
      patientName: 'Alice Thompson',
      doctorId: 'doc_1',
      doctorName: 'Dr. Emily Carter',
      appointmentId: 'apt_1',
      date: todayStr,
      items: [
        { desc: 'Cardiac Follow-up Consultation', amount: 150 },
        { desc: 'CBC Hematology Panel', amount: 65 }
      ],
      subtotal: 215,
      tax: 17.20,
      total: 232.20,
      status: 'pending',
      paymentMethod: null,
      paidAt: null
    }
  ];

  const activity = [
    { id: 'act_1', type: 'patient', msg: 'New patient Alice Thompson registered', time: new Date(Date.now() - 3600000).toISOString() },
    { id: 'act_2', type: 'appointment', msg: 'Appointment confirmed for Bob Martinez with Dr. James Patel', time: new Date(Date.now() - 7200000).toISOString() },
    { id: 'act_3', type: 'billing', msg: 'Invoice #inv_101 marked as paid via Insurance', time: new Date(Date.now() - 10800000).toISOString() },
    { id: 'act_4', type: 'lab', msg: 'Lab results completed for Alice Thompson (CBC)', time: new Date(Date.now() - 14400000).toISOString() }
  ];

  const ai_reports = [];

  return {
    users,
    settings,
    doctors,
    patients,
    appointments,
    prescriptions,
    labs,
    wards,
    billing,
    activity,
    ai_reports
  };
}

module.exports = { generateSeedData };

