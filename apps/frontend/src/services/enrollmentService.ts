import { apiClient } from './apiClient';

export interface UserEnrollment {
  enrollmentId: number;
  courseId: string;
  courseCode: string;
  title: string;
  tagline: string;
  level: string;
  progressPercentage: number;
  status: 'active' | 'completed' | 'dropped';
  enrolledAt: string;
  lastAccessedAt: string;
  completedAt: string | null;
  totalModules: number;
  durationHours: number;
}

export class EnrollmentService {
  public static async enroll(courseId: string): Promise<{
    id: number;
    alreadyEnrolled: boolean;
    status: string;
    message: string;
  }> {
    return apiClient('/enrollments', {
      method: 'POST',
      body: JSON.stringify({ courseId }),
    });
  }

  public static async getMyEnrollments(): Promise<UserEnrollment[]> {
    return apiClient<UserEnrollment[]>('/enrollments/my', {
      method: 'GET',
    });
  }
}

