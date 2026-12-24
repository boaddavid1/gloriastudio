import { describe, it, expect } from 'vitest';
import {
  aiQuizService,
  buildQuestionBlueprints,
  getLevelDistributionCounts,
  shuffleGeneratedOptions,
  CourseModuleRow,
} from '../src/services/ai-quiz.service';
import {
  formatQuizQuestionWithMetadata,
  parseQuizQuestionMetadata,
} from '@elearning/shared';

const sampleModules: CourseModuleRow[] = [
  {
    id: 'mod-1',
    title: 'Foundations of Systems Design',
    description: 'Core architecture, APIs, and domain modeling basics.',
    lab_project: 'Design a service boundary map',
    module_order: 1,
    is_final: 0,
    document_name: 'Foundations.pdf',
    lesson_content: 'Service contracts and HTTP fundamentals.',
  },
  {
    id: 'mod-2',
    title: 'Relational Data & Migrations',
    description: 'Normalized schemas, indexing, and safe schema evolution.',
    lab_project: 'Write idempotent SQL migrations',
    module_order: 2,
    is_final: 0,
    document_name: 'DatabaseGuide.pdf',
    lesson_content: 'ACID transactions and B-tree indexes.',
  },
  {
    id: 'mod-3',
    title: 'Caching & Queues',
    description: 'Asynchronous pipelines, Redis caching, and backpressure.',
    lab_project: 'Implement an idempotent queue worker',
    module_order: 3,
    is_final: 0,
    document_name: null,
    lesson_content: 'Message queues and cache invalidation strategies.',
  },
  {
    id: 'mod-4',
    title: 'Security & Production Operations',
    description: 'Zero-trust RBAC, audit logging, and resilience testing.',
    lab_project: 'Harden RBAC middleware',
    module_order: 4,
    is_final: 0,
    document_name: null,
    lesson_content: 'Token validation and rate limiting.',
  },
];

describe('AiQuizService multi-module & difficulty-level final exam generation', () => {
  it('allocates Beginner, Intermediate, and Advanced counts aligned with course level', () => {
    const balanced = getLevelDistributionCounts(20, undefined);
    expect(balanced.Beginner + balanced.Intermediate + balanced.Advanced).toBe(20);
    expect(balanced.Beginner).toBeGreaterThan(0);
    expect(balanced.Intermediate).toBeGreaterThan(0);
    expect(balanced.Advanced).toBeGreaterThan(0);

    const beginnerCourse = getLevelDistributionCounts(20, 'Beginner');
    expect(beginnerCourse.Beginner).toBeGreaterThan(beginnerCourse.Advanced);

    const advancedCourse = getLevelDistributionCounts(20, 'Advanced');
    expect(advancedCourse.Advanced).toBeGreaterThan(advancedCourse.Beginner);
  });

  it('covers all syllabus modules and orders questions from Beginner through Advanced in final exam fallback', () => {
    const blueprints = buildQuestionBlueprints(sampleModules, 20, true, 'Intermediate');
    const finalPayload = aiQuizService.generateFallbackQuestions(
      { code: 'SWE-401', level: 'Intermediate' },
      sampleModules[0],
      blueprints,
      true
    );

    expect(finalPayload.questions).toHaveLength(20);

    // Every instructional module should appear across the 20 questions (20 / 4 = 5 each)
    const moduleCounts = new Map<string, number>();
    const levelOrder: string[] = [];
    for (const q of finalPayload.questions) {
      expect(q.difficultyLevel).toMatch(/^(Beginner|Intermediate|Advanced)$/);
      expect(q.moduleTitle).toBeTruthy();
      expect(q.options).toHaveLength(4);
      expect(q.options.filter((o) => o.isCorrect)).toHaveLength(1);
      moduleCounts.set(q.moduleTitle!, (moduleCounts.get(q.moduleTitle!) || 0) + 1);
      levelOrder.push(q.difficultyLevel!);
    }

    expect(moduleCounts.size).toBe(4);
    for (const mod of sampleModules) {
      const label = `Module ${mod.module_order}: ${mod.title}`;
      expect(moduleCounts.get(label)).toBe(5);
    }

    // Verify progressive level ordering (Beginner -> Intermediate -> Advanced)
    const rank = { Beginner: 0, Intermediate: 1, Advanced: 2 } as const;
    for (let i = 1; i < levelOrder.length; i++) {
      expect(rank[levelOrder[i] as keyof typeof rank]).toBeGreaterThanOrEqual(
        rank[levelOrder[i - 1] as keyof typeof rank]
      );
    }
  });

  it('round-trips quiz difficulty level and module metadata cleanly through question_text formatting', () => {
    const encoded = formatQuizQuestionWithMetadata(
      'Why do we use parameterized queries?',
      'Intermediate',
      'Module 2: Relational Data & Migrations'
    );
    expect(encoded).toBe(
      '[Level: Intermediate | Module: Module 2: Relational Data & Migrations] Why do we use parameterized queries?'
    );

    const decoded = parseQuizQuestionMetadata(encoded);
    expect(decoded.questionText).toBe('Why do we use parameterized queries?');
    expect(decoded.difficultyLevel).toBe('Intermediate');
    expect(decoded.moduleTitle).toBe('Module 2: Relational Data & Migrations');
  });

  it('distributes correct answers across A/B/C/D instead of defaulting every question to Option A', () => {
    const blueprints = buildQuestionBlueprints(sampleModules, 20, true, 'Intermediate');
    const finalPayload = aiQuizService.generateFallbackQuestions(
      { code: 'SWE-401', level: 'Intermediate' },
      sampleModules[0],
      blueprints,
      true
    );

    const correctPositions = new Set(
      finalPayload.questions.map((q) => q.options.findIndex((o) => o.isCorrect))
    );
    // Across 20 questions, correct answers should appear in multiple option slots (not only index 0)
    expect(correctPositions.size).toBeGreaterThan(1);

    // shuffleGeneratedOptions preserves exactly one correct answer and renumbers displayOrder 1..N
    const shuffled = shuffleGeneratedOptions([
      { optionText: 'A', isCorrect: true, displayOrder: 1 },
      { optionText: 'B', isCorrect: false, displayOrder: 2 },
      { optionText: 'C', isCorrect: false, displayOrder: 3 },
      { optionText: 'D', isCorrect: false, displayOrder: 4 },
    ]);
    expect(shuffled).toHaveLength(4);
    expect(shuffled.filter((o) => o.isCorrect)).toHaveLength(1);
    expect(shuffled.map((o) => o.displayOrder)).toEqual([1, 2, 3, 4]);
  });
});
