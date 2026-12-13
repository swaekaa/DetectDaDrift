# Database Design — MongoDB & Mongoose

## Entity Relationship Diagram

```mermaid
erDiagram
    USER ||--o{ PROJECT : owns
    PROJECT ||--o{ SNAPSHOT : contains
    PROJECT ||--o{ SCAN : executes
    SNAPSHOT ||--o{ SCAN : compared_in
    SCAN ||--o{ DRIFT_FINDING : produces
    PROJECT ||--o{ AUDIT_LOG : records
    USER ||--o{ AUDIT_LOG : performs
```

## Collections

### 1. `users` (`server/src/models/User.js`)
- `name`: String (required, trimmed)
- `email`: String (required, unique, lowercase, trimmed)
- `passwordHash`: String (required, `select: false`)
- `role`: Enum `['user', 'admin']` (default `'user'`)
- `timestamps`: `createdAt`, `updatedAt`

### 2. `projects` (`server/src/models/Project.js`)
- `name`: String (required, trimmed)
- `description`: String (trimmed)
- `owner`: ObjectId (`User`, required)
- `provider`: Enum `['aws', 'gcp', 'azure', 'kubernetes', 'github', 'gitlab', 'docker']` (required)
- `environment`: Enum `['dev', 'staging', 'prod']` (required)
- `timestamps`: `createdAt`, `updatedAt`
- **Indexes:** `{ owner: 1, name: 1 }` (`unique: true`)

### 3. `snapshots` (`server/src/models/Snapshot.js`) — Immutable
- `projectId`: ObjectId (`Project`, required, indexed)
- `createdBy`: ObjectId (`User`, required)
- `version`: Number (required, min `1`, monotonically incremented per project)
- `label`: String (trimmed, max `120`)
- `sourceType`: Enum `['desired', 'observed']` (required)
- `ingestionOrigin`: Enum `['uploaded_hcl', 'uploaded_json', 'pasted_hcl', 'pasted_json', 'simulated_observed']`
- `format`: Enum `['hcl', 'tf_json', 'canonical_json']`
- `originalFilename`: String
- `rawSizeBytes`: Number (max `2 * 1024 * 1024` / 2 MB)
- `contentHash`: String (SHA-256 hex digest of `normalizedConfiguration`)
- `normalizedConfiguration`: Mixed (`{ schemaVersion: '1.0', resources: [...] }`)
- `resourceCount`: Number
- `parseWarnings`: `[String]`
- `createdAt`: Date (`updatedAt: false`; Mongoose hooks reject `findOneAndUpdate`, `updateOne`, `updateMany`)
- **Indexes:** `{ projectId: 1, version: -1 }` (`unique: true`), `{ projectId: 1, sourceType: 1, createdAt: -1 }`

### 4. `scans` (`server/src/models/Scan.js`)
- `projectId`, `triggeredBy`, `desiredSnapshotId`, `observedSnapshotId`
- `status`: Enum `['pending', 'processing', 'completed', 'failed']`
- `summary`: `{ totalFindings, resourcesCompared, addedResources, removedResources, modifiedResources, unchangedResources, bySeverity: { critical, high, medium, low, info } }`
- `startedAt`, `completedAt`, `durationMs`, `error`
- **Indexes:** `{ projectId: 1, createdAt: -1 }`, `{ triggeredBy: 1, createdAt: -1 }`

### 5. `driftfindings` (`server/src/models/DriftFinding.js`) — Separate Collection
Stored separately from `Scan` to avoid MongoDB's 16 MB document cap on large diffs and to enable indexed filtering, pagination, dashboard aggregations, and per-finding status updates.
- `scanId`, `projectId`, `resourceId`, `resourceType`, `attributePath`
- `changeType`: Enum `['resource_added', 'resource_removed', 'attribute_added', 'attribute_removed', 'attribute_modified', 'type_mismatch', 'unknown_value']`
- `oldValue`, `newValue`: Mixed
- `severity`: Enum `['critical', 'high', 'medium', 'low', 'info']`
- `ruleId`, `explanation`, `recommendation`
- `status`: Enum `['open', 'acknowledged', 'resolved', 'ignored']` (default `'open'`)
- **Indexes:** `{ scanId: 1, severity: 1 }`, `{ projectId: 1, severity: 1, createdAt: -1 }`, `{ scanId: 1, resourceId: 1 }`

### 6. `auditlogs` (`server/src/models/AuditLog.js`)
- `userId`, `projectId`, `action`, `entityType`, `entityId`, `metadata`, `timestamp` (`immutable: true`)
- **Indexes:** `{ projectId: 1, timestamp: -1 }`, `{ userId: 1, timestamp: -1 }`

## Cascade Deletion
Deleting a project via `projectService.deleteProject()` removes all child `DriftFinding`, `Scan`, `Snapshot`, and `AuditLog` documents for that `projectId` alongside the `Project` record.

