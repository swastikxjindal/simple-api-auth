import { createHash, randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import { HttpError } from '../http.js';

const deriveKey = promisify(scrypt);
const dummySalt = randomBytes(16).toString('hex');
const dummyHash = Buffer.alloc(64);
const tokenDigest = token => createHash('sha256').update(token).digest('hex');
const sessionSeconds = 3600;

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

export async function login(store, body) {
  const { email, password } = credentials(body);
  const user = store.userByEmail(email);
  const hash = await deriveKey(password, user?.salt ?? dummySalt, 64);
  const expected = user ? Buffer.from(user.password_hash, 'hex') : dummyHash;
  if (!timingSafeEqual(hash, expected) || !user) {
    throw new HttpError(401, 'Invalid email or password.');
  }

  const token = randomBytes(32).toString('hex');
  const now = Date.now();
  store.saveSession(tokenDigest(token), user.id, now + sessionSeconds * 1000, now);
  return { accessToken: token, tokenType: 'Bearer', expiresIn: sessionSeconds };
}

export function currentUser(store, authorization = '') {
  const token = /^Bearer ([\da-f]{64})$/i.exec(authorization)?.[1];
  const user = token && store.sessionOwner(tokenDigest(token), Date.now());
  if (!user) throw new HttpError(401, 'A valid bearer token is required.');
  return { user };
}
