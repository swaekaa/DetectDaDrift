import { describe, it, expect, beforeAll, afterAll, afterEach } from 'vitest';
import request from 'supertest';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import app from '../../src/app.js';
import Snapshot from '../../src/models/Snapshot.js';

let mongoServer;

beforeAll(async () => {
  mongoServer = await MongoMemoryServer.create();
  await mongoose.connect(mongoServer.getUri());
  await Snapshot.createIndexes();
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

async function createUserAndProject(email, projectName = 'prod-infra') {
  const authRes = await request(app).post('/api/auth/register').send({
    name: email.split('@')[0],
    email,
    password: 'password123',
  });
  const token = authRes.body.data.token;

  const projRes = await request(app)
    .post('/api/projects')
    .set('Authorization', `Bearer ${token}`)
    .send({
      name: projectName,
      description: 'Test project',
      provider: 'aws',
      environment: 'prod',
    });

  return { token, project: projRes.body.data };
}

describe('Snapshot Ingestion & Versioning API', () => {
  it('uploads .tf file via multipart/form-data, increments immutable versions, and fetches full snapshot', async () => {
    const { token, project } = await createUserAndProject('owner@example.com');

    const desiredTf = `
      resource "aws_instance" "web" {
        instance_type = "t3.micro"
        monitoring    = true
      }
    `;

    const res1 = await request(app)
      .post(`/api/projects/${project._id}/snapshots`)
      .set('Authorization', `Bearer ${token}`)
      .field('sourceType', 'desired')
      .field('label', 'v1-baseline')
      .attach('file', Buffer.from(desiredTf, 'utf8'), 'main.tf');

    expect(res1.status).toBe(201);
    expect(res1.body.success).toBe(true);
    expect(res1.body.data.version).toBe(1);
    expect(res1.body.data.sourceType).toBe('desired');
    expect(res1.body.data.ingestionOrigin).toBe('uploaded_hcl');
    expect(res1.body.data.resourceCount).toBe(1);
    expect(res1.body.data.contentHash).toMatch(/^[a-f0-9]{64}$/);

    // Upload second snapshot via JSON body (simulated observed state)
    const res2 = await request(app)
      .post(`/api/projects/${project._id}/snapshots`)
      .set('Authorization', `Bearer ${token}`)
      .send({
        sourceType: 'observed',
        format: 'canonical_json',
        label: 'console-export',
        content: {
          resources: [
            {
              id: 'aws_instance.web',
              type: 'aws_instance',
              name: 'web',
              attributes: {
                instance_type: 't3.large',
                monitoring: false,
              },
            },
          ],
        },
      });

    expect(res2.status).toBe(201);
    expect(res2.body.data.version).toBe(2);
    expect(res2.body.data.sourceType).toBe('observed');

    // List filtered by sourceType=observed without heavy normalizedConfiguration
    const listRes = await request(app)
      .get(`/api/projects/${project._id}/snapshots?sourceType=observed`)
      .set('Authorization', `Bearer ${token}`);

    expect(listRes.status).toBe(200);
    expect(listRes.body.data).toHaveLength(1);
    expect(listRes.body.data[0].version).toBe(2);
    expect(listRes.body.data[0].normalizedConfiguration).toBeUndefined();

    // Fetch single snapshot includes normalizedConfiguration
    const detailRes = await request(app)
      .get(`/api/snapshots/${res1.body.data._id}`)
      .set('Authorization', `Bearer ${token}`);

    expect(detailRes.status).toBe(200);
    expect(detailRes.body.data.normalizedConfiguration.resources[0].id).toBe('aws_instance.web');
  });

  it('rejects invalid HCL syntax (422), unsupported file extension (400), and missing content (400)', async () => {
    const { token, project } = await createUserAndProject('val@example.com');

    const badHcl = await request(app)
      .post(`/api/projects/${project._id}/snapshots`)
      .set('Authorization', `Bearer ${token}`)
      .send({
        sourceType: 'desired',
        format: 'hcl',
        content: 'resource "aws_instance" "web" {',
      });

    expect(badHcl.status).toBe(422);
    expect(badHcl.body.error.code).toBe('PARSE_ERROR');

    const badFile = await request(app)
      .post(`/api/projects/${project._id}/snapshots`)
      .set('Authorization', `Bearer ${token}`)
      .field('sourceType', 'desired')
      .attach('file', Buffer.from('hello', 'utf8'), 'notes.txt');

    expect(badFile.status).toBe(400);
    expect(badFile.body.error.code).toBe('INVALID_FILE_TYPE');

    const emptyReq = await request(app)
      .post(`/api/projects/${project._id}/snapshots`)
      .set('Authorization', `Bearer ${token}`)
      .send({ sourceType: 'desired' });

    expect(emptyReq.status).toBe(400);
    expect(emptyReq.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('prevents cross-user snapshot access (403) and cleans up snapshots when project is deleted', async () => {
    const userA = await createUserAndProject('usera@example.com', 'a-proj');
    const userB = await createUserAndProject('userb@example.com', 'b-proj');

    const created = await request(app)
      .post(`/api/projects/${userA.project._id}/snapshots`)
      .set('Authorization', `Bearer ${userA.token}`)
      .send({
        sourceType: 'desired',
        format: 'hcl',
        content: 'resource "aws_s3_bucket" "data" { bucket = "a-bucket" }',
      });

    expect(created.status).toBe(201);
    const snapshotId = created.body.data._id;

    // Cross-user upload and read must both return 403
    const crossUpload = await request(app)
      .post(`/api/projects/${userA.project._id}/snapshots`)
      .set('Authorization', `Bearer ${userB.token}`)
      .send({
        sourceType: 'observed',
        format: 'hcl',
        content: 'resource "aws_s3_bucket" "data" { bucket = "a-bucket" }',
      });
    expect(crossUpload.status).toBe(403);

    const crossRead = await request(app)
      .get(`/api/snapshots/${snapshotId}`)
      .set('Authorization', `Bearer ${userB.token}`);
    expect(crossRead.status).toBe(403);

    // Deleting project removes associated snapshots
    const delRes = await request(app)
      .delete(`/api/projects/${userA.project._id}`)
      .set('Authorization', `Bearer ${userA.token}`);
    expect(delRes.status).toBe(200);

    const remaining = await Snapshot.countDocuments({ projectId: userA.project._id });
    expect(remaining).toBe(0);
  });
});

