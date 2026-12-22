import { randomUUID } from 'node:crypto';
import { createInterface } from 'node:readline/promises';
import { Writable } from 'node:stream';
import { db } from '../lib/database.ts';
import { hashPassword } from '../lib/security.ts';

const [, , email, role = 'member', ...parts] = process.argv;
if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !['member', 'admin'].includes(role)) {
  console.error('Usage: npm run member:add -- email@example.com member "Full Name"');
  process.exitCode = 1;
} else {
  const output = new Writable({ write(_chunk, _encoding, callback) { callback(); } });
  const prompt = createInterface({ input: process.stdin, output, terminal: true });
  try {
    process.stdout.write('Password (input is hidden): ');
    const password = await prompt.question('');
    process.stdout.write('\n');
    if (password.length < 12 || password.length > 128) throw new Error('Use a password between 12 and 128 characters.');
    const name = parts.join(' ').trim() || email.split('@')[0];
    const hash = await hashPassword(password);
    db().prepare('INSERT INTO users (id,email,name,password,role) VALUES (?,?,?,?,?)')
      .run(randomUUID(), email.toLowerCase(), name, hash, role);
    console.log('Account created.');
  } catch (error) {
    console.error(error.code === 'ERR_SQLITE_ERROR' ? 'The account could not be added. Check whether the email already exists.' : error.message);
    process.exitCode = 1;
  } finally {
    prompt.close();
  }
}

