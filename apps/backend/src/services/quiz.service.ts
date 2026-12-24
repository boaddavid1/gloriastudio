import crypto from 'crypto';
import { RowDataPacket, ResultSetHeader } from 'mysql2/promise';
import {
  QuizDetail,
  QuizAttemptResult,
  QuizQuestionResult,
  UserRole,
  parseQuizQuestionMetadata,
} from '@elearning/shared';
import { executePrepared, pool } from '../db/pool';
import { AppError } from '../errors/app-error';
import { syncCourseProgressToEnrollment } from './progress.helper';
import { realtimeServer } from '../realtime/socket.server';

export interface QuizRow extends RowDataPacket {
  id: number;
  lesson_id: string;
  title: string;
  instructions: string;
  passing_score: number;
}

export interface QuestionRow extends RowDataPacket {
  id: number;
  quiz_id: number;
  question_text: string;
  question_type: 'single_choice' | 'multiple_choice';
  display_order: number;
  explanation: string | null;
}

export interface OptionRow extends RowDataPacket {
  id: number;
  question_id: number;
  option_text: string;
  is_correct: number | boolean;
  display_order: number;
}

export class QuizService {
  private async verifyQuizAccess(
    courseId: string | null | undefined,
    courseStatus: string | null | undefined,
    instructorId: number | null | undefined,
    userId?: number,
    userRole?: string
  ): Promise<void> {
    if (!userId) {
      throw AppError.unauthorized('Authentication required');
    }

    const isOwnerOrAdmin =
      userRole === UserRole.ADMIN ||
      userRole === UserRole.SUPER_ADMIN ||
      (userRole === UserRole.INSTRUCTOR && instructorId === userId);

    if (courseStatus === 'draft' && !isOwnerOrAdmin) {
      throw AppError.forbidden('This course is currently in draft status');
    }

    if (courseId && !isOwnerOrAdmin && userRole === UserRole.STUDENT) {
      const [enrollment] = await executePrepared<RowDataPacket[]>(
        'SELECT id FROM enrollments WHERE user_id = ? AND course_id = ? LIMIT 1',
        [userId, courseId]
      );
      if (enrollment.length === 0) {
        throw AppError.forbidden('You must enroll in this course before accessing its quizzes');
      }
    }
  }

  /**
   * Retrieves quiz questions and options for a student without exposing is_correct.
   */
  public async getQuiz(quizIdOrLessonId: string | number, userId?: number, userRole?: string): Promise<QuizDetail> {
    const isNumeric = !isNaN(Number(quizIdOrLessonId));
    const where = isNumeric
      ? 'q.id = ? OR q.module_id = ? OR q.lesson_id = ?'
      : 'q.module_id = ? OR q.lesson_id = ?';
    const params = isNumeric
      ? [quizIdOrLessonId, quizIdOrLessonId, quizIdOrLessonId]
      : [quizIdOrLessonId, quizIdOrLessonId];

    const [quizzes] = await executePrepared<QuizRow[]>(
      `SELECT q.id, q.module_id, q.lesson_id, q.title, q.instructions, q.passing_score,
              COALESCE(q.course_id, m.course_id, lm.course_id) AS course_id,
              c.status AS course_status, c.instructor_id AS course_instructor_id
       FROM quizzes q
       LEFT JOIN course_modules m ON q.module_id = m.id
       LEFT JOIN course_lessons l ON q.lesson_id = l.id
       LEFT JOIN course_modules lm ON l.module_id = lm.id
       LEFT JOIN courses c ON COALESCE(q.course_id, m.course_id, lm.course_id) = c.id
       WHERE ${where}
       LIMIT 1`,
      params
    );

    if (quizzes.length === 0) {
      throw AppError.notFound(`Quiz was not found`);
    }

    const quiz = quizzes[0];
    await this.verifyQuizAccess(
      quiz.course_id,
      quiz.course_status,
      quiz.course_instructor_id,
      userId,
      userRole
    );

    // Fetch questions
    const [questions] = await executePrepared<QuestionRow[]>(
      `SELECT id, quiz_id, question_text, question_type, display_order, explanation
       FROM quiz_questions 
       WHERE quiz_id = ? 
       ORDER BY display_order ASC`,
      [quiz.id]
    );

    // Fetch options (include is_correct for instructors/admins previewing the quiz)
    const canSeeAnswers =
      userRole === UserRole.INSTRUCTOR ||
      userRole === UserRole.ADMIN ||
      userRole === UserRole.SUPER_ADMIN;

    const questionIds = questions.map((q) => q.id);
    let options: OptionRow[] = [];

    if (questionIds.length > 0) {
      const placeholders = questionIds.map(() => '?').join(',');
      const selectFields = canSeeAnswers
        ? 'id, question_id, option_text, display_order, is_correct'
        : 'id, question_id, option_text, display_order';

      const [optRows] = await pool.query<OptionRow[]>(
        `SELECT ${selectFields} 
         FROM quiz_options 
         WHERE question_id IN (${placeholders}) 
         ORDER BY display_order ASC`,
        questionIds
      );
      options = optRows;
    }

    const optionsByQuestion = new Map<number, any[]>();
    for (const opt of options) {
      const qId = Number(opt.question_id);
      const list = optionsByQuestion.get(qId) || [];
      const item: any = {
        id: Number(opt.id),
        questionId: qId,
        optionText: opt.option_text,
        displayOrder: Number(opt.display_order),
      };
      if (canSeeAnswers && opt.is_correct !== undefined) {
        item.isCorrect = Boolean(opt.is_correct);
      }
      list.push(item);
      optionsByQuestion.set(qId, list);
    }

    // Deterministically shuffle options per (userId, questionId, optionId) for student quiz takers
    // so legacy quizzes whose DB rows defaulted to Option A are evenly distributed across A/B/C/D
    // while keeping option order stable across page refreshes.
    if (!canSeeAnswers) {
      for (const [qId, list] of optionsByQuestion.entries()) {
        list.sort((a, b) => {
          const hashA = crypto.createHash('sha256').update(`${userId || 0}:${qId}:${a.id}`).digest('hex');
          const hashB = crypto.createHash('sha256').update(`${userId || 0}:${qId}:${b.id}`).digest('hex');
          return hashA.localeCompare(hashB);
        });
        list.forEach((item, idx) => {
          item.displayOrder = idx + 1;
        });
      }
    }

    // Check latest attempt for this user if authenticated
    let latestAttempt: QuizAttemptResult | undefined = undefined;
    if (userId) {
      const [attempts] = await executePrepared<RowDataPacket[]>(
        `SELECT id, score, passed, completed_at FROM quiz_attempts 
         WHERE quiz_id = ? AND user_id = ? 
         ORDER BY completed_at DESC LIMIT 1`,
        [quiz.id, userId]
      );

      if (attempts.length > 0) {
        const att = attempts[0];
        const [answers] = await executePrepared<RowDataPacket[]>(
          `SELECT qaa.question_id, qaa.selected_option_id, qaa.is_correct, qq.explanation,
                  (SELECT id FROM quiz_options WHERE question_id = qaa.question_id AND is_correct = 1 LIMIT 1) AS correct_option_id
           FROM quiz_attempt_answers qaa
           JOIN quiz_questions qq ON qaa.question_id = qq.id
           WHERE qaa.attempt_id = ?`,
          [att.id]
        );

        latestAttempt = {
          attemptId: att.id,
          quizId: quiz.id,
          score: att.score,
          passed: Boolean(att.passed),
          passingScore: quiz.passing_score,
          totalQuestions: questions.length,
          correctCount: answers.filter((a) => Boolean(a.is_correct)).length,
          completedAt: att.completed_at,
          results: answers.map((a) => ({
            questionId: a.question_id,
            selectedOptionId: a.selected_option_id,
            correctOptionId: a.correct_option_id,
            isCorrect: Boolean(a.is_correct),
            explanation: a.explanation,
          })),
        };
      }
    }

    return {
      id: quiz.id,
      lessonId: quiz.lesson_id,
      title: quiz.title,
      instructions: quiz.instructions,
      passingScore: quiz.passing_score,
      totalQuestions: questions.length,
      questions: questions.map((q) => {
        const parsed = parseQuizQuestionMetadata(String(q.question_text || ''));
        return {
          id: Number(q.id),
          quizId: Number(q.quiz_id),
          questionText: parsed.questionText,
          questionType: q.question_type,
          displayOrder: Number(q.display_order),
          difficultyLevel: parsed.difficultyLevel,
          moduleTitle: parsed.moduleTitle,
          options: optionsByQuestion.get(Number(q.id)) || [],
          // Explanation only exposed if student already attempted
          explanation: latestAttempt ? q.explanation || undefined : undefined,
        };
      }),
      latestAttempt,
    };
  }

  /**
   * Evaluates student quiz submission authoritatively on the server.
   */
  public async submitQuiz(
    quizId: number,
    userId: number,
    answers: Record<string, number>,
    userRole: string = UserRole.STUDENT
  ): Promise<QuizAttemptResult> {
    const [quizzes] = await executePrepared<RowDataPacket[]>(
      `SELECT q.id, q.lesson_id, q.module_id, COALESCE(q.course_id, m.course_id, lm.course_id) AS course_id,
              c.status AS course_status, c.instructor_id AS course_instructor_id,
              q.title, q.passing_score
       FROM quizzes q
       LEFT JOIN course_modules m ON q.module_id = m.id
       LEFT JOIN course_lessons l ON q.lesson_id = l.id
       LEFT JOIN course_modules lm ON l.module_id = lm.id
       LEFT JOIN courses c ON COALESCE(q.course_id, m.course_id, lm.course_id) = c.id
       WHERE q.id = ? LIMIT 1`,
      [quizId]
    );

    if (quizzes.length === 0) {
      throw AppError.notFound(`Quiz with ID ${quizId} was not found`);
    }

    const quiz = quizzes[0];
    await this.verifyQuizAccess(
      quiz.course_id,
      quiz.course_status,
      quiz.course_instructor_id,
      userId,
      userRole
    );

    // Fetch all questions and correct options from database
    const [questions] = await executePrepared<QuestionRow[]>(
      'SELECT id, question_text, explanation FROM quiz_questions WHERE quiz_id = ?',
      [quizId]
    );

    if (questions.length === 0) {
      throw AppError.badRequest('Quiz has no configured questions');
    }

    const [correctOptions] = await pool.query<OptionRow[]>(
      `SELECT id, question_id 
       FROM quiz_options 
       WHERE question_id IN (${questions.map(() => '?').join(',')}) AND is_correct = 1`,
      questions.map((q) => q.id)
    );

    const correctMap = new Map<number, number>();
    for (const opt of correctOptions) {
      correctMap.set(opt.question_id, opt.id);
    }

    let correctCount = 0;
    const questionResults: QuizQuestionResult[] = [];

    for (const q of questions) {
      const selectedOptionId = answers[String(q.id)] || answers[q.id as unknown as string];
      const correctOptionId = correctMap.get(q.id) || 0;
      const isCorrect = selectedOptionId === correctOptionId;

      if (isCorrect) correctCount++;

      questionResults.push({
        questionId: q.id,
        selectedOptionId: selectedOptionId || 0,
        correctOptionId,
        isCorrect,
        explanation: q.explanation || undefined,
      });
    }

    const score = Math.round((correctCount / questions.length) * 100);
    const passed = score >= quiz.passing_score;

    // Record attempt
    const [attemptResult] = await executePrepared<ResultSetHeader>(
      'INSERT INTO quiz_attempts (quiz_id, user_id, score, passed) VALUES (?, ?, ?, ?)',
      [quizId, userId, score, passed ? 1 : 0]
    );

    const attemptId = attemptResult.insertId;

    // Record individual answers
    for (const r of questionResults) {
      if (r.selectedOptionId > 0) {
        await executePrepared(
          'INSERT INTO quiz_attempt_answers (attempt_id, question_id, selected_option_id, is_correct) VALUES (?, ?, ?, ?)',
          [attemptId, r.questionId, r.selectedOptionId, r.isCorrect ? 1 : 0]
        );
      }
    }

    // Sync course progress & push real-time progress update if enrolled
    const resolvedCourseId = quiz.course_id as string | undefined;
    if (resolvedCourseId) {
      try {
        const [enrollmentRows] = await executePrepared<RowDataPacket[]>(
          'SELECT id FROM enrollments WHERE user_id = ? AND course_id = ? LIMIT 1',
          [userId, resolvedCourseId]
        );
        if (enrollmentRows.length > 0) {
          if (passed && quiz.lesson_id) {
            await executePrepared(
              `INSERT INTO lesson_progress (user_id, course_id, lesson_id, is_completed, completed_at)
               VALUES (?, ?, ?, TRUE, CURRENT_TIMESTAMP)
               ON DUPLICATE KEY UPDATE is_completed = TRUE, completed_at = CURRENT_TIMESTAMP`,
              [userId, resolvedCourseId, quiz.lesson_id]
            );
          }
          const synced = await syncCourseProgressToEnrollment(userId, resolvedCourseId);
          realtimeServer.sendToUser(userId, 'progress:updated', synced);
        }
      } catch {
        // Non-blocking sync
      }
    }

    return {
      attemptId,
      quizId,
      score,
      passed,
      passingScore: quiz.passing_score,
      totalQuestions: questions.length,
      correctCount,
      completedAt: new Date().toISOString(),
      results: questionResults,
    };
  }
}

export const quizService = new QuizService();

