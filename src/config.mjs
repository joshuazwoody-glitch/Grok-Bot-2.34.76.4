const DEFAULT_PORT = 4317;

export function readConfig(env = process.env) {
  const rawPort = env.PORT ?? String(DEFAULT_PORT);
  const port = Number(rawPort);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error("PORT must be an integer between 1 and 65535");
  }

  return Object.freeze({
    host: env.HOST ?? "127.0.0.1",
    port,
    appName: "Grok-Bot",
    version: "0.1.0",
  });
}
