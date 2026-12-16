import { createServer } from "node:http";
import { randomUUID } from "node:crypto";
import { readConfig } from "./config.mjs";
import { openDatabase } from "./database.mjs";
import { createSettingsRepository } from "./repositories/settings-repository.mjs";
import { createBotRepository } from "./repositories/bot-repository.mjs";

const MAX_BODY_BYTES = 64 * 1024;
const ID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function send(response, status, value = undefined) {
  response.writeHead(status, {
    "content-type": "application/json; charset=utf-8",
    "cache-control": "no-store"
  });
  response.end(value === undefined ? "" : JSON.stringify(value));
}

async function readJson(request) {
  const declared = Number(request.headers["content-length"] ?? 0);
  if (declared > MAX_BODY_BYTES) {
    const error = new Error("Request body is too large");
    error.status = 413;
    throw error;
  }
  let raw = "";
  let size = 0;
  for await (const chunk of request) {
    size += Buffer.byteLength(chunk);
    if (size > MAX_BODY_BYTES) {
      const error = new Error("Request body is too large");
      error.status = 413;
      throw error;
    }
    raw += chunk.toString("utf8");
  }
  if (!raw) return {};
  try {
    const value = JSON.parse(raw);
    if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error("JSON body must be an object");
    return value;
  } catch (cause) {
    const error = new Error("Request body must be a valid JSON object");
    error.status = 400;
    error.cause = cause;
    throw error;
  }
}

export function createAppServer(config = readConfig()) {
  const store = openDatabase(config.databasePath);
  const settings = createSettingsRepository(store.db);
  const bots = createBotRepository(store.db);

  const server = createServer(async (request, response) => {
    try {
      const url = new URL(request.url ?? "/", "http://127.0.0.1");
      if (request.method === "GET" && url.pathname === "/api/health") {
        send(response, 200, { ok: true, app: config.appName, version: config.version, mode: "local-foundation" });
        return;
      }
      if (url.pathname === "/api/settings") {
        if (request.method === "GET") { send(response, 200, settings.getAll()); return; }
        if (request.method === "PUT") {
          const body = await readJson(request);
          settings.setMany(body);
          send(response, 200, settings.getAll());
          return;
        }
      }
      if (url.pathname === "/api/bots") {
        if (request.method === "GET") { send(response, 200, { items: bots.list() }); return; }
        if (request.method === "POST") {
          const body = await readJson(request);
          send(response, 201, bots.create(body));
          return;
        }
      }
      const match = url.pathname.match(/^\/api\/bots\/([^/]+)$/);
      if (match) {
        let id;
        try { id = decodeURIComponent(match[1]); } catch { send(response, 400, { error: "invalid_id" }); return; }
        if (!ID_PATTERN.test(id)) { send(response, 400, { error: "invalid_id" }); return; }
        if (request.method === "GET") {
          const bot = bots.getById(id);
          send(response, bot ? 200 : 404, bot ?? { error: "not_found" });
          return;
        }
        if (request.method === "PATCH") {
          const body = await readJson(request);
          const bot = bots.update(id, body);
          send(response, bot ? 200 : 404, bot ?? { error: "not_found" });
          return;
        }
        if (request.method === "DELETE") {
          const deleted = bots.delete(id);
          send(response, deleted ? 204 : 404, deleted ? undefined : { error: "not_found" });
          return;
        }
      }
      send(response, 404, { error: "not_found" });
    } catch (error) {
      const status = error.status ?? 400;
      const message = status === 413 ? "payload_too_large" : "invalid_request";
      send(response, status, { error: message, message: error.message });
    }
  });
  server.once("close", () => store.close());
  return server;
}

if (process.argv[1] && import.meta.url === new URL(process.argv[1], "file:").href) {
  const config = readConfig();
  const server = createAppServer(config);
  server.listen(config.port, config.host, () => {
    console.log(`[${config.appName}] listening on http://${config.host}:${config.port}`);
  });
  const shutdown = () => server.close(() => process.exit(0));
  process.once("SIGINT", shutdown);
  process.once("SIGTERM", shutdown);
}
