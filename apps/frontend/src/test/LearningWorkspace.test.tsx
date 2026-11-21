import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { CodePlayground } from '../components/playground/CodePlayground';
import { InteractiveVideoPlayer } from '../components/video/InteractiveVideoPlayer';
import { LessonQuizPanel } from '../components/quiz/LessonQuizPanel';
import { QuizService } from '../services/quizService';
import { QuizDetail, QuizAttemptResult } from '@elearning/shared';

describe('Phase 4: Frontend Interactive Components & Security', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  describe('1. Code Playground Client-Side Sandbox Security', () => {
    it('enforces secure sandbox without allow-same-origin', () => {
      const { container } = render(
        <CodePlayground
          defaultHtml="<h1>African Web Studio</h1>"
          defaultCss="h1 { color: #3b82f6; }"
          defaultJs="console.log('Sandbox loaded');"
        />
      );

      const iframe = container.querySelector('iframe');
      expect(iframe).toBeInTheDocument();

      // CRITICAL SECURITY CONSTRAINT:
      // Must have allow-scripts to run client code,
      // but MUST NOT have allow-same-origin so the untrusted preview cannot touch cookies or parent window
      const sandboxAttr = iframe?.getAttribute('sandbox');
      expect(sandboxAttr).toBe('allow-scripts');
      expect(sandboxAttr).not.toContain('allow-same-origin');
    });

    it('renders HTML, CSS, and JS editor tabs and allows switching', () => {
      render(
        <CodePlayground
          defaultHtml="<div>HTML Tab Content</div>"
          defaultCss=".btn { color: red; }"
          defaultJs="console.log('JS Tab');"
        />
      );

      expect(screen.getByRole('button', { name: 'HTML' })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'CSS' })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'JavaScript' })).toBeInTheDocument();

      // Click CSS tab
      const cssTab = screen.getByRole('button', { name: 'CSS' });
      fireEvent.click(cssTab);
      expect(screen.getByText('Styles.css')).toBeInTheDocument();

      // Click JS tab
      const jsTab = screen.getByRole('button', { name: 'JavaScript' });
      fireEvent.click(jsTab);
      expect(screen.getByText('App.js')).toBeInTheDocument();
    });
  });

  describe('2. Interactive Video Player', () => {
    it('renders video player with playback controls and marker track', () => {
      const mockMarkers = [
        {
          id: 1,
          lessonId: 'les-1',
          timestampSeconds: 30,
          markerType: 'checkpoint' as const,
          title: 'Checkpoint 1',
          content: 'Checkpoint details',
          durationSeconds: 10,
        },
      ];

      const mockSubtitles = [
        {
          id: 1,
          lessonId: 'les-1',
          language: 'en',
          label: 'English',
          vttContent: 'WEBVTT\n\n1\n00:00:01.000 --> 00:00:04.000\nHello',
          isDefault: true,
        },
      ];

      const { container } = render(
        <InteractiveVideoPlayer
          videoUrl="https://example.org/sample.mp4"
          markers={mockMarkers}
          subtitles={mockSubtitles}
        />
      );

      const videoEl = container.querySelector('video');
      expect(videoEl).toBeInTheDocument();

      // Subtitle track rendered
      const trackEl = container.querySelector('track');
      expect(trackEl).toBeInTheDocument();
      expect(trackEl?.getAttribute('srclang')).toBe('en');

      // Timeline marker pin rendered
      expect(screen.getByTitle(/Checkpoint 1/i)).toBeInTheDocument();
    });
  });

  describe('3. Authoritative Quiz Evaluation', () => {
    const mockQuiz: QuizDetail = {
      id: 1,
      lessonId: 'les-1',
      title: 'DOM Event Propagation Quiz',
      instructions: 'Select the best answer for each question.',
      passingScore: 70,
      totalQuestions: 1,
      questions: [
        {
          id: 42,
          quizId: 1,
          questionText: 'Which event phase executes first during DOM dispatch?',
          questionType: 'single_choice',
          displayOrder: 1,
          options: [
            { id: 101, questionId: 42, optionText: 'Capturing phase', displayOrder: 1 },
            { id: 102, questionId: 42, optionText: 'Bubbling phase', displayOrder: 2 },
          ],
        },
      ],
    };

    it('renders questions and options without leaking correct answer', () => {
      render(<LessonQuizPanel quiz={mockQuiz} />);

      expect(screen.getByText(/DOM Event Propagation Quiz/i)).toBeInTheDocument();
      expect(
        screen.getByText(/Which event phase executes first during DOM dispatch\?/i)
      ).toBeInTheDocument();
      expect(screen.getByText('Capturing phase')).toBeInTheDocument();
      expect(screen.getByText('Bubbling phase')).toBeInTheDocument();

      // Ensure submit button is initially disabled until an option is selected
      const submitBtn = screen.getByRole('button', { name: /Submit Answers/i });
      expect(submitBtn).toBeDisabled();
    });

    it('enables submit button after answering and displays authoritative server evaluation result', async () => {
      const mockResult: QuizAttemptResult = {
        attemptId: 1,
        quizId: 1,
        score: 100,
        passed: true,
        passingScore: 70,
        totalQuestions: 1,
        correctCount: 1,
        completedAt: new Date().toISOString(),
        results: [
          {
            questionId: 42,
            selectedOptionId: 101,
            correctOptionId: 101,
            isCorrect: true,
            explanation: 'The capturing phase executes downward from the window to the target element.',
          },
        ],
      };

      vi.spyOn(QuizService, 'submitQuiz').mockResolvedValue(mockResult);

      render(<LessonQuizPanel quiz={mockQuiz} />);

      // Select first option
      const optionLabel = screen.getByText('Capturing phase');
      fireEvent.click(optionLabel);

      const submitBtn = screen.getByRole('button', { name: /Submit Answers/i });
      expect(submitBtn).not.toBeDisabled();

      // Submit
      fireEvent.click(submitBtn);

      await waitFor(() => {
        expect(screen.getByText(/Quiz Passed!/i)).toBeInTheDocument();
        expect(screen.getByText(/You scored 100%/i)).toBeInTheDocument();
        expect(screen.getByText(/The capturing phase executes downward/i)).toBeInTheDocument();
      });
    });
  });
});
