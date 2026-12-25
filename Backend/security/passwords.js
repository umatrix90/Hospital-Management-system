const crypto = require('crypto');

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return `scrypt$${salt}$${hash}`;
}

function verifyPassword(password, stored) {
  if (typeof stored !== 'string') return { valid: false, needsUpgrade: false };
  if (!stored.startsWith('scrypt$')) {
    const supplied = Buffer.from(String(password));
    const saved = Buffer.from(stored);
    const valid = supplied.length === saved.length && crypto.timingSafeEqual(supplied, saved);
    return { valid, needsUpgrade: valid };
  }
  const [, salt, hash] = stored.split('$');
  if (!salt || !hash || !/^[a-f0-9]+$/i.test(hash)) return { valid: false, needsUpgrade: false };
  const supplied = crypto.scryptSync(password, salt, hash.length / 2);
  const saved = Buffer.from(hash, 'hex');
  return { valid: supplied.length === saved.length && crypto.timingSafeEqual(supplied, saved), needsUpgrade: false };
}

module.exports = { hashPassword, verifyPassword };
