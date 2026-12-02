import { RowDataPacket, ResultSetHeader } from 'mysql2/promise';
import { UserRole, LessonDetail } from '@elearning/shared';
import { executePrepared, pool } from '../db/pool';
import { AppError } from '../errors/app-error';
import { realtimeServer } from '../realtime/socket.server';

export interface LessonExtendedRow extends RowDataPacket {
  id: string;
  module_id: string;
  course_id: string;
  course_title: string;
  course_status: string;
  instructor_id: number | null;
  module_title: string;
  module_order: number;
  lesson_order: number;
  title: string;
  slug?: string;
  duration_minutes: number;
  type: 'video' | 'reading' | 'lab' | 'quiz';
  description?: string;
  video_url?: string;
  document_url?: string;
  document_name?: string;
  lab_project?: string;
  content?: string;
  is_published: number | boolean;
}

export class LessonService {
  /**
   * Retrieves lesson content, interactive triggers, code exercises, or quizzes.
   * Enforces enrollment verification and draft privacy.
   */
  public async getLessonDetails(
    courseId: string,
    lessonId: string,
    userId?: number | null,
    userRole?: UserRole | null
  ): Promise<LessonDetail> {
    return this.fetchLessonDetails(courseId, lessonId, userId, userRole);
  }

  /**
   * Resolves a lesson by ID or slug without requiring courseId in the URL.
   */
  public async getLessonDetailsById(
    lessonId: string,
    userId?: number | null,
    userRole?: UserRole | null
  ): Promise<LessonDetail> {
    return this.fetchLessonDetails(null, lessonId, userId, userRole);
  }

  private async fetchLessonDetails(
    courseId: string | null,
    lessonId: string,
    userId?: number | null,
    userRole?: UserRole | null
  ): Promise<LessonDetail> {
    const whereClause = courseId
      ? '(c.id = ? OR c.slug = ?) AND (l.id = ? OR l.slug = ?)'
      : '(l.id = ? OR l.slug = ?)';
    const queryParams = courseId ? [courseId, courseId, lessonId, lessonId] : [lessonId, lessonId];

    const sql = `
      SELECT 
        l.id, l.module_id, l.lesson_order, l.title, l.slug, l.duration_minutes, l.type,
        l.description, COALESCE(l.video_url, m.video_url) AS video_url, l.content, l.is_published,
        m.title AS module_title, m.module_order, m.course_id,
        m.document_url, m.document_name, m.lab_project,
        c.title AS course_title, c.status AS course_status, c.instructor_id
      FROM course_lessons l
      JOIN course_modules m ON l.module_id = m.id
      JOIN courses c ON m.course_id = c.id
      WHERE ${whereClause}
      LIMIT 1
    `;

    const [rows] = await executePrepared<LessonExtendedRow[]>(sql, queryParams);

    if (rows.length === 0) {
      throw AppError.notFound(
        courseId
          ? `Lesson '${lessonId}' was not found in course '${courseId}'`
          : `Lesson '${lessonId}' was not found`
      );
    }

    const lesson = rows[0];

    // Draft privacy verification
    const isOwnerOrAdmin =
      userRole === UserRole.ADMIN ||
      userRole === UserRole.SUPER_ADMIN ||
      (userRole === UserRole.INSTRUCTOR && lesson.instructor_id === userId);

    if (lesson.course_status === 'draft' && !isOwnerOrAdmin) {
      throw AppError.forbidden('This course is currently in draft status');
    }

    if (!Boolean(lesson.is_published) && !isOwnerOrAdmin) {
      throw AppError.forbidden('This lesson is currently unpublished');
    }

    // Access isolation: If student, verify enrollment in the course
    if (userRole === UserRole.STUDENT && userId) {
      const [enrollment] = await executePrepared<RowDataPacket[]>(
        'SELECT id FROM enrollments WHERE user_id = ? AND course_id = ? LIMIT 1',
        [userId, lesson.course_id]
      );

      if (enrollment.length === 0) {
        throw AppError.forbidden('You must enroll in this course before accessing its full lesson content');
      }
    }

    // Check completion status
    let isCompleted = false;
    if (userId) {
      const [prog] = await executePrepared<RowDataPacket[]>(
        'SELECT is_completed FROM lesson_progress WHERE user_id = ? AND lesson_id = ? LIMIT 1',
        [userId, lesson.id]
      );
      isCompleted = prog.length > 0 && Boolean(prog[0].is_completed);
    }

    // Determine previous and next lessons in course order
    const [allLessons] = await executePrepared<RowDataPacket[]>(
      `SELECT l.id, l.slug 
       FROM course_lessons l
       JOIN course_modules m ON l.module_id = m.id
       WHERE m.course_id = ? AND l.is_published = 1
       ORDER BY m.module_order ASC, l.lesson_order ASC`,
      [lesson.course_id]
    );

    const currentIndex = allLessons.findIndex((l) => l.id === lesson.id || l.slug === lesson.slug);
    const previousLessonId = currentIndex > 0 ? allLessons[currentIndex - 1].id : undefined;
    const nextLessonId = currentIndex >= 0 && currentIndex < allLessons.length - 1 ? allLessons[currentIndex + 1].id : undefined;

    // Fetch subtitles & markers if video exists
    let subtitles: any[] = [];
    let markers: any[] = [];
    if (lesson.type === 'video' || lesson.video_url) {
      const [subs] = await executePrepared<RowDataPacket[]>(
        'SELECT id, lesson_id AS lessonId, language, label, vtt_content AS vttContent, is_default AS isDefault FROM video_subtitles WHERE lesson_id = ?',
        [lesson.id]
      );
      subtitles = subs.map((s) => ({ ...s, isDefault: Boolean(s.isDefault) }));

      const [marks] = await executePrepared<RowDataPacket[]>(
        'SELECT id, lesson_id AS lessonId, timestamp_seconds AS timestampSeconds, marker_type AS markerType, title, content, question_payload, duration_seconds AS durationSeconds FROM video_interactive_markers WHERE lesson_id = ? ORDER BY timestamp_seconds ASC',
        [lesson.id]
      );
      markers = marks.map((m) => ({
        ...m,
        questionPayload: typeof m.question_payload === 'string' ? JSON.parse(m.question_payload) : m.question_payload,
      }));
    }

    // Fetch code exercise if present
    let exercise: any = undefined;
    const [exRows] = await executePrepared<RowDataPacket[]>(
      'SELECT id, lesson_id AS lessonId, title, instructions, initial_html AS initialHtml, initial_css AS initialCss, initial_js AS initialJs, test_rubric FROM code_exercises WHERE lesson_id = ? LIMIT 1',
      [lesson.id]
    );
    if (exRows.length > 0) {
      const ex = exRows[0];
      exercise = {
        id: ex.id,
        lessonId: ex.lessonId,
        title: ex.title,
        instructions: ex.instructions,
        initialHtml: ex.initialHtml,
        initialCss: ex.initialCss,
        initialJs: ex.initialJs,
        testRubric: typeof ex.test_rubric === 'string' ? JSON.parse(ex.test_rubric) : ex.test_rubric,
      };
    }

    // Fetch quiz if present (lesson-level or module-level)
    let quiz: any = undefined;
    const [quizRows] = await executePrepared<RowDataPacket[]>(
      'SELECT id, lesson_id AS lessonId, title, instructions, passing_score AS passingScore FROM quizzes WHERE lesson_id = ? OR module_id = ? LIMIT 1',
      [lesson.id, lesson.module_id]
    );
    if (quizRows.length > 0) {
      const q = quizRows[0];
      const [qCount] = await executePrepared<RowDataPacket[]>(
        'SELECT COUNT(*) as total FROM quiz_questions WHERE quiz_id = ?',
        [q.id]
      );
      quiz = {
        id: q.id,
        lessonId: q.lessonId,
        title: q.title,
        instructions: q.instructions,
        passingScore: q.passingScore,
        totalQuestions: Number(qCount[0]?.total || 0),
      };
    }

    return {
      id: lesson.id,
      moduleId: lesson.module_id,
      courseId: lesson.course_id,
      courseTitle: lesson.course_title,
      moduleTitle: lesson.module_title,
      lessonOrder: Number(lesson.lesson_order),
      title: lesson.title,
      slug: lesson.slug || lesson.id,
      description: lesson.description || '',
      durationMinutes: Number(lesson.duration_minutes),
      type: lesson.type,
      videoUrl: lesson.video_url || undefined,
      documentUrl: lesson.document_url || undefined,
      documentName: lesson.document_name || undefined,
      labProject: lesson.lab_project || undefined,
      content: lesson.content || '',
      isPublished: Boolean(lesson.is_published),
      isCompleted,
      previousLessonId,
      nextLessonId,
      exercise,
      subtitles,
      markers,
      quiz,
    };
  }

  /**
   * Records or toggles lesson completion in the database, recalculates course progress,
   * and pushes real-time updates to the student's active WebSocket sessions.
   */
  public async markLessonComplete(courseId: string, lessonId: string, userId: number, completed = true) {
    // 1. Verify user is enrolled
    const [enrollment] = await executePrepared<RowDataPacket[]>(
      'SELECT id FROM enrollments WHERE user_id = ? AND (course_id = ? OR course_id IN (SELECT id FROM courses WHERE slug = ?)) LIMIT 1',
      [userId, courseId, courseId]
    );

    if (enrollment.length === 0) {
      throw AppError.forbidden('User is not enrolled in this course');
    }

    // 2. Resolve canonical course_id and lesson_id
    const [lessonRow] = await executePrepared<RowDataPacket[]>(
      `SELECT l.id, m.course_id 
       FROM course_lessons l 
       JOIN course_modules m ON l.module_id = m.id 
       WHERE (l.id = ? OR l.slug = ?) LIMIT 1`,
      [lessonId, lessonId]
    );

    if (lessonRow.length === 0) {
      throw AppError.notFound(`Lesson '${lessonId}' was not found`);
    }

    const canonicalLessonId = lessonRow[0].id;
    const canonicalCourseId = lessonRow[0].course_id;
    const isCompletedFlag = Boolean(completed);

    // 3. Upsert completion record
    if (isCompletedFlag) {
      await executePrepared<ResultSetHeader>(
        `INSERT INTO lesson_progress (user_id, course_id, lesson_id, is_completed, completed_at)
         VALUES (?, ?, ?, TRUE, CURRENT_TIMESTAMP)
         ON DUPLICATE KEY UPDATE is_completed = TRUE, completed_at = CURRENT_TIMESTAMP`,
        [userId, canonicalCourseId, canonicalLessonId]
      );
    } else {
      await executePrepared<ResultSetHeader>(
        `INSERT INTO lesson_progress (user_id, course_id, lesson_id, is_completed, completed_at)
         VALUES (?, ?, ?, FALSE, NULL)
         ON DUPLICATE KEY UPDATE is_completed = FALSE, completed_at = NULL`,
        [userId, canonicalCourseId, canonicalLessonId]
      );
    }

    // 4. Calculate total published lessons vs completed published lessons
    const [totalRows] = await executePrepared<RowDataPacket[]>(
      `SELECT COUNT(l.id) AS total
       FROM course_lessons l
       JOIN course_modules m ON l.module_id = m.id
       WHERE m.course_id = ? AND l.is_published = 1`,
      [canonicalCourseId]
    );
    const totalLessons = Number(totalRows[0]?.total || 1);

    const [completedRows] = await executePrepared<RowDataPacket[]>(
      `SELECT COUNT(lp.id) AS completed
       FROM lesson_progress lp
       JOIN course_lessons l ON lp.lesson_id = l.id
       WHERE lp.user_id = ? AND lp.course_id = ? AND lp.is_completed = 1 AND l.is_published = 1`,
      [userId, canonicalCourseId]
    );
    const completedCount = Number(completedRows[0]?.completed || 0);

    const progressPercentage = Math.min(100, Math.round((completedCount / totalLessons) * 100));
    const isFinished = progressPercentage === 100;

    // 5. Update enrollment table
    await executePrepared<ResultSetHeader>(
      `UPDATE enrollments 
       SET progress_percentage = ?, 
           status = IF(? = 1, 'completed', IF(status = 'completed', 'active', status)),
           completed_at = IF(? = 1, COALESCE(completed_at, CURRENT_TIMESTAMP), NULL),
           last_accessed_at = CURRENT_TIMESTAMP
       WHERE user_id = ? AND course_id = ?`,
      [progressPercentage, isFinished ? 1 : 0, isFinished ? 1 : 0, userId, canonicalCourseId]
    );

    // 6. Return progress breakdown
    const [completedList] = await executePrepared<RowDataPacket[]>(
      'SELECT lesson_id FROM lesson_progress WHERE user_id = ? AND course_id = ? AND is_completed = 1',
      [userId, canonicalCourseId]
    );

    const progressPayload = {
      courseId: canonicalCourseId,
      lessonId: canonicalLessonId,
      isCompleted: isCompletedFlag,
      totalLessons,
      completedCount,
      completedLessonsCount: completedCount,
      progressPercentage,
      completedLessonIds: completedList.map((r) => r.lesson_id),
    };

    try {
      realtimeServer.sendToUser(userId, 'progress:updated', progressPayload);
    } catch {
      // Non-blocking in serverless mode
    }

    return progressPayload;
  }
}

export const lessonService = new LessonService();

