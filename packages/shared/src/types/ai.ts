export type AiGenerationType =
  | 'tutor_chat'
  | 'lesson_summary'
  | 'practice_questions'
  | 'code_explanation'
  | 'lesson_script'
  | 'video_outline'
  | 'subtitles'
  | 'course_content';

export type AiDraftStatus = 'draft' | 'saved' | 'reviewed' | 'published' | 'archived';

export interface AiChatMessage {
  role: 'user' | 'assistant' | 'system';
  content: string;
  timestamp?: string;
}

export interface AiTutorContext {
  courseId?: string;
  courseTitle?: string;
  moduleId?: string;
  moduleTitle?: string;
  lessonId?: string;
  lessonTitle?: string;
  lessonText?: string;
  exerciseInstructions?: string;
  currentCode?: string;
}

export interface AiTutorResponse {
  reply: string;
  suggestions?: string[];
  provider: string;
  model: string;
  isLessonContextAware: boolean;
}

export interface AiLessonSummary {
  summary: string;
  keyTakeaways: string[];
  glossary: Array<{ term: string; definition: string }>;
  revisionNotes: string[];
  detailLevel: 'concise' | 'comprehensive';
}

export interface AiPracticeQuestion {
  id: string;
  questionText: string;
  questionType: 'single_choice' | 'multiple_choice' | 'short_answer';
  options?: string[];
  correctOptionIndex?: number;
  explanation: string;
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
}

export interface AiPracticeQuestionSet {
  topic: string;
  difficulty: string;
  questions: AiPracticeQuestion[];
  isAiGenerated: true;
}

export interface AiCodeExplanation {
  overview: string;
  lineByLineAnalysis: Array<{ lineRange: string; explanation: string }>;
  potentialIssues: Array<{ issue: string; severity: 'low' | 'medium' | 'high'; suggestion: string }>;
  accessibilityAndBestPractices: string[];
  suggestedImprovements: string;
}

export interface AiLessonScript {
  topic: string;
  targetDurationMinutes: number;
  audienceLevel: string;
  introduction: string;
  sections: Array<{
    heading: string;
    durationMinutes: number;
    talkingPoints: string[];
    visualCue?: string;
  }>;
  practicalDemonstration: string;
  recap: string;
  assessmentPrompts: string[];
}

export interface AiVideoOutline {
  title: string;
  estimatedDurationMinutes: number;
  timeline: Array<{
    timestampRange: string;
    sectionTitle: string;
    visualFocus: string;
    suggestedCheckpoint?: {
      type: 'quiz' | 'reflection' | 'demonstration';
      prompt: string;
    };
  }>;
}

export interface AiSubtitleCue {
  cueNumber: number;
  startTime: string;
  endTime: string;
  text: string;
}

export interface AiSubtitleResult {
  vttContent: string;
  cues: AiSubtitleCue[];
  wordCount: number;
}

export interface AiCourseContentProposal {
  suggestedTitles: string[];
  description: string;
  learningOutcomes: string[];
  moduleOutcomes: Array<{
    moduleTitle: string;
    lessons: Array<{
      title: string;
      description: string;
      type: 'video' | 'reading' | 'lab' | 'quiz';
    }>;
  }>;
}

export interface AiSavedDraft {
  id: number;
  userId: number;
  generationType: AiGenerationType;
  courseId?: string | null;
  lessonId?: string | null;
  title: string;
  promptSummary?: string | null;
  inputMetadata?: any;
  generatedContent: any;
  provider: string;
  model?: string | null;
  status: AiDraftStatus;
  createdAt: string;
  updatedAt: string;
}

export interface AiUsageSummary {
  dailyLimit: number;
  requestsUsedToday: number;
  remainingRequests: number;
  resetTimeUtc: string;
}

