import React, { useState } from 'react';
import {
  X,
  BookOpen,
  HelpCircle,
  Code2,
  Sparkles,
  CheckCircle2,
  AlertTriangle,
  Bookmark,
  RefreshCw,
  Info,
} from 'lucide-react';
import {
  AiLessonSummary,
  AiPracticeQuestionSet,
  AiCodeExplanation,
} from '@elearning/shared';
import { aiService } from '../../services/aiService';
import { MonacoCodeEditor } from '../playground/MonacoCodeEditor';

interface LessonAiToolsModalProps {
  isOpen: boolean;
  onClose: () => void;
  lessonId: string;
  lessonTitle: string;
  lessonContent: string;
  courseId?: string;
  currentCode?: string;
}

export const LessonAiToolsModal: React.FC<LessonAiToolsModalProps> = ({
  isOpen,
  onClose,
  lessonId,
  lessonTitle,
  lessonContent,
  courseId,
  currentCode = '',
}) => {
  const [activeTab, setActiveTab] = useState<'summary' | 'practice' | 'code'>('summary');

  // Summary State
  const [detailLevel, setDetailLevel] = useState<'concise' | 'comprehensive'>('concise');
  const [summaryData, setSummaryData] = useState<AiLessonSummary | null>(null);
  const [isSummaryLoading, setIsSummaryLoading] = useState(false);
  const [isSummarySaved, setIsSummarySaved] = useState(false);

  // Practice Questions State
  const [difficulty, setDifficulty] = useState<'Beginner' | 'Intermediate' | 'Advanced'>('Beginner');
  const [questionsData, setQuestionsData] = useState<AiPracticeQuestionSet | null>(null);
  const [isQuestionsLoading, setIsQuestionsLoading] = useState(false);
  const [selectedAnswers, setSelectedAnswers] = useState<Record<string, number>>({});
  const [revealedAnswers, setRevealedAnswers] = useState<Record<string, boolean>>({});

  // Code Explainer State
  const [codeSnippet, setCodeSnippet] = useState(currentCode);
  const [codeLanguage, setCodeLanguage] = useState<'javascript' | 'html' | 'css'>('javascript');
  const [codeExplanation, setCodeExplanation] = useState<AiCodeExplanation | null>(null);
  const [isCodeLoading, setIsCodeLoading] = useState(false);

  // General error state
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  // 1. Fetch / Generate Summary
  const handleGenerateSummary = async (level = detailLevel) => {
    setIsSummaryLoading(true);
    setError(null);
    setIsSummarySaved(false);

    try {
      const data = await aiService.summarizeLesson({
        courseId,
        lessonId,
        content: lessonContent || lessonTitle,
        detailLevel: level,
      });
      setSummaryData(data);
    } catch (err: any) {
      setError(err?.message || 'Failed to generate summary.');
    } finally {
      setIsSummaryLoading(false);
    }
  };

  // 2. Fetch / Generate Practice Questions
  const handleGenerateQuestions = async () => {
    setIsQuestionsLoading(true);
    setError(null);
    setSelectedAnswers({});
    setRevealedAnswers({});

    try {
      const data = await aiService.generatePracticeQuestions({
        topic: lessonTitle,
        difficulty,
        questionCount: 3,
        courseId,
        lessonId,
      });
      setQuestionsData(data);
    } catch (err: any) {
      setError(err?.message || 'Failed to generate practice questions.');
    } finally {
      setIsQuestionsLoading(false);
    }
  };

  // 3. Explain Code
  const handleExplainCode = async () => {
    if (!codeSnippet.trim()) return;
    setIsCodeLoading(true);
    setError(null);

    try {
      const data = await aiService.explainCode({
        code: codeSnippet,
        language: codeLanguage,
      });
      setCodeExplanation(data);
    } catch (err: any) {
      setError(err?.message || 'Failed to analyze code.');
    } finally {
      setIsCodeLoading(false);
    }
  };

  // Save Summary Draft
  const handleSaveSummary = async () => {
    if (!summaryData) return;
    try {
      await aiService.saveDraft({
        generationType: 'lesson_summary',
        title: `Summary: ${lessonTitle} (${detailLevel})`,
        courseId,
        lessonId,
        generatedContent: summaryData,
        status: 'saved',
      });
      setIsSummarySaved(true);
    } catch (err: any) {
      setError(err?.message || 'Failed to save summary draft.');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="ai-tools-title"
    >
      <div className="relative flex max-h-[90vh] w-full max-w-3xl flex-col rounded-2xl bg-slate-900 border border-slate-800 shadow-2xl text-slate-100 overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-800 px-6 py-4 bg-slate-950/80">
          <div className="flex items-center space-x-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-600/20 text-violet-400 border border-violet-500/30">
              <Sparkles className="h-5 w-5" />
            </div>
            <div>
              <h2 id="ai-tools-title" className="text-base font-semibold text-white">
                AI Learning Tools: {lessonTitle}
              </h2>
              <p className="text-xs text-slate-400">
                Summaries, interactive practice questions, and static code insights
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-2 text-slate-400 hover:bg-slate-800 hover:text-white transition"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="flex border-b border-slate-800 bg-slate-900/90 px-6">
          <button
            onClick={() => setActiveTab('summary')}
            className={`flex items-center space-x-2 border-b-2 py-3 px-4 text-xs font-medium transition ${
              activeTab === 'summary'
                ? 'border-violet-500 text-violet-400'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <BookOpen className="h-4 w-4" />
            <span>Lesson Summary & Key Concepts</span>
          </button>

          <button
            onClick={() => setActiveTab('practice')}
            className={`flex items-center space-x-2 border-b-2 py-3 px-4 text-xs font-medium transition ${
              activeTab === 'practice'
                ? 'border-violet-500 text-violet-400'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <HelpCircle className="h-4 w-4" />
            <span>Practice Questions</span>
          </button>

          <button
            onClick={() => setActiveTab('code')}
            className={`flex items-center space-x-2 border-b-2 py-3 px-4 text-xs font-medium transition ${
              activeTab === 'code'
                ? 'border-violet-500 text-violet-400'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Code2 className="h-4 w-4" />
            <span>Code Explainer</span>
          </button>
        </div>

        {/* Global Error Banner */}
        {error && (
          <div className="mx-6 mt-4 rounded-xl bg-red-950/40 border border-red-800/60 p-3 text-xs text-red-200 flex items-center justify-between">
            <span>{error}</span>
            <button onClick={() => setError(null)} className="text-red-300 hover:text-white">
              Dismiss
            </button>
          </div>
        )}

        {/* Tab Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* TAB 1: SUMMARY */}
          {activeTab === 'summary' && (
            <div className="space-y-5">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-2 text-xs">
                  <span className="text-slate-400">Detail Level:</span>
                  <div className="inline-flex rounded-lg bg-slate-800 p-0.5 border border-slate-700">
                    <button
                      onClick={() => {
                        setDetailLevel('concise');
                        handleGenerateSummary('concise');
                      }}
                      className={`px-3 py-1 rounded-md text-xs font-medium transition ${
                        detailLevel === 'concise'
                          ? 'bg-violet-600 text-white shadow-sm'
                          : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      Concise
                    </button>
                    <button
                      onClick={() => {
                        setDetailLevel('comprehensive');
                        handleGenerateSummary('comprehensive');
                      }}
                      className={`px-3 py-1 rounded-md text-xs font-medium transition ${
                        detailLevel === 'comprehensive'
                          ? 'bg-violet-600 text-white shadow-sm'
                          : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      Comprehensive
                    </button>
                  </div>
                </div>

                {!summaryData && !isSummaryLoading && (
                  <button
                    onClick={() => handleGenerateSummary()}
                    className="inline-flex items-center space-x-1.5 rounded-xl bg-violet-600 px-4 py-2 text-xs font-medium text-white hover:bg-violet-500 transition shadow-md"
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    <span>Generate AI Summary</span>
                  </button>
                )}
              </div>

              {isSummaryLoading && (
                <div className="flex flex-col items-center justify-center py-12 text-slate-400">
                  <RefreshCw className="h-6 w-6 animate-spin text-violet-400 mb-2" />
                  <p className="text-sm">Generating pedagogical summary and technical glossary...</p>
                </div>
              )}

              {summaryData && !isSummaryLoading && (
                <div className="space-y-5">
                  <div className="rounded-xl bg-slate-800/80 border border-slate-700/70 p-4">
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-violet-400 mb-2">
                      Core Concept Summary
                    </h3>
                    <p className="text-sm text-slate-200 leading-relaxed">{summaryData.summary}</p>
                  </div>

                  {summaryData.keyTakeaways && summaryData.keyTakeaways.length > 0 && (
                    <div className="rounded-xl bg-slate-800/80 border border-slate-700/70 p-4">
                      <h3 className="text-xs font-semibold uppercase tracking-wider text-emerald-400 mb-2">
                        Key Takeaways
                      </h3>
                      <ul className="space-y-1.5 text-sm text-slate-300">
                        {summaryData.keyTakeaways.map((point, idx) => (
                          <li key={idx} className="flex items-start space-x-2">
                            <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0 mt-0.5" />
                            <span>{point}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {summaryData.glossary && summaryData.glossary.length > 0 && (
                    <div className="rounded-xl bg-slate-800/80 border border-slate-700/70 p-4">
                      <h3 className="text-xs font-semibold uppercase tracking-wider text-sky-400 mb-3">
                        Plain-Language Glossary
                      </h3>
                      <div className="grid gap-2.5 sm:grid-cols-2">
                        {summaryData.glossary.map((item, idx) => (
                          <div
                            key={idx}
                            className="rounded-lg bg-slate-900/80 border border-slate-700/50 p-2.5"
                          >
                            <span className="font-semibold text-xs text-white block">
                              {item.term}
                            </span>
                            <span className="text-xs text-slate-300 mt-0.5 block">
                              {item.definition}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="flex items-center justify-between pt-2">
                    <button
                      onClick={() => handleGenerateSummary()}
                      className="inline-flex items-center space-x-1.5 text-xs text-slate-400 hover:text-white"
                    >
                      <RefreshCw className="h-3.5 w-3.5" />
                      <span>Regenerate Summary</span>
                    </button>

                    <button
                      onClick={handleSaveSummary}
                      disabled={isSummarySaved}
                      className="inline-flex items-center space-x-1.5 rounded-lg bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-200 border border-slate-700 hover:bg-slate-700 hover:text-white transition disabled:opacity-50"
                    >
                      <Bookmark className="h-3.5 w-3.5 text-violet-400" />
                      <span>{isSummarySaved ? 'Saved to Drafts' : 'Save Summary'}</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB 2: PRACTICE QUESTIONS */}
          {activeTab === 'practice' && (
            <div className="space-y-5">
              {/* Educational Disclaimer Banner */}
              <div className="flex items-start space-x-2.5 rounded-xl bg-amber-950/30 border border-amber-800/50 p-3.5 text-xs text-amber-200">
                <Info className="h-4 w-4 text-amber-400 shrink-0 mt-0.5" />
                <div>
                  <strong className="text-amber-300">Informal AI Study Questions:</strong> These
                  questions are generated for self-testing. They do not alter your official course
                  grades or formal quiz submissions.
                </div>
              </div>

              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-2 text-xs">
                  <span className="text-slate-400">Target Difficulty:</span>
                  <select
                    value={difficulty}
                    onChange={(e) => setDifficulty(e.target.value as any)}
                    className="rounded-lg bg-slate-800 border border-slate-700 px-2.5 py-1 text-xs text-white focus:outline-none focus:border-violet-500"
                  >
                    <option value="Beginner">Beginner</option>
                    <option value="Intermediate">Intermediate</option>
                    <option value="Advanced">Advanced</option>
                  </select>
                </div>

                <button
                  onClick={handleGenerateQuestions}
                  disabled={isQuestionsLoading}
                  className="inline-flex items-center space-x-1.5 rounded-xl bg-violet-600 px-4 py-2 text-xs font-medium text-white hover:bg-violet-500 transition shadow-md disabled:opacity-50"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>{questionsData ? 'Regenerate Questions' : 'Generate Practice Set'}</span>
                </button>
              </div>

              {isQuestionsLoading && (
                <div className="flex flex-col items-center justify-center py-12 text-slate-400">
                  <RefreshCw className="h-6 w-6 animate-spin text-violet-400 mb-2" />
                  <p className="text-sm">Creating pedagogical practice questions...</p>
                </div>
              )}

              {questionsData && !isQuestionsLoading && (
                <div className="space-y-4">
                  {questionsData.questions.map((q, idx) => {
                    const selectedIdx = selectedAnswers[q.id];
                    const isRevealed = revealedAnswers[q.id];
                    const isCorrect = selectedIdx === q.correctOptionIndex;

                    return (
                      <div
                        key={q.id || idx}
                        className="rounded-xl bg-slate-800/80 border border-slate-700/70 p-4 space-y-3"
                      >
                        <div className="flex items-center justify-between text-xs text-slate-400">
                          <span className="font-semibold text-violet-300">Question {idx + 1}</span>
                          <span className="rounded-full bg-slate-700/60 px-2 py-0.5 text-[11px] text-slate-300">
                            {q.difficulty}
                          </span>
                        </div>

                        <p className="text-sm font-medium text-white">{q.questionText}</p>

                        {q.options && (
                          <div className="space-y-1.5 pt-1">
                            {q.options.map((option, optIdx) => {
                              let optionClass =
                                'bg-slate-900/70 border-slate-700/60 text-slate-300 hover:bg-slate-800';

                              if (selectedIdx === optIdx) {
                                optionClass =
                                  'bg-violet-950/60 border-violet-500 text-white font-medium';
                              }

                              if (isRevealed) {
                                if (optIdx === q.correctOptionIndex) {
                                  optionClass =
                                    'bg-emerald-950/60 border-emerald-500 text-emerald-200 font-medium';
                                } else if (selectedIdx === optIdx && !isCorrect) {
                                  optionClass =
                                    'bg-red-950/60 border-red-500 text-red-200 font-medium';
                                }
                              }

                              return (
                                <button
                                  key={optIdx}
                                  onClick={() => {
                                    if (!isRevealed) {
                                      setSelectedAnswers((prev) => ({
                                        ...prev,
                                        [q.id]: optIdx,
                                      }));
                                    }
                                  }}
                                  className={`w-full text-left rounded-lg border px-3 py-2 text-xs transition ${optionClass}`}
                                >
                                  <span className="mr-2 font-mono text-slate-400">
                                    {String.fromCharCode(65 + optIdx)}.
                                  </span>
                                  {option}
                                </button>
                              );
                            })}
                          </div>
                        )}

                        <div className="flex items-center justify-between pt-2">
                          {!isRevealed ? (
                            <button
                              onClick={() => {
                                setRevealedAnswers((prev) => ({ ...prev, [q.id]: true }));
                              }}
                              disabled={selectedIdx === undefined}
                              className="text-xs font-medium text-violet-400 hover:text-violet-300 disabled:opacity-40"
                            >
                              Check Answer & Explanation
                            </button>
                          ) : (
                            <div className="w-full rounded-lg bg-slate-900/90 border border-slate-700/60 p-3 text-xs space-y-1">
                              <div className="flex items-center space-x-1.5 font-semibold">
                                {isCorrect ? (
                                  <>
                                    <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                                    <span className="text-emerald-300">Correct!</span>
                                  </>
                                ) : (
                                  <>
                                    <AlertTriangle className="h-4 w-4 text-amber-400" />
                                    <span className="text-amber-300">
                                      Not quite. Review the explanation below:
                                    </span>
                                  </>
                                )}
                              </div>
                              <p className="text-slate-300 leading-relaxed">{q.explanation}</p>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* TAB 3: CODE EXPLAINER */}
          {activeTab === 'code' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-2 text-xs">
                  <span className="text-slate-400">Snippet Language:</span>
                  <select
                    value={codeLanguage}
                    onChange={(e) => setCodeLanguage(e.target.value as any)}
                    className="rounded-lg bg-slate-800 border border-slate-700 px-2.5 py-1 text-xs text-white focus:outline-none focus:border-violet-500"
                  >
                    <option value="javascript">JavaScript / TypeScript</option>
                    <option value="html">HTML</option>
                    <option value="css">CSS</option>
                  </select>
                </div>

                <button
                  onClick={handleExplainCode}
                  disabled={isCodeLoading || !codeSnippet.trim()}
                  className="inline-flex items-center space-x-1.5 rounded-xl bg-violet-600 px-4 py-2 text-xs font-medium text-white hover:bg-violet-500 transition shadow-md disabled:opacity-50"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>Explain Code Statically</span>
                </button>
              </div>

              <div className="space-y-1.5">
                <div className="rounded-xl overflow-hidden border border-slate-700">
                  <MonacoCodeEditor
                    language={codeLanguage}
                    path={`explainer.${codeLanguage === 'javascript' ? 'js' : codeLanguage}`}
                    value={codeSnippet}
                    onChange={setCodeSnippet}
                    ariaLabel="Code Snippet Editor"
                    placeholder="Paste or write code snippet here for pedagogical review..."
                    height={190}
                    minHeight={190}
                    fontSize={12}
                    onRunShortcut={handleExplainCode}
                  />
                </div>
                <span className="text-[11px] text-slate-400">
                  Zero server execution: Analyzed statically as text for syntax, security, and best practices.
                </span>
              </div>

              {isCodeLoading && (
                <div className="flex flex-col items-center justify-center py-8 text-slate-400">
                  <RefreshCw className="h-6 w-6 animate-spin text-violet-400 mb-2" />
                  <p className="text-sm">Performing static code analysis...</p>
                </div>
              )}

              {codeExplanation && !isCodeLoading && (
                <div className="space-y-4 pt-2">
                  <div className="rounded-xl bg-slate-800/80 border border-slate-700/70 p-4">
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-violet-400 mb-1.5">
                      Overview
                    </h3>
                    <p className="text-sm text-slate-200">{codeExplanation.overview}</p>
                  </div>

                  {codeExplanation.lineByLineAnalysis &&
                    codeExplanation.lineByLineAnalysis.length > 0 && (
                      <div className="rounded-xl bg-slate-800/80 border border-slate-700/70 p-4 space-y-2">
                        <h3 className="text-xs font-semibold uppercase tracking-wider text-sky-400 mb-1.5">
                          Line-by-Line Breakdown
                        </h3>
                        {codeExplanation.lineByLineAnalysis.map((line, idx) => (
                          <div
                            key={idx}
                            className="text-xs bg-slate-900/70 p-2.5 rounded-lg border border-slate-700/40"
                          >
                            <span className="font-mono text-violet-300 font-semibold mr-2">
                              Lines {line.lineRange}:
                            </span>
                            <span className="text-slate-300">{line.explanation}</span>
                          </div>
                        ))}
                      </div>
                    )}

                  {codeExplanation.potentialIssues &&
                    codeExplanation.potentialIssues.length > 0 && (
                      <div className="rounded-xl bg-slate-800/80 border border-slate-700/70 p-4 space-y-2">
                        <h3 className="text-xs font-semibold uppercase tracking-wider text-amber-400 mb-1.5">
                          Potential Issues & Edge Cases
                        </h3>
                        {codeExplanation.potentialIssues.map((issue, idx) => (
                          <div
                            key={idx}
                            className="text-xs bg-amber-950/20 border border-amber-800/40 p-2.5 rounded-lg text-amber-200"
                          >
                            <div className="flex items-center space-x-1.5 font-semibold text-amber-300 mb-0.5">
                              <AlertTriangle className="h-3.5 w-3.5" />
                              <span>{issue.issue}</span>
                              <span className="text-[10px] uppercase px-1.5 py-0.2 rounded bg-amber-900/60">
                                {issue.severity}
                              </span>
                            </div>
                            <p className="text-slate-300 mt-1">{issue.suggestion}</p>
                          </div>
                        ))}
                      </div>
                    )}

                  {codeExplanation.suggestedImprovements && (
                    <div className="rounded-xl bg-slate-800/80 border border-slate-700/70 p-4">
                      <h3 className="text-xs font-semibold uppercase tracking-wider text-emerald-400 mb-1.5">
                        Refactored Suggestion
                      </h3>
                      <pre className="rounded-lg bg-slate-950 p-3 font-mono text-xs text-slate-200 overflow-x-auto whitespace-pre-wrap">
                        {codeExplanation.suggestedImprovements}
                      </pre>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

