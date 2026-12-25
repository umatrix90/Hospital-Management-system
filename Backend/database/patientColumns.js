// Native patient columns; other record fields remain in the JSON document.
const patientColumns = [
  { column: 'full_name', field: 'name', type: 'VARCHAR(255)' },
  { column: 'date_of_birth', field: 'dob', type: 'DATE' },
  { column: 'gender', field: 'gender', type: 'VARCHAR(32)' },
  { column: 'blood_group', field: 'bloodGroup', type: 'VARCHAR(8)' },
  { column: 'phone', field: 'phone', type: 'VARCHAR(50)' },
  { column: 'email', field: 'email', type: 'VARCHAR(320)' },
  { column: 'address', field: 'address', type: 'TEXT' },
  { column: 'insurance', field: 'insurance', type: 'TEXT' },
  { column: 'status', field: 'status', type: 'VARCHAR(32)' }
];

function patientValues(record) {
  return patientColumns.map(({ field }) => {
    const value = record[field];
    return value === undefined || value === null || (field === 'dob' && value === '') ? null : value;
  });
}

module.exports = { patientColumns, patientValues };
