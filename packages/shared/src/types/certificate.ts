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

export interface PublicCertificateVerification {
  isValid: boolean;
  certificateCode: string;
  studentDisplayName: string;
  courseTitle: string;
  issuedAt: string;
  issuingOrganization: string;
  instructorName?: string | null;
  status: 'active' | 'revoked';
}

