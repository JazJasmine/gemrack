import Database from "better-sqlite3";
import fs from "fs";
import path from "path";

let db: Database.Database | null = null;

export function getAppDataDir(userDataPath: string) {
  return path.join(userDataPath, "gemrack");
}
export function getThumbsDir(userDataPath: string) {
  return path.join(getAppDataDir(userDataPath), "thumbs");
}
export function getDbPath(userDataPath: string) {
  return path.join(getAppDataDir(userDataPath), "gemrack.db");
}

export function initDb(userDataPath: string) {
  const baseDir = getAppDataDir(userDataPath);
  const thumbsDir = getThumbsDir(userDataPath);

  fs.mkdirSync(baseDir, { recursive: true });
  fs.mkdirSync(thumbsDir, { recursive: true });

  const dbPath = getDbPath(userDataPath);
  db = new Database(dbPath);
  db.pragma("foreign_keys = ON");
  db.pragma("journal_mode = WAL");

  // Inline schema (so packaging is easy)
  db.exec(`
    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS assets (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      type TEXT NOT NULL,
      tagsJson TEXT NOT NULL DEFAULT '[]',
      notes TEXT,
      nasZipRelPath TEXT NOT NULL,
      nasZipSizeBytes INTEGER NOT NULL DEFAULT 0,
      nasZipSha256 TEXT,
      thumbLocalPath TEXT,
      createdAt INTEGER NOT NULL,
      updatedAt INTEGER NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_assets_type ON assets(type);
  `);

  return { dbPath, thumbsDir };
}

export function getDb() {
  if (!db) throw new Error("DB not initialized. Call initDb() first.");
  return db;
}

export function getSetting(key: string) {
  const row = getDb().prepare("SELECT value FROM settings WHERE key = ?").get(key) as any;
  return row?.value ?? null;
}

export function setSetting(key: string, value: string) {
  getDb()
    .prepare("INSERT INTO settings(key,value) VALUES(?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value")
    .run(key, value);
}
