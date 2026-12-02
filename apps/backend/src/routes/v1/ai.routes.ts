import { Router } from 'express';
import { UserRole } from '@elearning/shared';
import { AiController } from '../../controllers/ai.controller';
import { authenticateToken, requireRole } from '../../middlewares/auth.middleware';
import { aiRateLimiter } from '../../middlewares/rate-limiter.middleware';

const router = Router();

// All AI endpoints require an authenticated user and rate limiting
router.use(authenticateToken);
router.use(aiRateLimiter);

// 1. Quota & Usage
router.get('/usage', AiController.getUsage);

// 2. Student AI Learning Features
router.post('/tutor', AiController.chatWithTutor);
router.post('/summarize', AiController.summarizeLesson);
router.post('/practice-questions', AiController.generatePracticeQuestions);
router.post('/explain-code', AiController.explainCode);

// 3. Educational Media Studio (Instructor & Admin Only)
router.post(
  '/media/lesson-script',
  requireRole(UserRole.INSTRUCTOR, UserRole.ADMIN),
  AiController.generateLessonScript
);
router.post(
  '/media/video-outline',
  requireRole(UserRole.INSTRUCTOR, UserRole.ADMIN),
  AiController.generateVideoOutline
);
router.post(
  '/media/subtitles',
  requireRole(UserRole.INSTRUCTOR, UserRole.ADMIN),
  AiController.formatSubtitles
);
router.post(
  '/media/course-content',
  requireRole(UserRole.INSTRUCTOR, UserRole.ADMIN),
  AiController.generateCourseContent
);
router.post(
  '/transcribe-video',
  requireRole(UserRole.INSTRUCTOR, UserRole.ADMIN, UserRole.SUPER_ADMIN),
  AiController.transcribeVideo
);
router.post(
  '/extract-document',
  requireRole(UserRole.INSTRUCTOR, UserRole.ADMIN, UserRole.SUPER_ADMIN),
  AiController.extractDocument
);

// 4. Saved AI Drafts & History Management
router.post('/drafts', AiController.saveDraft);
router.get('/drafts', AiController.listDrafts);
router.get('/drafts/:id', AiController.getDraft);
router.delete('/drafts/:id', AiController.deleteDraft);

export const aiRouter = router;

