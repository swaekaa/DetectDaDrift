# Code0 Usage Log

This document records genuine development sessions assisted by the **Code0** (`frigga.code0`) VS Code extension during the build of **DetectDaDrift**.

## Session Entry Template

```markdown
### Activity N: <Development Task>
- **Date:** YYYY-MM-DD
- **Context Given to Code0:**
- **What Code0 Suggested / Changed:**
- **Independent Review Performed:**
- **Tests / Verification Run:**
- **Final Outcome:**
- **What I Learned:**
```


---

### Activity 1: JWT Authentication, Ownership Middleware, and Project CRUD APIs
- **Date:** 2026-12-12
- **Context Given to Code0:** Provided existing Express ES module backend structure (`server/src/config/env.js`, `AppError.js`, `errorMiddleware.js`, `routes/index.js`), standardized `{ success, data }` / `{ success, error }` response envelope, and exact requirements for `User` and `Project` models, Zod validators, JWT auth, ownership enforcement, and isolated Supertest integration tests. (Switched from Plan Mode to direct Agent execution after hitting a missing local `.code0/plans` folder loop.)
- **What Code0 Suggested / Changed:**
  - Installed `bcryptjs`, `jsonwebtoken`, `zod`, and devDependency `mongodb-memory-server` in `server/`.
  - Extended `server/src/config/env.js` with `jwtSecret` (test-only fallback when `NODE_ENV=test`) and `jwtExpiresIn`.
  - Created `User.js` (`passwordHash` with `select: false`, unique lowercase `email`) and `Project.js` (compound unique index `{ owner: 1, name: 1 }`).
  - Implemented Zod validators (`authValidator.js`, `projectValidator.js`), `validateMiddleware.js`, `authMiddleware.js`, `ownershipMiddleware.js`, services (`authService.js`, `projectService.js`), controllers, routes (`/api/auth/*`, `/api/projects/*`), and `authAndProjects.test.js`.
- **Independent Review Performed:**
  - Verified `passwordHash` is excluded at schema level (`select: false`), explicitly stripped in `toPublicUser()`, and only selected on login (`+passwordHash`).
  - Verified cross-user `GET`, `PATCH`, and `DELETE` requests against `/api/projects/:projectId` return `403 FORBIDDEN`.
  - Caught that `ownershipMiddleware.js` performed `await Project.findById(...)` without a `try/catch` block (risking an unhandled rejection in Express 4 if MongoDB errors); added `try/catch` forwarding errors to `next(err)`.
  - Removed obsolete `.gitkeep` files from `models/` and `validators/` and reverted a stray trailing-newline diff in root `package.json`.
- **Tests / Verification Run:**
  - Executed `npm test` (`vitest run`): **2 test files passed, 14/14 tests passed** (`health.test.js`: 3 tests, `authAndProjects.test.js`: 11 tests covering registration, duplicate email `409`, login/invalid credentials `401`, `/me`, logout, Project CRUD, malformed ID `400`, missing ID `404`, validation errors `400`, and cross-user `403`).
- **Session Telemetry & Operational Note:**
  - **Code0 Session Stats:** ~10m duration, ~226k tokens, 102 tool calls (OpenRouter free-model quota reached `84 / 50` daily requests on this turn due to multi-tool iterations).
  - **Code0 Operational Note:** `JWT_SECRET` must be set in `server/.env` for non-test runs (the built-in fallback applies only when `NODE_ENV=test`); already configured locally in `server/.env` with a 64-char random hex secret.
- **What Code0 Got Stuck On & How We Resolved It:**
  - **Blocker:** On the first attempt, Code0 ran in **Plan Mode** and entered an infinite reasoning loop trying to execute `code0_plan_submit` to `C:/Users/Ekaansh/.code0/plans/task2-auth-projects.md`, which failed repeatedly because `C:\Users\Ekaansh\.code0\plans` did not exist and Code0 could not create directories outside the workspace.
  - **Resolution:** Verified via `Test-Path` that `.code0/plans` was missing, stopped the looping thread, started a fresh Code0 chat switched out of Plan Mode into direct Agent execution, and passed a tightened step-by-step prompt instructing it to edit `server/` directly without entering plan mode.
- **Feedback on Code0 Performance:**
  - **Strengths:** Once out of Plan Mode, Code0 respected all scope boundaries (did not touch `client/` or future modules), followed the layered `routes -> middleware -> controllers -> services -> models` architecture, used `mongodb-memory-server` cleanly for isolated integration tests, and avoided leaving stray root dependencies.
  - **Gaps / Improvements Needed:** High tool/token overhead (`102 tools`, `226k tokens` for a single backend module) due to repeated planning/tool retries, plus minor review items caught manually (`ownershipMiddleware.js` missing `try/catch` for Express 4 async errors, and leftover `.gitkeep` / `package.json` whitespace edits).
- **Final Outcome:** Authentication and ownership-scoped Project CRUD APIs are implemented, reviewed, and verified locally.
- **What I Learned:** In Express 4, `async` middleware functions do not automatically forward rejected promises to the centralized error handler unless wrapped in `try/catch` or an async wrapper; also, separating `select: false` at the Mongoose schema layer with explicit service-level sanitization prevents accidental credential leaks. Giving AI agents smaller, direct non-plan prompts prevents tool loops and conserves API quota.

---

### Activity 2: Frontend Utility Unit Tests (`formatters.js` & `severity.js`)
- **Date:** 2026-12-12
- **Context Given to Code0:** Instructed Code0 in Agent mode (non-plan) with exact file paths (`client/package.json`, `client/src/utils/formatters.js`, `client/src/utils/severity.js`) and strict boundaries not to touch `server/` or React components.
- **What Code0 Suggested / Changed:**
  - Installed `vitest@^2.1.9` as a `devDependency` in `client/package.json` (pinning to match `server/` instead of newer 5.x defaults) and added `"test": "vitest run"`.
  - Created `client/tests/utils.test.js` with 19 unit tests covering `formatBytes`, `formatValue` (including `{ __driftType: 'unknown', raw }` rendering), `getApiErrorMessage` (nested `error.details`, message-only errors, and fallbacks), `SEVERITY_META`, and `FINDING_STATUS_META`.
- **Independent Review Performed:**
  - Read `client/package.json` and `client/tests/utils.test.js` completely to verify zero backend/component files were modified, assertions test actual edge cases (`0 B`, `null` vs `undefined`, `0` numeric value in `formatValue`), and Vitest version matches `server/`.
  - Updated root `package.json` so `npm test` runs both `server` and `client` Vitest suites.
- **Session Telemetry:**
  - **Code0 Session Stats:** ~2m 56s duration, ~57k tokens, 10 tool calls (`94 / 50` OpenRouter daily free-model count — drastically lower overhead than Activity 1 because of exact file paths and non-plan direct execution).
- **Tests / Verification Run:**
  - Executed `npm --prefix client test`: **1 test file passed, 19/19 tests passed**.
- **Final Outcome:** Frontend utility tests added, independently verified, and integrated into root test scripts.
- **What I Learned:** Scoping Code0 prompts with exact input files and explicit non-plan constraints cuts tool calls by ~90% (from 102 down to 10) and eliminates reasoning loops; pinning test runner major versions across monorepo packages avoids environment mismatches.

---

### Activity 3: Deterministic Risk Rules Reference UI (`RiskRulesReference.jsx` & `Settings.jsx`)
- **Date:** 2026-12-12
- **Context Given to Code0:** Provided exact read targets (`server/src/services/risk/rules.js`, `client/src/components/drift/SeverityBadge.jsx`, `client/src/pages/Settings.jsx`) and asked Code0 in Agent mode to render a compact reference table of all 12 deterministic risk rules inside `Settings.jsx` without modifying backend files or other pages.
- **What Code0 Suggested / Changed:**
  - Created `client/src/components/drift/RiskRulesReference.jsx` listing all 12 rules in priority evaluation order, reusing `SeverityBadge` (with a `SeverityCell` helper showing `"High or Medium"` for context-dependent resource add/remove rules) and matching existing dark-SaaS Tailwind tokens.
  - Updated `client/src/pages/Settings.jsx` to render `<RiskRulesReference />` between the "Platform Scope & Safety Guarantees" and "Live Backend Diagnostics" cards.
- **Independent Review Performed:**
  - Read `RiskRulesReference.jsx` and `Settings.jsx` line-by-line to verify all 12 rule IDs, evaluation order, and context-dependent escalations accurately match `server/src/services/risk/rules.js` (zero fabricated rules).
  - Verified no backend files or unrelated pages were modified. (Noted minor literal backticks in `trigger` strings as harmless plain-text formatting.)
- **Session Telemetry:**
  - **Code0 Session Stats:** ~1m 37s duration, ~19k tokens, 9 tool calls (`103 / 50` OpenRouter daily free-model count).
- **Tests / Verification Run:**
  - Executed `npm --prefix client run build` (`vite build` succeeded, 2,289 modules transformed) and `npm --prefix client test` (**19/19 tests passed**).
- **Final Outcome:** Engineers can inspect every deterministic severity rule directly from the Settings page.
- **What I Learned:** Reusing existing UI primitives (`SeverityBadge`) and providing exact read targets keeps Code0 fast (`1m 37s`, `9 tools`) and keeps UI styling consistent across pages.

---

### Activity 4: Report Exporter Unit Tests (`reportExporter.test.js`)
- **Date:** 2026-12-12
- **Context Given to Code0:** Provided exact read targets (`server/src/services/reporting/reportExporter.js` and `server/tests/unit/driftEngineAndRisk.test.js`) and requested standalone unit tests for `buildScanReport` covering JSON, Markdown, and empty-findings edge cases without touching any source files.
- **What Code0 Suggested / Changed:**
  - Created `server/tests/unit/reportExporter.test.js` with 9 unit tests validating default JSON output (`comparisonMode: 'snapshot_comparison'`, metadata, nested object/null serialization), Markdown output (headers, summary table counts, severity headings, compact JSON/null formatting), and empty-findings handling.
- **Independent Review Performed:**
  - Read `server/tests/unit/reportExporter.test.js` completely and checked `git status` to verify no source files (`reportExporter.js`, other backend modules, or `client/`) were altered.
  - Confirmed assertions verify real contract invariants including `comparisonMode === 'snapshot_comparison'` and Markdown no-drift fallback text.
- **Session Telemetry:**
  - **Code0 Session Stats:** ~40s duration, ~24k tokens, 6 tool calls (`109 / 50` OpenRouter daily free-model count).
- **Tests / Verification Run:**
  - Executed `npm test`: **7 server test files passed (43/43 tests)** and **1 client test file passed (19/19 tests)** — **62/62 total tests passed**.
- **Final Outcome:** All 4 planned Code0 development activities are completed, independently reviewed, and verified.
- **What I Learned:** Designing pure report formatting functions decoupled from Express `res` makes exhaustive edge-case testing trivial (`17ms` execution) and prevents regressions in downloadable compliance artifacts.
