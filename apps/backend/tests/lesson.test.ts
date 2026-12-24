import { describe, it, expect, vi, beforeEach } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/app';
import { courseService } from '../src/services/course.service';
import { lessonService } from '../src/services/lesson.service';
import { quizService } from '../src/services/quiz.service';
import { videoService } from '../src/services/video.service';
import { authService } from '../src/services/auth.service';
import { UserRole } from '@elearning/shared';
import { AppError } from '../src/errors/app-error';

describe('Phase 4: E-Learning, Interactive Video, Code Playground & Progress API', () => {
  const app = createApp();

  const mockStudentUser = {
    id: 101,
    fullName: 'Kwame Mensah',
    email: 'kwame@student.org',
    role: UserRole.STUDENT,
    accountStatus: 'active' as const,
  };

  const studentToken = authService.generateAccessToken(mockStudentUser);

  beforeEach(() => {
    vi.restoreAllMocks();
  });

  describe('1. Course Catalogue & Draft Privacy', () => {
    it('GET /api/v1/courses/categories returns list of academic tracks', async () => {
      vi.spyOn(courseService, 'getCategories').mockResolvedValue([
        { id: 'cat-swe', name: 'Software Engineering', slug: 'software-engineering', displayOrder: 1 },
        { id: 'cat-ai', name: 'Applied AI & Data', slug: 'applied-ai-data', displayOrder: 2 },
      ] as any);

      const res = await request(app).get('/api/v1/courses/categories');
      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(Array.isArray(res.body.data)).toBe(true);
      expect(res.body.data[0].slug).toBe('software-engineering');
    });

    it('GET /api/v1/courses allows public access to published courses', async () => {
      vi.spyOn(courseService, 'listCourses').mockResolvedValue({
        items: [
          {
            id: 'course-swe-101',
            code: 'SWE-301',
            title: 'Full-Stack Web Engineering',
            slug: 'full-stack-web-engineering',
            tagline: 'Modern systems',
            overview: 'Comprehensive fullstack curriculum',
            category: 'Software Engineering',
            level: 'Intermediate',
            durationHours: 48,
            weeklyCommitmentHours: 8,
            rating: 4.88,
            reviewCount: 142,
            enrolledCount: 1250,
            instructor: { name: 'Dr. Fatima Diallo' },
            status: 'published',
            publishedAt: '2026-01-01',
            updatedAt: '2026-02-01',
            modules: [],
            learningOutcomes: [],
            prerequisites: [],
          },
        ] as any,
        pagination: { page: 1, limit: 10, total: 1, totalPages: 1 },
      });

      const res = await request(app).get('/api/v1/courses');
      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.length).toBe(1);
      expect(res.body.data[0].status).toBe('published');
    });

    it('GET /api/v1/courses rejects draft access for unauthenticated callers', async () => {
      vi.spyOn(courseService, 'listCourses').mockImplementation(async (filters, userRole) => {
        if (filters.status === 'draft' && !userRole) {
          throw AppError.forbidden('Only instructors and administrators may view draft courses');
        }
        return { items: [], pagination: { page: 1, limit: 10, total: 0, totalPages: 0 } };
      });

      const res = await request(app).get('/api/v1/courses?status=draft');
      expect(res.status).toBe(403);
      expect(res.body.success).toBe(false);
    });
  });

  describe('2. Lesson Workspace & Enrollment Protection', () => {
    it('GET /api/v1/lessons/:courseId/:lessonId requires authentication', async () => {
      const res = await request(app).get('/api/v1/lessons/course-swe-101/les-1-1');
      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
    });

    it('GET /api/v1/lessons/:courseId/:lessonId returns lesson, video tracks, and playground exercise for enrolled learner', async () => {
      vi.spyOn(lessonService, 'getLessonDetails').mockResolvedValue({
        id: 'les-1-1',
        moduleId: 'mod-1',
        courseId: 'course-swe-101',
        courseTitle: 'Full-Stack Web Engineering',
        moduleTitle: 'Module 1: Modern DOM Architecture',
        lessonOrder: 1,
        title: 'DOM Event Propagation & State',
        durationMinutes: 15,
        type: 'video',
        videoUrl: 'https://cdn.example.org/videos/dom.mp4',
        content: 'Overview of DOM bubbling and capturing',
        isPublished: true,
        isCompleted: false,
        subtitles: [
          {
            id: 1,
            lessonId: 'les-1-1',
            language: 'en',
            label: 'English [CC]',
            vttContent: 'WEBVTT\n\n1\n00:00:01.000 --> 00:00:05.000\nWelcome to Vanguard Studio.',
            isDefault: true,
          },
        ],
        markers: [
          {
            id: 1,
            lessonId: 'les-1-1',
            timestampSeconds: 120,
            markerType: 'checkpoint',
            title: 'Knowledge Check: Event Phase',
            questionPayload: {
              prompt: 'Which phase executes first during DOM dispatch?',
              options: ['Capturing phase', 'Bubbling phase', 'Target phase'],
              correctIndex: 0,
            },
          },
        ],
        exercise: {
          id: 1,
          lessonId: 'les-1-1',
          title: 'Interactive Counter Sandbox',
          instructions: 'Increment counter on click',
          initialHtml: '<button id="btn">0</button>',
          initialCss: 'button { color: blue; }',
          initialJs: 'document.getElementById("btn").onclick = () => {};',
        },
      });

      const res = await request(app)
        .get('/api/v1/lessons/course-swe-101/les-1-1')
        .set('Authorization', `Bearer ${studentToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.id).toBe('les-1-1');
      expect(res.body.data.subtitles.length).toBe(1);
      expect(res.body.data.markers.length).toBe(1);
      expect(res.body.data.exercise.title).toBe('Interactive Counter Sandbox');
    });

    it('GET /api/v1/lessons/by-id/:lessonId resolves lesson without courseId in URL', async () => {
      vi.spyOn(lessonService, 'getLessonDetailsById').mockResolvedValue({
        id: 'rt34-mod-1-8725-lesson-1',
        moduleId: 'rt34-mod-1-8725',
        courseId: 'rt34',
        courseTitle: 'Realtime Course 34',
        moduleTitle: 'Module 1',
        lessonOrder: 1,
        title: 'Module 1 Lesson',
        durationMinutes: 20,
        type: 'video',
        videoUrl: 'https://cdn.example.org/videos/mod1.mp4',
        content: 'Module 1 overview',
        isPublished: true,
        isCompleted: false,
        subtitles: [],
        markers: [],
      });

      const res = await request(app)
        .get('/api/v1/lessons/by-id/rt34-mod-1-8725-lesson-1')
        .set('Authorization', `Bearer ${studentToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.courseId).toBe('rt34');
      expect(res.body.data.id).toBe('rt34-mod-1-8725-lesson-1');
    });

    it('POST /api/v1/lessons/:courseId/:lessonId/complete marks lesson complete and returns updated progress', async () => {
      vi.spyOn(lessonService, 'markLessonComplete').mockResolvedValue({
        courseId: 'course-swe-101',
        totalLessons: 12,
        completedLessonsCount: 4,
        progressPercentage: 33,
        completedLessonIds: ['les-1-1', 'les-1-2', 'les-1-3', 'les-1-4'],
        lastAccessedLessonId: 'les-1-4',
        isCompleted: true,
        lessonId: 'les-1-4',
      });

      const res = await request(app)
        .post('/api/v1/lessons/course-swe-101/les-1-4/complete')
        .set('Authorization', `Bearer ${studentToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.progressPercentage).toBe(33);
      expect(res.body.data.completedLessonsCount).toBe(4);
    });
  });

  describe('3. Authoritative Quiz Evaluation & Security', () => {
    it('GET /api/v1/quizzes/:id requires authentication', async () => {
      const res = await request(app).get('/api/v1/quizzes/1');
      expect(res.status).toBe(401);
    });

    it('GET /api/v1/quizzes/:id strictly omits is_correct from question options', async () => {
      vi.spyOn(quizService, 'getQuiz').mockResolvedValue({
        id: 1,
        lessonId: 'les-1-2',
        title: 'DOM Architecture Checkpoint',
        instructions: 'Answer all 3 questions',
        passingScore: 70,
        totalQuestions: 1,
        questions: [
          {
            id: 10,
            quizId: 1,
            questionText: 'Which event phase triggers first?',
            questionType: 'single_choice',
            displayOrder: 1,
            options: [
              { id: 101, questionId: 10, optionText: 'Capturing', displayOrder: 1 },
              { id: 102, questionId: 10, optionText: 'Target', displayOrder: 2 },
              { id: 103, questionId: 10, optionText: 'Bubbling', displayOrder: 3 },
            ],
          },
        ],
      });

      const res = await request(app)
        .get('/api/v1/quizzes/1')
        .set('Authorization', `Bearer ${studentToken}`);
      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      const options = res.body.data.questions[0].options;
      // Assert security constraint: is_correct or isCorrect MUST NOT be leaked to client
      options.forEach((opt: any) => {
        expect(opt).not.toHaveProperty('is_correct');
        expect(opt).not.toHaveProperty('isCorrect');
      });
    });

    it('POST /api/v1/quizzes/:id/submit authoritatively grades quiz on server', async () => {
      vi.spyOn(quizService, 'submitQuiz').mockResolvedValue({
        attemptId: 55,
        quizId: 1,
        score: 100,
        passed: true,
        passingScore: 70,
        totalQuestions: 2,
        correctCount: 2,
        completedAt: new Date().toISOString(),
        results: [
          {
            questionId: 10,
            selectedOptionId: 101,
            correctOptionId: 101,
            isCorrect: true,
            explanation: 'The capturing phase executes downward from Window to Target.',
          },
          {
            questionId: 11,
            selectedOptionId: 201,
            correctOptionId: 201,
            isCorrect: true,
            explanation: 'stopPropagation halts subsequent event listeners.',
          },
        ],
      });

      const res = await request(app)
        .post('/api/v1/quizzes/1/submit')
        .set('Authorization', `Bearer ${studentToken}`)
        .send({
          answers: {
            '10': 101,
            '11': 201,
          },
        });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.passed).toBe(true);
      expect(res.body.data.score).toBe(100);
      expect(res.body.data.results[0].explanation).toBeDefined();
    });
  });

  describe('4. WebVTT Parser & Timestamp Validation', () => {
    it('validates and parses valid WebVTT subtitle track correctly', () => {
      const validVtt = `WEBVTT - African Web Engineering

1
00:00:01.500 --> 00:00:04.200
Hello and welcome to the module.

2
00:00:04.500 --> 00:00:08.000
In this lesson we build interactive frontends.`;

      const cues = videoService.parseAndValidateWebVTT(validVtt);
      expect(cues.length).toBe(2);
      expect(cues[0].startTime).toBe(1.5);
      expect(cues[0].endTime).toBe(4.2);
      expect(cues[0].text).toBe('Hello and welcome to the module.');
    });

    it('rejects invalid WebVTT missing WEBVTT header', () => {
      const invalidVtt = `1\n00:00:01.000 --> 00:00:02.000\nMissing signature.`;
      expect(() => videoService.parseAndValidateWebVTT(invalidVtt)).toThrow(
        /Invalid WebVTT/i
      );
    });

    it('rejects invalid WebVTT with start time greater than end time', () => {
      const invertedVtt = `WEBVTT\n\n1\n00:00:10.000 --> 00:00:05.000\nInverted cue timestamps.`;
      expect(() => videoService.parseAndValidateWebVTT(invertedVtt)).toThrow(
        /Start time must be less than end time/i
      );
    });
  });
});
