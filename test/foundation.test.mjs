import test from "node:test";
import assert from "node:assert/strict";
import { createAppServer } from "../src/server.mjs";
import { readConfig } from "../src/config.mjs";

test("health endpoint reports a real running server and version", async (t) => {
  const server = createAppServer({ host: "127.0.0.1", port: 0, appName: "Grok-Bot", version: "test", databasePath: ":memory:" });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  t.after(() => new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve())));

  const address = server.address();
  assert.ok(address && typeof address === "object");
  const response = await fetch(`http://127.0.0.1:${address.port}/api/health`);
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), {
    ok: true,
    app: "Grok-Bot",
    version: "test",
    mode: "local-foundation",
  });
});

test("unknown routes return JSON 404", async (t) => {
  const server = createAppServer({ host: "127.0.0.1", port: 0, appName: "Grok-Bot", version: "test" });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  t.after(() => new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve())));

  const address = server.address();
  const response = await fetch(`http://127.0.0.1:${address.port}/missing`);
  assert.equal(response.status, 404);
  assert.deepEqual(await response.json(), { error: "not_found" });
});

test("configuration rejects invalid ports", () => {
  assert.throws(() => readConfig({ PORT: "70000" }), /PORT must be an integer/);
  assert.throws(() => readConfig({ PORT: "abc" }), /PORT must be an integer/);
});

test("configuration binds to loopback by default", () => {
  assert.equal(readConfig({}).host, "127.0.0.1");
});
