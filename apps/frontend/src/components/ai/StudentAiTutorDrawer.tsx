import React, { useState, useEffect, useRef } from 'react';
import {
  X,
  Send,
  Sparkles,
  Bot,
  User,
  AlertCircle,
  HelpCircle,
  Code2,
  RefreshCw,
  Lightbulb,
} from 'lucide-react';
import { AiTutorContext, AiUsageSummary } from '@elearning/shared';
import { aiService } from '../../services/aiService';
import { StudioDots } from '../ui/StudioLoaders';

interface StudentAiTutorDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  context?: AiTutorContext;
}

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  suggestions?: string[];
}

export const StudentAiTutorDrawer: React.FC<StudentAiTutorDrawerProps> = ({
  isOpen,
  onClose,
  context,
}) => {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputValue, setInputValue] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [usage, setUsage] = useState<AiUsageSummary | null>(null);
  const [includeCode, setIncludeCode] = useState(true);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  // Load daily usage quota when opened
  useEffect(() => {
    if (isOpen) {
      loadUsage();
      if (messages.length === 0) {
        // Initial friendly greeting with pedagogical priming
        setMessages([
          {
            id: 'init-1',
            role: 'assistant',
            content:
              "Hello! I'm your Vanguard Studio AI Learning Assistant. Whether you're debugging code, reviewing a tricky concept, or seeking hints, I'm here to guide you step-by-step. What are you working on today?",
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            suggestions: [
              'Give me a hint for this exercise',
              'Explain this lesson concept simply',
              'Check my code for syntax errors',
            ],
          },
        ]);
      }
      setTimeout(() => inputRef.current?.focus(), 150);

      const handleEscape = (e: KeyboardEvent) => {
        if (e.key === 'Escape') onClose();
      };
      window.addEventListener('keydown', handleEscape);
      return () => window.removeEventListener('keydown', handleEscape);
    }
  }, [isOpen, onClose]);

  useEffect(() => {
    if (typeof messagesEndRef.current?.scrollIntoView === 'function') {
      messagesEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isLoading]);

  const loadUsage = async () => {
    try {
      const data = await aiService.getUsage();
      setUsage(data);
    } catch {
      // Non-blocking if usage fails to load
    }
  };

  const handleSendMessage = async (textToSend?: string) => {
    const text = (textToSend || inputValue).trim();
    if (!text || isLoading) return;

    setError(null);
    setInputValue('');

    const userMessage: ChatMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      content: text,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    setMessages((prev) => [...prev, userMessage]);
    setIsLoading(true);

    try {
      // Build context
      const tutorContext: AiTutorContext = {
        courseId: context?.courseId,
        courseTitle: context?.courseTitle,
        moduleId: context?.moduleId,
        moduleTitle: context?.moduleTitle,
        lessonId: context?.lessonId,
        lessonTitle: context?.lessonTitle,
        lessonText: context?.lessonText,
        exerciseInstructions: context?.exerciseInstructions,
        currentCode: includeCode ? context?.currentCode : undefined,
      };

      const historyPayload = messages.slice(-4).map((m) => ({
        role: m.role,
        content: m.content,
      }));

      const response = await aiService.chatWithTutor({
        message: text,
        context: tutorContext,
        history: historyPayload,
      });

      const assistantMessage: ChatMessage = {
        id: `assistant-${Date.now()}`,
        role: 'assistant',
        content: response.reply,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        suggestions: response.suggestions,
      };

      setMessages((prev) => [...prev, assistantMessage]);
      loadUsage(); // refresh quota count
    } catch (err: any) {
      console.error('Tutor chat error:', err);
      setError(
        err?.message ||
          'Failed to connect to Vanguard Studio AI tutor. Please verify your connection and try again.'
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/70 backdrop-blur-sm transition-opacity font-tight"
      role="dialog"
      aria-modal="true"
      aria-labelledby="tutor-drawer-title"
    >
      <div className="relative flex h-full w-full max-w-full sm:max-w-md md:max-w-lg flex-col bg-[#0d0d0d] border-l border-white/10 shadow-2xl text-slate-100">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/10 px-4 sm:px-5 py-3.5 sm:py-4 bg-[#121214]">
          <div className="flex items-center space-x-2.5 sm:space-x-3 min-w-0">
            <div className="flex h-9 w-9 sm:h-10 sm:w-10 shrink-0 items-center justify-center rounded-xl bg-[#d4fb52] text-[#0d0d0d] shadow-md">
              <Sparkles className="h-4 w-4 sm:h-5 sm:w-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center space-x-1.5 sm:space-x-2">
                <h2 id="tutor-drawer-title" className="text-sm sm:text-base font-bold text-white tracking-tight truncate">
                  Vanguard Studio AI Tutor
                </h2>
                <span className="hidden xs:inline-flex items-center rounded-full bg-[#d4fb52]/15 px-2 py-0.5 text-[9px] sm:text-[10px] font-mono font-bold text-[#d4fb52] border border-[#d4fb52]/30 uppercase tracking-wider">
                  Pedagogical Guide
                </span>
              </div>
              <p className="text-[11px] sm:text-xs text-slate-400 truncate">
                Socratic hints &amp; step-by-step guidance
              </p>
            </div>
          </div>

          <div className="flex items-center space-x-1.5 sm:space-x-2 shrink-0">
            {usage && (
              <span
                className="text-[11px] sm:text-xs text-slate-300 bg-white/5 px-2 py-1 rounded-md border border-white/10 font-mono"
                title={`Daily limit: ${usage.dailyLimit} requests. Resets at 00:00 UTC.`}
              >
                Quota: <strong className="text-[#d4fb52]">{usage.remainingRequests}</strong>/{usage.dailyLimit}
              </span>
            )}
            <button
              onClick={onClose}
              className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-lg p-2 text-slate-400 hover:bg-white/10 hover:text-white transition cursor-pointer"
              aria-label="Close AI Tutor panel"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Lesson Context Ribbon (if active in a course lesson) */}
        {context?.lessonTitle && (
          <div className="flex items-center justify-between bg-[#17171a] border-b border-white/10 px-5 py-2.5 text-xs text-slate-200">
            <div className="flex items-center space-x-2 truncate">
              <Lightbulb className="h-3.5 w-3.5 text-[#d4fb52] shrink-0" />
              <span className="truncate">
                Lesson: <strong className="text-white">{context.lessonTitle}</strong>
              </span>
            </div>
            {context.currentCode && (
              <label className="flex items-center space-x-1.5 cursor-pointer text-slate-300 hover:text-white shrink-0 ml-2">
                <input
                  type="checkbox"
                  checked={includeCode}
                  onChange={(e) => setIncludeCode(e.target.checked)}
                  className="rounded border-white/20 bg-black/40 text-[#d4fb52] focus:ring-[#d4fb52] h-3.5 w-3.5"
                />
                <span className="flex items-center space-x-1 text-[11px] font-mono">
                  <Code2 className="h-3 w-3 text-slate-400" />
                  <span>Attach code</span>
                </span>
              </label>
            )}
          </div>
        )}

        {/* Message Thread */}
        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
          {messages.map((message) => {
            const isUser = message.role === 'user';
            return (
              <div
                key={message.id}
                className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}
              >
                <div className="flex items-center space-x-2 mb-1 text-xs text-slate-400">
                  {isUser ? (
                    <>
                      <span className="font-mono text-[10px]">{message.timestamp}</span>
                      <span className="font-medium text-slate-300">You</span>
                      <User className="h-3.5 w-3.5 text-slate-400" />
                    </>
                  ) : (
                    <>
                      <Bot className="h-3.5 w-3.5 text-[#d4fb52]" />
                      <span className="font-bold text-[#d4fb52]">Vanguard Studio AI</span>
                      <span className="font-mono text-[10px]">{message.timestamp}</span>
                    </>
                  )}
                </div>

                <div
                  className={`max-w-[90%] sm:max-w-[88%] rounded-2xl px-3.5 sm:px-4 py-2.5 sm:py-3 text-xs sm:text-sm leading-relaxed whitespace-pre-wrap break-words overflow-x-auto ${
                    isUser
                      ? 'bg-gradient-to-r from-[#2f8cf0] to-[#1d4ed8] text-white rounded-br-none shadow-md'
                      : 'bg-[#18181b] text-slate-100 rounded-bl-none border border-white/10 shadow-sm'
                  }`}
                >
                  {message.content}
                </div>

                {/* Optional Follow-up Suggestion Chips */}
                {!isUser && message.suggestions && message.suggestions.length > 0 && (
                  <div className="mt-2.5 flex flex-wrap gap-1.5 max-w-[95%]">
                    {message.suggestions.map((suggestion, idx) => (
                      <button
                        key={idx}
                        onClick={() => handleSendMessage(suggestion)}
                        disabled={isLoading}
                        className="inline-flex items-center rounded-full bg-white/5 px-3 py-1 text-xs font-mono text-slate-300 border border-white/10 hover:bg-white/15 hover:text-[#d4fb52] hover:border-[#d4fb52]/50 transition"
                      >
                        <HelpCircle className="mr-1.5 h-3 w-3 text-[#d4fb52]" />
                        {suggestion}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            );
          })}

          {isLoading && (
            <div className="flex items-start space-x-3">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#d4fb52]/15 text-[#d4fb52] border border-[#d4fb52]/30">
                <Bot className="h-4 w-4" />
              </div>
              <div className="rounded-2xl rounded-bl-none bg-[#18181b] border border-white/10 px-4 py-3 text-sm text-slate-300">
                <div className="flex items-center space-x-2.5">
                  <StudioDots size="sm" />
                  <span className="text-xs text-slate-400 ml-1">Analyzing code &amp; drafting guidance...</span>
                </div>
              </div>
            </div>
          )}

          {error && (
            <div className="rounded-xl bg-red-950/40 border border-red-800/50 p-4 text-xs text-red-200">
              <div className="flex items-start space-x-2">
                <AlertCircle className="h-4 w-4 text-red-400 shrink-0 mt-0.5" />
                <div className="flex-1">
                  <p className="font-semibold text-red-300">Unable to generate response</p>
                  <p className="mt-1 text-red-200/90">{error}</p>
                  <button
                    onClick={() => handleSendMessage()}
                    className="mt-2 inline-flex items-center space-x-1.5 font-medium text-red-300 hover:text-white underline"
                  >
                    <RefreshCw className="h-3 w-3" />
                    <span>Try again</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Input Bar & Footer */}
        <div className="border-t border-white/10 bg-[#121214] p-3 sm:p-4 pb-[calc(12px+env(safe-area-inset-bottom,0px))]">
          <div className="flex items-end space-x-2">
            <textarea
              ref={inputRef}
              rows={2}
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              onKeyDown={handleKeyDown}
              disabled={isLoading}
              placeholder="Ask a question or request a hint... (Enter to send)"
              className="flex-1 resize-none rounded-xl bg-[#1a1a1e] border border-white/15 px-3.5 py-2.5 text-xs sm:text-sm text-white placeholder-slate-400 focus:border-[#d4fb52] focus:outline-none focus:ring-1 focus:ring-[#d4fb52] disabled:opacity-50"
            />
            <button
              onClick={() => handleSendMessage()}
              disabled={isLoading || !inputValue.trim()}
              className="min-w-[44px] min-h-[44px] flex h-11 w-11 items-center justify-center rounded-xl bg-[#d4fb52] text-[#0d0d0d] hover:brightness-110 active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed transition shadow-md shrink-0 cursor-pointer"
              aria-label="Send question"
            >
              <Send className="h-4 w-4" />
            </button>
          </div>

          <div className="mt-2 flex items-center justify-between text-[10px] font-mono text-slate-400">
            <span className="truncate">Pedagogical AI: Socratic hints</span>
            <span className="hidden sm:inline">Shift + Enter for new line</span>
          </div>
        </div>
      </div>
    </div>
  );
};
