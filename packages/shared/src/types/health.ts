/**
 * Health check contract types for /api/v1/health and /api/v1/health/ready.
 */

export interface HealthResponse {
  status: 'ok';
  service: string;
  version: string;
  uptimeSeconds: number;
  timestamp: string;
}

export type ReadinessStatus = 'ready' | 'not_ready';

export interface ReadinessResponse {
  status: ReadinessStatus;
  service: string;
  timestamp: string;
  checks: {
    database: {
      status: 'connected' | 'disconnected';
      latencyMs?: number;
      message?: string;
    };
  };
}

