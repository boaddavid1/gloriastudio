import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { BrowserRouter, MemoryRouter } from 'react-router-dom';
import { AuthProvider } from '../context/AuthContext';
import { StudentDashboardPage } from '../pages/student/StudentDashboardPage';
import { InstructorDashboardPage } from '../pages/instructor/InstructorDashboardPage';
import { certificateService } from '../services/certificateService';
import { EnrollmentService } from '../services/enrollmentService';
import { analyticsService } from '../services/analyticsService';
import { CourseService } from '../services/courseService';
import { CertificateSvg } from '../components/certificate/CertificateSvg';
import { UserRole } from '@elearning/shared';
import {
  getCourseDetailPath,
  getCoursesCatalogPath,
  getLessonLearnPath,
  getNotificationsPath,
  getPlaygroundPath,
  getProfilePath,
  getVerifyCertificatePath,
  toStudentPortalUrl,
} from '../utils/portalPaths';

describe('Dashboards', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  describe('StudentDashboardPage', () => {
    it('renders learner greeting, progress indicators, and active course', () => {
      render(
        <BrowserRouter>
          <AuthProvider>
            <StudentDashboardPage />
          </AuthProvider>
        </BrowserRouter>
      );

      expect(screen.getByText(/Welcome back, Amara/i)).toBeInTheDocument();
      expect(screen.getByText('Continue Learning')).toBeInTheDocument();
      expect(screen.getByText('My Enrolled Programmes')).toBeInTheDocument();
      expect(screen.getByText('Total Study Hours')).toBeInTheDocument();
      expect(screen.getByText('34.5 hrs')).toBeInTheDocument();
    });

    it('opens AI Tutor drawer when clicking AI Tutor', () => {
      render(
        <BrowserRouter>
          <AuthProvider>
            <StudentDashboardPage />
          </AuthProvider>
        </BrowserRouter>
      );

      const aiTutorBtn = screen.getAllByRole('button', { name: /AI Tutor/i })[0];
      fireEvent.click(aiTutorBtn);

      expect(screen.getByRole('heading', { name: /Vanguard Studio AI Tutor/i })).toBeInTheDocument();
      expect(screen.getByLabelText(/Close AI Tutor panel/i)).toBeInTheDocument();
    });

    it('auto-claims and displays certificate modal when navigated with ?view=certificates&courseId=...&claim=1', async () => {
      vi.spyOn(EnrollmentService, 'getMyEnrollments').mockResolvedValue([
        {
          id: 1,
          userId: 1,
          courseId: 'cert-101',
          courseTitle: 'AI Systems Mastery',
          courseCode: 'CERT101',
          instructorName: 'Dr. Owusu',
          status: 'completed',
          progressPercent: 100,
          enrolledAt: new Date().toISOString(),
        } as any,
      ]);
      vi.spyOn(CourseService, 'getCourses').mockResolvedValue({ courses: [], total: 0 });
      vi.spyOn(analyticsService, 'getStudentAnalytics').mockResolvedValue({
        totalStudyHours: 12,
        currentStreak: 3,
        lessonsCompleted: 4,
        overallAccuracy: 95,
        averageQuizScore: 95,
        passedQuizzesCount: 1,
        weeklyHours: [],
      } as any);
      vi.spyOn(certificateService, 'getMyCertificates').mockResolvedValue([]);
      const claimSpy = vi.spyOn(certificateService, 'claimCertificate').mockResolvedValue({
        id: 'cert-rec-1',
        userId: 1,
        studentName: 'Amara Okafor',
        courseId: 'cert-101',
        courseTitle: 'AI Systems Mastery',
        certificateCode: 'CERT-VANGUARD-2026',
        instructorName: 'Dr. Owusu',
        issuingOrganization: 'Media Vanguard Studio',
        issuedAt: '2026-12-02T00:00:00.000Z',
        completionPercentage: 100,
      } as any);

      render(
        <MemoryRouter initialEntries={['/student/dashboard?view=certificates&courseId=cert-101&claim=1']}>
          <AuthProvider>
            <StudentDashboardPage />
          </AuthProvider>
        </MemoryRouter>
      );

      await waitFor(() => {
        expect(claimSpy).toHaveBeenCalledWith('cert-101');
        expect(screen.getByRole('button', { name: /Print or save as PDF/i })).toBeInTheDocument();
        expect(screen.getAllByText(/CERT-VANGUARD-2026/i).length).toBeGreaterThan(0);
      });
    });

    it('unwraps claimCertificate and getMyCertificates API payloads without returning undefined', async () => {
      const certPayload = {
        id: 12,
        userId: 1,
        studentName: 'Amara Okafor',
        courseId: 'ghm',
        courseTitle: 'Distributed Systems',
        certificateCode: 'VANGUARD-2026-GHM',
        instructorName: 'Dr. Owusu',
        issuingOrganization: 'Media Vanguard Studio',
        issuedAt: '2026-12-03T00:00:00.000Z',
        status: 'active',
      };

      const fetchSpy = vi
        .spyOn(globalThis, 'fetch')
        .mockResolvedValueOnce(
          new Response(JSON.stringify({ success: true, data: certPayload }), {
            status: 201,
            headers: { 'content-type': 'application/json' },
          })
        )
        .mockResolvedValueOnce(
          new Response(JSON.stringify({ success: true, data: [certPayload] }), {
            status: 200,
            headers: { 'content-type': 'application/json' },
          })
        );

      const claimed = await certificateService.claimCertificate('ghm');
      expect(claimed.issuedAt).toBe('2026-12-03T00:00:00.000Z');
      expect(claimed.certificateCode).toBe('VANGUARD-2026-GHM');

      const mine = await certificateService.getMyCertificates();
      expect(mine).toHaveLength(1);
      expect(mine[0].issuedAt).toBe('2026-12-03T00:00:00.000Z');
      fetchSpy.mockRestore();
    });

    it('keeps all student portal navigation paths scoped under /student/', () => {
      expect(getCoursesCatalogPath(UserRole.STUDENT)).toBe('/student/courses');
      expect(getCourseDetailPath('ghm', UserRole.STUDENT)).toBe('/student/courses/ghm');
      expect(getLessonLearnPath('les-1', 'ghm', UserRole.STUDENT, '', '?tab=quiz')).toBe(
        '/student/courses/ghm/learn/les-1?tab=quiz'
      );
      expect(getLessonLearnPath('les-1', null, UserRole.STUDENT)).toBe('/student/lesson/les-1');
      expect(getPlaygroundPath(UserRole.STUDENT)).toBe('/student/playground');
      expect(getProfilePath(UserRole.STUDENT)).toBe('/student/profile');
      expect(getNotificationsPath(UserRole.STUDENT)).toBe('/student/notifications');
      expect(getVerifyCertificatePath('VANGUARD-1', UserRole.STUDENT)).toBe('/student/verify/VANGUARD-1');
      expect(toStudentPortalUrl('/courses/ghm/learn/les-1', UserRole.STUDENT)).toBe(
        '/student/courses/ghm/learn/les-1'
      );
      expect(toStudentPortalUrl('/courses/ghm', UserRole.INSTRUCTOR)).toBe('/courses/ghm');
    });

    it('renders certificates view safely when backend enrollments return title and progressPercentage', async () => {
      vi.spyOn(EnrollmentService, 'getMyEnrollments').mockResolvedValue([
        {
          enrollmentId: 5,
          courseId: 'ghm',
          courseCode: 'GHM101',
          title: 'Global Health Metrics',
          progressPercentage: 92,
          status: 'active',
          enrolledAt: '2026-12-01T00:00:00.000Z',
        },
      ]);
      vi.spyOn(CourseService, 'getCourses').mockResolvedValue({ courses: [], total: 0 });
      vi.spyOn(analyticsService, 'getStudentAnalytics').mockResolvedValue({
        totalStudyHours: 8,
        currentStreak: 2,
        lessonsCompleted: 5,
        overallAccuracy: 92,
        averageQuizScore: 92,
        passedQuizzesCount: 2,
        weeklyHours: [],
      } as any);
      vi.spyOn(certificateService, 'getMyCertificates').mockResolvedValue([]);

      render(
        <MemoryRouter initialEntries={['/student/dashboard?view=certificates']}>
          <AuthProvider>
            <StudentDashboardPage />
          </AuthProvider>
        </MemoryRouter>
      );

      await waitFor(() => {
        expect(screen.getByText('Global Health Metrics')).toBeInTheDocument();
        expect(screen.getByText(/Claim 80%\+ Certificate/i)).toBeInTheDocument();
      });
    });

    it('marks 100% courses as Completed instead of Resume lesson and renders platform logo on certificate', async () => {
      vi.spyOn(EnrollmentService, 'getMyEnrollments').mockResolvedValue([
        {
          enrollmentId: 9,
          courseId: 'ghm',
          courseCode: 'GHM101',
          title: 'Global Health Metrics',
          progressPercentage: 100,
          status: 'completed',
          enrolledAt: '2026-12-01T00:00:00.000Z',
        },
      ]);
      vi.spyOn(CourseService, 'getCourses').mockResolvedValue({ courses: [], total: 0 });
      vi.spyOn(analyticsService, 'getStudentAnalytics').mockResolvedValue({
        totalStudyHours: 10,
        currentStreak: 4,
        lessonsCompleted: 6,
        overallAccuracy: 100,
        averageQuizScore: 100,
        passedQuizzesCount: 2,
        weeklyHours: [],
      } as any);
      vi.spyOn(certificateService, 'getMyCertificates').mockResolvedValue([]);

      render(
        <MemoryRouter initialEntries={['/student/dashboard']}>
          <AuthProvider>
            <StudentDashboardPage />
          </AuthProvider>
        </MemoryRouter>
      );

      await waitFor(() => {
        expect(screen.getAllByText('Global Health Metrics').length).toBeGreaterThan(0);
        expect(screen.getAllByRole('button', { name: /Completed/i }).length).toBeGreaterThan(0);
        expect(screen.queryByText(/Resume lesson/i)).not.toBeInTheDocument();
      });

      const { container } = render(
        <CertificateSvg
          studentName="Amara Okafor"
          courseTitle="Global Health Metrics"
          certificateCode="VANGUARD-2026-GHM"
          verifyUrl="https://gloriastudio.vercel.app/verify/VANGUARD-2026-GHM"
        />
      );
      expect(screen.getByTestId('certificate-platform-logo')).toBeInTheDocument();
      expect(
        container.querySelector('path[d="M7 0l7 12H8.5L5 6 0 15 3 18l4-7zM15 3l7 13h-5z"]')
      ).not.toBeNull();
      expect(screen.getByTestId('certificate-director-signature')).toBeInTheDocument();
      expect(screen.getByTestId('certificate-qr-link')).toHaveAttribute(
        'href',
        'https://gloriastudio.vercel.app/verify/VANGUARD-2026-GHM'
      );
      const qrMatrix = screen.getByTestId('certificate-qr-matrix');
      expect(Number(qrMatrix.getAttribute('data-modules'))).toBeGreaterThanOrEqual(21);
      expect(qrMatrix.getAttribute('d')).toBeTruthy();
    });
  });

  describe('InstructorDashboardPage', () => {
    it('renders instructor metrics and workspace header', () => {
      render(
        <BrowserRouter>
          <AuthProvider>
            <InstructorDashboardPage />
          </AuthProvider>
        </BrowserRouter>
      );

      expect(screen.getByText(/Curriculum & Instruction Management/i)).toBeInTheDocument();
      expect(screen.getByText(/Instructor Workspace/i)).toBeInTheDocument();
      expect(screen.getByText(/Total Students/i)).toBeInTheDocument();
      expect(screen.getByText(/Lab Assessment Queue/i)).toBeInTheDocument();
      expect(screen.getAllByText('0').length).toBeGreaterThanOrEqual(2);
    });

    it('allows toggling between published and draft course lists', () => {
      render(
        <BrowserRouter>
          <AuthProvider>
            <InstructorDashboardPage />
          </AuthProvider>
        </BrowserRouter>
      );

      const draftsTab = screen.getByRole('button', { name: /Draft Curricula/i });
      fireEvent.click(draftsTab);

      expect(screen.getByText(/No Draft Curricula/i)).toBeInTheDocument();
    });
  });
});

