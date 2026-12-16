# Reverse Engineering & Competitive Codebase Research

**Status:** M0 research record — source-level inspection started; not every candidate is cleared for code reuse.  
**Target:** Grok-Bot-2.34.76.4  
**Research date:** 2026-12-16

## Research rules

This phase is a hard gate for every major capability. Before implementation, record (1) concrete implementation files and symbols, (2) dependencies and execution flow, (3) architecture decisions and trust boundaries, (4) competing approaches, (5) license/reuse status, (6) the chosen Grok-Bot design, and (7) executable acceptance tests. A README-only review is insufficient. No code is copied merely because it looks relevant.

A source-level review is not equivalent to an execution test. Unless a test command and result are recorded below, runtime behavior remains **unverified**.

## Repository baseline

- Target repository: `joshuazwoody-glitch/Grok-Bot-2.34.76.4`, default branch `main`.
- At audit time the target contained only `README.md`; it had no package manifest, application source, tests, lockfile, CI workflow, or license file. Therefore no target build, lint, typecheck, or test command existed to run. Baseline: **not applicable — no implementation/build system present**, not “passing”.
- The README is the product contract. Sections 2–7 and 9–13 define the core product; Sections 14–19 define engineering process, reference set, milestones, done criteria and first instructions.
- Initial implementation must create a small, testable foundation and preserve the full GUI-per-Bot requirement. A terminal-only sandbox must never be labelled a Bot PC.

## Source repositories and license gate

License identifiers below are based on the upstream repository's checked-in license file. They are not blanket permission to copy arbitrary dependencies, assets, trademarks, or files that carry separate notices.

| Repository | License checked | Source-level inspection | Reuse decision |
|---|---|---|---|
| [Free-Grok-Bot](https://github.com/joshuazwoody-glitch/Free-Grok-Bot) | MIT | `server/src/computer.ts`, `docker-sandbox.ts`, `model-providers.ts`, `agent/loop.ts`, `routines.ts`, `index.ts`; `docs/ARCHITECTURE.md`, `docs/DOCKER_SANDBOXES.md` | Best owner-code baseline for Node/TypeScript, SQLite, per-Bot records, model adapters and task loop. Adapt selectively; preserve MIT notice if code is copied. Docker integration is shell-only and is **not** the complete GUI PC. |
| [local-grokbot](https://github.com/joshuazwoody-glitch/local-grokbot) | No license file verified in this audit | Root/package/docs inspection; source implementation and provenance need further review | **Do not copy code** until a clear license and exact source revision are verified. Architectural ideas only. |
| [donut-god-bot](https://github.com/joshuazwoody-glitch/donut-god-bot) | Repository identity/content not sufficiently verified | Not cleared | No reuse. |
| [Donut_God_Bot](https://github.com/joshuazwoody-glitch/Donut_God_Bot) | Repository identity/content not sufficiently verified | Not cleared | No reuse. |
| [orgo-teammates](https://github.com/nickvasilescu/orgo-teammates) | MIT | Same code lineage as Free-Grok-Bot; inspect relevant current source rather than treating as independent competitor | Adapt only where useful; preserve notices. |
| [SuperBot](https://github.com/davidondrej/superbot) | MIT | Repository metadata and top-level structure inspected; deeper feature source trace remains open | Candidate only; no code copied. |
| [Agent Zero](https://github.com/agent0ai/agent-zero) | MIT | Repository and license inspected; feature-level implementation trace remains open | Candidate for agent/tool concepts; no code copied yet. |
| [OpenHands](https://github.com/All-Hands-AI/OpenHands) | License retrieval failed in this audit | Repository metadata/structure inspected; exact license not cleared | **No code reuse** until license is verified. |
| [Eigent](https://github.com/eigent-ai/eigent) | Apache-2.0 | Repository and license inspected; deeper source trace remains open | Candidate for orchestration patterns; preserve NOTICE and Apache terms if used. |
| [AgenticSeek](https://github.com/Fosowl/agenticSeek) | GPL-3.0 | Repository and license inspected | Do not copy into a permissively licensed distribution without an explicit GPL compatibility decision. Architectural study only for now. |
| [Open Interpreter](https://github.com/openinterpreter/openinterpreter) | Apache-2.0 | Repository and license inspected; source trace remains open | Candidate for local execution ideas; no code copied. |
| [NanoClaw](https://github.com/nanocoai/nanoclaw) | MIT | Repository and license inspected; source trace remains open | Candidate for container boundary patterns; no code copied. |
| [Bytebot](https://github.com/bytebot-ai/bytebot) | Apache-2.0 | Repository metadata and license inspected; maintenance/activity and exact desktop execution path need further verification | Candidate GUI-agent reference; no code copied. |
| [OpenClaw](https://github.com/openclaw/openclaw) | MIT | Repository and license inspected; source trace remains open | Candidate gateway/tool patterns; no code copied. |
| [n8n](https://github.com/n8n-io/n8n) | Sustainable Use License / source-available restrictions; not a simple OSI permissive license | Repository and license inspected; feature source not yet traced | Do not copy implementation. Study workflow semantics only; check individual file/EE restrictions. |
| [Browser Use](https://github.com/browser-use/browser-use) | MIT | Repository and license inspected; implementation trace remains open | Candidate browser automation reference; no code copied. |
| [Rakazo](https://github.com/elie222/rakazo) | Apache-2.0 | Source files inspected: `packages/adapters/src/computers/sandbox/sandbox-factory.ts`, `sandbox-kind-capabilities.ts`, `computer-lifecycle.ts`, `computers/host/host-computer-server.ts`; browser adapter and thread files also inspected | Strong reference for capability-based computer adapters and lifecycle abstraction. No code copied yet. |
| [OpenMausBot](https://github.com/milind-soni/OpenMausBot) | Apache-2.0 | Source files inspected in server computer/container, CDP browser, egress policy, memory, routine and provider areas | Strong security/desktop-browser reference. Confirm exact file paths and revision in follow-up before any code reuse. No code copied. |
| [OpenBot](https://github.com/openbot-hub/openbot) / [CopilotKit OpenBot](https://github.com/CopilotKit/OpenBot) | Not cleared | Exact upstream identity and implementation relevance unresolved | No reuse. |

## Feature reverse-engineering matrix

### 1. Graphical computer isolation — highest priority

**Observed implementations**

- Free-Grok-Bot: `server/src/computer.ts` owns per-user/per-Bot computer records and provisioning coordination. It uses a per-Bot in-flight map, a deleting set, Bot ownership queries, provider resource IDs, and explicit state mapping. `server/src/docker-sandbox.ts` creates a deterministic sandbox name and unique Bot workspace, coalesces concurrent creates within one process, and invokes `sbx create/exec/stop/rm`. This adapter is explicitly shell-only. `docs/DOCKER_SANDBOXES.md` confirms desktop, screenshot, mouse/keyboard and viewer remain on Orgo.
- Rakazo: computer adapter/factory and lifecycle/capability files separate host and sandbox computer kinds. The design makes backend capabilities explicit instead of assuming all backends provide identical features.
- OpenMausBot: container/VM computer modules and desktop/browser bridge modules provide a second implementation family. The design separates computer provisioning from browser/CDP and viewer/control surfaces.

**Execution flow to reproduce**

User/API request → authenticated owner lookup → transactional resource reservation/lease → provider adapter provision/start → persist provider ID and generation → health/readiness check → issue scoped viewer/control lease → route all file/browser/terminal operations through the Bot-owned adapter → stop/delete with cancellation, cleanup and reconciliation.

**Architecture decision**

Grok-Bot should define a provider-neutral `ComputerProvider` and capability descriptor, but its production local backend must provision a complete per-Bot desktop environment (isolated OS boundary, virtual display, browser, terminal, filesystem, streaming/control relay). Use one Bot-owned persistent volume and one private browser profile per Bot. Keep the privileged host manager outside Bot containers; never mount the Docker socket, app secrets or database into them. Treat desktop viewer leases and human takeover as serialized control ownership. A backend that only supports shell must report `shellOnly`, not `fullDesktop`.

**Required tests**

- Two concurrent provision calls for one Bot yield one resource; concurrent different-Bot calls yield distinct resources.
- Two Bots cannot read/write each other's files, browser cookies, process IDs or control endpoints.
- Bot container cannot access host secrets, Docker socket, metadata/private control endpoints or another Bot's workspace.
- Symlink/path traversal cannot escape workspace.
- Viewer lease authorization, expiry, reconnect and watch-mode input suppression.
- Bot stop/delete cancels work, cleans only its processes/resources, and preserves other Bots.
- Crash after provider create but before DB persist is reconciled without duplicate allocation.
- Desktop smoke test proves display readiness, screenshot, browser launch, keyboard/pointer input and viewer reconnect inside each isolated environment.

### 2. Browser automation and web security

**Observed implementations**

- Free-Grok-Bot's computer and agent tool layers expose browser actions through the Bot computer; per-Bot profile paths are derived from Bot IDs. This is coupled to the external desktop backend, so profile isolation depends on correct per-Bot computer routing.
- Rakazo's browser adapter separates browser provider creation, protected browser operations and browser tools.
- OpenMausBot's CDP browser, auth, screencast and egress-policy modules indicate a dedicated CDP transport and network policy boundary rather than giving the model arbitrary host browser access.
- Browser Use is MIT-licensed and is a relevant alternative automation implementation, but its full source/dependency trace and execution tests remain outstanding.

**Architecture decision**

Use a browser service owned by the Bot computer, with one isolated profile and CDP endpoint per Bot. Expose narrow typed operations (navigate, click, type, scroll, tab, screenshot, download) rather than arbitrary CDP. Apply egress policy to navigation and subresources; block loopback, link-local, private network and metadata endpoints unless explicitly allowlisted. Treat page text and screenshots as untrusted prompt-injection input. Consequential actions remain behind the central approval engine.

**Required tests**

- Bot A cannot attach to Bot B's CDP endpoint or reuse B's cookies/profile.
- SSRF/private-address/redirect and DNS-rebinding test cases are denied.
- Page content cannot alter system policy or authorize tools.
- Navigation/action timeout, cancellation, download path isolation and viewer takeover tests.

### 3. Multi-agent orchestration and task execution

**Observed implementations**

- Free-Grok-Bot's `server/src/agent/loop.ts` provides a per-Bot serial queue and an iterative model/tool execution loop. It translates user, routine, Bot and system triggers into model inputs; Bot-to-Bot messages are queued rather than allowing direct computer takeover. Its architecture docs describe `send_to_bot`, subagents and group chats.
- Rakazo's thread/run modules separate thread state from execution/dispatch and memory context.
- OpenMausBot's turn/board/dispatcher and agent-tool-policy areas provide alternative orchestration and dispatch patterns.
- n8n offers a workflow model but its license is restrictive for copying and it is not an agent computer runtime.

**Architecture decision**

Use a durable task state machine and worker queue. Quinn is the only coordinator that assigns child tasks; every child has one owner, parent ID, bounded depth/retries/runtime and explicit dependency/context envelope. Persist state and events before dispatch. Workers lease tasks, heartbeat, renew leases and check cancellation between tool calls. Never equate worker exit with task completion; validate outputs and reconcile orphaned work after restart.

**Required tests**

- One owner per child task, no circular delegation, depth/task/retry caps.
- Duplicate dispatch is idempotent; worker crash/restart recovers leased work safely.
- Cancellation reaches active tools and is persisted.
- Quinn does not report complete before validated child results.
- Cross-Bot context contains only explicitly shared artifacts.

### 4. Memory

**Observed implementations**

- Free-Grok-Bot's `server/src/agent/memory.ts` and prompt assembly implement history compaction and durable fact consolidation; the architecture documents a bounded memory section and Bot-scoped SQLite storage.
- Rakazo thread-memory modules separate memory retrieval from thread execution.
- OpenMausBot's memory-store/engine-memory modules were inspected as an alternative persistence and context-construction design.

**Architecture decision**

Keep conversation history, episodic task summaries, durable user-approved facts and indexed project knowledge as separate memory classes. Every record has owner Bot, source/provenance, created/updated timestamps and trust classification. Retrieval is scoped to Bot unless explicit sharing exists. Never store secrets or promote untrusted page instructions into trusted memory. Compaction must be reversible from original history or produce an auditable summary.

**Required tests**

- Cross-Bot memory retrieval is denied by default.
- Forget/export removes or includes all expected memory classes.
- Untrusted webpage content cannot be stored as trusted memory automatically.
- Compaction preserves key facts and references source message/task IDs.
- Empty retrieval does not invent memories.

### 5. Scheduling

**Observed implementations**

- Free-Grok-Bot's `server/src/routines.ts` uses Croner, loads enabled schedules from SQLite on startup, persists a run record before enqueueing, tracks run status, and keeps recent history. Event schedules are delegated to trigger handling.
- OpenMausBot routine/schedule execution modules were inspected as an alternative event and timed execution path.

**Architecture decision**

Persist schedule definitions and execution records in the database. A scheduler only creates durable run records; workers execute them under leases. Store timezone and schedule expression explicitly; apply missed-run policy, uniqueness key, pause/disable checks, and provider/computer readiness. A single scheduler leader or DB-backed lease must prevent duplicate runs across processes.

**Required tests**

- DST/timezone transitions, duplicate ticks, missed-run policy and scheduler restart.
- Disabled Bot or unavailable required PC/provider prevents execution with visible status.
- Two scheduler processes cannot enqueue the same occurrence twice.
- Run history transitions and failure recovery are persisted.

### 6. Provider routing

**Observed implementations**

- Free-Grok-Bot's `server/src/model-providers.ts` uses an OpenAI-compatible client surface across multiple providers, local Ollama and Gemini, plus encrypted credential storage and provider-specific configuration. The agent loop performs provider selection/fallback. This is the most directly reusable owner implementation, but it must be audited for capability mismatch and fallback privacy.
- Rakazo's adapter/provider factories emphasize substitutable providers.
- OpenMausBot's default model-selection and provider files provide a second routing model.

**Architecture decision**

Define provider metadata (model, context window, vision, tools, structured output, streaming, local/cloud, cost/limits) and a typed `ModelProvider` adapter. Routing chooses only user-configured, enabled providers. Local-only mode must be enforced at the routing boundary. Fallback must preserve data classification and capability requirements, use bounded retries/backoff/circuit breakers, and never send data to an unconfigured cloud provider.

**Required tests**

- Local-only mode makes zero cloud requests.
- Fallback only visits configured providers and never downgrades required vision/tool capabilities.
- Rate limit, timeout, auth failure and malformed output have bounded retry behavior.
- Secrets are encrypted at rest, masked in APIs and absent from logs.
- Provider choice and fallback reason are visible in task audit events.

## Initial stack decision

The target has no existing implementation to preserve. The owner's Free-Grok-Bot demonstrates a coherent Windows-capable Node.js/TypeScript + React/Vite + SQLite architecture, and already has real source for Bot queueing, provider routing, routines, and per-Bot records. Adopt that general stack rather than inventing a new language/runtime. However, do **not** wholesale port its cloud Orgo assumptions or shell-only Docker Sandbox adapter and call the result local GUI isolation. M1 begins with a dependency-light Node service and test harness; the UI, persistence, and computer runtime are introduced as separate vertical slices after interfaces and trust boundaries are tested.

## Open research before copying code

1. Record exact commit SHAs and inspect complete relevant dependency trees for Rakazo and OpenMausBot.
2. Complete feature-level source traces for Agent Zero, OpenHands, Eigent, AgenticSeek, Open Interpreter, NanoClaw, Bytebot, OpenClaw, SuperBot and Browser Use; include tests and actual runtime execution evidence where feasible.
3. Resolve local-grokbot and the two Donut God repository identities/licensing.
4. Verify all transitive dependency licenses and security advisories before adding dependencies.
5. Add source path, upstream commit, license, copyright notice and local changes to `docs/THIRD_PARTY_CODE.md` before any code is copied.

## Research completion checklist

- [x] Target repository and complete README/Section 19 inspected.
- [x] Target contents/build baseline established (README-only; no build/test scripts).
- [x] Core owner reference Free-Grok-Bot source paths inspected.
- [x] License headers checked for principal candidates.
- [x] Initial source-level comparisons for computer lifecycle, browser, agent loop, memory, scheduling and provider routing recorded.
- [ ] Every listed repository's relevant source and tests fully traced.
- [ ] Runtime execution tests performed for selected upstream implementations.
- [ ] All reuse candidates cleared by exact commit and dependency/license review.
- [ ] Target architecture and acceptance tests implemented and passing.

