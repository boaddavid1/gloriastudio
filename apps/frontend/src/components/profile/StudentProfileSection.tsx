import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Award,
  BookOpen,
  Calendar,
  Check,
  CheckCircle2,
  Compass,
  Edit3,
  ExternalLink,
  Flame,
  GraduationCap,
  LogOut,
  Mail,
  Save,
  Share2,
  ShieldCheck,
  Sparkles,
  Target,
  TrendingUp,
  Trophy,
  X,
} from 'lucide-react';
import { AiUsageSummary, Certificate, StudentAnalytics, UserProfile } from '@elearning/shared';
import { EnrollmentService, UserEnrollment } from '../../services/enrollmentService';
import { analyticsService } from '../../services/analyticsService';
import { certificateService } from '../../services/certificateService';
import { CertificateModal } from '../certificate/CertificateModal';

interface StudentProfileSectionProps {
  user: UserProfile | null;
  fullName: string;
  email: string;
  initials: string;
  roleLabel: string;
  memberSince: string;
  usage: AiUsageSummary | null;
  searchQuery: string;
  isLoggingOut: boolean;
  onLogout: () => void;
  onShowToast: (msg: string) => void;
}

interface DynamicAchievement {
  id: string;
  title: string;
  track: string;
  description: string;
  category: 'certificate' | 'skill' | 'streak' | 'in_progress';
  icon: React.ComponentType<{ className?: string }>;
  iconBg: string;
  iconColor: string;
  dateEarned: string;
  xp: number;
  isUnlocked: boolean;
  progressPercent: number;
  certificate?: Certificate;
  courseId?: string;
  skillsAcquired: string[];
}

interface MergedCourseTrack {
  courseId: string;
  courseCode?: string;
  courseTitle: string;
  instructorName?: string;
  progressPercent: number;
  completedLessons: number;
  totalLessons: number;
  isCompleted: boolean;
}

const STORAGE_KEY_PREFIX = 'mv_student_profile_prefs_';

export const StudentProfileSection: React.FC<StudentProfileSectionProps> = ({
  user,
  fullName,
  email,
  initials,
  roleLabel,
  memberSince,
  usage,
  searchQuery,
  isLoggingOut,
  onLogout,
  onShowToast,
}) => {
  const storageKey = `${STORAGE_KEY_PREFIX}${user?.id ?? 'guest'}`;

  const [enrollments, setEnrollments] = useState<UserEnrollment[]>([]);
  const [analytics, setAnalytics] = useState<StudentAnalytics | null>(null);
  const [certificates, setCertificates] = useState<Certificate[]>([]);
  const [isLoadingData, setIsLoadingData] = useState(true);
  const [claimingCourseId, setClaimingCourseId] = useState<string | null>(null);
  const [selectedCert, setSelectedCert] = useState<Certificate | null>(null);

  const [achievementFilter, setAchievementFilter] = useState<
    'all' | 'certificate' | 'skill' | 'streak' | 'in_progress'
  >('all');

  // Editable learner bio & portfolio focus persisted locally per user
  const [isEditingBio, setIsEditingBio] = useState(false);
  const [headline, setHeadline] = useState('Full-Stack & Applied AI Scholar · Media Vanguard');
  const [bio, setBio] = useState(
    'Building verified software engineering, systems architecture, and AI workflows through hands-on labs and scored assessments on Media Vanguard.'
  );
  const [focusTagsText, setFocusTagsText] = useState(
    'Full-Stack Engineering, Applied AI, Distributed Systems'
  );

  useEffect(() => {
    try {
      const saved = localStorage.getItem(storageKey);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (typeof parsed.headline === 'string' && parsed.headline.trim()) {
          setHeadline(parsed.headline);
        }
        if (typeof parsed.bio === 'string' && parsed.bio.trim()) {
          setBio(parsed.bio);
        }
        if (typeof parsed.focusTagsText === 'string') {
          setFocusTagsText(parsed.focusTagsText);
        }
      }
    } catch {
      // Ignore malformed local storage
    }
  }, [storageKey]);

  useEffect(() => {
    let mounted = true;
    setIsLoadingData(true);

    Promise.allSettled([
      EnrollmentService.getMyEnrollments(),
      analyticsService.getStudentAnalytics(),
      certificateService.getMyCertificates(),
    ])
      .then(([enrollRes, analyticsRes, certsRes]) => {
        if (!mounted) return;
        if (enrollRes.status === 'fulfilled' && Array.isArray(enrollRes.value)) {
          setEnrollments(enrollRes.value);
        }
        if (analyticsRes.status === 'fulfilled' && analyticsRes.value) {
          setAnalytics(analyticsRes.value);
        }
        if (certsRes.status === 'fulfilled' && Array.isArray(certsRes.value)) {
          setCertificates(certsRes.value);
        }
      })
      .finally(() => {
        if (mounted) setIsLoadingData(false);
      });

    return () => {
      mounted = false;
    };
  }, [user?.id]);

  const handleSaveProfilePrefs = (e: React.FormEvent) => {
    e.preventDefault();
    try {
      localStorage.setItem(
        storageKey,
        JSON.stringify({
          headline: headline.trim() || 'Student Learner · Media Vanguard',
          bio: bio.trim(),
          focusTagsText: focusTagsText.trim(),
        })
      );
    } catch {
      // Ignore storage quota errors
    }
    setIsEditingBio(false);
    onShowToast('Student portfolio profile saved.');
  };

  const handleClaimCertificate = async (courseId: string) => {
    try {
      setClaimingCourseId(courseId);
      const cert = await certificateService.claimCertificate(courseId);
      setCertificates((prev) => [cert, ...prev.filter((c) => c.courseId !== courseId)]);
      setSelectedCert(cert);
      onShowToast('Congratulations! Verified Certificate awarded.');
    } catch (err: unknown) {
      const apiErr = err as { message?: string };
      onShowToast(
        apiErr?.message || 'Complete at least 80% of lessons and pass required quizzes to claim.'
      );
    } finally {
      setClaimingCourseId(null);
    }
  };

  // Merge enrollments with analytics course progress for accurate telemetry
  const mergedCourses: MergedCourseTrack[] = useMemo(() => {
    const map = new Map<string, MergedCourseTrack>();

    enrollments.forEach((e) => {
      const resolvedTitle = e.title || e.courseTitle || e.courseId || 'Untitled Course';
      const resolvedProgress = Number(e.progressPercentage ?? e.progressPercent ?? 0);
      map.set(e.courseId, {
        courseId: e.courseId,
        courseCode: e.courseCode,
        courseTitle: resolvedTitle,
        instructorName: e.instructorName,
        progressPercent: resolvedProgress,
        completedLessons: 0,
        totalLessons: 0,
        isCompleted: resolvedProgress >= 100 || e.status === 'completed',
      });
    });

    (analytics?.coursesProgress || []).forEach((cp) => {
      const existing = map.get(cp.courseId);
      map.set(cp.courseId, {
        courseId: cp.courseId,
        courseCode: existing?.courseCode,
        courseTitle: cp.courseTitle || existing?.courseTitle || cp.courseId,
        instructorName: existing?.instructorName,
        progressPercent: Math.max(Number(cp.progressPercentage || 0), existing?.progressPercent || 0),
        completedLessons: Number(cp.completedLessons || 0),
        totalLessons: Number(cp.totalLessons || 0),
        isCompleted: Boolean(cp.isCompleted || existing?.isCompleted),
      });
    });

    return Array.from(map.values());
  }, [enrollments, analytics]);

  const totalLessonsCompleted = useMemo(() => {
    if (!analytics?.coursesProgress) return 0;
    return analytics.coursesProgress.reduce((acc, c) => acc + (c.completedLessons || 0), 0);
  }, [analytics]);

  const quizPerformance = analytics?.quizPerformance || [];
  const passedQuizzes = useMemo(
    () => quizPerformance.filter((q) => q.passed),
    [quizPerformance]
  );

  const averageQuizScore = useMemo(() => {
    if (quizPerformance.length === 0) return 0;
    const sum = quizPerformance.reduce((acc, q) => acc + Number(q.bestScore || 0), 0);
    return Math.round(sum / quizPerformance.length);
  }, [quizPerformance]);

  const activeDaysCount = useMemo(() => {
    if (!analytics?.activityByDay) return 0;
    return analytics.activityByDay.filter(
      (d) => (d.activityCount || 0) > 0 || (d.lessonsCompleted || 0) > 0
    ).length;
  }, [analytics]);

  const completedCoursesCount = useMemo(
    () => mergedCourses.filter((c) => c.isCompleted || c.progressPercent >= 100).length,
    [mergedCourses]
  );

  const eligibleForCertCount = useMemo(
    () =>
      mergedCourses.filter(
        (c) =>
          c.progressPercent >= 80 &&
          !certificates.some(
            (cert) =>
              cert.courseId === c.courseId ||
              (Boolean(cert.courseTitle) &&
                Boolean(c.courseTitle) &&
                cert.courseTitle.toLowerCase() === c.courseTitle.toLowerCase())
          )
      ).length,
    [mergedCourses, certificates]
  );

  // Build real dynamic achievements from certificates, courses, quizzes & study activity
  const allAchievements: DynamicAchievement[] = useMemo(() => {
    const items: DynamicAchievement[] = [];

    // 1. Earned Verified Certificates (+500 XP each)
    certificates.forEach((cert) => {
      const issuedLabel = cert.issuedAt
        ? new Date(cert.issuedAt).toLocaleDateString(undefined, {
            year: 'numeric',
            month: 'short',
            day: 'numeric',
          })
        : 'Issued';
      const avgScore = cert.completionCriteriaMet?.averagePerformanceScore;
      items.push({
        id: `cert-${cert.id}-${cert.certificateCode}`,
        title: cert.courseTitle,
        track: 'Verified Course Certificate',
        description: `Completed ${cert.courseTitle}${avgScore ? ` with ${Math.round(avgScore)}% mastery` : ''} and earned credential ${cert.certificateCode}.`,
        category: 'certificate',
        icon: Award,
        iconBg: 'bg-emerald-50 border-emerald-200',
        iconColor: 'text-emerald-600',
        dateEarned: issuedLabel,
        xp: 500,
        isUnlocked: true,
        progressPercent: 100,
        certificate: cert,
        courseId: cert.courseId,
        skillsAcquired: ['80%+ Verified Mastery', cert.certificateCode],
      });
    });

    // 2. Real Milestone & Skill Achievements
    items.push({
      id: 'milestone-enrolled',
      title: 'Academy Enrollment',
      track: 'Onboarding Milestone',
      description: 'Joined Media Vanguard and enrolled in your first accredited curriculum track.',
      category: 'skill',
      icon: BookOpen,
      iconBg: 'bg-sky-50 border-sky-200',
      iconColor: 'text-sky-600',
      dateEarned: memberSince,
      xp: 100,
      isUnlocked: mergedCourses.length >= 1,
      progressPercent: mergedCourses.length >= 1 ? 100 : 0,
      skillsAcquired: ['Studio Workspace', 'Curriculum Access'],
    });

    items.push({
      id: 'milestone-first-lesson',
      title: 'Hands-On Builder',
      track: 'Lesson Execution',
      description: 'Completed your first interactive module lesson or reading assessment.',
      category: 'skill',
      icon: CheckCircle2,
      iconBg: 'bg-lime-50 border-lime-300',
      iconColor: 'text-lime-700',
      dateEarned: totalLessonsCompleted >= 1 ? 'Achieved' : 'Locked',
      xp: 150,
      isUnlocked: totalLessonsCompleted >= 1,
      progressPercent: totalLessonsCompleted >= 1 ? 100 : 0,
      skillsAcquired: ['Active Learning', 'Module Completion'],
    });

    items.push({
      id: 'milestone-five-lessons',
      title: 'Curriculum Sprinter',
      track: 'Deep Study',
      description: 'Complete at least 5 module lessons across your enrolled Media Vanguard tracks.',
      category: 'skill',
      icon: Target,
      iconBg: 'bg-indigo-50 border-indigo-200',
      iconColor: 'text-indigo-600',
      dateEarned: totalLessonsCompleted >= 5 ? 'Achieved' : 'In Progress',
      xp: 300,
      isUnlocked: totalLessonsCompleted >= 5,
      progressPercent: Math.min(100, Math.round((totalLessonsCompleted / 5) * 100)),
      skillsAcquired: [`${Math.min(totalLessonsCompleted, 5)}/5 Lessons`],
    });

    items.push({
      id: 'milestone-quiz-qualifier',
      title: '80%+ Quiz Qualifier',
      track: 'Assessment Mastery',
      description: 'Pass a compulsory module or final quiz with at least 80% verified accuracy.',
      category: 'skill',
      icon: ShieldCheck,
      iconBg: 'bg-amber-50 border-amber-200',
      iconColor: 'text-amber-600',
      dateEarned: passedQuizzes.length >= 1 ? 'Achieved' : 'Locked',
      xp: 250,
      isUnlocked: passedQuizzes.length >= 1,
      progressPercent: passedQuizzes.length >= 1 ? 100 : Math.min(95, averageQuizScore),
      skillsAcquired: ['80%+ Threshold', 'Verified Quiz Pass'],
    });

    items.push({
      id: 'milestone-honors-distinction',
      title: 'Honors Distinction (90%+)',
      track: 'Academic Excellence',
      description: 'Maintain a 90% or higher best-score average across passed course assessments.',
      category: 'skill',
      icon: Trophy,
      iconBg: 'bg-purple-50 border-purple-200',
      iconColor: 'text-purple-600',
      dateEarned: passedQuizzes.length >= 1 && averageQuizScore >= 90 ? 'Achieved' : 'Locked',
      xp: 400,
      isUnlocked: passedQuizzes.length >= 1 && averageQuizScore >= 90,
      progressPercent:
        passedQuizzes.length >= 1 ? Math.min(100, Math.round((averageQuizScore / 90) * 100)) : 0,
      skillsAcquired: ['High Precision', 'Honors Standing'],
    });

    items.push({
      id: 'streak-momentum',
      title: 'Consistent Study Streak',
      track: 'Learning Momentum',
      description: 'Record verified study or lesson completion activity across 3+ active days.',
      category: 'streak',
      icon: Flame,
      iconBg: 'bg-orange-50 border-orange-200',
      iconColor: 'text-orange-600',
      dateEarned: activeDaysCount >= 3 ? `${activeDaysCount} Active Days` : 'Building Streak',
      xp: 200,
      isUnlocked: activeDaysCount >= 3,
      progressPercent: Math.min(100, Math.round((activeDaysCount / 3) * 100)),
      skillsAcquired: [`${Math.min(activeDaysCount, 3)}/3 Active Days`],
    });

    items.push({
      id: 'streak-veteran',
      title: 'Multi-Module Veteran',
      track: 'Assessment Consistency',
      description: 'Successfully pass 3 or more compulsory module or final quizzes.',
      category: 'streak',
      icon: TrendingUp,
      iconBg: 'bg-teal-50 border-teal-200',
      iconColor: 'text-teal-700',
      dateEarned: passedQuizzes.length >= 3 ? `${passedQuizzes.length} Quizzes Passed` : 'Building',
      xp: 350,
      isUnlocked: passedQuizzes.length >= 3,
      progressPercent: Math.min(100, Math.round((passedQuizzes.length / 3) * 100)),
      skillsAcquired: [`${Math.min(passedQuizzes.length, 3)}/3 Passed Quizzes`],
    });

    // 3. Active Course Certificate Tracks not yet claimed
    mergedCourses.forEach((course) => {
      const hasCert = certificates.some(
        (c) =>
          c.courseId === course.courseId ||
          (Boolean(c.courseTitle) &&
            Boolean(course.courseTitle) &&
            c.courseTitle.toLowerCase() === course.courseTitle.toLowerCase())
      );
      if (!hasCert) {
        items.push({
          id: `track-${course.courseId}`,
          title: `${course.courseTitle} Certificate`,
          track: 'Certificate Track In Progress',
          description:
            course.progressPercent >= 80
              ? 'You have reached 80%+ progress. Complete any remaining compulsory quizzes to unlock your verified certificate.'
              : `Reach 80% course completion and pass compulsory quizzes to unlock this verified credential.`,
          category: 'in_progress',
          icon: GraduationCap,
          iconBg: 'bg-slate-100 border-slate-200',
          iconColor: 'text-slate-700',
          dateEarned: 'In Progress',
          xp: 500,
          isUnlocked: false,
          progressPercent: course.progressPercent,
          courseId: course.courseId,
          skillsAcquired: [
            course.courseCode || 'Certificate Track',
            `${course.progressPercent}% Complete`,
          ],
        });
      }
    });

    return items;
  }, [
    certificates,
    mergedCourses,
    memberSince,
    totalLessonsCompleted,
    passedQuizzes.length,
    averageQuizScore,
    activeDaysCount,
  ]);

  const filteredAchievements = useMemo(() => {
    return allAchievements.filter((item) => {
      if (achievementFilter !== 'all' && item.category !== achievementFilter) {
        return false;
      }
      if (searchQuery.trim() !== '') {
        const q = searchQuery.toLowerCase().trim();
        const matches =
          item.title.toLowerCase().includes(q) ||
          item.track.toLowerCase().includes(q) ||
          item.description.toLowerCase().includes(q) ||
          item.skillsAcquired.some((s) => s.toLowerCase().includes(q));
        if (!matches) return false;
      }
      return true;
    });
  }, [allAchievements, achievementFilter, searchQuery]);

  const totalUnlocked = allAchievements.filter((a) => a.isUnlocked).length;
  const totalXP = allAchievements.filter((a) => a.isUnlocked).reduce((acc, a) => acc + a.xp, 0);

  const scholarTier =
    totalXP >= 1500
      ? 'Distinguished Scholar'
      : totalXP >= 800
      ? 'Vanguard Fellow'
      : totalXP >= 300
      ? 'Active Builder'
      : 'Foundation Learner';

  const quotaPercent = usage
    ? Math.round((usage.requestsUsedToday / usage.dailyLimit) * 100)
    : 0;
  const remaining = usage?.remainingRequests ?? 50;
  const dailyLimit = usage?.dailyLimit ?? 50;

  const focusTags = focusTagsText
    .split(',')
    .map((t) => t.trim())
    .filter(Boolean);

  return (
    <>
      {/* 1. Executive Student Learner Hero Card */}
      <div className="relative overflow-hidden bg-gradient-to-br from-slate-950 via-slate-900 to-indigo-950 border border-slate-800 rounded-3xl p-6 sm:p-8 text-white shadow-xl">
        <div className="absolute top-0 right-0 w-96 h-96 bg-studio-lime/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-1/3 w-80 h-80 bg-cyan-500/10 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 flex flex-col lg:flex-row items-center lg:items-start justify-between gap-6">
          <div className="flex flex-col sm:flex-row items-center sm:items-start gap-5 text-center sm:text-left">
            <div className="relative shrink-0">
              <div
                className="w-24 h-24 rounded-2xl flex items-center justify-center text-white text-3xl font-extrabold shadow-2xl border-2 border-studio-lime/40 ring-4 ring-white/10"
                style={{ backgroundColor: '#131c31' }}
              >
                {initials}
              </div>
              <span
                className="absolute -bottom-2 -right-2 px-2 py-0.5 rounded-full bg-studio-lime text-slate-950 font-mono font-bold text-[10px] ring-4 ring-slate-900 shadow"
                title={scholarTier}
              >
                {totalXP} XP
              </span>
            </div>

            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
                  {fullName}
                </h1>
                <span className="inline-flex items-center gap-1 rounded-full px-3 py-0.5 text-[11px] font-mono font-bold uppercase tracking-wider bg-studio-lime/20 text-studio-lime border border-studio-lime/40">
                  <Sparkles className="w-3 h-3 text-studio-lime" />
                  {roleLabel}
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 px-2.5 py-0.5 text-[10px] font-mono font-semibold">
                  <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                  {scholarTier.toUpperCase()}
                </span>
              </div>

              <p className="text-xs sm:text-sm text-slate-300 font-medium">{headline}</p>

              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-4 text-xs text-slate-400 pt-0.5">
                <span className="flex items-center gap-1.5 font-mono">
                  <Mail className="w-3.5 h-3.5 text-slate-400" />
                  {email}
                </span>
                <span className="flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5 text-slate-400" />
                  Member Since {memberSince}
                </span>
                <span className="flex items-center gap-1.5 font-mono text-studio-lime text-[11px]">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  LEARNER ID: MV-STD-{user?.id || '001'}
                </span>
              </div>

              <p className="text-xs text-slate-300/90 leading-relaxed max-w-2xl pt-2 border-t border-white/10">
                {bio}
              </p>

              {focusTags.length > 0 && (
                <div className="flex flex-wrap items-center justify-center sm:justify-start gap-1.5 pt-1">
                  {focusTags.map((tag) => (
                    <span
                      key={tag}
                      className="px-2.5 py-0.5 rounded-lg bg-white/10 text-slate-200 border border-white/10 font-mono text-[10px]"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Quick Learner Actions */}
          <div className="flex flex-wrap items-center justify-center lg:justify-end gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setIsEditingBio((prev) => !prev)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-studio-lime hover:bg-lime-400 text-slate-950 text-xs font-bold transition shadow-lg shadow-studio-lime/20 cursor-pointer"
            >
              <Edit3 className="w-3.5 h-3.5" />
              <span>{isEditingBio ? 'Cancel Edit' : 'Edit Profile'}</span>
            </button>

            <Link
              to="/student/dashboard?view=certificates"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-semibold transition border border-white/15"
            >
              <Award className="w-3.5 h-3.5 text-studio-lime" />
              <span>Certificates ({certificates.length})</span>
            </Link>

            <button
              type="button"
              onClick={() => {
                navigator.clipboard?.writeText(window.location.href).catch(() => {});
                onShowToast('Student portfolio link copied to clipboard');
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-semibold transition border border-white/15 cursor-pointer"
            >
              <Share2 className="w-3.5 h-3.5 text-slate-200" />
              <span>Share Portfolio</span>
            </button>

            <button
              type="button"
              onClick={onLogout}
              disabled={isLoggingOut}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-rose-500/20 border border-rose-400/30 text-xs font-semibold text-rose-200 hover:bg-rose-500/30 transition disabled:opacity-50 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>{isLoggingOut ? 'Signing out...' : 'Log Out'}</span>
            </button>
          </div>
        </div>

        {/* Inline Profile Customizer Drawer */}
        {isEditingBio && (
          <form
            onSubmit={handleSaveProfilePrefs}
            className="relative z-10 mt-6 pt-5 border-t border-white/15 grid grid-cols-1 md:grid-cols-2 gap-4"
          >
            <div>
              <label className="block text-[11px] font-mono uppercase tracking-wider text-slate-300 mb-1">
                Portfolio Headline
              </label>
              <input
                type="text"
                value={headline}
                onChange={(e) => setHeadline(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-white/10 border border-white/20 text-xs text-white placeholder:text-slate-400 focus:outline-none focus:border-studio-lime"
              />
            </div>

            <div>
              <label className="block text-[11px] font-mono uppercase tracking-wider text-slate-300 mb-1">
                Focus Tracks (comma-separated)
              </label>
              <input
                type="text"
                value={focusTagsText}
                onChange={(e) => setFocusTagsText(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-white/10 border border-white/20 text-xs text-white placeholder:text-slate-400 focus:outline-none focus:border-studio-lime"
              />
            </div>

            <div className="md:col-span-2">
              <label className="block text-[11px] font-mono uppercase tracking-wider text-slate-300 mb-1">
                About &amp; Learning Goals
              </label>
              <textarea
                rows={2}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-white/10 border border-white/20 text-xs text-white placeholder:text-slate-400 focus:outline-none focus:border-studio-lime"
              />
            </div>

            <div className="md:col-span-2 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setIsEditingBio(false)}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-xs text-slate-200 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
                <span>Cancel</span>
              </button>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-studio-lime hover:bg-lime-400 text-slate-950 text-xs font-bold cursor-pointer"
              >
                <Save className="w-3.5 h-3.5" />
                <span>Save Profile</span>
              </button>
            </div>
          </form>
        )}
      </div>

      {/* 2. Real-Data Student Telemetry KPIs */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
        <div className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-xs">
          <span className="mono text-[10px] font-bold text-slate-400 uppercase block mb-1">
            Enrolled Courses
          </span>
          <span className="text-xl sm:text-2xl font-extrabold text-slate-900">
            {mergedCourses.length} {mergedCourses.length === 1 ? 'Course' : 'Courses'}
          </span>
          <small className="text-xs text-slate-500 block mt-1">
            {completedCoursesCount} Completed &bull;{' '}
            {Math.max(0, mergedCourses.length - completedCoursesCount)} Active
          </small>
        </div>

        <div className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-xs">
          <span className="mono text-[10px] font-bold text-slate-400 uppercase block mb-1">
            Verified Certificates
          </span>
          <span className="text-xl sm:text-2xl font-extrabold text-emerald-700">
            {certificates.length} {certificates.length === 1 ? 'Credential' : 'Credentials'}
          </span>
          <small className="text-xs text-emerald-600 font-semibold block mt-1">
            {eligibleForCertCount > 0
              ? `${eligibleForCertCount} Ready to Claim`
              : `${averageQuizScore}% Best Quiz Avg`}
          </small>
        </div>

        <div className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-xs">
          <span className="mono text-[10px] font-bold text-slate-400 uppercase block mb-1">
            Learning Output
          </span>
          <span className="text-xl sm:text-2xl font-extrabold text-slate-900">
            {totalLessonsCompleted} {totalLessonsCompleted === 1 ? 'Lesson' : 'Lessons'}
          </span>
          <small className="text-xs text-slate-500 block mt-1">
            {passedQuizzes.length} Quizzes Passed &bull; {activeDaysCount} Active Days
          </small>
        </div>

        <div className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-xs">
          <span className="mono text-[10px] font-bold text-slate-400 uppercase block mb-1">
            Studio XP &amp; AI Quota
          </span>
          <span className="text-xl sm:text-2xl font-extrabold text-[#2f8cf0]">{totalXP} XP</span>
          <div className="mt-1.5">
            <div className="flex justify-between text-[10px] text-slate-500 font-mono mb-1">
              <span>AI Tutor Left</span>
              <span>
                {remaining}/{dailyLimit}
              </span>
            </div>
            <div className="w-full bg-slate-100 rounded-full h-1.5 overflow-hidden">
              <div
                className="h-full bg-studio-lime transition-all duration-300"
                style={{ width: `${Math.min(100, Math.max(8, 100 - quotaPercent))}%` }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* 3. Active Course Progress & Certificate Eligibility */}
      <section className="bg-white border border-slate-200/90 rounded-3xl p-6 sm:p-7 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
          <div>
            <h2 className="text-base sm:text-lg font-extrabold text-slate-900 flex items-center gap-2">
              <Compass className="w-5 h-5 text-[#2f8cf0]" />
              <span>Course Progress &amp; Certificate Readiness</span>
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Reach 80%+ score and complete module quizzes to unlock official verifiable credentials.
            </p>
          </div>
          <Link
            to="/student/courses"
            className="text-xs font-bold text-slate-900 bg-slate-100 hover:bg-slate-200 px-3.5 py-2 rounded-xl border border-slate-200 transition self-start sm:self-auto"
          >
            Explore Courses →
          </Link>
        </div>

        {isLoadingData ? (
          <div className="py-8 text-center text-xs text-slate-500 font-mono">
            Syncing enrolled tracks &amp; credentials...
          </div>
        ) : mergedCourses.length === 0 ? (
          <div className="p-8 rounded-2xl bg-slate-50 border border-dashed border-slate-200 text-center space-y-2">
            <BookOpen className="w-8 h-8 text-slate-400 mx-auto" />
            <h3 className="text-sm font-bold text-slate-800">No Enrolled Courses Yet</h3>
            <p className="text-xs text-slate-500 max-w-md mx-auto">
              Enroll in an instructor track from the catalog to start earning XP, quiz scores, and verified certificates.
            </p>
            <Link
              to="/student/courses"
              className="inline-flex items-center gap-1.5 mt-2 px-4 py-2 rounded-xl bg-[#0d0d0d] text-[#d4fb52] text-xs font-bold"
            >
              Browse Course Catalog
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {mergedCourses.map((course) => {
              const earnedCert = certificates.find(
                (c) =>
                  c.courseId === course.courseId ||
                  (Boolean(c.courseTitle) &&
                    Boolean(course.courseTitle) &&
                    c.courseTitle.toLowerCase() === course.courseTitle.toLowerCase())
              );
              const isEligible = course.progressPercent >= 80;

              return (
                <div
                  key={course.courseId}
                  className="p-4 rounded-2xl border border-slate-200 bg-slate-50/60 flex flex-col justify-between gap-3"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="text-sm font-bold text-slate-900">{course.courseTitle}</h3>
                        <p className="text-[11px] text-slate-500 mt-0.5">
                          {course.courseCode ? `${course.courseCode} · ` : ''}
                          {course.instructorName || 'Media Vanguard Faculty'}
                        </p>
                      </div>
                      <span className="text-xs font-mono font-bold text-slate-800 bg-white px-2.5 py-1 rounded-lg border border-slate-200 shrink-0">
                        {course.progressPercent}%
                      </span>
                    </div>

                    <div className="w-full bg-slate-200 rounded-full h-1.5 mt-3 overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${
                          earnedCert || course.progressPercent >= 80
                            ? 'bg-emerald-500'
                            : 'bg-[#2f8cf0]'
                        }`}
                        style={{ width: `${Math.min(100, Math.max(4, course.progressPercent))}%` }}
                      />
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-slate-200/70">
                    <span className="text-[11px] text-slate-500 font-mono">
                      {course.totalLessons > 0
                        ? `${course.completedLessons}/${course.totalLessons} lessons`
                        : course.isCompleted
                        ? 'Course complete'
                        : '80% required for certificate'}
                    </span>

                    {earnedCert ? (
                      <button
                        type="button"
                        onClick={() => setSelectedCert(earnedCert)}
                        className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 px-3 py-1.5 rounded-lg border border-emerald-200 cursor-pointer"
                      >
                        <Award className="w-3.5 h-3.5" />
                        <span>View Certificate</span>
                      </button>
                    ) : isEligible ? (
                      <button
                        type="button"
                        disabled={claimingCourseId === course.courseId}
                        onClick={() => void handleClaimCertificate(course.courseId)}
                        className="inline-flex items-center gap-1 text-xs font-bold bg-emerald-600 hover:bg-emerald-500 text-white px-3 py-1.5 rounded-lg shadow-xs cursor-pointer"
                      >
                        <Award className="w-3.5 h-3.5" />
                        <span>
                          {claimingCourseId === course.courseId ? 'Claiming...' : 'Claim Certificate'}
                        </span>
                      </button>
                    ) : (
                      <Link
                        to={`/student/courses/${course.courseId}`}
                        className="inline-flex items-center gap-1 text-xs font-bold text-slate-800 hover:underline"
                      >
                        <span>Continue</span>
                        <ExternalLink className="w-3 h-3" />
                      </Link>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* 4. Quiz Performance & Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <section className="bg-white border border-slate-200/90 rounded-3xl p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <h2 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-emerald-600" />
              <span>Assessment &amp; Quiz Record</span>
            </h2>
            <span className="text-[11px] font-mono text-slate-500">
              {passedQuizzes.length}/{quizPerformance.length} Passed
            </span>
          </div>

          {quizPerformance.length === 0 ? (
            <p className="text-xs text-slate-500 py-4">
              No quiz attempts recorded yet. Pass module quizzes with 80%+ to qualify for course certification.
            </p>
          ) : (
            <div className="space-y-2.5 max-h-64 overflow-y-auto pr-1">
              {quizPerformance.map((q) => (
                <div
                  key={q.quizId}
                  className="p-3 rounded-xl border border-slate-200 bg-slate-50/70 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-slate-900 truncate">{q.quizTitle}</div>
                    <div className="text-[11px] text-slate-500 truncate">
                      {q.courseTitle} &bull; {q.attemptsCount} attempt
                      {q.attemptsCount === 1 ? '' : 's'}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span
                      className={`text-xs font-mono font-bold px-2.5 py-1 rounded-lg border ${
                        q.passed
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          : 'bg-amber-50 text-amber-700 border-amber-200'
                      }`}
                    >
                      {Math.round(q.bestScore)}%
                    </span>
                    {q.passed && <Check className="w-4 h-4 text-emerald-600" />}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="bg-white border border-slate-200/90 rounded-3xl p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <h2 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
              <Flame className="w-4 h-4 text-orange-500" />
              <span>Recent Learning Activity</span>
            </h2>
            <span className="text-[11px] font-mono text-slate-500">Live Telemetry</span>
          </div>

          {!analytics?.recentActivity || analytics.recentActivity.length === 0 ? (
            <p className="text-xs text-slate-500 py-4">
              Your completed lessons, quiz submissions, and earned certificates will appear here in real time.
            </p>
          ) : (
            <div className="space-y-2.5 max-h-64 overflow-y-auto pr-1">
              {analytics.recentActivity.slice(0, 6).map((act) => (
                <div
                  key={act.id}
                  className="p-3 rounded-xl border border-slate-200 bg-slate-50/70 flex items-start justify-between gap-3"
                >
                  <p className="text-xs text-slate-700 leading-snug">{act.description}</p>
                  <span className="text-[10px] font-mono text-slate-400 shrink-0">
                    {new Date(act.createdAt).toLocaleDateString()}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* 5. Complete Achievements & Verified Honors Showcase */}
      <section
        className="bg-white border border-slate-200/90 rounded-3xl p-6 sm:p-8 shadow-xs space-y-6"
        aria-labelledby="achievements-heading"
      >
        <div className="flex flex-col md:flex-row md:items-center justify-between pb-4 border-b border-slate-200 gap-4">
          <div>
            <div className="flex items-center gap-2">
              <Trophy className="w-5 h-5 text-amber-500" />
              <h2
                id="achievements-heading"
                className="text-lg md:text-xl font-extrabold text-slate-900 tracking-tight"
              >
                My Achievements &amp; Verified Honors
              </h2>
            </div>
            <p className="text-xs md:text-sm text-slate-600 mt-1">
              Real-time milestones, study streaks, quiz honors, and verifiable certificates earned on Media Vanguard.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <div className="bg-slate-100 px-3.5 py-1.5 rounded-full border border-slate-200 text-xs font-semibold text-slate-700 flex items-center gap-2">
              <Award className="w-4 h-4 text-amber-600" />
              <span>
                <strong>{totalUnlocked}</strong> of {allAchievements.length} Unlocked
              </span>
            </div>

            <div className="bg-emerald-50 px-3.5 py-1.5 rounded-full border border-emerald-200 text-xs font-bold text-emerald-800 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
              <span>{totalXP} Studio XP</span>
            </div>
          </div>
        </div>

        {/* Achievement Filter Tabs */}
        <div className="flex flex-wrap items-center gap-1.5 text-xs font-semibold">
          {(
            [
              { key: 'all', label: `All Achievements (${allAchievements.length})` },
              {
                key: 'certificate',
                label: `Course Certificates (${allAchievements.filter((a) => a.category === 'certificate').length})`,
              },
              {
                key: 'skill',
                label: `Academic Milestones (${allAchievements.filter((a) => a.category === 'skill').length})`,
              },
              {
                key: 'streak',
                label: `Streaks & Momentum (${allAchievements.filter((a) => a.category === 'streak').length})`,
              },
              {
                key: 'in_progress',
                label: `In Progress (${allAchievements.filter((a) => a.category === 'in_progress').length})`,
              },
            ] as const
          ).map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setAchievementFilter(tab.key)}
              className={`px-3 py-1.5 rounded-full transition-all cursor-pointer ${
                achievementFilter === tab.key
                  ? 'bg-[#0d0d0d] text-white shadow-xs'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Achievements Grid */}
        {filteredAchievements.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredAchievements.map((item) => {
              const IconComp = item.icon;
              return (
                <div
                  key={item.id}
                  className={`relative rounded-2xl border p-5 transition-all duration-200 flex flex-col justify-between ${
                    item.isUnlocked
                      ? 'bg-white border-slate-200/90 shadow-xs hover:shadow-md hover:border-slate-400'
                      : 'bg-slate-50/70 border-slate-200/70'
                  }`}
                >
                  <div>
                    <div className="flex items-start justify-between gap-3 mb-3">
                      <div
                        className={`w-11 h-11 rounded-xl flex items-center justify-center border shrink-0 ${item.iconBg} ${item.iconColor}`}
                      >
                        <IconComp className="w-5 h-5" />
                      </div>

                      <div className="text-right">
                        <span className="inline-block text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-800 border border-slate-200">
                          +{item.xp} XP
                        </span>
                        {item.isUnlocked ? (
                          <span className="block text-[10px] text-emerald-600 font-semibold mt-0.5">
                            ✓ Unlocked
                          </span>
                        ) : (
                          <span className="block text-[10px] text-slate-400 font-mono mt-0.5">
                            {item.progressPercent}% Complete
                          </span>
                        )}
                      </div>
                    </div>

                    <span className="text-[10px] font-mono uppercase tracking-wider text-slate-400 block mb-0.5">
                      {item.track}
                    </span>
                    <h3 className="text-sm font-bold text-slate-900 leading-snug">{item.title}</h3>
                    <p className="text-xs text-slate-500 mt-2 leading-relaxed">{item.description}</p>

                    {item.skillsAcquired.length > 0 && (
                      <div className="flex flex-wrap gap-1 mt-3">
                        {item.skillsAcquired.map((skill, sIdx) => (
                          <span
                            key={sIdx}
                            className="text-[9px] font-mono px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 border border-slate-200/60"
                          >
                            {skill}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="pt-4 mt-4 border-t border-slate-100">
                    {item.isUnlocked ? (
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-[11px] text-slate-400">{item.dateEarned}</span>

                        {item.certificate ? (
                          <button
                            type="button"
                            onClick={() => setSelectedCert(item.certificate!)}
                            className="text-xs font-semibold text-studio-blue hover:underline inline-flex items-center gap-1 cursor-pointer"
                          >
                            <span>View Certificate</span>
                            <ExternalLink className="w-3 h-3" />
                          </button>
                        ) : (
                          <span className="text-[11px] font-semibold text-emerald-700">
                            Verified Honor
                          </span>
                        )}
                      </div>
                    ) : (
                      <div>
                        <div className="flex justify-between text-[11px] text-slate-500 mb-1">
                          <span>Progress</span>
                          <span className="font-mono font-bold text-slate-700">
                            {item.progressPercent}%
                          </span>
                        </div>
                        <div className="w-full bg-slate-200 rounded-full h-1.5 overflow-hidden">
                          <div
                            className="bg-amber-500 h-full rounded-full transition-all duration-300"
                            style={{ width: `${Math.min(100, item.progressPercent)}%` }}
                          />
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="p-10 text-center bg-slate-50 rounded-2xl border border-slate-200">
            <Trophy className="w-10 h-10 text-slate-300 mx-auto mb-2" />
            <h3 className="font-semibold text-slate-800 text-sm">No Matching Achievements</h3>
            <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
              Try switching category filters or clearing your search query.
            </p>
          </div>
        )}
      </section>

      {/* Official Certificate Modal */}
      {selectedCert && (
        <CertificateModal
          certificate={selectedCert}
          isOpen={Boolean(selectedCert)}
          onClose={() => setSelectedCert(null)}
        />
      )}
    </>
  );
};
