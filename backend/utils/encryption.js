const crypto = require('crypto');

const ALGORITHM = 'aes-256-cbc';

function getKey() {
  const key = process.env.CHATBOT_ENCRYPTION_KEY || process.env.JWT_SECRET;
  if (!key) return null;
  // ensure 32 bytes
  return crypto.createHash('sha256').update(String(key)).digest();
}

function encryptText(plain) {
  const key = getKey();
  if (!key) {
    // no key configured - return plaintext marker
    return { iv: null, data: Buffer.from(String(plain)).toString('base64'), plain: true };
  }

  const iv = crypto.randomBytes(16);
  const cipher = crypto.createCipheriv(ALGORITHM, key, iv);
  const encrypted = Buffer.concat([cipher.update(String(plain), 'utf8'), cipher.final()]);
  return { iv: iv.toString('hex'), data: encrypted.toString('hex'), plain: false };
}

function decryptText(record) {
  if (!record) return null;
  const key = getKey();
  if (!key) {
    // if stored as base64 plaintext, return it
    if (record.plain && record.data) return Buffer.from(record.data, 'base64').toString('utf8');
    return null;
  }

  if (!record.iv || !record.data) return null;
  try {
    const iv = Buffer.from(record.iv, 'hex');
    const encrypted = Buffer.from(record.data, 'hex');
    const decipher = crypto.createDecipheriv(ALGORITHM, key, iv);
    const decrypted = Buffer.concat([decipher.update(encrypted), decipher.final()]);
    return decrypted.toString('utf8');
  } catch (e) {
    console.error('decryptText error:', e.message);
    return null;
  }
}

module.exports = { encryptText, decryptText };