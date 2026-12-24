import { Request, Response, NextFunction } from 'express';
import { executePrepared, pool } from '../db/pool';
import { RowDataPacket, ResultSetHeader } from 'mysql2/promise';
import { SaveExerciseSubmissionSchema, UserRole } from '@elearning/shared';
import { AppError } from '../errors/app-error';
import { notificationService } from '../services/notification.service';

export class PlaygroundController {
  private static async verifyLessonExerciseAccess(
    courseId: string | null | undefined,
    courseStatus: string | null | undefined,
    instructorId: number | null | undefined,
    userId: number,
    userRole: UserRole
  ): Promise<void> {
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
        throw AppError.forbidden('You must enroll in this course before accessing its exercises');
      }
    }
  }

  public static async getExercise(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user) {
        throw AppError.unauthorized('Authentication required');
      }

      const { lessonId } = req.params;
      if (!lessonId) {
        throw AppError.badRequest('lessonId parameter is required');
      }

      const [rows] = await executePrepared<RowDataPacket[]>(
        `SELECT ce.id, ce.lesson_id AS lessonId, ce.title, ce.instructions, 
                ce.initial_html AS initialHtml, ce.initial_css AS initialCss, ce.initial_js AS initialJs,
                ce.test_rubric, cm.course_id AS courseId, c.status AS courseStatus, c.instructor_id AS instructorId
         FROM code_exercises ce
         LEFT JOIN course_lessons cl ON ce.lesson_id = cl.id
         LEFT JOIN course_modules cm ON cl.module_id = cm.id
         LEFT JOIN courses c ON cm.course_id = c.id
         WHERE ce.lesson_id = ? 
         LIMIT 1`,
        [lessonId]
      );

      if (rows.length === 0) {
        throw AppError.notFound(`No code exercise found for lesson '${lessonId}'`);
      }

      const ex = rows[0];
      await PlaygroundController.verifyLessonExerciseAccess(
        ex.courseId,
        ex.courseStatus,
        ex.instructorId,
        req.user.id,
        req.user.role
      );

      res.status(200).json({
        success: true,
        data: {
          id: ex.id,
          lessonId: ex.lessonId,
          title: ex.title,
          instructions: ex.instructions,
          initialHtml: ex.initialHtml,
          initialCss: ex.initialCss,
          initialJs: ex.initialJs,
          testRubric: typeof ex.test_rubric === 'string' ? JSON.parse(ex.test_rubric) : ex.test_rubric,
        },
        meta: { timestamp: new Date().toISOString() },
      });
    } catch (err) {
      next(err);
    }
  }

  public static async saveSubmission(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user) {
        throw AppError.unauthorized('Authentication required');
      }

      const validated = await SaveExerciseSubmissionSchema.parseAsync(req.body);

      const [exRows] = await executePrepared<RowDataPacket[]>(
        `SELECT ce.id, cm.course_id AS courseId, c.status AS courseStatus, c.instructor_id AS instructorId
         FROM code_exercises ce
         LEFT JOIN course_lessons cl ON ce.lesson_id = cl.id
         LEFT JOIN course_modules cm ON cl.module_id = cm.id
         LEFT JOIN courses c ON cm.course_id = c.id
         WHERE ce.id = ? LIMIT 1`,
        [validated.exerciseId]
      );

      if (exRows.length === 0) {
        throw AppError.notFound(`Code exercise #${validated.exerciseId} not found`);
      }

      await PlaygroundController.verifyLessonExerciseAccess(
        exRows[0].courseId,
        exRows[0].courseStatus,
        exRows[0].instructorId,
        req.user.id,
        req.user.role
      );

      const [result] = await executePrepared<ResultSetHeader>(
        `INSERT INTO exercise_submissions (exercise_id, user_id, submitted_html, submitted_css, submitted_js, status)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [
          validated.exerciseId,
          req.user.id,
          validated.submittedHtml,
          validated.submittedCss,
          validated.submittedJs,
          validated.status,
        ]
      );

      res.status(201).json({
        success: true,
        data: {
          id: result.insertId,
          exerciseId: validated.exerciseId,
          userId: req.user.id,
          status: validated.status,
          createdAt: new Date().toISOString(),
        },
        meta: { timestamp: new Date().toISOString() },
      });
    } catch (err) {
      next(err);
    }
  }

  /**
   * Retrieves the authenticated user's latest submission for an exercise.
   */
  public static async getMyLatestSubmission(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user) {
        throw AppError.unauthorized('Authentication required');
      }

      const exerciseId = parseInt(req.params.exerciseId, 10);
      if (isNaN(exerciseId)) {
        throw AppError.badRequest('Invalid exercise ID');
      }

      const [rows] = await pool.query<RowDataPacket[]>(
        `SELECT id, exercise_id as exerciseId, user_id as userId, submitted_html as submittedHtml,
                submitted_css as submittedCss, submitted_js as submittedJs, status, grade, feedback,
                created_at as createdAt, graded_at as gradedAt
         FROM exercise_submissions
         WHERE user_id = ? AND exercise_id = ?
         ORDER BY id DESC LIMIT 1`,
        [req.user.id, exerciseId]
      );

      res.status(200).json({
        success: true,
        data: rows.length > 0 ? rows[0] : null,
        meta: { timestamp: new Date().toISOString() },
      });
    } catch (err) {
      next(err);
    }
  }

  /**
   * Lists exercise submissions for instructors with grading queues.
   */
  public static async listSubmissions(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user) {
        throw AppError.unauthorized('Authentication required');
      }

      const { filter = 'all', page = '1', limit = '50' } = req.query;
      const pageNum = Math.max(1, parseInt(page as string, 10) || 1);
      const limitNum = Math.min(100, Math.max(1, parseInt(limit as string, 10) || 50));
      const offset = (pageNum - 1) * limitNum;

      const conditions: string[] = [];
      const queryParams: any[] = [];

      if (filter === 'pending') {
        conditions.push('es.grade IS NULL');
      } else if (filter === 'graded') {
        conditions.push('es.grade IS NOT NULL');
      }

      if (req.user.role === UserRole.INSTRUCTOR) {
        conditions.push('c.instructor_id = ?');
        queryParams.push(req.user.id);
      }

      const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
      const courseScopeJoins = `
         JOIN code_exercises ce ON es.exercise_id = ce.id
         LEFT JOIN course_lessons cl ON ce.lesson_id = cl.id
         LEFT JOIN course_modules cm ON cl.module_id = cm.id
         LEFT JOIN courses c ON cm.course_id = c.id
      `;

      // Count total
      const [countRows] = await pool.query<RowDataPacket[]>(
        `SELECT COUNT(*) as total FROM exercise_submissions es ${courseScopeJoins} ${whereClause}`,
        queryParams
      );
      const total = Number(countRows[0]?.total || 0);

      // Fetch items
      const selectParams = [...queryParams, limitNum, offset];
      const [rows] = await pool.query<RowDataPacket[]>(
        `SELECT es.id, es.exercise_id as exerciseId, es.user_id as userId,
                u.full_name as studentName, u.email as studentEmail,
                ce.title as exerciseTitle, ce.lesson_id as lessonId,
                es.submitted_html as submittedHtml, es.submitted_css as submittedCss, es.submitted_js as submittedJs,
                es.status, es.grade, es.feedback, es.created_at as createdAt, es.graded_at as gradedAt
         FROM exercise_submissions es
         JOIN users u ON es.user_id = u.id
         ${courseScopeJoins}
         ${whereClause}
         ORDER BY es.id DESC
         LIMIT ? OFFSET ?`,
        selectParams
      );

      res.status(200).json({
        success: true,
        data: {
          items: rows,
          total,
          page: pageNum,
          limit: limitNum,
          totalPages: Math.ceil(total / limitNum),
        },
        meta: { timestamp: new Date().toISOString() },
      });
    } catch (err) {
      next(err);
    }
  }

  /**
   * Grades a student's exercise submission and triggers an instant real-time notification.
   */
  public static async gradeSubmission(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user) {
        throw AppError.unauthorized('Authentication required');
      }

      const submissionId = parseInt(req.params.id, 10);
      if (isNaN(submissionId)) {
        throw AppError.badRequest('Invalid submission ID');
      }

      const { grade, feedback } = req.body;
      const score = Math.round(Number(grade));

      if (isNaN(score) || score < 0 || score > 100) {
        throw AppError.badRequest('Grade must be an integer between 0 and 100');
      }

      // Check submission existence and ownership
      const [existing] = await pool.query<RowDataPacket[]>(
        `SELECT es.id, es.user_id, ce.title, ce.lesson_id, c.instructor_id
         FROM exercise_submissions es
         JOIN code_exercises ce ON es.exercise_id = ce.id
         LEFT JOIN course_lessons cl ON ce.lesson_id = cl.id
         LEFT JOIN course_modules cm ON cl.module_id = cm.id
         LEFT JOIN courses c ON cm.course_id = c.id
         WHERE es.id = ?`,
        [submissionId]
      );

      if (existing.length === 0) {
        throw AppError.notFound('Exercise submission not found');
      }

      const sub = existing[0];
      if (req.user.role === UserRole.INSTRUCTOR && sub.instructor_id !== req.user.id) {
        throw AppError.forbidden('You are only authorized to grade submissions for your own courses.');
      }

      // Update record
      await pool.execute(
        `UPDATE exercise_submissions
         SET grade = ?, feedback = ?, graded_by = ?, graded_at = NOW(), status = 'passed'
         WHERE id = ?`,
        [score, feedback || 'Practical coding criteria verified.', req.user.id, submissionId]
      );

      // Dispatch real-time alert to student
      await notificationService
        .createNotification({
          recipientId: sub.user_id,
          actorId: req.user.id,
          title: 'Lab Exercise Evaluated',
          message: `Your code submission for "${sub.title}" has been graded: ${score}/100.${feedback ? ` Feedback: "${feedback}"` : ''}`,
          category: 'grade',
          actionUrl: `/playground/${sub.lesson_id}`,
          actionLabel: 'Review Code & Grade',
        })
        .catch((notifErr) => console.warn('[PlaygroundController] Notification dispatch failed:', notifErr));

      res.status(200).json({
        success: true,
        message: 'Submission graded successfully and feedback delivered.',
        data: {
          id: submissionId,
          grade: score,
          feedback: feedback || 'Practical coding criteria verified.',
          gradedAt: new Date().toISOString(),
        },
        meta: { timestamp: new Date().toISOString() },
      });
    } catch (err) {
      next(err);
    }
  }
}
