import { describe, it, expect, vi, beforeEach } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/app';
import { authService } from '../src/services/auth.service';
import { aiService } from '../src/services/ai.service';
import { videoTranscriptionService } from '../src/services/transcription.service';
import * as docExtractor from '../src/services/document-extractor';
import { AiProviderFactory } from '../src/ai/provider.factory';
import { MockAiProvider } from '../src/ai/mock.provider';
import { GeminiProvider } from '../src/ai/gemini.provider';
import { generateWebVTTFromTranscript, parseAndValidateWebVTT } from '../src/ai/vtt-helper';
import { UserRole } from '@elearning/shared';
import { AppError } from '../src/errors/app-error';

describe('Phase 5: AI Learning Assistant & Educational Media Studio API', () => {
  const app = createApp();

  const mockStudent = {
    id: 101,
    fullName: 'Kwame Mensah',
    email: 'kwame@student.org',
    role: UserRole.STUDENT,
    accountStatus: 'active' as const,
  };

  const mockOtherStudent = {
    id: 102,
    fullName: 'Ama Serwaa',
    email: 'ama@student.org',
    role: UserRole.STUDENT,
    accountStatus: 'active' as const,
  };

  const mockInstructor = {
    id: 201,
    fullName: 'Dr. Fatima Diallo',
    email: 'fatima@instructor.org',
    role: UserRole.INSTRUCTOR,
    accountStatus: 'active' as const,
  };

  const mockAdmin = {
    id: 301,
    fullName: 'System Administrator',
    email: 'admin@studio.org',
    role: UserRole.ADMIN,
    accountStatus: 'active' as const,
  };

  const studentToken = authService.generateAccessToken(mockStudent);
  const otherStudentToken = authService.generateAccessToken(mockOtherStudent);
  const instructorToken = authService.generateAccessToken(mockInstructor);
  const adminToken = authService.generateAccessToken(mockAdmin);

  beforeEach(() => {
    vi.restoreAllMocks();
    AiProviderFactory.setProvider(new MockAiProvider());
  });

  describe('1. Modular Provider Architecture & Configuration Verification', () => {
    it('GeminiProvider throws Service Unavailable when API key is missing', async () => {
      const provider = new GeminiProvider(undefined);
      expect(provider.isConfigured()).toBe(false);

      await expect(
        provider.generateText('Explain JavaScript event loop')
      ).rejects.toThrowError(AppError);
    });

    it('MockAiProvider generates valid structured mock responses', async () => {
      const provider = new MockAiProvider();
      expect(provider.isConfigured()).toBe(true);

      const result = await provider.generateText('What is React?', { responseFormat: 'text' });
      expect(result.text).toContain('Vanguard Studio AI Tutor');
      expect(result.provider).toBe('mock');
    });

    it('AiProviderFactory returns Mock provider cleanly', () => {
      const provider = AiProviderFactory.getProvider('mock');
      expect(provider.name).toBe('mock');
    });
  });

  describe('2. WebVTT Subtitle Generation and Validation', () => {
    it('generates standard WebVTT cues from plain speech transcript', () => {
      const transcript = 'Welcome to modern web development. In this lesson we explore responsive CSS Grid.';
      const result = generateWebVTTFromTranscript(transcript, 140);

      expect(result.vttContent).toContain('WEBVTT');
      expect(result.cues.length).toBeGreaterThan(0);
      expect(result.cues[0].startTime).toMatch(/^\d{2}:\d{2}:\d{2}\.\d{3}$/);
      expect(result.cues[0].endTime).toMatch(/^\d{2}:\d{2}:\d{2}\.\d{3}$/);
    });

    it('validates correct WebVTT format', () => {
      const vtt = `WEBVTT

1
00:00:00.000 --> 00:00:04.500
Hello world, welcome to the course.

2
00:00:04.800 --> 00:00:09.000
Let us begin.`;

      const validation = parseAndValidateWebVTT(vtt);
      expect(validation.isValid).toBe(true);
      expect(validation.errors.length).toBe(0);
      expect(validation.cues.length).toBe(2);
    });

    it('rejects WebVTT without header', () => {
      const invalidVtt = `1
00:00:00.000 --> 00:00:04.500
Missing header`;

      const validation = parseAndValidateWebVTT(invalidVtt);
      expect(validation.isValid).toBe(false);
      expect(validation.errors[0]).toContain('WEBVTT');
    });
  });

  describe('3. Daily Quota & Usage Tracking', () => {
    it('GET /api/v1/ai/usage returns quota statistics for authenticated user', async () => {
      vi.spyOn(aiService, 'getDailyUsage').mockResolvedValue({
        dailyLimit: 50,
        requestsUsedToday: 4,
        remainingRequests: 46,
        resetTimeUtc: '2026-11-10T00:00:00.000Z',
      });

      const res = await request(app)
        .get('/api/v1/ai/usage')
        .set('Authorization', `Bearer ${studentToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.dailyLimit).toBe(50);
      expect(res.body.data.remainingRequests).toBe(46);
    });

    it('enforces 429 Too Many Requests when daily quota is exceeded', async () => {
      vi.spyOn(aiService, 'checkAndIncrementUsage').mockRejectedValue(
        AppError.tooManyRequests('Daily AI usage limit reached (50 requests/day).')
      );

      const res = await request(app)
        .post('/api/v1/ai/tutor')
        .set('Authorization', `Bearer ${studentToken}`)
        .send({ message: 'Can you help me?' });

      expect(res.status).toBe(429);
      expect(res.body.error.code).toBe('TOO_MANY_REQUESTS');
    });
  });

  describe('4. Student AI Tutor & Specialized Learning Tools', () => {
    it('POST /api/v1/ai/tutor rejects empty query with 400 Bad Request', async () => {
      const res = await request(app)
        .post('/api/v1/ai/tutor')
        .set('Authorization', `Bearer ${studentToken}`)
        .send({ message: '' });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
    });

    it('POST /api/v1/ai/tutor provides pedagogical assistance with suggestions', async () => {
      vi.spyOn(aiService, 'checkAndIncrementUsage').mockResolvedValue();

      const res = await request(app)
        .post('/api/v1/ai/tutor')
        .set('Authorization', `Bearer ${studentToken}`)
        .send({
          message: 'How does CSS Grid fractional unit (fr) work?',
          context: {
            courseTitle: 'Frontend Foundations',
            lessonTitle: 'Grid Layouts',
          },
        });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.reply).toBeDefined();
      expect(Array.isArray(res.body.data.suggestions)).toBe(true);
    });

    it('POST /api/v1/ai/summarize generates key concepts and technical glossary', async () => {
      vi.spyOn(aiService, 'checkAndIncrementUsage').mockResolvedValue();

      const res = await request(app)
        .post('/api/v1/ai/summarize')
        .set('Authorization', `Bearer ${studentToken}`)
        .send({
          content: 'The Document Object Model (DOM) is an API for HTML and XML documents. It provides a structural representation of the document, enabling you to modify its content and visual presentation.',
          detailLevel: 'concise',
        });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.summary).toBeDefined();
      expect(Array.isArray(res.body.data.keyTakeaways)).toBe(true);
    });

    it('POST /api/v1/ai/practice-questions generates questions tagged isAiGenerated', async () => {
      vi.spyOn(aiService, 'checkAndIncrementUsage').mockResolvedValue();

      const res = await request(app)
        .post('/api/v1/ai/practice-questions')
        .set('Authorization', `Bearer ${studentToken}`)
        .send({
          topic: 'CSS Flexbox',
          difficulty: 'Beginner',
          questionCount: 3,
        });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.isAiGenerated).toBe(true);
      expect(res.body.data.questions.length).toBeGreaterThan(0);
    });

    it('POST /api/v1/ai/explain-code performs static code analysis without server execution', async () => {
      vi.spyOn(aiService, 'checkAndIncrementUsage').mockResolvedValue();

      const res = await request(app)
        .post('/api/v1/ai/explain-code')
        .set('Authorization', `Bearer ${studentToken}`)
        .send({
          code: 'function calculateTotal(price, vat) { return price * (1 + vat); }',
          language: 'javascript',
        });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.overview).toBeDefined();
      expect(Array.isArray(res.body.data.lineByLineAnalysis)).toBe(true);
    });
  });

  describe('5. Educational Media Studio & Role-Based Authorization', () => {
    it('blocks STUDENT from accessing /api/v1/ai/media/lesson-script with 403 Forbidden', async () => {
      const res = await request(app)
        .post('/api/v1/ai/media/lesson-script')
        .set('Authorization', `Bearer ${studentToken}`)
        .send({
          topic: 'Asynchronous JavaScript',
          audienceLevel: 'Beginner',
          learningObjectives: ['Promises', 'Async/Await'],
        });

      expect(res.status).toBe(403);
    });

    it('allows INSTRUCTOR to generate lesson script', async () => {
      vi.spyOn(aiService, 'checkAndIncrementUsage').mockResolvedValue();

      const res = await request(app)
        .post('/api/v1/ai/media/lesson-script')
        .set('Authorization', `Bearer ${instructorToken}`)
        .send({
          topic: 'Asynchronous JavaScript',
          audienceLevel: 'Beginner',
          learningObjectives: ['Promises', 'Async/Await'],
          targetDurationMinutes: 15,
        });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.introduction).toBeDefined();
      expect(Array.isArray(res.body.data.sections)).toBe(true);
    });

    it('allows INSTRUCTOR to generate video lesson outline with timestamp checkpoints', async () => {
      vi.spyOn(aiService, 'checkAndIncrementUsage').mockResolvedValue();

      const res = await request(app)
        .post('/api/v1/ai/media/video-outline')
        .set('Authorization', `Bearer ${instructorToken}`)
        .send({
          title: 'Relational Database Indexing',
          targetDurationMinutes: 12,
          keyConcepts: ['B-Tree Indexing', 'Full-Table Scans', 'Composite Keys'],
        });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(Array.isArray(res.body.data.timeline)).toBe(true);
    });

    it('allows INSTRUCTOR to format subtitles into validated WebVTT format', async () => {
      vi.spyOn(aiService, 'checkAndIncrementUsage').mockResolvedValue();

      const res = await request(app)
        .post('/api/v1/ai/media/subtitles')
        .set('Authorization', `Bearer ${instructorToken}`)
        .send({
          transcriptText: 'Hello learners, today we build a real-time chat application with web sockets.',
          wordsPerMinute: 140,
        });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.vttContent).toContain('WEBVTT');
      expect(res.body.data.cues.length).toBeGreaterThan(0);
    });

    it('allows INSTRUCTOR to generate curriculum proposal', async () => {
      vi.spyOn(aiService, 'checkAndIncrementUsage').mockResolvedValue();

      const res = await request(app)
        .post('/api/v1/ai/media/course-content')
        .set('Authorization', `Bearer ${instructorToken}`)
        .send({
          topic: 'Mobile-First Web Development',
          targetAudience: 'West African Web Developers',
          level: 'Intermediate',
          numberOfModules: 3,
        });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.moduleOutcomes).toBeDefined();
    });
  });

  describe('6. Saved Drafts Management & User Isolation', () => {
    it('POST /api/v1/ai/drafts saves draft to database history', async () => {
      vi.spyOn(aiService, 'saveDraft').mockResolvedValue({
        id: 501,
        userId: mockStudent.id,
        generationType: 'lesson_summary',
        title: 'Summary of CSS Grid',
        generatedContent: { summary: 'CSS Grid summary notes' },
        provider: 'mock',
        status: 'saved',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      });

      const res = await request(app)
        .post('/api/v1/ai/drafts')
        .set('Authorization', `Bearer ${studentToken}`)
        .send({
          generationType: 'lesson_summary',
          title: 'Summary of CSS Grid',
          generatedContent: { summary: 'CSS Grid summary notes' },
          status: 'saved',
        });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.id).toBe(501);
    });

    it('enforces user isolation: Student B cannot access Student A draft', async () => {
      vi.spyOn(aiService, 'getDraftById').mockImplementation(async (userId, draftId) => {
        if (draftId === 501 && userId !== mockStudent.id) {
          throw AppError.forbidden('You do not have permission to access this draft');
        }
        return {
          id: 501,
          userId: mockStudent.id,
          generationType: 'lesson_summary',
          title: 'Student A Private Notes',
          generatedContent: {},
          provider: 'mock',
          status: 'saved',
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        };
      });

      const res = await request(app)
        .get('/api/v1/ai/drafts/501')
        .set('Authorization', `Bearer ${otherStudentToken}`);

      expect(res.status).toBe(403);
    });

    it('enforces user isolation: Student B cannot delete Student A draft', async () => {
      vi.spyOn(aiService, 'deleteDraft').mockImplementation(async (userId, draftId) => {
        if (draftId === 501 && userId !== mockStudent.id) {
          throw AppError.forbidden('You do not have permission to delete this draft');
        }
      });

      const res = await request(app)
        .delete('/api/v1/ai/drafts/501')
        .set('Authorization', `Bearer ${otherStudentToken}`);

      expect(res.status).toBe(403);
    });

    it('allows ADMIN to access any draft', async () => {
      vi.spyOn(aiService, 'getDraftById').mockResolvedValue({
        id: 501,
        userId: mockStudent.id,
        generationType: 'lesson_summary',
        title: 'Student A Private Notes',
        generatedContent: {},
        provider: 'mock',
        status: 'saved',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      });

      const res = await request(app)
        .get('/api/v1/ai/drafts/501')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.id).toBe(501);
    });
  });

  describe('7. Video Lecture Transcription to Notes & WebVTT', () => {
    it('transcribes a video lecture into structured study notes and WebVTT subtitles', async () => {
      vi.spyOn(AiProviderFactory, 'getDefaultProvider').mockReturnValue(new MockAiProvider());
      vi.spyOn(videoTranscriptionService as any, 'loadStoredVideoBinary').mockResolvedValue({
        buffer: Buffer.from('mock-mp4-data'),
        mimeType: 'video/mp4',
        originalName: 'distributed-systems-intro.mp4',
      });

      const res = await request(app)
        .post('/api/v1/ai/transcribe-video')
        .set('Authorization', `Bearer ${instructorToken}`)
        .send({
          videoUrl: '/uploads/1234_distributed-systems.mp4',
          title: 'Distributed Consensus Basics',
          description: 'Introduction to Raft and leader election.',
        });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.transcript).toContain('Distributed Consensus Basics');
      expect(res.body.data.notesMarkdown).toContain('## Lecture Notes: Distributed Consensus Basics');
      expect(res.body.data.notesMarkdown).toContain('### Video Lecture Transcript');
      expect(res.body.data.vttContent).toMatch(/^WEBVTT/);
    });

    it('rejects unprivileged student attempting to invoke instructor transcription endpoint', async () => {
      const res = await request(app)
        .post('/api/v1/ai/transcribe-video')
        .set('Authorization', `Bearer ${studentToken}`)
        .send({
          videoUrl: '/uploads/lecture.mp4',
          title: 'Test Lecture',
        });

      expect(res.status).toBe(403);
    });

    it('extracts text content from uploaded course material via /api/v1/ai/extract-document', async () => {
      vi.spyOn(docExtractor, 'extractDocumentContent').mockResolvedValue({
        contentMarkdown: '## Syllabus Guide\n\nCore reading material content.',
        wordCount: 7,
      });

      const res = await request(app)
        .post('/api/v1/ai/extract-document')
        .set('Authorization', `Bearer ${instructorToken}`)
        .send({
          documentUrl: '/uploads/syllabus.docx',
          documentName: 'syllabus.docx',
          title: 'Syllabus Guide',
        });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.contentMarkdown).toContain('Core reading material content');
      expect(res.body.data.wordCount).toBe(7);
    });
  });
});

