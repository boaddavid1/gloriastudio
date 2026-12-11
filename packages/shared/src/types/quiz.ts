export type QuizDifficultyLevel = 'Beginner' | 'Intermediate' | 'Advanced';

export interface QuizOption {
  id: number;
  questionId: number;
  optionText: string;
  displayOrder: number;
  // isCorrect is omitted from student payload for security
}

export interface QuizQuestion {
  id: number;
  quizId: number;
  questionText: string;
  questionType: 'single_choice' | 'multiple_choice';
  displayOrder: number;
  options: QuizOption[];
  explanation?: string; // Revealed only post-submission
  difficultyLevel?: QuizDifficultyLevel;
  moduleTitle?: string;
}

export interface QuizSummary {
  id: number;
  lessonId: string;
  title: string;
  instructions: string;
  passingScore: number;
  totalQuestions: number;
}

export interface QuizDetail extends QuizSummary {
  questions: QuizQuestion[];
  latestAttempt?: QuizAttemptResult;
}

export interface QuizQuestionResult {
  questionId: number;
  selectedOptionId: number;
  correctOptionId: number;
  isCorrect: boolean;
  explanation?: string;
}

export interface QuizAttemptResult {
  attemptId: number;
  quizId: number;
  score: number;
  passed: boolean;
  passingScore: number;
  totalQuestions: number;
  correctCount: number;
  completedAt: string;
  results: QuizQuestionResult[];
}

export function normalizeQuizDifficultyLevel(raw?: string | null): QuizDifficultyLevel | undefined {
  if (!raw) return undefined;
  const normalized = String(raw).trim().toLowerCase();
  if (normalized === 'beginner' || normalized === 'basic' || normalized === 'foundational') {
    return 'Beginner';
  }
  if (
    normalized === 'intermediate' ||
    normalized === 'immediate' ||
    normalized === 'medium' ||
    normalized === 'applied'
  ) {
    return 'Intermediate';
  }
  if (normalized === 'advanced' || normalized === 'expert' || normalized === 'hard') {
    return 'Advanced';
  }
  return undefined;
}

export function parseQuizQuestionMetadata(rawText: string): {
  questionText: string;
  difficultyLevel?: QuizDifficultyLevel;
  moduleTitle?: string;
} {
  let text = String(rawText || '').trim();
  let difficultyLevel: QuizDifficultyLevel | undefined;
  let moduleTitle: string | undefined;

  const metaMatch = text.match(/^\[Level:\s*([^|\]]+?)(?:\s*\|\s*Module:\s*([^\]]+?))?\]\s*/i);
  if (metaMatch) {
    difficultyLevel = normalizeQuizDifficultyLevel(metaMatch[1]);
    moduleTitle = metaMatch[2]?.trim() || undefined;
    text = text.slice(metaMatch[0].length).trim();
  }

  text = text
    .replace(/^\[Final Exam Q\d+\]\s*(?:Regarding\s+.+?\s+principles:\s*)?/i, '')
    .replace(/^\[Module Question \d+\]\s*/i, '')
    .trim();

  return {
    questionText: text,
    difficultyLevel,
    moduleTitle,
  };
}

export function formatQuizQuestionWithMetadata(
  questionText: string,
  difficultyLevel?: QuizDifficultyLevel,
  moduleTitle?: string
): string {
  const { questionText: cleanText } = parseQuizQuestionMetadata(questionText);
  if (!difficultyLevel && !moduleTitle) {
    return cleanText;
  }
  const parts: string[] = [];
  if (difficultyLevel) {
    parts.push(`Level: ${difficultyLevel}`);
  }
  if (moduleTitle) {
    const safeModule = moduleTitle.replace(/[|\[\]]/g, '').trim();
    if (safeModule) {
      parts.push(`Module: ${safeModule}`);
    }
  }
  return parts.length > 0 ? `[${parts.join(' | ')}] ${cleanText}` : cleanText;
}
