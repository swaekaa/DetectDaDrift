import { describe, it, expect, beforeAll, afterAll, afterEach } from 'vitest';
import request from 'supertest';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import app from '../../src/app.js';

let mongoServer;

beforeAll(async () => {
  mongoServer = await MongoMemoryServer.create();
  await mongoose.connect(mongoServer.getUri());
}, 120000);

afterEach(async () => {
  if (mongoose.connection.readyState === 1) {
    const collections = mongoose.connection.collections;
    for (const key of Object.keys(collections)) {
      // eslint-disable-next-line no-await-in-loop
      await collections[key].deleteMany({});
    }
  }
});

afterAll(async () => {
  await mongoose.disconnect();
  if (mongoServer) await mongoServer.stop();
}, 120000);

async function setupUserProject(email, projectName = 'prod-core') {
  const authRes = await request(app).post('/api/auth/register').send({
    name: email.split('@')[0],
    email,
    password: 'Password123!',
  });
  const token = authRes.body.data.token;

  const projRes = await request(app)
    .post('/api/projects')
    .set('Authorization', `Bearer ${token}`)
    .send({
      name: projectName,
      description: 'Core infra',
      provider: 'aws',
      environment: 'prod',
    });

  return { token, project: projRes.body.data };
}

describe('Scans, Findings, Audit Logs, Dashboard & Report Export (E2E)', () => {
  it('runs full scan lifecycle: snapshots -> scan -> findings -> status update -> export -> audit -> dashboard', async () => {
    const { token, project } = await setupUserProject('devops@example.com');

    const desiredTf = `
      resource "aws_db_instance" "orders" {
        instance_class      = "db.t3.small"
        publicly_accessible = false
        storage_encrypted   = true
      }

      resource "aws_instance" "web" {
        instance_type = "t3.micro"
        monitoring    = true
      }
    `;

    const observedTf = `
      resource "aws_db_instance" "orders" {
        instance_class      = "db.t3.small"
        publicly_accessible = true
        storage_encrypted   = true
      }

      resource "aws_instance" "web" {
        instance_type = "t3.large"
        monitoring    = false
      }

      resource "aws_iam_role" "debug_role" {
        name = "temp-debug"
      }
    `;

    const snap1 = await request(app)
      .post(`/api/projects/${project._id}/snapshots`)
      .set('Authorization', `Bearer ${token}`)
      .send({ sourceType: 'desired', format: 'hcl', label: 'baseline', content: desiredTf });
    expect(snap1.status).toBe(201);

    const snap2 = await request(app)
      .post(`/api/projects/${project._id}/snapshots`)
      .set('Authorization', `Bearer ${token}`)
      .send({ sourceType: 'observed', format: 'hcl', label: 'prod-actual', content: observedTf });
    expect(snap2.status).toBe(201);

    // 1. Trigger scan
    const scanRes = await request(app)
      .post(`/api/projects/${project._id}/scans`)
      .set('Authorization', `Bearer ${token}`)
      .send({
        desiredSnapshotId: snap1.body.data._id,
        observedSnapshotId: snap2.body.data._id,
      });

    expect(scanRes.status).toBe(201);
    expect(scanRes.body.data.status).toBe('completed');
    expect(scanRes.body.data.summary).toMatchObject({
      totalFindings: 4,
      resourcesCompared: 3,
      addedResources: 1,
      removedResources: 0,
      modifiedResources: 2,
      unchangedResources: 0,
      bySeverity: {
        critical: 1,
        high: 2,
        medium: 1,
        low: 0,
        info: 0,
      },
    });

    const scanId = scanRes.body.data._id;

    // 2. Fetch scan detail & project/user scan lists
    const getScanRes = await request(app)
      .get(`/api/scans/${scanId}`)
      .set('Authorization', `Bearer ${token}`);
    expect(getScanRes.status).toBe(200);
    expect(getScanRes.body.data.desiredSnapshotId.version).toBe(1);
    expect(getScanRes.body.data.observedSnapshotId.version).toBe(2);

    const listScansRes = await request(app)
      .get('/api/scans')
      .set('Authorization', `Bearer ${token}`);
    expect(listScansRes.status).toBe(200);
    expect(listScansRes.body.data).toHaveLength(1);

    // 3. Fetch findings (all, paginated, & filtered by critical)
    const findingsRes = await request(app)
      .get(`/api/scans/${scanId}/findings`)
      .set('Authorization', `Bearer ${token}`);
    expect(findingsRes.status).toBe(200);
    expect(findingsRes.body.data).toHaveLength(4);
    expect(findingsRes.body.data[0].severity).toBe('critical');
    expect(findingsRes.body.meta).toEqual({
      page: 1,
      limit: 25,
      total: 4,
      totalPages: 1,
    });

    const findingsPage2 = await request(app)
      .get(`/api/scans/${scanId}/findings?page=2&limit=2`)
      .set('Authorization', `Bearer ${token}`);
    expect(findingsPage2.status).toBe(200);
    expect(findingsPage2.body.data).toHaveLength(2);
    expect(findingsPage2.body.meta).toEqual({
      page: 2,
      limit: 2,
      total: 4,
      totalPages: 2,
    });

    const criticalRes = await request(app)
      .get(`/api/scans/${scanId}/findings?severity=critical`)
      .set('Authorization', `Bearer ${token}`);
    expect(criticalRes.status).toBe(200);
    expect(criticalRes.body.data).toHaveLength(1);
    expect(criticalRes.body.data[0].ruleId).toBe('SEC_PUBLIC_ACCESS_ENABLED');

    // 4. Update finding status
    const findingId = criticalRes.body.data[0]._id;
    const patchRes = await request(app)
      .patch(`/api/findings/${findingId}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ status: 'acknowledged' });
    expect(patchRes.status).toBe(200);
    expect(patchRes.body.data.status).toBe('acknowledged');

    // 5. Export JSON and Markdown reports
    const jsonExport = await request(app)
      .get(`/api/scans/${scanId}/export?format=json`)
      .set('Authorization', `Bearer ${token}`);
    expect(jsonExport.status).toBe(200);
    const parsedReport = JSON.parse(jsonExport.text);
    expect(parsedReport.comparisonMode).toBe('snapshot_comparison');
    expect(parsedReport.findings).toHaveLength(4);

    const mdExport = await request(app)
      .get(`/api/scans/${scanId}/export?format=markdown`)
      .set('Authorization', `Bearer ${token}`);
    expect(mdExport.status).toBe(200);
    expect(mdExport.text).toContain('# drift Scan Report');
    expect(mdExport.text).toContain('SEC_PUBLIC_ACCESS_ENABLED');

    // 6. Audit logs capture full lifecycle
    const auditRes = await request(app)
      .get(`/api/projects/${project._id}/audit-logs`)
      .set('Authorization', `Bearer ${token}`);
    expect(auditRes.status).toBe(200);
    const actions = auditRes.body.data.map((a) => a.action);
    expect(actions).toContain('PROJECT_CREATED');
    expect(actions).toContain('SNAPSHOT_UPLOADED');
    expect(actions).toContain('SCAN_INITIATED');
    expect(actions).toContain('SCAN_COMPLETED');
    expect(actions).toContain('FINDING_STATUS_UPDATED');
    expect(actions).toContain('REPORT_EXPORTED');

    // 7. Dashboard stats and trends reflect persisted DB metrics
    const statsRes = await request(app)
      .get('/api/dashboard/stats')
      .set('Authorization', `Bearer ${token}`);
    expect(statsRes.status).toBe(200);
    expect(statsRes.body.data.totals).toEqual({
      projects: 1,
      snapshots: 2,
      scans: 1,
      findings: 4,
      criticalFindings: 1,
      highFindings: 2,
    });
    expect(statsRes.body.data.byChangeType).toMatchObject({
      attribute_modified: 3,
      resource_added: 1,
    });
    expect(statsRes.body.data.byStatus).toMatchObject({
      open: 3,
      acknowledged: 1,
    });
    expect(statsRes.body.data.byResourceType.length).toBeGreaterThan(0);
    expect(statsRes.body.data.topRules.length).toBeGreaterThan(0);
    expect(statsRes.body.data.scanTimeline).toHaveLength(1);
    expect(statsRes.body.data.recentScans).toHaveLength(1);
    expect(statsRes.body.data.projectSummaries[0].name).toBe('prod-core');

    const trendsRes = await request(app)
      .get('/api/dashboard/trends?days=7')
      .set('Authorization', `Bearer ${token}`);
    expect(trendsRes.status).toBe(200);
    expect(trendsRes.body.data).toHaveLength(7);
    const totalTrendFindings = trendsRes.body.data.reduce((sum, d) => sum + d.total, 0);
    expect(totalTrendFindings).toBe(4);
  });

  it('enforces validation and cross-user isolation on scans, findings, audit logs, and dashboard', async () => {
    const userA = await setupUserProject('alice@example.com', 'alice-proj');
    const userB = await setupUserProject('bob@example.com', 'bob-proj');

    const snapA1 = await request(app)
      .post(`/api/projects/${userA.project._id}/snapshots`)
      .set('Authorization', `Bearer ${userA.token}`)
      .send({
        sourceType: 'desired',
        format: 'hcl',
        content: 'resource "aws_s3_bucket" "b" { acl = "private" }',
      });
    const snapA2 = await request(app)
      .post(`/api/projects/${userA.project._id}/snapshots`)
      .set('Authorization', `Bearer ${userA.token}`)
      .send({
        sourceType: 'observed',
        format: 'hcl',
        content: 'resource "aws_s3_bucket" "b" { acl = "public-read" }',
      });

    // Identical snapshot IDs rejected
    const sameSnapScan = await request(app)
      .post(`/api/projects/${userA.project._id}/scans`)
      .set('Authorization', `Bearer ${userA.token}`)
      .send({
        desiredSnapshotId: snapA1.body.data._id,
        observedSnapshotId: snapA1.body.data._id,
      });
    expect(sameSnapScan.status).toBe(400);

    // Run valid scan for User A
    const scanA = await request(app)
      .post(`/api/projects/${userA.project._id}/scans`)
      .set('Authorization', `Bearer ${userA.token}`)
      .send({
        desiredSnapshotId: snapA1.body.data._id,
        observedSnapshotId: snapA2.body.data._id,
      });
    expect(scanA.status).toBe(201);
    const scanId = scanA.body.data._id;

    const findingsA = await request(app)
      .get(`/api/scans/${scanId}/findings`)
      .set('Authorization', `Bearer ${userA.token}`);
    const findingId = findingsA.body.data[0]._id;

    // User B cannot access User A's scan, findings, export, or audit logs
    expect(
      (await request(app).get(`/api/scans/${scanId}`).set('Authorization', `Bearer ${userB.token}`)).status
    ).toBe(403);
    expect(
      (await request(app).get(`/api/scans/${scanId}/findings`).set('Authorization', `Bearer ${userB.token}`)).status
    ).toBe(403);
    expect(
      (await request(app).get(`/api/scans/${scanId}/export`).set('Authorization', `Bearer ${userB.token}`)).status
    ).toBe(403);
    expect(
      (
        await request(app)
          .patch(`/api/findings/${findingId}`)
          .set('Authorization', `Bearer ${userB.token}`)
          .send({ status: 'resolved' })
      ).status
    ).toBe(403);
    expect(
      (
        await request(app)
          .get(`/api/projects/${userA.project._id}/audit-logs`)
          .set('Authorization', `Bearer ${userB.token}`)
      ).status
    ).toBe(403);

    // User B's dashboard stays completely isolated
    const bobStats = await request(app)
      .get('/api/dashboard/stats')
      .set('Authorization', `Bearer ${userB.token}`);
    expect(bobStats.status).toBe(200);
    expect(bobStats.body.data.totals).toMatchObject({
      projects: 1,
      snapshots: 0,
      scans: 0,
      findings: 0,
    });
  });

  it('seeds multi-cloud demo workspace and returns 1d, 1w, and 1m trend ranges', async () => {
    const authRes = await request(app).post('/api/auth/register').send({
      name: 'DemoTester',
      email: 'demotester@example.com',
      password: 'Password123!',
    });
    const token = authRes.body.data.token;

    const seedRes = await request(app)
      .post('/api/demo/seed')
      .set('Authorization', `Bearer ${token}`);
    expect(seedRes.status).toBe(201);
    expect(seedRes.body.data.projectsCreated).toBe(3);
    expect(seedRes.body.data.scansCreated).toBe(7);

    const [statsRes, dayRes, weekRes, monthRes] = await Promise.all([
      request(app).get('/api/dashboard/stats').set('Authorization', `Bearer ${token}`),
      request(app).get('/api/dashboard/trends?range=1d').set('Authorization', `Bearer ${token}`),
      request(app).get('/api/dashboard/trends?range=1w').set('Authorization', `Bearer ${token}`),
      request(app).get('/api/dashboard/trends?range=1m').set('Authorization', `Bearer ${token}`),
    ]);

    expect(statsRes.body.data.totals.projects).toBe(3);
    expect(statsRes.body.data.byProvider.length).toBe(3);
    expect(statsRes.body.data.openHighRiskFindings.length).toBeGreaterThan(0);
    expect(statsRes.body.data.triageSummary.triagedCount).toBeGreaterThan(0);

    expect(dayRes.body.data).toHaveLength(24);
    expect(weekRes.body.data).toHaveLength(7);
    expect(monthRes.body.data).toHaveLength(30);

    const clearRes = await request(app)
      .delete('/api/demo/seed')
      .set('Authorization', `Bearer ${token}`);
    expect(clearRes.status).toBe(200);
    expect(clearRes.body.data.deletedProjects).toBe(3);
  });
});

