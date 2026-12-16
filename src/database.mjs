import { DatabaseSync } from "node:sqlite";
import { mkdir } from "node:fs/promises";
import { dirname, resolve } from "node:path";

export const CURRENT_SCHEMA_VERSION = 1;

export function openDatabase(databasePath = resolve(process.cwd(), "data", "grokbot.sqlite")) {
  if (databasePath !== ":memory:") {
    // The synchronous SQLite driver opens the file after its parent directory exists.
    // Callers should use openDatabaseAsync when the directory may not exist.
    const absolute = resolve(databasePath);
    const db = new DatabaseSync(absolute);
    configure(db);
    migrate(db);
    return { db, close: () => db.close() };
  }
  const db = new DatabaseSync(":memory:");
  configure(db);
  migrate(db);
  return { db, close: () => db.close() };
}

export async function openDatabaseAsync(databasePath = resolve(process.cwd(), "data", "grokbot.sqlite")) {
  if (databasePath !== ":memory:") await mkdir(dirname(resolve(databasePath)), { recursive: true });
  return openDatabase(databasePath);
}

function configure(db) {
  db.exec("PRAGMA foreign_keys = ON");
  db.exec("PRAGMA busy_timeout = 5000");
  db.exec("PRAGMA journal_mode = WAL");
}

function migrate(db) {
  db.exec(`CREATE TABLE IF NOT EXISTS schema_migrations (
    version INTEGER PRIMARY KEY,
    applied_at TEXT NOT NULL
  )`);
  const current = db.prepare("PRAGMA user_version").get().user_version;
  if (current > CURRENT_SCHEMA_VERSION) {
    throw new Error(`Database schema version ${current} is newer than supported version ${CURRENT_SCHEMA_VERSION}`);
  }
  if (current < 1) {
    db.exec("BEGIN IMMEDIATE");
    try {
      db.exec(`CREATE TABLE settings (
        key TEXT PRIMARY KEY,
        value_json TEXT NOT NULL,
        updated_at TEXT NOT NULL
      )`);
      db.exec(`CREATE TABLE bots (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        description TEXT NOT NULL DEFAULT '',
        role TEXT NOT NULL DEFAULT 'Assistant',
        system_instructions TEXT NOT NULL DEFAULT '',
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      )`);
      db.prepare("INSERT INTO schema_migrations (version, applied_at) VALUES (?, ?)").run(1, new Date().toISOString());
      db.exec("PRAGMA user_version = 1");
      db.exec("COMMIT");
    } catch (error) {
      db.exec("ROLLBACK");
      throw error;
    }
  }
}
