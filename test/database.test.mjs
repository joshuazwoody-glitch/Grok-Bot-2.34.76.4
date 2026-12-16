import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { openDatabase } from "../src/database.mjs";

test("creates schema version 1 and records the migration once", async (t) => {
  const dir = await mkdtemp(join(tmpdir(), "grokbot-db-"));
  t.after(() => rm(dir, { recursive: true, force: true }));
  const file = join(dir, "app.sqlite");
  const first = openDatabase(file);
  assert.equal(first.db.prepare("PRAGMA user_version").get().user_version, 1);
  assert.equal(first.db.prepare("SELECT COUNT(*) AS count FROM schema_migrations").get().count, 1);
  first.close();
  const second = openDatabase(file);
  assert.equal(second.db.prepare("SELECT COUNT(*) AS count FROM schema_migrations").get().count, 1);
  second.close();
});

test("uses a real file-backed database that survives close and reopen", async (t) => {
  const dir = await mkdtemp(join(tmpdir(), "grokbot-db-"));
  t.after(() => rm(dir, { recursive: true, force: true }));
  const file = join(dir, "persistent.sqlite");
  const first = openDatabase(file);
  first.db.prepare("INSERT INTO settings (key, value_json, updated_at) VALUES (?, ?, ?)").run("theme", '"dark"', "2026-12-16T00:00:00.000Z");
  first.close();
  const second = openDatabase(file);
  assert.equal(second.db.prepare("SELECT value_json FROM settings WHERE key = ?").get("theme").value_json, '"dark"');
  second.close();
});
