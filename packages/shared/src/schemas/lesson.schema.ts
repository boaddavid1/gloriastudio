import { z } from 'zod';

export const CompleteLessonRequestSchema = z.object({
  courseId: z.string().min(1),
  lessonId: z.string().min(1),
});

export type CompleteLessonRequest = z.infer<typeof CompleteLessonRequestSchema>;

export const CreateLessonRequestSchema = z.object({
  moduleId: z.string().min(1),
  lessonOrder: z.number().int().positive(),
  title: z.string().min(3).max(255),
  slug: z.string().min(2).max(150).optional(),
  durationMinutes: z.number().int().positive().default(30),
  type: z.enum(['video', 'reading', 'lab', 'quiz']).default('reading'),
  description: z.string().optional(),
  videoUrl: z.string().url().optional(),
  content: z.string().optional(),
  isPublished: z.boolean().default(true),
});

export type CreateLessonRequest = z.infer<typeof CreateLessonRequestSchema>;

