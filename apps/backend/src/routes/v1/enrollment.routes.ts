import { Router } from 'express';
import { EnrollmentController } from '../../controllers/enrollment.controller';
import { authenticateToken, requirePermission } from '../../middlewares/auth.middleware';
import { Permission } from '@elearning/shared';

const router = Router();

router.post(
  '/',
  authenticateToken,
  requirePermission(Permission.COURSE_ENROLL),
  EnrollmentController.enroll
);
router.get('/my', authenticateToken, EnrollmentController.getMyEnrollments);

export default router;

