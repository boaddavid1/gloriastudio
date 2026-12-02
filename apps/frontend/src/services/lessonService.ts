import { LessonDetail, CourseProgressDetail } from '@elearning/shared';
import { apiClient } from './apiClient';

export class LessonService {
  /**
   * Fetches full lesson workspace content, video metadata, exercises, or quizzes.
   */
  public static async getLesson(courseId: string, lessonId: string): Promise<LessonDetail> {
    return apiClient<LessonDetail>(`/lessons/${courseId}/${lessonId}`);
  }

  /**
   * Resolves a lesson workspace directly by lesson ID or slug when courseId is not in the URL.
   */
  public static async getLessonById(lessonId: string): Promise<LessonDetail> {
    return apiClient<LessonDetail>(`/lessons/by-id/${encodeURIComponent(lessonId)}`);
  }

  /**
   * Marks or toggles a lesson complete and broadcasts updated course progress in real time.
   */
  public static async markComplete(
    courseId: string,
    lessonId: string,
    completed = true
  ): Promise<CourseProgressDetail & { isCompleted: boolean; lessonId: string }> {
    const result = await apiClient<CourseProgressDetail & { isCompleted: boolean; lessonId: string }>(
      `/lessons/${courseId}/${lessonId}/complete`,
      {
        method: 'POST',
        body: JSON.stringify({ completed }),
      }
    );

    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('gloria:course-progress', { detail: result }));
      try {
        if ('BroadcastChannel' in window) {
          const channel = new BroadcastChannel('gloria_course_progress');
          channel.postMessage(result);
          channel.close();
        }
      } catch {
        // BroadcastChannel optional
      }
    }

    return result;
  }
}

