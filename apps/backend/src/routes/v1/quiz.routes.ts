import { Router } from 'express';
import { QuizController } from '../../controllers/quiz.controller';
import { authenticateToken, optionalAuthenticateToken } from '../../middlewares/auth.middleware';

const router = Router();

router.get('/:id', optionalAuthenticateToken, QuizController.getQuiz);
router.post('/:id/submit', authenticateToken, QuizController.submitQuiz);

export default router;

