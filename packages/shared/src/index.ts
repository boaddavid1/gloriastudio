export {
  UserRole,
  Permission,
  ROLE_PERMISSIONS,
  hasRolePermission,
} from './types/roles';
export type {
  HealthResponse,
  ReadinessResponse,
  ReadinessStatus,
} from './types/health';
export type {
  ApiSuccessResponse,
  ApiErrorDetail,
  ApiErrorResponse,
} from './types/api';
export type {
  UserProfile,
  AccountStatus,
  AuthProvider,
  AuthProvidersStatus,
  AuthTokens,
  AuthSessionResponse,
} from './types/user';

export type {
  Category,
  CourseLevel,
  CourseStatus,
  CourseSummary,
  CourseDetail,
  CourseModuleDetail,
  CourseLessonSummary,
} from './types/course';

export type {
  LessonDetail,
  LessonProgressRecord,
  CourseProgressDetail,
} from './types/lesson';

export type {
  CodeExercise,
  ExerciseSubmission,
} from './types/playground';

export type {
  VideoSubtitleTrack,
  MarkerType,
  VideoMarker,
  VideoMarkerQuestionPayload,
  WebVttCue,
} from './types/video';

export type {
  QuizDifficultyLevel,
  QuizOption,
  QuizQuestion,
  QuizSummary,
  QuizDetail,
  QuizQuestionResult,
  QuizAttemptResult,
} from './types/quiz';
export {
  normalizeQuizDifficultyLevel,
  parseQuizQuestionMetadata,
  formatQuizQuestionWithMetadata,
} from './types/quiz';

export type {
  CertificateCriteriaMet,
  Certificate,
  VerifiedCourseModuleSummary,
  VerifiedCourseInfo,
  PublicCertificateVerification,
} from './types/certificate';

export type {
  StudentAnalytics,
  InstructorAnalytics,
  AdminAnalytics,
} from './types/analytics';

export type {
  AiGenerationType,
  AiDraftStatus,
  AiChatMessage,
  AiTutorContext,
  AiTutorResponse,
  AiLessonSummary,
  AiPracticeQuestion,
  AiPracticeQuestionSet,
  AiCodeExplanation,
  AiLessonScript,
  AiVideoOutline,
  AiSubtitleCue,
  AiSubtitleResult,
  AiCourseContentProposal,
  AiSavedDraft,
  AiUsageSummary,
} from './types/ai';

export {
  HealthResponseSchema,
  ReadinessResponseSchema,
} from './schemas/health.schema';
export {
  RegisterRequestSchema,
  LoginRequestSchema,
  GoogleCredentialRequestSchema,
  ForgotPasswordRequestSchema,
  ResetPasswordRequestSchema,
} from './schemas/auth.schema';
export type {
  RegisterRequest,
  LoginRequest,
  GoogleCredentialRequest,
  ForgotPasswordRequest,
  ResetPasswordRequest,
} from './schemas/auth.schema';
export {
  CourseFilterQuerySchema,
  CreateCourseRequestSchema,
  UpdateCourseRequestSchema,
  EnrollCourseRequestSchema,
  CreateModuleRequestSchema,
  UpdateModuleRequestSchema,
  GenerateAiQuizRequestSchema,
} from './schemas/course.schema';
export type {
  CourseFilterQuery,
  CreateCourseRequest,
  UpdateCourseRequest,
  EnrollCourseRequest,
  CreateModuleRequest,
  UpdateModuleRequest,
  GenerateAiQuizRequest,
} from './schemas/course.schema';
export {
  CompleteLessonRequestSchema,
  CreateLessonRequestSchema,
} from './schemas/lesson.schema';
export type {
  CompleteLessonRequest,
  CreateLessonRequest,
} from './schemas/lesson.schema';
export {
  SubmitQuizRequestSchema,
  CreateQuizRequestSchema,
  CreateQuizQuestionSchema,
} from './schemas/quiz.schema';
export type {
  SubmitQuizRequest,
  CreateQuizRequest,
} from './schemas/quiz.schema';
export {
  SaveExerciseSubmissionSchema,
} from './schemas/playground.schema';
export type {
  SaveExerciseSubmissionRequest,
} from './schemas/playground.schema';

export {
  AiTutorContextSchema,
  AiChatMessageSchema,
  AiTutorRequestSchema,
  AiSummarizeRequestSchema,
  AiPracticeQuestionsRequestSchema,
  AiExplainCodeRequestSchema,
  AiLessonScriptRequestSchema,
  AiVideoOutlineRequestSchema,
  AiFormatSubtitlesRequestSchema,
  AiCourseContentRequestSchema,
  SaveAiDraftRequestSchema,
} from './schemas/ai.schema';
export type {
  AiTutorRequest,
  AiSummarizeRequest,
  AiPracticeQuestionsRequest,
  AiExplainCodeRequest,
  AiLessonScriptRequest,
  AiVideoOutlineRequest,
  AiFormatSubtitlesRequest,
  AiCourseContentRequest,
  SaveAiDraftRequest,
} from './schemas/ai.schema';

export type {
  NotificationCategory,
  NotificationDTO,
  CreateNotificationPayload,
  NotificationListResponse,
  NotificationUnreadCountResponse,
  NotificationFilterParams,
} from './types/notification';

export type {
  FileCategory,
  MediaUploadDTO,
  UploadFileResponse,
  UploadListFilter,
} from './types/upload';


