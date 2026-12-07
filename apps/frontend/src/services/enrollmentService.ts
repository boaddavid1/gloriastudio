import { apiClient } from './apiClient';

export interface UserEnrollment {
  enrollmentId?: number;
  id?: number;
  userId?: number;
  courseId: string;
  courseCode?: string;
  title?: string;
  courseTitle?: string;
  instructorName?: string;
  tagline?: string;
  level?: string;
  progressPercentage?: number;
  progressPercent?: number;
  status: 'active' | 'completed' | 'dropped';
  enrolledAt: string;
  lastAccessedAt?: string;
  completedAt?: string | null;
  totalModules?: number;
  durationHours?: number;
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
    const rows = await apiClient<UserEnrollment[]>('/enrollments/my', {
      method: 'GET',
    });
    if (!Array.isArray(rows)) return [];
    return rows.map((row) => {
      const resolvedTitle = row.title || row.courseTitle || row.courseId || 'Untitled Course';
      const resolvedProgress = Number(row.progressPercentage ?? row.progressPercent ?? 0);
      return {
        ...row,
        title: resolvedTitle,
        courseTitle: resolvedTitle,
        courseCode: row.courseCode || 'CRS',
        progressPercentage: resolvedProgress,
        progressPercent: resolvedProgress,
      };
    });
  }
}

