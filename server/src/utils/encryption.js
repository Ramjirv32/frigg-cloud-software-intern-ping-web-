const crypto = require('crypto');
const env = require('../config/env');
const AppError = require('./AppError');

const ALGORITHM = 'aes-256-gcm';
const IV_LENGTH = 12;

function getKey() {
  const hex = env.encryptionKey || '';
  if (!/^[0-9a-fA-F]{64}$/.test(hex)) {
    throw new AppError(
      500,
      'ENCRYPTION_KEY_INVALID',
      'ENCRYPTION_KEY is missing or invalid: set a 64-character hex key (32 bytes), e.g. openssl rand -hex 32'
    );
  }
  return Buffer.from(hex, 'hex');
}

function encrypt(plaintext) {
  const key = getKey();
  const iv = crypto.randomBytes(IV_LENGTH);
  const cipher = crypto.createCipheriv(ALGORITHM, key, iv);
  const encrypted = Buffer.concat([cipher.update(String(plaintext), 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return [iv, tag, encrypted].map((part) => part.toString('base64')).join('.');
}

function decrypt(payload) {
  const key = getKey();
  const parts = String(payload).split('.');
  if (parts.length !== 3) {
    throw new AppError(500, 'DECRYPTION_FAILED', 'Stored encrypted value is malformed');
  }
  try {
    const [iv, tag, encrypted] = parts.map((part) => Buffer.from(part, 'base64'));
    const decipher = crypto.createDecipheriv(ALGORITHM, key, iv);
    decipher.setAuthTag(tag);
    return Buffer.concat([decipher.update(encrypted), decipher.final()]).toString('utf8');
  } catch {
    throw new AppError(500, 'DECRYPTION_FAILED', 'Stored encrypted value could not be decrypted');
  }
}

module.exports = { encrypt, decrypt };
