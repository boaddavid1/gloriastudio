import { Course } from '../types/course';

/**
 * Production Empty Course Fixtures
 * All demo records have been cleared for live production readiness.
 */
export const MOCK_COURSES: Course[] = [];

export interface QueryCoursesOptions {
  searchQuery?: string;
  category?: string;
  level?: string;
}

export function queryCourses(_options: QueryCoursesOptions = {}): Course[] {
  return [];
}

export function getCourseById(_id: string): Course | null {
  return null;
}
