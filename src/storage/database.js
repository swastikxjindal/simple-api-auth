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
  `);
  const insert = db.prepare(`INSERT INTO users (email, salt, password_hash)
    VALUES (?, ?, ?) ON CONFLICT(email) DO NOTHING RETURNING id, email`);

  return {
    createUser: (email, salt, hash) => insert.get(email, salt, hash),
    close: () => db.close(),
  };
}
