import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { LessonQuizPanel } from '../components/quiz/LessonQuizPanel';
import { QuizDetail } from '@elearning/shared';

describe('LessonQuizPanel multi-level and module display', () => {
  it('renders difficulty level summary and strips encoded level/module tags cleanly', () => {
    const mockQuiz: QuizDetail = {
      id: 99,
      lessonId: 'final-exam-lesson',
      title: 'Comprehensive Final Course Examination (SWE-401)',
      instructions: 'Questions span all modules across Beginner, Intermediate, and Advanced tiers.',
      passingScore: 80,
      totalQuestions: 3,
      questions: [
        {
          id: 1,
          quizId: 99,
          questionText: '[Level: Beginner | Module: Module 1: Foundations] What is an API boundary?',
          questionType: 'single_choice',
          displayOrder: 1,
          options: [
            { id: 101, questionId: 1, optionText: 'Explicit contract', displayOrder: 1 },
            { id: 102, questionId: 1, optionText: 'Random script', displayOrder: 2 },
          ],
        },
        {
          id: 2,
          quizId: 99,
          questionText: 'How do indexes improve query latency?',
          questionType: 'single_choice',
          displayOrder: 2,
          difficultyLevel: 'Intermediate',
          moduleTitle: 'Module 2: Databases',
          options: [
            { id: 201, questionId: 2, optionText: 'B-tree lookup', displayOrder: 1 },
            { id: 202, questionId: 2, optionText: 'Full scan', displayOrder: 2 },
          ],
        },
        {
          id: 3,
          quizId: 99,
          questionText: '[Level: Advanced | Module: Module 3: Caching] How should cache stampedes be prevented?',
          questionType: 'single_choice',
          displayOrder: 3,
          options: [
            { id: 301, questionId: 3, optionText: 'Singleflight locking + jitter', displayOrder: 1 },
            { id: 302, questionId: 3, optionText: 'Disable caching', displayOrder: 2 },
          ],
        },
      ],
    };

    render(<LessonQuizPanel quiz={mockQuiz} />);

    expect(screen.getByText('Beginner: 1')).toBeInTheDocument();
    expect(screen.getByText('Intermediate: 1')).toBeInTheDocument();
    expect(screen.getByText('Advanced: 1')).toBeInTheDocument();

    expect(screen.getByText('What is an API boundary?')).toBeInTheDocument();
    expect(screen.getByText('Module 1: Foundations')).toBeInTheDocument();
    expect(screen.getByText('Module 2: Databases')).toBeInTheDocument();
    expect(screen.getByText('Module 3: Caching')).toBeInTheDocument();
  });
});
