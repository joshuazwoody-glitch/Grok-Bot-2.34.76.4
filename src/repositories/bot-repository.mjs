import { randomUUID } from "node:crypto";

const FIELDS = new Set(["name", "description", "role", "systemInstructions"]);
const LIMITS = { name: 80, description: 2000, role: 80, systemInstructions: 12000 };

function validate(input, { partial = false } = {}) {
  if (!input || typeof input !== "object" || Array.isArray(input)) throw new Error("Bot profile must be a JSON object");
  for (const key of Object.keys(input)) {
    if (!FIELDS.has(key)) throw new Error(`Unknown Bot field '${key}'`);
  }
  const result = {};
  for (const key of FIELDS) {
    if (!Object.hasOwn(input, key)) {
      if (!partial && key === "name") throw new Error("Bot name is required");
      continue;
    }
    const value = input[key];
    if (typeof value !== "string") throw new Error(`Bot field '${key}' must be a string`);
    if (value.length > LIMITS[key]) throw new Error(`Bot field '${key}' is too long`);
    if (key === "name" && !value.trim()) throw new Error("Bot name cannot be empty");
    result[key] = value;
  }
  if (!partial) {
    result.description ??= "";
    result.role ??= "Assistant";
    result.systemInstructions ??= "";
  }
  return result;
}

function mapRow(row) {
  if (!row) return null;
  return {
    id: row.id,
    name: row.name,
    description: row.description,
    role: row.role,
    systemInstructions: row.system_instructions,
    createdAt: row.created_at,
    updatedAt: row.updated_at
  };
}

export function createBotRepository(db) {
  const selectColumns = "id, name, description, role, system_instructions, created_at, updated_at";
  const get = db.prepare(`SELECT ${selectColumns} FROM bots WHERE id = ?`);
  return Object.freeze({
    create(input) {
      const values = validate(input);
      const id = randomUUID();
      const now = new Date().toISOString();
      db.prepare(`INSERT INTO bots (id, name, description, role, system_instructions, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?)`).run(id, values.name.trim(), values.description, values.role, values.systemInstructions, now, now);
      return mapRow(get.get(id));
    },
    list() {
      return db.prepare(`SELECT ${selectColumns} FROM bots ORDER BY created_at, id`).all().map(mapRow);
    },
    getById(id) { return mapRow(get.get(id)); },
    update(id, input) {
      const values = validate(input, { partial: true });
      const existing = get.get(id);
      if (!existing) return null;
      if (Object.keys(values).length === 0) throw new Error("At least one Bot field is required");
      const columns = { name: "name", description: "description", role: "role", systemInstructions: "system_instructions" };
      const assignments = Object.keys(values).map((key) => `${columns[key]} = ?`);
      const params = Object.entries(values).map(([key, value]) => key === "name" ? value.trim() : value);
      assignments.push("updated_at = ?");
      params.push(new Date().toISOString(), id);
      db.prepare(`UPDATE bots SET ${assignments.join(", ")} WHERE id = ?`).run(...params);
      return mapRow(get.get(id));
    },
    delete(id) { return db.prepare("DELETE FROM bots WHERE id = ?").run(id).changes > 0; }
  });
}
