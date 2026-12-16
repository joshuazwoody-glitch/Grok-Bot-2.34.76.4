const DEFAULTS = Object.freeze({
  theme: "system",
  launchOnStartup: false,
  notificationsEnabled: true,
  updateChannel: "stable"
});

const VALIDATORS = Object.freeze({
  theme: (value) => ["system", "light", "dark"].includes(value),
  launchOnStartup: (value) => typeof value === "boolean",
  notificationsEnabled: (value) => typeof value === "boolean",
  updateChannel: (value) => ["stable", "preview"].includes(value)
});

export function createSettingsRepository(db) {
  const select = db.prepare("SELECT value_json, updated_at FROM settings WHERE key = ?");
  const upsert = db.prepare(`INSERT INTO settings (key, value_json, updated_at) VALUES (?, ?, ?)
    ON CONFLICT(key) DO UPDATE SET value_json = excluded.value_json, updated_at = excluded.updated_at`);

  return Object.freeze({
    getAll() {
      const result = { ...DEFAULTS };
      for (const key of Object.keys(DEFAULTS)) {
        const row = select.get(key);
        if (row) result[key] = JSON.parse(row.value_json);
      }
      return result;
    },
    set(key, value) {
      if (!Object.hasOwn(VALIDATORS, key)) throw new Error(`Setting '${key}' is not allowed`);
      if (!VALIDATORS[key](value)) throw new Error(`Invalid value for setting '${key}'`);
      const updatedAt = new Date().toISOString();
      upsert.run(key, JSON.stringify(value), updatedAt);
      return { key, value, updatedAt };
    },
    setMany(values) {
      if (!values || typeof values !== "object" || Array.isArray(values)) throw new Error("Settings must be a JSON object");
      const entries = Object.entries(values);
      for (const [key, value] of entries) {
        if (!Object.hasOwn(VALIDATORS, key)) throw new Error(`Setting '${key}' is not allowed`);
        if (!VALIDATORS[key](value)) throw new Error(`Invalid value for setting '${key}'`);
      }
      db.exec("BEGIN IMMEDIATE");
      try {
        const results = entries.map(([key, value]) => {
          const updatedAt = new Date().toISOString();
          upsert.run(key, JSON.stringify(value), updatedAt);
          return { key, value, updatedAt };
        });
        db.exec("COMMIT");
        return results;
      } catch (error) {
        db.exec("ROLLBACK");
        throw error;
      }
    }
  });
}
