export interface StudentAnalytics {
  enrolledCoursesCount: number;
  completedCoursesCount: number;
  averageProgress: number;
  certificatesEarnedCount: number;
  recentActivity: Array<{
    id: number;
    activityType: string;
    courseId?: string | null;
    lessonId?: string | null;
    createdAt: string;
    description: string;
  }>;
  coursesProgress: Array<{
    courseId: string;
    courseTitle: string;
    totalLessons: number;
    completedLessons: number;
    progressPercentage: number;
    isCompleted: boolean;
    lastAccessedLesson?: {
      id: string;
      title: string;
      completedAt: string;
    } | null;
  }>;
  quizPerformance: Array<{
    quizId: number;
    quizTitle: string;
    courseTitle: string;
    attemptsCount: number;
    bestScore: number;
    latestScore: number;
    passed: boolean;
    lastAttemptedAt: string;
  }>;
  activityByDay: Array<{
    day: string;
    activityCount: number;
    lessonsCompleted: number;
  }>;
}

export interface InstructorAnalytics {
  coursesOwnedCount: number;
  totalEnrollmentsCount: number;
  averageCompletionRate: number;
  totalCertificatesIssued: number;
  courses: Array<{
    id: string;
    code?: string;
    title: string;
    slug: string;
    category?: string;
    level?: string;
    status?: string;
    isPublished: boolean;
    totalModules?: number;
    durationHours?: number;
    enrollmentCount: number;
    completionCount: number;
    averageScore: number;
    quizzesCount: number;
    lastEdited?: string;
  }>;
  recentEnrollments: Array<{
    studentName: string;
    courseTitle: string;
    enrolledAt: string;
  }>;
  quizSummaries: Array<{
    quizTitle: string;
    courseTitle: string;
    totalAttempts: number;
    averageScore: number;
    passRate: number;
  }>;
}

export interface AdminAnalytics {
  usersByRole: Record<string, number>;
  totalCourses: number;
  publishedCoursesCount: number;
  draftCoursesCount: number;
  totalEnrollments: number;
  totalCertificatesIssued: number;
  recentActivity: Array<{
    id: number;
    action: string;
    resourceType: string;
    userEmail?: string | null;
    createdAt: string;
  }>;
  operationalHealth: {
    status: 'healthy' | 'degraded' | 'critical';
    databaseUptimeSeconds: number;
    activeConnections: number;
    errorCountLast24h: number;
    recentErrors: Array<{
      id: number;
      level: string;
      category: string;
      message: string;
      createdAt: string;
    }>;
  };
}

