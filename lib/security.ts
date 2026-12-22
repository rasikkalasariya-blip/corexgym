import { createHash, randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';

const derive = promisify(scrypt);
export const token = () => randomBytes(32).toString('base64url');
export const tokenHash = (value: string) => createHash('sha256').update(value).digest('hex');

export async function hashPassword(password: string) {
  const salt = randomBytes(16).toString('hex');
  const secret = await derive(password, salt, 64) as Buffer;
  return salt + ':' + secret.toString('hex');
}

export async function verifyPassword(password: string, stored: string) {
  const [salt, expected] = stored.split(':');
  const candidate = await derive(password, salt, 64) as Buffer;
  return timingSafeEqual(candidate, Buffer.from(expected, 'hex'));
}

