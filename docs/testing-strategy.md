# Testing Strategy & Verification Summary

## Test Pyramid

### 1. Pure Unit Tests
- **[parserAndNormalizer.test.js](file:///c:/Users/Ekaansh/OneDrive/Desktop/AB/projects/DetectDaDrift/server/tests/unit/parserAndNormalizer.test.js) (8 tests):**
  - HCL2 `.tf` parsing into canonical `{ schemaVersion: '1.0', resources: [...] }`
  - Formatting, comment, and key-order invariance (identical `contentHash`)
  - Set-like unordered arrays (`cidr_blocks`) vs. ordered list semantics
  - Terraform JSON (`.tf.json`) parsing
  - Unresolved `${var.*}` and `(known after apply)` unknown tagging + `parseWarnings`
  - Empty `.tf` files, invalid HCL syntax (`422`), and malformed JSON (`422`)
- **[driftEngineAndRisk.test.js](file:///c:/Users/Ekaansh/OneDrive/Desktop/AB/projects/DetectDaDrift/server/tests/unit/driftEngineAndRisk.test.js) (7 tests):**
  - Empty and identical configuration checks
  - HCL formatting invariance end-to-end
  - Attribute drift (`instance_type`, `monitoring`) and deterministic rule matching
  - Context-dependent `resource_added` / `resource_removed` severity escalation
  - Critical security rules (`SEC_PUBLIC_ACCESS_ENABLED`, `SEC_OPEN_CIDR_INGRESS`, `SEC_ENCRYPTION_DISABLED`, `SEC_SECURITY_GROUP_WIDENED`)
  - Null vs. missing keys, type mismatches (`"80"` vs `80`), unknown values, and custom rule overrides
- **[reportExporter.test.js](file:///c:/Users/Ekaansh/OneDrive/Desktop/AB/projects/DetectDaDrift/server/tests/unit/reportExporter.test.js) (9 tests):**
  - JSON & Markdown formatting, `snapshot_comparison` provenance, `null`/nested object serialization, and empty-drift fallback text
- **[utils.test.js](file:///c:/Users/Ekaansh/OneDrive/Desktop/AB/projects/DetectDaDrift/client/tests/utils.test.js) (19 tests):**
  - `formatBytes`, `formatValue`, `getApiErrorMessage`, `SEVERITY_META`, and `FINDING_STATUS_META`

### 2. Backend Integration & E2E Tests (`mongodb-memory-server` + Supertest)
- **[health.test.js](file:///c:/Users/Ekaansh/OneDrive/Desktop/AB/projects/DetectDaDrift/server/tests/integration/health.test.js) (3 tests):** Root API info, `/api/health` contract, `404` error envelope.
- **[authAndProjects.test.js](file:///c:/Users/Ekaansh/OneDrive/Desktop/AB/projects/DetectDaDrift/server/tests/integration/authAndProjects.test.js) (11 tests):** Register, duplicate email `409`, `passwordHash` omission, login, wrong password `401`, `/me`, logout, Project CRUD, malformed ID `400`, missing `404`, and cross-user `403`.
- **[snapshots.test.js](file:///c:/Users/Ekaansh/OneDrive/Desktop/AB/projects/DetectDaDrift/server/tests/integration/snapshots.test.js) (3 tests):** Multipart `.tf` upload, JSON paste, immutable version increments, `422`/`400` validation rejections, cross-user `403`, and project-delete cascade.
- **[scansDashboardAudit.test.js](file:///c:/Users/Ekaansh/OneDrive/Desktop/AB/projects/DetectDaDrift/server/tests/integration/scansDashboardAudit.test.js) (3 tests):** Full lifecycle (`snapshots -> scan -> findings -> status triage -> JSON/Markdown export -> audit logs -> dashboard aggregations`), cross-user isolation, and `POST /api/demo/seed` + `1d`/`1w`/`1m` trend queries + `DELETE /api/demo/seed`.

## Running Tests

```bash
npm test            # Runs both server (44 tests) and client (19 tests) = 63 tests
npm run test:server # Server Vitest + Supertest suite only
npm run test:client # Client Vitest suite only
npm run build       # Client Vite production bundle check
```

## Known Limitations (v1)
1. **Snapshot Comparison Only:** v1 compares uploaded/pasted/simulated snapshots rather than polling live AWS, GCP, Azure, or Kubernetes APIs.
2. **HCL Variable/Module Evaluation:** External `.tfvars`, remote modules, and `data` sources are not evaluated; unresolved interpolations (`${var.*}`) are safely flagged as `unknown_value` (`info`) rather than treated as false-positive literal drift.
3. **No Auto-Remediation Execution:** Recommendations are deterministic guidance for human review; `drift` never executes `terraform apply` or stores cloud credentials.
4. **File & Resource Caps:** Single snapshot payloads are bounded at 2 MB and 1,000 resources per snapshot.

