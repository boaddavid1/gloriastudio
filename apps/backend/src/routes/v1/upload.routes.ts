import { Router } from 'express';
import { UploadController } from '../../controllers/upload.controller';
import { authenticateToken, requireRole } from '../../middlewares/auth.middleware';
import { uploadRateLimiter } from '../../middlewares/rate-limiter.middleware';
import { UserRole } from '@elearning/shared';

const router = Router();

// Upload a file (Instructors, Admins, Super Admins)
router.post(
  '/',
  authenticateToken,
  uploadRateLimiter,
  requireRole(UserRole.INSTRUCTOR, UserRole.ADMIN, UserRole.SUPER_ADMIN),
  UploadController.uploadFile
);

// List uploaded media (Instructors see theirs, Admins see all)
router.get(
  '/',
  authenticateToken,
  requireRole(UserRole.INSTRUCTOR, UserRole.ADMIN, UserRole.SUPER_ADMIN),
  UploadController.getUploads
);

// Delete an uploaded file
router.delete(
  '/:id',
  authenticateToken,
  requireRole(UserRole.INSTRUCTOR, UserRole.ADMIN, UserRole.SUPER_ADMIN),
  UploadController.deleteUpload
);

export default router;
