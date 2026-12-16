# Durable Foundation Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox syntax for tracking.

**Goal:** Add real local SQLite persistence for app settings and Bot profiles without pretending that profiles are running agents.

**Architecture:** Keep SQLite behind a database module and small repositories. The HTTP server validates and exposes the local single-user API; all data access uses prepared statements.

**Tech Stack:** Node.js >=22.13, built-in node:sqlite, Node test runner, HTTP built-ins.

**Spec:** docs/superpowers/specs/2026-12-16-durable-foundation-design.md

## Global Constraints

- Windows 11 is the first target.
- No cloud API key is required to launch.
- Default listener binds to 127.0.0.1.
- No feature is complete until it works end-to-end and has tests.
- A terminal-only sandbox is not a complete Bot PC.
- Use explicit errors, validation, timeouts and cancellation at trust boundaries.
- Never store secrets in settings or logs.
- Keep Node >=22.13.0; node:sqlite remains experimental in Node 22 and must stay isolated behind a module.

## Review Focus

- Malformed or oversized JSON request bodies must not crash the server or partially mutate data.
- Restarting the server must preserve settings and Bot profiles.
- A malicious Bot ID must not alter SQL query structure or access another record.
- Updating a Bot must preserve its original creation timestamp.
- Repeated startup must not re-run destructive migrations or erase existing data.

---

### Task 1: SQLite database and migrations

**Files:**
- Create: src/database.mjs
- Create: test/database.test.mjs
- Modify: package.json

**Interfaces:**
- Produces: openDatabase(databasePath) -> { db, close() }
- Produces schema version 1 with settings and bots tables.

- [ ] Write tests proving schema creation, migration idempotency, and file-backed persistence.
- [ ] Run the tests and observe expected failures before implementation.
- [ ] Implement openDatabase(databasePath) using DatabaseSync, foreign keys, WAL, busy timeout, and a schema_migrations table.
- [ ] Require Node >=22.13.0 and add database syntax checking to npm run check and npm run build.
- [ ] Run the complete suite and build.

### Task 2: Settings persistence

**Files:**
- Create: src/repositories/settings-repository.mjs
- Create: test/settings-repository.test.mjs

**Interfaces:**
- createSettingsRepository(db).getAll() -> object
- createSettingsRepository(db).set(key, value) -> { key, value, updatedAt }
- Only allow non-secret settings keys from an explicit allowlist.

- [ ] Write tests for defaults, persistence, update, and rejection of secret-like/disallowed keys.
- [ ] Run tests and observe expected failures.
- [ ] Implement repository using prepared statements and JSON serialization for supported values.
- [ ] Run complete suite.

### Task 3: Bot profile API vertical slice

**Files:**
- Create: src/repositories/bot-repository.mjs
- Create: test/bots-api.test.mjs
- Modify: src/server.mjs
- Modify: src/config.mjs
- Modify: test/foundation.test.mjs

**Interfaces:**
- createBotRepository(db) with create, list, getById, update, and delete.
- HTTP: GET/POST /api/bots, GET/PATCH/DELETE /api/bots/:id, GET/PUT /api/settings.
- Bot profile fields: id, name, description, role, systemInstructions, createdAt, updatedAt.
- Settings are allowlisted and never include credentials or secret values.

- [ ] Write real HTTP integration tests using temporary SQLite files; include restart persistence, validation, not-found and malformed/oversized body cases.
- [ ] Run tests and observe expected failures against the current 404 server.
- [ ] Implement repository and routes with bounded JSON parsing, safe errors, and prepared statements.
- [ ] Run npm run check and npm run build.
- [ ] Update README implementation status accurately; commit this task on the feature branch.
