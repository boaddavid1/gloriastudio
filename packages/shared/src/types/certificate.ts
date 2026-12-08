export interface CertificateCriteriaMet {
  totalLessons: number;
  completedLessons: number;
  totalQuizzes: number;
  passedQuizzes: number;
  completionPercentage: number;
  averagePerformanceScore?: number;
  isPerformanceEligible?: boolean;
}

export interface Certificate {
  id: number;
  certificateCode: string;
  userId: number;
  courseId: string;
  studentName: string;
  courseTitle: string;
  instructorName?: string | null;
  issuingOrganization: string;
  status: 'active' | 'revoked';
  revocationReason?: string | null;
  issuedAt: string;
  revokedAt?: string | null;
  completionCriteriaMet?: CertificateCriteriaMet | null;
}

export interface VerifiedCourseModuleSummary {
  id: string;
  moduleOrder: number;
  title: string;
  durationHours: number;
  description?: string;
}

export interface VerifiedCourseInfo {
  id: string;
  code: string;
  title: string;
  tagline?: string;
  category?: string;
  level?: string;
  durationHours?: number;
  weeklyCommitmentHours?: number;
  totalModules?: number;
  overview?: string;
  learningOutcomes?: string[];
  prerequisites?: string[];
  instructorName?: string | null;
  instructorTitle?: string | null;
  instructorOrg?: string | null;
  modules?: VerifiedCourseModuleSummary[];
}

export interface PublicCertificateVerification {
  isValid: boolean;
  certificateCode: string;
  studentDisplayName: string;
  courseTitle: string;
  issuedAt: string;
  completedAt?: string | null;
  enrolledAt?: string | null;
  issuingOrganization: string;
  instructorName?: string | null;
  status: 'active' | 'revoked';
  completionCriteriaMet?: CertificateCriteriaMet | null;
  course?: VerifiedCourseInfo | null;
}

