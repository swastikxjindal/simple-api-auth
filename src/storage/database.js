import { DatabaseSync } from 'node:sqlite';
import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';

export function openStore(filename) {
  if (filename !== ':memory:') mkdirSync(dirname(filename), { recursive: true, mode: 0o700 });
  const db = new DatabaseSync(filename);
  db.exec(`
    PRAGMA foreign_keys = ON;
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY,
      email TEXT NOT NULL UNIQUE,
      salt TEXT NOT NULL,
      password_hash TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS sessions (
      digest TEXT PRIMARY KEY,
      user_id INTEGER NOT NULL REFERENCES users(id),
      expires_at INTEGER NOT NULL
    );
    CREATE INDEX IF NOT EXISTS sessions_expiry ON sessions(expires_at);
  `);
  const insert = db.prepare(`INSERT INTO users (email, salt, password_hash)
    VALUES (?, ?, ?) ON CONFLICT(email) DO NOTHING RETURNING id, email`);
  const find = db.prepare('SELECT * FROM users WHERE email = ?');
  const expire = db.prepare('DELETE FROM sessions WHERE expires_at <= ?');
  const session = db.prepare('INSERT INTO sessions (digest, user_id, expires_at) VALUES (?, ?, ?)');
  const owner = db.prepare(`SELECT users.id, users.email FROM sessions
    JOIN users ON users.id = sessions.user_id WHERE digest = ? AND expires_at > ?`);

  return {
    createUser: (email, salt, hash) => insert.get(email, salt, hash),
    userByEmail: email => find.get(email),
    saveSession(digest, userId, expiresAt, now) {
      expire.run(now);
      session.run(digest, userId, expiresAt);
    },
    sessionOwner: (digest, now) => owner.get(digest, now),
    close: () => db.close(),
  };
}
