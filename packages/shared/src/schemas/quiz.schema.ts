import { z } from 'zod';

export const SubmitQuizRequestSchema = z.object({
  quizId: z.number().int().positive(),
  answers: z.record(z.string(), z.number().int().positive()), // { [questionIdString]: selectedOptionId }
});

export type SubmitQuizRequest = z.infer<typeof SubmitQuizRequestSchema>;

export const CreateQuizQuestionSchema = z.object({
  questionText: z.string().min(5),
  questionType: z.enum(['single_choice', 'multiple_choice']).default('single_choice'),
  displayOrder: z.number().int().positive().default(1),
  explanation: z.string().optional(),
  options: z.array(
    z.object({
      optionText: z.string().min(1),
      isCorrect: z.boolean().default(false),
      displayOrder: z.number().int().positive().default(1),
    })
  ).min(2),
});

export const CreateQuizRequestSchema = z.object({
  lessonId: z.string().min(1),
  title: z.string().min(3).max(255),
  instructions: z.string().min(10),
  passingScore: z.number().int().min(1).max(100).default(70),
  questions: z.array(CreateQuizQuestionSchema).min(1),
});

export type CreateQuizRequest = z.infer<typeof CreateQuizRequestSchema>;

