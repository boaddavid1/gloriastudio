import { Router } from 'express';
import { PlaygroundController } from '../../controllers/playground.controller';
import { authenticateToken, requireRole } from '../../middlewares/auth.middleware';
import { UserRole } from '@elearning/shared';

const router = Router();

// Submissions listing & grading (Instructors & Admins)
router.get(
  '/submissions',
  authenticateToken,
  requireRole(UserRole.INSTRUCTOR, UserRole.ADMIN, UserRole.SUPER_ADMIN),
  PlaygroundController.listSubmissions
);

router.patch(
  '/submissions/:id/grade',
  authenticateToken,
  requireRole(UserRole.INSTRUCTOR, UserRole.ADMIN, UserRole.SUPER_ADMIN),
  PlaygroundController.gradeSubmission
);

// Student's own latest submission for an exercise
router.get(
  '/exercises/:exerciseId/submission',
  authenticateToken,
  PlaygroundController.getMyLatestSubmission
);

// Exercise details by lesson ID (authenticated + course enrollment checked)
router.get('/:lessonId', authenticateToken, PlaygroundController.getExercise);

// Save submission (Students, Instructors, Admins)
router.post('/submissions', authenticateToken, PlaygroundController.saveSubmission);

export default router;
