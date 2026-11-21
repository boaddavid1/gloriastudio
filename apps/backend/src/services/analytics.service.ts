import { RowDataPacket } from 'mysql2/promise';
import { executePrepared } from '../db/pool';
import { AppError } from '../errors/app-error';
import { StudentAnalytics, InstructorAnalytics, AdminAnalytics } from '@elearning/shared';

export class AnalyticsService {
  /**
   * Retrieves authentic database-backed analytics for an authenticated learner.
   */
  public async getStudentAnalytics(userId: number): Promise<StudentAnalytics> {
    // 1. Enrolled courses and completion breakdown
    const [enrollmentRows] = await executePrepared<RowDataPacket[]>(
      `SELECT e.course_id, e.progress_percentage, e.status, e.last_accessed_at, e.completed_at,
              c.title AS course_title
       FROM enrollments e
       JOIN courses c ON e.course_id = c.id
       WHERE e.user_id = ?
       ORDER BY e.last_accessed_at DESC`,
      [userId]
    );

    const enrolledCoursesCount = enrollmentRows.length;
    const completedCoursesCount = enrollmentRows.filter((e) => e.status === 'completed' || e.progress_percentage >= 100).length;
    const avgProgress =
      enrolledCoursesCount > 0
        ? Math.round(enrollmentRows.reduce((acc, e) => acc + Number(e.progress_percentage || 0), 0) / enrolledCoursesCount)
        : 0;

    // 2. Certificates earned
    const [certRows] = await executePrepared<RowDataPacket[]>(
      `SELECT COUNT(id) AS totalCerts FROM certificates WHERE user_id = ? AND status = 'active'`,
      [userId]
    );
    const certificatesEarnedCount = Number(certRows[0]?.totalCerts || 0);

    // 3. Detailed per-course progress & last-accessed lesson
    const coursesProgress = await Promise.all(
      enrollmentRows.map(async (e) => {
        const [totalLessonRows] = await executePrepared<RowDataPacket[]>(
          `SELECT COUNT(l.id) AS total
           FROM course_lessons l
           JOIN course_modules m ON l.module_id = m.id
           WHERE m.course_id = ? AND l.is_published = 1`,
          [e.course_id]
        );
        const totalLessons = Number(totalLessonRows[0]?.total || 0);

        const [lastLessonRows] = await executePrepared<RowDataPacket[]>(
          `SELECT lp.lesson_id, lp.completed_at, l.title
           FROM lesson_progress lp
           JOIN course_lessons l ON lp.lesson_id = l.id
           WHERE lp.user_id = ? AND lp.course_id = ? AND lp.is_completed = 1
           ORDER BY lp.completed_at DESC LIMIT 1`,
          [userId, e.course_id]
        );

        const completedLessons = Math.round((Number(e.progress_percentage || 0) / 100) * totalLessons);

        return {
          courseId: e.course_id,
          courseTitle: e.course_title,
          totalLessons,
          completedLessons,
          progressPercentage: Number(e.progress_percentage || 0),
          isCompleted: e.status === 'completed' || Number(e.progress_percentage || 0) >= 100,
          lastAccessedLesson:
            lastLessonRows.length > 0
              ? {
                  id: lastLessonRows[0].lesson_id,
                  title: lastLessonRows[0].title,
                  completedAt: new Date(lastLessonRows[0].completed_at).toISOString(),
                }
              : null,
        };
      })
    );

    // 4. Quiz performance & attempt history
    const [quizRows] = await executePrepared<RowDataPacket[]>(
      `SELECT q.id AS quiz_id, q.title AS quiz_title, c.title AS course_title,
              COUNT(qa.id) AS attempts_count,
              MAX(qa.score) AS best_score,
              MAX(qa.completed_at) AS last_attempted_at,
              MAX(CASE WHEN qa.passed = 1 THEN 1 ELSE 0 END) AS has_passed
       FROM quiz_attempts qa
       JOIN quizzes q ON qa.quiz_id = q.id
       JOIN course_lessons l ON q.lesson_id = l.id
       JOIN course_modules m ON l.module_id = m.id
       JOIN courses c ON m.course_id = c.id
       WHERE qa.user_id = ?
       GROUP BY q.id, q.title, c.title
       ORDER BY last_attempted_at DESC`,
      [userId]
    );

    const quizPerformance = await Promise.all(
      quizRows.map(async (q) => {
        const [latestAttempt] = await executePrepared<RowDataPacket[]>(
          `SELECT score FROM quiz_attempts WHERE quiz_id = ? AND user_id = ? ORDER BY completed_at DESC LIMIT 1`,
          [q.quiz_id, userId]
        );
        return {
          quizId: q.quiz_id,
          quizTitle: q.quiz_title,
          courseTitle: q.course_title,
          attemptsCount: Number(q.attempts_count),
          bestScore: Number(q.best_score),
          latestScore: Number(latestAttempt[0]?.score || q.best_score),
          passed: Boolean(q.has_passed),
          lastAttemptedAt: new Date(q.last_attempted_at).toISOString(),
        };
      })
    );

    // 5. Recent learning activity logs
    const [activityRows] = await executePrepared<RowDataPacket[]>(
      `SELECT sal.id, sal.activity_type, sal.course_id, sal.lesson_id, sal.created_at,
              c.title AS course_title, l.title AS lesson_title
       FROM student_activity_logs sal
       LEFT JOIN courses c ON sal.course_id = c.id
       LEFT JOIN course_lessons l ON sal.lesson_id = l.id
       WHERE sal.user_id = ?
       ORDER BY sal.created_at DESC LIMIT 8`,
      [userId]
    );

    const recentActivity = activityRows.map((a) => {
      let description = 'Learning activity';
      if (a.activity_type === 'lesson_complete') {
        description = `Completed lesson: ${a.lesson_title || a.lesson_id} in ${a.course_title || 'Course'}`;
      } else if (a.activity_type === 'quiz_attempt') {
        description = `Attempted assessment in ${a.course_title || 'Course'}`;
      } else if (a.activity_type === 'code_run') {
        description = `Executed interactive code exercise in ${a.course_title || 'Workspace'}`;
      } else if (a.activity_type === 'cert_earned') {
        description = `Earned Verified Certificate for ${a.course_title || 'Course'}`;
      } else if (a.activity_type === 'login') {
        description = 'Authenticated to Gloria Studio Workspace';
      }

      return {
        id: a.id,
        activityType: a.activity_type,
        courseId: a.course_id,
        lessonId: a.lesson_id,
        createdAt: new Date(a.created_at).toISOString(),
        description,
      };
    });

    // 6. 7-Day Activity breakdown
    const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const now = new Date();
    const activityByDay: Array<{ day: string; activityCount: number; lessonsCompleted: number }> = [];

    for (let i = 6; i >= 0; i--) {
      const d = new Date(now);
      d.setDate(now.getDate() - i);
      const dayName = dayNames[d.getDay()];
      const yyyyMmDd = d.toISOString().slice(0, 10);

      const [dayActivity] = await executePrepared<RowDataPacket[]>(
        `SELECT COUNT(id) AS totalActs,
                SUM(CASE WHEN activity_type = 'lesson_complete' THEN 1 ELSE 0 END) AS lessonsCount
         FROM student_activity_logs
         WHERE user_id = ? AND DATE(created_at) = ?`,
        [userId, yyyyMmDd]
      );

      activityByDay.push({
        day: dayName,
        activityCount: Number(dayActivity[0]?.totalActs || 0),
        lessonsCompleted: Number(dayActivity[0]?.lessonsCount || 0),
      });
    }

    return {
      enrolledCoursesCount,
      completedCoursesCount,
      averageProgress: avgProgress,
      certificatesEarnedCount,
      coursesProgress,
      quizPerformance,
      recentActivity,
      activityByDay,
    };
  }

  /**
   * Retrieves authentic database-backed analytics for an instructor.
   * STRICT SECURITY: Instructors can ONLY view statistics for courses they author!
   */
  public async getInstructorAnalytics(instructorId: number): Promise<InstructorAnalytics> {
    // 1. Fetch courses authored by this instructor (by instructor_id or instructor_name)
    const [courses] = await executePrepared<RowDataPacket[]>(
      `SELECT id, code, title, slug, status, enrolled_count, category, level, total_modules, duration_hours, created_at, updated_at
       FROM courses
       WHERE instructor_id = ? OR LOWER(instructor_name) = (SELECT LOWER(full_name) FROM users WHERE id = ?)
       ORDER BY created_at DESC`,
      [instructorId, instructorId]
    );

    const coursesOwnedCount = courses.length;
    const courseIds = courses.map((c) => c.id);

    if (courseIds.length === 0) {
      return {
        coursesOwnedCount: 0,
        totalEnrollmentsCount: 0,
        averageCompletionRate: 0,
        totalCertificatesIssued: 0,
        courses: [],
        recentEnrollments: [],
        quizSummaries: [],
      };
    }

    const placeholders = courseIds.map(() => '?').join(',');

    // 2. Total enrollments & completion count across instructor's courses
    const [enrollmentStats] = await executePrepared<RowDataPacket[]>(
      `SELECT COUNT(DISTINCT id) AS totalEnrollments,
              AVG(progress_percentage) AS avgProgress,
              SUM(CASE WHEN status = 'completed' OR progress_percentage >= 100 THEN 1 ELSE 0 END) AS totalCompleted
       FROM enrollments
       WHERE course_id IN (${placeholders})`,
      courseIds
    );

    const totalEnrollmentsCount = Number(enrollmentStats[0]?.totalEnrollments || 0);
    const averageCompletionRate = Math.round(Number(enrollmentStats[0]?.avgProgress || 0));

    // 3. Certificates issued across instructor's courses
    const [certStats] = await executePrepared<RowDataPacket[]>(
      `SELECT COUNT(id) AS totalCerts FROM certificates WHERE course_id IN (${placeholders}) AND status = 'active'`,
      courseIds
    );
    const totalCertificatesIssued = Number(certStats[0]?.totalCerts || 0);

    // 4. Per-course breakdown
    const courseSummaries = await Promise.all(
      courses.map(async (c) => {
        const [courseEnrollment] = await executePrepared<RowDataPacket[]>(
          `SELECT COUNT(id) AS enrollments,
                  SUM(CASE WHEN status = 'completed' OR progress_percentage >= 100 THEN 1 ELSE 0 END) AS completions
           FROM enrollments
           WHERE course_id = ?`,
          [c.id]
        );

        const [courseQuizStats] = await executePrepared<RowDataPacket[]>(
          `SELECT COUNT(DISTINCT q.id) AS quizzesCount, AVG(qa.score) AS avgScore
           FROM quizzes q
           LEFT JOIN course_lessons l ON q.lesson_id = l.id
           LEFT JOIN course_modules m ON (q.module_id = m.id OR l.module_id = m.id)
           LEFT JOIN quiz_attempts qa ON qa.quiz_id = q.id
           WHERE m.course_id = ? OR q.module_id IN (SELECT id FROM course_modules WHERE course_id = ?)`,
          [c.id, c.id]
        );

        const isPublished = c.status === 'published' || c.status === undefined || Boolean((c as any).is_published);

        return {
          id: c.id,
          code: c.code || c.id.toUpperCase(),
          title: c.title,
          slug: c.slug || c.id,
          category: c.category || 'Software Engineering',
          level: c.level || 'Beginner',
          status: c.status || (isPublished ? 'published' : 'draft'),
          isPublished,
          totalModules: Number(c.total_modules || 0),
          durationHours: Number(c.duration_hours || 24),
          enrollmentCount: Number(courseEnrollment[0]?.enrollments || c.enrolled_count || 0),
          completionCount: Number(courseEnrollment[0]?.completions || 0),
          averageScore: Math.round(Number(courseQuizStats[0]?.avgScore || 0)),
          quizzesCount: Number(courseQuizStats[0]?.quizzesCount || 0),
          lastEdited: c.updated_at ? new Date(c.updated_at).toLocaleDateString() : 'Recently',
        };
      })
    );

    // 5. Recent enrollments in instructor's courses
    const [recentEnrollmentsRows] = await executePrepared<RowDataPacket[]>(
      `SELECT u.full_name AS student_name, c.title AS course_title, e.enrolled_at
       FROM enrollments e
       JOIN users u ON e.user_id = u.id
       JOIN courses c ON e.course_id = c.id
       WHERE e.course_id IN (${placeholders})
       ORDER BY e.enrolled_at DESC LIMIT 6`,
      courseIds
    );

    const recentEnrollments = recentEnrollmentsRows.map((r) => ({
      studentName: r.student_name,
      courseTitle: r.course_title,
      enrolledAt: new Date(r.enrolled_at).toISOString(),
    }));

    // 6. Quiz summaries for instructor's courses
    const [quizRows] = await executePrepared<RowDataPacket[]>(
      `SELECT q.title AS quiz_title, c.title AS course_title,
              COUNT(qa.id) AS total_attempts,
              AVG(qa.score) AS avg_score,
              SUM(CASE WHEN qa.passed = 1 THEN 1 ELSE 0 END) AS passed_count
       FROM quizzes q
       JOIN course_lessons l ON q.lesson_id = l.id
       JOIN course_modules m ON l.module_id = m.id
       JOIN courses c ON m.course_id = c.id
       LEFT JOIN quiz_attempts qa ON qa.quiz_id = q.id
       WHERE c.id IN (${placeholders})
       GROUP BY q.id, q.title, c.title
       ORDER BY total_attempts DESC LIMIT 8`,
      courseIds
    );

    const quizSummaries = quizRows.map((q) => {
      const attempts = Number(q.total_attempts || 0);
      const passed = Number(q.passed_count || 0);
      const passRate = attempts > 0 ? Math.round((passed / attempts) * 100) : 0;
      return {
        quizTitle: q.quiz_title,
        courseTitle: q.course_title,
        totalAttempts: attempts,
        averageScore: Math.round(Number(q.avg_score || 0)),
        passRate,
      };
    });

    return {
      coursesOwnedCount,
      totalEnrollmentsCount,
      averageCompletionRate,
      totalCertificatesIssued,
      courses: courseSummaries,
      recentEnrollments,
      quizSummaries,
    };
  }

  /**
   * Retrieves high-level platform analytics for Super Admins and Administrators.
   */
  public async getAdminAnalytics(): Promise<AdminAnalytics> {
    // 1. Total users grouped by role
    const [roleRows] = await executePrepared<RowDataPacket[]>(
      `SELECT r.name AS role_name, COUNT(u.id) AS count
       FROM roles r
       LEFT JOIN users u ON u.role_id = r.id
       GROUP BY r.name`
    );

    const usersByRole: Record<string, number> = {};
    for (const row of roleRows) {
      usersByRole[row.role_name] = Number(row.count || 0);
    }

    // 2. Course counts
    const [courseStats] = await executePrepared<RowDataPacket[]>(
      `SELECT COUNT(id) AS total,
              SUM(CASE WHEN is_published = 1 THEN 1 ELSE 0 END) AS published,
              SUM(CASE WHEN is_published = 0 THEN 1 ELSE 0 END) AS draft
       FROM courses`
    );

    const totalCourses = Number(courseStats[0]?.total || 0);
    const publishedCoursesCount = Number(courseStats[0]?.published || 0);
    const draftCoursesCount = Number(courseStats[0]?.draft || 0);

    // 3. Platform enrollments & certificates
    const [enrollmentStats] = await executePrepared<RowDataPacket[]>(
      `SELECT COUNT(id) AS totalEnrollments FROM enrollments`
    );
    const totalEnrollments = Number(enrollmentStats[0]?.totalEnrollments || 0);

    const [certStats] = await executePrepared<RowDataPacket[]>(
      `SELECT COUNT(id) AS totalCerts FROM certificates WHERE status = 'active'`
    );
    const totalCertificatesIssued = Number(certStats[0]?.totalCerts || 0);

    // 4. Recent platform audit activity
    const [activityRows] = await executePrepared<RowDataPacket[]>(
      `SELECT id, action, resource_type, user_email, created_at
       FROM audit_logs
       ORDER BY created_at DESC LIMIT 10`
    );

    const recentActivity = activityRows.map((a) => ({
      id: a.id,
      action: a.action,
      resourceType: a.resource_type,
      userEmail: a.user_email,
      createdAt: new Date(a.created_at).toISOString(),
    }));

    // 5. System operational and error health
    const [errorCountRows] = await executePrepared<RowDataPacket[]>(
      `SELECT COUNT(id) AS count
       FROM system_operational_logs
       WHERE level IN ('error', 'critical') AND created_at >= NOW() - INTERVAL 1 DAY`
    );
    const errorCountLast24h = Number(errorCountRows[0]?.count || 0);

    const [recentErrorRows] = await executePrepared<RowDataPacket[]>(
      `SELECT id, level, category, message, created_at
       FROM system_operational_logs
       ORDER BY created_at DESC LIMIT 6`
    );

    const recentErrors = recentErrorRows.map((e) => ({
      id: e.id,
      level: e.level,
      category: e.category,
      message: e.message,
      createdAt: new Date(e.created_at).toISOString(),
    }));

    // MySQL connection health
    const [processRows] = await executePrepared<RowDataPacket[]>(
      `SHOW STATUS WHERE Variable_name IN ('Threads_connected', 'Uptime')`
    );
    let uptime = 3600;
    let connections = 1;
    for (const p of processRows) {
      if (p.Variable_name === 'Uptime') uptime = Number(p.Value || 3600);
      if (p.Variable_name === 'Threads_connected') connections = Number(p.Value || 1);
    }

    const healthStatus: 'healthy' | 'degraded' | 'critical' =
      errorCountLast24h > 50 ? 'critical' : errorCountLast24h > 10 ? 'degraded' : 'healthy';

    return {
      usersByRole,
      totalCourses,
      publishedCoursesCount,
      draftCoursesCount,
      totalEnrollments,
      totalCertificatesIssued,
      recentActivity,
      operationalHealth: {
        status: healthStatus,
        databaseUptimeSeconds: uptime,
        activeConnections: connections,
        errorCountLast24h,
        recentErrors,
      },
    };
  }
}

export const analyticsService = new AnalyticsService();

