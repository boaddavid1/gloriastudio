export type CourseLevel = 'Beginner' | 'Intermediate' | 'Advanced';
export type CourseCategory =
  | 'Software Engineering'
  | 'Applied AI & Data'
  | 'Media & Production'
  | 'Cloud & Security';

export interface CourseModule {
  id: string;
  order: number;
  title: string;
  durationHours: number;
  description: string;
  lessons: {
    id: string;
    title: string;
    durationMinutes: number;
    type: 'video' | 'reading' | 'lab' | 'quiz';
  }[];
  labProject?: string;
}

export interface Instructor {
  id: string;
  name: string;
  title: string;
  organization: string;
  bio: string;
  avatarUrl?: string;
  verified: boolean;
}

export type CourseInstructor = Instructor;

export interface Course {
  id: string;
  code: string;
  title: string;
  tagline: string;
  category: CourseCategory;
  level: CourseLevel;
  durationHours: number;
  weeklyCommitmentHours: number;
  totalModules: number;
  rating: number;
  reviewCount: number;
  enrolledCount: number;
  instructor: Instructor;
  overview: string;
  learningOutcomes: string[];
  prerequisites: string[];
  modules: CourseModule[];
  bannerGradient: string;
  thumbnailUrl?: string;
  featured?: boolean;
  icon?: string;
  isEnrolled?: boolean;
  progress?: number;
}

