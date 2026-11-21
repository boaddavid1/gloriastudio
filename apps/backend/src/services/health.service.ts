import { HealthResponse, ReadinessResponse } from '@elearning/shared';
import { checkConnection } from '../db/pool';

export class HealthService {
  private static readonly SERVICE_NAME = 'elearning-backend';
  private static readonly VERSION = '0.1.0';

  public getLiveness(): HealthResponse {
    return {
      status: 'ok',
      service: HealthService.SERVICE_NAME,
      version: HealthService.VERSION,
      uptimeSeconds: Math.floor(process.uptime()),
      timestamp: new Date().toISOString(),
    };
  }

  public async getReadiness(): Promise<{ isReady: boolean; response: ReadinessResponse }> {
    const timestamp = new Date().toISOString();
    const dbCheck = await checkConnection();

    if (dbCheck.ok) {
      return {
        isReady: true,
        response: {
          status: 'ready',
          service: HealthService.SERVICE_NAME,
          timestamp,
          checks: {
            database: {
              status: 'connected',
              latencyMs: dbCheck.latencyMs,
            },
          },
        },
      };
    }

    return {
      isReady: false,
      response: {
        status: 'not_ready',
        service: HealthService.SERVICE_NAME,
        timestamp,
        checks: {
          database: {
            status: 'disconnected',
            // Never expose raw credentials or internal database strings
            message: 'Database check failed or unreachable',
          },
        },
      },
    };
  }
}

export const healthService = new HealthService();

