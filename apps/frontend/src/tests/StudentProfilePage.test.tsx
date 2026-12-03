import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { UserRole } from '@elearning/shared';
import { AuthContext } from '../context/AuthContext';
import { ProfilePage } from '../pages/ProfilePage';
import { EnrollmentService } from '../services/enrollmentService';
import { analyticsService } from '../services/analyticsService';
import { certificateService } from '../services/certificateService';
import { aiService } from '../services/aiService';

describe('Student Learner: My Profile & Achievements', () => {
  const mockStudentAuth = {
    user: {
      id: 24,
      email: 'kwame@mediavanguard.org',
      fullName: 'Kwame Boateng',
      role: UserRole.STUDENT,
      accountStatus: 'active' as const,
      createdAt: '2026-06-10T00:00:00.000Z',
      updatedAt: '2026-12-01T00:00:00.000Z',
    },
    role: UserRole.STUDENT,
    isAuthenticated: true,
    isLoading: false,
    login: vi.fn(),
    register: vi.fn(),
    logout: vi.fn(),
    refreshSession: vi.fn(),
  };

  beforeEach(() => {
    vi.restoreAllMocks();
    localStorage.clear();

    vi.spyOn(aiService, 'getUsage').mockResolvedValue({
      dailyLimit: 50,
      requestsUsedToday: 8,
      remainingRequests: 42,
      resetsAt: '2026-12-03T00:00:00.000Z',
    } as any);

    vi.spyOn(EnrollmentService, 'getMyEnrollments').mockResolvedValue([
      {
        id: 1,
        userId: 24,
        courseId: 'mv-ds-101',
        courseTitle: 'Distributed Cloud Engineering',
        courseCode: 'DCE101',
        instructorName: 'Dr. Mensah',
        status: 'completed',
        progressPercent: 100,
        enrolledAt: '2026-09-01T00:00:00.000Z',
      },
      {
        id: 2,
        userId: 24,
        courseId: 'mv-ai-202',
        courseTitle: 'Applied Gemini Pipelines',
        courseCode: 'AGP202',
        instructorName: 'Prof. Boateng',
        status: 'active',
        progressPercent: 60,
        enrolledAt: '2026-10-15T00:00:00.000Z',
      },
    ]);

    vi.spyOn(analyticsService, 'getStudentAnalytics').mockResolvedValue({
      enrolledCoursesCount: 2,
      completedCoursesCount: 1,
      averageProgress: 80,
      certificatesEarnedCount: 1,
      recentActivity: [
        {
          id: 10,
          activityType: 'quiz_passed',
          courseId: 'mv-ds-101',
          lessonId: 'les-final',
          createdAt: '2026-12-01T12:00:00.000Z',
          description: 'Passed Final Assessment in Distributed Cloud Engineering with 94%',
        },
      ],
      coursesProgress: [
        {
          courseId: 'mv-ds-101',
          courseTitle: 'Distributed Cloud Engineering',
          totalLessons: 6,
          completedLessons: 6,
          progressPercentage: 100,
          isCompleted: true,
        },
        {
          courseId: 'mv-ai-202',
          courseTitle: 'Applied Gemini Pipelines',
          totalLessons: 5,
          completedLessons: 3,
          progressPercentage: 60,
          isCompleted: false,
        },
      ],
      quizPerformance: [
        {
          quizId: 101,
          quizTitle: 'Consensus & Replication Exam',
          courseTitle: 'Distributed Cloud Engineering',
          attemptsCount: 1,
          bestScore: 94,
          latestScore: 94,
          passed: true,
          lastAttemptedAt: '2026-12-01T12:00:00.000Z',
        },
      ],
      activityByDay: [
        { day: '2026-11-29', activityCount: 2, lessonsCompleted: 2 },
        { day: '2026-11-30', activityCount: 3, lessonsCompleted: 3 },
        { day: '2026-12-01', activityCount: 4, lessonsCompleted: 4 },
      ],
    });

    vi.spyOn(certificateService, 'getMyCertificates').mockResolvedValue([
      {
        id: 1,
        certificateCode: 'MV-CERT-8821',
        userId: 24,
        courseId: 'mv-ds-101',
        studentName: 'Kwame Boateng',
        courseTitle: 'Distributed Cloud Engineering',
        instructorName: 'Dr. Mensah',
        issuingOrganization: 'Media Vanguard',
        status: 'active',
        issuedAt: '2026-12-01T12:00:00.000Z',
        completionCriteriaMet: {
          totalLessons: 6,
          completedLessons: 6,
          totalQuizzes: 1,
          passedQuizzes: 1,
          completionPercentage: 100,
          averagePerformanceScore: 94,
          isPerformanceEligible: true,
        },
      },
    ]);
  });

  it('renders live student telemetry, course readiness, quiz records, and unlocked achievements', async () => {
    render(
      <MemoryRouter initialEntries={['/profile']}>
        <AuthContext.Provider value={mockStudentAuth}>
          <ProfilePage />
        </AuthContext.Provider>
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getAllByText('Kwame Boateng').length).toBeGreaterThan(0);
      expect(screen.getByText(/LEARNER ID: MV-STD-24/i)).toBeInTheDocument();
      expect(screen.getByText('2 Courses')).toBeInTheDocument();
      expect(screen.getByText('1 Credential')).toBeInTheDocument();
      expect(screen.getByText('9 Lessons')).toBeInTheDocument();
      expect(screen.getAllByText('1900 XP').length).toBeGreaterThan(0);
    });

    expect(screen.getByText('Course Progress & Certificate Readiness')).toBeInTheDocument();
    expect(screen.getByText('Assessment & Quiz Record')).toBeInTheDocument();
    expect(screen.getByText('Consensus & Replication Exam')).toBeInTheDocument();
    expect(screen.getByText('My Achievements & Verified Honors')).toBeInTheDocument();
    expect(screen.getByText('Honors Distinction (90%+)')).toBeInTheDocument();
    expect(screen.getByText('Consistent Study Streak')).toBeInTheDocument();
    expect(screen.getByText('Applied Gemini Pipelines Certificate')).toBeInTheDocument();
  });

  it('allows opening earned CertificateModal and editing learner bio inline', async () => {
    render(
      <MemoryRouter initialEntries={['/student/profile']}>
        <AuthContext.Provider value={mockStudentAuth}>
          <ProfilePage />
        </AuthContext.Provider>
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getAllByRole('button', { name: /View Certificate/i }).length).toBeGreaterThan(0);
    });

    // Open CertificateModal from Achievements card
    fireEvent.click(screen.getAllByRole('button', { name: /View Certificate/i })[0]);
    await waitFor(() => {
      expect(screen.getAllByText('MV-CERT-8821').length).toBeGreaterThan(0);
      expect(screen.getByRole('button', { name: /Print or save as PDF/i })).toBeInTheDocument();
    });

    // Close modal
    fireEvent.click(screen.getByLabelText(/Close modal/i));

    // Filter to In Progress
    fireEvent.click(screen.getByRole('button', { name: /In Progress \(1\)/i }));
    expect(screen.getByText('Applied Gemini Pipelines Certificate')).toBeInTheDocument();
    expect(screen.queryByText('Honors Distinction (90%+)')).not.toBeInTheDocument();

    // Edit inline learner headline
    fireEvent.click(screen.getByRole('button', { name: /Edit Profile/i }));
    const headlineInput = screen.getByDisplayValue(/Full-Stack & Applied AI Scholar/i);
    fireEvent.change(headlineInput, { target: { value: 'Distributed Systems Fellow' } });
    fireEvent.click(screen.getByRole('button', { name: /Save Profile/i }));

    expect(screen.getByText('Distributed Systems Fellow')).toBeInTheDocument();
  });
});
