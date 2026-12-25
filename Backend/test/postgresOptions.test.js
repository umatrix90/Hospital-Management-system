const test = require('node:test');
const assert = require('node:assert/strict');
const { postgresPoolOptions } = require('../database/postgresOptions');

test('Aiven uses the supplied CA even when the URL contains sslmode', () => {
  const result = postgresPoolOptions({
    connectionString: 'postgres://user:pass@db.aivencloud.com:1234/defaultdb?sslmode=require',
    sslCa: 'CA\\nCERT', max: 5
  });
  assert.equal(result.ssl.ca, 'CA\nCERT');
  assert.equal(result.ssl.rejectUnauthorized, true);
  assert.equal(new URL(result.connectionString).searchParams.has('sslmode'), false);
  assert.equal(result.max, 5);
});

test('Aiven connections require a CA', () => {
  assert.throws(() => postgresPoolOptions({ connectionString: 'postgres://user:pass@db.aivencloud.com/defaultdb' }), /CA certificate/);
});

test('ordinary local PostgreSQL can use its own connection settings', () => {
  const result = postgresPoolOptions({ connectionString: 'postgres://localhost/test' });
  assert.equal(result.ssl, undefined);
});
