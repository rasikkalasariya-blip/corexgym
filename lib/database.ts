import { mkdirSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { DatabaseSync } from 'node:sqlite';

declare global {
  var corexDatabase: DatabaseSync | undefined;
}

export function db() {
  if (globalThis.corexDatabase) return globalThis.corexDatabase;
  const path = resolve(/* turbopackIgnore: true */ process.env.DATABASE_PATH || '.data/corexgym.sqlite');
  mkdirSync(dirname(path), { recursive: true });
  const database = new DatabaseSync(path, { timeout: 5000 });
  database.exec('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON; CREATE TABLE IF NOT EXISTS migrations (name TEXT PRIMARY KEY)');
  const directory = resolve('db/migrations');
  database.exec('BEGIN IMMEDIATE');
  try {
    for (const name of readdirSync(directory).filter(file => file.endsWith('.sql')).sort()) {
      if (database.prepare('SELECT 1 FROM migrations WHERE name=?').get(name)) continue;
      database.exec(readFileSync(resolve(directory, name), 'utf8'));
      database.prepare('INSERT INTO migrations VALUES (?)').run(name);
    }
    database.exec('COMMIT');
  } catch (error) {
    database.exec('ROLLBACK');
    database.close();
    throw error;
  }
  globalThis.corexDatabase = database;
  return database;
}

export function transaction<T>(operation: () => T) {
  const database = db();
  database.exec('BEGIN IMMEDIATE');
  try {
    const result = operation();
    database.exec('COMMIT');
    return result;
  } catch (error) {
    database.exec('ROLLBACK');
    throw error;
  }
}

