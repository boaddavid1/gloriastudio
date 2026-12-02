import { apiClient } from './apiClient';

export interface CourseProgressResponse {
  courseId: string;
  status?: string;
  totalLessons: number;
  completedCount?: number;
  completedLessonsCount?: number;
  totalQuizzes?: number;
  passedQuizzes?: number;
  passedQuizIds?: number[];
  courseCompleted?: boolean;
  progressPercentage: number;
  completedLessonIds: string[];
  lastAccessedLessonId?: string;
  enrolledAt?: string;
  lastAccessedAt?: string;
  completedAt?: string;
}

export interface InstructorAnalyticsResponse {
  totalCourses: number;
  publishedCount: number;
  draftCount: number;
  totalStudents: number;
  averageCompletionPercentage: number;
  courses: Array<{
    id: string;
    title: string;
    status: string;
    enrolledCount: number;
  }>;
}

export class ProgressService {
  public static async getCourseProgress(courseId: string): Promise<CourseProgressResponse> {
    return apiClient<CourseProgressResponse>(`/progress/courses/${courseId}`);
  }

  public static async getInstructorAnalytics(): Promise<InstructorAnalyticsResponse> {
    return apiClient<InstructorAnalyticsResponse>('/progress/instructor/analytics');
  }
}

