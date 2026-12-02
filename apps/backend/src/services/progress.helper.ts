import { RowDataPacket, ResultSetHeader } from 'mysql2/promise';
import { executePrepared, pool } from '../db/pool';

export interface SyncedCourseProgress {
  courseId: string;
  totalLessons: number;
  completedCount: number;
  completedLessonsCount: number;
  completedLessonIds: string[];
  totalQuizzes: number;
  passedQuizzes: number;
  passedQuizIds: number[];
  progressPercentage: number;
  courseCompleted: boolean;
}

/**
 * Resolves the canonical course progress breakdown (published lessons + compulsory quizzes)
 * for a given user & course without mutating enrollments.
 */
export async function computeCourseProgressStats(
  userId: number,
  canonicalCourseId: string
): Promise<SyncedCourseProgress> {
  const [totalRows] = await executePrepared<RowDataPacket[]>(
    `SELECT COUNT(l.id) AS total
     FROM course_lessons l
     JOIN course_modules m ON l.module_id = m.id
     WHERE m.course_id = ? AND l.is_published = 1`,
    [canonicalCourseId]
  );
  const totalLessons = Number(totalRows[0]?.total || 0);

  const [completedRows] = await executePrepared<RowDataPacket[]>(
    `SELECT lp.lesson_id
     FROM lesson_progress lp
     JOIN course_lessons l ON lp.lesson_id = l.id
     JOIN course_modules m ON l.module_id = m.id
     WHERE lp.user_id = ? AND m.course_id = ? AND lp.is_completed = 1 AND l.is_published = 1
     ORDER BY lp.completed_at DESC`,
    [userId, canonicalCourseId]
  );
  const completedLessonIds = completedRows.map((r) => r.lesson_id);
  const completedCount = completedLessonIds.length;

  const [quizRows] = await executePrepared<RowDataPacket[]>(
    `SELECT DISTINCT q.id
     FROM quizzes q
     LEFT JOIN course_lessons l ON q.lesson_id = l.id
     LEFT JOIN course_modules m ON (l.module_id = m.id OR q.module_id = m.id)
     WHERE m.course_id = ? OR q.course_id = ?`,
    [canonicalCourseId, canonicalCourseId]
  );
  const quizIds = quizRows.map((q) => Number(q.id));
  const totalQuizzes = quizIds.length;

  let passedQuizIds: number[] = [];
  if (quizIds.length > 0) {
    const placeholders = quizIds.map(() => '?').join(',');
    const [passedRows] = await pool.query<RowDataPacket[]>(
      `SELECT DISTINCT quiz_id
       FROM quiz_attempts
       WHERE user_id = ? AND passed = 1 AND quiz_id IN (${placeholders})`,
      [userId, ...quizIds]
    );
    passedQuizIds = passedRows.map((r) => Number(r.quiz_id));
  }
  const passedQuizzes = passedQuizIds.length;

  const totalRequirements = totalLessons + totalQuizzes;
  const completedRequirements = completedCount + passedQuizzes;
  const progressPercentage =
    totalRequirements > 0 ? Math.min(100, Math.round((completedRequirements / totalRequirements) * 100)) : 0;

  const lessonsDone = totalLessons === 0 || completedCount >= totalLessons;
  const quizzesDone = totalQuizzes === 0 || passedQuizzes >= totalQuizzes;
  const courseCompleted = totalRequirements > 0 && lessonsDone && quizzesDone;

  return {
    courseId: canonicalCourseId,
    totalLessons,
    completedCount,
    completedLessonsCount: completedCount,
    completedLessonIds,
    totalQuizzes,
    passedQuizzes,
    passedQuizIds,
    progressPercentage,
    courseCompleted,
  };
}

/**
 * Recalculates and persists course progress & completion status onto `enrollments`.
 * Course status only becomes `'completed'` when BOTH all lessons AND all compulsory quizzes pass.
 */
export async function syncCourseProgressToEnrollment(
  userId: number,
  canonicalCourseId: string
): Promise<SyncedCourseProgress> {
  const stats = await computeCourseProgressStats(userId, canonicalCourseId);

  await executePrepared<ResultSetHeader>(
    `UPDATE enrollments
     SET progress_percentage = ?,
         status = IF(? = 1, 'completed', IF(status = 'completed', 'active', status)),
         completed_at = IF(? = 1, COALESCE(completed_at, CURRENT_TIMESTAMP), NULL),
         last_accessed_at = CURRENT_TIMESTAMP
     WHERE user_id = ? AND course_id = ?`,
    [
      stats.progressPercentage,
      stats.courseCompleted ? 1 : 0,
      stats.courseCompleted ? 1 : 0,
      userId,
      canonicalCourseId,
    ]
  );

  return stats;
}

/**
 * Checks whether any earlier module (module_order < targetModuleOrder) has an unpassed compulsory quiz
 * for the given student. Returns the blocking module info if locked, or null if unlocked.
 */
export async function findBlockingPreviousModuleQuiz(
  userId: number,
  courseId: string,
  targetModuleOrder: number
): Promise<{ moduleOrder: number; moduleTitle: string; quizId: number } | null> {
  if (targetModuleOrder <= 1) return null;

  const [prevQuizzes] = await executePrepared<RowDataPacket[]>(
    `SELECT DISTINCT m.id AS module_id, m.module_order, m.title AS module_title, q.id AS quiz_id
     FROM course_modules m
     LEFT JOIN course_lessons l ON l.module_id = m.id
     JOIN quizzes q ON (q.module_id = m.id OR q.lesson_id = l.id)
     WHERE m.course_id = ? AND m.module_order < ?
     ORDER BY m.module_order ASC`,
    [courseId, targetModuleOrder]
  );

  if (prevQuizzes.length === 0) return null;

  const quizIds = prevQuizzes.map((r) => Number(r.quiz_id));
  const placeholders = quizIds.map(() => '?').join(',');
  const [passedRows] = await pool.query<RowDataPacket[]>(
    `SELECT DISTINCT quiz_id FROM quiz_attempts WHERE user_id = ? AND passed = 1 AND quiz_id IN (${placeholders})`,
    [userId, ...quizIds]
  );
  const passedSet = new Set(passedRows.map((r) => Number(r.quiz_id)));

  for (const row of prevQuizzes) {
    const qId = Number(row.quiz_id);
    if (!passedSet.has(qId)) {
      return {
        moduleOrder: Number(row.module_order),
        moduleTitle: row.module_title,
        quizId: qId,
      };
    }
  }

  return null;
}

