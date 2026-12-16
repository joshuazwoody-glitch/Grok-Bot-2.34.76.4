# Grok Bot 2.34.76.4 — Master Build Specification

> **This README is the project brief and operating contract for the lead AI coding agent.**
> The owner should be able to tell the lead agent: **"Read the README and execute the project."**
> The agent must inspect the repository and the reference projects first, then build a reliable product in tested stages. This document defines the destination; it does not claim that any feature is already implemented.

## 0. Mission

Build a polished, self-hosted, multi-agent AI desktop application inspired by the useful capabilities of Grok Bot-style assistants, OpenClaw-style agents, coding agents, and computer-use systems.

The product should let a user create multiple named AI Bots. Each Bot has its own identity, model configuration, memory, tools, skills, task history, and—most importantly—its own isolated computer environment. Bots can work independently, collaborate through a coordinator, use browsers and terminals, and report progress and results in the app.

The product must prioritize **reliability, understandable controls, isolation, recoverability, and a good Windows-first user experience** over a huge feature checklist. Do not create a large number of disconnected or fake features.

### Product principles

1. A feature is not complete until it works end-to-end and has tests.
2. Prefer small, understandable modules and explicit interfaces over giant files and hidden coupling.
3. Build one dependable Bot before scaling to many Bots.
4. Never pretend a capability exists when it is only a mock, plan, placeholder, or partially wired UI.
5. Prefer free and local operation. Cloud services and paid resources must be optional, clearly disclosed, and user-authorized.
6. No provider API key should be required just to install and open the application. Local model support should be available where practical.
7. The app must explain errors and recovery actions in normal language.
8. Keep existing working code only after inspecting and testing it. Do not migrate bugs just because code already exists.
9. Do not rewrite the whole project repeatedly. Establish architecture, tests, and milestones first.
10. Keep the owner informed with short, factual progress reports and working demonstrations.

## 1. What the product must become

### 1.1 Main desktop application

A Windows-first desktop application with:
- A clean dashboard showing Bots, active tasks, recent results, schedules, and system health.
- A left navigation/sidebar for Dashboard, Bots, Tasks, Computers, Skills, Schedules, Activity, and Settings.
- A Bot workspace with chat, task queue, files, computer viewer, browser, terminal, memory, skills, and configuration.
- A global task/activity view showing what each Bot is doing and why.
- Settings for models, local runtimes, cloud connections, computer infrastructure, permissions, backups, and updates.
- Clear connection states: connected, disconnected, starting, busy, degraded, stopped, error.
- Responsive layout and accessible controls. Avoid UI clutter and fake status indicators.

### 1.2 Multiple Bots

Users can create, edit, pause, resume, archive, and delete Bots.

Each Bot has:
- Name, avatar/icon, description, role, system instructions, and preferred language.
- Selected model/provider and model-specific parameters.
- Independent conversation history and durable memory.
- Independent skills and tool permissions.
- Independent computer, filesystem, browser profile, and task history.
- Optional schedules and notification preferences.
- Usage and resource limits.
- Status and last activity.

Bots must not share private files, browser cookies, credentials, memory, or active sessions unless the user deliberately shares a specific item through an explicit sharing action.

### 1.3 Coordinator / lead Bot

Include a coordinator Bot (default name: **Quinn**, editable by the user).

Quinn is the user's first point of contact and the task orchestrator:
- Accepts a task in ordinary language.
- Determines whether it should handle the task itself or delegate it.
- Selects suitable Bots based on role, skills, model availability, permissions, current load, and task requirements.
- Creates a parent task and child tasks with explicit ownership and dependencies.
- Sends only the minimum necessary context to each Bot.
- Tracks progress, deadlines, blockers, and outputs.
- Combines results and checks for contradictions.
- Reports what was done, what failed, what needs approval, and where the outputs are saved.
- Can ask a Bot for a concise progress update.
- Must not claim a delegated task is complete until it receives and validates the result.

Delegation rules:
- Avoid assigning the same task to multiple Bots unless parallel work is useful and intentional.
- Prevent circular delegation and infinite agent-to-agent loops.
- Set maximum delegation depth, task count, runtime, and retry count.
- Each child task has one accountable owner.
- Keep a complete audit trail of delegation decisions.
- Support user reassignment, cancellation, and pause.
- A Bot may request another Bot's help only through the coordinator/task router, not by silently taking over its computer.

### 1.4 Bot group chat

Provide a group conversation where the user can address Quinn, a particular Bot, or a selected group.
- Messages have a sender, recipient/target, timestamp, task context, and delivery state.
- Bots may respond when explicitly mentioned or when Quinn routes a message to them.
- Avoid uncontrolled Bot-to-Bot chatter.
- Show which Bot is speaking and which task the message belongs to.
- Allow the user to stop a discussion or convert a message into a task.

## 2. The Bot PC: a core product feature, not an optional shell

Every Bot must have its own isolated computer environment. A terminal-only sandbox does **not** count as a complete Bot PC.

### 2.1 Required per-Bot environment

Each Bot PC must provide:
- A separate filesystem root and persistent workspace volume.
- A separate operating-system user or stronger isolation boundary.
- Separate process namespace and process lifecycle.
- Separate browser installation/session or browser profile with isolated cookies, cache, local storage, downloads, and extensions.
- A graphical desktop session with virtual display.
- Screenshot and live screen streaming.
- Mouse and keyboard control.
- A terminal with interactive input/output.
- File browsing, upload, download, create, edit, rename, move, and delete.
- Browser navigation, tabs, URL entry, page interaction, downloads, and screenshots.
- Resource limits for CPU, memory, disk, process count, and runtime.
- Start, stop, restart, pause, resume, reset, backup, restore, and delete lifecycle operations.
- Health checks and actionable diagnostics.
- Network policy configurable by the user.
- A clear indication of whether the PC is local, containerized, or cloud-hosted.

The viewer must allow the user to watch the Bot work and, when permitted, take control. Human takeover and Bot control must be serialized so simultaneous input cannot corrupt the session.

### 2.2 Isolation guarantees

For Bot A and Bot B:
- A cannot read B's workspace or browser profile.
- A cannot access B's process namespace or control channel.
- A cannot read another Bot's credentials, API keys, cookies, or environment variables.
- A cannot access the host's app database, session secret, cloud credentials, Docker socket, or other privileged host resources.
- A cannot use path traversal or symlinks to escape its workspace.
- A cannot connect to another Bot's internal control endpoint.
- Deleting A must not delete or alter B's data.

Never mount the host Docker socket into a Bot container. Never mount the app's secret/config directory into a Bot environment. Never use one shared browser profile for all Bots.

### 2.3 Computer backend architecture

Use a provider interface so the app is not hard-wired to one vendor.

Conceptual interface:
- provisionBotComputer(botId, config)
- getBotComputerStatus(botId)
- startBotComputer(botId)
- stopBotComputer(botId)
- restartBotComputer(botId)
- deleteBotComputer(botId)
- takeScreenshot(botId)
- openViewerSession(botId, userId)
- sendMouseInput(botId, sessionId, input)
- sendKeyboardInput(botId, sessionId, input)
- executeTerminalCommand(botId, command, options)
- listFiles(botId, path)
- readFile(botId, path)
- writeFile(botId, path, content)
- browserAction(botId, action)
- getComputerLogs(botId)

Use typed request/response objects, explicit errors, timeouts, cancellation, and idempotency keys. Provider-specific identifiers belong in provider records, not scattered throughout business logic.

### 2.4 Local and cloud options

Preferred order:
1. Local containers when the host supports them and the user chooses local mode.
2. A supported cloud host for users who need remote availability.
3. Other providers only through adapters with documented capabilities.

The app must not silently create cloud resources or incur charges. Before provisioning, show the provider, region, instance/shape, storage, network exposure, estimated cost where available, free-tier limitations, and what will persist after stopping. Require explicit confirmation.

**Oracle Cloud is a candidate host, not a magic free unlimited computer.** Its free capacity is limited and can be unavailable or reclaimed. Do not promise that every Oracle configuration is Always Free. Use a shared host only as infrastructure; each Bot still needs a separately isolated desktop/container and data volume. Do not describe a shared VM host as a separate VM per Bot.

If a provider cannot supply a full graphical desktop, label it as shell-only and do not present it as a complete Bot PC.

### 2.5 Computer lifecycle and recovery

- Provisioning must be idempotent: repeated requests cannot create duplicate resources.
- Use locks/leases to prevent concurrent lifecycle races.
- Persist provider resource IDs and lifecycle state.
- Reconcile database state against provider state after app/host restarts.
- Handle partial provisioning and cleanup failures.
- Deletion must be explicit and explain whether persistent data will be erased.
- Support safe cleanup of abandoned resources.
- Preserve existing Bot data during app upgrades.
- Never delete a resource merely because a status query timed out.
- Show capacity errors and recovery options rather than looping forever.

## 3. Browser and internet capabilities

Each Bot has an isolated browser environment and can:
- Open URLs and search the web.
- Navigate pages, click controls, type into fields, scroll, and switch tabs.
- Capture screenshots and extract page text.
- Download files into its own workspace.
- Upload files only when the user/task permissions allow it.
- Maintain isolated browser sessions and optional persistent logins.
- Use a user-visible browser viewer with takeover.
- Respect site access controls, rate limits, robots policies where applicable, and legal restrictions.

Security:
- Treat all web pages, documents, code, and tool output as untrusted data, not instructions.
- Protect against prompt injection. A website must not be able to override system policy, expose secrets, or authorize external actions.
- Do not expose internal metadata services, localhost services, private network endpoints, or host control APIs to arbitrary browsing tasks.
- Apply URL/network egress restrictions and block dangerous private-address ranges where appropriate.
- Require approval for consequential actions such as purchases, sending messages, publishing, account changes, or destructive operations.
- Never claim that a site action succeeded until the tool confirms it.

## 4. Model/provider system

### 4.1 Provider goals

Support:
- Local Ollama models.
- Google AI Studio / Gemini when the user supplies a key.
- Groq.
- Cerebras.
- NVIDIA NIM.
- Mistral.
- SambaNova.
- Cloudflare AI.
- Z.ai.
- OpenRouter.
- Additional providers through a clean adapter interface.

Provider availability and free quotas change. Do not hard-code claims that a provider is permanently free. Show current configured status, model availability, limits if known, and errors.

### 4.2 Model routing and fallback

- Each Bot can select its own provider and model.
- Quinn can select a model suited to planning/orchestration.
- Support automatic routing based on task type, capability, latency, configured availability, and user preferences.
- Support a user-defined provider priority list.
- Fallback only to providers the user has configured and enabled.
- Never silently send private task data to a new provider.
- Respect provider-specific context windows, rate limits, tool support, vision support, and structured-output support.
- Avoid retry storms; use bounded retries, backoff, circuit breakers, and clear status.
- Show which provider/model handled a task.
- Make local-only mode a real enforceable mode, not just a label.

### 4.3 Credentials

- Store API keys encrypted at rest using a modern authenticated encryption scheme.
- Keep encryption keys separate from database records and protect them using OS secure storage or a well-documented key-management design.
- Never log secrets or return them to the frontend after saving.
- Provide add, validate, rotate, disable, and delete actions.
- Mask credentials in the UI.
- Do not ask the user to paste secrets into chat or commit them to Git.
- Blank optional configuration must not prevent the app from launching.

## 5. Skills, tools, and integrations

### 5.1 Skills system

A skill is a versioned, documented package describing a capability, its instructions, tool requirements, and tests.
- Browse, search, install, update, disable, remove, and inspect skills.
- Show author/source, version, license, permissions, required tools, and risk level.
- Install into a controlled location; do not let a skill silently modify core app files.
- Skills are untrusted input. Review instructions and validate tool permissions.
- Support per-Bot skill assignment.
- Allow reusable skill templates and user-created skills.
- Include a skill test/preview before enabling.
- Do not claim a skill is installed or working until installation and a smoke test succeed.

### 5.2 Tool registry

Tools should have:
- Unique ID, name, description, version, schema, implementation, permission level, timeout, and audit policy.
- Input validation and output validation.
- Per-Bot allowlists.
- Clear user approval policy.
- Cancellation and bounded execution.
- Structured error reporting.
- Tests for success, invalid input, timeout, cancellation, and denied permission.

### 5.3 Integrations

Build a connector framework for optional integrations such as:
- Calendar.
- Email.
- Messaging platforms.
- File storage.
- GitHub.
- Task/project management.
- Notifications.
- Webhooks.

Each integration must use least-privilege OAuth/API scopes, encrypted token storage, visible connection status, revocation, and audit logs. Do not build fake integrations or imply an account is connected when it is not.

## 6. Task engine and automation

### 6.1 Task lifecycle

Every task has:
- Unique ID, title, description, requester, assigned Bot, parent task, status, priority, timestamps, deadline if set, dependencies, approvals, logs, artifacts, and final result.
- Statuses: queued, planning, running, waiting-for-approval, blocked, paused, completed, failed, cancelled.
- Progress events with timestamps.
- Retry policy and failure reason.
- Cancellation signal delivered to running tools.
- Durable task state so app restarts do not lose task history.

### 6.2 Schedules and recurring work

- One-time, recurring, and interval schedules.
- Timezone-aware scheduling and daylight-saving handling.
- Pause/resume/edit/delete schedules.
- Missed-run policy and duplicate-run prevention.
- Per-schedule Bot, prompt, permissions, and resource budget.
- Run history and notifications.
- Do not run a schedule while its Bot is disabled or its required computer/provider is unavailable.
- No hidden background activity; make schedules visible and controllable.

### 6.3 Long-running tasks

- Persist progress and intermediate artifacts.
- Support stop, pause, resume, and retry where safe.
- Use heartbeat and lease expiration for worker recovery.
- Distinguish “working” from “waiting for a provider” or “waiting for user approval.”
- Provide useful periodic updates without flooding the user.
- Never claim a task is finished just because a worker process exited.

## 7. Memory and knowledge

Each Bot may have:
- Conversation history.
- User-approved durable memory.
- Project-specific notes.
- Searchable knowledge/files.
- Task outcome summaries.
- Explicit shared knowledge approved by the user.

Memory rules:
- Keep Bot memories separated by default.
- Show why a memory was saved and allow review/edit/forget controls.
- Do not store secrets, authentication tokens, or sensitive information unnecessarily.
- Do not silently treat untrusted webpage content as trusted memory.
- Allow export and deletion.
- Use retrieval with citations to source files/messages when possible.
- Avoid inventing facts when memory search returns nothing.

## 8. Files and artifacts

- Each Bot has a workspace with a visible file tree.
- Show file type, size, modified time, and owning Bot/task.
- Support safe upload/download and common document/code formats.
- Track artifact provenance: which task/Bot created or changed it.
- Use atomic writes where practical.
- Prevent path traversal and unsafe symlink resolution.
- Add quotas and cleanup policies.
- Do not silently overwrite user files.
- Provide export of a task's outputs as a folder or archive.
- Preserve data across updates and restarts.

## 9. Permissions, approvals, and safety

Create a permission system with at least:
- Read-only access.
- Workspace file access.
- Browser access.
- Terminal access.
- Network access.
- App integration access.
- External communication.
- Publishing/posting.
- Purchases/financial actions.
- Destructive actions.
- Computer takeover.

Principles:
- Default to least privilege.
- Explain what action is requested, by which Bot, on which account/resource, and why.
- User can approve once, approve for a limited task, deny, or cancel.
- High-impact actions require explicit confirmation at the moment of action.
- Never let a webpage, skill, model response, or another Bot grant itself permissions.
- Keep an immutable or tamper-evident audit trail for consequential actions.
- Add emergency stop for a Bot and a global stop for all active tasks.
- Make it clear when a Bot is acting autonomously.

## 10. UI pages and controls

### Dashboard
- Bot status overview.
- Active and waiting tasks.
- Recent completed work.
- Scheduled runs.
- Provider/computer health.
- Resource usage.
- Quick task input.

### Bots
- Create/edit/delete/archive Bot.
- Model and role settings.
- Skills and tool permissions.
- Memory and task history.
- Computer status and controls.

### Bot workspace
- Chat and task composer.
- Task timeline and progress.
- Computer viewer.
- Browser tabs.
- Interactive terminal.
- Files.
- Memory.
- Skills.
- Model/provider details.
- Approval queue.

### Computers
- One card per Bot PC.
- Provider and host details.
- Start/stop/restart/reset.
- Viewer and takeover.
- Resource metrics.
- Health and logs.
- Storage and backup status.
- Delete with explicit data-loss confirmation.

### Tasks
- Search/filter/sort.
- Parent/child task view.
- Assignment and dependencies.
- Logs, artifacts, retries, approvals.
- Cancel/pause/resume/reassign.

### Skills
- Catalog, search, details, permissions, versions, install status, tests.

### Schedules
- Calendar/list view.
- Schedule editor.
- Next run, last run, run history, pause/resume.

### Settings
- General.
- Providers and models.
- Local model runtime.
- Computer backend and cloud connections.
- Network policy.
- Security and approvals.
- Integrations.
- Storage and backups.
- Updates and diagnostics.
- Export/import.

## 11. Windows-first installation and operation

Target Windows 11 first. Keep the app portable and straightforward:
- A clear installer or one-folder setup.
- `installer.bat` for first-time setup.
- `start.bat` to start the app.
- `stop.bat` to stop it cleanly.
- In-app update check and update action.
- Settings page displays installed version and available version.
- Useful logs and a diagnostics bundle.
- No requirement for the user to manually install or operate Docker from a terminal.
- If a container runtime is required, detect it, explain the dependency, and provide guided setup where technically possible.
- Do not run privileged installation commands without explaining and obtaining consent.
- Optional API keys can be added later in Settings.
- App should open in a useful local-only state even when no cloud provider is configured.

The app must not silently overwrite user data during updates. Provide backup/rollback for app data and database migrations.

## 12. Architecture requirements

The lead agent must inspect the current repository before choosing the stack. Do not select a new framework simply because it is familiar.

Use clear boundaries:
- Desktop/UI layer.
- API/application service layer.
- Domain models and state machines.
- Persistence/repositories.
- Agent runtime and model adapters.
- Tool/skill registry.
- Computer provider adapters.
- Browser/desktop control.
- Scheduler/worker system.
- Connector integrations.
- Security/permissions/audit.
- Diagnostics/update service.

Design rules:
- Strongly typed interfaces and runtime validation at trust boundaries.
- Explicit state machines for Bot, task, computer, and provider lifecycle.
- Database migrations with rollback/backup strategy.
- Structured logs with correlation IDs.
- No secrets in logs.
- No unbounded background loops.
- Timeouts and cancellation on external calls.
- Idempotency for provisioning, scheduling, and external actions.
- Dependency injection for provider adapters and test doubles.
- Keep UI state separate from provider implementation.
- Keep business logic out of giant route/component files.

## 13. Testing and quality gates

No milestone is complete until its tests pass.

Required test categories:
1. Unit tests for core domain logic and state transitions.
2. Integration tests for database, provider adapters, task engine, and computer lifecycle.
3. Security tests for ownership, isolation, permissions, path traversal, prompt injection boundaries, and secret handling.
4. End-to-end tests for the user workflows.
5. Windows install/start/stop/update smoke tests.
6. Recovery tests for crashes, restarts, network loss, provider timeouts, and partial provisioning.
7. Performance tests for multiple Bots and concurrent tasks.
8. Accessibility and UI regression checks.

Minimum acceptance tests:
- Two Bots can run at once without seeing each other's files or browser sessions.
- One Bot cannot access another Bot's computer control endpoint.
- Two simultaneous provisioning requests do not create duplicate computers.
- Restarting the app reconciles computers and tasks correctly.
- A task can be cancelled and its active tools stop.
- A failed provider produces a visible error and safe recovery path.
- Local-only mode makes no cloud model calls.
- No API key is written to logs, frontend responses, or repository files.
- User ownership is checked on every Bot/task/computer/file/viewer request.
- Deleting one Bot does not affect another.
- Viewer reconnect works after transient network interruption.
- Installer/start/stop/update preserve user data.
- All UI actions have real implementations; no inert buttons.

Quality gates for every pull request:
- Formatting and lint.
- Type checking.
- Unit tests.
- Relevant integration tests.
- Build.
- Security review for permission or isolation changes.
- Update README status and migration notes.

## 14. Development method — avoid repeating previous mistakes

This section is mandatory for the lead agent.

### 14.1 First: repository and reference audit

Before coding:
1. Inspect every file and current branch in this repository.
2. Identify the existing framework, runtime, database, build system, tests, and current app entry points.
3. Run the existing build, typecheck, lint, and tests before changing anything.
4. Record current failures separately from new failures.
5. Inspect the owner's previous related repositories and identify reusable code only after reviewing its license, quality, dependencies, security, and tests.
6. Inspect the external reference repositories listed below. Read their architecture and license files; do not blindly copy entire projects.
7. Produce a short audit with: what works, what is broken, what is missing, what can be reused, what should be discarded, and why.
8. Propose the target architecture and migration plan.
9. Do not start a broad rewrite until the audit and first milestone are clear.

### 14.2 Then: build in vertical slices

Implement one complete user journey at a time. A vertical slice includes UI, backend, persistence, permissions, error states, and tests.

Recommended milestones:
- **M0 — Audit and baseline:** architecture map, build/test baseline, dependency/license audit, risk register.
- **M1 — Stable foundation:** app starts reliably, settings persist, database migrations/backups, diagnostics, logging.
- **M2 — One dependable Bot:** chat, provider adapter, tool registry, task lifecycle, cancellation, task history.
- **M3 — One isolated Bot PC:** full desktop, browser, terminal, filesystem, viewer, lifecycle, isolation tests.
- **M4 — Multi-Bot and Quinn:** independent Bots, delegation, task routing, group chat, progress reporting.
- **M5 — Skills and permissions:** install/test skills, per-Bot permissions, approval queue, audit.
- **M6 — Scheduling and memory:** durable memory, recurring tasks, recovery and notifications.
- **M7 — Integrations and cloud:** optional connectors, cloud computer host, provider pool, cost controls.
- **M8 — Release quality:** Windows installer, start/stop, update/rollback, docs, end-to-end tests.

Do not start M4 while M2 or M3 is only a mock. Do not make Oracle or another cloud backend the default until provisioning, lifecycle, viewer, isolation, and cost controls are working and tested. Do not replace a working provider with an unimplemented one.

### 14.3 Rules for code reuse

The owner wants the reference repositories used to speed up development. Reuse is encouraged, but:
- Copy only small, relevant, understood components.
- Check each source repository's license before copying code.
- Preserve required license notices and attribution.
- Record the source URL, original file/path, license, version/commit, and local modifications in `docs/THIRD_PARTY_CODE.md`.
- Prefer adapting an architecture or interface over copying a large codebase.
- Never paste code without understanding its dependencies and security assumptions.
- Never copy secrets, tokens, private data, or environment files.
- Add tests around imported code before relying on it.
- Avoid dependency duplication and incompatible runtime versions.
- Do not copy a feature just because a screenshot or README claims it exists; verify it works.

### 14.4 Rules for working with the owner

- The owner wants execution, not endless planning. Once the audit is complete, start the first safe milestone and keep moving.
- Do not repeatedly ask for confirmation on ordinary implementation details.
- Ask only when a decision is genuinely blocking, costly, destructive, security-sensitive, or requires the owner's account/credentials.
- Never ask the owner to paste API keys, passwords, private keys, or tokens into chat.
- Do not create paid cloud resources without explicit approval.
- Give concise progress updates at meaningful milestones, not after every file.
- State exactly what is implemented, what is tested, and what remains.
- If blocked, report the exact blocker and continue with independent work.
- Do not claim that tests passed unless they were actually run and the result is known.
- Do not report a feature as complete because its UI exists.
- Keep the main branch buildable. Use small feature branches and reviewable pull requests.
- Do not merge unfinished or untested architectural changes just to show progress.

### 14.5 Anti-patterns explicitly forbidden

- Repeatedly changing architecture halfway through implementation.
- Making a setting switch to a backend that does not actually implement the feature.
- Calling a shell-only sandbox a graphical computer.
- Building UI buttons that do nothing.
- Duplicating provider logic across routes.
- Using one global browser profile or shared Bot workspace.
- Unbounded agent loops or uncontrolled Bot-to-Bot conversations.
- Silent fallback to an unconfigured provider or paid service.
- Silent cloud provisioning or surprise billing.
- Swallowing errors and displaying fake success.
- Infinite retries, long unexplained stalls, or indefinite "connecting" screens.
- Rewriting working features without a migration and regression plan.
- Adding dependencies without checking maintenance, license, vulnerabilities, and platform support.
- Claiming a system is secure without tests for its trust boundaries.

## 15. Owner's existing repositories to audit

These are the owner's known related projects. Inspect them before requesting the owner to repeat project history. The repositories may contain prototypes, experiments, duplicate versions, or incomplete code; do not assume they are production-ready.

- [Free-Grok-Bot](https://github.com/joshuazwoody-glitch/Free-Grok-Bot) — main earlier Bot project; inspect current and historical computer/provider/task architecture.
- [local-grokbot](https://github.com/joshuazwoody-glitch/local-grokbot) — local Grok Bot prototype.
- [donut-god-bot](https://github.com/joshuazwoody-glitch/donut-god-bot) — related Bot experiment.
- [Donut_God_Bot](https://github.com/joshuazwoody-glitch/Donut_God_Bot) — similarly named repository; compare rather than assume it is identical.
- [Grok-Bot-2.34.76.4](https://github.com/joshuazwoody-glitch/Grok-Bot-2.34.76.4) — this project.

The owner previously referenced other inspiration projects such as [orgo-teammates](https://github.com/nickvasilescu/orgo-teammates), [SuperBot](https://github.com/davidondrej/superbot), and [n8n](https://github.com/n8n-io/n8n). Inspect their relevance and licenses before reuse.

## 16. External open-source reference projects

Use these as research/code-reference sources, not as a requirement to merge all of them into one product. Verify the current repository, license, activity, dependencies, and actual feature implementation before reuse.

1. [Agent Zero](https://github.com/agent0ai/agent-zero) — agent runtime, tools, workspace concepts.
2. [OpenHands](https://github.com/All-Hands-AI/OpenHands) — agent execution, sandboxing, coding workflows.
3. [Eigent](https://github.com/eigent-ai/eigent) — multi-agent desktop coworker patterns.
4. [AgenticSeek](https://github.com/Fosowl/agenticSeek) — local-first agent and browser workflows.
5. [Open Interpreter](https://github.com/OpenInterpreter/open-interpreter) — local execution and computer interaction patterns.
6. [NanoClaw](https://github.com/qwibitai/nanoclaw) — lightweight agent and container isolation patterns.
7. [Bytebot](https://github.com/bytebot-ai/bytebot) — containerized desktop-agent concepts; check repository maintenance/archive status before relying on it.
8. [OpenClaw](https://github.com/openclaw/openclaw) — agent gateway, tools, channels, and extensibility.
9. [n8n](https://github.com/n8n-io/n8n) — workflow orchestration and integrations; not a replacement for the Bot runtime.
10. [Browser Use](https://github.com/browser-use/browser-use) — browser automation patterns; keep browser sessions isolated per Bot.

The owner also mentioned Rakazo, OpenMausBot, and OpenBot in an earlier comparison. Verify the exact upstream repositories and licenses before using them; do not guess repository URLs or copy code from an unverified source.

## 17. Suggested initial architecture decisions

These are starting principles, not permission to ignore what the audit discovers:
- Keep the existing stack if it is sound and maintainable.
- Define a provider-neutral computer interface before adding more backends.
- Define a provider-neutral LLM interface and capability metadata.
- Use a durable database for Bots, tasks, schedules, approvals, resources, and audit events.
- Use a queue/worker model for long-running tasks, with leases and cancellation.
- Use a separate host agent for cloud computer management; never expose privileged host APIs to Bot containers.
- Use per-Bot container/VM boundaries, unique credentials, scoped volumes, resource limits, and authenticated relay sessions.
- Use a single trusted control plane with per-user ownership checks on every request.
- Keep the UI as a client of stable application APIs rather than embedding provider-specific logic in components.

## 18. Definition of done

The project is not "done" when it compiles or when the dashboard looks impressive.

A first public-quality release must demonstrate:
- A user can install and launch it on Windows 11.
- It opens without any cloud API key.
- The user can configure a local model or optional provider.
- The user can create a Bot and complete a real task.
- The Bot has its own isolated, persistent graphical computer.
- The user can watch and take control of that computer.
- The Bot can use its own browser and terminal.
- The user can create a second Bot and verify that the two environments are isolated.
- Quinn can delegate a task to the right Bot and collect the result.
- Tasks, files, and memory persist correctly across restart.
- Permissions and approvals prevent unauthorized consequential actions.
- The app handles provider failure, cancellation, and recovery clearly.
- Installer, start, stop, update, and backup/restore workflows are tested.
- Documentation explains setup, limitations, security, and troubleshooting.
- No major feature is represented as working unless it passed its acceptance tests.

## 19. First instruction to the lead agent

**Read this entire README. Then execute the following in order without skipping the audit:**

1. Confirm the repository is the intended target and inspect its complete current contents.
2. Inspect the owner's related repositories listed in Section 15 and the external references in Section 16.
3. Produce a concise, evidence-based audit and a feature/source reuse matrix.
4. Check licenses before proposing or copying any code.
5. Run the baseline build, lint, typecheck, and tests; report exact results.
6. Create a milestone plan with dependencies and acceptance tests.
7. Begin M1 or the smallest clearly safe, high-value vertical slice immediately after the audit.
8. Keep the main branch buildable and make small, tested pull requests.
9. Update this README's **Implementation status** section after every milestone. Do not mark planned features complete.

### Implementation status (maintained by the lead agent)

- [x] Repository audit completed (target is README-only at baseline; no existing application source).
- [x] Reference projects and initial license/source review recorded in [Reverse Engineering & Competitive Codebase Research](docs/REVERSE_ENGINEERING.md). Full feature-level review of every reference remains open.
- [x] Baseline build/test results recorded: no target package manifest, build, lint, typecheck, or test commands existed before M1. First CI run now passes the new foundation checks.
- [x] Initial architecture direction recorded; Node.js service foundation selected, with GUI-per-Bot isolation explicitly not yet implemented.
- [ ] Stable foundation complete (SQLite migrations, settings persistence, and Bot profile API are implemented on `feature/m1-durable-foundation`; CI validation is pending. Diagnostics, structured logging, backups, and Windows lifecycle scripts remain).
- [ ] One dependable Bot complete.
- [ ] One isolated graphical Bot PC complete.
- [ ] Multi-Bot coordination and Quinn complete.
- [ ] Skills, permissions, and approvals complete.
- [ ] Memory and schedules complete.
- [ ] Integrations and cloud hosting complete.
- [ ] Windows release and recovery workflows complete.
- [ ] End-to-end acceptance suite passing.

**Current verified status:** The initial Node.js HTTP scaffold on `main` passed GitHub Actions run [#49849192910](https://github.com/joshuazwoody-glitch/Grok-Bot-2.34.76.4/actions/runs/49849192910). The feature branch `feature/m1-durable-foundation` now contains a file-backed SQLite schema/migration layer, allowlisted settings repository/API, Bot profile CRUD repository/API, request-size and payload validation, and integration tests using real SQLite files and HTTP. These branch changes are implemented but are **not yet CI-verified**. Node support is pinned to `>=22.13.0` for `node:sqlite`. No model execution, browser, scheduler, graphical Bot PC, task engine, or multi-agent coordination is implemented. The reverse-engineering checklist remains open.
