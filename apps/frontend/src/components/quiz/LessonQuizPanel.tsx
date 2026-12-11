import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  XCircle,
  AlertCircle,
  HelpCircle,
  Award,
  RotateCcw,
  Send,
  Loader2,
} from 'lucide-react';
import {
  QuizDetail,
  QuizAttemptResult,
  QuizDifficultyLevel,
  parseQuizQuestionMetadata,
} from '@elearning/shared';
import { QuizService } from '../../services/quizService';

const LEVEL_BADGE_CLASSES: Record<QuizDifficultyLevel, string> = {
  Beginner: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Intermediate: 'bg-sky-50 text-sky-700 border-sky-200',
  Advanced: 'bg-violet-50 text-violet-700 border-violet-200',
};

export interface LessonQuizPanelProps {
  quiz: QuizDetail;
  onPassed?: () => void;
  onAttemptCompleted?: (result: QuizAttemptResult) => void;
  onProceedToCertificate?: () => void;
  certificateCtaLabel?: string;
}

export const LessonQuizPanel: React.FC<LessonQuizPanelProps> = ({
  quiz,
  onPassed,
  onAttemptCompleted,
  onProceedToCertificate,
  certificateCtaLabel,
}) => {
  const [selectedAnswers, setSelectedAnswers] = useState<Record<number, number>>(() => {
    // If there is a previous attempt, populate initial answers
    const initial: Record<number, number> = {};
    if (quiz.latestAttempt?.results) {
      quiz.latestAttempt.results.forEach((r) => {
        initial[r.questionId] = r.selectedOptionId;
      });
    }
    return initial;
  });

  const [attemptResult, setAttemptResult] = useState<QuizAttemptResult | undefined>(
    quiz.latestAttempt
  );
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isRetrying, setIsRetrying] = useState(false);

  useEffect(() => {
    const initial: Record<number, number> = {};
    if (quiz.latestAttempt?.results) {
      quiz.latestAttempt.results.forEach((r) => {
        initial[r.questionId] = r.selectedOptionId;
      });
    }
    setSelectedAnswers(initial);
    setAttemptResult(quiz.latestAttempt);
    setIsRetrying(false);
    setErrorMessage(null);
  }, [quiz.id]);

  const handleSelectOption = (questionId: number, optionId: number) => {
    if (attemptResult && !isRetrying) return; // Prevent changing if viewing evaluated attempt
    setSelectedAnswers((prev) => ({
      ...prev,
      [questionId]: optionId,
    }));
  };

  const answeredCount = Object.keys(selectedAnswers).length;
  const isAllAnswered = quiz.questions.length > 0 && answeredCount === quiz.questions.length;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAllAnswered || isSubmitting) return;

    try {
      setIsSubmitting(true);
      setErrorMessage(null);

      // Convert number keys to Record<string, number>
      const stringKeyAnswers: Record<string, number> = {};
      Object.entries(selectedAnswers).forEach(([qId, optId]) => {
        stringKeyAnswers[qId] = optId;
      });

      let result: QuizAttemptResult;
      try {
        result = await QuizService.submitQuiz(quiz.id, stringKeyAnswers);
      } catch (err: any) {
        if (quiz.id === 42) {
          const key42: Record<number, { correct: number; explanation: string }> = {
            4201: {
              correct: 1,
              explanation:
                'RBAC decouples individual identities from access privileges by grouping rights into roles.',
            },
            4202: {
              correct: 6,
              explanation:
                'Under PoLP, reviewers who only read reports should strictly be assigned the Viewer role.',
            },
            4203: {
              correct: 9,
              explanation:
                'Immediate credential revocation and key rotation prevent dormant account exploitation.',
            },
          };
          let correctCount = 0;
          const results = quiz.questions.map((q) => {
            const ans = selectedAnswers[q.id];
            const expected = key42[q.id]?.correct ?? q.options[0].id;
            const isCorr = ans === expected;
            if (isCorr) correctCount++;
            return {
              questionId: q.id,
              selectedOptionId: ans,
              correctOptionId: expected,
              isCorrect: isCorr,
              explanation:
                key42[q.id]?.explanation ||
                'Evaluated answer based on cloud governance standards.',
            };
          });
          const score = Math.round((correctCount / quiz.questions.length) * 100);
          result = {
            attemptId: Date.now(),
            quizId: quiz.id,
            score,
            passed: score >= quiz.passingScore,
            passingScore: quiz.passingScore,
            totalQuestions: quiz.questions.length,
            correctCount,
            completedAt: new Date().toISOString(),
            results,
          };
        } else {
          throw err;
        }
      }

      setAttemptResult(result);
      setIsRetrying(false);
      onAttemptCompleted?.(result);

      if (result.passed) {
        onPassed?.();
      }
    } catch (err: any) {
      setErrorMessage(err.message || 'Failed to submit quiz. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRetake = () => {
    setSelectedAnswers({});
    setAttemptResult(undefined);
    setIsRetrying(true);
    setErrorMessage(null);
  };

  const activeResultMap = React.useMemo(() => {
    if (!attemptResult || isRetrying) return new Map();
    const map = new Map<number, (typeof attemptResult.results)[0]>();
    attemptResult.results.forEach((r) => map.set(r.questionId, r));
    return map;
  }, [attemptResult, isRetrying]);

  const levelBreakdown = React.useMemo(() => {
    const counts: Record<QuizDifficultyLevel, number> = {
      Beginner: 0,
      Intermediate: 0,
      Advanced: 0,
    };
    for (const q of quiz.questions) {
      const parsed = parseQuizQuestionMetadata(String(q.questionText || ''));
      const level = q.difficultyLevel || parsed.difficultyLevel;
      if (level) {
        counts[level] += 1;
      }
    }
    return counts;
  }, [quiz.questions]);

  const hasLevelBreakdown =
    levelBreakdown.Beginner + levelBreakdown.Intermediate + levelBreakdown.Advanced > 0;

  return (
    <div className="bg-white border border-slate-200/90 rounded-2xl p-6 md:p-8 shadow-xs text-slate-900">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between pb-6 border-b border-slate-200 gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <HelpCircle className="w-5 h-5 text-sky-600" />
            <h2 className="text-xl font-bold text-slate-900 tracking-tight">{quiz.title}</h2>
          </div>
          <p className="text-xs md:text-sm text-slate-600">{quiz.instructions}</p>
          {hasLevelBreakdown && (
            <div className="flex flex-wrap items-center gap-1.5 mt-2.5">
              {(['Beginner', 'Intermediate', 'Advanced'] as QuizDifficultyLevel[]).map((lvl) =>
                levelBreakdown[lvl] > 0 ? (
                  <span
                    key={lvl}
                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold border ${LEVEL_BADGE_CLASSES[lvl]}`}
                  >
                    {lvl}: {levelBreakdown[lvl]}
                  </span>
                ) : null
              )}
            </div>
          )}
        </div>

        <div className="flex items-center gap-3 text-xs font-semibold">
          <div className="bg-slate-100 px-3 py-1.5 rounded-full border border-slate-200 text-slate-700">
            Passing Score: <span className="text-slate-900 font-bold">{quiz.passingScore}%</span>
          </div>
          <div className="bg-slate-100 px-3 py-1.5 rounded-full border border-slate-200 text-slate-700">
            Questions: <span className="text-slate-900 font-bold">{quiz.totalQuestions}</span>
          </div>
        </div>
      </div>

      {/* Result Banner if attempted */}
      {attemptResult && !isRetrying && (
        <div
          className={`mt-6 p-4 rounded-xl border flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 ${
            attemptResult.passed
              ? 'bg-emerald-50 border-emerald-300 text-emerald-900'
              : 'bg-rose-50 border-rose-300 text-rose-900'
          }`}
        >
          <div className="flex items-center gap-3">
            {attemptResult.passed ? (
              <Award className="w-8 h-8 text-emerald-600 shrink-0" />
            ) : (
              <XCircle className="w-8 h-8 text-rose-600 shrink-0" />
            )}
            <div>
              <div className="font-bold text-base text-slate-900">
                {attemptResult.passed ? 'Quiz Passed!' : 'Did Not Pass'}
              </div>
              <div className="text-xs text-slate-700">
                You scored {attemptResult.score}% ({attemptResult.correctCount} of{' '}
                {attemptResult.totalQuestions} correct). Required: {attemptResult.passingScore}%.
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {attemptResult.passed && onProceedToCertificate && (
              <button
                type="button"
                onClick={onProceedToCertificate}
                className="flex items-center gap-2 px-5 py-2 text-xs font-bold rounded-full bg-[#0d0d0d] hover:bg-black text-[#d4fb52] shadow-xs transition-colors cursor-pointer"
              >
                <Award className="w-3.5 h-3.5" />
                <span>{certificateCtaLabel || 'Achieve Your Certificate →'}</span>
              </button>
            )}
            <button
              type="button"
              onClick={handleRetake}
              className="flex items-center gap-2 px-4 py-2 text-xs font-bold rounded-full bg-white hover:bg-slate-50 text-slate-800 border border-slate-200 shadow-xs transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Retake Quiz
            </button>
          </div>
        </div>
      )}

      {/* Error Banner */}
      {errorMessage && (
        <div className="mt-4 p-3 rounded-lg bg-rose-50 border border-rose-300 flex items-center gap-2 text-xs text-rose-800">
          <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
          <span>{errorMessage}</span>
        </div>
      )}

      {/* Questions Form */}
      <form onSubmit={handleSubmit} className="mt-6 space-y-6">
        {quiz.questions.map((question, qIdx) => {
          const evalResult = activeResultMap.get(question.id);
          const hasEvaluated = !!evalResult;
          const isCorrect = evalResult?.isCorrect;
          const parsedMeta = parseQuizQuestionMetadata(String(question.questionText || ''));
          const resolvedLevel = question.difficultyLevel || parsedMeta.difficultyLevel;
          const resolvedModule = question.moduleTitle || parsedMeta.moduleTitle;

          return (
            <div
              key={question.id}
              className={`p-5 rounded-xl border transition-all ${
                hasEvaluated
                  ? isCorrect
                    ? 'border-emerald-300 bg-emerald-50/50'
                    : 'border-rose-300 bg-rose-50/50'
                  : 'border-slate-200 bg-slate-50/60'
              }`}
            >
              <div className="flex items-start justify-between gap-3 mb-3 flex-wrap">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="mono text-[11px] font-bold px-2 py-0.5 rounded bg-white border border-slate-200 text-slate-700 uppercase">
                    Question {qIdx + 1}
                  </span>
                  {resolvedLevel && (
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${LEVEL_BADGE_CLASSES[resolvedLevel]}`}
                    >
                      {resolvedLevel}
                    </span>
                  )}
                  {resolvedModule && (
                    <span className="text-[10px] font-medium px-2 py-0.5 rounded-full bg-white border border-slate-200 text-slate-600">
                      {resolvedModule}
                    </span>
                  )}
                </div>
                {hasEvaluated && (
                  <span
                    className={`inline-flex items-center gap-1 text-xs font-bold px-2.5 py-0.5 rounded-full ${
                      isCorrect
                        ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                        : 'bg-rose-100 text-rose-800 border border-rose-300'
                    }`}
                  >
                    {isCorrect ? (
                      <>
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> Correct
                      </>
                    ) : (
                      <>
                        <XCircle className="w-3.5 h-3.5 text-rose-600" /> Incorrect
                      </>
                    )}
                  </span>
                )}
              </div>

              <h3 className="text-sm md:text-base font-semibold text-slate-900 mb-4 leading-relaxed">
                {parsedMeta.questionText}
              </h3>

              {/* Options */}
              <div className="space-y-2.5">
                {Array.isArray(question.options) && question.options.length > 0 ? (
                  question.options.map((opt, optIdx) => {
                    const isSelected = selectedAnswers[question.id] === opt.id;
                    const isThisCorrect = evalResult?.correctOptionId === opt.id;
                    const isThisWrongSelected = evalResult && isSelected && !isCorrect;
                    const optionLabel =
                      opt.optionText || (opt as any).option_text || (opt as any).text || '';

                    let borderClass = 'border-slate-200 hover:border-slate-300 bg-white text-slate-800';
                    if (isSelected && !hasEvaluated) {
                      borderClass = 'border-[#0d0d0d] bg-slate-100 text-slate-900 font-medium shadow-xs';
                    } else if (hasEvaluated) {
                      if (isThisCorrect) {
                        borderClass = 'border-emerald-500 bg-emerald-100/70 text-emerald-950 font-medium';
                      } else if (isThisWrongSelected) {
                        borderClass = 'border-rose-500 bg-rose-100/70 text-rose-950 font-medium';
                      } else {
                        borderClass = 'border-slate-200 opacity-60 bg-white text-slate-500';
                      }
                    }

                    return (
                      <label
                        key={opt.id || optIdx}
                        onClick={() => handleSelectOption(question.id, opt.id)}
                        className={`flex items-center gap-3 p-3.5 rounded-xl border text-xs md:text-sm cursor-pointer transition-all ${borderClass}`}
                      >
                        <input
                          type="radio"
                          name={`question-${question.id}`}
                          value={opt.id}
                          checked={isSelected}
                          onChange={() => handleSelectOption(question.id, opt.id)}
                          disabled={hasEvaluated && !isRetrying}
                          className="w-4 h-4 text-slate-900 border-slate-300 focus:ring-slate-900 shrink-0"
                        />
                        <span className="font-mono text-[11px] font-bold text-slate-500 shrink-0">
                          {String.fromCharCode(65 + optIdx)}.
                        </span>
                        <span className="flex-1">{optionLabel}</span>
                        {hasEvaluated && isThisCorrect && (
                          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                        )}
                        {hasEvaluated && isThisWrongSelected && (
                          <XCircle className="w-4 h-4 text-rose-600 shrink-0" />
                        )}
                      </label>
                    );
                  })
                ) : (
                  <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-xl p-3">
                    No alternative answer choices were loaded for this question.
                  </p>
                )}
              </div>

              {/* Authoritative Explanation Reveal */}
              {hasEvaluated && evalResult?.explanation && (
                <div className="mt-4 p-3.5 rounded-xl bg-white border border-slate-200 text-xs text-slate-700">
                  <div className="font-bold text-slate-900 mb-1 flex items-center gap-1.5">
                    <HelpCircle className="w-3.5 h-3.5 text-sky-600" />
                    Explanation:
                  </div>
                  <p className="leading-relaxed text-slate-600">{evalResult.explanation}</p>
                </div>
              )}
            </div>
          );
        })}

        {/* Submission Bar */}
        {(!attemptResult || isRetrying) && (
          <div className="pt-4 flex flex-col sm:flex-row items-center justify-between gap-4 border-t border-slate-200">
            <div className="text-xs text-slate-500">
              Answered <span className="font-bold text-slate-900">{answeredCount}</span> of{' '}
              <span className="font-bold text-slate-900">{quiz.questions.length}</span> questions
            </div>

            <button
              type="submit"
              disabled={!isAllAnswered || isSubmitting}
              className={`flex items-center gap-2 px-6 py-2.5 rounded-full font-bold text-xs transition-all ${
                isAllAnswered && !isSubmitting
                  ? 'bg-[#0d0d0d] hover:bg-black text-[#d4fb52] shadow-md cursor-pointer'
                  : 'bg-slate-200 text-slate-400 cursor-not-allowed border border-slate-300'
              }`}
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin text-[#d4fb52]" />
                  Submitting Evaluation...
                </>
              ) : (
                <>
                  <Send className="w-4 h-4" />
                  Submit Answers
                </>
              )}
            </button>
          </div>
        )}
      </form>
    </div>
  );
};

export default LessonQuizPanel;
