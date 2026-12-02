import { Router } from 'express';
import { LessonController } from '../../controllers/lesson.controller';
import { authenticateToken, optionalAuthenticateToken } from '../../middlewares/auth.middleware';

const router = Router();

router.get('/by-id/:lessonId', authenticateToken, LessonController.getLessonById);
router.get('/:courseId/:lessonId', authenticateToken, LessonController.getLesson);
router.post('/:courseId/:lessonId/complete', authenticateToken, LessonController.markComplete);

export default router;
