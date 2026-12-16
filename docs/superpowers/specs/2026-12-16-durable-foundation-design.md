# Durable Foundation Design

**Date:** 2026-12-16
**Status:** Approved by the owner's standing instruction to execute the README and continue implementation.
**Scope:** The next M1 vertical slice only.

## Intent

Turn the current HTTP-only scaffold into a useful local application foundation with durable SQLite storage, persisted app settings, and a basic Bot profile registry. This is groundwork for the first dependable Bot; it does not claim to implement model execution, tools, tasks, browser access, or a graphical Bot PC.

## Goals

- Use a durable local SQLite database with versioned, idempotent migrations.
- Persist validated application settings across server restarts.
- Create, list, read, update, and delete Bot profiles.
- Validate all request bodies and return predictable JSON errors.
- Keep the default listener bound to loopback and keep secrets out of settings/API output.
- Keep the project dependency-free and Windows-friendly.

## Non-goals

- Authentication/multi-user tenancy (the current app is a single-user local foundation).
- Model/provider credentials, agent execution, task queue, computer provisioning, browser control, or UI.
- Cloud provisioning, external network calls, or background jobs.
- Claiming that a Bot profile is an operational AI Bot.

## Anti-goals

- No in-memory fake persistence.
- No shared filesystem/database exposed to Bot containers.
- No secrets in settings or logs.
- No shell-only backend described as a graphical computer.
- No external dependency solely to wrap SQLite.

## Approaches

1. **Node built-in SQLite (node:sqlite) — selected.** It avoids native npm add-ons and separate setup, is included in the Node 22 runtime, and is adequate for this local single-process foundation. Its API is still marked experimental in Node 22, so isolate it behind a repository/database module and keep migrations portable.
2. **better-sqlite3 — not selected for this slice.** The owner's Free-Grok-Bot uses it successfully and its schema/migration approach is a useful reference, but it adds a native dependency and installation/build variability on Windows. Reconsider if the built-in API proves insufficient.
3. **JSON files — rejected.** They are easy to start with but make transactional updates, concurrent writes, migrations, and later task/resource relations harder to guarantee.

## Architecture

- src/database.mjs owns SQLite open/close, schema migrations, and the database path.
- src/repositories/settings-repository.mjs owns validated setting persistence.
- src/repositories/bot-repository.mjs owns Bot profile CRUD and timestamps.
- src/server.mjs remains the HTTP composition root and maps request validation/domain errors to JSON responses.
- Database files live under data/ by default; tests use temporary directories and real file-backed SQLite databases.
- SQLite stays behind the database/repository boundary so a future persistence implementation can be changed without rewriting HTTP routes.

## Constraints and security

- Require Node >=22.13.0 because node:sqlite became unflagged in that release line; it remains experimental in Node 22.
- Use prepared statements for all data values.
- Validate names, IDs, and JSON payload size before persistence.
- Never accept a database path from an HTTP request.
- Default host remains 127.0.0.1; no CORS or arbitrary remote access is added.
- This local single-user milestone is not a security boundary for multiple users or untrusted tenants.

## Acceptance

- Settings survive close/reopen of the server/database.
- Bot profiles can be created, listed, read, updated, and deleted.
- Invalid JSON, invalid fields, oversized payloads, and missing IDs return safe client errors.
- Database migrations run once and are safe on repeated startup.
- Data remains after server restart.
- Existing health and 404 behavior remains.
- Tests use actual SQLite files and HTTP requests, not mocked repositories.
