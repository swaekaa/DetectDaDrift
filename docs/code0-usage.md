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
- **Final Outcome:** Authentication and ownership-scoped Project CRUD APIs are implemented, reviewed, and verified locally.
- **What I Learned:** In Express 4, `async` middleware functions do not automatically forward rejected promises to the centralized error handler unless wrapped in `try/catch` or an async wrapper; also, separating `select: false` at the Mongoose schema layer with explicit service-level sanitization prevents accidental credential leaks.
