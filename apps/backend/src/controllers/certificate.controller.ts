import { Request, Response, NextFunction } from 'express';
import { certificateService } from '../services/certificate.service';
import { ApiSuccessResponse, UserRole } from '@elearning/shared';
import { AppError } from '../errors/app-error';

export class CertificateController {
  /**
   * POST /api/v1/certificates/claim
   * Claims a certificate for a completed course.
   */
  public async claimCertificate(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const userId = req.user?.id;
      if (!userId) {
        throw AppError.unauthorized('Authentication required to claim certificate');
      }

      const { courseId } = req.body;
      if (!courseId || typeof courseId !== 'string') {
        throw AppError.badRequest('courseId is required to claim a certificate');
      }

      const certificate = await certificateService.claimCertificate(userId, courseId.trim());

      const response: ApiSuccessResponse<typeof certificate> = {
        success: true,
        data: certificate,
        meta: {
          timestamp: new Date().toISOString(),
          requestId: req.headers['x-request-id'] as string | undefined,
        },
      };

      res.status(201).json(response);
    } catch (error) {
      next(error);
    }
  }

  /**
   * GET /api/v1/certificates/my
   * Retrieves all verified certificates belonging to the authenticated learner.
   */
  public async getMyCertificates(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const userId = req.user?.id;
      if (!userId) {
        throw AppError.unauthorized('Authentication required');
      }

      const certificates = await certificateService.getMyCertificates(userId);

      const response: ApiSuccessResponse<typeof certificates> = {
        success: true,
        data: certificates,
        meta: {
          timestamp: new Date().toISOString(),
          requestId: req.headers['x-request-id'] as string | undefined,
        },
      };

      res.status(200).json(response);
    } catch (error) {
      next(error);
    }
  }

  /**
   * GET /api/v1/certificates/:id
   * Retrieves a specific certificate by its internal ID (with IDOR protection).
   */
  public async getCertificate(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const userId = req.user?.id;
      const role = req.user?.role as UserRole;
      if (!userId || !role) {
        throw AppError.unauthorized('Authentication required');
      }

      const certId = Number(req.params.id);
      if (isNaN(certId)) {
        throw AppError.badRequest('Invalid certificate ID format');
      }

      const certificate = await certificateService.getCertificateById(certId, userId, role);

      const response: ApiSuccessResponse<typeof certificate> = {
        success: true,
        data: certificate,
        meta: {
          timestamp: new Date().toISOString(),
          requestId: req.headers['x-request-id'] as string | undefined,
        },
      };

      res.status(200).json(response);
    } catch (error) {
      next(error);
    }
  }

  /**
   * GET /api/v1/certificates/verify/:code
   * Public verification endpoint that verifies certificate authenticity.
   */
  public async verifyCertificate(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { code } = req.params;
      if (!code || typeof code !== 'string') {
        throw AppError.badRequest('Verification code is required');
      }

      const verification = await certificateService.verifyCertificate(code);

      const response: ApiSuccessResponse<typeof verification> = {
        success: true,
        data: verification,
        meta: {
          timestamp: new Date().toISOString(),
          requestId: req.headers['x-request-id'] as string | undefined,
        },
      };

      res.status(200).json(response);
    } catch (error) {
      next(error);
    }
  }
}

export const certificateController = new CertificateController();

