import { z } from 'zod';

export const CourseFilterQuerySchema = z.object({
  category: z.string().optional(),
  level: z.enum(['Beginner', 'Intermediate', 'Advanced']).optional(),
  status: z.enum(['draft', 'published', 'archived']).optional(),
  search: z.string().optional(),
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(20),
});

export type CourseFilterQuery = z.input<typeof CourseFilterQuerySchema>;

export const CreateCourseRequestSchema = z.object({
  code: z.string().min(1, 'Course code is required').max(30),
  title: z.string().min(2, 'Course title must be at least 2 characters').max(255),
  slug: z.string().min(2).max(150).optional(),
  tagline: z.string().min(3, 'Tagline must be at least 3 characters').max(500),
  category: z.string().min(2).max(100),
  level: z.enum(['Beginner', 'Intermediate', 'Advanced']).default('Beginner'),
  durationHours: z.coerce.number().int().positive().default(24),
  weeklyCommitmentHours: z.coerce.number().int().positive().default(4),
  overview: z.string().min(5, 'Overview must be at least 5 characters'),
  learningOutcomes: z
    .array(z.string())
    .optional()
    .default([])
    .transform((val) => (val && val.length > 0 ? val : ['Understand key concepts and practical implementations'])),
  prerequisites: z.array(z.string()).default([]),
  bannerGradient: z.string().default('from-blue-900 via-surface-900 to-indigo-950'),
  thumbnailUrl: z.string().max(1000).optional().nullable(),
  featured: z.boolean().default(false),
  status: z.enum(['draft', 'published', 'archived']).default('draft'),
});

export type CreateCourseRequest = z.infer<typeof CreateCourseRequestSchema>;

export const UpdateCourseRequestSchema = CreateCourseRequestSchema.partial();
export type UpdateCourseRequest = z.infer<typeof UpdateCourseRequestSchema>;

export const EnrollCourseRequestSchema = z.object({
  courseId: z.string().min(1),
});

export type EnrollCourseRequest = z.infer<typeof EnrollCourseRequestSchema>;

export const CreateModuleRequestSchema = z.object({
  title: z.string().min(2, 'Module title is required').max(255),
  description: z.string().min(5, 'Description must be at least 5 characters'),
  durationHours: z.coerce.number().int().positive().default(6),
  moduleOrder: z.coerce.number().int().positive().optional(),
  labProject: z.string().max(500).optional(),
  videoUrl: z.string().max(1000).optional().nullable(),
  documentUrl: z.string().max(1000).optional().nullable(),
  documentName: z.string().max(255).optional().nullable(),
  transcript: z.string().optional().nullable(),
  lectureNotes: z.string().optional().nullable(),
  vttContent: z.string().optional().nullable(),
  isFinalModule: z.boolean().default(false),
});

export type CreateModuleRequest = z.infer<typeof CreateModuleRequestSchema>;

export const UpdateModuleRequestSchema = CreateModuleRequestSchema.partial();
export type UpdateModuleRequest = z.infer<typeof UpdateModuleRequestSchema>;

export const GenerateAiQuizRequestSchema = z.object({
  isFinalModule: z.boolean().default(false),
  questionCount: z.coerce.number().int().min(5).max(30).optional(),
  topicContext: z.string().optional(),
});

export type GenerateAiQuizRequest = z.infer<typeof GenerateAiQuizRequestSchema>;
