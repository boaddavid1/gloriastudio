import { Request, Response, NextFunction } from 'express';
import { videoService, parseAndValidateWebVTT } from '../services/video.service';
import { AppError } from '../errors/app-error';

export class VideoController {
  public static async getSubtitles(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { lessonId } = req.params;
      if (!lessonId) {
        throw AppError.badRequest('lessonId parameter is required');
      }

      const tracks = await videoService.getSubtitles(lessonId);

      res.status(200).json({
        success: true,
        data: tracks,
        meta: { timestamp: new Date().toISOString() },
      });
    } catch (err) {
      next(err);
    }
  }

  public static async getMarkers(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { lessonId } = req.params;
      if (!lessonId) {
        throw AppError.badRequest('lessonId parameter is required');
      }

      const markers = await videoService.getMarkers(lessonId);

      res.status(200).json({
        success: true,
        data: markers,
        meta: { timestamp: new Date().toISOString() },
      });
    } catch (err) {
      next(err);
    }
  }

  public static async validateVtt(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { vttContent } = req.body;
      if (!vttContent || typeof vttContent !== 'string') {
        throw AppError.badRequest('vttContent string is required');
      }

      const cues = parseAndValidateWebVTT(vttContent);

      res.status(200).json({
        success: true,
        data: {
          valid: true,
          cueCount: cues.length,
          cues,
        },
        meta: { timestamp: new Date().toISOString() },
      });
    } catch (err) {
      next(err);
    }
  }
}

