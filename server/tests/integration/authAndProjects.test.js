import { describe, it, expect, beforeAll, afterAll, afterEach } from 'vitest';
import request from 'supertest';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import app from '../../src/app.js';

let mongoServer;

beforeAll(async () => {
  mongoServer = await MongoMemoryServer.create();
  const uri = mongoServer.getUri();
  await mongoose.connect(uri);
  // Ensure compound unique index is built for 409-on-duplicate paths
  const { default: Project } = await import('../../src/models/Project.js');
  await Project.createIndexes();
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

async function registerUser({ name = 'Alice', email = 'alice@example.com', password = 'secret123' } = {}) {
  const res = await request(app).post('/api/auth/register').send({ name, email, password });
  expect(res.status).toBe(201);
  expect(res.body.success).toBe(true);
  expect(res.body.data.user.email).toBe(email.toLowerCase());
  expect(res.body.data.user.passwordHash).toBeUndefined();
  expect(typeof res.body.data.token).toBe('string');
  expect(res.body.data.token.length).toBeGreaterThan(0);
  return { user: res.body.data.user, token: res.body.data.token };
}

describe('Auth', () => {
  it('POST /api/auth/register - 201, returns token, never passwordHash', async () => {
    await registerUser();
  });

  it('POST /api/auth/register - duplicate email returns 409 (case-insensitive)', async () => {
    await registerUser({ email: 'dup@example.com' });
    const res = await request(app)
      .post('/api/auth/register')
      .send({ name: 'Copy', email: 'DUP@example.com', password: 'secret123' });
    expect(res.status).toBe(409);
    expect(res.body.success).toBe(false);
    expect(res.body.error.code).toBe('DUPLICATE_EMAIL');
  });

  it('POST /api/auth/login - 200 with correct password', async () => {
    await registerUser({ email: 'login@example.com', password: 'secret123' });
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'LOGIN@example.com', password: 'secret123' });
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.user.passwordHash).toBeUndefined();
    expect(res.body.data.token).toBeTruthy();
  });

  it('POST /api/auth/login - wrong password returns 401', async () => {
    await registerUser({ email: 'wrong@example.com', password: 'secret123' });
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'wrong@example.com', password: 'wrongpass' });
    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
    expect(res.body.error.code).toBe('INVALID_CREDENTIALS');
  });

  it('POST /api/auth/login - unknown email returns 401', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'nobody@example.com', password: 'secret123' });
    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
  });

  it('GET /api/auth/me - returns current user with valid token, 401 without', async () => {
    const { user, token } = await registerUser({ email: 'me@example.com' });
    const res = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data._id).toBe(user._id);
    expect(res.body.data.email).toBe('me@example.com');
    expect(res.body.data.passwordHash).toBeUndefined();

    const unauth = await request(app).get('/api/auth/me');
    expect(unauth.status).toBe(401);
    expect(unauth.body.success).toBe(false);

    const bad = await request(app).get('/api/auth/me').set('Authorization', 'Bearer invalid-token');
    expect(bad.status).toBe(401);
  });

  it('POST /api/auth/logout - 200 when authenticated, 401 when not', async () => {
    const { token } = await registerUser({ email: 'logout@example.com' });
    const res = await request(app).post('/api/auth/logout').set('Authorization', `Bearer ${token}`).send({});
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);

    const unauth = await request(app).post('/api/auth/logout').send({});
    expect(unauth.status).toBe(401);
  });
});

describe('Projects CRUD', () => {
  const validProject = {
    name: 'Infra Alpha',
    description: 'Alpha infra',
    provider: 'aws',
    environment: 'prod',
  };

  it('full CRUD happy path for owner', async () => {
    const { token } = await registerUser({ email: 'owner@example.com' });

    const createRes = await request(app)
      .post('/api/projects')
      .set('Authorization', `Bearer ${token}`)
      .send(validProject);
    expect(createRes.status).toBe(201);
    expect(createRes.body.success).toBe(true);
    const project = createRes.body.data;
    expect(project._id).toBeTruthy();
    expect(project.name).toBe('Infra Alpha');
    const projectId = project._id;

    const listRes = await request(app).get('/api/projects').set('Authorization', `Bearer ${token}`);
    expect(listRes.status).toBe(200);
    expect(Array.isArray(listRes.body.data)).toBe(true);
    expect(listRes.body.data.some((p) => p._id === projectId)).toBe(true);

    const getRes = await request(app).get(`/api/projects/${projectId}`).set('Authorization', `Bearer ${token}`);
    expect(getRes.status).toBe(200);
    expect(getRes.body.data._id).toBe(projectId);

    const patchRes = await request(app)
      .patch(`/api/projects/${projectId}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'Infra Alpha Renamed', environment: 'staging' });
    expect(patchRes.status).toBe(200);
    expect(patchRes.body.data.name).toBe('Infra Alpha Renamed');
    expect(patchRes.body.data.environment).toBe('staging');

    const delRes = await request(app).delete(`/api/projects/${projectId}`).set('Authorization', `Bearer ${token}`);
    expect(delRes.status).toBe(200);
    expect(delRes.body.success).toBe(true);

    const afterDelete = await request(app).get(`/api/projects/${projectId}`).set('Authorization', `Bearer ${token}`);
    expect(afterDelete.status).toBe(404);
  });

  it('rejects unauthenticated project access with 401', async () => {
    const res = await request(app).get('/api/projects');
    expect(res.status).toBe(401);
    const create = await request(app).post('/api/projects').send(validProject);
    expect(create.status).toBe(401);
  });

  it('cross-user access returns 403 for GET/PATCH/DELETE', async () => {
    const { token: ownerToken } = await registerUser({ email: 'owner2@example.com' });
    const { token: otherToken } = await registerUser({
      name: 'Mallory',
      email: 'mallory@example.com',
    });

    const createRes = await request(app)
      .post('/api/projects')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ ...validProject, name: 'Private Project' });
    expect(createRes.status).toBe(201);
    const projectId = createRes.body.data._id;

    const getRes = await request(app).get(`/api/projects/${projectId}`).set('Authorization', `Bearer ${otherToken}`);
    expect(getRes.status).toBe(403);
    expect(getRes.body.success).toBe(false);
    expect(getRes.body.error.code).toBe('FORBIDDEN');

    const patchRes = await request(app)
      .patch(`/api/projects/${projectId}`)
      .set('Authorization', `Bearer ${otherToken}`)
      .send({ name: 'Hijacked' });
    expect(patchRes.status).toBe(403);

    const delRes = await request(app).delete(`/api/projects/${projectId}`).set('Authorization', `Bearer ${otherToken}`);
    expect(delRes.status).toBe(403);

    // Other user's list must not contain owner's project
    const listRes = await request(app).get('/api/projects').set('Authorization', `Bearer ${otherToken}`);
    expect(listRes.status).toBe(200);
    expect(listRes.body.data.some((p) => p._id === projectId)).toBe(false);

    // Malformed id -> 400, missing project -> 404
    const badId = await request(app).get('/api/projects/not-an-objectid').set('Authorization', `Bearer ${ownerToken}`);
    expect(badId.status).toBe(400);

    const fakeId = new mongoose.Types.ObjectId().toString();
    const missing = await request(app).get(`/api/projects/${fakeId}`).set('Authorization', `Bearer ${ownerToken}`);
    expect(missing.status).toBe(404);
  });

  it('POST /api/projects validates input (400 VALIDATION_ERROR)', async () => {
    const { token } = await registerUser({ email: 'validator@example.com' });
    const res = await request(app)
      .post('/api/projects')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'Missing provider/env' });
    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
    expect(Array.isArray(res.body.error.details)).toBe(true);
  });
});
