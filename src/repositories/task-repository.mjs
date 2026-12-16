import { randomUUID } from "node:crypto";

const TASK_STATES = new Set(["queued", "running", "completed", "failed", "cancelled"]);
const MAX_JSON_BYTES = 64 * 1024;

function validateCreate(input) {
  if (!input || typeof input !== "object" || Array.isArray(input)) throw new Error("Task must be a JSON object");
  const allowed = new Set(["botId", "parentTaskId", "title", "description", "input", "priority", "maxAttempts"]);
  for (const key of Object.keys(input)) if (!allowed.has(key)) throw new Error(`Unknown task field '${key}'`);
  if (typeof input.title !== "string" || !input.title.trim()) throw new Error("Task title is required");
  if (input.title.length > 160) throw new Error("Task title is too long");
  const description = input.description ?? "";
  if (typeof description !== "string" || description.length > 8000) throw new Error("Task description must be a string of at most 8000 characters");
  for (const key of ["botId", "parentTaskId"]) {
    if (input[key] !== undefined && input[key] !== null && (typeof input[key] !== "string" || !/^[0-9a-f-]{36}$/i.test(input[key]))) {
      throw new Error(`Invalid ${key}`);
    }
  }
  const priority = input.priority ?? 5;
  if (!Number.isInteger(priority) || priority < 0 || priority > 10) throw new Error("Task priority must be an integer from 0 to 10");
  const maxAttempts = input.maxAttempts ?? 3;
  if (!Number.isInteger(maxAttempts) || maxAttempts < 1 || maxAttempts > 10) throw new Error("maxAttempts must be an integer from 1 to 10");
  const taskInput = input.input ?? {};
  if (!taskInput || typeof taskInput !== "object" || Array.isArray(taskInput)) throw new Error("Task input must be a JSON object");
  const inputJson = JSON.stringify(taskInput);
  if (Buffer.byteLength(inputJson) > MAX_JSON_BYTES) throw new Error("Task input is too large");
  return { botId: input.botId ?? null, parentTaskId: input.parentTaskId ?? null, title: input.title.trim(), description, inputJson, priority, maxAttempts };
}

function mapRow(row) {
  if (!row) return null;
  return {
    id: row.id,
    botId: row.bot_id,
    parentTaskId: row.parent_task_id,
    title: row.title,
    description: row.description,
    input: JSON.parse(row.input_json),
    status: row.status,
    priority: row.priority,
    attempts: row.attempts,
    maxAttempts: row.max_attempts,
    leaseOwner: row.lease_owner,
    leaseExpiresAt: row.lease_expires_at,
    heartbeatAt: row.heartbeat_at,
    result: row.result_json === null ? null : JSON.parse(row.result_json),
    error: row.error_text,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    startedAt: row.started_at,
    completedAt: row.completed_at
  };
}

const COLUMNS = `id, bot_id, parent_task_id, title, description, input_json, status, priority,
  attempts, max_attempts, lease_owner, lease_expires_at, heartbeat_at, result_json, error_text,
  created_at, updated_at, started_at, completed_at`;

function validateLease(owner, leaseMs) {
  if (typeof owner !== "string" || !owner.trim() || owner.length > 100) throw new Error("Worker owner must be 1-100 characters");
  if (!Number.isInteger(leaseMs) || leaseMs < 5000 || leaseMs > 3600000) throw new Error("Lease duration must be between 5000 and 3600000 milliseconds");
}

export function createTaskRepository(db) {
  const get = db.prepare(`SELECT ${COLUMNS} FROM tasks WHERE id = ?`);
  return Object.freeze({
    create(input) {
      const value = validateCreate(input);
      if (value.botId && !db.prepare("SELECT 1 FROM bots WHERE id = ?").get(value.botId)) throw new Error("Bot does not exist");
      if (value.parentTaskId && !get.get(value.parentTaskId)) throw new Error("Parent task does not exist");
      const id = randomUUID();
      const now = new Date().toISOString();
      db.prepare(`INSERT INTO tasks (id, bot_id, parent_task_id, title, description, input_json, status, priority, max_attempts, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, 'queued', ?, ?, ?, ?)`)
        .run(id, value.botId, value.parentTaskId, value.title, value.description, value.inputJson, value.priority, value.maxAttempts, now, now);
      return mapRow(get.get(id));
    },
    list({ status, botId, limit = 50, offset = 0 } = {}) {
      if (status !== undefined && !TASK_STATES.has(status)) throw new Error("Invalid task status");
      if (!Number.isInteger(limit) || limit < 1 || limit > 100) throw new Error("Task limit must be from 1 to 100");
      if (!Number.isInteger(offset) || offset < 0) throw new Error("Task offset must be zero or greater");
      const where = [];
      const params = [];
      if (status) { where.push("status = ?"); params.push(status); }
      if (botId) { where.push("bot_id = ?"); params.push(botId); }
      const clause = where.length ? "WHERE " + where.join(" AND ") : "";
      return db.prepare(`SELECT ${COLUMNS} FROM tasks ${clause} ORDER BY created_at DESC LIMIT ? OFFSET ?`)
        .all(...params, limit, offset).map(mapRow);
    },
    getById(id) { return mapRow(get.get(id)); },
    claim(owner, leaseMs = 30000) {
      validateLease(owner, leaseMs);
      const nowDate = new Date();
      const now = nowDate.toISOString();
      const expires = new Date(nowDate.getTime() + leaseMs).toISOString();
      db.exec("BEGIN IMMEDIATE");
      try {
        db.prepare(`UPDATE tasks SET status = 'failed', error_text = 'Worker lease expired after final attempt',
          updated_at = ?, completed_at = ?, lease_owner = NULL, lease_expires_at = NULL
          WHERE status = 'running' AND lease_expires_at <= ? AND attempts >= max_attempts`).run(now, now, now);
        const candidate = db.prepare(`SELECT id FROM tasks
          WHERE status = 'queued' OR (status = 'running' AND lease_expires_at <= ? AND attempts < max_attempts)
          ORDER BY priority DESC, created_at ASC LIMIT 1`).get(now);
        if (!candidate) { db.exec("COMMIT"); return null; }
        db.prepare(`UPDATE tasks SET status = 'running', attempts = attempts + 1, lease_owner = ?,
          lease_expires_at = ?, heartbeat_at = ?, started_at = COALESCE(started_at, ?), updated_at = ?
          WHERE id = ?`).run(owner.trim(), expires, now, now, now, candidate.id);
        const task = mapRow(get.get(candidate.id));
        db.exec("COMMIT");
        return task;
      } catch (error) {
        db.exec("ROLLBACK");
        throw error;
      }
    },
    heartbeat(id, owner, leaseMs = 30000) {
      validateLease(owner, leaseMs);
      const nowDate = new Date();
      const now = nowDate.toISOString();
      const expires = new Date(nowDate.getTime() + leaseMs).toISOString();
      const result = db.prepare(`UPDATE tasks SET heartbeat_at = ?, lease_expires_at = ?, updated_at = ?
        WHERE id = ? AND status = 'running' AND lease_owner = ?`).run(now, expires, now, id, owner.trim());
      return result.changes ? mapRow(get.get(id)) : null;
    },
    complete(id, owner, resultValue = {}) {
      if (!resultValue || typeof resultValue !== "object" || Array.isArray(resultValue)) throw new Error("Task result must be a JSON object");
      const resultJson = JSON.stringify(resultValue);
      if (Buffer.byteLength(resultJson) > MAX_JSON_BYTES) throw new Error("Task result is too large");
      const now = new Date().toISOString();
      const result = db.prepare(`UPDATE tasks SET status = 'completed', result_json = ?, error_text = NULL,
        completed_at = ?, updated_at = ?, lease_owner = NULL, lease_expires_at = NULL
        WHERE id = ? AND status = 'running' AND lease_owner = ?`).run(resultJson, now, now, id, owner);
      return result.changes ? mapRow(get.get(id)) : null;
    },
    fail(id, owner, errorMessage) {
      if (typeof errorMessage !== "string" || !errorMessage.trim()) throw new Error("A failure message is required");
      const existing = get.get(id);
      if (!existing || existing.status !== "running" || existing.lease_owner !== owner) return null;
      const now = new Date().toISOString();
      const terminal = existing.attempts >= existing.max_attempts;
      db.prepare(`UPDATE tasks SET status = ?, error_text = ?, completed_at = ?, updated_at = ?,
        lease_owner = NULL, lease_expires_at = NULL WHERE id = ?`)
        .run(terminal ? "failed" : "queued", errorMessage.slice(0, 4000), terminal ? now : null, now, id);
      return mapRow(get.get(id));
    },
    cancel(id) {
      const now = new Date().toISOString();
      const result = db.prepare(`UPDATE tasks SET status = 'cancelled', completed_at = ?, updated_at = ?,
        lease_owner = NULL, lease_expires_at = NULL WHERE id = ? AND status IN ('queued','running')`).run(now, now, id);
      return result.changes ? mapRow(get.get(id)) : null;
    }
  });
}
