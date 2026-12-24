import { Request, Response, NextFunction } from 'express';
import { quizService } from '../services/quiz.service';
import { SubmitQuizRequestSchema } from '@elearning/shared';
import { AppError } from '../errors/app-error';

export class QuizController {
  public static async getQuiz(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user) {
        throw AppError.unauthorized('Authentication required to access quiz');
      }

      const { id } = req.params;
      if (!id) {
        throw AppError.badRequest('Quiz or lesson identifier parameter is required');
      }

      const quiz = await quizService.getQuiz(id, req.user.id, req.user.role);

      res.status(200).json({
        success: true,
        data: quiz,
        meta: { timestamp: new Date().toISOString() },
      });
    } catch (err) {
      next(err);
    }
  }

  public static async submitQuiz(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user) {
        throw AppError.unauthorized('Authentication required to submit quiz');
      }

      const { id } = req.params;
      const quizId = parseInt(id, 10);
      if (isNaN(quizId)) {
        throw AppError.badRequest('Invalid quiz ID parameter');
      }

      const validated = await SubmitQuizRequestSchema.parseAsync({
        quizId,
        answers: req.body.answers,
      });

      const result = await quizService.submitQuiz(
        validated.quizId,
        req.user.id,
        validated.answers,
        req.user.role
      );

      res.status(200).json({
        success: true,
        data: result,
        meta: { timestamp: new Date().toISOString() },
      });
    } catch (err) {
      next(err);
    }
  }
}

