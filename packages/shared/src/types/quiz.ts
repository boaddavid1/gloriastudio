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

