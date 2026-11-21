import { describe, it, expect, vi, beforeEach } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/app';
import * as dbPool from '../src/db/pool';

describe('Health Endpoints (/api/v1/health)', () => {
  const app = createApp();

  beforeEach(() => {
    vi.restoreAllMocks();
  });

  describe('GET /api/v1/health (Liveness Probe)', () => {
    it('should return 200 OK with service status, uptime, and timestamp', async () => {
      const response = await request(app).get('/api/v1/health');

      expect(response.status).toBe(200);
      expect(response.body).toHaveProperty('status', 'ok');
      expect(response.body).toHaveProperty('service', 'elearning-backend');
      expect(response.body).toHaveProperty('version', '0.1.0');
      expect(response.body).toHaveProperty('uptimeSeconds');
      expect(response.body).toHaveProperty('timestamp');
      expect(typeof response.body.uptimeSeconds).toBe('number');
      expect(new Date(response.body.timestamp).toString()).not.toBe('Invalid Date');
    });
  });

  describe('GET /api/v1/health/ready (Readiness Probe)', () => {
    it('should return 200 OK when database is reachable', async () => {
      vi.spyOn(dbPool, 'checkConnection').mockResolvedValue({
        ok: true,
        latencyMs: 12,
      });

      const response = await request(app).get('/api/v1/health/ready');

      expect(response.status).toBe(200);
      expect(response.body).toHaveProperty('status', 'ready');
      expect(response.body.checks.database.status).toBe('connected');
      expect(response.body.checks.database.latencyMs).toBe(12);
    });

    it('should return 503 Service Unavailable when database is unreachable', async () => {
      vi.spyOn(dbPool, 'checkConnection').mockResolvedValue({
        ok: false,
        error: 'ECONNREFUSED 127.0.0.1:3306',
      });

      const response = await request(app).get('/api/v1/health/ready');

      expect(response.status).toBe(503);
      expect(response.body).toHaveProperty('status', 'not_ready');
      expect(response.body.checks.database.status).toBe('disconnected');
      expect(response.body.checks.database.message).toBe('Database check failed or unreachable');
      // Ensure no raw internal credentials or raw stack is exposed
      expect(JSON.stringify(response.body)).not.toContain('ECONNREFUSED');
    });
  });
});

