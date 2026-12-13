# drift

**drift** is a deterministic, snapshot-based **Infrastructure Configuration Drift Detection and Monitoring Platform** built with the **MERN** stack (MongoDB, Express, React, Node.js).

It helps DevOps, platform, and security teams detect, classify, triage, and audit configuration differences between **Desired** Infrastructure-as-Code (Terraform `.tf` HCL2 / `.tf.json` / canonical JSON) baselines and **Observed** configuration snapshots—without relying on regex hacks or non-deterministic LLM guesses.

> **Important Scope Distinction:** v1 performs deterministic **configuration snapshot comparison** (uploaded, pasted, or simulated observed snapshots). It does not poll live cloud provider APIs, store cloud credentials, or auto-execute `terraform apply`.

---

## Key Features

- **Authentication & Multi-User Isolation:** JWT Bearer authentication (`bcryptjs` password hashing, `select: false` hash projection) and strict per-project / per-resource ownership checks (`403 FORBIDDEN` on cross-user access).
- **Project Workspaces:** Create, edit, search, and cascade-delete infrastructure projects scoped by provider (`aws`, `gcp`, `azure`, `kubernetes`, `github`, `gitlab`, `docker`) and environment (`dev`, `staging`, `prod`).
- **HCL2 & JSON Ingestion + Immutable Snapshots:**
  - Upload `.tf` / `.json` files (Multer, 2 MB cap) or paste configurations directly.
  - Parses HCL2 via `@cdktf/hcl2json` (WebAssembly `hcl2json` wrapper) and normalizes resources into canonical sorted JSON with SHA-256 `contentHash` and monotonic immutable versions.
  - Eliminates formatting/comment/key-order false positives and flags unresolved `${var.*}` expressions as `unknown_value` with warnings.
- **Pure Deterministic Drift Engine:** Detects `resource_added`, `resource_removed`, `attribute_added`, `attribute_removed`, `attribute_modified`, nested object diffs, set-like vs. ordered array changes, `type_mismatch`, and `unknown_value`.
- **Explainable Rule-Based Risk Classification:** 12 prioritized rules (`critical`, `high`, `medium`, `low`, `info`) covering public access exposure, `0.0.0.0/0` wildcard CIDR ingress, disabled encryption/TLS, widened security groups, disabled monitoring/backups, stateful resource removal, and compute scaling—each with deterministic explanations and manual remediation guidance.
- **Scan Management, Triage & Report Export:** Run scans across snapshot versions, filter findings by severity/status/resource, inspect side-by-side Desired vs. Observed JSON diffs, update triage status (`open`, `acknowledged`, `resolved`, `ignored`), and download **JSON** or **Markdown** reports.
- **Audit Trail & Analytics Dashboard:** Immutable `AuditLog` feed, Dark/Light theme toggle, `1D` / `1W` / `1M` / `By Scan` drift activity charts, Resource/Provider/Project hotspots, Structural Change Types, Severity Distribution, Triage & Resolution chart, Top Triggered Rules, and Open Critical & High Risk Queue.
- **One-Click Demo Workspace Seeder (`POST /api/demo/seed`):** Seeds 3 multi-cloud projects (`aws`, `gcp`, `kubernetes`) through the real HCL2 parser and drift engine with historical timestamps across 1D/1W/1M windows so evaluators can explore live persisted analytics immediately.

---

## Technologies Used

- **Frontend:** React 18, Vite 6, Tailwind CSS 3, React Router v6, Axios, Recharts 3, Lucide React, Vitest
- **Backend:** Node.js (ES Modules), Express 4, Mongoose 8, `@cdktf/hcl2json`, Zod, `bcryptjs`, `jsonwebtoken`, Multer, Helmet, CORS, Morgan
- **Database & Testing:** MongoDB Atlas, Vitest, Supertest, `mongodb-memory-server`

---

## Application Architecture

```mermaid
flowchart LR
    UI["React + Vite + Tailwind (client/)"] -->|HTTPS REST + JWT| API["Express API (server/)"]
    subgraph Backend ["Node.js ES Module Backend"]
        API --> MW["Helmet, CORS, Auth, Ownership & Zod/Multer"]
        MW --> CTRL["Thin Controllers"]
        CTRL --> SVC["Services (Snapshot, Scan, Audit, Dashboard, Demo)"]
        SVC --> PURE["Pure Parser, Normalizer, Diff Engine & Risk Rules"]
    end
    SVC --> DB[("MongoDB Atlas")]
```

```text
DetectDaDrift/
├── client/                     # React + Vite + Tailwind frontend
│   ├── public/                 # drift-logo.png favicon
│   ├── src/
│   │   ├── components/         # Layout (Sidebar, Header, RightActivityRail), charts, drift, ui
│   │   ├── context/            # AuthContext, ThemeContext (dark/light)
│   │   ├── pages/              # Dashboard, Projects, ProjectDetails, Scans, ScanDetails, AuditLogs, Settings, Login, Register
│   │   ├── services/           # Axios API clients
│   │   └── utils/              # Formatters & severity tokens
│   ├── tests/                  # Frontend Vitest unit tests (19 tests)
│   └── vercel.json             # SPA route rewrite config
├── server/                     # Node.js + Express + Mongoose backend
│   ├── src/
│   │   ├── config/             # Zod env config + MongoDB connection
│   │   ├── controllers/        # HTTP request/response handlers
│   │   ├── middleware/         # JWT auth, ownership, Multer upload, Zod validation, error handler
│   │   ├── models/             # User, Project, Snapshot, Scan, DriftFinding, AuditLog
│   │   ├── routes/             # REST route definitions
│   │   ├── services/           # parser/, drift/, risk/, reporting/, project/snapshot/scan/audit/dashboard/demo
│   │   └── validators/         # Zod request & query schemas
│   └── tests/                  # Unit + Supertest/MongoMemoryServer integration tests (44 tests)
├── docs/                       # Architecture, DB, API, Testing & Code0 Usage docs
├── render.yaml                 # Render backend deployment blueprint
└── package.json                # Root dev/build/test scripts
```

Detailed documentation:
- [System Architecture](docs/architecture.md)
- [Database Design](docs/database-design.md)
- [REST API Documentation](docs/api-documentation.md)
- [Testing Strategy & Known Limitations](docs/testing-strategy.md)
- [Code0 Usage Log (Full Session Records)](docs/code0-usage.md)

---

## Setup & Installation

### Prerequisites
- Node.js `v20.9+` (developed on `v24.18.0`) and npm `10+`
- A MongoDB Atlas cluster URI (free M0 tier works; server boots in degraded mode if omitted)

### 1. Clone & Install Dependencies
```bash
git clone https://github.com/swaekaa/DetectDaDrift.git
cd DetectDaDrift
npm run install:all
```

### 2. Configure Environment Variables
Create `server/.env` (using [server/.env.example](server/.env.example) as reference):
```env
PORT=5000
NODE_ENV=development
CLIENT_URL=http://localhost:5173
MONGODB_URI=mongodb+srv://<username>:<password>@<cluster-url>/detectdadrift?retryWrites=true&w=majority
JWT_SECRET=replace_with_a_long_random_secret_min_32_chars
JWT_EXPIRES_IN=1d
```
*(Optional)* Create `client/.env` if pointing to a remote backend instead of the Vite dev proxy:
```env
VITE_API_BASE_URL=/api
```

---

## Running & Testing the Application

### Start Development Servers (Frontend + Backend)
```bash
npm run dev
```
- **Frontend UI:** `http://localhost:5173`
- **Backend API:** `http://localhost:5000` (Health Check: `GET http://localhost:5000/api/health`)

### Walkthrough to Try Live
1. Open `http://localhost:5173` and create an account on `/register`.
2. On **Overview**, click **Load Demo Data** to populate 3 realistic multi-cloud projects (`aws`, `gcp`, `kubernetes`) and switch between **`1D`**, **`1W`**, **`1M`**, and **`By Scan`** timeframes, or toggle Dark/Light theme from the top bar.
3. Open any project (or create your own), paste/upload `.tf` snapshots (or click **Sample Desired .tf** / **Sample Observed .tf**), run **Execute Drift Scan**, inspect diffs, triage finding statuses, and export **JSON** or **Markdown** reports.

### Run Automated Tests & Production Build
```bash
npm test            # Runs server (44 tests) + client (19 tests) = 63 tests
npm run build       # Production Vite bundle check
```

---

## Screenshots & Walkthrough

### Animated Walkthrough (`drift`)
![drift Walkthrough](docs/screenshots/walkthrough.gif)

### 1. Overview Dashboard & Multi-Dimensional Analytics (Dark Mode)
| Overview KPIs, `1M` Drift Activity & Hotspots | Structural Change Types, Severity, Triage & Risk Queue |
| :---: | :---: |
| ![Overview Top](docs/screenshots/01-overview-dark-top.jpg) | ![Overview Analytics](docs/screenshots/02-overview-dark-analytics.jpg) |

### 2. Project Management & Immutable Snapshot Ingestion
| Infrastructure Projects | Create Project Modal |
| :---: | :---: |
| ![Projects](docs/screenshots/03-projects-dark.png) | ![Create Project](docs/screenshots/04-create-project-modal.png) |

| Project Workspace & HCL2 Upload | Immutable Snapshot History & Scan Runner |
| :---: | :---: |
| ![Project Upload](docs/screenshots/05-project-workspace-upload.jpg) | ![Snapshot History](docs/screenshots/06-project-snapshot-history.jpg) |

### 3. Deterministic Drift Results & Finding Triage
| Scan Results & Findings Table | Side-by-Side Diff & Remediation Modal |
| :---: | :---: |
| ![Scan Results](docs/screenshots/07-scan-results.jpg) | ![Finding Diff Modal](docs/screenshots/08-finding-diff-modal.png) |

### 4. Scan History, Audit Logs & Risk Rules Reference (Light Mode)
| Scan History | Immutable Audit Logs |
| :---: | :---: |
| ![Scan History](docs/screenshots/09-scans-history-light.png) | ![Audit Logs](docs/screenshots/10-audit-logs-light.jpg) |

![Settings & Deterministic Risk Rules Reference](docs/screenshots/11-settings-risk-rules-light.jpg)

---

## Deployment Notes (Vercel Multi-Service or Render + Vercel)

- **Single-Project Vercel Services ([vercel.json](vercel.json)):** Import the repo root into Vercel; `client` (Vite) is served at `/` and `server` (Express entrypoint `src/app.js`) is routed at `/api/*` on the same domain. Set `MONGODB_URI`, `JWT_SECRET`, and `JWT_EXPIRES_IN=1d` in Vercel Environment Variables (`VITE_API_BASE_URL` defaults to `/api` automatically).
- **Standalone Backend (Render):** Blueprint provided in [render.yaml](render.yaml) (`rootDir: server`, `npm install`, `npm start`, health check `/api/health`). Set `MONGODB_URI`, `JWT_SECRET`, and `CLIENT_URL` (your Vercel URL) in Render environment variables.
- **Standalone Frontend (Vercel):** Set root directory to `client`, build command `npm run build`, output directory `dist`, and `VITE_API_BASE_URL=https://<your-render-service>.onrender.com/api`. [client/vercel.json](client/vercel.json) handles SPA client-side route rewrites.

---

## AI Development Experience — Code0 (`frigga.code0`)

The [Code0 VS Code extension](https://marketplace.visualstudio.com/items?itemName=frigga.code0) was used across **4 specific, independently reviewed and tested development tasks** (recorded in full in [docs/code0-usage.md](docs/code0-usage.md)):

1. **JWT Authentication, Ownership Middleware & Project CRUD (`server/`):**
   - *How Code0 helped:* Implemented `User` and `Project` Mongoose models, Zod validators, `bcryptjs` + JWT auth routes, `ownershipMiddleware`, and 11 Supertest integration tests using `mongodb-memory-server`.
   - *Independent verification & blocker resolved:* Code0 initially looped in Plan Mode due to a missing local `~/.code0/plans` directory; switching to a direct Agent-mode prompt resolved it. Manual code review caught a missing `try/catch` around `await Project.findById(...)` in `ownershipMiddleware.js` for Express 4 async error safety and cleaned up placeholder files. Verified **14/14** backend tests passing.
2. **Frontend Utility Unit Tests (`client/tests/utils.test.js`):**
   - *How Code0 helped:* Installed `vitest@^2.1.9` (matching `server/`) and wrote 19 unit tests for `formatBytes`, `formatValue` (including `{ __driftType: 'unknown', raw }` rendering), `getApiErrorMessage`, `SEVERITY_META`, and `FINDING_STATUS_META`.
   - *Independent verification:* Reviewed every edge-case assertion (`0 B`, `null` vs `undefined`, `0` numeric rendering) and verified **19/19** client tests passing.
3. **Deterministic Risk Rules Reference UI (`RiskRulesReference.jsx` & `Settings.jsx`):**
   - *How Code0 helped:* Built the dark/light theme-aware reference table documenting all 12 rules from `server/src/services/risk/rules.js` in exact priority order and integrated it into `Settings.jsx`.
   - *Independent verification:* Cross-checked every rule ID, escalation note (`High or Medium`), and evaluation order against `rules.js`, and verified `vite build` + client tests passed.
4. **Scan Report Exporter Unit Tests (`reportExporter.test.js`):**
   - *How Code0 helped:* Wrote 9 unit tests validating `buildScanReport` across default JSON output (`comparisonMode: 'snapshot_comparison'`), Markdown summary tables/findings formatting, `null`/nested object serialization, and empty-drift fallback messaging.
   - *Independent verification:* Confirmed zero source files were touched (`git status`) and verified **43/43** server tests + **19/19** client tests passed after completion.

---

## Known Limitations

- **No Live Cloud Polling:** Compares uploaded/pasted/simulated configuration snapshots rather than querying live AWS, GCP, Azure, or Kubernetes APIs.
- **No Remote Module / `.tfvars` Resolution:** External Terraform modules and variable files are not evaluated; unresolved HCL expressions (`${var.*}`) are tagged as `unknown_value` (`info`) with warnings.
- **No Automated Remediation Execution:** Outputs deterministic remediation guidance for manual engineering review; never executes infrastructure mutations.
- **Payload Caps:** Snapshots are capped at 2 MB and 1,000 resources per snapshot.
