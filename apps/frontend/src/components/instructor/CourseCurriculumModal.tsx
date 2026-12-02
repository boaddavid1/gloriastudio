import React from 'react';
import { X } from 'lucide-react';
import { CourseCurriculumWorkspace, CourseCurriculumSummary } from './CourseCurriculumWorkspace';

interface CourseCurriculumModalProps {
  isOpen: boolean;
  onClose: () => void;
  course: CourseCurriculumSummary;
  onModulesUpdated?: (moduleCount?: number) => void;
}

export const CourseCurriculumModal: React.FC<CourseCurriculumModalProps> = ({
  isOpen,
  onClose,
  course,
  onModulesUpdated,
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs font-tight">
      <div className="relative w-full max-w-4xl max-h-[92vh] bg-white rounded-2xl shadow-2xl flex flex-col overflow-hidden border border-slate-100">
        {/* Header */}
        <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between border-b border-slate-800">
          <div className="flex items-center gap-3">
            <span className="px-2 py-0.5 rounded text-[11px] font-mono bg-blue-500/20 text-blue-300 font-semibold uppercase">
              {course.code}
            </span>
            <div>
              <h2 className="text-base font-bold text-white tracking-tight leading-snug">
                {course.title} — Syllabus &amp; Modules
              </h2>
              <p className="text-xs text-slate-400">
                Author curriculum modules, upload video &amp; Word/PDF documents, and generate Gemini assessments.
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <CourseCurriculumWorkspace
          course={course}
          active={isOpen}
          mode="modal"
          onModulesUpdated={onModulesUpdated}
          onClose={onClose}
        />
      </div>
    </div>
  );
};
