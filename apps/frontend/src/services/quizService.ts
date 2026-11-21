import { QuizDetail, QuizAttemptResult } from '@elearning/shared';
import { apiClient } from './apiClient';

export class QuizService {
  /**
   * Fetches quiz questions and instructions without exposing correct answers.
   */
  public static async getQuiz(quizIdOrLessonId: string | number): Promise<QuizDetail> {
    return apiClient<QuizDetail>(`/quizzes/${quizIdOrLessonId}`);
  }

  /**
   * Submits answers to the backend for authoritative evaluation.
   */
  public static async submitQuiz(
    quizId: number,
    answers: Record<string, number>
  ): Promise<QuizAttemptResult> {
    return apiClient<QuizAttemptResult>(`/quizzes/${quizId}/submit`, {
      method: 'POST',
      body: JSON.stringify({ answers }),
    });
  }
}

