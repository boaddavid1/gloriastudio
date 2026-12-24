import { Router } from 'express';
import { QuizController } from '../../controllers/quiz.controller';
import { authenticateToken } from '../../middlewares/auth.middleware';

const router = Router();

router.get('/:id', authenticateToken, QuizController.getQuiz);
router.post('/:id/submit', authenticateToken, QuizController.submitQuiz);

export default router;

