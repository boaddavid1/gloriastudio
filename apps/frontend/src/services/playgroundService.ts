import { CodeExercise, ExerciseSubmission } from '@elearning/shared';
import { apiClient } from './apiClient';

export interface ExerciseSubmissionDetail {
  id: number;
  exerciseId: number;
  userId: number;
  studentName?: string;
  studentEmail?: string;
  exerciseTitle?: string;
  lessonId?: string;
  submittedHtml: string;
  submittedCss: string;
  submittedJs: string;
  status: 'draft' | 'submitted' | 'passed';
  grade: number | null;
  feedback: string | null;
  createdAt: string;
  gradedAt: string | null;
}

export class PlaygroundService {
  /**
   * Retrieves starter HTML, CSS, JavaScript, and rubric instructions for a lesson.
   */
  public static async getExercise(lessonId: string): Promise<CodeExercise> {
    return apiClient<CodeExercise>(`/playground/${lessonId}`);
  }

  /**
   * Saves student code text for persistence (client-side sandbox preview execution only).
   */
  public static async saveSubmission(data: {
    exerciseId: number;
    submittedHtml: string;
    submittedCss: string;
    submittedJs: string;
    status: 'draft' | 'submitted' | 'passed';
  }): Promise<ExerciseSubmission> {
    return apiClient<ExerciseSubmission>('/playground/submissions', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  /**
   * Retrieves student's own latest submission for an exercise.
   */
  public static async getMyLatestSubmission(exerciseId: number): Promise<ExerciseSubmissionDetail | null> {
    return apiClient<ExerciseSubmissionDetail | null>(`/playground/exercises/${exerciseId}/submission`);
  }

  /**
   * Lists exercise submissions for instructors with grading queues.
   */
  public static async listSubmissions(params?: {
    filter?: 'pending' | 'graded' | 'all';
    page?: number;
    limit?: number;
  }): Promise<{ items: ExerciseSubmissionDetail[]; total: number; page: number; limit: number; totalPages: number }> {
    const searchParams = new URLSearchParams();
    if (params?.filter) searchParams.set('filter', params.filter);
    if (params?.page) searchParams.set('page', params.page.toString());
    if (params?.limit) searchParams.set('limit', params.limit.toString());
    const query = searchParams.toString();

    return apiClient<{
      items: ExerciseSubmissionDetail[];
      total: number;
      page: number;
      limit: number;
      totalPages: number;
    }>(`/playground/submissions${query ? `?${query}` : ''}`);
  }

  /**
   * Grades a student's exercise submission.
   */
  public static async gradeSubmission(
    submissionId: number,
    data: { grade: number; feedback?: string }
  ): Promise<{ id: number; grade: number; feedback: string; gradedAt: string }> {
    return apiClient<{ id: number; grade: number; feedback: string; gradedAt: string }>(
      `/playground/submissions/${submissionId}/grade`,
      {
        method: 'PATCH',
        body: JSON.stringify(data),
      }
    );
  }
}
