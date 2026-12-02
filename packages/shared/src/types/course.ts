export type CourseLevel = 'Beginner' | 'Intermediate' | 'Advanced';
export type CourseStatus = 'draft' | 'published' | 'archived';

export interface Category {
  id: string;
  name: string;
  slug: string;
  description?: string;
  displayOrder: number;
}

export interface CourseLessonSummary {
  id: string;
  moduleId: string;
  lessonOrder: number;
  title: string;
  slug?: string;
  durationMinutes: number;
  type: 'video' | 'reading' | 'lab' | 'quiz';
  isPublished: boolean;
  isCompleted?: boolean;
}

export interface CourseModuleDetail {
  id: string;
  courseId: string;
  moduleOrder: number;
  title: string;
  durationHours: number;
  description: string;
  labProject?: string;
  videoUrl?: string | null;
  documentUrl?: string | null;
  documentName?: string | null;
  lectureNotes?: string | null;
  isFinalModule?: boolean;
  quizId?: number | null;
  quiz?: any | null;
  lessons: CourseLessonSummary[];
}

export interface CourseSummary {
  id: string;
  code: string;
  slug: string;
  title: string;
  tagline: string;
  category: string;
  level: CourseLevel;
  durationHours: number;
  weeklyCommitmentHours: number;
  totalModules: number;
  rating: number;
  reviewCount: number;
  enrolledCount: number;
  instructorName: string;
  instructorTitle: string;
  instructorOrg: string;
  instructorBio?: string;
  instructorId?: number;
  bannerGradient: string;
  thumbnailUrl?: string | null;
  featured: boolean;
  status: CourseStatus;
  createdAt: string;
  updatedAt: string;
  isEnrolled?: boolean;
  progressPercentage?: number;
}

export interface CourseDetail extends CourseSummary {
  overview: string;
  learningOutcomes: string[];
  prerequisites: string[];
  modules: CourseModuleDetail[];
}

