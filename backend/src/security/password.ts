import { randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';

export interface PasswordHash {
  salt: string;
  derivedKeyHex: string;
}

const KEY_LENGTH = 32;

/**
 * Oda şifresini oda başına rastgele salt ile scrypt kullanarak özetler.
 * Düz metin şifre bellekte tutulmaz ve istemcilere asla gönderilmez.
 */
export function hashRoomPassword(password: string): PasswordHash {
  const salt = randomBytes(16).toString('hex');
  const derivedKey = scryptSync(password, salt, KEY_LENGTH, { N: 1024, r: 8, p: 1 });
  return {
    salt,
    derivedKeyHex: derivedKey.toString('hex'),
  };
}

/**
 * Sabit zamanlı şifre doğrulaması.
 */
export function verifyRoomPassword(
  candidate: string | undefined,
  stored: PasswordHash
): boolean {
  if (typeof candidate !== 'string' || candidate.length === 0) {
    return false;
  }
  const candidateKey = scryptSync(candidate, stored.salt, KEY_LENGTH, {
    N: 1024,
    r: 8,
    p: 1,
  });
  const storedKey = Buffer.from(stored.derivedKeyHex, 'hex');
  if (candidateKey.length !== storedKey.length) {
    return false;
  }
  return timingSafeEqual(candidateKey, storedKey);
}
