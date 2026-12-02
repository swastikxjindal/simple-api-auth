import { randomBytes, scrypt } from 'node:crypto';
import { promisify } from 'node:util';
import { HttpError } from '../http.js';

const deriveKey = promisify(scrypt);

function credentials(body) {
  const email = body?.email;
  const password = body?.password;
  if (typeof email !== 'string' || email.trim().length > 254 ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
    throw new HttpError(400, 'Enter a valid email address.');
  }
  if (typeof password !== 'string' || !password.length || Buffer.byteLength(password) > 1024) {
    throw new HttpError(400, 'Password is required and must be at most 1024 bytes.');
  }
  return { email: email.trim().toLowerCase(), password };
}

export async function signup(store, body) {
  const { email, password } = credentials(body);
  if ([...password].length < 12) throw new HttpError(400, 'Use at least 12 characters for the password.');
  const salt = randomBytes(16).toString('hex');
  const hash = await deriveKey(password, salt, 64);
  const user = store.createUser(email, salt, hash.toString('hex'));
  if (!user) throw new HttpError(409, 'An account with this email already exists.');
  return { user };
}
