import { Router } from 'express';
import { VideoController } from '../../controllers/video.controller';
import { authenticateToken, requireRole } from '../../middlewares/auth.middleware';
import { UserRole } from '@elearning/shared';

const router = Router();

router.get('/:lessonId/subtitles', authenticateToken, VideoController.getSubtitles);
router.get('/:lessonId/markers', authenticateToken, VideoController.getMarkers);
router.post(
  '/validate-vtt',
  authenticateToken,
  requireRole(UserRole.INSTRUCTOR, UserRole.ADMIN, UserRole.SUPER_ADMIN),
  VideoController.validateVtt
);

export default router;

