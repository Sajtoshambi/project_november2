import fs from 'node:fs';
import path from 'node:path';
import Database from 'better-sqlite3';
import { drizzle } from 'drizzle-orm/better-sqlite3';
import { config } from '../config.js';
import * as schema from './schema.js';

if (config.databaseUrl !== ':memory:') {
  fs.mkdirSync(path.dirname(path.resolve(config.databaseUrl)), { recursive: true });
}

export const sqlite = new Database(config.databaseUrl);
sqlite.pragma('journal_mode = WAL');
// A CASCADE törlésekhez SQLite-ban explicit be kell kapcsolni!
sqlite.pragma('foreign_keys = ON');

export const db = drizzle(sqlite, { schema });
export { schema };
