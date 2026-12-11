import React, { useState, useEffect } from 'react';
import {
  X,
  Plus,
  Video,
  FileText,
  Sparkles,
  CheckCircle2,
  Clock,
  HelpCircle,
  BookOpen,
  Award,
  AlertCircle,
  Eye,
  RefreshCw,
  Trash2,
  Edit3,
} from 'lucide-react';
import { CourseService } from '../../services/courseService';
import { apiClient } from '../../services/apiClient';
import {
  CourseModuleDetail,
  QuizDifficultyLevel,
  parseQuizQuestionMetadata,
} from '@elearning/shared';

export interface CourseCurriculumSummary {
  id: string;
  code: string;
  title: string;
  category?: string;
}

interface CourseCurriculumWorkspaceProps {
  course: CourseCurriculumSummary;
  active?: boolean;
  mode?: 'modal' | 'page';
  onModulesUpdated?: (moduleCount?: number) => void;
  onClose?: () => void;
}

export const CourseCurriculumWorkspace: React.FC<CourseCurriculumWorkspaceProps> = ({
  course,
  active = true,
  mode = 'page',
  onModulesUpdated,
  onClose,
}) => {
  const [modules, setModules] = useState<CourseModuleDetail[]>([]);
  const [isLoadingModules, setIsLoadingModules] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [isAddingModule, setIsAddingModule] = useState(false);
  const [isSavingModule, setIsSavingModule] = useState(false);

  // New module form state
  const [newModuleTitle, setNewModuleTitle] = useState('');
  const [newModuleDesc, setNewModuleDesc] = useState('');
  const [newModuleHours, setNewModuleHours] = useState(6);
  const [newModuleLab, setNewModuleLab] = useState('');
  const [isFinalModule, setIsFinalModule] = useState(false);
  const [videoUrl, setVideoUrl] = useState('');
  const [documentUrl, setDocumentUrl] = useState('');
  const [documentName, setDocumentName] = useState('');
  const [lectureNotes, setLectureNotes] = useState('');
  const [vttContent, setVttContent] = useState('');

  // Uploading & transcription states
  const [isUploadingVideo, setIsUploadingVideo] = useState(false);
  const [isTranscribingVideo, setIsTranscribingVideo] = useState(false);
  const [isUploadingDoc, setIsUploadingDoc] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  // AI Quiz Generation State
  const [generatingQuizModuleId, setGeneratingQuizModuleId] = useState<string | null>(null);
  const [generatedQuizzes, setGeneratedQuizzes] = useState<Record<string, any>>({});
  const [previewQuiz, setPreviewQuiz] = useState<any | null>(null);
  const [isLoadingPreviewQuiz, setIsLoadingPreviewQuiz] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Module Edit & Delete State
  const [editingModuleId, setEditingModuleId] = useState<string | null>(null);
  const [editModuleTitle, setEditModuleTitle] = useState('');
  const [editModuleDesc, setEditModuleDesc] = useState('');
  const [editModuleHours, setEditModuleHours] = useState(6);
  const [editModuleVideoUrl, setEditModuleVideoUrl] = useState('');
  const [editModuleDocUrl, setEditModuleDocUrl] = useState('');
  const [editModuleLectureNotes, setEditModuleLectureNotes] = useState('');
  const [editModuleVttContent, setEditModuleVttContent] = useState('');
  const [isTranscribingEditVideo, setIsTranscribingEditVideo] = useState(false);
  const [isUpdatingModule, setIsUpdatingModule] = useState(false);
  const [deletingModuleId, setDeletingModuleId] = useState<string | null>(null);

  const handleOpenQuizPreview = async (quiz: any) => {
    const hasCompleteQuestions =
      Array.isArray(quiz.questions) &&
      quiz.questions.length > 0 &&
      quiz.questions.every((q: any) => Array.isArray(q.options) && q.options.length > 0);

    if (hasCompleteQuestions) {
      setPreviewQuiz(quiz);
      return;
    }

    setIsLoadingPreviewQuiz(true);
    setPreviewQuiz({
      ...quiz,
      questions: [],
    });

    try {
      const quizId = quiz.id || quiz.moduleId;
      const res = await apiClient<any>(`/quizzes/${quizId}`);
      if (res && res.questions && res.questions.length > 0) {
        setPreviewQuiz((prev: any) => ({
          ...(prev || quiz),
          ...res,
          questions: res.questions,
        }));
      }
    } catch (err: any) {
      console.warn('Could not fetch quiz questions:', err);
    } finally {
      setIsLoadingPreviewQuiz(false);
    }
  };

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  const handleStartEditModule = (mod: CourseModuleDetail) => {
    setEditingModuleId(mod.id);
    setEditModuleTitle(mod.title);
    setEditModuleDesc(mod.description || '');
    setEditModuleHours(mod.durationHours || 6);
    setEditModuleVideoUrl(mod.videoUrl || '');
    setEditModuleDocUrl(mod.documentUrl || '');
    setEditModuleLectureNotes(mod.lectureNotes || '');
    setEditModuleVttContent('');
  };

  const handleSaveEditModule = async (e: React.FormEvent, moduleId: string) => {
    e.preventDefault();
    if (!editModuleTitle.trim() || !editModuleDesc.trim()) {
      showToast('Title and description are required.');
      return;
    }
    setIsUpdatingModule(true);
    try {
      const updated = await CourseService.updateModule(course.id, moduleId, {
        title: editModuleTitle.trim(),
        description: editModuleDesc.trim(),
        durationHours: Number(editModuleHours) || 6,
        videoUrl: editModuleVideoUrl.trim() || null,
        documentUrl: editModuleDocUrl.trim() || null,
        lectureNotes: editModuleLectureNotes.trim() || undefined,
        vttContent: editModuleVttContent.trim() || undefined,
      });
      showToast('Module updated successfully!');
      setEditingModuleId(null);
      const count = await loadCourseModules();
      if (onModulesUpdated) onModulesUpdated(updated?.modules?.length ?? count);
    } catch (err: any) {
      showToast(err?.message || 'Failed to update module.');
    } finally {
      setIsUpdatingModule(false);
    }
  };

  const handleDeleteModule = async (moduleId: string, moduleTitle: string) => {
    if (!window.confirm(`Are you sure you want to delete module "${moduleTitle}"? This cannot be undone.`)) {
      return;
    }
    setDeletingModuleId(moduleId);
    try {
      await CourseService.deleteModule(course.id, moduleId);
      showToast(`Module "${moduleTitle}" deleted.`);
      const count = await loadCourseModules();
      if (onModulesUpdated) onModulesUpdated(count);
    } catch (err: any) {
      showToast(err?.message || 'Failed to delete module.');
    } finally {
      setDeletingModuleId(null);
    }
  };

  const loadCourseModules = async (): Promise<number | undefined> => {
    setIsLoadingModules(true);
    setLoadError(null);
    try {
      const freshCourse = await CourseService.getCourse(course.id);
      if (freshCourse && Array.isArray(freshCourse.modules)) {
        setModules(freshCourse.modules as any);
        if (freshCourse.modules.length === 0) {
          setIsAddingModule(true);
        }
        const quizMap: Record<string, any> = {};
        for (const m of freshCourse.modules) {
          if ((m as any).quiz) {
            quizMap[m.id] = (m as any).quiz;
          }
        }
        setGeneratedQuizzes((prev) => ({ ...prev, ...quizMap }));
        return freshCourse.modules.length;
      }
      setModules([]);
      setIsAddingModule(true);
      return 0;
    } catch (err: any) {
      setLoadError(err?.message || 'Unable to load course modules.');
      return undefined;
    } finally {
      setIsLoadingModules(false);
    }
  };

  useEffect(() => {
    if (active && course.id) {
      setModules([]);
      setEditingModuleId(null);
      setIsAddingModule(false);
      setUploadError(null);
      setLoadError(null);
      loadCourseModules();
    }
  }, [active, course.id]);

  const transcribeVideoToNotes = async (opts: {
    videoUrl: string;
    uploadId?: number;
    title?: string;
    description?: string;
    moduleId?: string;
    target: 'new' | 'edit';
  }) => {
    if (!opts.videoUrl && !opts.uploadId) return;
    if (opts.target === 'new') {
      setIsTranscribingVideo(true);
    } else {
      setIsTranscribingEditVideo(true);
    }

    try {
      const res = await CourseService.transcribeVideo({
        videoUrl: opts.videoUrl,
        uploadId: opts.uploadId,
        title: opts.title || course.title,
        description: opts.description,
        moduleId: opts.moduleId,
        courseId: course.id,
      });
      if (res?.notesMarkdown) {
        if (opts.target === 'new') {
          setLectureNotes(res.notesMarkdown);
          setVttContent(res.vttContent || '');
        } else {
          setEditModuleLectureNotes(res.notesMarkdown);
          setEditModuleVttContent(res.vttContent || '');
        }
        showToast(`Video transcribed into study notes (${res.wordCount || 0} words)!`);
      }
    } catch (err: any) {
      console.warn('Video transcription warning:', err?.message || err);
    } finally {
      if (opts.target === 'new') {
        setIsTranscribingVideo(false);
      } else {
        setIsTranscribingEditVideo(false);
      }
    }
  };

  const handleVideoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploadingVideo(true);
    setUploadError(null);
    try {
      const res = await CourseService.uploadMediaFile(file);
      setVideoUrl(res.url);
      showToast(`Video "${file.name}" uploaded! Transcribing lecture into notes...`);
      await transcribeVideoToNotes({
        videoUrl: res.url,
        uploadId: res.id,
        title: newModuleTitle.trim() || file.name.replace(/\.[^.]+$/, ''),
        description: newModuleDesc.trim(),
        target: 'new',
      });
    } catch (err: any) {
      setUploadError(err?.message || 'Failed to upload video');
    } finally {
      setIsUploadingVideo(false);
    }
  };

  const handleEditVideoUpload = async (
    e: React.ChangeEvent<HTMLInputElement>,
    moduleId: string
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsTranscribingEditVideo(true);
    try {
      const res = await CourseService.uploadMediaFile(file);
      setEditModuleVideoUrl(res.url);
      showToast(`Video "${file.name}" uploaded! Transcribing lecture into notes...`);
      await transcribeVideoToNotes({
        videoUrl: res.url,
        uploadId: res.id,
        title: editModuleTitle.trim() || file.name.replace(/\.[^.]+$/, ''),
        description: editModuleDesc.trim(),
        moduleId,
        target: 'edit',
      });
    } catch (err: any) {
      showToast(err?.message || 'Failed to upload video');
      setIsTranscribingEditVideo(false);
    }
  };

  const handleDocumentUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploadingDoc(true);
    setUploadError(null);
    try {
      const res = await CourseService.uploadMediaFile(file);
      setDocumentUrl(res.url);
      setDocumentName(file.name);
      showToast(`Document "${file.name}" uploaded! Extracting material content...`);
      try {
        const extracted = await CourseService.extractDocument({
          documentUrl: res.url,
          documentName: file.name,
          uploadId: res.id,
          title: newModuleTitle.trim() || file.name.replace(/\.[^.]+$/, ''),
        });
        if (extracted?.contentMarkdown) {
          setLectureNotes((prev) =>
            prev && prev.trim().length > 0
              ? `${prev.trim()}\n\n---\n\n${extracted.contentMarkdown}`
              : extracted.contentMarkdown
          );
          showToast(`Extracted ${extracted.wordCount} words from "${file.name}" for student display!`);
        }
      } catch {
        // Non-blocking: document link is still attached and extracted on demand
      }
    } catch (err: any) {
      setUploadError(err?.message || 'Failed to upload document');
    } finally {
      setIsUploadingDoc(false);
    }
  };

  const handleCreateModule = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedTitle = newModuleTitle.trim();
    const trimmedDesc = newModuleDesc.trim();
    if (trimmedTitle.length < 2) {
      setUploadError('Module title must be at least 2 characters.');
      return;
    }
    if (trimmedDesc.length < 5) {
      setUploadError('Module overview must be at least 5 characters.');
      return;
    }

    setIsSavingModule(true);
    setUploadError(null);
    try {
      const updatedCourse = await CourseService.addModule(course.id, {
        title: trimmedTitle,
        description: trimmedDesc,
        durationHours: Number(newModuleHours) || 6,
        labProject: newModuleLab.trim() || undefined,
        videoUrl: videoUrl.trim() || null,
        documentUrl: documentUrl.trim() || null,
        documentName: documentName.trim() || null,
        lectureNotes: lectureNotes.trim() || null,
        vttContent: vttContent.trim() || null,
        isFinalModule,
      });

      showToast(`Module "${trimmedTitle}" added to syllabus!`);
      setIsAddingModule(false);
      setNewModuleTitle('');
      setNewModuleDesc('');
      setNewModuleHours(6);
      setNewModuleLab('');
      setIsFinalModule(false);
      setVideoUrl('');
      setDocumentUrl('');
      setDocumentName('');
      setLectureNotes('');
      setVttContent('');
      setUploadError(null);

      let moduleCount: number | undefined;
      if (updatedCourse && Array.isArray(updatedCourse.modules)) {
        setModules(updatedCourse.modules as any);
        moduleCount = updatedCourse.modules.length;
      } else {
        moduleCount = await loadCourseModules();
      }
      if (onModulesUpdated) onModulesUpdated(moduleCount);
    } catch (err: any) {
      setUploadError(err?.message || 'Failed to save module.');
    } finally {
      setIsSavingModule(false);
    }
  };

  const handleGenerateAiQuiz = async (mod: CourseModuleDetail) => {
    setGeneratingQuizModuleId(mod.id);
    try {
      const res = await CourseService.generateModuleQuiz(course.id, mod.id, {
        isFinalModule: mod.isFinalModule,
        questionCount: mod.isFinalModule ? 20 : 8,
      });

      const questionCount = res.totalQuestions || res.questions?.length || (mod.isFinalModule ? 20 : 8);
      setGeneratedQuizzes((prev) => ({
        ...prev,
        [mod.id]: res,
      }));

      showToast(`✨ Gemini generated ${questionCount} questions for "${mod.title}"!`);
      await loadCourseModules();
      if (onModulesUpdated) onModulesUpdated();
    } catch (err: any) {
      showToast(err?.message || 'AI generation encountered an error.');
    } finally {
      setGeneratingQuizModuleId(null);
    }
  };

  return (
    <div className="flex flex-col flex-1 min-h-0">
      {/* 80% Performance Banner */}
      <div className="px-6 py-2.5 bg-gradient-to-r from-emerald-50 via-teal-50 to-emerald-50 border-b border-emerald-100 flex flex-wrap items-center justify-between gap-2 text-xs text-emerald-900">
        <div className="flex items-center gap-2">
          <Award className="w-4 h-4 text-emerald-600 shrink-0" />
          <span className="font-semibold">80% Performance Certification Standard:</span>
          <span className="text-emerald-700">
            Students who achieve 80%+ across module quizzes (5-10 Qs) and the final exam (20 Qs) receive a verified course certificate.
          </span>
        </div>
        <span className="text-[10px] font-mono bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-full font-bold shrink-0">
          Pass Threshold: 80%
        </span>
      </div>

      {/* Content Body */}
      <div className={`flex-1 ${mode === 'modal' ? 'overflow-y-auto' : ''} p-6 space-y-6`}>
        {toastMessage && (
          <div className="p-3 bg-slate-900 text-white rounded-xl text-xs flex items-center justify-between shadow-lg animate-in fade-in">
            <span className="font-medium">{toastMessage}</span>
            <button onClick={() => setToastMessage(null)} className="text-slate-400 hover:text-white text-xs">
              ✕
            </button>
          </div>
        )}

        {/* Add Module Button / Form Toggle */}
        {!isAddingModule ? (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-xl border border-dashed border-slate-200 bg-slate-50/50 hover:bg-slate-50 transition-colors">
            <div>
              <h4 className="text-sm font-bold text-slate-800">Need to expand course curriculum?</h4>
              <p className="text-xs text-slate-500">
                Add a lecture module, attach video or PDF/Word study notes, and generate instant AI quizzes.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setIsAddingModule(true)}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2 bg-slate-900 hover:bg-black text-white text-xs font-semibold rounded-xl shadow-xs transition-colors cursor-pointer shrink-0"
            >
              <Plus className="w-4 h-4" />
              <span>Add Module</span>
            </button>
          </div>
        ) : (
          <form onSubmit={handleCreateModule} className="p-5 rounded-2xl border border-blue-200 bg-blue-50/20 space-y-4">
            <div className="flex items-center justify-between border-b border-blue-100 pb-2">
              <div className="flex items-center gap-2 text-blue-950 font-bold text-xs uppercase tracking-wider">
                <BookOpen className="w-4 h-4 text-blue-600" />
                <span>Author New Syllabus Module</span>
              </div>
              <button
                type="button"
                onClick={() => setIsAddingModule(false)}
                className="text-xs text-slate-500 hover:text-slate-800 cursor-pointer"
              >
                Cancel
              </button>
            </div>

            {uploadError && (
              <div className="p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                <span>{uploadError}</span>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="sm:col-span-2">
                <label className="block text-xs font-bold text-slate-700 mb-1">Module Title *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Asynchronous Messaging & Edge Stream Processing"
                  value={newModuleTitle}
                  onChange={(e) => setNewModuleTitle(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:border-slate-900 focus:outline-none bg-white font-medium"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Duration (Hours) *</label>
                <input
                  type="number"
                  min={1}
                  max={100}
                  required
                  value={newModuleHours}
                  onChange={(e) => setNewModuleHours(parseInt(e.target.value, 10) || 6)}
                  className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:border-slate-900 focus:outline-none bg-white font-mono"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Module Syllabus &amp; Overview *</label>
              <textarea
                required
                rows={2}
                placeholder="Detailed breakdown of concepts covered, topics discussed, and skills acquired..."
                value={newModuleDesc}
                onChange={(e) => setNewModuleDesc(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:border-slate-900 focus:outline-none bg-white leading-relaxed"
              />
            </div>

            {/* Final Module Toggle */}
            <div className="p-3 bg-amber-50/70 border border-amber-200 rounded-xl flex items-center justify-between gap-3">
              <div>
                <label className="text-xs font-bold text-amber-950 flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isFinalModule}
                    onChange={(e) => setIsFinalModule(e.target.checked)}
                    className="rounded border-amber-300 text-amber-600 focus:ring-amber-500 w-4 h-4 cursor-pointer"
                  />
                  <span>Designate as Final Course Assessment Module (20 Questions)</span>
                </label>
                <p className="text-[11px] text-amber-800 ml-5.5 mt-0.5">
                  When checked, Gemini AI generates a comprehensive 20-question final examination for this module.
                </p>
              </div>
              <span className="text-[10px] font-mono px-2 py-0.5 bg-amber-200 text-amber-900 rounded font-semibold shrink-0">
                {isFinalModule ? '20 Questions' : '5-10 Questions'}
              </span>
            </div>

            {/* Uploads Section: Video + Word/PDF */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
              <div className="p-3.5 bg-white border border-slate-200 rounded-xl space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                    <Video className="w-3.5 h-3.5 text-blue-600" />
                    <span>Module Lecture Video</span>
                  </span>
                  {videoUrl && <span className="text-[10px] text-emerald-600 font-semibold">✓ Attached</span>}
                </div>
                <p className="text-[11px] text-slate-500">Upload MP4/WebM video or enter direct video link.</p>

                <div className="flex items-center gap-2">
                  <label className="flex-1 cursor-pointer">
                    <span className="block text-center py-1.5 px-3 border border-slate-200 hover:border-slate-400 bg-slate-50 rounded-lg text-xs font-semibold text-slate-700">
                      {isUploadingVideo ? 'Uploading video...' : 'Select Video File (.mp4, .webm)'}
                    </span>
                    <input
                      type="file"
                      accept="video/mp4,video/webm,video/quicktime"
                      onChange={handleVideoUpload}
                      disabled={isUploadingVideo}
                      className="hidden"
                    />
                  </label>
                </div>
                <input
                  type="text"
                  placeholder="Or paste video URL (e.g. https://.../video.mp4)"
                  value={videoUrl}
                  onChange={(e) => setVideoUrl(e.target.value)}
                  className="w-full px-2.5 py-1.5 text-xs border border-slate-200 rounded-lg focus:outline-none"
                />
                {videoUrl && (
                  <button
                    type="button"
                    disabled={isTranscribingVideo}
                    onClick={() =>
                      transcribeVideoToNotes({
                        videoUrl,
                        title: newModuleTitle.trim() || course.title,
                        description: newModuleDesc.trim(),
                        target: 'new',
                      })
                    }
                    className="w-full inline-flex items-center justify-center gap-1.5 py-1.5 px-3 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 text-[11px] font-semibold cursor-pointer disabled:opacity-60"
                  >
                    <Sparkles className={`w-3.5 h-3.5 ${isTranscribingVideo ? 'animate-spin' : ''}`} />
                    <span>
                      {isTranscribingVideo
                        ? 'Transcribing Video into Notes...'
                        : lectureNotes
                        ? 'Re-transcribe Video to Notes'
                        : 'Transcribe Video to Notes'}
                    </span>
                  </button>
                )}
              </div>

              <div className="p-3.5 bg-white border border-slate-200 rounded-xl space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                    <FileText className="w-3.5 h-3.5 text-purple-600" />
                    <span>Reading Material (PDF / Word)</span>
                  </span>
                  {documentUrl && <span className="text-[10px] text-emerald-600 font-semibold">✓ Attached</span>}
                </div>
                <p className="text-[11px] text-slate-500">Upload lecture syllabus, slides, or handout (.pdf, .doc, .docx).</p>

                <div className="flex items-center gap-2">
                  <label className="flex-1 cursor-pointer">
                    <span className="block text-center py-1.5 px-3 border border-slate-200 hover:border-slate-400 bg-slate-50 rounded-lg text-xs font-semibold text-slate-700">
                      {isUploadingDoc ? 'Uploading document...' : 'Select Document (.pdf, .docx)'}
                    </span>
                    <input
                      type="file"
                      accept=".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                      onChange={handleDocumentUpload}
                      disabled={isUploadingDoc}
                      className="hidden"
                    />
                  </label>
                </div>
                <input
                  type="text"
                  placeholder="Or paste document URL (e.g. https://.../notes.pdf)"
                  value={documentUrl}
                  onChange={(e) => setDocumentUrl(e.target.value)}
                  className="w-full px-2.5 py-1.5 text-xs border border-slate-200 rounded-lg focus:outline-none"
                />
                {documentName && (
                  <div className="text-[11px] font-mono text-purple-700 bg-purple-50 px-2 py-1 rounded truncate">
                    Attached: {documentName}
                  </div>
                )}
              </div>
            </div>

            {/* Auto-Transcribed Lecture Notes Preview / Editor */}
            {(isTranscribingVideo || lectureNotes || videoUrl) && (
              <div className="p-3.5 bg-white border border-indigo-200/80 rounded-xl space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-indigo-600" />
                    <span>Transcribed Video Lecture Notes (Displayed in Student Notes Tab)</span>
                  </span>
                  {isTranscribingVideo && (
                    <span className="text-[10px] font-mono text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded-full font-semibold">
                      Transcribing audio...
                    </span>
                  )}
                </div>
                <textarea
                  rows={5}
                  placeholder={
                    isTranscribingVideo
                      ? 'Gemini AI is transcribing the video lecture into structured study notes...'
                      : 'Auto-transcribed lecture notes will appear here after uploading a video (you can also edit them directly)...'
                  }
                  value={lectureNotes}
                  onChange={(e) => setLectureNotes(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:border-slate-900 focus:outline-none bg-slate-50/50 leading-relaxed font-mono"
                />
              </div>
            )}

            {/* Submit Buttons */}
            <div className="flex items-center justify-end gap-2 pt-2 border-t border-blue-100">
              <button
                type="button"
                disabled={isSavingModule}
                onClick={() => setIsAddingModule(false)}
                className="px-3.5 py-2 text-xs font-medium text-slate-600 hover:text-slate-800 cursor-pointer disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSavingModule || isUploadingVideo || isUploadingDoc || isTranscribingVideo}
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-slate-900 hover:bg-black text-white text-xs font-semibold rounded-xl shadow-xs transition-colors cursor-pointer disabled:opacity-50"
              >
                {isSavingModule && <RefreshCw className="w-3.5 h-3.5 animate-spin" />}
                <span>{isSavingModule ? 'Saving Module...' : 'Save Module to Course'}</span>
              </button>
            </div>
          </form>
        )}

        {/* Module List */}
        <div className="space-y-3">
          <div className="flex items-center justify-between text-xs font-bold text-slate-600 uppercase tracking-wider">
            <span>Course Syllabus Modules ({modules.length})</span>
            <span className="text-[11px] text-slate-400 font-normal">
              {modules.filter((m) => m.isFinalModule).length > 0 ? '✓ Final Exam Configured' : 'Add final module for 20-Q exam'}
            </span>
          </div>

          {loadError ? (
            <div className="p-6 text-center bg-rose-50 rounded-2xl border border-rose-200 text-xs text-rose-800 space-y-2">
              <AlertCircle className="w-6 h-6 text-rose-600 mx-auto" />
              <p className="font-semibold">{loadError}</p>
              <button
                type="button"
                onClick={() => loadCourseModules()}
                className="px-3.5 py-1.5 bg-white border border-rose-200 rounded-lg font-semibold text-rose-700 hover:bg-rose-100 cursor-pointer"
              >
                Retry Loading Modules
              </button>
            </div>
          ) : isLoadingModules ? (
            <div className="p-8 text-center text-xs text-slate-500 space-y-2">
              <div className="w-6 h-6 border-2 border-slate-300 border-t-slate-800 rounded-full animate-spin mx-auto" />
              <p>Loading course modules...</p>
            </div>
          ) : modules.length === 0 ? (
            <div className="p-8 text-center bg-slate-50 rounded-2xl border border-slate-200 text-xs text-slate-500 space-y-2">
              <BookOpen className="w-8 h-8 text-slate-300 mx-auto mb-1" />
              <p className="font-semibold text-slate-700">No syllabus modules added yet.</p>
              <p>Add lectures, reading materials, and AI quizzes using the form above.</p>
              {!isAddingModule && (
                <button
                  type="button"
                  onClick={() => setIsAddingModule(true)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 mt-1 bg-slate-900 hover:bg-black text-white text-xs font-semibold rounded-xl cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add First Module</span>
                </button>
              )}
            </div>
          ) : (
            modules.map((mod, idx) => {
              const quiz = generatedQuizzes[mod.id] || (mod as any).quiz;
              const isGeneratingThis = generatingQuizModuleId === mod.id;

              return (
                <div
                  key={mod.id || idx}
                  className={`rounded-2xl border transition-all ${
                    mod.isFinalModule
                      ? 'border-amber-300 bg-gradient-to-br from-amber-50/40 to-white shadow-xs'
                      : 'border-slate-200 bg-white hover:border-slate-300'
                  }`}
                >
                  <div className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-start gap-3">
                      <span
                        className={`px-2.5 py-1 rounded-lg text-xs font-mono font-bold shrink-0 ${
                          mod.isFinalModule
                            ? 'bg-amber-100 text-amber-900 border border-amber-200'
                            : 'bg-slate-100 text-slate-800'
                        }`}
                      >
                        {mod.isFinalModule ? '⭐ FINAL' : `MOD ${mod.moduleOrder || idx + 1}`}
                      </span>

                      <div className="space-y-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h4 className="text-sm font-bold text-slate-900">{mod.title}</h4>
                          <span className="text-[11px] text-slate-500 font-mono flex items-center gap-1">
                            <Clock className="w-3 h-3" />
                            {mod.durationHours}h
                          </span>
                        </div>
                        <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed">{mod.description}</p>

                        <div className="flex items-center gap-2 pt-1 flex-wrap">
                          {mod.videoUrl && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium bg-blue-50 text-blue-700 border border-blue-100">
                              <Video className="w-3 h-3 text-blue-600" />
                              <span>Video Lecture Ready</span>
                            </span>
                          )}
                          {mod.documentUrl && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium bg-purple-50 text-purple-700 border border-purple-100">
                              <FileText className="w-3 h-3 text-purple-600" />
                              <span>{mod.documentName || 'Word / PDF Handout'}</span>
                            </span>
                          )}
                          {mod.lectureNotes && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium bg-indigo-50 text-indigo-700 border border-indigo-100">
                              <Sparkles className="w-3 h-3 text-indigo-600" />
                              <span>Notes Transcribed</span>
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0 self-end sm:self-center">
                      {quiz ? (
                        <div className="flex items-center gap-1">
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200">
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                            <span>{quiz.totalQuestions || quiz.questions?.length || (mod.isFinalModule ? 20 : 8)} Qs Ready (80% Pass)</span>
                          </span>
                          <button
                            type="button"
                            onClick={() => handleOpenQuizPreview(quiz)}
                            className="p-1.5 text-slate-500 hover:text-slate-900 rounded-lg hover:bg-slate-100 text-xs font-semibold flex items-center gap-1 cursor-pointer"
                            title="Inspect Questions & Answers"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            disabled={isGeneratingThis}
                            onClick={() => handleGenerateAiQuiz(mod)}
                            className="p-1.5 text-slate-500 hover:text-blue-700 rounded-lg hover:bg-blue-50 text-xs font-semibold flex items-center gap-1 cursor-pointer disabled:opacity-50"
                            title={
                              mod.isFinalModule
                                ? 'Regenerate 20-Q Final Exam across all modules & difficulty levels'
                                : 'Regenerate Module Quiz'
                            }
                          >
                            <RefreshCw className={`w-3.5 h-3.5 ${isGeneratingThis ? 'animate-spin text-blue-600' : ''}`} />
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          disabled={isGeneratingThis}
                          onClick={() => handleGenerateAiQuiz(mod)}
                          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all shadow-xs cursor-pointer ${
                            mod.isFinalModule
                              ? 'bg-gradient-to-r from-amber-600 to-amber-700 hover:from-amber-700 hover:to-amber-800 text-white'
                              : 'bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white'
                          }`}
                        >
                          <Sparkles className="w-3.5 h-3.5" />
                          <span>
                            {isGeneratingThis
                              ? 'Gemini Generating...'
                              : mod.isFinalModule
                              ? 'Generate 20-Q Final Exam'
                              : 'Generate 5-10 Qs with Gemini'}
                          </span>
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => handleStartEditModule(mod)}
                        className="p-1.5 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg text-xs transition cursor-pointer"
                        title="Edit Module Details"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>

                      <button
                        type="button"
                        onClick={() => handleDeleteModule(mod.id, mod.title)}
                        disabled={deletingModuleId === mod.id}
                        className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg text-xs transition cursor-pointer disabled:opacity-50"
                        title="Delete Module"
                      >
                        {deletingModuleId === mod.id ? (
                          <RefreshCw className="w-4 h-4 animate-spin text-rose-600" />
                        ) : (
                          <Trash2 className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                  </div>

                  {/* Inline Module Edit Form */}
                  {editingModuleId === mod.id && (
                    <form
                      onSubmit={(e) => handleSaveEditModule(e, mod.id)}
                      className="p-4 border-t border-slate-200 bg-slate-50/80 rounded-b-2xl space-y-3"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-slate-800">Edit Module Syllabus</span>
                        <button
                          type="button"
                          onClick={() => setEditingModuleId(null)}
                          className="text-xs text-slate-500 hover:text-slate-800 font-medium cursor-pointer"
                        >
                          Cancel
                        </button>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                        <div className="sm:col-span-3">
                          <label className="block text-[11px] font-bold text-slate-600 mb-0.5">Module Title</label>
                          <input
                            type="text"
                            required
                            value={editModuleTitle}
                            onChange={(e) => setEditModuleTitle(e.target.value)}
                            className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-bold text-slate-600 mb-0.5">Hours</label>
                          <input
                            type="number"
                            min={1}
                            max={100}
                            value={editModuleHours}
                            onChange={(e) => setEditModuleHours(Number(e.target.value) || 6)}
                            className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none"
                          />
                        </div>
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold text-slate-600 mb-0.5">Description &amp; Topics</label>
                        <textarea
                          rows={2}
                          required
                          value={editModuleDesc}
                          onChange={(e) => setEditModuleDesc(e.target.value)}
                          className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none leading-relaxed"
                        />
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div className="space-y-1.5">
                          <label className="block text-[11px] font-bold text-slate-600">Video Lecture URL or Upload</label>
                          <div className="flex items-center gap-2">
                            <input
                              type="text"
                              placeholder="https://.../video.mp4"
                              value={editModuleVideoUrl}
                              onChange={(e) => setEditModuleVideoUrl(e.target.value)}
                              className="flex-1 px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none"
                            />
                            <label className="cursor-pointer shrink-0">
                              <span className="inline-block px-2.5 py-1.5 text-[11px] font-semibold bg-white border border-slate-300 hover:border-slate-500 rounded-lg text-slate-700">
                                Upload Video
                              </span>
                              <input
                                type="file"
                                accept="video/mp4,video/webm,video/quicktime"
                                onChange={(e) => handleEditVideoUpload(e, mod.id)}
                                className="hidden"
                              />
                            </label>
                          </div>
                          {editModuleVideoUrl && (
                            <button
                              type="button"
                              disabled={isTranscribingEditVideo}
                              onClick={() =>
                                transcribeVideoToNotes({
                                  videoUrl: editModuleVideoUrl,
                                  title: editModuleTitle.trim() || mod.title,
                                  description: editModuleDesc.trim(),
                                  moduleId: mod.id,
                                  target: 'edit',
                                })
                              }
                              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 text-[11px] font-semibold cursor-pointer disabled:opacity-60"
                            >
                              <Sparkles className={`w-3 h-3 ${isTranscribingEditVideo ? 'animate-spin' : ''}`} />
                              <span>
                                {isTranscribingEditVideo ? 'Transcribing Video...' : 'Transcribe Video to Notes'}
                              </span>
                            </button>
                          )}
                        </div>
                        <div>
                          <label className="block text-[11px] font-bold text-slate-600 mb-0.5">Reading / Document URL</label>
                          <input
                            type="text"
                            placeholder="https://.../document.pdf"
                            value={editModuleDocUrl}
                            onChange={(e) => setEditModuleDocUrl(e.target.value)}
                            className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none"
                          />
                        </div>
                      </div>
                      {(editModuleLectureNotes || isTranscribingEditVideo || editModuleVideoUrl) && (
                        <div>
                          <label className="block text-[11px] font-bold text-slate-600 mb-0.5">
                            Transcribed Lecture Notes (Displayed to Students)
                          </label>
                          <textarea
                            rows={4}
                            value={editModuleLectureNotes}
                            onChange={(e) => setEditModuleLectureNotes(e.target.value)}
                            placeholder="Transcribed video lecture notes..."
                            className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none leading-relaxed font-mono"
                          />
                        </div>
                      )}
                      <div className="flex justify-end gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => setEditingModuleId(null)}
                          className="px-3 py-1.5 text-xs font-semibold text-slate-600 hover:text-slate-800 cursor-pointer"
                        >
                          Cancel
                        </button>
                        <button
                          type="submit"
                          disabled={isUpdatingModule}
                          className="px-4 py-1.5 bg-slate-900 hover:bg-black text-white text-xs font-semibold rounded-lg shadow-xs cursor-pointer flex items-center gap-1.5"
                        >
                          {isUpdatingModule && <RefreshCw className="w-3 h-3 animate-spin" />}
                          <span>Save Changes</span>
                        </button>
                      </div>
                    </form>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>

      {mode === 'modal' && onClose && (
        <div className="px-6 py-3 bg-slate-50 border-t border-slate-200 flex items-center justify-between text-xs">
          <span className="text-slate-500">
            {modules.length} modules configured for <strong className="text-slate-700">{course.code}</strong>.
          </span>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 bg-slate-900 hover:bg-black text-white rounded-xl text-xs font-semibold shadow-xs cursor-pointer"
          >
            Done
          </button>
        </div>
      )}

      {/* Preview Quiz Questions & Pedagogical Explanations */}
      {previewQuiz && (
        <div
          className={`${
            mode === 'modal' ? 'absolute inset-0 z-50' : 'fixed inset-0 z-50'
          } bg-white/95 backdrop-blur-xs flex flex-col p-6 animate-in fade-in`}
        >
          <div className="flex items-center justify-between pb-3 border-b border-slate-200 max-w-4xl w-full mx-auto">
            <div>
              <span className="text-[11px] font-mono text-emerald-700 uppercase tracking-wider font-bold">
                Verified Assessment ({previewQuiz.passingScore ?? 80}% Passing Threshold)
              </span>
              <h3 className="text-base font-bold text-slate-900">{previewQuiz.title}</h3>
            </div>
            <button
              onClick={() => setPreviewQuiz(null)}
              className="p-1.5 text-slate-400 hover:text-slate-800 rounded-lg hover:bg-slate-100 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto py-4 space-y-4 max-w-4xl w-full mx-auto">
            {isLoadingPreviewQuiz ? (
              <div className="flex flex-col items-center justify-center py-20 text-center text-slate-500 space-y-3">
                <RefreshCw className="w-8 h-8 animate-spin text-emerald-600 mx-auto" />
                <p className="text-sm font-bold text-slate-800">Loading Assessment Questions &amp; Answers...</p>
                <p className="text-xs text-slate-400">Retrieving verified rubric from the academic database.</p>
              </div>
            ) : previewQuiz.questions && previewQuiz.questions.length > 0 ? (
              previewQuiz.questions.map((q: any, i: number) => {
                const parsedMeta = parseQuizQuestionMetadata(String(q.questionText || q.question_text || ''));
                const cleanQuestionText = parsedMeta.questionText;
                const resolvedLevel = (q.difficultyLevel || parsedMeta.difficultyLevel) as
                  | QuizDifficultyLevel
                  | undefined;
                const resolvedModule = q.moduleTitle || parsedMeta.moduleTitle;
                const optionsList = Array.isArray(q.options) ? q.options : [];
                const levelBadgeStyle =
                  resolvedLevel === 'Beginner'
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                    : resolvedLevel === 'Intermediate'
                    ? 'bg-sky-50 text-sky-700 border-sky-200'
                    : resolvedLevel === 'Advanced'
                    ? 'bg-violet-50 text-violet-700 border-violet-200'
                    : '';

                return (
                <div key={q.id || i} className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 space-y-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-xs font-mono font-bold text-slate-500">Q{i + 1}.</span>
                    {resolvedLevel && (
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${levelBadgeStyle}`}>
                        {resolvedLevel}
                      </span>
                    )}
                    {resolvedModule && (
                      <span className="text-[10px] font-medium px-2 py-0.5 rounded-full bg-white border border-slate-200 text-slate-600">
                        {resolvedModule}
                      </span>
                    )}
                  </div>
                  <p className="text-xs font-semibold text-slate-900">{cleanQuestionText}</p>

                  {optionsList.length > 0 ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                      {optionsList.map((opt: any, oIdx: number) => (
                        <div
                          key={opt.id || oIdx}
                          className={`p-2 rounded-lg text-xs font-medium border ${
                            opt.isCorrect
                              ? 'bg-emerald-50 border-emerald-300 text-emerald-950 font-bold'
                              : 'bg-white border-slate-200 text-slate-700'
                          }`}
                        >
                          <span className="font-mono text-[11px] mr-1.5 text-slate-400">
                            {String.fromCharCode(65 + oIdx)}.
                          </span>
                          <span>{opt.optionText || opt.option_text || opt.text}</span>
                          {opt.isCorrect && <span className="ml-1 text-emerald-600">✓ Correct Answer</span>}
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-[11px] text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-2.5 py-1.5">
                      No answer choices found for this question. Regenerate the quiz to populate alternative answers.
                    </p>
                  )}

                  {q.explanation && (
                    <div className="text-[11px] text-slate-600 bg-white p-2.5 rounded-lg border border-slate-100 flex items-start gap-1.5 mt-2">
                      <HelpCircle className="w-3.5 h-3.5 text-blue-500 shrink-0 mt-0.5" />
                      <span><strong>Pedagogical Explanation:</strong> {q.explanation}</span>
                    </div>
                  )}
                </div>
                );
              })
            ) : (
              <div className="flex flex-col items-center justify-center py-20 text-center text-slate-400 space-y-3">
                <HelpCircle className="w-10 h-10 text-slate-300 mx-auto" />
                <div>
                  <h4 className="text-sm font-semibold text-slate-700">No Assessment Questions Found</h4>
                  <p className="text-xs text-slate-500 max-w-sm mx-auto mt-1">
                    This quiz has been attached to the curriculum, but question items are still pending authoring.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const mod = modules.find((m) => m.id === previewQuiz.moduleId);
                    setPreviewQuiz(null);
                    if (mod) handleGenerateAiQuiz(mod);
                  }}
                  className="px-4 py-2 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 text-white rounded-xl text-xs font-bold shadow-xs flex items-center gap-1.5 cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Generate Questions with Gemini AI</span>
                </button>
              </div>
            )}
          </div>

          <div className="pt-3 border-t border-slate-200 flex justify-end max-w-4xl w-full mx-auto">
            <button
              onClick={() => setPreviewQuiz(null)}
              className="px-4 py-2 bg-slate-900 text-white rounded-xl text-xs font-semibold cursor-pointer"
            >
              Close Preview
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

