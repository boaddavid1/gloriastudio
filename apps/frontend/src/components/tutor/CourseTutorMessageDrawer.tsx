import React, { useState, useEffect, useRef } from 'react';
import {
  X,
  Send,
  CheckCheck,
  Building,
  Calendar,
  MessageSquare,
  ShieldCheck,
} from 'lucide-react';
import { Course, CourseInstructor } from '../../types/course';

export interface CourseTutorMessageDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  course: Course;
  instructor?: CourseInstructor;
  initialMessage?: string;
  onMessageSent?: (msg: string) => void;
}

export interface TutorDirectMessage {
  id: string;
  sender: 'student' | 'tutor';
  senderName: string;
  text: string;
  timestamp: string;
  status?: 'sending' | 'delivered' | 'read';
  category?: string;
}

export const CourseTutorMessageDrawer: React.FC<CourseTutorMessageDrawerProps> = ({
  isOpen,
  onClose,
  course,
  instructor: propInstructor,
  initialMessage,
  onMessageSent,
}) => {
  const instructor = propInstructor || course.instructor || {
    id: 'inst-default',
    name: 'Course Faculty Lead',
    title: 'Department Course Lead',
    organization: 'Faculty Office Hours: By Appointment',
    bio: 'Academic faculty and course curriculum lead.',
    verified: true,
  };

  const instructorName = instructor.name || 'Course Instructor';
  const instructorTitle = instructor.title || 'Course Instructor';
  const officeHours = instructor.organization || 'Faculty Office Hours: By Appointment';

  // Compute initials
  const initials = React.useMemo(() => {
    const parts = instructorName.split(' ');
    if (parts.length >= 2) {
      return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
    }
    return instructorName.slice(0, 2).toUpperCase();
  }, [instructorName]);

  const storageKey = `gloria_tutor_chat_${course.id || 'default'}`;

  // Default welcome message from this particular course's tutor
  const defaultWelcomeMessage: TutorDirectMessage = {
    id: 'tutor-welcome',
    sender: 'tutor',
    senderName: instructorName,
    text: `Hello! I am ${instructorName}, your lead tutor for ${course.title} (${course.code || 'SWE 101'}). Feel free to message me directly here with any questions on your assignments, curriculum concepts, or to coordinate during office hours.`,
    timestamp: 'Today, 09:30 AM',
    status: 'read',
  };

  const [messages, setMessages] = useState<TutorDirectMessage[]>(() => {
    try {
      const saved = localStorage.getItem(storageKey);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // ignore
    }
    return [defaultWelcomeMessage];
  });

  const [inputText, setInputText] = useState(initialMessage || '');
  const [selectedCategory, setSelectedCategory] = useState<'Question' | 'Assignment' | 'Meeting'>('Question');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isTutorTyping, setIsTutorTyping] = useState(false);
  const [activeTab, setActiveTab] = useState<'direct' | 'info'>('direct');

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Focus textarea when opened
  useEffect(() => {
    if (isOpen) {
      setTimeout(() => {
        textareaRef.current?.focus();
      }, 150);
    }
  }, [isOpen]);

  // Scroll to bottom on new messages
  useEffect(() => {
    if (isOpen && messagesEndRef.current?.scrollIntoView) {
      messagesEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isTutorTyping, isOpen]);

  // Persist messages to local storage
  useEffect(() => {
    try {
      localStorage.setItem(storageKey, JSON.stringify(messages));
    } catch {
      // ignore
    }
  }, [messages, storageKey]);

  const handleSend = (textToSend?: string) => {
    const text = (textToSend || inputText).trim();
    if (!text || isSubmitting) return;

    const studentMsg: TutorDirectMessage = {
      id: `msg-${Date.now()}`,
      sender: 'student',
      senderName: 'You (Student)',
      text,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      status: 'delivered',
      category: selectedCategory,
    };

    setMessages((prev) => [...prev, studentMsg]);
    setInputText('');
    setIsSubmitting(true);
    onMessageSent?.(text);

    // Simulate tutor typing and realistic asynchronous reply
    setIsTutorTyping(true);
    setTimeout(() => {
      setIsTutorTyping(false);
      setIsSubmitting(false);

      const tutorReplies = [
        `Thank you for your message regarding ${course.title}. I have logged your inquiry under ${selectedCategory}. I will review this in detail and provide feedback during today's office hours (${officeHours}).`,
        `Received! I'll look into this right away for you. Please also check the latest notes in Module 4 for related guidance.`,
        `Got your note about "${text.slice(0, 35)}...". I am available during office hours to go over this step-by-step. Let me know if you would like me to set aside 15 minutes for you.`,
      ];
      const randomReply = tutorReplies[Math.floor(Math.random() * tutorReplies.length)];

      const tutorResponse: TutorDirectMessage = {
        id: `tutor-reply-${Date.now()}`,
        sender: 'tutor',
        senderName: instructorName,
        text: randomReply,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        status: 'read',
      };

      setMessages((prev) => [...prev, tutorResponse]);
    }, 1800);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const quickPrompts = [
    'Question about the Module 4 assignment instructions',
    'Can we discuss the capstone proposal during office hours?',
    'Clarification on shared workspace permissions and access roles',
    'Request for feedback on my recent quiz submission',
  ];

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 overflow-hidden font-tight bg-slate-900/40 backdrop-blur-xs flex justify-end animate-in fade-in duration-200"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="tutor-direct-msg-title"
    >
      <div
        className="w-full max-w-lg bg-white h-full shadow-2xl flex flex-col border-l border-slate-200 text-slate-900 animate-in slide-in-from-right duration-250 select-text"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header with Tutor Persona & Course Info */}
        <header className="p-4 md:p-5 border-b border-slate-200 bg-white sticky top-0 z-10 shrink-0">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              {/* Tutor Avatar with Status indicator */}
              <div className="relative shrink-0">
                <div className="w-11 h-11 rounded-full bg-[#0d0d0d] text-[#d4fb52] flex items-center justify-center font-bold text-sm tracking-wider shadow-xs border border-slate-900">
                  {initials}
                </div>
                <span
                  className="absolute bottom-0 right-0 w-3 h-3 rounded-full bg-emerald-500 border-2 border-white"
                  title="Online · Active Course Tutor"
                />
              </div>

              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <h2
                    id="tutor-direct-msg-title"
                    className="text-base font-bold text-slate-900 truncate"
                  >
                    {instructorName}
                  </h2>
                  <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                    <ShieldCheck className="w-3 h-3 text-emerald-600" />
                    Verified Tutor
                  </span>
                </div>
                <p className="text-xs text-slate-500 truncate">{instructorTitle}</p>
                <div className="flex items-center gap-1.5 text-[11px] text-slate-500 mt-0.5">
                  <span className="font-semibold text-slate-700">{course.code || 'SWE 101'}</span>
                  <span>·</span>
                  <span className="truncate max-w-[200px]">{course.title}</span>
                </div>
              </div>
            </div>

            <button
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-800 hover:bg-slate-100 transition-colors cursor-pointer"
              aria-label="Close message window"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Quick Info Ribbon */}
          <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
            <span className="flex items-center gap-1 truncate">
              <Building className="w-3.5 h-3.5 text-slate-400" />
              <span>{officeHours}</span>
            </span>
            <span className="flex items-center gap-1 text-emerald-600 font-semibold shrink-0">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
              Usually replies in &lt; 2h
            </span>
          </div>

          {/* Mode Switcher */}
          <div className="mt-3 flex items-center gap-1 bg-slate-100 p-0.5 rounded-full text-xs font-semibold">
            <button
              onClick={() => setActiveTab('direct')}
              className={`flex-1 py-1 rounded-full text-center transition-all cursor-pointer ${
                activeTab === 'direct'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              Direct Message
            </button>
            <button
              onClick={() => setActiveTab('info')}
              className={`flex-1 py-1 rounded-full text-center transition-all cursor-pointer ${
                activeTab === 'info'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              Tutor Profile & Hours
            </button>
          </div>
        </header>

        {/* Tab 1: Direct Message Thread */}
        {activeTab === 'direct' ? (
          <>
            {/* Conversation Messages Scroll Area */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-[#f8fafc]">
              <div className="text-center my-2">
                <span className="mono text-[10px] text-slate-400 bg-slate-100 px-3 py-1 rounded-full">
                  Direct encrypted correspondence with course instructor
                </span>
              </div>

              {messages.map((msg) => {
                const isStudent = msg.sender === 'student';

                return (
                  <div
                    key={msg.id}
                    className={`flex flex-col ${isStudent ? 'items-end' : 'items-start'}`}
                  >
                    <div className="flex items-center gap-1.5 mb-1 px-1">
                      <span className="text-[11px] font-bold text-slate-600">
                        {isStudent ? 'You' : msg.senderName}
                      </span>
                      {msg.category && isStudent && (
                        <span className="text-[10px] bg-slate-200 text-slate-700 px-1.5 py-0.2 rounded font-semibold">
                          {msg.category}
                        </span>
                      )}
                      <span className="text-[10px] text-slate-400">{msg.timestamp}</span>
                    </div>

                    <div
                      className={`max-w-[85%] rounded-2xl p-3.5 text-xs md:text-sm leading-relaxed whitespace-pre-wrap shadow-xs ${
                        isStudent
                          ? 'bg-[#0d0d0d] text-white rounded-tr-none'
                          : 'bg-white text-slate-900 border border-slate-200 rounded-tl-none'
                      }`}
                    >
                      {msg.text}
                    </div>

                    {isStudent && (
                      <div className="flex items-center gap-1 text-[10px] text-slate-400 mt-1 px-1">
                        <CheckCheck className="w-3 h-3 text-[#2f8cf0]" />
                        <span>Delivered to instructor</span>
                      </div>
                    )}
                  </div>
                );
              })}

              {/* Tutor Typing Indicator */}
              {isTutorTyping && (
                <div className="flex items-center gap-2 text-slate-500 text-xs bg-white border border-slate-200 rounded-2xl rounded-tl-none px-3.5 py-2.5 w-fit shadow-xs">
                  <span className="font-semibold">{instructorName} is typing</span>
                  <div className="flex items-center gap-1">
                    <span className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce" />
                    <span className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce [animation-delay:0.2s]" />
                    <span className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce [animation-delay:0.4s]" />
                  </div>
                </div>
              )}

              <div ref={messagesEndRef} />
            </div>

            {/* Quick Inquiry Prompts */}
            <div className="px-4 py-2 border-t border-slate-100 bg-white">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-1.5">
                Suggested questions:
              </span>
              <div className="flex flex-wrap gap-1.5">
                {quickPrompts.map((prompt, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => {
                      setInputText(prompt);
                      textareaRef.current?.focus();
                    }}
                    className="text-[11px] bg-slate-50 hover:bg-slate-100 text-slate-700 px-2.5 py-1 rounded-full border border-slate-200 transition-colors text-left truncate max-w-[260px] cursor-pointer"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            </div>

            {/* Message Input Box */}
            <footer className="p-4 border-t border-slate-200 bg-white shrink-0">
              {/* Category tags selector */}
              <div className="flex items-center gap-1.5 mb-2.5">
                <span className="text-[10px] font-bold text-slate-500 uppercase">Topic:</span>
                {(['Question', 'Assignment', 'Meeting'] as const).map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setSelectedCategory(cat)}
                    className={`text-[11px] px-2.5 py-0.5 rounded-full font-semibold transition-all cursor-pointer ${
                      selectedCategory === cat
                        ? 'bg-[#0d0d0d] text-[#d4fb52]'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>

              <div className="relative">
                <textarea
                  ref={textareaRef}
                  value={inputText}
                  onChange={(e) => setInputText(e.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder={`Write a direct message to ${instructorName}...`}
                  rows={3}
                  className="w-full text-xs md:text-sm p-3 pr-12 rounded-xl border border-slate-300 focus:border-slate-900 focus:ring-1 focus:ring-slate-900 outline-none resize-none bg-slate-50/50"
                />

                <button
                  type="button"
                  onClick={() => handleSend()}
                  disabled={!inputText.trim() || isSubmitting}
                  className={`absolute right-2.5 bottom-3.5 p-2 rounded-lg font-bold transition-all cursor-pointer ${
                    inputText.trim() && !isSubmitting
                      ? 'bg-[#0d0d0d] hover:bg-black text-[#d4fb52] shadow-xs'
                      : 'bg-slate-200 text-slate-400 cursor-not-allowed'
                  }`}
                  title="Send message (Enter)"
                >
                  <Send className="w-4 h-4" />
                </button>
              </div>

              <div className="flex items-center justify-between text-[10px] text-slate-400 mt-1.5 px-1">
                <span>Press <strong>Enter</strong> to send, <strong>Shift+Enter</strong> for newline</span>
                <span>Direct message to course lead</span>
              </div>
            </footer>
          </>
        ) : (
          /* Tab 2: Tutor Profile & Office Hours */
          <div className="flex-1 overflow-y-auto p-6 space-y-6 bg-white">
            <div className="text-center space-y-2">
              <div className="w-16 h-16 rounded-full bg-[#0d0d0d] text-[#d4fb52] mx-auto flex items-center justify-center font-bold text-xl shadow-md border-2 border-slate-900">
                {initials}
              </div>
              <h3 className="text-lg font-bold text-slate-900">{instructorName}</h3>
              <p className="text-xs text-slate-500">{instructorTitle}</p>
              <div className="inline-flex items-center gap-1.5 text-xs text-emerald-700 bg-emerald-50 px-3 py-1 rounded-full border border-emerald-200 font-semibold">
                <ShieldCheck className="w-4 h-4 text-emerald-600" />
                Official Instructor for {course.code || 'SWE 101'}
              </div>
            </div>

            <div className="space-y-4 pt-4 border-t border-slate-100 text-xs text-slate-700">
              <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-1.5">
                <span className="font-bold text-slate-900 flex items-center gap-1.5">
                  <Calendar className="w-4 h-4 text-sky-600" />
                  Office Hours & Location
                </span>
                <p className="text-slate-600">{officeHours}</p>
                <p className="text-slate-500 text-[11px]">
                  Drop-ins welcome during scheduled hours. For outside hours, use direct message above.
                </p>
              </div>

              <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-1.5">
                <span className="font-bold text-slate-900 flex items-center gap-1.5">
                  <MessageSquare className="w-4 h-4 text-violet-600" />
                  Instructor Biography & Research
                </span>
                <p className="text-slate-600 leading-relaxed">
                  {instructor.bio ||
                    'Lead lecturer and researcher focusing on cloud systems, accessible UI engineering, and distributed collaboration across African universities and tech initiatives.'}
                </p>
              </div>

              <button
                type="button"
                onClick={() => setActiveTab('direct')}
                className="w-full py-2.5 rounded-full bg-[#0d0d0d] text-[#d4fb52] font-bold text-xs hover:bg-black transition-colors cursor-pointer"
              >
                Start Direct Message Thread
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default CourseTutorMessageDrawer;
