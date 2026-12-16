import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createAppServer } from "../src/server.mjs";

async function start(t) {
  const dir = await mkdtemp(join(tmpdir(), "grokbot-api-"));
  t.after(() => rm(dir, { recursive: true, force: true }));
  const config = { host: "127.0.0.1", port: 0, appName: "Grok-Bot", version: "test", databasePath: join(dir, "app.sqlite") };
  const server = createAppServer(config);
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  t.after(() => new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve())));
  return { base: `http://127.0.0.1:${server.address().port}`, config };
}

test("creates, reads, updates and deletes a Bot profile over HTTP", async (t) => {
  const { base } = await start(t);
  let response = await fetch(base + "/api/bots", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ name: "Quinn", role: "Coordinator", description: "Main coordinator" }) });
  assert.equal(response.status, 201);
  const created = await response.json();
  assert.equal(created.name, "Quinn");
  assert.equal(created.role, "Coordinator");
  response = await fetch(base + "/api/bots/" + created.id);
  assert.equal(response.status, 200);
  assert.equal((await response.json()).id, created.id);
  response = await fetch(base + "/api/bots/" + created.id, { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify({ description: "Updated" }) });
  assert.equal(response.status, 200);
  const updated = await response.json();
  assert.equal(updated.description, "Updated");
  assert.equal(updated.createdAt, created.createdAt);
  response = await fetch(base + "/api/bots");
  assert.equal((await response.json()).items.length, 1);
  response = await fetch(base + "/api/bots/" + created.id, { method: "DELETE" });
  assert.equal(response.status, 204);
  response = await fetch(base + "/api/bots/" + created.id);
  assert.equal(response.status, 404);
});

test("validates malformed, oversized and invalid Bot payloads safely", async (t) => {
  const { base } = await start(t);
  let response = await fetch(base + "/api/bots", { method: "POST", headers: { "content-type": "application/json" }, body: "{" });
  assert.equal(response.status, 400);
  response = await fetch(base + "/api/bots", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ name: "" }) });
  assert.equal(response.status, 400);
  response = await fetch(base + "/api/bots", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ name: "x".repeat(70000) }) });
  assert.equal(response.status, 413);
  response = await fetch(base + "/api/bots/not-a-valid-id");
  assert.equal(response.status, 400);
});

test("settings API persists allowlisted values and refuses secrets", async (t) => {
  const { base } = await start(t);
  let response = await fetch(base + "/api/settings");
  assert.equal(response.status, 200);
  assert.equal((await response.json()).theme, "system");
  response = await fetch(base + "/api/settings", { method: "PUT", headers: { "content-type": "application/json" }, body: JSON.stringify({ theme: "dark" }) });
  assert.equal(response.status, 200);
  response = await fetch(base + "/api/settings", { method: "PUT", headers: { "content-type": "application/json" }, body: JSON.stringify({ apiKey: "secret" }) });
  assert.equal(response.status, 400);
  response = await fetch(base + "/api/settings");
  assert.equal((await response.json()).theme, "dark");
});

test("Bot profiles survive a real HTTP server restart", async (t) => {
  const dir = await mkdtemp(join(tmpdir(), "grokbot-restart-"));
  t.after(() => rm(dir, { recursive: true, force: true }));
  const config = { host: "127.0.0.1", port: 0, appName: "Grok-Bot", version: "test", databasePath: join(dir, "restart.sqlite") };
  const first = createAppServer(config);
  await new Promise((resolve) => first.listen(0, "127.0.0.1", resolve));
  const firstBase = `http://127.0.0.1:${first.address().port}`;
  const createdResponse = await fetch(firstBase + "/api/bots", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ name: "Persistent worker" }) });
  assert.equal(createdResponse.status, 201);
  const created = await createdResponse.json();
  await new Promise((resolve, reject) => first.close((error) => error ? reject(error) : resolve()));

  const second = createAppServer(config);
  await new Promise((resolve) => second.listen(0, "127.0.0.1", resolve));
  t.after(() => new Promise((resolve, reject) => second.close((error) => error ? reject(error) : resolve())));
  const secondBase = `http://127.0.0.1:${second.address().port}`;
  const response = await fetch(secondBase + "/api/bots/" + created.id);
  assert.equal(response.status, 200);
  assert.equal((await response.json()).name, "Persistent worker");
});
