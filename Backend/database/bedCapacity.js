// Hospital capacity, by ward type. Existing beds count towards these totals.
const bedCapacity = Object.freeze({ General: 250, Private: 100, ICU: 50, Emergency: 40, Pediatric: 30, Maternity: 30 });

function canonicalBedType(value) {
  const normalized = String(value || '').trim().toLowerCase();
  return Object.keys(bedCapacity).find(type => type.toLowerCase() === normalized) || null;
}

module.exports = { bedCapacity, canonicalBedType };
