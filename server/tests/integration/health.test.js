import { describe, it, expect } from 'vitest';
import request from 'supertest';
import app from '../../src/app.js';

describe('API Health & Error Handling', () => {
  it('GET / returns API service info', async () => {
    const res = await request(app).get('/');

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.service).toBe('drift API');
    expect(res.body.data.product).toBe('drift');
    expect(res.body.data.healthEndpoint).toBe('/api/health');
  });

  it('GET /api/health returns service and database status', async () => {
    const res = await request(app).get('/api/health');

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.service).toBe('drift API');
    expect(res.body.data.product).toBe('drift');
    expect(['ok', 'degraded']).toContain(res.body.data.status);
    expect(res.body.data.database).toMatchObject({
      configured: expect.any(Boolean),
      connected: expect.any(Boolean),
      operationsAvailable: expect.any(Boolean),
      status: expect.any(String),
      message: expect.any(String),
    });
  });

  it('returns 404 JSON envelope for unknown routes', async () => {
    const res = await request(app).get('/api/unknown-route');

    expect(res.status).toBe(404);
    expect(res.body).toEqual({
      success: false,
      error: {
        code: 'NOT_FOUND',
        message: 'Route not found: GET /api/unknown-route',
      },
    });
  });

  it('allows same-host Vercel origins (including OPTIONS preflight) and rejects untrusted third-party origins', async () => {
    const preflight = await request(app)
      .options('/api/auth/login')
      .set('Host', 'drift-ed.vercel.app')
      .set('Origin', 'https://drift-ed.vercel.app')
      .set('Access-Control-Request-Method', 'POST');
    expect(preflight.status).toBe(204);
    expect(preflight.headers['access-control-allow-origin']).toBe('https://drift-ed.vercel.app');

    const sameHost = await request(app)
      .get('/api/health')
      .set('Host', 'drift-ed.vercel.app')
      .set('Origin', 'https://drift-ed.vercel.app');
    expect(sameHost.status).toBe(200);
    expect(sameHost.headers['access-control-allow-origin']).toBe('https://drift-ed.vercel.app');

    const untrusted = await request(app)
      .get('/api/health')
      .set('Host', 'drift-ed.vercel.app')
      .set('Origin', 'https://untrusted.example.com');
    expect(untrusted.status).toBe(403);
    expect(untrusted.body.error.code).toBe('CORS_FORBIDDEN');
  });
});

