import { CodeExercise } from './playground';
import { VideoSubtitleTrack, VideoMarker } from './video';
import { QuizSummary } from './quiz';

export interface LessonDetail {
  id: string;
  moduleId: string;
  courseId: string;
  courseTitle: string;
  moduleTitle: string;
  lessonOrder: number;
  title: string;
  slug?: string;
  description?: string;
  durationMinutes: number;
  type: 'video' | 'reading' | 'lab' | 'quiz';
  videoUrl?: string;
  documentUrl?: string;
  documentName?: string;
  documentContent?: string;
  labProject?: string;
  content?: string;
  isPublished: boolean;
  isCompleted: boolean;
  previousLessonId?: string;
  nextLessonId?: string;
  exercise?: CodeExercise;
  subtitles?: VideoSubtitleTrack[];
  markers?: VideoMarker[];
  quiz?: QuizSummary;
}

export interface LessonProgressRecord {
  id: number;
  userId: number;
  courseId: string;
  lessonId: string;
  isCompleted: boolean;
  completedAt: string;
}

export interface CourseProgressDetail {
  courseId: string;
  totalLessons: number;
  completedLessonsCount: number;
  progressPercentage: number;
  completedLessonIds: string[];
  lastAccessedLessonId?: string;
}

