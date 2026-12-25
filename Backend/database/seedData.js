// Fresh installations and resets start without demo records.
function generateSeedData() {
  return Object.fromEntries(['users', 'settings', 'patients', 'doctors', 'appointments', 'prescriptions', 'labs', 'wards', 'billing', 'activity', 'ai_reports'].map(name => [name, []]));
}
module.exports = { generateSeedData };
