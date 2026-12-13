# System Architecture — DetectDaDrift (`drift`)

## 1. High-Level Overview

`DetectDaDrift` (UI product name: **`drift`**) is a full-stack MERN Infrastructure-as-Code (IaC) configuration drift detection platform. It compares **Desired** and **Observed** infrastructure configuration snapshots deterministically, classifies deviations using transparent security/operational rules, and maintains immutable snapshot history, scan records, and audit trails.

```mermaid
flowchart LR
    U["React + Vite + Tailwind UI (client/)"] -->|HTTPS REST + JWT| API["Express API (server/)"]
    subgraph Backend ["Node.js ES Module Backend"]
        API --> MW["Helmet, CORS, Auth & Ownership Middleware"]
        MW --> VAL["Zod & Multer Validation"]
        VAL --> CTRL["Thin Controllers"]
        CTRL --> SVC["Application Services"]
        SVC --> PARSER["Pure Parser & Normalizer (@cdktf/hcl2json + JSON)"]
        SVC --> ENGINE["Pure Drift Engine & Risk Classifier"]
    end
    SVC --> DB[("MongoDB Atlas")]
```

## 2. Drift Analysis Pipeline

The core comparison logic lives in `server/src/services/parser/`, `server/src/services/drift/`, and `server/src/services/risk/` with **zero Express or Mongoose imports**, making it independently unit-testable and reusable outside HTTP handlers.

```mermaid
sequenceDiagram
    participant Client
    participant API as Express Controller
    participant ScanSvc as scanService
    participant Engine as analyzeDrift (Pure)
    participant DB as MongoDB Atlas

    Client->>API: POST /api/projects/:projectId/scans
    API->>DB: Verify ownership & load Desired/Observed Snapshots
    API->>ScanSvc: runScan()
    ScanSvc->>DB: Create Scan (status: processing) + AuditLog
    ScanSvc->>Engine: compareConfigurations() -> classifyFindings()
    Engine-->>ScanSvc: Classified findings + severity summary
    ScanSvc->>DB: Bulk insert DriftFindings + update Scan (completed)
    ScanSvc->>DB: Append AuditLog (SCAN_COMPLETED)
    API-->>Client: 201 Created { scan, summary }
```

## 3. Frontend Architecture (`client/`)

- **Framework:** React 18, Vite 6, React Router v6, Tailwind CSS 3, Recharts 3, Lucide React, Axios.
- **Theming:** CSS-variable design tokens (`--color-canvas`, `--color-surface`, `--color-surface-muted`, `--color-border`, `--color-ink`, `--color-ink-muted`) toggled between SnowUI-inspired dark and light themes via `ThemeContext`.
- **Layout:** Fixed 3-pane shell (`AppLayout`) consisting of a left navigation `Sidebar`, top `Header` (breadcrumbs, search, theme toggle, health indicator, feed toggle), scrollable center workspace, and collapsible `RightActivityRail` backed by live `/api/health`, `/api/dashboard/stats`, and `/api/audit-logs`.
- **Auth State:** `AuthContext` persists the JWT in `localStorage`, hydrates `GET /api/auth/me` on boot, attaches `Authorization: Bearer <token>` via Axios request interceptors, and clears the session on `401` responses.

## 4. Backend Architecture (`server/`)

- **Layering:** `routes/` → `middleware/` (`authenticate`, `ownershipMiddleware`, `snapshotUploadMiddleware`, `validate`) → `controllers/` → `services/` → `models/`.
- **Error Handling:** Operational errors throw `AppError(message, statusCode, code, details)` and are formatted centrally by `errorMiddleware.js` into `{ success: false, error: { code, message, details } }`.
- **Security Controls:**
  - `bcryptjs` password hashing (12 salt rounds in non-test environments, `passwordHash` marked `select: false`).
  - Stateless JWT verification + per-project and per-resource ownership checks (`403 FORBIDDEN` on cross-user access).
  - `helmet`, environment-driven `cors`, 2 MB JSON/Multer upload cap, and `.tf`/`.json` file extension validation.

