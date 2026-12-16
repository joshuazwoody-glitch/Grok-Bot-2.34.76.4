import { createServer } from "node:http";
import { readConfig } from "./config.mjs";

export function createAppServer(config = readConfig()) {
  return createServer((request, response) => {
    if (request.method === "GET" && request.url === "/api/health") {
      const body = JSON.stringify({
        ok: true,
        app: config.appName,
        version: config.version,
        mode: "foundation",
      });
      response.writeHead(200, {
        "content-type": "application/json; charset=utf-8",
        "content-length": Buffer.byteLength(body),
        "cache-control": "no-store",
      });
      response.end(body);
      return;
    }

    response.writeHead(404, {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store",
    });
    response.end(JSON.stringify({ error: "not_found" }));
  });
}

if (import.meta.url === new URL(process.argv[1], "file:").href) {
  const config = readConfig();
  const server = createAppServer(config);
  server.listen(config.port, config.host, () => {
    console.log(`[${config.appName}] listening on http://${config.host}:${config.port}`);
  });

  const shutdown = () => server.close(() => process.exit(0));
  process.once("SIGINT", shutdown);
  process.once("SIGTERM", shutdown);
}
