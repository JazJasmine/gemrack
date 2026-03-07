import Database from 'better-sqlite3';
import fs from 'fs';
import { DB_PATH, SCHEMA_PATH } from './config';

let db: Database.Database | null = null;

declare global {
  // Reuse DB across hot reloads in dev
  // eslint-disable-next-line no-var
  var __gemrackDb: Database.Database | undefined;
  // eslint-disable-next-line no-var
  var __gemrackSchemaReady: boolean | undefined;
}

const _connect = (): Database.Database => {
  const db = new Database(DB_PATH);

  // These pragmas are safe to call repeatedly
  db.pragma('foreign_keys = ON');
  db.pragma('journal_mode = WAL');

  return db;
};

export const connect = (): Database.Database => {
  if (global.__gemrackDb) return global.__gemrackDb;

  const db = _connect();
  global.__gemrackDb = db;

  return db;
};

export const init = (): void => {
  if (global.__gemrackSchemaReady) return;

  const db = connect();

  const schemaSql = fs.readFileSync(SCHEMA_PATH, 'utf-8');
  db.exec(schemaSql);

  global.__gemrackSchemaReady = true;
};
