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
