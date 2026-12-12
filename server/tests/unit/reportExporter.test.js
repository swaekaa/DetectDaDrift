import { describe, it, expect } from 'vitest';
import { buildScanReport } from '../../src/services/reporting/reportExporter.js';

const SCAN_ID = '507f1f77bcf86cd799439011';

function makeFixtures() {
  const project = {
    _id: '507f1f77bcf86cd799439001',
    name: 'Payments Infra',
    provider: 'aws',
    environment: 'prod',
  };

  const scan = {
    _id: SCAN_ID,
    status: 'completed',
    startedAt: '2026-01-01T10:00:00.000Z',
    completedAt: '2026-01-01T10:00:05.000Z',
    durationMs: 5000,
    summary: {
      resourcesCompared: 10,
      addedResources: 1,
      removedResources: 2,
      modifiedResources: 3,
      unchangedResources: 4,
      totalFindings: 3,
      bySeverity: { critical: 1, high: 1, medium: 1, low: 0, info: 0 },
    },
  };

  const desiredSnapshot = {
    _id: '507f1f77bcf86cd799439002',
    version: 1,
    label: 'Baseline v1',
    ingestionOrigin: 'hcl_upload',
    contentHash: 'abc123',
  };

  const observedSnapshot = {
    _id: '507f1f77bcf86cd799439003',
    version: 2,
    label: 'Observed v2',
    ingestionOrigin: 'json_upload',
    contentHash: 'def456',
  };

  const findings = [
    {
      _id: '507f1f77bcf86cd799439101',
      resourceId: 'aws_db_instance.orders',
      resourceType: 'aws_db_instance',
      attributePath: 'publicly_accessible',
      changeType: 'attribute_modified',
      severity: 'critical',
      ruleId: 'SEC_PUBLIC_ACCESS_ENABLED',
      status: 'open',
      oldValue: false,
      newValue: true,
      explanation: 'Public exposure increased on "aws_db_instance.orders" at "publicly_accessible".',
      recommendation: 'Restrict public access immediately.',
    },
    {
      _id: '507f1f77bcf86cd799439102',
      resourceId: 'aws_security_group.web',
      resourceType: 'aws_security_group',
      attributePath: 'ingress',
      changeType: 'attribute_modified',
      severity: 'high',
      ruleId: 'SEC_SECURITY_GROUP_WIDENED',
      status: 'open',
      oldValue: null,
      newValue: { from_port: 80, cidr_blocks: ['0.0.0.0/0'] },
      explanation: 'Ingress widened on "aws_security_group.web".',
      recommendation: 'Narrow the ingress range.',
    },
    {
      _id: '507f1f77bcf86cd799439103',
      resourceId: 'aws_instance.web',
      resourceType: 'aws_instance',
      attributePath: 'tags',
      changeType: 'attribute_modified',
      severity: 'medium',
      ruleId: 'DRIFT_TAG_OR_METADATA',
      status: 'acknowledged',
      oldValue: { Team: 'core' },
      newValue: { Team: 'payments' },
      explanation: 'Metadata differs on "aws_instance.web".',
      recommendation: 'Reconcile tags in Terraform.',
    },
  ];

  return { project, scan, desiredSnapshot, observedSnapshot, findings };
}

describe('buildScanReport - JSON (default)', () => {
  it('returns JSON content type and scan-scoped .json filename', () => {
    const { project, scan, desiredSnapshot, observedSnapshot, findings } = makeFixtures();

    const result = buildScanReport({ project, scan, desiredSnapshot, observedSnapshot, findings });

    expect(result.contentType).toBe('application/json; charset=utf-8');
    expect(result.contentType).toContain('application/json');
    expect(result.filename).toBe(`driftdetect-scan-${SCAN_ID}.json`);
  });

  it('serializes comparisonMode, project/scan/snapshot metadata, and findings', () => {
    const { project, scan, desiredSnapshot, observedSnapshot, findings } = makeFixtures();

    const result = buildScanReport({ project, scan, desiredSnapshot, observedSnapshot, findings });
    const body = JSON.parse(result.body);

    expect(body.reportVersion).toBe('1.0');
    expect(body.comparisonMode).toBe('snapshot_comparison');
    expect(body.generatedAt).toBeTruthy();

    expect(body.project).toEqual({
      id: project._id,
      name: 'Payments Infra',
      provider: 'aws',
      environment: 'prod',
    });

    expect(body.scan.id).toBe(SCAN_ID);
    expect(body.scan.status).toBe('completed');
    expect(body.scan.startedAt).toBe('2026-01-01T10:00:00.000Z');
    expect(body.scan.completedAt).toBe('2026-01-01T10:00:05.000Z');
    expect(body.scan.durationMs).toBe(5000);
    expect(body.scan.summary).toEqual(scan.summary);

    expect(body.scan.desiredSnapshot).toEqual({
      id: desiredSnapshot._id,
      version: 1,
      label: 'Baseline v1',
      ingestionOrigin: 'hcl_upload',
      contentHash: 'abc123',
    });
    expect(body.scan.observedSnapshot).toEqual({
      id: observedSnapshot._id,
      version: 2,
      label: 'Observed v2',
      ingestionOrigin: 'json_upload',
      contentHash: 'def456',
    });

    expect(body.findings).toHaveLength(3);
    expect(body.findings[0]).toEqual({
      id: findings[0]._id,
      resourceId: 'aws_db_instance.orders',
      resourceType: 'aws_db_instance',
      attributePath: 'publicly_accessible',
      changeType: 'attribute_modified',
      severity: 'critical',
      ruleId: 'SEC_PUBLIC_ACCESS_ENABLED',
      status: 'open',
      oldValue: false,
      newValue: true,
      explanation: findings[0].explanation,
      recommendation: findings[0].recommendation,
    });
    // Nested object values survive JSON serialization intact
    expect(body.findings[1].newValue).toEqual({ from_port: 80, cidr_blocks: ['0.0.0.0/0'] });
    expect(body.findings[1].oldValue).toBeNull();
  });

  it('defaults to JSON when format is omitted or explicitly "json"', () => {
    const fixtures = makeFixtures();

    const implicit = buildScanReport(fixtures);
    const explicit = buildScanReport({ ...fixtures, format: 'json' });

    expect(implicit.contentType).toContain('application/json');
    expect(explicit.contentType).toContain('application/json');
    expect(implicit.filename).toBe(explicit.filename);
    expect(JSON.parse(implicit.body).comparisonMode).toBe('snapshot_comparison');
  });

  it('serializes an empty findings array in JSON mode', () => {
    const { project, scan, desiredSnapshot, observedSnapshot } = makeFixtures();

    const result = buildScanReport({
      project,
      scan,
      desiredSnapshot,
      observedSnapshot,
      findings: [],
    });
    const body = JSON.parse(result.body);

    expect(body.findings).toEqual([]);
    expect(body.comparisonMode).toBe('snapshot_comparison');
  });
});

describe('buildScanReport - Markdown', () => {
  it('returns markdown content type and scan-scoped .md filename', () => {
    const { project, scan, desiredSnapshot, observedSnapshot, findings } = makeFixtures();

    const result = buildScanReport({
      project,
      scan,
      desiredSnapshot,
      observedSnapshot,
      findings,
      format: 'markdown',
    });

    expect(result.contentType).toBe('text/markdown; charset=utf-8');
    expect(result.contentType).toContain('text/markdown');
    expect(result.filename).toBe(`driftdetect-scan-${SCAN_ID}.md`);
    expect(result.body).toContain('# DriftDetect Scan Report');
  });

  it('includes project/scan/snapshot metadata and summary table counts', () => {
    const { project, scan, desiredSnapshot, observedSnapshot, findings } = makeFixtures();

    const { body } = buildScanReport({
      project,
      scan,
      desiredSnapshot,
      observedSnapshot,
      findings,
      format: 'markdown',
    });

    expect(body).toContain('- **Project:** Payments Infra (aws / prod)');
    expect(body).toContain(`- **Scan ID:** ${SCAN_ID}`);
    expect(body).toContain('- **Status:** completed');
    expect(body).toContain('- **Completed At:** 2026-01-01T10:00:05.000Z');
    expect(body).toContain('- **Desired Snapshot:** v1 (hcl_upload)');
    expect(body).toContain('- **Observed Snapshot:** v2 (json_upload)');

    expect(body).toContain('| Resources Compared | 10 |');
    expect(body).toContain('| Added Resources | 1 |');
    expect(body).toContain('| Removed Resources | 2 |');
    expect(body).toContain('| Modified Resources | 3 |');
    expect(body).toContain('| Unchanged Resources | 4 |');
    expect(body).toContain('| Total Findings | 3 |');
    expect(body).toContain('| Critical | 1 |');
    expect(body).toContain('| High | 1 |');
    expect(body).toContain('| Medium | 1 |');
    expect(body).toContain('| Low | 0 |');
    expect(body).toContain('| Info | 0 |');
  });

  it('renders numbered severity headings with rule/change/status lines', () => {
    const { project, scan, desiredSnapshot, observedSnapshot, findings } = makeFixtures();

    const { body } = buildScanReport({
      project,
      scan,
      desiredSnapshot,
      observedSnapshot,
      findings,
      format: 'markdown',
    });

    expect(body).toContain('### 1. [CRITICAL] aws_db_instance.orders -> `publicly_accessible`');
    expect(body).toContain('### 2. [HIGH] aws_security_group.web -> `ingress`');
    expect(body).toContain('### 3. [MEDIUM] aws_instance.web -> `tags`');
    expect(body).toContain(
      '- **Rule:** `SEC_PUBLIC_ACCESS_ENABLED` | **Change:** `attribute_modified` | **Status:** `open`'
    );
    expect(body).toContain('- **Explanation:** Public exposure increased');
    expect(body).toContain('- **Recommendation:** Restrict public access immediately.');
  });

  it('formats null and nested object values deterministically', () => {
    const { project, scan, desiredSnapshot, observedSnapshot, findings } = makeFixtures();

    const { body } = buildScanReport({
      project,
      scan,
      desiredSnapshot,
      observedSnapshot,
      findings,
      format: 'markdown',
    });

    // null -> literal `null` (formatJsonValue)
    expect(body).toContain('- **Desired:** `null`');
    // nested object -> compact JSON
    expect(body).toContain('- **Observed:** `{"from_port":80,"cidr_blocks":["0.0.0.0/0"]}`');
    expect(body).toContain('- **Desired:** `{"Team":"core"}`');
    expect(body).toContain('- **Observed:** `{"Team":"payments"}`');
    // primitives -> String(value)
    expect(body).toContain('- **Desired:** `false`');
    expect(body).toContain('- **Observed:** `true`');
  });

  it('shows the no-drift message when findings is empty', () => {
    const { project, scan, desiredSnapshot, observedSnapshot } = makeFixtures();

    const result = buildScanReport({
      project,
      scan,
      desiredSnapshot,
      observedSnapshot,
      findings: [],
      format: 'markdown',
    });

    expect(result.contentType).toContain('text/markdown');
    expect(result.filename).toBe(`driftdetect-scan-${SCAN_ID}.md`);
    expect(result.body).toContain(
      'No configuration drift detected between the selected snapshots.'
    );
    expect(result.body).not.toContain('### 1.');
  });
});
