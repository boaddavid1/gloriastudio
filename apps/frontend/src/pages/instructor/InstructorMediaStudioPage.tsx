import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Sparkles,
  ArrowLeft,
  FileText,
  Video,
  Subtitles,
  LayoutGrid,
  Bookmark,
  CheckCircle2,
  Trash2,
  Download,
  Copy,
  Clock,
  Plus,
  RefreshCw,
  AlertCircle,
  Eye,
  SlidersHorizontal,
  ChevronRight,
  Code2,
  GraduationCap,
  Layers,
  HelpCircle,
  X,
  ExternalLink,
  Zap,
} from 'lucide-react';
import {
  AiCourseContentProposal,
  AiLessonScript,
  AiSavedDraft,
  AiSubtitleResult,
  AiUsageSummary,
  AiVideoOutline,
} from '@elearning/shared';
import { aiService } from '../../services/aiService';
import { CourseService } from '../../services/courseService';
import { useAuth } from '../../context/AuthContext';

export const InstructorMediaStudioPage: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState<'script' | 'video' | 'subtitles' | 'curriculum' | 'drafts'>('script');
  const [usage, setUsage] = useState<AiUsageSummary | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // 1. Script Assistant State
  const [scriptTopic, setScriptTopic] = useState('Responsive Web Design with Modern CSS Grid & Flexbox');
  const [scriptDuration, setScriptDuration] = useState(15);
  const [scriptAudience, setScriptAudience] = useState<'Beginner' | 'Intermediate' | 'Advanced'>('Beginner');
  const [scriptObjectives, setScriptObjectives] = useState<string[]>([
    'Understand CSS Grid fractional units (fr) vs Flexbox axes',
    'Build a responsive mobile-first navigation bar',
    'Prevent content overflow on narrow mobile viewports',
  ]);
  const [newObjective, setNewObjective] = useState('');
  const [generatedScript, setGeneratedScript] = useState<AiLessonScript | null>(null);

  // 2. Video Planner State
  const [videoTitle, setVideoTitle] = useState('Building Fullstack Web APIs with Express & MySQL');
  const [videoDuration, setVideoDuration] = useState(12);
  const [videoConcepts, setVideoConcepts] = useState<string[]>([
    'Relational database connection pooling',
    'Parameterized prepared statements',
    'Structured error responses',
  ]);
  const [newConcept, setNewConcept] = useState('');
  const [generatedVideoOutline, setGeneratedVideoOutline] = useState<AiVideoOutline | null>(null);

  // 3. Subtitles Assistant State
  const [transcriptText, setTranscriptText] = useState(
    'Welcome to this lesson on responsive layouts. In today session, we will explore CSS Grid and Flexbox. You will learn how to design layouts that look stunning on any screen, from small smartphones in Nairobi to wide desktop monitors in Lagos. Let us dive into the code.'
  );
  const [wordsPerMinute, setWordsPerMinute] = useState(140);
  const [generatedSubtitles, setGeneratedSubtitles] = useState<AiSubtitleResult | null>(null);

  // 4. Curriculum Proposal State
  const [curriculumTopic, setCurriculumTopic] = useState('Modern Web Development for African Tech Innovators');
  const [curriculumAudience, setCurriculumAudience] = useState('Aspiring Software Engineers and ICT Students');
  const [curriculumLevel, setCurriculumLevel] = useState<'Beginner' | 'Intermediate' | 'Advanced'>('Beginner');
  const [curriculumModules, setCurriculumModules] = useState(3);
  const [generatedProposal, setGeneratedProposal] = useState<AiCourseContentProposal | null>(null);

  // 5. Drafts Library State
  const [draftsList, setDraftsList] = useState<AiSavedDraft[]>([]);
  const [selectedDraftForView, setSelectedDraftForView] = useState<AiSavedDraft | null>(null);
  const [draftTypeFilter, setDraftTypeFilter] = useState<string>('all');

  useEffect(() => {
    loadUsage();
    if (activeTab === 'drafts') {
      loadDrafts();
    }
  }, [activeTab]);

  const triggerToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  const loadUsage = async () => {
    try {
      const data = await aiService.getUsage();
      setUsage(data);
    } catch {
      // Non-blocking
    }
  };

  const loadDrafts = async () => {
    try {
      setIsLoading(true);
      const drafts = await aiService.listDrafts(
        draftTypeFilter !== 'all' ? { type: draftTypeFilter } : undefined
      );
      setDraftsList(drafts);
    } catch (err: any) {
      setErrorMessage(err?.message || 'Failed to load saved drafts.');
    } finally {
      setIsLoading(false);
    }
  };

  // Handlers for Script Generation
  const handleGenerateScript = async () => {
    if (!scriptTopic.trim()) return;
    setIsLoading(true);
    setErrorMessage(null);

    try {
      const script = await aiService.generateLessonScript({
        topic: scriptTopic,
        audienceLevel: scriptAudience,
        learningObjectives: scriptObjectives,
        targetDurationMinutes: scriptDuration,
      });
      setGeneratedScript(script);
      loadUsage();
      triggerToast('Lesson script drafted successfully!');
    } catch (err: any) {
      setErrorMessage(err?.message || 'Failed to generate lesson script.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSaveScriptDraft = async () => {
    if (!generatedScript) return;
    try {
      await aiService.saveDraft({
        generationType: 'lesson_script',
        title: `Script: ${generatedScript.topic}`,
        generatedContent: generatedScript,
        status: 'saved',
      });
      triggerToast('Script saved to drafts library!');
    } catch (err: any) {
      setErrorMessage(err?.message || 'Failed to save script.');
    }
  };

  // Handlers for Video Outline
  const handleGenerateVideoOutline = async () => {
    if (!videoTitle.trim()) return;
    setIsLoading(true);
    setErrorMessage(null);

    try {
      const outline = await aiService.generateVideoOutline({
        title: videoTitle,
        targetDurationMinutes: videoDuration,
        keyConcepts: videoConcepts,
      });
      setGeneratedVideoOutline(outline);
      loadUsage();
      triggerToast('Video lesson plan with checkpoints generated!');
    } catch (err: any) {
      setErrorMessage(err?.message || 'Failed to generate video outline.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSaveVideoDraft = async () => {
    if (!generatedVideoOutline) return;
    try {
      await aiService.saveDraft({
        generationType: 'video_outline',
        title: `Video Plan: ${generatedVideoOutline.title}`,
        generatedContent: generatedVideoOutline,
        status: 'saved',
      });
      triggerToast('Video lesson plan saved to drafts library!');
    } catch (err: any) {
      setErrorMessage(err?.message || 'Failed to save video plan.');
    }
  };

  // Handlers for Subtitles
  const handleFormatSubtitles = async () => {
    if (!transcriptText.trim()) return;
    setIsLoading(true);
    setErrorMessage(null);

    try {
      const result = await aiService.formatSubtitles({
        transcriptText,
        wordsPerMinute,
      });
      setGeneratedSubtitles(result);
      loadUsage();
      triggerToast('Transcript converted to WebVTT subtitles!');
    } catch (err: any) {
      setErrorMessage(err?.message || 'Failed to format subtitles.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleDownloadVtt = () => {
    if (!generatedSubtitles?.vttContent) return;
    const blob = new Blob([generatedSubtitles.vttContent], { type: 'text/vtt;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'lesson_subtitles.vtt';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    triggerToast('Downloaded lesson_subtitles.vtt');
  };

  const handleCopyVtt = () => {
    if (!generatedSubtitles?.vttContent) return;
    navigator.clipboard.writeText(generatedSubtitles.vttContent);
    triggerToast('Copied WebVTT content to clipboard!');
  };

  const handleSaveSubtitlesDraft = async () => {
    if (!generatedSubtitles) return;
    try {
      await aiService.saveDraft({
        generationType: 'subtitles',
        title: `Subtitles: ${transcriptText.slice(0, 40)}...`,
        generatedContent: generatedSubtitles,
        status: 'saved',
      });
      triggerToast('Subtitles saved to drafts library!');
    } catch (err: any) {
      setErrorMessage(err?.message || 'Failed to save subtitles.');
    }
  };

  // Handlers for Curriculum Proposal
  const handleGenerateCurriculum = async () => {
    if (!curriculumTopic.trim()) return;
    setIsLoading(true);
    setErrorMessage(null);

    try {
      const proposal = await aiService.generateCourseContent({
        topic: curriculumTopic,
        targetAudience: curriculumAudience,
        level: curriculumLevel,
        numberOfModules: curriculumModules,
      });
      setGeneratedProposal(proposal);
      loadUsage();
      triggerToast('Curriculum proposal generated!');
    } catch (err: any) {
      setErrorMessage(err?.message || 'Failed to generate curriculum proposal.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSaveCurriculumDraft = async () => {
    if (!generatedProposal) return;
    try {
      await aiService.saveDraft({
        generationType: 'course_content',
        title: `Curriculum: ${curriculumTopic}`,
        generatedContent: generatedProposal,
        status: 'saved',
      });
      triggerToast('Curriculum proposal saved to drafts library!');
    } catch (err: any) {
      setErrorMessage(err?.message || 'Failed to save proposal.');
    }
  };

  const [isPublishingCourse, setIsPublishingCourse] = useState(false);

  const handlePublishCourseFromProposal = async () => {
    if (!generatedProposal) return;
    try {
      setIsPublishingCourse(true);
      setErrorMessage(null);

      const title = generatedProposal.suggestedTitles?.[0] || curriculumTopic;
      const code = `CRS-${Math.random().toString(36).substring(2, 6).toUpperCase()}`;

      // 1. Create course
      const newCourse = await CourseService.createCourse({
        code,
        title,
        tagline: generatedProposal.description?.slice(0, 150) || 'Practical learning programme.',
        category: 'Software Engineering',
        level: curriculumLevel,
        durationHours: curriculumModules * 6,
        weeklyCommitmentHours: 4,
        overview: generatedProposal.description || 'Comprehensive curriculum created with Vanguard Studio.',
        learningOutcomes:
          generatedProposal.moduleOutcomes
            ?.flatMap((m) => m.lessons.map((l) => l.title))
            .slice(0, 5) || ['Master core software engineering principles and real-world architectures'],
        prerequisites: [],
        status: 'published',
      });

      // 2. Add modules
      if (newCourse && newCourse.id && generatedProposal.moduleOutcomes) {
        for (let i = 0; i < generatedProposal.moduleOutcomes.length; i++) {
          const mod = generatedProposal.moduleOutcomes[i];
          await CourseService.addModule(newCourse.id, {
            title: mod.moduleTitle,
            description: mod.lessons?.[0]?.description || `Module covering ${mod.moduleTitle}`,
            durationHours: 6,
            moduleOrder: i + 1,
          }).catch((err) => console.warn('Could not add module:', err));
        }
      }

      triggerToast(`Course "${title}" published successfully to catalogue! Redirecting...`);
      setTimeout(() => {
        navigate('/instructor/dashboard');
      }, 1500);
    } catch (err: any) {
      setErrorMessage(err?.message || 'Failed to publish course from proposal.');
    } finally {
      setIsPublishingCourse(false);
    }
  };

  // Delete Draft
  const handleDeleteDraft = async (id: number) => {
    if (!confirm('Are you sure you want to delete this AI draft?')) return;
    try {
      await aiService.deleteDraft(id);
      setDraftsList((prev) => prev.filter((d) => d.id !== id));
      if (selectedDraftForView?.id === id) {
        setSelectedDraftForView(null);
      }
      triggerToast('Draft removed from library.');
    } catch (err: any) {
      setErrorMessage(err?.message || 'Failed to delete draft.');
    }
  };

  const instructorName = user?.fullName || 'Faculty Instructor';
  const instructorInitials = instructorName
    .split(' ')
    .map((w) => w[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col font-tight selection:bg-studio-lime selection:text-slate-900">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 flex items-center space-x-2.5 rounded-2xl bg-slate-900 px-4 py-3 text-xs font-bold text-studio-lime shadow-2xl border border-slate-800 animate-in fade-in slide-in-from-bottom-2 duration-200">
          <CheckCircle2 className="h-4 w-4 text-studio-lime shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* ============================================================== */}
      {/* FIXED TOP NAVBAR */}
      {/* ============================================================== */}
      <header className="fixed top-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200/90 shadow-xs h-16 px-4 sm:px-6">
        <div className="mx-auto flex h-full max-w-7xl items-center justify-between gap-4">
          {/* Left: Brand Logo & Breadcrumb */}
          <div className="flex items-center space-x-3 sm:space-x-4 min-w-0">
            <Link
              to="/instructor/dashboard"
              className="inline-flex items-center space-x-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 hover:text-slate-900 transition-colors shadow-xs"
              title="Return to Instructor Dashboard"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Back to Dashboard</span>
            </Link>

            <div className="h-4 w-px bg-slate-200 hidden sm:block" />

            <div className="flex items-center space-x-2.5 min-w-0">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-slate-900 text-studio-lime shadow-xs">
                <Sparkles className="h-4 w-4" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <h1 className="text-sm font-bold text-slate-900 tracking-tight truncate">
                    Educational Media Studio
                  </h1>
                  <span className="hidden md:inline-block text-[10px] font-mono px-2 py-0.5 rounded-full bg-studio-lime/40 text-slate-900 font-bold border border-studio-lime/60">
                    AI-POWERED
                  </span>
                </div>
                <p className="text-[11px] text-slate-500 truncate hidden sm:block">
                  Author scripts, video checkpoint quizzes, and WebVTT subtitles
                </p>
              </div>
            </div>
          </div>

          {/* Right: AI Quota & Drafts Library */}
          <div className="flex items-center space-x-2 sm:space-x-3 shrink-0">
            {usage && (
              <div className="hidden md:flex items-center gap-1.5 rounded-xl bg-slate-100 border border-slate-200 px-3 py-1.5 text-xs text-slate-700 font-mono">
                <Zap className="w-3 h-3 text-amber-500 fill-amber-500" />
                <span>AI Quota:</span>
                <strong className="text-slate-900 font-bold">{usage.remainingRequests}</strong>
                <span className="text-slate-400">/{usage.dailyLimit} left</span>
              </div>
            )}

            <button
              onClick={() => setActiveTab('drafts')}
              className={`inline-flex items-center space-x-1.5 rounded-xl px-3.5 py-1.5 text-xs font-semibold transition-all shadow-xs cursor-pointer ${
                activeTab === 'drafts'
                  ? 'bg-slate-900 text-studio-lime border border-slate-900'
                  : 'bg-white text-slate-700 hover:bg-slate-50 border border-slate-200'
              }`}
            >
              <Bookmark className="h-3.5 w-3.5" />
              <span>Drafts Library</span>
              {draftsList.length > 0 && (
                <span className="ml-1 text-[10px] bg-studio-lime text-slate-900 font-bold px-1.5 py-0.2 rounded-full font-mono">
                  {draftsList.length}
                </span>
              )}
            </button>

            {/* User Avatar */}
            <div
              className="w-8 h-8 rounded-full bg-slate-900 text-white font-bold text-xs flex items-center justify-center shrink-0 border border-slate-200 shadow-xs"
              title={instructorName}
            >
              {instructorInitials}
            </div>
          </div>
        </div>
      </header>

      {/* Main Page Container */}
      <div className="pt-20 pb-16 flex-1 px-4 sm:px-6">
        <div className="mx-auto max-w-7xl space-y-6">
          {/* Header Banner */}
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
            <div className="space-y-1.5 max-w-3xl">
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-mono uppercase tracking-widest text-slate-500 font-bold bg-slate-100 px-2.5 py-0.5 rounded-full border border-slate-200">
                  Faculty Course Studio
                </span>
                <span className="text-xs text-slate-400 font-mono">· Production Active</span>
              </div>
              <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900">
                Instructional Media &amp; Content Studio
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                Generate pedagogical lesson scripts, checkpoint quiz timelines for video players, standard WebVTT subtitles, and full modular curriculum proposals.
              </p>
            </div>

            {usage && (
              <div className="md:hidden flex items-center gap-1.5 rounded-xl bg-slate-100 border border-slate-200 px-3 py-1.5 text-xs text-slate-700 font-mono self-start">
                <Zap className="w-3 h-3 text-amber-500 fill-amber-500" />
                <span>Daily AI Quota:</span>
                <strong className="text-slate-900 font-bold">{usage.remainingRequests}</strong> / {usage.dailyLimit}
              </div>
            )}
          </div>

          {/* Studio Navigation Segmented Tabs */}
          <div className="bg-slate-200/70 p-1.5 rounded-2xl border border-slate-200 shadow-inner flex items-center gap-1.5 overflow-x-auto scrollbar-none">
            <button
              onClick={() => setActiveTab('script')}
              className={`flex items-center space-x-2 px-4 py-2.5 text-xs font-semibold rounded-xl transition-all whitespace-nowrap cursor-pointer ${
                activeTab === 'script'
                  ? 'bg-slate-900 text-studio-lime shadow-md font-bold'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-white/60'
              }`}
            >
              <FileText className="h-4 w-4" />
              <span>Lesson Script Assistant</span>
            </button>

            <button
              onClick={() => setActiveTab('video')}
              className={`flex items-center space-x-2 px-4 py-2.5 text-xs font-semibold rounded-xl transition-all whitespace-nowrap cursor-pointer ${
                activeTab === 'video'
                  ? 'bg-slate-900 text-studio-lime shadow-md font-bold'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-white/60'
              }`}
            >
              <Video className="h-4 w-4" />
              <span>Video Checkpoint Planner</span>
            </button>

            <button
              onClick={() => setActiveTab('subtitles')}
              className={`flex items-center space-x-2 px-4 py-2.5 text-xs font-semibold rounded-xl transition-all whitespace-nowrap cursor-pointer ${
                activeTab === 'subtitles'
                  ? 'bg-slate-900 text-studio-lime shadow-md font-bold'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-white/60'
              }`}
            >
              <Subtitles className="h-4 w-4" />
              <span>WebVTT Subtitles &amp; Transcripts</span>
            </button>

            <button
              onClick={() => setActiveTab('curriculum')}
              className={`flex items-center space-x-2 px-4 py-2.5 text-xs font-semibold rounded-xl transition-all whitespace-nowrap cursor-pointer ${
                activeTab === 'curriculum'
                  ? 'bg-slate-900 text-studio-lime shadow-md font-bold'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-white/60'
              }`}
            >
              <LayoutGrid className="h-4 w-4" />
              <span>Curriculum Proposal</span>
            </button>

            <button
              onClick={() => setActiveTab('drafts')}
              className={`flex items-center space-x-2 px-4 py-2.5 text-xs font-semibold rounded-xl transition-all whitespace-nowrap ml-auto cursor-pointer ${
                activeTab === 'drafts'
                  ? 'bg-slate-900 text-studio-lime shadow-md font-bold'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-white/60'
              }`}
            >
              <Bookmark className="h-4 w-4" />
              <span>Saved Drafts</span>
              {draftsList.length > 0 && (
                <span className="ml-1 text-[10px] bg-slate-700 text-white font-mono px-1.5 py-0.2 rounded-full font-bold">
                  {draftsList.length}
                </span>
              )}
            </button>
          </div>

          {/* Error Notice */}
          {errorMessage && (
            <div className="flex items-center justify-between rounded-2xl bg-rose-50 border border-rose-200 p-4 text-xs text-rose-800 shadow-sm animate-in fade-in">
              <div className="flex items-center space-x-2">
                <AlertCircle className="h-4 w-4 text-rose-600 shrink-0" />
                <span className="font-medium">{errorMessage}</span>
              </div>
              <button
                onClick={() => setErrorMessage(null)}
                className="text-rose-600 hover:text-rose-900 font-bold cursor-pointer text-xs underline"
              >
                Dismiss
              </button>
            </div>
          )}

          {/* ============================================================== */}
          {/* TAB 1: SCRIPT ASSISTANT */}
          {/* ============================================================== */}
          {activeTab === 'script' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Left Parameters */}
              <div className="lg:col-span-5 rounded-2xl bg-white border border-slate-200 shadow-sm p-6 space-y-4">
                <div className="flex items-center space-x-2 text-slate-900 font-bold text-sm border-b border-slate-100 pb-3">
                  <div className="p-1.5 rounded-lg bg-blue-50 text-blue-600 border border-blue-200">
                    <FileText className="h-4 w-4" />
                  </div>
                  <span>Lecture Script Parameters</span>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Lesson Topic
                  </label>
                  <input
                    type="text"
                    value={scriptTopic}
                    onChange={(e) => setScriptTopic(e.target.value)}
                    placeholder="e.g. Asynchronous JavaScript &amp; Event Loop"
                    className="w-full rounded-xl bg-white border border-slate-200 px-3.5 py-2.5 text-xs text-slate-900 shadow-xs focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-900 transition-all font-medium"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1.5">
                      Target Duration (Minutes)
                    </label>
                    <input
                      type="number"
                      min={3}
                      max={60}
                      value={scriptDuration}
                      onChange={(e) => setScriptDuration(parseInt(e.target.value, 10) || 10)}
                      className="w-full rounded-xl bg-white border border-slate-200 px-3.5 py-2.5 text-xs text-slate-900 shadow-xs focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-900 transition-all font-medium"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1.5">
                      Audience Level
                    </label>
                    <select
                      value={scriptAudience}
                      onChange={(e) => setScriptAudience(e.target.value as any)}
                      className="w-full rounded-xl bg-white border border-slate-200 px-3.5 py-2.5 text-xs text-slate-900 shadow-xs focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-900 transition-all font-medium"
                    >
                      <option value="Beginner">Beginner</option>
                      <option value="Intermediate">Intermediate</option>
                      <option value="Advanced">Advanced</option>
                    </select>
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-xs font-bold text-slate-700">
                      Learning Objectives
                    </label>
                    <span className="text-[11px] font-mono text-slate-400">
                      {scriptObjectives.length}/6 items
                    </span>
                  </div>

                  <div className="space-y-1.5 mb-2.5">
                    {scriptObjectives.map((obj, idx) => (
                      <div
                        key={idx}
                        className="flex items-center justify-between rounded-xl bg-slate-50 border border-slate-200 px-3 py-2 text-xs text-slate-800 font-medium"
                      >
                        <span className="truncate pr-2">{obj}</span>
                        <button
                          onClick={() =>
                            setScriptObjectives((prev) => prev.filter((_, i) => i !== idx))
                          }
                          className="text-slate-400 hover:text-rose-600 transition-colors cursor-pointer shrink-0"
                          title="Remove objective"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>

                  {scriptObjectives.length < 6 && (
                    <div className="flex space-x-2">
                      <input
                        type="text"
                        placeholder="Add specific learning objective..."
                        value={newObjective}
                        onChange={(e) => setNewObjective(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' && newObjective.trim()) {
                            setScriptObjectives((prev) => [...prev, newObjective.trim()]);
                            setNewObjective('');
                          }
                        }}
                        className="flex-1 rounded-xl bg-white border border-slate-200 px-3.5 py-2 text-xs text-slate-900 shadow-xs focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-900 transition-all"
                      />
                      <button
                        onClick={() => {
                          if (newObjective.trim()) {
                            setScriptObjectives((prev) => [...prev, newObjective.trim()]);
                            setNewObjective('');
                          }
                        }}
                        className="rounded-xl bg-slate-100 hover:bg-slate-200 border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-800 transition-colors cursor-pointer flex items-center justify-center"
                      >
                        <Plus className="h-4 w-4" />
                      </button>
                    </div>
                  )}
                </div>

                <button
                  onClick={handleGenerateScript}
                  disabled={isLoading || !scriptTopic.trim()}
                  className="w-full flex items-center justify-center space-x-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-studio-lime font-bold text-xs py-3 px-4 shadow-sm transition-all cursor-pointer disabled:opacity-50 mt-2"
                >
                  {isLoading ? (
                    <RefreshCw className="h-4 w-4 animate-spin" />
                  ) : (
                    <Sparkles className="h-4 w-4" />
                  )}
                  <span>Generate Video Lecture Script</span>
                </button>
              </div>

              {/* Right Preview */}
              <div className="lg:col-span-7 rounded-2xl bg-white border border-slate-200 shadow-sm p-6 space-y-4 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-4">
                    <div className="flex items-center space-x-2">
                      <h3 className="text-sm font-bold text-slate-900">Generated Lecture Script Preview</h3>
                      {generatedScript && (
                        <span className="text-[10px] font-mono font-bold bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-full border border-emerald-200">
                          Ready
                        </span>
                      )}
                    </div>
                    {generatedScript && (
                      <button
                        onClick={handleSaveScriptDraft}
                        className="inline-flex items-center space-x-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-studio-lime px-3.5 py-1.5 text-xs font-bold transition-all shadow-xs cursor-pointer"
                      >
                        <Bookmark className="h-3.5 w-3.5" />
                        <span>Save to Library</span>
                      </button>
                    )}
                  </div>

                  {!generatedScript && !isLoading && (
                    <div className="flex flex-col items-center justify-center py-20 text-center text-slate-400 text-xs">
                      <div className="w-12 h-12 rounded-2xl bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-400 mb-3">
                        <FileText className="h-6 w-6" />
                      </div>
                      <p className="font-semibold text-slate-700 text-sm">No lecture script generated yet</p>
                      <p className="max-w-sm mt-1 text-slate-500">
                        Configure your lesson topic and objectives on the left and click "Generate Video Lecture Script" to draft a synchronized lesson plan.
                      </p>
                    </div>
                  )}

                  {isLoading && (
                    <div className="flex flex-col items-center justify-center py-20 text-slate-500 text-xs space-y-3">
                      <div className="w-10 h-10 rounded-full border-3 border-slate-200 border-t-slate-900 animate-spin" />
                      <p className="font-bold text-slate-800">Drafting structured lecture script with timing cues...</p>
                      <p className="text-[11px] text-slate-400">Synthesizing pedagogical explanations, visual cues, and practical demonstrations.</p>
                    </div>
                  )}

                  {generatedScript && !isLoading && (
                    <div className="space-y-4 max-h-[640px] overflow-y-auto pr-2">
                      <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 space-y-1">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-blue-700 block font-mono">
                          Introduction ({generatedScript.audienceLevel} Level · ~{generatedScript.targetDurationMinutes} min)
                        </span>
                        <p className="text-xs text-slate-700 leading-relaxed font-normal">
                          {generatedScript.introduction}
                        </p>
                      </div>

                      <div className="space-y-3">
                        <span className="text-[11px] font-bold uppercase tracking-wider text-slate-600 block font-mono">
                          Lecture Sections &amp; Synchronized Visual Cues
                        </span>
                        {generatedScript.sections?.map((sec, idx) => (
                          <div
                            key={idx}
                            className="rounded-xl bg-white border border-slate-200 p-4 space-y-2.5 shadow-xs"
                          >
                            <div className="flex items-center justify-between text-xs">
                              <span className="font-bold text-slate-900">
                                {idx + 1}. {sec.heading}
                              </span>
                              <span className="flex items-center space-x-1 text-slate-500 font-mono text-[11px] bg-slate-100 px-2 py-0.5 rounded-md border border-slate-200">
                                <Clock className="h-3 w-3 text-slate-400" />
                                <span>{sec.durationMinutes} min</span>
                              </span>
                            </div>

                            {sec.visualCue && (
                              <div className="rounded-lg bg-blue-50 border border-blue-200 px-3 py-1.5 text-xs text-blue-900 font-medium">
                                <strong className="font-bold">Visual Cue:</strong> {sec.visualCue}
                              </div>
                            )}

                            <ul className="list-disc list-inside space-y-1 text-xs text-slate-700">
                              {sec.talkingPoints?.map((pt, pIdx) => (
                                <li key={pIdx} className="leading-relaxed">{pt}</li>
                              ))}
                            </ul>
                          </div>
                        ))}
                      </div>

                      {generatedScript.practicalDemonstration && (
                        <div className="rounded-xl bg-[#0d0d0d] text-slate-100 border border-slate-800 p-4 space-y-1.5 shadow-inner">
                          <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-studio-lime block">
                            Practical Code Demonstration
                          </span>
                          <p className="text-xs text-slate-300 leading-relaxed font-mono whitespace-pre-wrap">
                            {generatedScript.practicalDemonstration}
                          </p>
                        </div>
                      )}

                      {generatedScript.recap && (
                        <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-4 space-y-1">
                          <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-emerald-800 block">
                            Recap &amp; Bridge to Next Topic
                          </span>
                          <p className="text-xs text-emerald-950 leading-relaxed">
                            {generatedScript.recap}
                          </p>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* ============================================================== */}
          {/* TAB 2: VIDEO CHECKPOINT PLANNER */}
          {/* ============================================================== */}
          {activeTab === 'video' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-5 rounded-2xl bg-white border border-slate-200 shadow-sm p-6 space-y-4">
                <div className="flex items-center space-x-2 text-slate-900 font-bold text-sm border-b border-slate-100 pb-3">
                  <div className="p-1.5 rounded-lg bg-purple-50 text-purple-600 border border-purple-200">
                    <Video className="h-4 w-4" />
                  </div>
                  <span>Video Lesson Parameters</span>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Video Title
                  </label>
                  <input
                    type="text"
                    value={videoTitle}
                    onChange={(e) => setVideoTitle(e.target.value)}
                    className="w-full rounded-xl bg-white border border-slate-200 px-3.5 py-2.5 text-xs text-slate-900 shadow-xs focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-900 transition-all font-medium"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Estimated Video Length (Minutes)
                  </label>
                  <input
                    type="number"
                    min={3}
                    max={60}
                    value={videoDuration}
                    onChange={(e) => setVideoDuration(parseInt(e.target.value, 10) || 10)}
                    className="w-full rounded-xl bg-white border border-slate-200 px-3.5 py-2.5 text-xs text-slate-900 shadow-xs focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-900 transition-all font-medium"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-xs font-bold text-slate-700">
                      Core Concepts to Highlight
                    </label>
                    <span className="text-[11px] font-mono text-slate-400">
                      {videoConcepts.length}/8 items
                    </span>
                  </div>

                  <div className="space-y-1.5 mb-2.5">
                    {videoConcepts.map((concept, idx) => (
                      <div
                        key={idx}
                        className="flex items-center justify-between rounded-xl bg-slate-50 border border-slate-200 px-3 py-2 text-xs text-slate-800 font-medium"
                      >
                        <span className="truncate pr-2">{concept}</span>
                        <button
                          onClick={() =>
                            setVideoConcepts((prev) => prev.filter((_, i) => i !== idx))
                          }
                          className="text-slate-400 hover:text-rose-600 transition-colors cursor-pointer shrink-0"
                          title="Remove concept"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>

                  {videoConcepts.length < 8 && (
                    <div className="flex space-x-2">
                      <input
                        type="text"
                        placeholder="Add core concept to evaluate..."
                        value={newConcept}
                        onChange={(e) => setNewConcept(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' && newConcept.trim()) {
                            setVideoConcepts((prev) => [...prev, newConcept.trim()]);
                            setNewConcept('');
                          }
                        }}
                        className="flex-1 rounded-xl bg-white border border-slate-200 px-3.5 py-2 text-xs text-slate-900 shadow-xs focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-900 transition-all"
                      />
                      <button
                        onClick={() => {
                          if (newConcept.trim()) {
                            setVideoConcepts((prev) => [...prev, newConcept.trim()]);
                            setNewConcept('');
                          }
                        }}
                        className="rounded-xl bg-slate-100 hover:bg-slate-200 border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-800 transition-colors cursor-pointer flex items-center justify-center"
                      >
                        <Plus className="h-4 w-4" />
                      </button>
                    </div>
                  )}
                </div>

                <button
                  onClick={handleGenerateVideoOutline}
                  disabled={isLoading || !videoTitle.trim()}
                  className="w-full flex items-center justify-center space-x-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-studio-lime font-bold text-xs py-3 px-4 shadow-sm transition-all cursor-pointer disabled:opacity-50 mt-2"
                >
                  {isLoading ? (
                    <RefreshCw className="h-4 w-4 animate-spin" />
                  ) : (
                    <Sparkles className="h-4 w-4" />
                  )}
                  <span>Generate Interactive Video Timeline</span>
                </button>
              </div>

              {/* Right Timeline Preview */}
              <div className="lg:col-span-7 rounded-2xl bg-white border border-slate-200 shadow-sm p-6 space-y-4 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-4">
                    <div className="flex items-center space-x-2">
                      <h3 className="text-sm font-bold text-slate-900">Interactive Checkpoint Timeline</h3>
                      {generatedVideoOutline && (
                        <span className="text-[10px] font-mono font-bold bg-purple-100 text-purple-800 px-2 py-0.5 rounded-full border border-purple-200">
                          {generatedVideoOutline.timeline?.length || 0} Checkpoints
                        </span>
                      )}
                    </div>
                    {generatedVideoOutline && (
                      <button
                        onClick={handleSaveVideoDraft}
                        className="inline-flex items-center space-x-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-studio-lime px-3.5 py-1.5 text-xs font-bold transition-all shadow-xs cursor-pointer"
                      >
                        <Bookmark className="h-3.5 w-3.5" />
                        <span>Save Plan</span>
                      </button>
                    )}
                  </div>

                  {!generatedVideoOutline && !isLoading && (
                    <div className="flex flex-col items-center justify-center py-20 text-center text-slate-400 text-xs">
                      <div className="w-12 h-12 rounded-2xl bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-400 mb-3">
                        <Video className="h-6 w-6" />
                      </div>
                      <p className="font-semibold text-slate-700 text-sm">No video timeline planned yet</p>
                      <p className="max-w-sm mt-1 text-slate-500">
                        Specify video title and concepts to generate an interactive timeline with in-video quiz checkpoint timestamps.
                      </p>
                    </div>
                  )}

                  {isLoading && (
                    <div className="flex flex-col items-center justify-center py-20 text-slate-500 text-xs space-y-3">
                      <div className="w-10 h-10 rounded-full border-3 border-slate-200 border-t-slate-900 animate-spin" />
                      <p className="font-bold text-slate-800">Calculating checkpoint timestamps and interactive prompts...</p>
                      <p className="text-[11px] text-slate-400">Aligning video cue points with comprehension checks.</p>
                    </div>
                  )}

                  {generatedVideoOutline && !isLoading && (
                    <div className="space-y-3 max-h-[640px] overflow-y-auto pr-2">
                      {generatedVideoOutline.timeline?.map((item, idx) => (
                        <div
                          key={idx}
                          className="rounded-xl bg-white border border-slate-200 p-4 space-y-2.5 shadow-xs"
                        >
                          <div className="flex items-center justify-between">
                            <span className="font-mono text-xs font-bold text-slate-900 bg-slate-100 px-2.5 py-1 rounded-lg border border-slate-200">
                              ⏱ {item.timestampRange}
                            </span>
                            <span className="text-xs text-slate-500 font-medium">
                              Visual: <strong className="text-slate-800">{item.visualFocus}</strong>
                            </span>
                          </div>

                          <h4 className="text-xs font-bold text-slate-900">{item.sectionTitle}</h4>

                          {item.suggestedCheckpoint && (
                            <div className="rounded-xl bg-amber-50 border border-amber-200 p-3 text-xs text-amber-950 space-y-1">
                              <div className="flex items-center space-x-1.5 font-bold text-amber-900 text-[11px] font-mono">
                                <Sparkles className="h-3.5 w-3.5 text-amber-600" />
                                <span>INTERACTIVE CHECKPOINT: {item.suggestedCheckpoint.type.toUpperCase()}</span>
                              </div>
                              <p className="text-slate-700 leading-relaxed font-normal">{item.suggestedCheckpoint.prompt}</p>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* ============================================================== */}
          {/* TAB 3: SUBTITLE ASSISTANT */}
          {/* ============================================================== */}
          {activeTab === 'subtitles' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-6 rounded-2xl bg-white border border-slate-200 shadow-sm p-6 space-y-4">
                <div className="flex items-center space-x-2 text-slate-900 font-bold text-sm border-b border-slate-100 pb-3">
                  <div className="p-1.5 rounded-lg bg-emerald-50 text-emerald-600 border border-emerald-200">
                    <Subtitles className="h-4 w-4" />
                  </div>
                  <span>Transcript Input</span>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Spoken Audio / Video Transcript
                  </label>
                  <textarea
                    rows={8}
                    value={transcriptText}
                    onChange={(e) => setTranscriptText(e.target.value)}
                    placeholder="Paste lecture transcript or lecture notes here..."
                    className="w-full rounded-xl bg-white border border-slate-200 p-3.5 text-xs text-slate-900 shadow-xs focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-900 transition-all font-normal leading-relaxed"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-xs font-bold text-slate-700">
                      Pacing Speech Rate
                    </label>
                    <span className="text-xs font-mono font-bold text-slate-900 bg-slate-100 px-2 py-0.5 rounded-md border border-slate-200">
                      {wordsPerMinute} WPM
                    </span>
                  </div>
                  <input
                    type="range"
                    min={100}
                    max={200}
                    step={5}
                    value={wordsPerMinute}
                    onChange={(e) => setWordsPerMinute(parseInt(e.target.value, 10))}
                    className="w-full accent-slate-900 cursor-pointer"
                  />
                  <div className="flex justify-between text-[11px] text-slate-500 mt-1 font-medium">
                    <span>Deliberate (100 WPM)</span>
                    <span>Standard Academic (140 WPM)</span>
                    <span>Fast (200 WPM)</span>
                  </div>
                </div>

                <button
                  onClick={handleFormatSubtitles}
                  disabled={isLoading || !transcriptText.trim()}
                  className="w-full flex items-center justify-center space-x-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-studio-lime font-bold text-xs py-3 px-4 shadow-sm transition-all cursor-pointer disabled:opacity-50 mt-2"
                >
                  {isLoading ? (
                    <RefreshCw className="h-4 w-4 animate-spin" />
                  ) : (
                    <Sparkles className="h-4 w-4" />
                  )}
                  <span>Format into Valid WebVTT Subtitles</span>
                </button>
              </div>

              <div className="lg:col-span-6 rounded-2xl bg-white border border-slate-200 shadow-sm p-6 space-y-4 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-4">
                    <div>
                      <h3 className="text-sm font-bold text-slate-900">
                        WebVTT Subtitle Track
                      </h3>
                      {generatedSubtitles && (
                        <p className="text-[11px] text-slate-500 font-mono">
                          {generatedSubtitles.cues.length} cues · {generatedSubtitles.wordCount} words
                        </p>
                      )}
                    </div>

                    {generatedSubtitles && (
                      <div className="flex items-center space-x-2">
                        <button
                          onClick={handleCopyVtt}
                          className="inline-flex items-center space-x-1 rounded-xl bg-slate-100 hover:bg-slate-200 border border-slate-200 px-3 py-1.5 text-xs text-slate-800 font-semibold transition-colors cursor-pointer"
                          title="Copy raw WebVTT"
                        >
                          <Copy className="h-3.5 w-3.5" />
                          <span>Copy</span>
                        </button>
                        <button
                          onClick={handleDownloadVtt}
                          className="inline-flex items-center space-x-1 rounded-xl bg-slate-100 hover:bg-slate-200 border border-slate-200 px-3 py-1.5 text-xs text-slate-800 font-semibold transition-colors cursor-pointer"
                          title="Download .vtt file"
                        >
                          <Download className="h-3.5 w-3.5" />
                          <span>Download</span>
                        </button>
                        <button
                          onClick={handleSaveSubtitlesDraft}
                          className="inline-flex items-center space-x-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-studio-lime px-3.5 py-1.5 text-xs font-bold transition-all shadow-xs cursor-pointer"
                        >
                          <Bookmark className="h-3.5 w-3.5" />
                          <span>Save</span>
                        </button>
                      </div>
                    )}
                  </div>

                  {!generatedSubtitles && !isLoading && (
                    <div className="flex flex-col items-center justify-center py-20 text-center text-slate-400 text-xs">
                      <div className="w-12 h-12 rounded-2xl bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-400 mb-3">
                        <Subtitles className="h-6 w-6" />
                      </div>
                      <p className="font-semibold text-slate-700 text-sm">No WebVTT track generated yet</p>
                      <p className="max-w-sm mt-1 text-slate-500">
                        Paste a transcript and click "Format into Valid WebVTT Subtitles" to align standard timed caption cues.
                      </p>
                    </div>
                  )}

                  {isLoading && (
                    <div className="flex flex-col items-center justify-center py-20 text-slate-500 text-xs space-y-3">
                      <div className="w-10 h-10 rounded-full border-3 border-slate-200 border-t-slate-900 animate-spin" />
                      <p className="font-bold text-slate-800">Parsing speech segments and aligning WebVTT cue timings...</p>
                      <p className="text-[11px] text-slate-400">Computing millisecond cue boundaries from target WPM.</p>
                    </div>
                  )}

                  {generatedSubtitles && !isLoading && (
                    <div className="space-y-4">
                      <div className="space-y-2 max-h-[380px] overflow-y-auto pr-2">
                        {generatedSubtitles.cues.map((cue) => (
                          <div
                            key={cue.cueNumber}
                            className="rounded-xl bg-slate-50 border border-slate-200 p-3.5 text-xs space-y-1 hover:border-slate-300 transition-colors"
                          >
                            <div className="flex items-center justify-between text-[11px] text-slate-500 font-mono">
                              <span className="text-blue-700 font-bold">#{cue.cueNumber}</span>
                              <span className="font-medium bg-white px-2 py-0.5 rounded border border-slate-200">
                                {cue.startTime} &rarr; {cue.endTime}
                              </span>
                            </div>
                            <p className="text-slate-800 font-medium">{cue.text}</p>
                          </div>
                        ))}
                      </div>

                      <details className="rounded-xl bg-[#0d0d0d] text-slate-200 border border-slate-800 p-3.5 text-xs">
                        <summary className="font-bold font-mono text-studio-lime cursor-pointer select-none">
                          View Raw WebVTT File Code ▾
                        </summary>
                        <pre className="mt-3 rounded-lg bg-black/60 p-3.5 font-mono text-[11px] text-slate-300 overflow-x-auto whitespace-pre border border-white/5">
                          {generatedSubtitles.vttContent}
                        </pre>
                      </details>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* ============================================================== */}
          {/* TAB 4: CURRICULUM PROPOSAL */}
          {/* ============================================================== */}
          {activeTab === 'curriculum' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-5 rounded-2xl bg-white border border-slate-200 shadow-sm p-6 space-y-4">
                <div className="flex items-center space-x-2 text-slate-900 font-bold text-sm border-b border-slate-100 pb-3">
                  <div className="p-1.5 rounded-lg bg-amber-50 text-amber-600 border border-amber-200">
                    <LayoutGrid className="h-4 w-4" />
                  </div>
                  <span>Curriculum Parameters</span>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Proposed Subject / Topic
                  </label>
                  <input
                    type="text"
                    value={curriculumTopic}
                    onChange={(e) => setCurriculumTopic(e.target.value)}
                    className="w-full rounded-xl bg-white border border-slate-200 px-3.5 py-2.5 text-xs text-slate-900 shadow-xs focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-900 transition-all font-medium"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Target Learners
                  </label>
                  <input
                    type="text"
                    value={curriculumAudience}
                    onChange={(e) => setCurriculumAudience(e.target.value)}
                    className="w-full rounded-xl bg-white border border-slate-200 px-3.5 py-2.5 text-xs text-slate-900 shadow-xs focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-900 transition-all font-medium"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1.5">
                      Difficulty Level
                    </label>
                    <select
                      value={curriculumLevel}
                      onChange={(e) => setCurriculumLevel(e.target.value as any)}
                      className="w-full rounded-xl bg-white border border-slate-200 px-3.5 py-2.5 text-xs text-slate-900 shadow-xs focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-900 transition-all font-medium"
                    >
                      <option value="Beginner">Beginner</option>
                      <option value="Intermediate">Intermediate</option>
                      <option value="Advanced">Advanced</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1.5">
                      Modules Count
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={6}
                      value={curriculumModules}
                      onChange={(e) => setCurriculumModules(parseInt(e.target.value, 10) || 3)}
                      className="w-full rounded-xl bg-white border border-slate-200 px-3.5 py-2.5 text-xs text-slate-900 shadow-xs focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-900 transition-all font-medium"
                    />
                  </div>
                </div>

                <button
                  onClick={handleGenerateCurriculum}
                  disabled={isLoading || !curriculumTopic.trim()}
                  className="w-full flex items-center justify-center space-x-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-studio-lime font-bold text-xs py-3 px-4 shadow-sm transition-all cursor-pointer disabled:opacity-50 mt-2"
                >
                  {isLoading ? (
                    <RefreshCw className="h-4 w-4 animate-spin" />
                  ) : (
                    <Sparkles className="h-4 w-4" />
                  )}
                  <span>Generate Curriculum Proposal</span>
                </button>
              </div>

              <div className="lg:col-span-7 rounded-2xl bg-white border border-slate-200 shadow-sm p-6 space-y-4 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-4">
                    <div className="flex items-center space-x-2">
                      <h3 className="text-sm font-bold text-slate-900">Curriculum Proposal Preview</h3>
                      {generatedProposal && (
                        <span className="text-[10px] font-mono font-bold bg-amber-100 text-amber-800 px-2 py-0.5 rounded-full border border-amber-200">
                          {generatedProposal.moduleOutcomes?.length || 0} Modules
                        </span>
                      )}
                    </div>
                    {generatedProposal && (
                      <div className="flex items-center space-x-2">
                        <button
                          onClick={handleSaveCurriculumDraft}
                          className="inline-flex items-center space-x-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 px-3 py-1.5 text-xs font-semibold transition-all shadow-xs cursor-pointer"
                        >
                          <Bookmark className="h-3.5 w-3.5 text-slate-500" />
                          <span>Save Draft</span>
                        </button>
                        <button
                          onClick={handlePublishCourseFromProposal}
                          disabled={isPublishingCourse}
                          className="inline-flex items-center space-x-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-studio-lime px-3.5 py-1.5 text-xs font-bold transition-all shadow-xs cursor-pointer disabled:opacity-50"
                        >
                          {isPublishingCourse ? (
                            <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <Sparkles className="h-3.5 w-3.5 text-studio-lime" />
                          )}
                          <span>Publish to Catalogue</span>
                        </button>
                      </div>
                    )}
                  </div>

                  {!generatedProposal && !isLoading && (
                    <div className="flex flex-col items-center justify-center py-20 text-center text-slate-400 text-xs">
                      <div className="w-12 h-12 rounded-2xl bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-400 mb-3">
                        <LayoutGrid className="h-6 w-6" />
                      </div>
                      <p className="font-semibold text-slate-700 text-sm">No curriculum proposed yet</p>
                      <p className="max-w-sm mt-1 text-slate-500">
                        Specify the subject topic, learner audience, and module targets to generate a comprehensive syllabus.
                      </p>
                    </div>
                  )}

                  {isLoading && (
                    <div className="flex flex-col items-center justify-center py-20 text-slate-500 text-xs space-y-3">
                      <div className="w-10 h-10 rounded-full border-3 border-slate-200 border-t-slate-900 animate-spin" />
                      <p className="font-bold text-slate-800">Drafting modular syllabus and outcome mappings...</p>
                      <p className="text-[11px] text-slate-400">Aligning pedagogical outcomes across lessons.</p>
                    </div>
                  )}

                  {generatedProposal && !isLoading && (
                    <div className="space-y-4 max-h-[640px] overflow-y-auto pr-2">
                      <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 space-y-2">
                        <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-slate-500 block">
                          Suggested Course Titles
                        </span>
                        <div className="flex flex-wrap gap-2">
                          {generatedProposal.suggestedTitles?.map((t, idx) => (
                            <span
                              key={idx}
                              className="rounded-lg bg-white border border-slate-200 px-3 py-1 text-xs font-bold text-slate-800 shadow-xs"
                            >
                              {t}
                            </span>
                          ))}
                        </div>
                      </div>

                      <div className="rounded-xl bg-blue-50 border border-blue-200 p-4 space-y-1">
                        <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-blue-800 block">
                          Course Overview &amp; Description
                        </span>
                        <p className="text-xs text-blue-950 leading-relaxed font-normal">
                          {generatedProposal.description}
                        </p>
                      </div>

                      <div className="space-y-3">
                        <span className="text-[11px] font-bold uppercase tracking-wider text-slate-600 block font-mono">
                          Modular Course Curriculum Breakdown
                        </span>
                        {generatedProposal.moduleOutcomes?.map((mod, mIdx) => (
                          <div
                            key={mIdx}
                            className="rounded-xl bg-white border border-slate-200 p-4 space-y-2.5 shadow-xs"
                          >
                            <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                              <h4 className="text-xs font-bold text-slate-900">
                                Module {mIdx + 1}: {mod.moduleTitle}
                              </h4>
                              <span className="text-[10px] font-mono text-slate-500 bg-slate-100 px-2 py-0.5 rounded border border-slate-200">
                                {mod.lessons?.length || 0} Lessons
                              </span>
                            </div>
                            <div className="space-y-1.5 pt-1">
                              {mod.lessons?.map((les, lIdx) => (
                                <div
                                  key={lIdx}
                                  className="rounded-lg bg-slate-50 border border-slate-200 p-2.5 text-xs flex items-center justify-between gap-3"
                                >
                                  <div>
                                    <span className="font-bold text-slate-800">{les.title}</span>
                                    <p className="text-[11px] text-slate-500 mt-0.5 leading-normal">{les.description}</p>
                                  </div>
                                  <span
                                    className={`rounded px-2 py-0.5 text-[10px] uppercase font-mono font-bold shrink-0 border ${
                                      les.type === 'video'
                                        ? 'bg-purple-50 text-purple-700 border-purple-200'
                                        : les.type === 'interactive'
                                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                        : 'bg-blue-50 text-blue-700 border-blue-200'
                                    }`}
                                  >
                                    {les.type}
                                  </span>
                                </div>
                              ))}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* ============================================================== */}
          {/* TAB 5: DRAFTS LIBRARY */}
          {/* ============================================================== */}
          {activeTab === 'drafts' && (
            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
                <div>
                  <h3 className="text-base font-bold text-slate-900">Saved AI Drafts Library</h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Review, inspect, or delete your persistent instructional scripts, WebVTT subtitle tracks, and curriculum proposals.
                  </p>
                </div>

                <div className="flex items-center space-x-2 text-xs">
                  <span className="text-slate-500 font-semibold">Filter:</span>
                  <select
                    value={draftTypeFilter}
                    onChange={(e) => {
                      setDraftTypeFilter(e.target.value);
                    }}
                    className="rounded-xl bg-white border border-slate-200 px-3 py-1.5 text-xs text-slate-900 font-medium focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-900 shadow-xs"
                  >
                    <option value="all">All Content Types</option>
                    <option value="lesson_script">Lesson Scripts</option>
                    <option value="video_outline">Video Outlines</option>
                    <option value="subtitles">WebVTT Subtitles</option>
                    <option value="course_content">Course Proposals</option>
                    <option value="lesson_summary">Lesson Summaries</option>
                  </select>
                  <button
                    onClick={loadDrafts}
                    className="rounded-xl bg-slate-100 hover:bg-slate-200 border border-slate-200 p-2 text-slate-600 hover:text-slate-900 transition-colors cursor-pointer"
                    title="Refresh drafts library"
                  >
                    <RefreshCw className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {isLoading && (
                <div className="flex flex-col items-center justify-center py-20 text-slate-500 text-xs space-y-3">
                  <div className="w-10 h-10 rounded-full border-3 border-slate-200 border-t-slate-900 animate-spin" />
                  <p className="font-bold text-slate-800">Loading drafts library...</p>
                </div>
              )}

              {!isLoading && draftsList.length === 0 && (
                <div className="rounded-2xl bg-white border border-slate-200 p-16 text-center text-slate-500 text-xs space-y-2 shadow-sm">
                  <div className="w-12 h-12 rounded-2xl bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-400 mx-auto mb-2">
                    <Bookmark className="h-6 w-6" />
                  </div>
                  <p className="font-bold text-slate-900 text-sm">No saved drafts found</p>
                  <p className="max-w-sm mx-auto text-slate-500">
                    Use the studio tabs above to generate scripts, checkpoint timelines, or subtitle tracks, then click "Save to Library".
                  </p>
                </div>
              )}

              {!isLoading && draftsList.length > 0 && (
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {draftsList.map((draft) => (
                    <div
                      key={draft.id}
                      className="flex flex-col justify-between rounded-2xl bg-white border border-slate-200 p-5 space-y-4 hover:border-slate-400 hover:shadow-md transition-all shadow-sm"
                    >
                      <div className="space-y-2">
                        <div className="flex items-center justify-between text-[11px] text-slate-400">
                          <span className="rounded-full bg-slate-100 text-slate-800 px-2.5 py-0.5 uppercase font-mono font-bold border border-slate-200 text-[10px]">
                            {draft.generationType.replace('_', ' ')}
                          </span>
                          <span className="font-mono text-slate-500">{new Date(draft.createdAt).toLocaleDateString('en-GB')}</span>
                        </div>
                        <h4 className="text-sm font-bold text-slate-900 line-clamp-2">
                          {draft.title}
                        </h4>
                        {draft.promptSummary && (
                          <p className="text-xs text-slate-500 line-clamp-2 leading-relaxed">
                            {draft.promptSummary}
                          </p>
                        )}
                      </div>

                      <div className="flex items-center justify-between border-t border-slate-100 pt-3">
                        <button
                          onClick={() => setSelectedDraftForView(draft)}
                          className="inline-flex items-center space-x-1.5 text-xs text-slate-900 hover:text-blue-600 font-bold transition-colors cursor-pointer"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          <span>Inspect Content</span>
                        </button>

                        <button
                          onClick={() => handleDeleteDraft(draft.id)}
                          className="text-slate-400 hover:text-rose-600 p-1.5 rounded-lg hover:bg-rose-50 transition-colors cursor-pointer"
                          title="Delete draft"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Inspect Modal */}
              {selectedDraftForView && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-in fade-in duration-150">
                  <div className="relative flex max-h-[85vh] w-full max-w-2xl flex-col rounded-2xl bg-white border border-slate-200 p-6 space-y-4 text-slate-900 shadow-2xl animate-in zoom-in-95 duration-150">
                    <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                      <div>
                        <span className="text-[10px] font-mono font-bold uppercase text-blue-700 bg-blue-50 px-2 py-0.5 rounded border border-blue-200">
                          {selectedDraftForView.generationType}
                        </span>
                        <h3 className="text-base font-bold text-slate-900 mt-1">
                          {selectedDraftForView.title}
                        </h3>
                      </div>
                      <button
                        onClick={() => setSelectedDraftForView(null)}
                        className="rounded-xl p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-800 transition-colors cursor-pointer"
                      >
                        <X className="h-5 w-5" />
                      </button>
                    </div>

                    <div className="flex-1 overflow-y-auto pr-1">
                      <pre className="rounded-xl bg-[#0d0d0d] text-slate-200 p-4 font-mono text-xs whitespace-pre-wrap leading-relaxed border border-slate-800 shadow-inner">
                        {typeof selectedDraftForView.generatedContent === 'string'
                          ? selectedDraftForView.generatedContent
                          : JSON.stringify(selectedDraftForView.generatedContent, null, 2)}
                      </pre>
                    </div>

                    <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                      <button
                        onClick={() => {
                          const text = typeof selectedDraftForView.generatedContent === 'string'
                            ? selectedDraftForView.generatedContent
                            : JSON.stringify(selectedDraftForView.generatedContent, null, 2);
                          navigator.clipboard.writeText(text);
                          triggerToast('Copied draft content to clipboard!');
                        }}
                        className="inline-flex items-center space-x-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer border border-slate-200"
                      >
                        <Copy className="h-3.5 w-3.5" />
                        <span>Copy Draft Data</span>
                      </button>

                      <button
                        onClick={() => setSelectedDraftForView(null)}
                        className="rounded-xl bg-slate-900 hover:bg-slate-800 text-white px-4 py-2 text-xs font-bold transition-colors cursor-pointer shadow-xs"
                      >
                        Close
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
