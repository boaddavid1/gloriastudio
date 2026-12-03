import { apiClient, unwrapApiData } from './apiClient';
import {
  ApiSuccessResponse,
  StudentAnalytics,
  InstructorAnalytics,
  AdminAnalytics,
} from '@elearning/shared';

export const analyticsService = {
  /**
   * Fetch authenticated learner's personal progress, quiz records, and learning activities.
   */
  async getStudentAnalytics(): Promise<StudentAnalytics> {
    const res = await apiClient<StudentAnalytics | ApiSuccessResponse<StudentAnalytics>>('/analytics/student', {
      method: 'GET',
    });
    return unwrapApiData(res);
  },

  /**
   * Fetch course performance metrics strictly scoped to courses owned by the instructor.
   */
  async getInstructorAnalytics(): Promise<InstructorAnalytics> {
    const res = await apiClient<InstructorAnalytics | ApiSuccessResponse<InstructorAnalytics>>('/analytics/instructor', {
      method: 'GET',
    });
    return unwrapApiData(res);
  },

  /**
   * Fetch platform-wide health, registration, and usage telemetry for administrators.
   */
  async getAdminAnalytics(): Promise<AdminAnalytics> {
    const res = await apiClient<AdminAnalytics | ApiSuccessResponse<AdminAnalytics>>('/analytics/admin', {
      method: 'GET',
    });
    return unwrapApiData(res);
  },
};

