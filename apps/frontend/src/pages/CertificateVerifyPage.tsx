import React, { useState, useEffect, useCallback } from 'react';
import { useParams } from 'react-router-dom';
import { certificateService } from '../services/certificateService';
import { Certificate, PublicCertificateVerification } from '@elearning/shared';
import { CertificateSvg } from '../components/certificate/CertificateSvg';
import { MainNavbar } from '../components/layout/MainNavbar';
import { MainFooter } from '../components/layout/MainFooter';
import { useAuth } from '../context/AuthContext';
import {
  Printer,
  CheckCircle2,
  ShieldCheck,
  Copy,
  Check,
  AlertCircle,
  Search,
  Calendar,
  BookOpen,
  Clock,
  Layers,
  GraduationCap,
  UserCheck,
  Building2,
  Loader2,
  QrCode,
} from 'lucide-react';

function formatFullDate(value?: string | null): string {
  if (!value) return '—';
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return value;
  return parsed.toLocaleDateString('en-US', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

function formatMonthYear(value?: string | null): string {
  if (!value) return '';
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return value;
  return parsed.toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
  });
}

export const CertificateVerifyPage: React.FC = () => {
  const { code: urlCode } = useParams<{ code?: string }>();
  const { user } = useAuth();

  const [searchCode, setSearchCode] = useState(urlCode || '');
  const [loading, setLoading] = useState(Boolean(urlCode));
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [verificationResult, setVerificationResult] = useState<PublicCertificateVerification | null>(null);
  const [myCertificates, setMyCertificates] = useState<Certificate[]>([]);

  const performVerification = useCallback(async (codeToVerify: string) => {
    const trimmed = codeToVerify.trim().toUpperCase();
    if (!trimmed) {
      setError('Please enter a valid certificate verification code.');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const data = await certificateService.verifyCertificate(trimmed);
      if (!data || !data.isValid) {
        setVerificationResult(data || null);
        setError(
          data?.status === 'revoked' && data?.courseTitle
            ? `Certificate code "${trimmed}" has been revoked and is no longer active in our registry.`
            : `Certificate code "${trimmed}" was not found in our active registry. Please verify the code and try again.`
        );
      } else {
        setVerificationResult(data);
      }
    } catch (err: unknown) {
      const apiErr = err as { message?: string };
      setVerificationResult(null);
      setError(
        apiErr.message ||
          'Certificate verification failed. No authentic record matches this verification code.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (urlCode) {
      const normalized = urlCode.trim().toUpperCase();
      setSearchCode(normalized);
      performVerification(normalized);
      return;
    }

    if (user) {
      certificateService
        .getMyCertificates()
        .then((certs) => {
          setMyCertificates(certs);
          if (certs.length > 0) {
            const latest = certs[0];
            setSearchCode(latest.certificateCode);
            performVerification(latest.certificateCode);
          }
        })
        .catch(() => {
          // Leave lookup empty if user has no fetched certificates
        });
    }
  }, [urlCode, user, performVerification]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchCode.trim()) {
      const normalized = searchCode.trim().toUpperCase();
      setSearchCode(normalized);
      performVerification(normalized);
    }
  };

  const verifiedCode = verificationResult?.certificateCode || '';

  const handleCopyLink = async () => {
    if (!verifiedCode) return;
    const url = `${window.location.origin}/verify/${encodeURIComponent(verifiedCode)}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      // clipboard fallback
    }
  };

  const course = verificationResult?.course ?? null;
  const completedDateIso = verificationResult?.completedAt || verificationResult?.issuedAt || null;
  const formattedCompletedDate = formatFullDate(completedDateIso);
  const formattedIssuedDate = formatFullDate(verificationResult?.issuedAt);
  const formattedEnrolledDate = verificationResult?.enrolledAt
    ? formatFullDate(verificationResult.enrolledAt)
    : null;
  const instructorDisplay =
    course?.instructorName || verificationResult?.instructorName || 'Vanguard Studio Faculty';
  const criteria = verificationResult?.completionCriteriaMet;
  const modules = course?.modules || [];
  const outcomes = course?.learningOutcomes || [];
  const prerequisites = course?.prerequisites || [];
  const isVerifiedActive = Boolean(verificationResult && verificationResult.isValid && !error);

  return (
    <div className="verify-page-root font-tight selection:bg-studio-lime selection:text-studio-ink min-h-screen flex flex-col bg-[#e9ecf2] text-[#1c2333]">
      <style>{`
        .verify-page-root {
          --page: #e9ecf2;
          --panel: #ffffff;
          --ink: #1c2333;
          --line: #c9d0de;
          --blue: #0f3f8c;
          --blue-hover: #1f6fd6;
        }

        .cert-wrap {
          width: 100%;
          max-width: 920px;
          box-shadow: 0 8px 36px rgba(15, 30, 70, 0.16);
          background: #fff;
          line-height: 0;
          border-radius: 8px;
          overflow: hidden;
          transition: transform 0.2s ease, box-shadow 0.2s ease;
        }

        .cert-wrap:hover {
          box-shadow: 0 12px 44px rgba(15, 30, 70, 0.22);
        }

        .cert-wrap svg {
          width: 100%;
          height: auto;
          display: block;
        }

        .verify-card {
          width: 100%;
          max-width: 920px;
          background: var(--panel);
          border: 1px solid var(--line);
          border-radius: 10px;
          padding: 24px;
          box-shadow: 0 4px 18px rgba(15, 30, 70, 0.06);
        }

        .btn-print {
          font: inherit;
          font-weight: 600;
          font-size: 13px;
          padding: 9px 16px;
          border: 0;
          border-radius: 7px;
          background: var(--blue);
          color: #fff;
          cursor: pointer;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 7px;
          transition: background-color 0.15s ease, transform 0.15s ease;
          box-shadow: 0 2px 8px rgba(15, 63, 140, 0.22);
        }

        .btn-print:hover {
          background: var(--blue-hover);
          transform: translateY(-1px);
        }

        .btn-copy {
          font: inherit;
          font-weight: 600;
          font-size: 12.5px;
          padding: 8px 14px;
          border: 1px solid var(--line);
          border-radius: 7px;
          background: #ffffff;
          color: #2b3548;
          cursor: pointer;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 6px;
          transition: all 0.15s ease;
        }

        .btn-copy:hover {
          background: #f1f5f9;
          border-color: #94a3b8;
        }

        @media print {
          @page {
            size: 736px 519px;
            margin: 0;
          }
          body {
            background: #fff !important;
            padding: 0 !important;
            margin: 0 !important;
            display: block !important;
            min-height: 0 !important;
          }
          body * {
            visibility: hidden !important;
          }
          #certificate-print-area, #certificate-print-area * {
            visibility: visible !important;
          }
          #certificate-print-area {
            position: fixed !important;
            left: 0 !important;
            top: 0 !important;
            width: 100vw !important;
            height: 100vh !important;
            margin: 0 !important;
            padding: 0 !important;
            border: none !important;
            box-shadow: none !important;
            display: flex !important;
            align-items: center !important;
            justify-content: center !important;
            background: #fff !important;
            z-index: 999999 !important;
          }
          .print\\:hidden, nav, header, footer {
            display: none !important;
          }
        }
      `}</style>

      <header className="bg-slate-900 border-b border-slate-800 px-4 py-3 sticky top-0 z-50 print:hidden shadow-md">
        <MainNavbar activePath="/verify" />
      </header>

      <section className="w-full bg-white border-b border-slate-200/90 py-6 px-4 print:hidden">
        <div className="max-w-4xl mx-auto flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-blue-50 border border-blue-200/70 text-[11px] font-mono text-[#0f3f8c] font-semibold mb-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-[#0f3f8c]" />
              <span>OFFICIAL CREDENTIAL REGISTRY</span>
            </div>
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900">
              Certificate of Completion Verification
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Verify issued academic credentials, course curriculum records, and completion dates from Vanguard Studio.
            </p>
          </div>

          <form onSubmit={handleSearchSubmit} className="flex items-center gap-2 max-w-md w-full md:w-auto">
            <div className="relative flex-1 md:w-64">
              <input
                type="text"
                value={searchCode}
                onChange={(e) => setSearchCode(e.target.value.toUpperCase())}
                placeholder="e.g. VANGUARD-2026-XXXX-XXXX"
                className="w-full pl-8 pr-3 py-2 text-xs font-mono uppercase bg-slate-50 border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#0f3f8c] focus:border-transparent"
                aria-label="Certificate Code to Verify"
              />
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="btn-print text-xs py-2 px-3.5 whitespace-nowrap cursor-pointer"
            >
              {loading ? 'Verifying...' : 'Verify Code'}
            </button>
          </form>
        </div>

        {myCertificates.length > 1 && !urlCode && (
          <div className="max-w-4xl mx-auto mt-4 flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-mono uppercase text-slate-500 font-semibold">
              Your Earned Certificates:
            </span>
            {myCertificates.map((cert) => (
              <button
                key={cert.certificateCode}
                type="button"
                onClick={() => {
                  setSearchCode(cert.certificateCode);
                  performVerification(cert.certificateCode);
                }}
                className={`px-2.5 py-1 rounded-full text-[11px] font-medium border transition-colors cursor-pointer ${
                  verifiedCode === cert.certificateCode
                    ? 'bg-[#0f3f8c] text-white border-[#0f3f8c]'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                }`}
              >
                {cert.courseTitle}
              </button>
            ))}
          </div>
        )}

        {error && (
          <div className="max-w-4xl mx-auto mt-4 p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
            <div className="flex-1">
              <span className="font-semibold">Verification Alert: </span>
              <span>{error}</span>
            </div>
          </div>
        )}

        {isVerifiedActive && verificationResult && (
          <div className="max-w-4xl mx-auto mt-4 p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start sm:items-center gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5 sm:mt-0" />
              <span>
                <strong className="font-bold">Authentic Record Confirmed:</strong> Issued to{' '}
                <strong className="underline underline-offset-2">
                  {verificationResult.studentDisplayName}
                </strong>{' '}
                for <strong>{verificationResult.courseTitle}</strong> &middot; Completed{' '}
                <strong>{formattedCompletedDate}</strong>.
              </span>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <span className="font-mono text-[10.5px] uppercase font-bold px-2.5 py-1 rounded bg-emerald-200/80 text-emerald-950">
                STATUS: ACTIVE
              </span>
              <button
                type="button"
                onClick={handleCopyLink}
                className="btn-copy py-1 px-2.5 text-[11px]"
                title="Copy public verification URL"
              >
                {copied ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                    <span className="text-emerald-700">Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5 text-slate-500" />
                    <span>Copy Link</span>
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="btn-print py-1 px-2.5 text-[11px]"
                title="Print or save certificate as PDF"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Print</span>
              </button>
            </div>
          </div>
        )}
      </section>

      <main className="flex-1 w-full max-w-4xl mx-auto px-4 py-8 flex flex-col items-center gap-6">
        {loading && (
          <div className="verify-card flex flex-col items-center justify-center py-14 text-center gap-3 print:hidden">
            <Loader2 className="w-7 h-7 text-[#0f3f8c] animate-spin" />
            <p className="text-sm font-semibold text-slate-800">
              Verifying credential in Vanguard Studio registry...
            </p>
            <p className="text-xs font-mono text-slate-500">{searchCode}</p>
          </div>
        )}

        {!loading && isVerifiedActive && verificationResult && (
          <>
            <div id="certificate-print-area" className="cert-wrap">
              <CertificateSvg
                studentName={verificationResult.studentDisplayName}
                courseTitle={verificationResult.courseTitle}
                issuedAt={formatMonthYear(completedDateIso)}
                certificateCode={verificationResult.certificateCode}
                instructorName={instructorDisplay}
                issuingOrganization={verificationResult.issuingOrganization}
                verifyUrl={`${window.location.origin}/verify/${encodeURIComponent(
                  verificationResult.certificateCode
                )}`}
              />
            </div>

            <section
              className="verify-card print:hidden space-y-6"
              data-testid="verified-course-record"
              aria-label="Verified Course and Completion Record"
            >
              {/* Official Credential & Completion Header */}
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 border-b border-slate-200 pb-5">
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-[11px] font-mono font-bold text-emerald-800 uppercase">
                      <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                      Verified Official Record
                    </span>
                    {course?.code && (
                      <span className="px-2.5 py-0.5 rounded-full bg-blue-50 border border-blue-200 text-[11px] font-mono font-bold text-[#0f3f8c] uppercase">
                        {course.code}
                      </span>
                    )}
                    {course?.category && (
                      <span className="px-2.5 py-0.5 rounded-full bg-slate-100 border border-slate-200 text-[11px] font-medium text-slate-700">
                        {course.category}
                      </span>
                    )}
                    {course?.level && (
                      <span className="px-2.5 py-0.5 rounded-full bg-slate-100 border border-slate-200 text-[11px] font-medium text-slate-700">
                        {course.level}
                      </span>
                    )}
                  </div>
                  <h2 className="text-lg sm:text-xl font-bold text-slate-900">
                    {course?.title || verificationResult.courseTitle}
                  </h2>
                  {course?.tagline && (
                    <p className="text-sm text-slate-600 leading-relaxed">{course.tagline}</p>
                  )}
                </div>

                <div className="sm:text-right shrink-0 bg-slate-50 border border-slate-200 rounded-lg px-4 py-2.5">
                  <span className="text-[10.5px] font-mono uppercase tracking-wider text-slate-500 block">
                    Date Completed
                  </span>
                  <span
                    className="text-sm font-bold text-[#0f3f8c] flex sm:justify-end items-center gap-1.5 mt-0.5"
                    data-testid="verified-completion-date"
                  >
                    <Calendar className="w-4 h-4 shrink-0" />
                    {formattedCompletedDate}
                  </span>
                </div>
              </div>

              {/* Structured Academic Metadata Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                <div className="p-3.5 rounded-lg bg-slate-50/80 border border-slate-200/80">
                  <span className="text-[10.5px] font-mono uppercase text-slate-500 flex items-center gap-1.5">
                    <GraduationCap className="w-3.5 h-3.5 text-[#0f3f8c]" />
                    Recipient
                  </span>
                  <p className="text-sm font-bold text-slate-900 mt-1">
                    {verificationResult.studentDisplayName}
                  </p>
                  <p className="text-[11px] font-mono text-slate-500 mt-0.5">
                    ID: {verificationResult.certificateCode}
                  </p>
                </div>

                <div className="p-3.5 rounded-lg bg-slate-50/80 border border-slate-200/80">
                  <span className="text-[10.5px] font-mono uppercase text-slate-500 flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5 text-[#0f3f8c]" />
                    Completion &amp; Issuance
                  </span>
                  <p className="text-sm font-bold text-slate-900 mt-1">
                    Completed: {formattedCompletedDate}
                  </p>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    {formattedEnrolledDate
                      ? `Enrolled: ${formattedEnrolledDate}`
                      : `Issued: ${formattedIssuedDate}`}
                  </p>
                </div>

                <div className="p-3.5 rounded-lg bg-slate-50/80 border border-slate-200/80">
                  <span className="text-[10.5px] font-mono uppercase text-slate-500 flex items-center gap-1.5">
                    <UserCheck className="w-3.5 h-3.5 text-[#0f3f8c]" />
                    Course Instructor
                  </span>
                  <p className="text-sm font-bold text-slate-900 mt-1">{instructorDisplay}</p>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    {course?.instructorTitle || verificationResult.issuingOrganization}
                  </p>
                </div>

                <div className="p-3.5 rounded-lg bg-slate-50/80 border border-slate-200/80">
                  <span className="text-[10.5px] font-mono uppercase text-slate-500 flex items-center gap-1.5">
                    <Building2 className="w-3.5 h-3.5 text-[#0f3f8c]" />
                    Issuing Academy
                  </span>
                  <p className="text-sm font-bold text-slate-900 mt-1">
                    {verificationResult.issuingOrganization}
                  </p>
                  {course?.instructorOrg && (
                    <p className="text-[11px] text-slate-500 mt-0.5">{course.instructorOrg}</p>
                  )}
                </div>

                {course?.durationHours != null && (
                  <div className="p-3.5 rounded-lg bg-slate-50/80 border border-slate-200/80">
                    <span className="text-[10.5px] font-mono uppercase text-slate-500 flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5 text-[#0f3f8c]" />
                      Course Duration
                    </span>
                    <p className="text-sm font-bold text-slate-900 mt-1">
                      {course.durationHours} Total Hours
                    </p>
                    {course.weeklyCommitmentHours != null && (
                      <p className="text-[11px] text-slate-500 mt-0.5">
                        ~{course.weeklyCommitmentHours} hrs/week pace
                      </p>
                    )}
                  </div>
                )}

                {(course?.totalModules != null || modules.length > 0) && (
                  <div className="p-3.5 rounded-lg bg-slate-50/80 border border-slate-200/80">
                    <span className="text-[10.5px] font-mono uppercase text-slate-500 flex items-center gap-1.5">
                      <Layers className="w-3.5 h-3.5 text-[#0f3f8c]" />
                      Curriculum Scope
                    </span>
                    <p className="text-sm font-bold text-slate-900 mt-1">
                      {modules.length > 0 ? modules.length : course?.totalModules} Modules Completed
                    </p>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      {criteria
                        ? `${criteria.completedLessons} of ${criteria.totalLessons} lessons • ${criteria.passedQuizzes}/${criteria.totalQuizzes} exams passed`
                        : '100% syllabus requirements fulfilled'}
                    </p>
                  </div>
                )}
              </div>

              {/* Verified Academic Performance Criteria */}
              {criteria && (
                <div className="rounded-lg border border-emerald-200/80 bg-emerald-50/40 p-4">
                  <h3 className="text-xs font-mono uppercase tracking-wider font-bold text-emerald-900 mb-3">
                    Verified Completion Performance
                  </h3>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                    <div>
                      <span className="text-slate-500 block text-[11px]">Syllabus Progress</span>
                      <span className="font-bold text-slate-900 text-sm">
                        {criteria.completionPercentage}%
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-500 block text-[11px]">Lessons Completed</span>
                      <span className="font-bold text-slate-900 text-sm">
                        {criteria.completedLessons} / {criteria.totalLessons}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-500 block text-[11px]">Quizzes &amp; Exams</span>
                      <span className="font-bold text-slate-900 text-sm">
                        {criteria.passedQuizzes} / {criteria.totalQuizzes} Passed
                      </span>
                    </div>
                    {criteria.averagePerformanceScore != null && (
                      <div>
                        <span className="text-slate-500 block text-[11px]">Average Score</span>
                        <span className="font-bold text-emerald-700 text-sm">
                          {criteria.averagePerformanceScore}%
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Course Overview */}
              {course?.overview && (
                <div>
                  <h3 className="text-xs font-mono uppercase tracking-wider font-bold text-slate-700 mb-2 flex items-center gap-1.5">
                    <BookOpen className="w-3.5 h-3.5 text-[#0f3f8c]" />
                    Course Overview
                  </h3>
                  <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-line">
                    {course.overview}
                  </p>
                </div>
              )}

              {/* Learning Outcomes */}
              {outcomes.length > 0 && (
                <div>
                  <h3 className="text-xs font-mono uppercase tracking-wider font-bold text-slate-700 mb-2.5">
                    Competencies &amp; Learning Outcomes Achieved
                  </h3>
                  <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {outcomes.map((outcome, idx) => (
                      <li
                        key={idx}
                        className="flex items-start gap-2 text-xs text-slate-700 bg-slate-50 border border-slate-200/70 rounded-lg p-2.5"
                      >
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                        <span>{outcome}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Modules Completed */}
              {modules.length > 0 && (
                <div>
                  <h3 className="text-xs font-mono uppercase tracking-wider font-bold text-slate-700 mb-2.5">
                    Curriculum Modules Completed ({modules.length})
                  </h3>
                  <div className="divide-y divide-slate-200 border border-slate-200 rounded-lg overflow-hidden">
                    {modules.map((mod) => (
                      <div key={mod.id} className="p-3.5 bg-white flex flex-col sm:flex-row sm:items-start justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="text-[11px] font-mono font-bold text-[#0f3f8c] bg-blue-50 px-2 py-0.5 rounded">
                              Module {mod.moduleOrder}
                            </span>
                            <h4 className="text-sm font-semibold text-slate-900">{mod.title}</h4>
                          </div>
                          {mod.description && (
                            <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                              {mod.description}
                            </p>
                          )}
                        </div>
                        {mod.durationHours > 0 && (
                          <span className="text-[11px] font-mono text-slate-500 shrink-0">
                            {mod.durationHours} hrs
                          </span>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Prerequisites */}
              {prerequisites.length > 0 && (
                <div className="pt-2 border-t border-slate-100">
                  <h3 className="text-[11px] font-mono uppercase tracking-wider font-bold text-slate-500 mb-2">
                    Course Prerequisites
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    {prerequisites.map((prereq, idx) => (
                      <span
                        key={idx}
                        className="px-2.5 py-1 rounded-md bg-slate-100 text-slate-700 text-xs"
                      >
                        {prereq}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </section>
          </>
        )}

        {!loading && !isVerifiedActive && !error && (
          <div className="verify-card print:hidden text-center py-12 px-6 space-y-3">
            <div className="w-12 h-12 rounded-full bg-blue-50 border border-blue-200 flex items-center justify-center mx-auto">
              <QrCode className="w-6 h-6 text-[#0f3f8c]" />
            </div>
            <h2 className="text-base font-bold text-slate-900">
              Scan a Certificate QR Code or Enter a Credential ID
            </h2>
            <p className="text-xs text-slate-600 max-w-lg mx-auto leading-relaxed">
              Enter a certificate verification code above (for example{' '}
              <span className="font-mono text-slate-800">VANGUARD-2026-XXXXXX-XXXXXX</span>) or scan the QR
              code on a student&apos;s Vanguard Studio certificate to view the authentic certificate, full
              course details, and date of completion.
            </p>
          </div>
        )}
      </main>

      <MainFooter className="print:hidden mt-12" />
    </div>
  );
};

export default CertificateVerifyPage;
