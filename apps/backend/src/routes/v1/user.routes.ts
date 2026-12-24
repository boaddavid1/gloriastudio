import { Router, Request, Response, NextFunction } from 'express';
import { authenticateToken, requireRole, requireSelfOrAdmin } from '../../middlewares/auth.middleware';
import { UserRole } from '@elearning/shared';
import { authService } from '../../services/auth.service';
import { adminService } from '../../services/admin.service';
import { AppError } from '../../errors/app-error';

const router = Router();

/**
 * GET /api/v1/users/:id
 * User Isolation Protected:
 * Learners can only access their own user profile.
 * Attempting to access another user's ID results in HTTP 403 Forbidden.
 * Administrators can access any user profile.
 */
router.get(
  '/:id',
  authenticateToken,
  requireSelfOrAdmin('id'),
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const targetUserId = parseInt(req.params.id, 10);
      const profile = await authService.getUserById(targetUserId);

      if (!profile) {
        throw AppError.notFound(`User with ID ${targetUserId} not found`);
      }

      res.status(200).json({
        success: true,
        data: profile,
        meta: { timestamp: new Date().toISOString() },
      });
    } catch (err) {
      next(err);
    }
  }
);

/**
 * PATCH /api/v1/users/:id/role
 * Strict RBAC: Only ADMIN can modify user roles.
 * Students and instructors attempting to call this endpoint receive HTTP 403.
 */
router.patch(
  '/:id/role',
  authenticateToken,
  requireRole(UserRole.ADMIN, UserRole.SUPER_ADMIN),
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      if (!req.user) {
        throw AppError.unauthorized('Authentication required');
      }

      const targetUserId = parseInt(req.params.id, 10);
      if (isNaN(targetUserId)) {
        throw AppError.badRequest('Invalid user ID');
      }

      const { role } = req.body;
      if (!role || !Object.values(UserRole).includes(role)) {
        throw AppError.unprocessableEntity(
          `Invalid role '${role}'. Supported roles: ${Object.values(UserRole).join(', ')}`
        );
      }

      const updated = await adminService.updateUser(
        targetUserId,
        { role },
        { id: req.user.id, email: req.user.email, role: req.user.role }
      );

      res.status(200).json({
        success: true,
        data: updated,
        meta: { timestamp: new Date().toISOString() },
      });
    } catch (err) {
      next(err);
    }
  }
);

export default router;

