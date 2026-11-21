import { RowDataPacket } from 'mysql2/promise';
import { executePrepared } from '../db/pool';
import { AppError } from '../errors/app-error';

export class ProgressService {
  /**
   * Retrieves course progress breakdown for an authenticated student.
   */
  public async getCourseProgress(courseId: string, userId: number) {
    const [enrollment] = await executePrepared<RowDataPacket[]>(
      'SELECT id, progress_percentage, status, last_accessed_at, completed_at FROM enrollments WHERE user_id = ? AND course_id = ? LIMIT 1',
      [userId, courseId]
    );

    if (enrollment.length === 0) {
      throw AppError.notFound(`Enrollment not found for course '${courseId}'`);
    }

    const [totalRows] = await executePrepared<RowDataPacket[]>(
      `SELECT COUNT(l.id) AS total
       FROM course_lessons l
       JOIN course_modules m ON l.module_id = m.id
       WHERE m.course_id = ? AND l.is_published = 1`,
      [courseId]
    );
    const totalLessons = Number(totalRows[0]?.total || 0);

    const [completedRows] = await executePrepared<RowDataPacket[]>(
      `SELECT lp.lesson_id, lp.completed_at
       FROM lesson_progress lp
       JOIN course_lessons l ON lp.lesson_id = l.id
       WHERE lp.user_id = ? AND lp.course_id = ? AND lp.is_completed = 1 AND l.is_published = 1
       ORDER BY lp.completed_at DESC`,
      [userId, courseId]
    );

    const completedLessonIds = completedRows.map((r) => r.lesson_id);
    const progressPercentage = totalLessons > 0 ? Math.round((completedLessonIds.length / totalLessons) * 100) : 0;
    const lastAccessedLessonId = completedRows[0]?.lesson_id;

    return {
      courseId,
      status: enrollment[0].status,
      totalLessons,
      completedCount: completedLessonIds.length,
      progressPercentage,
      completedLessonIds,
      lastAccessedLessonId,
      enrolledAt: enrollment[0].enrolled_at,
      lastAccessedAt: enrollment[0].last_accessed_at,
      completedAt: enrollment[0].completed_at,
    };
  }

  /**
   * Retrieves high-level analytics for an instructor's authored courses.
   */
  public async getInstructorAnalytics(instructorId: number) {
    const [courses] = await executePrepared<RowDataPacket[]>(
      'SELECT id, title, status, enrolled_count FROM courses WHERE instructor_id = ?',
      [instructorId]
    );

    const courseIds = courses.map((c) => c.id);
    let totalStudents = 0;
    let avgCompletion = 0;

    if (courseIds.length > 0) {
      const placeholders = courseIds.map(() => '?').join(',');
      const [stats] = await executePrepared<RowDataPacket[]>(
        `SELECT COUNT(DISTINCT user_id) AS totalStudents, AVG(progress_percentage) AS avgProgress
         FROM enrollments 
         WHERE course_id IN (${placeholders})`,
        courseIds
      );
      totalStudents = Number(stats[0]?.totalStudents || 0);
      avgCompletion = Math.round(Number(stats[0]?.avgProgress || 0));
    }

    const publishedCount = courses.filter((c) => c.status === 'published').length;
    const draftCount = courses.filter((c) => c.status === 'draft').length;

    return {
      totalCourses: courses.length,
      publishedCount,
      draftCount,
      totalStudents,
      averageCompletionPercentage: avgCompletion,
      courses: courses.map((c) => ({
        id: c.id,
        title: c.title,
        status: c.status,
        enrolledCount: Number(c.enrolled_count),
      })),
    };
  }
}

export const progressService = new ProgressService();

