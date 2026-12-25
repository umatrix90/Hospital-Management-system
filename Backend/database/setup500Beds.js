// One-time 500-bed setup. Existing beds and admissions are never modified.
const crypto = require('crypto');
const mysql = require('mysql2/promise');
const config = require('../config/config');
const { bedCapacity, canonicalBedType } = require('./bedCapacity');
const prefixes = { General: 'GEN', Private: 'PVT', ICU: 'ICU', Emergency: 'EMR', Pediatric: 'PED', Maternity: 'MAT' };
(async () => {
  const db = await mysql.createConnection(config.mysql);
  let locked = false;
  try {
    const [[lock]] = await db.execute('SELECT GET_LOCK(?, 10) AS acquired', ['hms_ward_capacity']);
    if (lock.acquired !== 1) throw new Error('Could not lock bed inventory.');
    locked = true;
    await db.beginTransaction();
    try {
      const [rows] = await db.query('SELECT record FROM wards FOR UPDATE');
      const existing = rows.map(row => typeof row.record === 'string' ? JSON.parse(row.record) : row.record);
      const counts = Object.fromEntries(Object.keys(bedCapacity).map(type => [type, 0]));
      const rooms = new Set();
      for (const bed of existing) {
        const type = canonicalBedType(bed.type);
        if (!type) throw new Error('An existing bed has an unknown ward type. No beds were added.');
        counts[type]++;
        rooms.add(String(bed.roomNo || '').trim().toUpperCase());
      }
      for (const [type, limit] of Object.entries(bedCapacity)) {
        if (counts[type] > limit) throw new Error(`${type} already has more beds than the requested allocation. No beds were added.`);
      }
      let added = 0;
      for (const [type, limit] of Object.entries(bedCapacity)) {
        let number = 1;
        while (counts[type] < limit) {
          let roomNo;
          do { roomNo = `${prefixes[type]}-${String(number++).padStart(3, '0')}`; } while (rooms.has(roomNo));
          rooms.add(roomNo);
          const now = new Date().toISOString();
          const bed = { id: `bed_${crypto.randomUUID()}`, ward: `${type} Ward`, type, roomNo, bedNo: 1, pricePerDay: 0, ratePending: true, status: 'available', patientId: null, patientName: null, admittedDate: null, createdAt: now, updatedAt: now };
          await db.execute('INSERT INTO wards (id, record) VALUES (?, ?)', [bed.id, JSON.stringify(bed)]);
          counts[type]++; added++;
        }
      }
      await db.commit();
      console.log(`Preserved ${existing.length} existing beds; added ${added} beds.`);
      for (const [type, count] of Object.entries(counts)) console.log(`${type}: ${count}`);
    } catch (error) { await db.rollback(); throw error; }
  } finally {
    if (locked) await db.execute('SELECT RELEASE_LOCK(?)', ['hms_ward_capacity']);
    await db.end();
  }
})().catch(error => { console.error('Bed setup failed:', error.message); process.exitCode = 1; });
