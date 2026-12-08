import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { CertificateVerifyPage } from '../pages/CertificateVerifyPage';
import { certificateService } from '../services/certificateService';
import { AuthProvider } from '../context/AuthContext';

describe('CertificateVerifyPage', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('displays full course details and completion date when scanning a valid certificate code, without removed sections', async () => {
    vi.spyOn(certificateService, 'verifyCertificate').mockResolvedValue({
      isValid: true,
      certificateCode: 'VANGUARD-2026-ABCD-EF01',
      studentDisplayName: 'Kwame Boateng',
      courseTitle: 'Distributed Web Engineering',
      issuedAt: '2026-12-08T10:30:00.000Z',
      completedAt: '2026-12-08T10:30:00.000Z',
      enrolledAt: '2026-10-15T09:00:00.000Z',
      issuingOrganization: 'Vanguard Studio E-Learning Foundation',
      instructorName: 'Dr. Mensah Kofi',
      status: 'active',
      completionCriteriaMet: {
        totalLessons: 12,
        completedLessons: 12,
        totalQuizzes: 3,
        passedQuizzes: 3,
        completionPercentage: 100,
        averagePerformanceScore: 94,
        isPerformanceEligible: true,
      },
      course: {
        id: 'dist-web-101',
        code: 'DWE201',
        title: 'Distributed Web Engineering',
        tagline: 'Design fault-tolerant services and real-time distributed applications.',
        category: 'Software Engineering',
        level: 'Intermediate',
        durationHours: 36,
        weeklyCommitmentHours: 6,
        totalModules: 2,
        overview: 'Comprehensive hands-on systems engineering curriculum covering consensus, queues, and observability.',
        learningOutcomes: [
          'Architect resilient API services',
          'Implement idempotent background workers',
        ],
        prerequisites: ['JavaScript & TypeScript fundamentals'],
        instructorName: 'Dr. Mensah Kofi',
        instructorTitle: 'Principal Systems Architect',
        instructorOrg: 'Vanguard Studio Academy',
        modules: [
          {
            id: 'mod-1',
            moduleOrder: 1,
            title: 'Service Boundaries & Reliability',
            durationHours: 18,
            description: 'Retries, circuit breakers, and structured logging.',
          },
          {
            id: 'mod-2',
            moduleOrder: 2,
            title: 'Distributed Data Pipelines',
            durationHours: 18,
            description: 'Queues, event logs, and consistency trade-offs.',
          },
        ],
      },
    });

    render(
      <MemoryRouter initialEntries={['/verify/VANGUARD-2026-ABCD-EF01']}>
        <AuthProvider>
          <Routes>
            <Route path="/verify/:code" element={<CertificateVerifyPage />} />
          </Routes>
        </AuthProvider>
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByTestId('verified-course-record')).toBeInTheDocument();
    });

    expect(certificateService.verifyCertificate).toHaveBeenCalledWith('VANGUARD-2026-ABCD-EF01');
    expect(screen.getAllByText('Kwame Boateng').length).toBeGreaterThan(0);
    expect(screen.getByTestId('verified-completion-date')).toHaveTextContent('December 8, 2026');
    expect(screen.getByText('DWE201')).toBeInTheDocument();
    expect(screen.getByText('Software Engineering')).toBeInTheDocument();
    expect(screen.getByText('Intermediate')).toBeInTheDocument();
    expect(screen.getByText(/36 Total Hours/i)).toBeInTheDocument();
    expect(screen.getByText(/Comprehensive hands-on systems engineering curriculum/i)).toBeInTheDocument();
    expect(screen.getByText('Architect resilient API services')).toBeInTheDocument();
    expect(screen.getByText('Service Boundaries & Reliability')).toBeInTheDocument();
    expect(screen.getByText('Distributed Data Pipelines')).toBeInTheDocument();
    expect(screen.getByText('94%')).toBeInTheDocument();

    // Removed sections must not appear
    expect(screen.queryByText(/Certificate Details & Export Controls/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Cryptographic Ledger & Academic Authenticity/i)).not.toBeInTheDocument();
  });

  it('shows an error alert without fake placeholder certificate data when verification fails', async () => {
    vi.spyOn(certificateService, 'verifyCertificate').mockResolvedValue({
      isValid: false,
      certificateCode: 'VANGUARD-FAKE-0000',
      studentDisplayName: '',
      courseTitle: '',
      issuedAt: '',
      issuingOrganization: 'Vanguard Studio E-Learning Foundation',
      status: 'revoked',
    });

    render(
      <MemoryRouter initialEntries={['/verify/VANGUARD-FAKE-0000']}>
        <AuthProvider>
          <Routes>
            <Route path="/verify/:code" element={<CertificateVerifyPage />} />
          </Routes>
        </AuthProvider>
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText(/Verification Alert:/i)).toBeInTheDocument();
    });

    expect(screen.queryByTestId('verified-course-record')).not.toBeInTheDocument();
    expect(screen.queryByText(/Amara Okafor/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Certificate Details & Export Controls/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Cryptographic Ledger & Academic Authenticity/i)).not.toBeInTheDocument();
  });
});
