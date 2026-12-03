import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { StudentAiTutorDrawer } from '../components/ai/StudentAiTutorDrawer';
import { LessonAiToolsModal } from '../components/ai/LessonAiToolsModal';
import { aiService } from '../services/aiService';

describe('Phase 5: Frontend AI Studio Components & Pedagogy', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  describe('1. Student AI Tutor Drawer', () => {
    it('renders initial pedagogical greeting and lesson context ribbon', async () => {
      vi.spyOn(aiService, 'getUsage').mockResolvedValue({
        dailyLimit: 50,
        requestsUsedToday: 5,
        remainingRequests: 45,
        resetTimeUtc: '2026-11-10T00:00:00.000Z',
      });

      render(
        <StudentAiTutorDrawer
          isOpen={true}
          onClose={vi.fn()}
          context={{
            courseTitle: 'Full-Stack Web Development',
            lessonTitle: 'CSS Grid Fractional Units',
            currentCode: '.container { display: grid; }',
          }}
        />
      );

      // Title & Pedagogy badge
      expect(screen.getByText('Vanguard Studio AI Tutor')).toBeInTheDocument();
      expect(screen.getByText('Pedagogical Guide')).toBeInTheDocument();

      // Lesson context
      expect(screen.getByText('CSS Grid Fractional Units')).toBeInTheDocument();

      // Quota display
      await waitFor(() => {
        expect(screen.getByText(/Quota:/)).toBeInTheDocument();
      });

      // Initial greeting
      expect(
        screen.getByText(/Whether you're debugging code, reviewing a tricky concept, or seeking hints/i)
      ).toBeInTheDocument();
    }, 12000);

    it('submits a student question and displays AI response with suggestions', async () => {
      vi.spyOn(aiService, 'getUsage').mockResolvedValue({
        dailyLimit: 50,
        requestsUsedToday: 5,
        remainingRequests: 45,
        resetTimeUtc: '2026-11-10T00:00:00.000Z',
      });

      vi.spyOn(aiService, 'chatWithTutor').mockResolvedValue({
        reply: 'In CSS Grid, the 1fr unit stands for one fraction of available free space.',
        suggestions: ['How does fr compare to percentages?'],
        provider: 'mock',
        model: 'mock-tutor-v1',
        isLessonContextAware: true,
      });

      render(
        <StudentAiTutorDrawer
          isOpen={true}
          onClose={vi.fn()}
          context={{
            lessonTitle: 'CSS Grid Fundamentals',
          }}
        />
      );

      const textarea = screen.getByPlaceholderText(/Ask a question or request a hint/i);
      fireEvent.change(textarea, { target: { value: 'What is 1fr in CSS?' } });

      const sendButton = screen.getByLabelText('Send question');
      fireEvent.click(sendButton);

      // Wait for AI response to appear
      await waitFor(() => {
        expect(
          screen.getByText('In CSS Grid, the 1fr unit stands for one fraction of available free space.')
        ).toBeInTheDocument();
      });

      // Suggestion chip is rendered
      expect(screen.getByText('How does fr compare to percentages?')).toBeInTheDocument();
    });

    it('triggers onClose when close button is clicked', () => {
      const handleClose = vi.fn();
      render(<StudentAiTutorDrawer isOpen={true} onClose={handleClose} />);

      const closeButton = screen.getByLabelText('Close AI Tutor panel');
      fireEvent.click(closeButton);

      expect(handleClose).toHaveBeenCalledTimes(1);
    });
  });

  describe('2. Lesson AI Tools Modal', () => {
    it('switches between Summary, Practice, and Code Explainer tabs', async () => {
      render(
        <LessonAiToolsModal
          isOpen={true}
          onClose={vi.fn()}
          lessonId="les-101"
          lessonTitle="DOM Manipulation"
          lessonContent="The DOM is a tree of nodes representing document elements."
          currentCode="document.querySelector('#app');"
        />
      );

      expect(screen.getByText('AI Learning Tools: DOM Manipulation')).toBeInTheDocument();

      // Practice Questions tab
      const practiceTab = screen.getByRole('button', { name: /Practice Questions/i });
      fireEvent.click(practiceTab);

      // Must display informal study disclaimer
      expect(screen.getByText(/Informal AI Study Questions:/i)).toBeInTheDocument();

      // Code Explainer tab
      const codeTab = screen.getByRole('button', { name: /Code Explainer/i });
      fireEvent.click(codeTab);

      expect(screen.getByText(/Zero server execution:/i)).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /Explain Code Statically/i })).toBeInTheDocument();
    });

    it('generates lesson summary and displays plain-language glossary', async () => {
      vi.spyOn(aiService, 'summarizeLesson').mockResolvedValue({
        summary: 'The DOM connects web pages to programming languages.',
        keyTakeaways: ['Nodes form a tree hierarchy', 'Use querySelector for querying'],
        glossary: [
          { term: 'DOM', definition: 'Document Object Model interface' },
          { term: 'Node', definition: 'An individual element, text, or attribute in the DOM tree' },
        ],
        revisionNotes: ['Always check for null before operating on DOM elements'],
        detailLevel: 'concise',
      });

      render(
        <LessonAiToolsModal
          isOpen={true}
          onClose={vi.fn()}
          lessonId="les-101"
          lessonTitle="DOM Manipulation"
          lessonContent="Lesson content explaining DOM nodes and querying methods."
        />
      );

      const generateBtn = screen.getByRole('button', { name: /Generate AI Summary/i });
      fireEvent.click(generateBtn);

      await waitFor(() => {
        expect(
          screen.getByText('The DOM connects web pages to programming languages.')
        ).toBeInTheDocument();
      });

      expect(screen.getByText('Nodes form a tree hierarchy')).toBeInTheDocument();
      expect(screen.getByText('Document Object Model interface')).toBeInTheDocument();
    });
  });
});

