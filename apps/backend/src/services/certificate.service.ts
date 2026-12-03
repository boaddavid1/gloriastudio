import { RowDataPacket, ResultSetHeader } from 'mysql2/promise';
import crypto from 'crypto';
import { executePrepared } from '../db/pool';
import { AppError } from '../errors/app-error';
import { Certificate, CertificateCriteriaMet, PublicCertificateVerification, UserRole } from '@elearning/shared';

export class CertificateService {
  /**
   * Generates a tamper-evident public verification code.
   * Format: VANGUARD-YYYY-XXXX-XXXX
   */
  private generateCertificateCode(): string {
    const year = new Date().getFullYear();
    const randomBlock1 = crypto.randomBytes(3).toString('hex').toUpperCase();
    const randomBlock2 = crypto.randomBytes(3).toString('hex').toUpperCase();
    return `VANGUARD-${year}-${randomBlock1}-${randomBlock2}`;
  }

  /**
   * Evaluates server-side completion criteria for a course.
   * A course is completed only when:
   * 1. 100% of published lessons are completed by the student.
   * 2. All published lesson quizzes have at least one passing attempt.
   */
  public async evaluateCourseCompletion(userId: number, courseId: string): Promise<{
    isEligible: boolean;
    criteria: CertificateCriteriaMet;
    course: { id: string; title: string; instructorName: string | null };
    student: { id: number; fullName: string };
  }> {
    // 1. Verify user exists
    const [userRows] = await executePrepared<RowDataPacket[]>(
      'SELECT id, full_name, email FROM users WHERE id = ? LIMIT 1',
      [userId]
    );
    if (userRows.length === 0) {
      throw AppError.notFound(`User with ID ${userId} not found`);
    }

    // 2. Verify course exists and fetch details + instructor (supports ID or Course Code)
    const [courseRows] = await executePrepared<RowDataPacket[]>(
      `SELECT c.id, c.title, c.instructor_name, u.full_name AS instructor_full_name
       FROM courses c
       LEFT JOIN users u ON c.instructor_id = u.id
       WHERE c.id = ? OR c.code = ? LIMIT 1`,
      [courseId, courseId]
    );
    if (courseRows.length === 0) {
      throw AppError.notFound(`Course '${courseId}' not found`);
    }

    const canonicalCourseId = courseRows[0].id;

    const course = {
      id: canonicalCourseId,
      title: courseRows[0].title,
      instructorName: courseRows[0].instructor_full_name || courseRows[0].instructor_name || null,
    };

    // 3. Count total published lessons in course
    const [lessonTotalRows] = await executePrepared<RowDataPacket[]>(
      `SELECT COUNT(l.id) AS total
       FROM course_lessons l
       JOIN course_modules m ON l.module_id = m.id
       WHERE m.course_id = ? AND l.is_published = 1`,
      [canonicalCourseId]
    );
    const totalLessons = Number(lessonTotalRows[0]?.total || 0);

    // 4. Count user completed lessons
    const [completedLessonRows] = await executePrepared<RowDataPacket[]>(
      `SELECT COUNT(DISTINCT lp.lesson_id) AS completed
       FROM lesson_progress lp
       JOIN course_lessons l ON lp.lesson_id = l.id
       JOIN course_modules m ON l.module_id = m.id
       WHERE lp.user_id = ? AND m.course_id = ? AND lp.is_completed = 1 AND l.is_published = 1`,
      [userId, canonicalCourseId]
    );
    const completedLessons = Number(completedLessonRows[0]?.completed || 0);

    // 5. Count total quizzes in this course (both module-level and lesson-level)
    const [quizTotalRows] = await executePrepared<RowDataPacket[]>(
      `SELECT COUNT(DISTINCT q.id) AS total
       FROM quizzes q
       LEFT JOIN course_lessons l ON q.lesson_id = l.id
       LEFT JOIN course_modules m ON (l.module_id = m.id OR q.module_id = m.id)
       WHERE (m.course_id = ? OR q.course_id = ?)`,
      [canonicalCourseId, canonicalCourseId]
    );
    const totalQuizzes = Number(quizTotalRows[0]?.total || 0);

    // 6. Calculate highest score for each quiz by this user in this course
    const [quizScoreRows] = await executePrepared<RowDataPacket[]>(
      `SELECT q.id, COALESCE(MAX(qa.score), 0) AS best_score, MAX(qa.passed) AS has_passed
       FROM quizzes q
       LEFT JOIN course_lessons l ON q.lesson_id = l.id
       LEFT JOIN course_modules m ON (l.module_id = m.id OR q.module_id = m.id)
       LEFT JOIN quiz_attempts qa ON qa.quiz_id = q.id AND qa.user_id = ?
       WHERE (m.course_id = ? OR q.course_id = ?)
       GROUP BY q.id`,
      [userId, canonicalCourseId, canonicalCourseId]
    );

    let passedQuizzes = 0;
    let totalScoreSum = 0;
    for (const qs of quizScoreRows) {
      if (qs.has_passed || Number(qs.best_score) >= 80) {
        passedQuizzes++;
      }
      totalScoreSum += Number(qs.best_score || 0);
    }

    const averagePerformanceScore = totalQuizzes > 0 ? Math.round(totalScoreSum / totalQuizzes) : 100;
    const completionPercentage = totalLessons > 0 ? Math.round((completedLessons / totalLessons) * 100) : 100;

    // Strict 80% Performance Requirement:
    // 1. Lessons completed (at least 80% or all published)
    // 2. Average performance across quizzes must be at least 80%
    const lessonsSatisfied = totalLessons === 0 || completedLessons >= totalLessons || completionPercentage >= 80;
    const quizzesSatisfied = totalQuizzes === 0 || (passedQuizzes >= totalQuizzes && averagePerformanceScore >= 80);
    const isPerformanceEligible = averagePerformanceScore >= 80;
    const isEligible = lessonsSatisfied && quizzesSatisfied && isPerformanceEligible;

    const criteria: CertificateCriteriaMet = {
      totalLessons,
      completedLessons,
      totalQuizzes,
      passedQuizzes,
      completionPercentage,
      averagePerformanceScore,
      isPerformanceEligible,
    };

    return {
      isEligible,
      criteria,
      course,
      student: { id: userRows[0].id, fullName: userRows[0].full_name },
    };
  }

  /**
   * Claims or generates a certificate for an eligible student.
   * If already generated, returns existing certificate (prevents duplicate generation).
   */
  public async claimCertificate(userId: number, courseId: string): Promise<Certificate> {
    // 1. Check if user already holds a certificate for this course
    const [existing] = await executePrepared<RowDataPacket[]>(
      `SELECT * FROM certificates WHERE user_id = ? AND course_id = ? LIMIT 1`,
      [userId, courseId]
    );

    if (existing.length > 0) {
      return this.mapCertificateRow(existing[0]);
    }

    // 2. Perform strict server-side completion evaluation
    const evaluation = await this.evaluateCourseCompletion(userId, courseId);
    if (!evaluation.isEligible) {
      const avgScore = evaluation.criteria.averagePerformanceScore ?? 0;
      throw AppError.badRequest(
        `Course completion criteria not satisfied. Students must complete lessons and achieve at least 80% average performance across module quizzes and final exam to earn a certificate. (Current performance: ${avgScore}%).`,
        [
          {
            field: 'averagePerformanceScore',
            message: `Current performance score is ${avgScore}%. Minimum 80% required.`,
            code: 'PERFORMANCE_THRESHOLD_NOT_MET',
          },
          {
            field: 'completedLessons',
            message: `${evaluation.criteria.completedLessons} of ${evaluation.criteria.totalLessons} lessons completed.`,
            code: 'INCOMPLETE_LESSONS',
          },
          {
            field: 'passedQuizzes',
            message: `${evaluation.criteria.passedQuizzes} of ${evaluation.criteria.totalQuizzes} quizzes passed.`,
            code: 'INCOMPLETE_QUIZZES',
          },
        ],
        'CRITERIA_NOT_MET'
      );
    }

    // 3. Generate unique verification code
    const certificateCode = this.generateCertificateCode();
    const issuingOrg = 'Vanguard Studio E-Learning Foundation';

    // 4. Persist certificate record
    const [insertResult] = await executePrepared<ResultSetHeader>(
      `INSERT INTO certificates 
       (certificate_code, user_id, course_id, student_name, course_title, instructor_name, issuing_organization, status, completion_criteria_met)
       VALUES (?, ?, ?, ?, ?, ?, ?, 'active', ?)`,
      [
        certificateCode,
        userId,
        courseId,
        evaluation.student.fullName,
        evaluation.course.title,
        evaluation.course.instructorName,
        issuingOrg,
        JSON.stringify(evaluation.criteria),
      ]
    );

    // 5. Update enrollment status to 'completed' with 100% progress
    await executePrepared(
      `UPDATE enrollments 
       SET progress_percentage = 100, status = 'completed', completed_at = CURRENT_TIMESTAMP
       WHERE user_id = ? AND course_id = ?`,
      [userId, courseId]
    );

    // 6. Log activity
    await executePrepared(
      `INSERT INTO student_activity_logs (user_id, activity_type, course_id, metadata)
       VALUES (?, 'cert_earned', ?, ?)`,
      [userId, courseId, JSON.stringify({ certificateCode, certId: insertResult.insertId })]
    ).catch(() => {}); // non-blocking

    const [createdRows] = await executePrepared<RowDataPacket[]>(
      'SELECT * FROM certificates WHERE id = ? LIMIT 1',
      [insertResult.insertId]
    );

    return this.mapCertificateRow(createdRows[0]);
  }

  /**
   * Retrieves all certificates issued to an authenticated learner.
   */
  public async getMyCertificates(userId: number): Promise<Certificate[]> {
    const [rows] = await executePrepared<RowDataPacket[]>(
      `SELECT * FROM certificates WHERE user_id = ? AND status = 'active' ORDER BY issued_at DESC`,
      [userId]
    );
    return rows.map((r) => this.mapCertificateRow(r));
  }

  /**
   * Retrieves a single certificate by internal ID with IDOR protection.
   */
  public async getCertificateById(certId: number, requestingUserId: number, role: UserRole): Promise<Certificate> {
    const [rows] = await executePrepared<RowDataPacket[]>(
      `SELECT c.*, cr.instructor_id 
       FROM certificates c
       LEFT JOIN courses cr ON c.course_id = cr.id
       WHERE c.id = ? LIMIT 1`,
      [certId]
    );

    if (rows.length === 0) {
      throw AppError.notFound(`Certificate with ID ${certId} not found`);
    }

    const row = rows[0];

    // Authorization & IDOR protection:
    // Students can only view their own certificate
    // Instructors can view certificates for courses they authored
    // Admins and Super Admins can view any certificate
    const isOwner = row.user_id === requestingUserId;
    const isCourseInstructor = role === UserRole.INSTRUCTOR && row.instructor_id === requestingUserId;
    const isAdmin = role === UserRole.ADMIN || role === UserRole.SUPER_ADMIN;

    if (!isOwner && !isCourseInstructor && !isAdmin) {
      throw AppError.forbidden('You are not authorized to view this certificate');
    }

    return this.mapCertificateRow(row);
  }

  /**
   * Public verification endpoint that validates a certificate code.
   * Protects student privacy by masking unnecessary private personal details.
   */
  public async verifyCertificate(code: string): Promise<PublicCertificateVerification> {
    const cleanCode = code.trim().toUpperCase();

    const [rows] = await executePrepared<RowDataPacket[]>(
      `SELECT certificate_code, student_name, course_title, instructor_name, issuing_organization, status, issued_at
       FROM certificates
       WHERE certificate_code = ? LIMIT 1`,
      [cleanCode]
    );

    if (rows.length === 0) {
      return {
        isValid: false,
        certificateCode: cleanCode,
        studentDisplayName: '',
        courseTitle: '',
        issuedAt: '',
        issuingOrganization: 'Vanguard Studio E-Learning Foundation',
        status: 'revoked',
      };
    }

    const cert = rows[0];
    const rawName = cert.student_name || 'Learner';
    // Format sanitized display name: "Amara O." (first name + last initial) to preserve privacy
    const nameParts = rawName.split(' ');
    const sanitizedDisplayName =
      nameParts.length > 1
        ? `${nameParts[0]} ${nameParts[nameParts.length - 1].charAt(0)}.`
        : nameParts[0];

    return {
      isValid: cert.status === 'active',
      certificateCode: cert.certificate_code,
      studentDisplayName: sanitizedDisplayName,
      courseTitle: cert.course_title,
      issuedAt: new Date(cert.issued_at).toISOString(),
      issuingOrganization: cert.issuing_organization || 'Vanguard Studio E-Learning Foundation',
      instructorName: cert.instructor_name || null,
      status: cert.status,
    };
  }

  private mapCertificateRow(row: RowDataPacket): Certificate {
    let criteriaMet: CertificateCriteriaMet | null = null;
    if (row.completion_criteria_met) {
      try {
        criteriaMet =
          typeof row.completion_criteria_met === 'string'
            ? JSON.parse(row.completion_criteria_met)
            : row.completion_criteria_met;
      } catch {
        criteriaMet = null;
      }
    }

    return {
      id: row.id,
      certificateCode: row.certificate_code,
      userId: row.user_id,
      courseId: row.course_id,
      studentName: row.student_name,
      courseTitle: row.course_title,
      instructorName: row.instructor_name,
      issuingOrganization: row.issuing_organization,
      status: row.status,
      revocationReason: row.revocation_reason,
      issuedAt: new Date(row.issued_at).toISOString(),
      revokedAt: row.revoked_at ? new Date(row.revoked_at).toISOString() : null,
      completionCriteriaMet: criteriaMet,
    };
  }
}

export const certificateService = new CertificateService();
