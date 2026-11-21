import { z } from 'zod';

export const SaveExerciseSubmissionSchema = z.object({
  exerciseId: z.number().int().positive(),
  submittedHtml: z.string().max(100000),
  submittedCss: z.string().max(100000),
  submittedJs: z.string().max(100000),
  status: z.enum(['draft', 'submitted', 'passed']).default('submitted'),
});

export type SaveExerciseSubmissionRequest = z.infer<typeof SaveExerciseSubmissionSchema>;

