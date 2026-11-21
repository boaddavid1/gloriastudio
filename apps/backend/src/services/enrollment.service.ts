import { RowDataPacket, ResultSetHeader } from 'mysql2/promise';
import { executePrepared, pool } from '../db/pool';
import { AppError } from '../errors/app-error';
import { notificationService } from './notification.service';

export interface EnrollmentDbRow extends RowDataPacket {
  id: number;
  user_id: number;
  course_id: string;
  progress_percentage: number;
  status: 'active' | 'completed' | 'dropped';
  enrolled_at: Date;
  last_accessed_at: Date;
  completed_at: Date | null;
  // Joined course fields
  course_code: string;
  course_title: string;
  course_tagline: string;
  course_level: string;
  total_modules: number;
  duration_hours: number;
}

export class EnrollmentService {
  /**
   * Enrolls a student in a designated course.
   */
  public async enroll(userId: number, courseId: string) {
    // 1. Verify course exists
    const [courses] = await executePrepared<RowDataPacket[]>(
      'SELECT id, title, enrolled_count FROM courses WHERE id = ? LIMIT 1',
      [courseId]
    );

    if (courses.length === 0) {
      throw AppError.notFound(`Course '${courseId}' not found`);
    }

    // 2. Check if already enrolled
    const [existing] = await executePrepared<RowDataPacket[]>(
      'SELECT id, status FROM enrollments WHERE user_id = ? AND course_id = ? LIMIT 1',
      [userId, courseId]
    );

    if (existing.length > 0) {
      return {
        id: existing[0].id,
        alreadyEnrolled: true,
        status: existing[0].status,
        message: 'You are already enrolled in this programme',
      };
    }

    // 3. Insert enrollment & increment enrolled count in transaction
    const conn = await pool.getConnection();
    try {
      await conn.beginTransaction();

      const [res] = await conn.execute<ResultSetHeader>(
        'INSERT INTO enrollments (user_id, course_id, progress_percentage, status) VALUES (?, ?, 0, ?)',
        [userId, courseId, 'active']
      );

      await conn.execute(
        'UPDATE courses SET enrolled_count = enrolled_count + 1 WHERE id = ?',
        [courseId]
      );

      await conn.commit();

      // Trigger asynchronous enrollment notification
      notificationService
        .createNotification({
          recipientId: userId,
          title: `Enrolled in ${courses[0].title}`,
          message: `Welcome to ${courses[0].title}! You can now access all course modules, sandbox labs, and video lectures.`,
          category: 'course',
          actionUrl: `/courses/${courseId}`,
          actionLabel: 'Start Course',
        })
        .catch(() => {});

      return {
        id: res.insertId,
        alreadyEnrolled: false,
        status: 'active',
        message: 'Successfully enrolled in programme',
      };
    } catch (err) {
      await conn.rollback();
      throw err;
    } finally {
      conn.release();
    }
  }

  /**
   * Retrieves all courses enrolled by the authenticated student.
   */
  public async getUserEnrollments(userId: number) {
    const sql = `
      SELECT
        e.id, e.user_id, e.course_id, e.progress_percentage, e.status,
        e.enrolled_at, e.last_accessed_at, e.completed_at,
        c.code AS course_code, c.title AS course_title, c.tagline AS course_tagline,
        c.level AS course_level, c.total_modules, c.duration_hours
      FROM enrollments e
      INNER JOIN courses c ON e.course_id = c.id
      WHERE e.user_id = ?
      ORDER BY e.last_accessed_at DESC
    `;

    const [rows] = await executePrepared<EnrollmentDbRow[]>(sql, [userId]);

    return rows.map((r) => ({
      enrollmentId: r.id,
      courseId: r.course_id,
      courseCode: r.course_code,
      title: r.course_title,
      tagline: r.course_tagline,
      level: r.course_level,
      progressPercentage: r.progress_percentage,
      status: r.status,
      enrolledAt: new Date(r.enrolled_at).toISOString(),
      lastAccessedAt: new Date(r.last_accessed_at).toISOString(),
      completedAt: r.completed_at ? new Date(r.completed_at).toISOString() : null,
      totalModules: Number(r.total_modules),
      durationHours: Number(r.duration_hours),
    }));
  }

  /**
   * Updates student progress percentage.
   */
  public async updateProgress(userId: number, courseId: string, progress: number) {
    const clamped = Math.min(100, Math.max(0, progress));
    const isCompleted = clamped === 100;

    await executePrepared(
      `UPDATE enrollments 
       SET progress_percentage = ?, 
           status = CASE WHEN ? = 1 THEN 'completed' ELSE status END,
           completed_at = CASE WHEN ? = 1 THEN CURRENT_TIMESTAMP ELSE completed_at END
       WHERE user_id = ? AND course_id = ?`,
      [clamped, isCompleted ? 1 : 0, isCompleted ? 1 : 0, userId, courseId]
    );

    if (isCompleted) {
      notificationService
        .createNotification({
          recipientId: userId,
          title: 'Course Completed! 🎉',
          message: 'Congratulations! You have completed 100% of the curriculum requirements.',
          category: 'grade',
          actionUrl: '/student/dashboard',
          actionLabel: 'View Certificate',
        })
        .catch(() => {});
    }

    return { progressPercentage: clamped, completed: isCompleted };
  }
}

export const enrollmentService = new EnrollmentService();

