import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { CodePlayground } from '../components/playground/CodePlayground';
import { InteractiveVideoPlayer } from '../components/video/InteractiveVideoPlayer';
import { LessonQuizPanel } from '../components/quiz/LessonQuizPanel';
import { LessonLearningPage } from '../pages/lesson/LessonLearningPage';
import { CourseDetailPage } from '../pages/CourseDetailPage';
import { QuizService } from '../services/quizService';
import { LessonService } from '../services/lessonService';
import { CourseService } from '../services/courseService';
import { ProgressService } from '../services/progressService';
import { AuthContext } from '../context/AuthContext';
import { QuizDetail, QuizAttemptResult, UserRole } from '@elearning/shared';

describe('Phase 4: Frontend Interactive Components & Security', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  describe('1. Code Playground Client-Side Sandbox Security', () => {
    it('enforces secure sandbox without allow-same-origin', () => {
      const { container } = render(
        <CodePlayground
          defaultHtml="<h1>African Web Studio</h1>"
          defaultCss="h1 { color: #3b82f6; }"
          defaultJs="console.log('Sandbox loaded');"
        />
      );

      const iframe = container.querySelector('iframe');
      expect(iframe).toBeInTheDocument();

      // CRITICAL SECURITY CONSTRAINT:
      // Must have allow-scripts to run client code,
      // but MUST NOT have allow-same-origin so the untrusted preview cannot touch cookies or parent window
      const sandboxAttr = iframe?.getAttribute('sandbox');
      expect(sandboxAttr).toBe('allow-scripts');
      expect(sandboxAttr).not.toContain('allow-same-origin');
    });

    it('renders HTML, CSS, and JS editor tabs and allows switching', () => {
      render(
        <CodePlayground
          defaultHtml="<div>HTML Tab Content</div>"
          defaultCss=".btn { color: red; }"
          defaultJs="console.log('JS Tab');"
        />
      );

      expect(screen.getByRole('button', { name: 'HTML' })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'CSS' })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'JavaScript' })).toBeInTheDocument();

      // Click CSS tab
      const cssTab = screen.getByRole('button', { name: 'CSS' });
      fireEvent.click(cssTab);
      expect(screen.getByText('Styles.css')).toBeInTheDocument();

      // Click JS tab
      const jsTab = screen.getByRole('button', { name: 'JavaScript' });
      fireEvent.click(jsTab);
      expect(screen.getByText('App.js')).toBeInTheDocument();
    });
  });

  describe('2. Interactive Video Player', () => {
    it('renders video player with playback controls and marker track', () => {
      const mockMarkers = [
        {
          id: 1,
          lessonId: 'les-1',
          timestampSeconds: 30,
          markerType: 'checkpoint' as const,
          title: 'Checkpoint 1',
          content: 'Checkpoint details',
          durationSeconds: 10,
        },
      ];

      const mockSubtitles = [
        {
          id: 1,
          lessonId: 'les-1',
          language: 'en',
          label: 'English',
          vttContent: 'WEBVTT\n\n1\n00:00:01.000 --> 00:00:04.000\nHello',
          isDefault: true,
        },
      ];

      const { container } = render(
        <InteractiveVideoPlayer
          videoUrl="https://example.org/sample.mp4"
          markers={mockMarkers}
          subtitles={mockSubtitles}
        />
      );

      const videoEl = container.querySelector('video');
      expect(videoEl).toBeInTheDocument();

      // Subtitle track rendered
      const trackEl = container.querySelector('track');
      expect(trackEl).toBeInTheDocument();
      expect(trackEl?.getAttribute('srclang')).toBe('en');

      // Timeline marker pin rendered
      expect(screen.getByTitle(/Checkpoint 1/i)).toBeInTheDocument();
    });
  });

  describe('3. Authoritative Quiz Evaluation', () => {
    const mockQuiz: QuizDetail = {
      id: 1,
      lessonId: 'les-1',
      title: 'DOM Event Propagation Quiz',
      instructions: 'Select the best answer for each question.',
      passingScore: 70,
      totalQuestions: 1,
      questions: [
        {
          id: 42,
          quizId: 1,
          questionText: 'Which event phase executes first during DOM dispatch?',
          questionType: 'single_choice',
          displayOrder: 1,
          options: [
            { id: 101, questionId: 42, optionText: 'Capturing phase', displayOrder: 1 },
            { id: 102, questionId: 42, optionText: 'Bubbling phase', displayOrder: 2 },
          ],
        },
      ],
    };

    it('renders questions and options without leaking correct answer', () => {
      render(<LessonQuizPanel quiz={mockQuiz} />);

      expect(screen.getByText(/DOM Event Propagation Quiz/i)).toBeInTheDocument();
      expect(
        screen.getByText(/Which event phase executes first during DOM dispatch\?/i)
      ).toBeInTheDocument();
      expect(screen.getByText('Capturing phase')).toBeInTheDocument();
      expect(screen.getByText('Bubbling phase')).toBeInTheDocument();

      // Ensure submit button is initially disabled until an option is selected
      const submitBtn = screen.getByRole('button', { name: /Submit Answers/i });
      expect(submitBtn).toBeDisabled();
    });

    it('enables submit button after answering and displays authoritative server evaluation result', async () => {
      const mockResult: QuizAttemptResult = {
        attemptId: 1,
        quizId: 1,
        score: 100,
        passed: true,
        passingScore: 70,
        totalQuestions: 1,
        correctCount: 1,
        completedAt: new Date().toISOString(),
        results: [
          {
            questionId: 42,
            selectedOptionId: 101,
            correctOptionId: 101,
            isCorrect: true,
            explanation: 'The capturing phase executes downward from the window to the target element.',
          },
        ],
      };

      vi.spyOn(QuizService, 'submitQuiz').mockResolvedValue(mockResult);

      render(<LessonQuizPanel quiz={mockQuiz} />);

      // Select first option
      const optionLabel = screen.getByText('Capturing phase');
      fireEvent.click(optionLabel);

      const submitBtn = screen.getByRole('button', { name: /Submit Answers/i });
      expect(submitBtn).not.toBeDisabled();

      // Submit
      fireEvent.click(submitBtn);

      await waitFor(() => {
        expect(screen.getByText(/Quiz Passed!/i)).toBeInTheDocument();
        expect(screen.getByText(/You scored 100%/i)).toBeInTheDocument();
        expect(screen.getByText(/The capturing phase executes downward/i)).toBeInTheDocument();
      });
    });
  });

  describe('4. Dynamic Lesson Route Resolution (/lesson/:lessonId)', () => {
    const mockAuth = {
      user: {
        id: 10,
        email: 'learner@vanguardstudio.org',
        fullName: 'Test Learner',
        role: UserRole.STUDENT,
        accountStatus: 'active' as const,
        createdAt: '2026-01-01T00:00:00.000Z',
        updatedAt: '2026-01-01T00:00:00.000Z',
      },
      role: UserRole.STUDENT,
      isAuthenticated: true,
      isLoading: false,
      login: vi.fn(),
      register: vi.fn(),
      logout: vi.fn(),
      refreshSession: vi.fn(),
    };

    it('renders dynamic instructor lesson at /lesson/:lessonId without crashing when MOCK_COURSES is empty', async () => {
      vi.spyOn(LessonService, 'getLessonById').mockResolvedValue({
        id: 'rt34-mod-1-8725-lesson-1',
        moduleId: 'rt34-mod-1-8725',
        courseId: 'rt34',
        courseTitle: 'Realtime Studio Workflows',
        moduleTitle: 'Foundations of RT34',
        lessonOrder: 1,
        title: 'Foundations of RT34',
        durationMinutes: 25,
        type: 'video',
        videoUrl: 'https://example.org/rt34.mp4',
        description: 'Live dynamic module content',
        content: 'Module overview',
        isPublished: true,
        isCompleted: false,
        subtitles: [],
        markers: [],
      });
      vi.spyOn(CourseService, 'getCourse').mockResolvedValue({
        id: 'rt34',
        code: 'RT34',
        slug: 'rt34',
        title: 'Realtime Studio Workflows',
        tagline: 'Dynamic curriculum',
        category: 'Engineering',
        level: 'Beginner',
        durationHours: 6,
        weeklyCommitmentHours: 4,
        totalModules: 1,
        rating: 5,
        reviewCount: 0,
        enrolledCount: 1,
        instructor: {
          name: 'Ada Instructor',
          title: 'Lead Architect',
          organization: 'Vanguard Studio',
          verified: true,
        },
        overview: 'Overview',
        learningOutcomes: [],
        prerequisites: [],
        modules: [
          {
            id: 'rt34-mod-1-8725',
            order: 1,
            title: 'Foundations of RT34',
            durationHours: 6,
            description: 'Live dynamic module content',
            lessons: [
              {
                id: 'rt34-mod-1-8725-lesson-1',
                title: 'Foundations of RT34',
                durationMinutes: 25,
                type: 'video',
              },
            ],
          },
        ],
      });
      vi.spyOn(ProgressService, 'getCourseProgress').mockResolvedValue({
        courseId: 'rt34',
        totalLessons: 1,
        completedLessonsCount: 0,
        progressPercentage: 0,
        completedLessonIds: [],
      });
      vi.spyOn(QuizService, 'getQuiz').mockRejectedValue(new Error('Not found'));

      render(
        <MemoryRouter initialEntries={['/lesson/rt34-mod-1-8725-lesson-1']}>
          <AuthContext.Provider value={mockAuth}>
            <Routes>
              <Route path="/lesson/:lessonId" element={<LessonLearningPage />} />
            </Routes>
          </AuthContext.Provider>
        </MemoryRouter>
      );

      await waitFor(() => {
        expect(screen.getAllByText('Foundations of RT34').length).toBeGreaterThan(0);
        expect(screen.getAllByText('Realtime Studio Workflows').length).toBeGreaterThan(0);
      });
    });

    it('falls back safely when API is unreachable and does not render a blank page', async () => {
      vi.spyOn(LessonService, 'getLessonById').mockRejectedValue(new Error('Network error'));
      vi.spyOn(CourseService, 'getCourse').mockRejectedValue(new Error('Network error'));
      vi.spyOn(ProgressService, 'getCourseProgress').mockRejectedValue(new Error('Network error'));
      vi.spyOn(QuizService, 'getQuiz').mockRejectedValue(new Error('Network error'));

      render(
        <MemoryRouter initialEntries={['/lesson/rt34-mod-1-8725-lesson-1']}>
          <AuthContext.Provider value={mockAuth}>
            <Routes>
              <Route path="/lesson/:lessonId" element={<LessonLearningPage />} />
            </Routes>
          </AuthContext.Provider>
        </MemoryRouter>
      );

      await waitFor(() => {
        expect(screen.getByRole('button', { name: /Mark complete/i })).toBeInTheDocument();
      });
    });

    it('navigates from Start course button on CourseDetailPage to LessonLearningPage without rendering a blank page', async () => {
      const mockCourse = {
        id: 'rt34',
        code: 'RT34',
        slug: 'rt34',
        title: 'Realtime Studio Workflows',
        tagline: 'Dynamic curriculum',
        category: 'Engineering',
        level: 'Beginner',
        durationHours: 6,
        weeklyCommitmentHours: 4,
        totalModules: 1,
        rating: 5,
        reviewCount: 0,
        enrolledCount: 1,
        instructor: {
          name: 'Ada Instructor',
          title: 'Lead Architect',
          organization: 'Vanguard Studio',
          verified: true,
        },
        overview: 'Overview',
        learningOutcomes: [],
        prerequisites: [],
        modules: [
          {
            id: 'rt34-mod-1-8725',
            order: 1,
            title: 'Foundations of RT34',
            durationHours: 6,
            description: 'Live dynamic module content',
            lessons: [
              {
                id: 'rt34-mod-1-8725-lesson-1',
                title: 'Foundations of RT34',
                durationMinutes: 25,
                type: 'video',
              },
            ],
          },
        ],
      };

      vi.spyOn(CourseService, 'getCourseById').mockResolvedValue(mockCourse as any);
      vi.spyOn(CourseService, 'getCourse').mockResolvedValue(mockCourse as any);
      vi.spyOn(CourseService, 'enroll').mockResolvedValue({ success: true, alreadyEnrolled: false });
      vi.spyOn(ProgressService, 'getCourseProgress').mockResolvedValue({
        courseId: 'rt34',
        totalLessons: 1,
        completedLessonsCount: 0,
        progressPercentage: 0,
        completedLessonIds: [],
      });
      vi.spyOn(LessonService, 'getLesson').mockResolvedValue({
        id: 'rt34-mod-1-8725-lesson-1',
        moduleId: 'rt34-mod-1-8725',
        courseId: 'rt34',
        courseTitle: 'Realtime Studio Workflows',
        moduleTitle: 'Foundations of RT34',
        lessonOrder: 1,
        title: 'Foundations of RT34',
        durationMinutes: 25,
        type: 'video',
        videoUrl: 'https://example.org/rt34.mp4',
        description: 'Live dynamic module content',
        content: 'Module overview',
        isPublished: true,
        isCompleted: false,
        subtitles: [],
        markers: [],
      });
      vi.spyOn(QuizService, 'getQuiz').mockRejectedValue(new Error('Not found'));

      render(
        <MemoryRouter initialEntries={['/student/courses/rt34']}>
          <AuthContext.Provider value={mockAuth}>
            <Routes>
              <Route path="/student/courses/:id" element={<CourseDetailPage />} />
              <Route path="/student/courses/:courseId/learn/:lessonId" element={<LessonLearningPage />} />
            </Routes>
          </AuthContext.Provider>
        </MemoryRouter>
      );

      const startBtn = await screen.findByRole('button', { name: /Start course/i });
      fireEvent.click(startBtn);

      await waitFor(() => {
        expect(screen.getByRole('button', { name: /Mark complete/i })).toBeInTheDocument();
        expect(screen.getAllByText('Foundations of RT34').length).toBeGreaterThan(0);
      });
    });

    it('displays transcribed video lecture notes in both preview and Lecture Notes tab', async () => {
      const transcribedContent = [
        '## Lecture Notes: Event-Driven Architectures',
        '',
        'This lecture explains asynchronous messaging queues and idempotent consumers.',
        '',
        '### Key Takeaways',
        '- Decouple producers and consumers via durable queues.',
        '- Always design idempotent message handlers.',
        '',
        '### Video Lecture Transcript',
        'Welcome everyone to our session on Event-Driven Architectures and resilient message brokers.',
      ].join('\n');

      vi.spyOn(LessonService, 'getLesson').mockResolvedValue({
        id: 'ed-mod-1-lesson-1',
        moduleId: 'ed-mod-1',
        courseId: 'ed-101',
        courseTitle: 'Distributed Engineering',
        moduleTitle: 'Event-Driven Architectures',
        lessonOrder: 1,
        title: 'Event-Driven Architectures',
        durationMinutes: 30,
        type: 'video',
        videoUrl: 'https://example.org/ed.mp4',
        description: 'Async messaging overview',
        content: transcribedContent,
        isPublished: true,
        isCompleted: false,
        subtitles: [
          {
            id: 1,
            lessonId: 'ed-mod-1-lesson-1',
            language: 'en',
            label: 'English [Auto-Transcribed]',
            vttContent: 'WEBVTT\n\n1\n00:00:00.000 --> 00:00:04.000\nWelcome everyone.',
            isDefault: true,
          },
        ],
        markers: [],
      });
      vi.spyOn(CourseService, 'getCourse').mockResolvedValue({
        id: 'ed-101',
        code: 'ED101',
        slug: 'ed-101',
        title: 'Distributed Engineering',
        tagline: 'Messaging',
        category: 'Engineering',
        level: 'Intermediate',
        durationHours: 6,
        weeklyCommitmentHours: 4,
        totalModules: 1,
        rating: 5,
        reviewCount: 0,
        enrolledCount: 1,
        instructor: {
          name: 'Prof. Mensah',
          title: 'Architect',
          organization: 'Vanguard Studio',
          verified: true,
        },
        overview: 'Overview',
        learningOutcomes: [],
        prerequisites: [],
        modules: [],
      });
      vi.spyOn(ProgressService, 'getCourseProgress').mockResolvedValue({
        courseId: 'ed-101',
        totalLessons: 1,
        completedLessonsCount: 0,
        progressPercentage: 0,
        completedLessonIds: [],
      });
      vi.spyOn(QuizService, 'getQuiz').mockRejectedValue(new Error('Not found'));

      render(
        <MemoryRouter initialEntries={['/courses/ed-101/learn/ed-mod-1-lesson-1']}>
          <AuthContext.Provider value={mockAuth}>
            <Routes>
              <Route path="/courses/:courseId/learn/:lessonId" element={<LessonLearningPage />} />
            </Routes>
          </AuthContext.Provider>
        </MemoryRouter>
      );

      // Preview appears directly under video lecture
      await waitFor(() => {
        expect(screen.getByText(/Video Lecture Notes & Transcript/i)).toBeInTheDocument();
        expect(screen.getByText(/Decouple producers and consumers/i)).toBeInTheDocument();
      });

      // Switch to Lecture Notes tab and verify full transcribed notes + WebVTT captions render
      fireEvent.click(screen.getByRole('button', { name: /Lecture Notes/i }));
      await waitFor(() => {
        expect(screen.getByText(/Auto-Transcribed Video Lecture Notes/i)).toBeInTheDocument();
        expect(
          screen.getByText(/Welcome everyone to our session on Event-Driven Architectures/i)
        ).toBeInTheDocument();
        expect(screen.getByText(/Timed WebVTT Captions/i)).toBeInTheDocument();
      });
    });

    it('hides video player completely and displays only uploaded material content when no video lecture is attached', async () => {
      vi.spyOn(LessonService, 'getLesson').mockResolvedValue({
        id: 'doc-mod-1-lesson-1',
        moduleId: 'doc-mod-1',
        courseId: 'doc-101',
        courseTitle: 'Technical Writing',
        moduleTitle: 'API Specification Guidelines',
        lessonOrder: 1,
        title: 'API Specification Guidelines',
        durationMinutes: 15,
        type: 'reading',
        videoUrl: undefined,
        documentUrl: '/uploads/api-spec.pdf',
        documentName: 'api-spec.pdf',
        description: 'Read the attached API specification manual.',
        content: '## API Design Rules\n\n- Always version REST endpoints.\n- Validate payloads with Zod.',
        isPublished: true,
        isCompleted: false,
        subtitles: [],
        markers: [],
      });
      vi.spyOn(CourseService, 'getCourse').mockResolvedValue({
        id: 'doc-101',
        code: 'TW101',
        slug: 'doc-101',
        title: 'Technical Writing',
        tagline: 'Specs',
        category: 'Engineering',
        level: 'Beginner',
        durationHours: 4,
        weeklyCommitmentHours: 2,
        totalModules: 1,
        rating: 5,
        reviewCount: 0,
        enrolledCount: 1,
        instructor: {
          name: 'Dr. Mensah',
          title: 'Lecturer',
          organization: 'Vanguard Studio',
          verified: true,
        },
        overview: 'Overview',
        learningOutcomes: [],
        prerequisites: [],
        modules: [],
      });
      vi.spyOn(ProgressService, 'getCourseProgress').mockResolvedValue({
        courseId: 'doc-101',
        totalLessons: 1,
        completedLessonsCount: 0,
        progressPercentage: 0,
        completedLessonIds: [],
      });
      vi.spyOn(QuizService, 'getQuiz').mockRejectedValue(new Error('Not found'));

      const { container } = render(
        <MemoryRouter initialEntries={['/courses/doc-101/learn/doc-mod-1-lesson-1']}>
          <AuthContext.Provider value={mockAuth}>
            <Routes>
              <Route path="/courses/:courseId/learn/:lessonId" element={<LessonLearningPage />} />
            </Routes>
          </AuthContext.Provider>
        </MemoryRouter>
      );

      await waitFor(() => {
        expect(screen.getByText(/Uploaded Course Material/i)).toBeInTheDocument();
        expect(screen.getByText(/Always version REST endpoints/i)).toBeInTheDocument();
        expect(screen.getByText(/Open \/ Download File/i)).toBeInTheDocument();
      });

      // Video player and Interactive Video tab must NOT render
      expect(container.querySelector('video')).toBeNull();
      expect(screen.queryByRole('button', { name: /Interactive Video/i })).toBeNull();
      // Embedded PDF iframe renders for PDF materials
      expect(container.querySelector('iframe[src="/uploads/api-spec.pdf"]')).toBeInTheDocument();
    });

    it('moves student to certificates portal after submitting and passing the final quiz', async () => {
      vi.spyOn(LessonService, 'getLesson').mockResolvedValue({
        id: 'cert-mod-1-lesson-1',
        moduleId: 'cert-mod-1',
        courseId: 'cert-101',
        courseTitle: 'AI Systems Mastery',
        moduleTitle: 'Final Assessment',
        lessonOrder: 1,
        title: 'Final Assessment',
        durationMinutes: 20,
        type: 'reading',
        description: 'Final module overview',
        content: 'Review all core architectures before submitting the final quiz.',
        isPublished: true,
        isCompleted: false,
        subtitles: [],
        markers: [],
      });
      vi.spyOn(LessonService, 'markComplete').mockResolvedValue({
        courseId: 'cert-101',
        lessonId: 'cert-mod-1-lesson-1',
        isCompleted: true,
      });
      vi.spyOn(CourseService, 'getCourse').mockResolvedValue({
        id: 'cert-101',
        code: 'CERT101',
        slug: 'cert-101',
        title: 'AI Systems Mastery',
        tagline: 'Mastery',
        category: 'AI',
        level: 'Advanced',
        durationHours: 10,
        weeklyCommitmentHours: 5,
        totalModules: 1,
        rating: 5,
        reviewCount: 0,
        enrolledCount: 1,
        instructor: {
          name: 'Dr. Owusu',
          title: 'Professor',
          organization: 'Vanguard Studio',
          verified: true,
        },
        overview: 'Overview',
        learningOutcomes: [],
        prerequisites: [],
        modules: [
          {
            id: 'cert-mod-1',
            title: 'Final Assessment',
            durationMinutes: 20,
            lessons: [
              {
                id: 'cert-mod-1-lesson-1',
                title: 'Final Assessment',
                duration: '20m',
                type: 'reading',
                isCompleted: false,
              },
            ],
          },
        ],
      });
      vi.spyOn(ProgressService, 'getCourseProgress').mockResolvedValue({
        courseId: 'cert-101',
        totalLessons: 1,
        completedLessonsCount: 1,
        progressPercentage: 100,
        completedLessonIds: ['cert-mod-1-lesson-1'],
        passedQuizIds: [701],
        courseCompleted: true,
      });
      vi.spyOn(QuizService, 'getQuiz').mockResolvedValue({
        id: 701,
        lessonId: 'cert-mod-1-lesson-1',
        title: 'Final Certification Exam',
        passingScore: 80,
        questions: [
          {
            id: 1,
            questionText: 'What ensures deterministic service contracts?',
            questionType: 'multiple_choice',
            points: 1,
            orderIndex: 1,
            options: [
              { id: 1, optionText: 'Typed schemas', orderIndex: 1 },
              { id: 2, optionText: 'Manual guesses', orderIndex: 2 },
            ],
          },
        ],
      });
      vi.spyOn(QuizService, 'submitQuiz').mockResolvedValue({
        attemptId: 88,
        quizId: 701,
        score: 100,
        correctCount: 1,
        totalQuestions: 1,
        passingScore: 80,
        passed: true,
        completedAt: '2026-12-02T00:00:00.000Z',
        results: [
          {
            questionId: 1,
            selectedOptionId: 1,
            correctOptionId: 1,
            isCorrect: true,
          },
        ],
      });

      const DashboardRouteProbe = () => {
        const loc = useLocation();
        return <div data-testid="cert-portal-probe">{`${loc.pathname}${loc.search}`}</div>;
      };

      render(
        <MemoryRouter initialEntries={['/courses/cert-101/learn/cert-mod-1-lesson-1?tab=quiz']}>
          <AuthContext.Provider value={mockAuth}>
            <Routes>
              <Route path="/courses/:courseId/learn/:lessonId" element={<LessonLearningPage />} />
              <Route path="/student/dashboard" element={<DashboardRouteProbe />} />
            </Routes>
          </AuthContext.Provider>
        </MemoryRouter>
      );

      const optionLabel = await screen.findByText('Typed schemas');
      fireEvent.click(optionLabel);

      const submitBtn = screen.getByRole('button', { name: /Submit Answers/i });
      fireEvent.click(submitBtn);

      await waitFor(() => {
        expect(screen.getByTestId('cert-portal-probe')).toHaveTextContent(
          '/student/dashboard?view=certificates&courseId=cert-101&claim=1'
        );
      });
    });

    it('displays extracted document content directly on the lesson page even when module also has video', async () => {
      vi.spyOn(LessonService, 'getLesson').mockResolvedValue({
        id: 'mod2-lesson-1',
        moduleId: 'mod-2',
        courseId: 'web-201',
        courseTitle: 'Web Engineering',
        moduleTitle: 'Module 2: HTML & CSS',
        lessonOrder: 1,
        title: 'Semantic HTML & CSS Layouts',
        durationMinutes: 25,
        type: 'video',
        videoUrl: '/uploads/lecture-mod2.mp4',
        documentUrl: '/uploads/module2-guide.pdf',
        documentName: 'module2-guide.pdf',
        documentContent:
          '## Module 2 Study Guide\n\nSemantic HTML elements describe their meaning to both browsers and developers.\n\n- Use header, main, and footer landmarks.',
        description: 'Video and reading guide for Module 2.',
        content: '## Video Summary\n\nBrief lecture overview.',
        isPublished: true,
        isCompleted: false,
        subtitles: [],
        markers: [],
      });
      vi.spyOn(CourseService, 'getCourse').mockResolvedValue({
        id: 'web-201',
        code: 'WEB201',
        slug: 'web-201',
        title: 'Web Engineering',
        tagline: 'HTML & CSS',
        category: 'Software Engineering',
        level: 'Beginner',
        durationHours: 10,
        weeklyCommitmentHours: 4,
        totalModules: 2,
        rating: 5,
        reviewCount: 0,
        enrolledCount: 1,
        instructor: {
          name: 'Prof. Mensah',
          title: 'Lecturer',
          organization: 'Vanguard Studio',
          verified: true,
        },
        overview: 'Overview',
        learningOutcomes: [],
        prerequisites: [],
        modules: [],
      });
      vi.spyOn(ProgressService, 'getCourseProgress').mockResolvedValue({
        courseId: 'web-201',
        totalLessons: 2,
        completedLessonsCount: 0,
        progressPercentage: 0,
        completedLessonIds: [],
      });
      vi.spyOn(QuizService, 'getQuiz').mockRejectedValue(new Error('Not found'));

      render(
        <MemoryRouter initialEntries={['/courses/web-201/learn/mod2-lesson-1']}>
          <AuthContext.Provider value={mockAuth}>
            <Routes>
              <Route path="/courses/:courseId/learn/:lessonId" element={<LessonLearningPage />} />
            </Routes>
          </AuthContext.Provider>
        </MemoryRouter>
      );

      await waitFor(() => {
        expect(screen.getByText(/Document Content \(module2-guide\.pdf\)/i)).toBeInTheDocument();
        expect(screen.getByText(/Module 2 Study Guide/i)).toBeInTheDocument();
        expect(
          screen.getByText(/Semantic HTML elements describe their meaning to both browsers and developers/i)
        ).toBeInTheDocument();
        expect(screen.getByText(/Use header, main, and footer landmarks/i)).toBeInTheDocument();
      });
    });

    it('paginates long extracted documents in Extracted Document Reader with a Continue button instead of displaying all at once', async () => {
      const longSection1 =
        '## Chapter One: Distributed Foundations\n\n' +
        Array.from({ length: 18 }, (_, i) => `Distributed node sentence ${i + 1} explains deterministic replication across cloud regions.`).join(' ');
      const longSection2 =
        '## Chapter Two: Consensus & Durability\n\n' +
        Array.from({ length: 18 }, (_, i) => `Consensus protocol sentence ${i + 1} covers quorum commits and leader election.`).join(' ');
      const longSection3 =
        '## Chapter Three: Observability Pipelines\n\n' +
        Array.from({ length: 18 }, (_, i) => `Telemetry metric sentence ${i + 1} tracks tail latency percentiles cleanly.`).join(' ');

      vi.spyOn(LessonService, 'getLesson').mockResolvedValue({
        id: 'mod3-doc-1',
        moduleId: 'mod-3',
        courseId: 'sys-301',
        courseTitle: 'Distributed Systems',
        moduleTitle: 'Module 3: Consensus',
        lessonOrder: 1,
        title: 'Consensus & Replication Guide',
        durationMinutes: 30,
        type: 'reading',
        documentUrl: '/uploads/consensus-handbook.pdf',
        documentName: 'consensus-handbook.pdf',
        documentContent: `${longSection1}\n\n${longSection2}\n\n${longSection3}`,
        content: `Stored summary duplicate\n\n${longSection2}\n\n${longSection3}`,
        description: 'Comprehensive module reading pack.',
        isPublished: true,
        isCompleted: false,
        subtitles: [],
        markers: [],
      });
      vi.spyOn(CourseService, 'getCourse').mockResolvedValue({
        id: 'sys-301',
        code: 'SYS301',
        slug: 'sys-301',
        title: 'Distributed Systems',
        tagline: 'Consensus & Reliability',
        category: 'Software Engineering',
        level: 'Advanced',
        durationHours: 16,
        weeklyCommitmentHours: 4,
        totalModules: 3,
        rating: 5,
        reviewCount: 0,
        enrolledCount: 1,
        instructor: {
          name: 'Prof. Mensah',
          title: 'Lecturer',
          organization: 'Vanguard Studio',
          verified: true,
        },
        overview: 'Overview',
        learningOutcomes: [],
        prerequisites: [],
        modules: [],
      });
      vi.spyOn(ProgressService, 'getCourseProgress').mockResolvedValue({
        courseId: 'sys-301',
        totalLessons: 3,
        completedLessonsCount: 0,
        progressPercentage: 0,
        completedLessonIds: [],
      });
      vi.spyOn(QuizService, 'getQuiz').mockRejectedValue(new Error('Not found'));

      const { container } = render(
        <MemoryRouter initialEntries={['/courses/sys-301/learn/mod3-doc-1']}>
          <AuthContext.Provider value={mockAuth}>
            <Routes>
              <Route path="/courses/:courseId/learn/:lessonId" element={<LessonLearningPage />} />
            </Routes>
          </AuthContext.Provider>
        </MemoryRouter>
      );

      await waitFor(() => {
        expect(screen.getByText('Extracted Document Reader')).toBeInTheDocument();
        expect(screen.getAllByText('Chapter One: Distributed Foundations').length).toBeGreaterThan(0);
        expect(screen.getByText(/Distributed node sentence 1 /i)).toBeInTheDocument();
      });

      // Must NOT render duplicate PDF iframe or duplicate stored content below Extracted Document Reader
      expect(container.querySelector('iframe')).toBeNull();
      expect(screen.queryByText(/Stored summary duplicate/i)).not.toBeInTheDocument();

      // Must NOT display subsequent chapters all at once
      expect(screen.queryByText(/Consensus protocol sentence 1 /i)).not.toBeInTheDocument();
      expect(screen.queryByText(/Telemetry metric sentence 1 /i)).not.toBeInTheDocument();

      // Click Continue to move to Section 2
      const continueBtn = screen.getByTestId('reader-continue-button');
      expect(continueBtn).toHaveTextContent('Continue');
      fireEvent.click(continueBtn);

      await waitFor(() => {
        expect(screen.getByText(/Consensus protocol sentence 1 /i)).toBeInTheDocument();
      });
      expect(screen.queryByText(/Distributed node sentence 1 /i)).not.toBeInTheDocument();

      // Click Continue to move to final section
      fireEvent.click(screen.getByTestId('reader-continue-button'));

      await waitFor(() => {
        expect(screen.getByText(/Telemetry metric sentence 1 /i)).toBeInTheDocument();
        expect(screen.getByText('Document Complete')).toBeInTheDocument();
      });
    });
  });
});
