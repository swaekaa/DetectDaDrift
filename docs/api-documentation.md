# REST API Documentation

Base URL: `/api`  
Response envelope:
- **Success:** `{ "success": true, "data": ..., "meta": { ... } }`
- **Paginated lists:** `data` contains the page's array of items, and `meta` contains `{ page, limit, total, totalPages }`.
- **Error:** `{ "success": false, "error": { "code": "...", "message": "...", "details": [...] } }`

---

## Health & Diagnostics
| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/` | Public | API service metadata & health pointer |
| `GET` | `/api/health` | Public | Returns API status (`ok` / `degraded`) and MongoDB connection state |

---

## Authentication (`/api/auth`)
| Method | Endpoint | Auth | Request Body / Notes |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/register` | Public | `{ name, email, password (min 8) }` → `201 { user, token }` (`409` duplicate email) |
| `POST` | `/api/auth/login` | Public | `{ email, password }` → `200 { user, token }` (`401` invalid credentials) |
| `GET` | `/api/auth/me` | JWT | Returns authenticated user profile (`200`) |
| `POST` | `/api/auth/logout` | JWT | Stateless logout acknowledgement (`200`) |

---

## Projects (`/api/projects`)
All project routes require `Authorization: Bearer <token>`. Single-project routes enforce ownership (`403 FORBIDDEN` for non-owners).

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/projects` | List authenticated user's projects sorted newest-first |
| `POST` | `/api/projects` | Create project (`name`, `description?`, `provider`, `environment`) → `201` (`409` duplicate name) |
| `GET` | `/api/projects/:projectId` | Get project metadata |
| `PATCH` | `/api/projects/:projectId` | Partial update (at least one field required) |
| `DELETE` | `/api/projects/:projectId` | Delete project and cascade-delete snapshots, scans, findings, and project audit logs |

---

## Snapshots (`/api/projects/:projectId/snapshots` & `/api/snapshots`)
| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/projects/:projectId/snapshots` | JWT + Owner | Accepts `multipart/form-data` (`file`: `.tf`/`.json`, max 2 MB) or JSON (`content`). Parses & normalizes config; returns `201` (`422 PARSE_ERROR` on invalid HCL/JSON). |
| `GET` | `/api/projects/:projectId/snapshots` | JWT + Owner | Paginated snapshot list (`?sourceType=desired\|observed&page=1&limit=20`). Omits `normalizedConfiguration`. |
| `GET` | `/api/snapshots/:snapshotId` | JWT + Owner | Full snapshot metadata + `normalizedConfiguration` + `parseWarnings`. |

---

## Scans, Findings & Reports (`/api/projects/:projectId/scans`, `/api/scans`, `/api/findings`)
| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/projects/:projectId/scans` | JWT + Owner | `{ desiredSnapshotId, observedSnapshotId }` (must be distinct and belong to project) → runs deterministic drift engine, saves findings, returns `201`. |
| `GET` | `/api/projects/:projectId/scans` | JWT + Owner | Paginated scans for project. |
| `GET` | `/api/scans` | JWT | Paginated scans across all user projects. |
| `GET` | `/api/scans/:scanId` | JWT + Owner | Scan details with populated snapshot metadata. |
| `GET` | `/api/scans/:scanId/findings` | JWT + Owner | Paginated findings (`?severity=&changeType=&status=&resourceId=&page=1&limit=25`). Returns `data: Finding[]` and `meta: { page, limit, total, totalPages }`. |
| `PATCH` | `/api/findings/:findingId` | JWT + Owner | `{ status: 'open' \| 'acknowledged' \| 'resolved' \| 'ignored' }`. |
| `GET` | `/api/scans/:scanId/export` | JWT + Owner | Download scan report (`?format=json\|markdown`). |

---

## Dashboard, Audit Logs & Demo Seeder
| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/dashboard/stats` | JWT | Live MongoDB aggregations: `totals`, `bySeverity`, `byChangeType`, `byStatus`, `byResourceType`, `byProvider`, `triageSummary`, `openHighRiskFindings`, `topRules`, `scanTimeline`, `recentScans`, `projectSummaries`. |
| `GET` | `/api/dashboard/trends` | JWT | `?range=1d\|1w\|1m` (or `?days=1..90`) time-series severity buckets. |
| `GET` | `/api/projects/:projectId/audit-logs` | JWT + Owner | Project-scoped paginated audit log (`?action=&page=1&limit=30`). |
| `GET` | `/api/audit-logs` | JWT | User-scoped paginated audit log across all projects. |
| `POST` | `/api/demo/seed` | JWT | Seeds 3 multi-cloud demo projects (`aws`, `gcp`, `kubernetes`) using real HCL2/JSON parsing & drift scans across 1D/1W/1M history. |
| `DELETE` | `/api/demo/seed` | JWT | Removes `[Demo]` seeded projects for the current user. |

