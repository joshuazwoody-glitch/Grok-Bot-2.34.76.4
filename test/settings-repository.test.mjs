import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { openDatabase } from "../src/database.mjs";
import { createSettingsRepository } from "../src/repositories/settings-repository.mjs";

test("returns defaults and persists allowlisted settings", async (t) => {
  const dir = await mkdtemp(join(tmpdir(), "grokbot-settings-"));
  t.after(() => rm(dir, { recursive: true, force: true }));
  const file = join(dir, "app.sqlite");
  let handle = openDatabase(file);
  let repo = createSettingsRepository(handle.db);
  assert.equal(repo.getAll().theme, "system");
  assert.equal(repo.set("theme", "dark").value, "dark");
  handle.close();
  handle = openDatabase(file);
  repo = createSettingsRepository(handle.db);
  assert.equal(repo.getAll().theme, "dark");
  handle.close();
});

test("rejects credentials and unknown setting keys", async (t) => {
  const dir = await mkdtemp(join(tmpdir(), "grokbot-settings-"));
  t.after(() => rm(dir, { recursive: true, force: true }));
  const handle = openDatabase(join(dir, "app.sqlite"));
  const repo = createSettingsRepository(handle.db);
  assert.throws(() => repo.set("apiKey", "secret"), /not allowed/);
  assert.throws(() => repo.set("unknownSetting", true), /not allowed/);
  handle.close();
});
