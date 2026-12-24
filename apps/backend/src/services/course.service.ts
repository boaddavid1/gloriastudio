import { RowDataPacket, ResultSetHeader } from 'mysql2/promise';
import {
  CourseFilterQuery,
  CreateCourseRequest,
  UpdateCourseRequest,
  CreateModuleRequest,
  UpdateModuleRequest,
  UserRole,
  parseQuizQuestionMetadata,
} from '@elearning/shared';
import { executePrepared, pool } from '../db/pool';
import { AppError } from '../errors/app-error';
import { videoTranscriptionService } from './transcription.service';
import { extractDocumentContent } from './document-extractor';
import { generateWebVTTFromTranscript } from '../ai/vtt-helper';
import { aiQuizService } from './ai-quiz.service';

export interface CourseDbRow extends RowDataPacket {
  id: string;
  code: string;
  slug?: string;
  title: string;
  tagline: string;
  category: string;
  level: 'Beginner' | 'Intermediate' | 'Advanced';
  duration_hours: number;
  weekly_commitment_hours: number;
  total_modules: number;
  rating: number;
  review_count: number;
  enrolled_count: number;
  instructor_name: string;
  instructor_title: string;
  instructor_org: string;
  instructor_bio: string | null;
  instructor_id: number | null;
  overview: string;
  learning_outcomes: string | string[];
  prerequisites: string | string[];
  banner_gradient: string;
  thumbnail_url?: string | null;
  featured: number | boolean;
  status: 'draft' | 'published' | 'archived';
  created_at: Date;
  updated_at: Date;
}

export interface ModuleDbRow extends RowDataPacket {
  id: string;
  course_id: string;
  module_order: number;
  title: string;
  duration_hours: number;
  description: string;
  lab_project: string | null;
  video_url?: string | null;
  document_url?: string | null;
  document_name?: string | null;
  is_final?: number | boolean;
  quiz_id?: number | null;
}

export interface LessonDbRow extends RowDataPacket {
  id: string;
  module_id: string;
  lesson_order: number;
  title: string;
  slug?: string;
  duration_minutes: number;
  type: 'video' | 'reading' | 'lab' | 'quiz';
  description?: string;
  video_url?: string;
  content?: string;
  is_published: number | boolean;
}

function parseJsonArray(value: string | string[]): string[] {
  if (Array.isArray(value)) return value;
  try {
    return JSON.parse(value);
  } catch {
    return [];
  }
}

export class CourseService {
  /**
   * Retrieves all categories.
   */
  public async getCategories() {
    const [rows] = await pool.query<RowDataPacket[]>(
      'SELECT id, name, slug, description, display_order AS displayOrder FROM categories ORDER BY display_order ASC'
    );
    return rows;
  }

  /**
   * Retrieves courses matching filter parameters with role-based draft privacy.
   */
  public async listCourses(filter: CourseFilterQuery, userRole?: UserRole | null, userId?: number | null) {
    const conditions: string[] = [];
    const params: (string | number)[] = [];

    // Role-based course visibility:
    // - Instructors strictly see ONLY courses they own (instructor_id = userId)
    // - Super Admins and Admins see all non-archived courses (draft & published)
    // - Students and unauthenticated visitors see published courses only
    if (userRole === UserRole.INSTRUCTOR) {
      if (userId) {
        conditions.push('instructor_id = ?');
        params.push(userId);
      } else {
        conditions.push('1 = 0');
      }
      if (filter.status && (filter.status as string) !== 'all') {
        conditions.push('status = ?');
        params.push(filter.status);
      } else {
        conditions.push("status != 'archived'");
      }
    } else if (userRole === UserRole.ADMIN || userRole === UserRole.SUPER_ADMIN) {
      if (filter.status && (filter.status as string) !== 'all') {
        conditions.push('status = ?');
        params.push(filter.status);
      } else {
        conditions.push("status != 'archived'");
      }
    } else {
      conditions.push("status = 'published'");
    }

    // Filter by category
    if (filter.category && filter.category !== 'All') {
      conditions.push('category = ?');
      params.push(filter.category);
    }

    // Filter by difficulty level
    if (filter.level) {
      conditions.push('level = ?');
      params.push(filter.level);
    }

    // Search query across title, code, tagline, instructor
    if (filter.search && filter.search.trim()) {
      const q = `%${filter.search.trim()}%`;
      conditions.push(
        '(title LIKE ? OR code LIKE ? OR tagline LIKE ? OR instructor_name LIKE ?)'
      );
      params.push(q, q, q, q);
    }

    const page = Math.max(1, Number(filter.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(filter.limit) || 20));
    const offset = (page - 1) * limit;

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    // Count total matches for pagination
    const [countRows] = await executePrepared<RowDataPacket[]>(
      `SELECT COUNT(*) AS total FROM courses ${whereClause}`,
      params
    );
    const total = Number(countRows[0]?.total || 0);

    const sql = `
      SELECT 
        id, code, COALESCE(slug, id) AS slug, title, tagline, category, level,
        duration_hours AS durationHours,
        weekly_commitment_hours AS weeklyCommitmentHours,
        total_modules AS totalModules,
        rating, review_count AS reviewCount, enrolled_count AS enrolledCount,
        instructor_name, instructor_title, instructor_org, instructor_bio, instructor_id,
        banner_gradient AS bannerGradient, thumbnail_url AS thumbnailUrl, featured, status, created_at, updated_at
      FROM courses
      ${whereClause}
      ORDER BY created_at DESC, featured DESC, rating DESC
      LIMIT ? OFFSET ?
    `;

    const [rows] = await executePrepared<CourseDbRow[]>(sql, [...params, limit, offset]);

    const items = rows.map((r: any) => ({
      id: r.id,
      code: r.code,
      slug: r.slug || r.id,
      title: r.title,
      tagline: r.tagline,
      category: r.category,
      level: r.level,
      durationHours: Number(r.durationHours),
      weeklyCommitmentHours: Number(r.weeklyCommitmentHours),
      totalModules: Number(r.totalModules),
      rating: Number(r.rating || 5.0),
      reviewCount: Number(r.reviewCount || 0),
      enrolledCount: Number(r.enrolledCount || 0),
      instructor: {
        name: r.instructor_name || 'Faculty Instructor',
        title: r.instructor_title || 'Course Instructor',
        organization: r.instructor_org || 'Vanguard Studio',
        bio: r.instructor_bio,
        verified: true,
      },
      instructorName: r.instructor_name || 'Faculty Instructor',
      instructorId: r.instructor_id,
      bannerGradient: r.bannerGradient,
      thumbnailUrl: r.thumbnailUrl || null,
      featured: Boolean(r.featured),
      status: r.status,
      createdAt: r.created_at,
      updatedAt: r.updated_at,
    }));

    return {
      items,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  /**
   * Retrieves single course with complete syllabus modules and lessons hierarchy.
   */
  public async getCourseById(courseIdentifier: string, userRole?: UserRole | null, userId?: number | null) {
    const [courses] = await executePrepared<CourseDbRow[]>(
      `SELECT * FROM courses WHERE id = ? OR slug = ? OR LOWER(code) = LOWER(?) LIMIT 1`,
      [courseIdentifier, courseIdentifier, courseIdentifier]
    );

    if (courses.length === 0) {
      throw AppError.notFound(`Course '${courseIdentifier}' was not found`);
    }

    const c = courses[0];

    // Privacy & ownership verification:
    // - Instructors cannot view courses authored by other instructors
    if (userRole === UserRole.INSTRUCTOR && c.instructor_id !== userId) {
      throw AppError.forbidden('You are only authorized to view and manage your own courses.');
    }

    // - If archived, restrict to administrators
    if (c.status === 'archived') {
      if (userRole !== UserRole.ADMIN && userRole !== UserRole.SUPER_ADMIN) {
        throw AppError.notFound(`Course '${courseIdentifier}' has been archived.`);
      }
    }

    // - If draft, restrict to course owner or administrators
    if (c.status === 'draft') {
      const canViewDraft =
        userRole === UserRole.ADMIN ||
        userRole === UserRole.SUPER_ADMIN ||
        (userRole === UserRole.INSTRUCTOR && c.instructor_id === userId);
      if (!canViewDraft) {
        throw AppError.notFound(`Course '${courseIdentifier}' is not currently published.`);
      }
    }

    // Fetch modules
    const [modules] = await executePrepared<ModuleDbRow[]>(
      `SELECT * FROM course_modules WHERE course_id = ? ORDER BY module_order ASC`,
      [c.id]
    );

    // Determine whether requester may view unpublished lessons and quiz answer keys
    const isOwnerOrAdmin =
      userRole === UserRole.ADMIN ||
      userRole === UserRole.SUPER_ADMIN ||
      (userRole === UserRole.INSTRUCTOR && c.instructor_id === userId);

    // Fetch lessons for modules
    const moduleIds = modules.map((m) => m.id);
    let lessons: LessonDbRow[] = [];
    const quizzesByModule = new Map<string, any>();

    if (moduleIds.length > 0) {
      const placeholders = moduleIds.map(() => '?').join(',');
      const [lessonRows] = await pool.query<LessonDbRow[]>(
        `SELECT id, module_id, lesson_order, title, slug, duration_minutes, type, description, is_published, video_url, content 
         FROM course_lessons 
         WHERE module_id IN (${placeholders}) 
         ORDER BY lesson_order ASC`,
        moduleIds
      );
      lessons = lessonRows;

      // Fetch attached module quizzes (only expose questions/answers to course owners or admins)
      try {
        const [quizRows] = await pool.query<RowDataPacket[]>(
          `SELECT q.id, q.module_id, q.lesson_id, q.title, q.instructions, q.passing_score
           FROM quizzes q
           WHERE q.module_id IN (${placeholders})`,
          moduleIds
        );

        if (quizRows.length > 0) {
          const quizIds = quizRows.map((q) => q.id);
          const quizPlaceholders = quizIds.map(() => '?').join(',');

          if (isOwnerOrAdmin) {
            const [questionRows] = await pool.query<RowDataPacket[]>(
              `SELECT id, quiz_id, question_text, question_type, display_order, explanation
               FROM quiz_questions
               WHERE quiz_id IN (${quizPlaceholders})
               ORDER BY display_order ASC`,
              quizIds
            );

            const questionIds = questionRows.map((q) => q.id);
            let optionRows: RowDataPacket[] = [];
            if (questionIds.length > 0) {
              const qPlaceholders = questionIds.map(() => '?').join(',');
              const [opts] = await pool.query<RowDataPacket[]>(
                `SELECT id, question_id, option_text, is_correct, display_order
                 FROM quiz_options
                 WHERE question_id IN (${qPlaceholders})
                 ORDER BY display_order ASC`,
                questionIds
              );
              optionRows = opts;
            }

            const optionsByQuestion = new Map<number, any[]>();
            for (const opt of optionRows) {
              const qId = Number(opt.question_id);
              const list = optionsByQuestion.get(qId) || [];
              list.push({
                id: Number(opt.id),
                questionId: qId,
                optionText: opt.option_text,
                isCorrect: Boolean(opt.is_correct),
                displayOrder: Number(opt.display_order),
              });
              optionsByQuestion.set(qId, list);
            }

            const questionsByQuiz = new Map<number, any[]>();
            for (const q of questionRows) {
              const quizKey = Number(q.quiz_id);
              const qKey = Number(q.id);
              const parsed = parseQuizQuestionMetadata(String(q.question_text || ''));
              const list = questionsByQuiz.get(quizKey) || [];
              list.push({
                id: qKey,
                quizId: quizKey,
                questionText: parsed.questionText,
                questionType: q.question_type,
                displayOrder: Number(q.display_order),
                difficultyLevel: parsed.difficultyLevel,
                moduleTitle: parsed.moduleTitle,
                explanation: q.explanation,
                options: optionsByQuestion.get(qKey) || [],
              });
              questionsByQuiz.set(quizKey, list);
            }

            for (const qr of quizRows) {
              if (qr.module_id) {
                const qList = questionsByQuiz.get(qr.id) || [];
                quizzesByModule.set(qr.module_id, {
                  id: qr.id,
                  moduleId: qr.module_id,
                  lessonId: qr.lesson_id,
                  title: qr.title,
                  instructions: qr.instructions,
                  passingScore: Number(qr.passing_score),
                  totalQuestions: qList.length,
                  questions: qList,
                });
              }
            }
          } else {
            const [countRows] = await pool.query<RowDataPacket[]>(
              `SELECT quiz_id, COUNT(*) AS total
               FROM quiz_questions
               WHERE quiz_id IN (${quizPlaceholders})
               GROUP BY quiz_id`,
              quizIds
            );
            const countByQuiz = new Map<number, number>();
            for (const cr of countRows) {
              countByQuiz.set(Number(cr.quiz_id), Number(cr.total || 0));
            }
            for (const qr of quizRows) {
              if (qr.module_id) {
                quizzesByModule.set(qr.module_id, {
                  id: qr.id,
                  moduleId: qr.module_id,
                  lessonId: qr.lesson_id,
                  title: qr.title,
                  instructions: qr.instructions,
                  passingScore: Number(qr.passing_score),
                  totalQuestions: countByQuiz.get(Number(qr.id)) || 0,
                  questions: [],
                });
              }
            }
          }
        }
      } catch (err) {
        console.warn('[CourseService] Could not fetch module quiz details:', err);
      }
    }

    // Filter unpublished lessons for students & visitors
    const visibleLessons = isOwnerOrAdmin ? lessons : lessons.filter((l) => Boolean(l.is_published));

    const lessonsByModule = new Map<string, typeof lessons>();
    for (const l of visibleLessons) {
      const list = lessonsByModule.get(l.module_id) || [];
      list.push(l);
      lessonsByModule.set(l.module_id, list);
    }

    return {
      id: c.id,
      code: c.code,
      slug: c.slug || c.id,
      title: c.title,
      tagline: c.tagline,
      category: c.category,
      level: c.level,
      durationHours: Number(c.duration_hours),
      weeklyCommitmentHours: Number(c.weekly_commitment_hours),
      totalModules: Number(c.total_modules),
      rating: Number(c.rating),
      reviewCount: Number(c.review_count),
      enrolledCount: Number(c.enrolled_count),
      instructor: {
        name: c.instructor_name,
        title: c.instructor_title,
        organization: c.instructor_org,
        bio: c.instructor_bio,
        verified: true,
      },
      instructorId: c.instructor_id,
      overview: c.overview,
      learningOutcomes: parseJsonArray(c.learning_outcomes),
      prerequisites: parseJsonArray(c.prerequisites),
      bannerGradient: c.banner_gradient,
      thumbnailUrl: c.thumbnail_url || null,
      featured: Boolean(c.featured),
      status: c.status,
      modules: modules.map((m) => {
        const modQuiz = quizzesByModule.get(m.id) || null;
        const modLessons = lessonsByModule.get(m.id) || [];
        const firstNote = modLessons.find((l: any) => Boolean(l.content))?.content || null;
        return {
          id: m.id,
          courseId: m.course_id,
          moduleOrder: Number(m.module_order),
          title: m.title,
          durationHours: Number(m.duration_hours),
          description: m.description,
          labProject: m.lab_project,
          videoUrl: m.video_url || null,
          documentUrl: m.document_url || null,
          documentName: m.document_name || null,
          lectureNotes: firstNote,
          isFinalModule: Boolean(m.is_final),
          quizId: m.quiz_id || (modQuiz ? modQuiz.id : null),
          quiz: modQuiz,
          lessons: modLessons.map((l) => ({
            id: l.id,
            moduleId: l.module_id,
            lessonOrder: Number(l.lesson_order),
            title: l.title,
            slug: l.slug || l.id,
            durationMinutes: Number(l.duration_minutes),
            type: l.type,
            isPublished: Boolean(l.is_published),
            videoUrl: l.video_url || null,
            content: l.content || undefined,
          })),
        };
      }),
    };
  }

  /**
   * Adds a new module to a course with optional video and Word/PDF document.
   */
  public async addModuleToCourse(
    courseId: string,
    data: CreateModuleRequest,
    instructorId?: number,
    userRole?: UserRole | null
  ): Promise<any> {
    // 1. Verify course exists and ownership
    const [courses] = await executePrepared<RowDataPacket[]>(
      `SELECT id, title, instructor_id, total_modules FROM courses WHERE id = ? LIMIT 1`,
      [courseId]
    );
    if (courses.length === 0) {
      throw AppError.notFound(`Course '${courseId}' not found`);
    }

    const c = courses[0];
    if (
      userRole !== UserRole.ADMIN &&
      userRole !== UserRole.SUPER_ADMIN &&
      instructorId &&
      c.instructor_id !== instructorId
    ) {
      throw AppError.forbidden('You do not have permission to add modules to this course.');
    }

    // 2. Determine module order
    const [orderRows] = await executePrepared<RowDataPacket[]>(
      `SELECT MAX(module_order) AS max_order FROM course_modules WHERE course_id = ?`,
      [courseId]
    );
    const nextOrder = data.moduleOrder || (Number(orderRows[0]?.max_order || 0) + 1);

    // 3. Generate unique moduleId
    const moduleId = `${courseId}-mod-${nextOrder}-${Date.now().toString().slice(-4)}`;

    // 4. Insert module
    await executePrepared(
      `INSERT INTO course_modules (
        id, course_id, module_order, title, duration_hours, description, lab_project,
        video_url, document_url, document_name, is_final
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        moduleId,
        courseId,
        nextOrder,
        data.title.trim(),
        Number(data.durationHours) || 6,
        data.description.trim(),
        data.labProject || null,
        data.videoUrl || null,
        data.documentUrl || null,
        data.documentName || null,
        data.isFinalModule ? 1 : 0,
      ]
    );

    // 5. Resolve lecture notes & WebVTT subtitles if video lecture is provided
    let resolvedLectureNotes: string | null = data.lectureNotes?.trim() || data.transcript?.trim() || null;
    let resolvedVtt: string | null =
      data.vttContent?.trim() ||
      (data.transcript?.trim() ? generateWebVTTFromTranscript(data.transcript.trim()).vttContent : null);

    if (data.videoUrl && !resolvedLectureNotes) {
      try {
        const transcribed = await videoTranscriptionService.transcribeVideo({
          videoUrl: data.videoUrl,
          title: data.title,
          description: data.description,
          courseId,
        });
        resolvedLectureNotes = transcribed.notesMarkdown;
        resolvedVtt = resolvedVtt || transcribed.vttContent;
      } catch (transErr) {
        console.warn('[CourseService] Auto-transcription skipped:', (transErr as Error).message);
      }
    }
    if (data.documentUrl && !resolvedLectureNotes) {
      try {
        const extracted = await extractDocumentContent({
          documentUrl: data.documentUrl,
          documentName: data.documentName,
          title: data.documentName || data.title,
        });
        if (extracted.contentMarkdown) {
          resolvedLectureNotes = extracted.contentMarkdown;
        }
      } catch (docErr) {
        console.warn('[CourseService] Document extraction skipped:', (docErr as Error).message);
      }
    }

    // 6. Automatically create a companion lesson for this module
    const lessonId = `${moduleId}-lesson-1`;
    await executePrepared(
      `INSERT INTO course_lessons (
        id, module_id, lesson_order, title, slug, duration_minutes, type, description, video_url, content, is_published
      ) VALUES (?, ?, 1, ?, ?, ?, ?, ?, ?, ?, 1)`,
      [
        lessonId,
        moduleId,
        data.title.trim(),
        lessonId,
        Math.max(15, (Number(data.durationHours) || 6) * 10),
        data.videoUrl ? 'video' : 'reading',
        data.description.trim(),
        data.videoUrl || null,
        resolvedLectureNotes,
      ]
    );

    if (resolvedVtt) {
      await videoTranscriptionService.upsertLessonSubtitles(lessonId, resolvedVtt);
    }

    // 7. Update course total_modules count
    await executePrepared(
      `UPDATE courses SET total_modules = (SELECT COUNT(id) FROM course_modules WHERE course_id = ?) WHERE id = ?`,
      [courseId, courseId]
    );

    // 8. Provision a compulsory module/course assessment quiz automatically so every module has one
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        await aiQuizService.generateModuleQuiz(courseId, moduleId, {
          isFinalModule: Boolean(data.isFinalModule),
          questionCount: data.isFinalModule ? 20 : 8,
          instructorId,
          userRole: userRole ?? undefined,
        });
        break;
      } catch (quizErr) {
        if (attempt === 1) {
          console.warn('[CourseService] Auto-provisioning module quiz skipped:', (quizErr as Error).message);
        }
      }
    }

    return this.getCourseById(courseId, userRole, instructorId);
  }

  /**
   * Creates a new course (restricted to Instructors and Admins).
   */
  public async createCourse(
    data: CreateCourseRequest,
    instructorInfo: { id: number; name: string; title?: string; org?: string; bio?: string }
  ) {
    const id = data.slug || data.code.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    const slug = id;

    // Check code/slug collision
    const [existing] = await executePrepared<CourseDbRow[]>(
      'SELECT id FROM courses WHERE id = ? OR code = ? LIMIT 1',
      [id, data.code]
    );

    if (existing.length > 0) {
      throw AppError.conflict(`A course with ID/Slug '${id}' or Code '${data.code}' already exists`);
    }

    const sql = `
      INSERT INTO courses (
        id, code, slug, title, tagline, category, level, duration_hours, weekly_commitment_hours,
        total_modules, instructor_name, instructor_title, instructor_org, instructor_bio, instructor_id,
        overview, learning_outcomes, prerequisites, banner_gradient, thumbnail_url, featured, status
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `;

    await executePrepared<ResultSetHeader>(sql, [
      id,
      data.code,
      slug,
      data.title,
      data.tagline,
      data.category,
      data.level,
      data.durationHours,
      data.weeklyCommitmentHours,
      instructorInfo.name,
      instructorInfo.title || 'Course Instructor',
      instructorInfo.org || 'Vanguard Studio',
      instructorInfo.bio || null,
      instructorInfo.id,
      data.overview,
      JSON.stringify(data.learningOutcomes),
      JSON.stringify(data.prerequisites),
      data.bannerGradient,
      data.thumbnailUrl || null,
      data.featured ? 1 : 0,
      data.status,
    ]);

    return this.getCourseById(id, UserRole.INSTRUCTOR, instructorInfo.id);
  }

  /**
   * Updates an existing course with strict instructor ownership enforcement.
   */
  public async updateCourse(
    courseId: string,
    data: UpdateCourseRequest,
    userRole: UserRole,
    userId: number
  ) {
    const [courses] = await executePrepared<CourseDbRow[]>(
      'SELECT id, instructor_id FROM courses WHERE id = ? LIMIT 1',
      [courseId]
    );

    if (courses.length === 0) {
      throw AppError.notFound(`Course '${courseId}' was not found`);
    }

    const course = courses[0];

    // Ownership check: Instructors can only edit their own courses
    if (userRole === UserRole.INSTRUCTOR && course.instructor_id !== userId) {
      throw AppError.forbidden('You are only authorized to edit your own courses');
    }

    const updates: string[] = [];
    const params: unknown[] = [];

    if (data.title !== undefined) { updates.push('title = ?'); params.push(data.title); }
    if (data.tagline !== undefined) { updates.push('tagline = ?'); params.push(data.tagline); }
    if (data.category !== undefined) { updates.push('category = ?'); params.push(data.category); }
    if (data.level !== undefined) { updates.push('level = ?'); params.push(data.level); }
    if (data.durationHours !== undefined) { updates.push('duration_hours = ?'); params.push(data.durationHours); }
    if (data.overview !== undefined) { updates.push('overview = ?'); params.push(data.overview); }
    if (data.learningOutcomes !== undefined) { updates.push('learning_outcomes = ?'); params.push(JSON.stringify(data.learningOutcomes)); }
    if (data.prerequisites !== undefined) { updates.push('prerequisites = ?'); params.push(JSON.stringify(data.prerequisites)); }
    if (data.thumbnailUrl !== undefined) { updates.push('thumbnail_url = ?'); params.push(data.thumbnailUrl || null); }
    if (data.status !== undefined) { updates.push('status = ?'); params.push(data.status); }

    if (updates.length > 0) {
      const sql = `UPDATE courses SET ${updates.join(', ')} WHERE id = ?`;
      params.push(courseId);
      await executePrepared(sql, params);
    }

    return this.getCourseById(courseId, userRole, userId);
  }

  /**
   * Deletes a course from catalogue (Instructor owner or Admin).
   */
  public async deleteCourse(
    courseId: string,
    userRole: UserRole,
    userId: number
  ): Promise<{ id: string }> {
    const [courses] = await executePrepared<CourseDbRow[]>(
      'SELECT id, instructor_id FROM courses WHERE id = ? LIMIT 1',
      [courseId]
    );

    if (courses.length === 0) {
      throw AppError.notFound(`Course '${courseId}' was not found`);
    }

    const course = courses[0];

    if (userRole !== UserRole.ADMIN && userRole !== UserRole.SUPER_ADMIN && course.instructor_id !== userId) {
      throw AppError.forbidden('You are only authorized to delete your own courses');
    }

    await executePrepared('DELETE FROM courses WHERE id = ?', [courseId]);
    return { id: courseId };
  }

  /**
   * Updates an existing syllabus module.
   */
  public async updateModule(
    courseId: string,
    moduleId: string,
    data: UpdateModuleRequest,
    userId: number,
    userRole: UserRole
  ): Promise<any> {
    const [courses] = await executePrepared<RowDataPacket[]>(
      'SELECT id, instructor_id FROM courses WHERE id = ? LIMIT 1',
      [courseId]
    );
    if (courses.length === 0) {
      throw AppError.notFound(`Course '${courseId}' not found`);
    }

    const c = courses[0];
    if (userRole !== UserRole.ADMIN && userRole !== UserRole.SUPER_ADMIN && c.instructor_id !== userId) {
      throw AppError.forbidden('You do not have permission to edit modules in this course.');
    }

    const updates: string[] = [];
    const params: unknown[] = [];

    if (data.title !== undefined) { updates.push('title = ?'); params.push(data.title); }
    if (data.description !== undefined) { updates.push('description = ?'); params.push(data.description); }
    if (data.durationHours !== undefined) { updates.push('duration_hours = ?'); params.push(data.durationHours); }
    if (data.moduleOrder !== undefined) { updates.push('module_order = ?'); params.push(data.moduleOrder); }
    if (data.labProject !== undefined) { updates.push('lab_project = ?'); params.push(data.labProject); }
    if (data.videoUrl !== undefined) { updates.push('video_url = ?'); params.push(data.videoUrl || null); }
    if (data.documentUrl !== undefined) { updates.push('document_url = ?'); params.push(data.documentUrl || null); }
    if (data.documentName !== undefined) { updates.push('document_name = ?'); params.push(data.documentName || null); }

    if (updates.length > 0) {
      const sql = `UPDATE course_modules SET ${updates.join(', ')} WHERE id = ? AND course_id = ?`;
      params.push(moduleId, courseId);
      await executePrepared(sql, params);
    }

    // Sync companion lesson fields & transcribed notes
    const lessonUpdates: string[] = [];
    const lessonParams: unknown[] = [];

    if (data.title !== undefined) { lessonUpdates.push('title = ?'); lessonParams.push(data.title); }
    if (data.description !== undefined) { lessonUpdates.push('description = ?'); lessonParams.push(data.description); }
    if (data.videoUrl !== undefined) {
      lessonUpdates.push('video_url = ?');
      lessonParams.push(data.videoUrl || null);
      lessonUpdates.push('type = ?');
      lessonParams.push(data.videoUrl ? 'video' : 'reading');
    }

    let updatedNotes: string | null | undefined =
      data.lectureNotes !== undefined
        ? data.lectureNotes || null
        : data.transcript !== undefined
        ? data.transcript || null
        : undefined;
    let updatedVtt: string | null | undefined =
      data.vttContent !== undefined
        ? data.vttContent || null
        : data.transcript
        ? generateWebVTTFromTranscript(data.transcript).vttContent
        : undefined;

    if (data.videoUrl && updatedNotes === undefined) {
      try {
        const transcribed = await videoTranscriptionService.transcribeVideo({
          videoUrl: data.videoUrl,
          title: data.title || 'Module Video Lecture',
          description: data.description || '',
          courseId,
        });
        updatedNotes = transcribed.notesMarkdown;
        updatedVtt = updatedVtt || transcribed.vttContent;
      } catch {
        // Non-blocking
      }
    }
    if (data.documentUrl && updatedNotes === undefined) {
      try {
        const extracted = await extractDocumentContent({
          documentUrl: data.documentUrl,
          documentName: data.documentName,
          title: data.documentName || data.title || 'Module Reading Material',
        });
        if (extracted.contentMarkdown) {
          updatedNotes = extracted.contentMarkdown;
        }
      } catch {
        // Non-blocking
      }
    }

    if (updatedNotes !== undefined) {
      lessonUpdates.push('content = ?');
      lessonParams.push(updatedNotes);
    }

    if (lessonUpdates.length > 0) {
      const lessonSql = `UPDATE course_lessons SET ${lessonUpdates.join(', ')} WHERE module_id = ?`;
      lessonParams.push(moduleId);
      await executePrepared(lessonSql, lessonParams);
    }

    if (updatedVtt) {
      const [lessonRows] = await executePrepared<RowDataPacket[]>(
        `SELECT id FROM course_lessons WHERE module_id = ? ORDER BY lesson_order ASC LIMIT 1`,
        [moduleId]
      );
      if (lessonRows.length > 0) {
        await videoTranscriptionService.upsertLessonSubtitles(lessonRows[0].id, updatedVtt);
      }
    }

    return this.getCourseById(courseId, userRole, userId);
  }

  /**
   * Deletes a syllabus module from a course.
   */
  public async deleteModule(
    courseId: string,
    moduleId: string,
    userId: number,
    userRole: UserRole
  ): Promise<{ id: string }> {
    const [courses] = await executePrepared<RowDataPacket[]>(
      'SELECT id, instructor_id FROM courses WHERE id = ? LIMIT 1',
      [courseId]
    );
    if (courses.length === 0) {
      throw AppError.notFound(`Course '${courseId}' not found`);
    }

    const c = courses[0];
    if (userRole !== UserRole.ADMIN && userRole !== UserRole.SUPER_ADMIN && c.instructor_id !== userId) {
      throw AppError.forbidden('You do not have permission to delete modules in this course.');
    }

    await executePrepared('DELETE FROM course_modules WHERE id = ? AND course_id = ?', [moduleId, courseId]);
    await executePrepared('UPDATE courses SET total_modules = GREATEST(0, total_modules - 1) WHERE id = ?', [courseId]);

    return { id: moduleId };
  }
}

export const courseService = new CourseService();
