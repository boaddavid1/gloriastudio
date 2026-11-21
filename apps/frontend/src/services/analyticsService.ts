import { apiClient } from './apiClient';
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
    const res = await apiClient<ApiSuccessResponse<StudentAnalytics>>('/analytics/student', {
      method: 'GET',
    });
    return res.data;
  },

  /**
   * Fetch course performance metrics strictly scoped to courses owned by the instructor.
   */
  async getInstructorAnalytics(): Promise<InstructorAnalytics> {
    const res = await apiClient<ApiSuccessResponse<InstructorAnalytics>>('/analytics/instructor', {
      method: 'GET',
    });
    return res.data;
  },

  /**
   * Fetch platform-wide health, registration, and usage telemetry for administrators.
   */
  async getAdminAnalytics(): Promise<AdminAnalytics> {
    const res = await apiClient<ApiSuccessResponse<AdminAnalytics>>('/analytics/admin', {
      method: 'GET',
    });
    return res.data;
  },
};

