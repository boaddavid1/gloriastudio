import { Request, Response, NextFunction } from 'express';
import {
  AiCourseContentRequestSchema,
  AiExplainCodeRequestSchema,
  AiFormatSubtitlesRequestSchema,
  AiLessonScriptRequestSchema,
  AiPracticeQuestionsRequestSchema,
  AiSummarizeRequestSchema,
  AiTutorRequestSchema,
  AiVideoOutlineRequestSchema,
  SaveAiDraftRequestSchema,
  UserRole,
} from '@elearning/shared';
import { aiService } from '../services/ai.service';
import { videoTranscriptionService } from '../services/transcription.service';
import { extractDocumentContent } from '../services/document-extractor';
import { AppError } from '../errors/app-error';

export class AiController {
  /**
   * GET /api/v1/ai/usage
   * Return daily quota metrics for the current authenticated user.
   */
  public static async getUsage(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user) {
        throw AppError.unauthorized('Authentication required');
      }

      const usage = await aiService.getDailyUsage(req.user.id);
      res.status(200).json({
        success: true,
        data: usage,
        meta: { timestamp: new Date().toISOString() },
      });
    } catch (err) {
      next(err);
    }
  }

  /**
   * POST /api/v1/ai/tutor
   * Interactive pedagogical AI tutor with lesson context awareness.
   */
  public static async chatWithTutor(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user) {
        throw AppError.unauthorized('Authentication required');
      }

      const payload = await AiTutorRequestSchema.parseAsync(req.body);
      const response = await aiService.chatWithTutor(req.user.id, payload, req.user.role);

      res.status(200).json({
        success: true,
        data: response,
        meta: { timestamp: new Date().toISOString() },
      });
    } catch (err) {
      next(err);
    }
  }

  /**
   * POST /api/v1/ai/summarize
   * Generates key concepts, glossaries, and structured summaries for a lesson.
   */
  public static async summarizeLesson(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user) {
        throw AppError.unauthorized('Authentication required');
      }

      const payload = await AiSummarizeRequestSchema.parseAsync(req.body);
      const summary = await aiService.summarizeLesson(req.user.id, payload);

      res.status(200).json({
        success: true,
        data: summary,
        meta: { timestamp: new Date().toISOString() },
      });
    } catch (err) {
      next(err);
    }
  }

  /**
   * POST /api/v1/ai/practice-questions
   * Generates interactive AI practice questions.
   */
  public static async generatePracticeQuestions(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user) {
        throw AppError.unauthorized('Authentication required');
      }

      const payload = await AiPracticeQuestionsRequestSchema.parseAsync(req.body);
      const questions = await aiService.generatePracticeQuestions(req.user.id, payload);

      res.status(200).json({
        success: true,
        data: questions,
        meta: { timestamp: new Date().toISOString() },
      });
    } catch (err) {
      next(err);
    }
  }

  /**
   * POST /api/v1/ai/explain-code
   * Static analysis and explanation of student code without server-side execution.
   */
  public static async explainCode(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user) {
        throw AppError.unauthorized('Authentication required');
      }

      const payload = await AiExplainCodeRequestSchema.parseAsync(req.body);
      const explanation = await aiService.explainCode(req.user.id, payload);

      res.status(200).json({
        success: true,
        data: explanation,
        meta: { timestamp: new Date().toISOString() },
      });
    } catch (err) {
      next(err);
    }
  }

  /**
   * POST /api/v1/ai/media/lesson-script
   * Instructor Media Studio: Generates structured lecture script.
   */
  public static async generateLessonScript(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user) {
        throw AppError.unauthorized('Authentication required');
      }

      const payload = await AiLessonScriptRequestSchema.parseAsync(req.body);
      const script = await aiService.generateLessonScript(req.user.id, payload);

      res.status(200).json({
        success: true,
        data: script,
        meta: { timestamp: new Date().toISOString() },
      });
    } catch (err) {
      next(err);
    }
  }

  /**
   * POST /api/v1/ai/media/video-outline
   * Instructor Media Studio: Generates video lesson outline with timestamp checkpoints.
   */
  public static async generateVideoOutline(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user) {
        throw AppError.unauthorized('Authentication required');
      }

      const payload = await AiVideoOutlineRequestSchema.parseAsync(req.body);
      const outline = await aiService.generateVideoOutline(req.user.id, payload);

      res.status(200).json({
        success: true,
        data: outline,
        meta: { timestamp: new Date().toISOString() },
      });
    } catch (err) {
      next(err);
    }
  }

  /**
   * POST /api/v1/ai/media/subtitles
   * Instructor Media Studio: Formats raw transcript into validated WebVTT subtitles.
   */
  public static async formatSubtitles(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user) {
        throw AppError.unauthorized('Authentication required');
      }

      const payload = await AiFormatSubtitlesRequestSchema.parseAsync(req.body);
      const subtitles = await aiService.formatSubtitles(req.user.id, payload);

      res.status(200).json({
        success: true,
        data: subtitles,
        meta: { timestamp: new Date().toISOString() },
      });
    } catch (err) {
      next(err);
    }
  }

  /**
   * POST /api/v1/ai/media/course-content
   * Instructor Media Studio: Proposes course structure, modules, and lessons.
   */
  public static async generateCourseContent(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user) {
        throw AppError.unauthorized('Authentication required');
      }

      const payload = await AiCourseContentRequestSchema.parseAsync(req.body);
      const proposal = await aiService.generateCourseContent(req.user.id, payload);

      res.status(200).json({
        success: true,
        data: proposal,
        meta: { timestamp: new Date().toISOString() },
      });
    } catch (err) {
      next(err);
    }
  }

  /**
   * POST /api/v1/ai/drafts
   * Saves an AI-generated draft to database history.
   */
  public static async saveDraft(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user) {
        throw AppError.unauthorized('Authentication required');
      }

      const payload = await SaveAiDraftRequestSchema.parseAsync(req.body);
      const saved = await aiService.saveDraft(req.user.id, payload);

      res.status(201).json({
        success: true,
        data: saved,
        meta: { timestamp: new Date().toISOString() },
      });
    } catch (err) {
      next(err);
    }
  }

  /**
   * GET /api/v1/ai/drafts
   * Lists drafts with role-based user isolation.
   */
  public static async listDrafts(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user) {
        throw AppError.unauthorized('Authentication required');
      }

      const { type, courseId } = req.query;
      const drafts = await aiService.listDrafts(
        req.user.id,
        {
          type: typeof type === 'string' ? type : undefined,
          courseId: typeof courseId === 'string' ? courseId : undefined,
        },
        req.user.role
      );

      res.status(200).json({
        success: true,
        data: drafts,
        meta: {
          count: drafts.length,
          timestamp: new Date().toISOString(),
        },
      });
    } catch (err) {
      next(err);
    }
  }

  /**
   * GET /api/v1/ai/drafts/:id
   * Retrieves single draft by ID with permission checks.
   */
  public static async getDraft(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user) {
        throw AppError.unauthorized('Authentication required');
      }

      const id = parseInt(req.params.id, 10);
      if (isNaN(id) || id <= 0) {
        throw AppError.badRequest('Valid draft ID is required');
      }

      const draft = await aiService.getDraftById(req.user.id, id, req.user.role);

      res.status(200).json({
        success: true,
        data: draft,
        meta: { timestamp: new Date().toISOString() },
      });
    } catch (err) {
      next(err);
    }
  }

  /**
   * DELETE /api/v1/ai/drafts/:id
   * Deletes a draft with user isolation verification.
   */
  public static async deleteDraft(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user) {
        throw AppError.unauthorized('Authentication required');
      }

      const id = parseInt(req.params.id, 10);
      if (isNaN(id) || id <= 0) {
        throw AppError.badRequest('Valid draft ID is required');
      }

      await aiService.deleteDraft(req.user.id, id, req.user.role);

      res.status(200).json({
        success: true,
        data: { message: 'AI draft deleted successfully' },
        meta: { timestamp: new Date().toISOString() },
      });
    } catch (err) {
      next(err);
    }
  }

  /**
   * POST /api/v1/ai/transcribe-video
   * Transcribes an uploaded lecture video via Gemini AI and produces study notes + WebVTT captions.
   */
  public static async transcribeVideo(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user) {
        throw AppError.unauthorized('Authentication required');
      }

      const { videoUrl, uploadId, title, description, moduleId, courseId } = req.body || {};
      if (!videoUrl && !uploadId) {
        throw AppError.badRequest('videoUrl or uploadId is required to transcribe a video lecture.');
      }

      const result = await videoTranscriptionService.transcribeVideo({
        videoUrl,
        uploadId: uploadId ? Number(uploadId) : undefined,
        title,
        description,
        moduleId,
        courseId,
      });

      res.status(200).json({
        success: true,
        data: result,
        meta: { timestamp: new Date().toISOString() },
      });
    } catch (err) {
      next(err);
    }
  }

  /**
   * POST /api/v1/ai/extract-document
   * Extracts readable study content from an uploaded Word/PDF/Text module material.
   */
  public static async extractDocument(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user) {
        throw AppError.unauthorized('Authentication required');
      }

      const { documentUrl, documentName, uploadId, title } = req.body || {};
      if (!documentUrl && !uploadId) {
        throw AppError.badRequest('documentUrl or uploadId is required to extract material content.');
      }

      const result = await extractDocumentContent({
        documentUrl,
        documentName,
        uploadId: uploadId ? Number(uploadId) : undefined,
        title,
      });

      res.status(200).json({
        success: true,
        data: result,
        meta: { timestamp: new Date().toISOString() },
      });
    } catch (err) {
      next(err);
    }
  }
}

