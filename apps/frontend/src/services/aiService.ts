import {
  AiCodeExplanation,
  AiCourseContentProposal,
  AiCourseContentRequest,
  AiExplainCodeRequest,
  AiFormatSubtitlesRequest,
  AiLessonScript,
  AiLessonScriptRequest,
  AiLessonSummary,
  AiPracticeQuestionSet,
  AiPracticeQuestionsRequest,
  AiSavedDraft,
  AiSubtitleResult,
  AiSummarizeRequest,
  AiTutorRequest,
  AiTutorResponse,
  AiUsageSummary,
  AiVideoOutline,
  AiVideoOutlineRequest,
  SaveAiDraftRequest,
} from '@elearning/shared';
import { apiClient } from './apiClient';

export const aiService = {
  /**
   * Fetch daily AI quota and usage statistics.
   */
  async getUsage(): Promise<AiUsageSummary> {
    return apiClient<AiUsageSummary>('/ai/usage', {
      method: 'GET',
    });
  },

  /**
   * Send a question to the student AI pedagogical tutor.
   */
  async chatWithTutor(request: AiTutorRequest): Promise<AiTutorResponse> {
    return apiClient<AiTutorResponse>('/ai/tutor', {
      method: 'POST',
      body: JSON.stringify(request),
    });
  },

  /**
   * Generate a structured summary of lesson content with key concepts and glossary.
   */
  async summarizeLesson(request: AiSummarizeRequest): Promise<AiLessonSummary> {
    return apiClient<AiLessonSummary>('/ai/summarize', {
      method: 'POST',
      body: JSON.stringify(request),
    });
  },

  /**
   * Generate interactive AI practice questions.
   */
  async generatePracticeQuestions(request: AiPracticeQuestionsRequest): Promise<AiPracticeQuestionSet> {
    return apiClient<AiPracticeQuestionSet>('/ai/practice-questions', {
      method: 'POST',
      body: JSON.stringify(request),
    });
  },

  /**
   * Static explanation and best practice review of student code snippets.
   */
  async explainCode(request: AiExplainCodeRequest): Promise<AiCodeExplanation> {
    return apiClient<AiCodeExplanation>('/ai/explain-code', {
      method: 'POST',
      body: JSON.stringify(request),
    });
  },

  /**
   * Instructor Studio: Generate video or lecture script.
   */
  async generateLessonScript(request: AiLessonScriptRequest): Promise<AiLessonScript> {
    return apiClient<AiLessonScript>('/ai/media/lesson-script', {
      method: 'POST',
      body: JSON.stringify(request),
    });
  },

  /**
   * Instructor Studio: Generate video outline with interactive checkpoints.
   */
  async generateVideoOutline(request: AiVideoOutlineRequest): Promise<AiVideoOutline> {
    return apiClient<AiVideoOutline>('/ai/media/video-outline', {
      method: 'POST',
      body: JSON.stringify(request),
    });
  },

  /**
   * Instructor Studio: Format raw transcript into valid WebVTT subtitles.
   */
  async formatSubtitles(request: AiFormatSubtitlesRequest): Promise<AiSubtitleResult> {
    return apiClient<AiSubtitleResult>('/ai/media/subtitles', {
      method: 'POST',
      body: JSON.stringify(request),
    });
  },

  /**
   * Instructor Studio: Generate course curriculum proposal.
   */
  async generateCourseContent(request: AiCourseContentRequest): Promise<AiCourseContentProposal> {
    return apiClient<AiCourseContentProposal>('/ai/media/course-content', {
      method: 'POST',
      body: JSON.stringify(request),
    });
  },

  /**
   * Save an AI-generated draft to database history.
   */
  async saveDraft(request: SaveAiDraftRequest): Promise<AiSavedDraft> {
    return apiClient<AiSavedDraft>('/ai/drafts', {
      method: 'POST',
      body: JSON.stringify(request),
    });
  },

  /**
   * List saved AI drafts with optional filtering.
   */
  async listDrafts(filter?: { type?: string; courseId?: string }): Promise<AiSavedDraft[]> {
    const params = new URLSearchParams();
    if (filter?.type) params.set('type', filter.type);
    if (filter?.courseId) params.set('courseId', filter.courseId);

    const query = params.toString() ? `?${params.toString()}` : '';
    return apiClient<AiSavedDraft[]>(`/ai/drafts${query}`, {
      method: 'GET',
    });
  },

  /**
   * Delete a saved AI draft.
   */
  async deleteDraft(id: number): Promise<void> {
    return apiClient<void>(`/ai/drafts/${id}`, {
      method: 'DELETE',
    });
  },
};

