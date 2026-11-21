import { describe, it, expect } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/app';

describe('API Error Handling and Middleware', () => {
  const app = createApp();

  it('should return standard 404 ApiErrorResponse for unmapped routes', async () => {
    const res = await request(app).get('/api/v1/non-existent-route');

    expect(res.status).toBe(404);
    expect(res.body).toHaveProperty('success', false);
    expect(res.body.error).toHaveProperty('code', 'NOT_FOUND');
    expect(res.body.error.message).toContain('Route GET /api/v1/non-existent-route not found');
    expect(res.body).toHaveProperty('meta');
  });

  it('should block disallowed CORS origins', async () => {
    const res = await request(app)
      .get('/api/v1/health')
      .set('Origin', 'http://malicious-website.com');

    expect(res.status).toBe(403);
    expect(res.body.success).toBe(false);
    expect(res.body.error.code).toBe('CORS_DISALLOWED');
  });
});

