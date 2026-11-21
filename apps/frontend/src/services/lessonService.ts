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
   * Marks a lesson complete and returns updated course progress.
   */
  public static async markComplete(
    courseId: string,
    lessonId: string
  ): Promise<CourseProgressDetail & { isCompleted: boolean; lessonId: string }> {
    return apiClient<CourseProgressDetail & { isCompleted: boolean; lessonId: string }>(
      `/lessons/${courseId}/${lessonId}/complete`,
      {
        method: 'POST',
      }
    );
  }
}

