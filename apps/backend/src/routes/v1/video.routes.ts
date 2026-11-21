import { Router } from 'express';
import { VideoController } from '../../controllers/video.controller';

const router = Router();

router.get('/:lessonId/subtitles', VideoController.getSubtitles);
router.get('/:lessonId/markers', VideoController.getMarkers);
router.post('/validate-vtt', VideoController.validateVtt);

export default router;

