import { Router } from 'express';
import { ProgressController } from '../../controllers/progress.controller';
import { authenticateToken } from '../../middlewares/auth.middleware';

const router = Router();

router.get('/courses/:courseId', authenticateToken, ProgressController.getCourseProgress);
router.get('/instructor/analytics', authenticateToken, ProgressController.getInstructorStats);

export default router;

