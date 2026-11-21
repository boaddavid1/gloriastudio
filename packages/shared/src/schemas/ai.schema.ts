import { z } from 'zod';

export const AiTutorContextSchema = z.object({
  courseId: z.string().optional(),
  courseTitle: z.string().optional(),
  moduleId: z.string().optional(),
  moduleTitle: z.string().optional(),
  lessonId: z.string().optional(),
  lessonTitle: z.string().optional(),
  lessonText: z.string().max(4000).optional(),
  exerciseInstructions: z.string().max(2000).optional(),
  currentCode: z.string().max(3000).optional(),
});

export const AiChatMessageSchema = z.object({
  role: z.enum(['user', 'assistant']),
  content: z.string().min(1).max(2500),
});

export const AiTutorRequestSchema = z.object({
  message: z.string().min(1, 'Message cannot be empty').max(2000, 'Message cannot exceed 2000 characters'),
  context: AiTutorContextSchema.optional(),
  history: z.array(AiChatMessageSchema).max(10).optional(),
});

export type AiTutorRequest = z.infer<typeof AiTutorRequestSchema>;

export const AiSummarizeRequestSchema = z.object({
  courseId: z.string().optional(),
  lessonId: z.string().optional(),
  content: z.string().min(20, 'Content must be at least 20 characters').max(6000, 'Content cannot exceed 6000 characters'),
  detailLevel: z.enum(['concise', 'comprehensive']).default('concise'),
});

export type AiSummarizeRequest = z.infer<typeof AiSummarizeRequestSchema>;

export const AiPracticeQuestionsRequestSchema = z.object({
  topic: z.string().min(2, 'Topic is required').max(150),
  difficulty: z.enum(['Beginner', 'Intermediate', 'Advanced']).default('Beginner'),
  questionCount: z.coerce.number().int().min(1).max(5).default(3),
  courseId: z.string().optional(),
  lessonId: z.string().optional(),
});

export type AiPracticeQuestionsRequest = z.infer<typeof AiPracticeQuestionsRequestSchema>;

export const AiExplainCodeRequestSchema = z.object({
  code: z.string().min(1, 'Code snippet is required').max(3000, 'Code snippet cannot exceed 3000 characters'),
  language: z.enum(['html', 'css', 'javascript', 'typescript']).default('javascript'),
  userQuestion: z.string().max(500).optional(),
});

export type AiExplainCodeRequest = z.infer<typeof AiExplainCodeRequestSchema>;

export const AiLessonScriptRequestSchema = z.object({
  topic: z.string().min(3).max(150),
  audienceLevel: z.enum(['Beginner', 'Intermediate', 'Advanced']).default('Beginner'),
  learningObjectives: z.array(z.string().min(3).max(200)).min(1).max(6),
  targetDurationMinutes: z.coerce.number().int().min(3).max(60).default(15),
});

export type AiLessonScriptRequest = z.infer<typeof AiLessonScriptRequestSchema>;

export const AiVideoOutlineRequestSchema = z.object({
  title: z.string().min(3).max(150),
  targetDurationMinutes: z.coerce.number().int().min(3).max(60).default(10),
  keyConcepts: z.array(z.string().min(2).max(150)).min(1).max(8),
});

export type AiVideoOutlineRequest = z.infer<typeof AiVideoOutlineRequestSchema>;

export const AiFormatSubtitlesRequestSchema = z.object({
  transcriptText: z.string().min(10, 'Transcript text is required').max(8000, 'Transcript cannot exceed 8000 characters'),
  wordsPerMinute: z.coerce.number().int().min(80).max(250).default(140),
});

export type AiFormatSubtitlesRequest = z.infer<typeof AiFormatSubtitlesRequestSchema>;

export const AiCourseContentRequestSchema = z.object({
  topic: z.string().min(3).max(150),
  targetAudience: z.string().min(3).max(150),
  level: z.enum(['Beginner', 'Intermediate', 'Advanced']).default('Beginner'),
  numberOfModules: z.coerce.number().int().min(1).max(6).default(3),
});

export type AiCourseContentRequest = z.infer<typeof AiCourseContentRequestSchema>;

export const SaveAiDraftRequestSchema = z.object({
  generationType: z.enum([
    'tutor_chat',
    'lesson_summary',
    'practice_questions',
    'code_explanation',
    'lesson_script',
    'video_outline',
    'subtitles',
    'course_content',
  ]),
  title: z.string().min(2).max(255),
  courseId: z.string().optional(),
  lessonId: z.string().optional(),
  promptSummary: z.string().max(500).optional(),
  inputMetadata: z.any().optional(),
  generatedContent: z.any(),
  status: z.enum(['draft', 'saved', 'reviewed', 'published', 'archived']).default('draft'),
});

export type SaveAiDraftRequest = z.infer<typeof SaveAiDraftRequestSchema>;

