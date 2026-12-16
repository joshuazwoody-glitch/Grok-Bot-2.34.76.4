import { DatabaseSync } from "node:sqlite";
import { mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";

export const CURRENT_SCHEMA_VERSION = 2;

export function openDatabase(databasePath = resolve(process.cwd(), "data", "grokbot.sqlite")) {
  if (databasePath !== ":memory:") {
    const absolute = resolve(databasePath);
    mkdirSync(dirname(absolute), { recursive: true });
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
  if (current < 2) {
    db.exec("BEGIN IMMEDIATE");
    try {
      db.exec(`CREATE TABLE tasks (
        id TEXT PRIMARY KEY,
        bot_id TEXT REFERENCES bots(id) ON DELETE SET NULL,
        parent_task_id TEXT REFERENCES tasks(id) ON DELETE SET NULL,
        title TEXT NOT NULL,
        description TEXT NOT NULL DEFAULT '',
        input_json TEXT NOT NULL DEFAULT '{}',
        status TEXT NOT NULL CHECK (status IN ('queued','running','completed','failed','cancelled')),
        priority INTEGER NOT NULL DEFAULT 5 CHECK (priority BETWEEN 0 AND 10),
        attempts INTEGER NOT NULL DEFAULT 0 CHECK (attempts >= 0),
        max_attempts INTEGER NOT NULL DEFAULT 3 CHECK (max_attempts BETWEEN 1 AND 10),
        lease_owner TEXT,
        lease_expires_at TEXT,
        heartbeat_at TEXT,
        result_json TEXT,
        error_text TEXT,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        started_at TEXT,
        completed_at TEXT
      )`);
      db.exec("CREATE INDEX tasks_queue_idx ON tasks(status, priority DESC, created_at ASC)");
      db.exec("CREATE INDEX tasks_bot_idx ON tasks(bot_id, created_at DESC)");
      db.prepare("INSERT INTO schema_migrations (version, applied_at) VALUES (?, ?)").run(2, new Date().toISOString());
      db.exec("PRAGMA user_version = 2");
      db.exec("COMMIT");
    } catch (error) {
      db.exec("ROLLBACK");
      throw error;
    }
  }
}
