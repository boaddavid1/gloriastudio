import { Request, Response } from 'express';
import { healthService } from '../services/health.service';

export class HealthController {
  public static getLiveness(_req: Request, res: Response): void {
    const health = healthService.getLiveness();
    res.status(200).json(health);
  }

  public static async getReadiness(_req: Request, res: Response): Promise<void> {
    const { isReady, response } = await healthService.getReadiness();
    const statusCode = isReady ? 200 : 503;
    res.status(statusCode).json(response);
  }
}

