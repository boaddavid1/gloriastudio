import crypto from 'crypto';
import { RowDataPacket, ResultSetHeader } from 'mysql2/promise';
import { executePrepared, pool } from '../db/pool';
import { AppError } from '../errors/app-error';
import { AiProviderFactory } from '../ai/provider.factory';
import {
  QuizDetail,
  QuizDifficultyLevel,
  QuizQuestion,
  QuizOption,
  UserRole,
  normalizeQuizDifficultyLevel,
  formatQuizQuestionWithMetadata,
  parseQuizQuestionMetadata,
} from '@elearning/shared';

interface GeneratedOption {
  optionText: string;
  isCorrect: boolean;
  displayOrder: number;
}

interface GeneratedQuestion {
  questionText: string;
  questionType?: 'single_choice' | 'multiple_choice';
  displayOrder: number;
  explanation: string;
  difficultyLevel?: QuizDifficultyLevel;
  moduleTitle?: string;
  options: GeneratedOption[];
}

interface GeneratedQuizPayload {
  title: string;
  instructions: string;
  passingScore?: number;
  questions: GeneratedQuestion[];
}

export interface CourseModuleRow {
  id: string;
  title: string;
  description: string | null;
  lab_project: string | null;
  module_order: number;
  is_final: number | boolean;
  document_name: string | null;
  lesson_content: string | null;
}

export interface QuestionBlueprint {
  difficultyLevel: QuizDifficultyLevel;
  moduleTitle: string;
  moduleData: CourseModuleRow;
}

const LEVEL_RANK: Record<QuizDifficultyLevel, number> = {
  Beginner: 0,
  Intermediate: 1,
  Advanced: 2,
};

export function shuffleGeneratedOptions(options: GeneratedOption[]): GeneratedOption[] {
  const copy = options.map((o) => ({ ...o }));
  for (let i = copy.length - 1; i > 0; i--) {
    const j = crypto.randomInt(0, i + 1);
    const tmp = copy[i];
    copy[i] = copy[j];
    copy[j] = tmp;
  }
  return copy.map((o, idx) => ({
    ...o,
    displayOrder: idx + 1,
  }));
}

export function getLevelDistributionCounts(
  targetCount: number,
  courseLevel?: string | null
): Record<QuizDifficultyLevel, number> {
  const normalized = normalizeQuizDifficultyLevel(courseLevel);
  let weights: [number, number, number] = [0.35, 0.35, 0.3];

  if (normalized === 'Beginner') {
    weights = [0.45, 0.35, 0.2];
  } else if (normalized === 'Intermediate') {
    weights = [0.3, 0.4, 0.3];
  } else if (normalized === 'Advanced') {
    weights = [0.2, 0.35, 0.45];
  }

  const beginnerCount = Math.max(1, Math.round(targetCount * weights[0]));
  const intermediateCount = Math.max(1, Math.round(targetCount * weights[1]));
  const advancedCount = Math.max(1, targetCount - beginnerCount - intermediateCount);

  const total = beginnerCount + intermediateCount + advancedCount;
  if (total !== targetCount) {
    const diff = targetCount - total;
    return {
      Beginner: beginnerCount,
      Intermediate: Math.max(1, intermediateCount + diff),
      Advanced: advancedCount,
    };
  }

  return {
    Beginner: beginnerCount,
    Intermediate: intermediateCount,
    Advanced: advancedCount,
  };
}

export function buildQuestionBlueprints(
  syllabusModules: CourseModuleRow[],
  targetCount: number,
  isFinal: boolean,
  courseLevel?: string | null
): QuestionBlueprint[] {
  const counts = getLevelDistributionCounts(targetCount, courseLevel);
  const levelSequence: QuizDifficultyLevel[] = [
    ...Array<QuizDifficultyLevel>(counts.Beginner).fill('Beginner'),
    ...Array<QuizDifficultyLevel>(counts.Intermediate).fill('Intermediate'),
    ...Array<QuizDifficultyLevel>(counts.Advanced).fill('Advanced'),
  ].slice(0, targetCount);

  while (levelSequence.length < targetCount) {
    levelSequence.push('Intermediate');
  }

  const blueprints: QuestionBlueprint[] = [];
  for (let i = 0; i < targetCount; i++) {
    const sourceMod = syllabusModules[i % syllabusModules.length];
    const moduleLabel = isFinal
      ? `Module ${sourceMod.module_order || (i % syllabusModules.length) + 1}: ${sourceMod.title}`
      : sourceMod.title;
    blueprints.push({
      difficultyLevel: levelSequence[i],
      moduleTitle: moduleLabel,
      moduleData: sourceMod,
    });
  }

  return blueprints;
}

function summarizeModuleTopics(mod: CourseModuleRow): string {
  const raw = [mod.description, mod.lab_project, mod.lesson_content]
    .filter(Boolean)
    .join(' ')
    .replace(/[#*_`>\[\]]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  if (!raw) {
    return mod.title || 'Core Concepts';
  }
  return raw.slice(0, 140);
}

export class AiQuizService {
  /**
   * Generates multiple-choice quiz questions using Gemini AI:
   * - 5 to 10 questions for regular modules (spanning Beginner -> Intermediate -> Advanced)
   * - 20 questions for the final course assessment module, sweeping ALL course modules
   *   and organizing questions across Beginner, Intermediate, and Advanced levels.
   */
  public async generateModuleQuiz(
    courseId: string,
    moduleId: string,
    options?: {
      isFinalModule?: boolean;
      questionCount?: number;
      instructorId?: number;
      userRole?: UserRole;
    }
  ): Promise<QuizDetail> {
    // 1. Fetch course details
    const [courseRows] = await executePrepared<RowDataPacket[]>(
      `SELECT id, code, title, category, level, overview, learning_outcomes, instructor_id FROM courses WHERE id = ? LIMIT 1`,
      [courseId]
    );
    if (courseRows.length === 0) {
      throw AppError.notFound(`Course '${courseId}' not found`);
    }
    const course = courseRows[0];

    if (
      options?.userRole !== UserRole.ADMIN &&
      options?.userRole !== UserRole.SUPER_ADMIN &&
      options?.instructorId &&
      course.instructor_id !== options.instructorId
    ) {
      throw AppError.forbidden('You are only authorized to generate assessments for your own courses.');
    }

    // 2. Fetch ALL modules for this course so final assessments synthesize the complete curriculum
    const [allModuleRows] = await executePrepared<RowDataPacket[]>(
      `SELECT cm.id, cm.title, cm.description, cm.lab_project, cm.module_order, cm.is_final,
              cm.document_name,
              (SELECT cl.content FROM course_lessons cl WHERE cl.module_id = cm.id ORDER BY cl.lesson_order ASC LIMIT 1) AS lesson_content
       FROM course_modules cm
       WHERE cm.course_id = ?
       ORDER BY cm.module_order ASC`,
      [courseId]
    );

    const allModules = allModuleRows as unknown as CourseModuleRow[];
    const mod = allModules.find((m) => m.id === moduleId);
    if (!mod) {
      throw AppError.notFound(`Module '${moduleId}' not found in course '${courseId}'`);
    }

    const isFinal = Boolean(options?.isFinalModule || mod.is_final);
    const targetCount = isFinal ? 20 : Math.min(10, Math.max(5, options?.questionCount || 8));

    // Cover every instructional module in the final exam (falling back to [mod] if none exist yet)
    const nonFinalModules = allModules.filter((m) => !Boolean(m.is_final) && m.id !== moduleId);
    const syllabusModules = isFinal
      ? nonFinalModules.length > 0
        ? nonFinalModules
        : [mod]
      : [mod];

    const blueprints = buildQuestionBlueprints(syllabusModules, targetCount, isFinal, course.level);
    const levelCounts = getLevelDistributionCounts(targetCount, course.level);

    // 3. Prepare AI Prompt covering all relevant modules and explicit difficulty tiers
    const syllabusDigest = syllabusModules
      .map((m) => {
        const parts = [`- Module ${m.module_order}: "${m.title}"`];
        if (m.description) parts.push(`  Overview: ${m.description}`);
        if (m.lab_project) parts.push(`  Practical Lab: ${m.lab_project}`);
        if (m.document_name) parts.push(`  Reading Material: ${m.document_name}`);
        if (m.lesson_content) {
          const snippet = String(m.lesson_content).replace(/\s+/g, ' ').trim().slice(0, 260);
          if (snippet) parts.push(`  Notes Excerpt: ${snippet}`);
        }
        return parts.join('\n');
      })
      .join('\n\n');

    const slotMatrix = blueprints
      .map((bp, idx) => `Q${idx + 1}: Level="${bp.difficultyLevel}", Module="${bp.moduleTitle}"`)
      .join('\n');

    const systemPrompt = `You are an elite academic curriculum designer and pedagogical assessment expert for the Vanguard Studio E-Learning platform.
Your task is to generate rigorous, technically authentic multiple-choice quiz questions to evaluate student comprehension.
Every question must have exactly 4 choices with exactly 1 correct answer.
Vary which option (1, 2, 3, or 4) is marked isCorrect across questions so the correct answer is evenly distributed across A, B, C, and D—never put all correct answers in Option A.
Every question MUST declare its difficultyLevel ("Beginner", "Intermediate", or "Advanced") and moduleTitle.
Provide a clear, educational explanation for each question explaining why the correct answer is right.`;

    const userPrompt = `Generate a ${targetCount}-question multiple choice assessment for:
Course: ${course.title} (${course.code})
Category: ${course.category} | Course Level: ${course.level}
${
  isFinal
    ? `ASSESSMENT TYPE: COMPREHENSIVE FINAL COURSE EXAMINATION (20 Questions)
You MUST go through ALL ${syllabusModules.length} curriculum module(s) listed below and assign questions across progressive difficulty levels:
- Beginner (${levelCounts.Beginner} Qs): Foundational concepts, definitions, and core principles
- Intermediate (${levelCounts.Intermediate} Qs): Applied workflows, debugging, and scenario implementation
- Advanced (${levelCounts.Advanced} Qs): System architecture, trade-offs, security hardening, and cross-module synthesis

CURRICULUM MODULES TO ASSESS:
${syllabusDigest}`
    : `Module Order: ${mod.module_order}
Module Title: ${mod.title}
Module Overview: ${mod.description}
${mod.lab_project ? `Practical Lab Project: ${mod.lab_project}` : ''}
${mod.document_name ? `Module Reading Material: ${mod.document_name}` : ''}
Organize the ${targetCount} questions progressively across Beginner (${levelCounts.Beginner}), Intermediate (${levelCounts.Intermediate}), and Advanced (${levelCounts.Advanced}) levels.`
}

REQUIRED QUESTION SLOT BLUEPRINT (follow this exact order, level, and module mapping):
${slotMatrix}

Return strictly a valid JSON object matching this schema:
{
  "title": "${isFinal ? 'Comprehensive Final Course Examination' : `${mod.title} - Module Quiz`}",
  "instructions": "Achieve at least 80% to demonstrate proficiency across Beginner, Intermediate, and Advanced modules.",
  "passingScore": 80,
  "questions": [
    {
      "questionText": "Question description...",
      "questionType": "single_choice",
      "difficultyLevel": "Beginner",
      "moduleTitle": "${blueprints[0]?.moduleTitle || mod.title}",
      "displayOrder": 1,
      "explanation": "Why this answer is correct...",
      "options": [
        { "optionText": "Option A text", "isCorrect": false, "displayOrder": 1 },
        { "optionText": "Option B text", "isCorrect": false, "displayOrder": 2 },
        { "optionText": "Option C text", "isCorrect": true, "displayOrder": 3 },
        { "optionText": "Option D text", "isCorrect": false, "displayOrder": 4 }
      ]
    }
  ]
}`;

    let parsedPayload: GeneratedQuizPayload;

    try {
      const aiProvider = AiProviderFactory.getDefaultProvider();
      const result = await aiProvider.generateText(userPrompt, {
        systemPrompt,
        responseFormat: 'json',
        temperature: 0.6,
        maxTokens: isFinal ? 5200 : 2600,
        timeoutMs: 25000,
      });

      let cleanText = result.text.trim();
      if (cleanText.startsWith('```json')) {
        cleanText = cleanText.replace(/^```json\s*/, '').replace(/\s*```$/, '');
      } else if (cleanText.startsWith('```')) {
        cleanText = cleanText.replace(/^```\s*/, '').replace(/\s*```$/, '');
      }

      parsedPayload = JSON.parse(cleanText);
      if (!parsedPayload.questions || !Array.isArray(parsedPayload.questions) || parsedPayload.questions.length === 0) {
        throw new Error('AI returned empty questions array');
      }

      // Normalize AI response shape, enforce valid options, difficulty levels, and module coverage
      const normalizedQuestions: GeneratedQuestion[] = parsedPayload.questions.map((q: any, idx: number) => {
        const bp = blueprints[idx % blueprints.length];
        const rawOptions = Array.isArray(q.options)
          ? q.options
          : Array.isArray(q.choices)
          ? q.choices
          : [];

        const normalizedOptions: GeneratedOption[] = rawOptions
          .map((opt: any, oIdx: number) => {
            if (typeof opt === 'string') {
              return {
                optionText: opt.trim(),
                isCorrect: oIdx === 0,
                displayOrder: oIdx + 1,
              };
            }
            const text = String(opt?.optionText || opt?.option_text || opt?.text || opt?.label || '').trim();
            return {
              optionText: text,
              isCorrect: Boolean(opt?.isCorrect ?? opt?.is_correct ?? opt?.correct),
              displayOrder: Number(opt?.displayOrder || oIdx + 1),
            };
          })
          .filter((o: GeneratedOption) => o.optionText.length > 0);

        if (normalizedOptions.length < 2) {
          throw new Error(`AI returned insufficient options for question ${idx + 1}`);
        }

        const parsedMeta = parseQuizQuestionMetadata(
          String(q.questionText || q.question_text || q.question || '').trim()
        );
        const resolvedLevel =
          normalizeQuizDifficultyLevel(q.difficultyLevel || q.difficulty || q.level) ||
          parsedMeta.difficultyLevel ||
          bp.difficultyLevel;
        const resolvedModuleTitle =
          String(q.moduleTitle || q.moduleName || q.module || '').trim() ||
          parsedMeta.moduleTitle ||
          bp.moduleTitle;

        return {
          questionText: parsedMeta.questionText,
          questionType: q.questionType || 'single_choice',
          displayOrder: idx + 1,
          explanation: String(q.explanation || '').trim(),
          difficultyLevel: resolvedLevel,
          moduleTitle: resolvedModuleTitle,
          options: normalizedOptions,
        };
      });

      if (normalizedQuestions.some((q) => !q.questionText)) {
        throw new Error('AI returned empty question text');
      }

      // Sort cleanly by progressive level (Beginner -> Intermediate -> Advanced)
      normalizedQuestions.sort(
        (a, b) =>
          LEVEL_RANK[a.difficultyLevel || 'Intermediate'] -
          LEVEL_RANK[b.difficultyLevel || 'Intermediate']
      );
      normalizedQuestions.forEach((q, idx) => {
        q.displayOrder = idx + 1;
      });

      parsedPayload.questions = normalizedQuestions;
    } catch (err) {
      console.warn('Gemini AI generation encountered an issue, deploying authoritative multi-module generator fallback:', err);
      parsedPayload = this.generateFallbackQuestions(course, mod, blueprints, isFinal);
    }

    // 4. Persist quiz and questions to database
    return await this.saveGeneratedQuiz(courseId, moduleId, mod, parsedPayload);
  }

  /**
   * Persists generated questions (with level and module metadata) and options into relational database.
   */
  private async saveGeneratedQuiz(
    courseId: string,
    moduleId: string,
    moduleData: any,
    payload: GeneratedQuizPayload
  ): Promise<QuizDetail> {
    const quizTitle = payload.title || `${moduleData.title} Quiz`;
    const instructions =
      payload.instructions ||
      'Achieve at least 80% across Beginner, Intermediate, and Advanced assessment items to earn credit.';
    const passingScore = payload.passingScore ?? 80;

    // Check if a default lesson exists for this module; if not, create one
    let lessonId: string | null = null;
    const [lessonRows] = await executePrepared<RowDataPacket[]>(
      `SELECT id FROM course_lessons WHERE module_id = ? ORDER BY lesson_order ASC LIMIT 1`,
      [moduleId]
    );

    if (lessonRows.length > 0) {
      lessonId = lessonRows[0].id;
    } else {
      lessonId = `${moduleId}-assessment`;
      await executePrepared(
        `INSERT INTO course_lessons (id, module_id, lesson_order, title, slug, duration_minutes, type, description, is_published)
         VALUES (?, ?, 1, ?, ?, 30, 'quiz', ?, 1)
         ON DUPLICATE KEY UPDATE title = VALUES(title)`,
        [lessonId, moduleId, `${moduleData.title} - Assessment`, `${moduleId}-assessment`, `Assessment for ${moduleData.title}`]
      );
    }

    // Check if an existing quiz exists for this module or lesson
    const [existingQuizzes] = await executePrepared<RowDataPacket[]>(
      `SELECT id FROM quizzes WHERE module_id = ? OR lesson_id = ? LIMIT 1`,
      [moduleId, lessonId]
    );

    let quizId: number;

    if (existingQuizzes.length > 0) {
      quizId = existingQuizzes[0].id;
      await executePrepared(
        `UPDATE quizzes SET title = ?, instructions = ?, passing_score = ?, module_id = ?, course_id = ? WHERE id = ?`,
        [quizTitle, instructions, passingScore, moduleId, courseId, quizId]
      );
      await executePrepared(`DELETE FROM quiz_questions WHERE quiz_id = ?`, [quizId]);
    } else {
      const [insertRes] = await executePrepared<ResultSetHeader>(
        `INSERT INTO quizzes (lesson_id, module_id, course_id, title, instructions, passing_score)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [lessonId, moduleId, courseId, quizTitle, instructions, passingScore]
      );
      quizId = insertRes.insertId;
    }

    const savedQuestions: QuizQuestion[] = [];

    if (payload.questions.length > 0) {
      const qPlaceholders = payload.questions.map(() => '(?, ?, ?, ?, ?)').join(', ');
      const qParams = payload.questions.flatMap((q, qIdx) => [
        quizId,
        formatQuizQuestionWithMetadata(q.questionText, q.difficultyLevel, q.moduleTitle),
        q.questionType || 'single_choice',
        qIdx + 1,
        q.explanation || '',
      ]);

      await pool.query<ResultSetHeader>(
        `INSERT INTO quiz_questions (quiz_id, question_text, question_type, display_order, explanation)
         VALUES ${qPlaceholders}`,
        qParams
      );

      const [insertedQuestions] = await executePrepared<RowDataPacket[]>(
        `SELECT id, question_text, question_type, display_order, explanation
         FROM quiz_questions
         WHERE quiz_id = ?
         ORDER BY display_order ASC`,
        [quizId]
      );

      const questionIdByOrder = new Map<number, number>();
      for (const row of insertedQuestions) {
        questionIdByOrder.set(Number(row.display_order), Number(row.id));
      }

      const optPlaceholders: string[] = [];
      const optParams: unknown[] = [];
      const questionIds: number[] = [];

      for (let qIdx = 0; qIdx < payload.questions.length; qIdx++) {
        const q = payload.questions[qIdx];
        const qOrder = qIdx + 1;
        const questionId = questionIdByOrder.get(qOrder);
        if (!questionId) continue;

        questionIds.push(questionId);
        const hasCorrect = q.options.some((o) => o.isCorrect);
        if (!hasCorrect && q.options.length > 0) {
          q.options[0].isCorrect = true;
        }

        const shuffledOptions = shuffleGeneratedOptions(q.options);
        for (let oIdx = 0; oIdx < shuffledOptions.length; oIdx++) {
          const opt = shuffledOptions[oIdx];
          optPlaceholders.push('(?, ?, ?, ?)');
          optParams.push(questionId, opt.optionText, opt.isCorrect ? 1 : 0, oIdx + 1);
        }
      }

      const optionsByQuestion = new Map<number, QuizOption[]>();
      if (optPlaceholders.length > 0 && questionIds.length > 0) {
        await pool.query<ResultSetHeader>(
          `INSERT INTO quiz_options (question_id, option_text, is_correct, display_order)
           VALUES ${optPlaceholders.join(', ')}`,
          optParams
        );

        const idPlaceholders = questionIds.map(() => '?').join(', ');
        const [insertedOpts] = await pool.query<RowDataPacket[]>(
          `SELECT id, question_id, option_text, is_correct, display_order
           FROM quiz_options
           WHERE question_id IN (${idPlaceholders})
           ORDER BY display_order ASC`,
          questionIds
        );

        for (const optRow of insertedOpts) {
          const qId = Number(optRow.question_id);
          const list = optionsByQuestion.get(qId) || [];
          list.push({
            id: Number(optRow.id),
            questionId: qId,
            optionText: optRow.option_text,
            isCorrect: Boolean(optRow.is_correct),
            displayOrder: Number(optRow.display_order),
          } as QuizOption & { isCorrect?: boolean });
          optionsByQuestion.set(qId, list);
        }
      }

      for (let qIdx = 0; qIdx < payload.questions.length; qIdx++) {
        const q = payload.questions[qIdx];
        const qOrder = qIdx + 1;
        const questionId = questionIdByOrder.get(qOrder);
        if (!questionId) continue;

        const { questionText: cleanText } = parseQuizQuestionMetadata(q.questionText);
        savedQuestions.push({
          id: questionId,
          quizId,
          questionText: cleanText,
          questionType: (q.questionType as any) || 'single_choice',
          displayOrder: qOrder,
          explanation: q.explanation,
          difficultyLevel: q.difficultyLevel,
          moduleTitle: q.moduleTitle,
          options: optionsByQuestion.get(questionId) || [],
        });
      }
    }

    await executePrepared(`UPDATE course_modules SET quiz_id = ? WHERE id = ?`, [quizId, moduleId]);

    return {
      id: quizId,
      lessonId: lessonId || moduleId,
      title: quizTitle,
      instructions,
      passingScore,
      totalQuestions: savedQuestions.length,
      questions: savedQuestions,
    };
  }

  /**
   * Deterministic multi-module & multi-level question generator for offline/resilience.
   * Covers every module in blueprints across Beginner, Intermediate, and Advanced tiers.
   */
  public generateFallbackQuestions(
    course: any,
    _targetMod: CourseModuleRow,
    blueprints: QuestionBlueprint[],
    isFinal: boolean
  ): GeneratedQuizPayload {
    const levelTemplates: Record<
      QuizDifficultyLevel,
      Array<{
        stem: (modTitle: string, summary: string) => string;
        correct: (modTitle: string) => string;
        distractors: (modTitle: string) => [string, string, string];
        explanation: (modTitle: string, summary: string) => string;
      }>
    > = {
      Beginner: [
        {
          stem: (modTitle, summary) =>
            `In "${modTitle}", what foundational objective guides work around ${summary}?`,
          correct: (modTitle) =>
            `Establishing clear structural fundamentals and clean component boundaries for ${modTitle}`,
          distractors: () => [
            'Skipping input validation and mixing all application layers into one file',
            'Hardcoding production credentials directly in client-side views',
            'Bypassing baseline setup checks to deploy unverified drafts',
          ],
          explanation: (modTitle, summary) =>
            `At the Beginner level, "${modTitle}" establishes foundational structure (${summary}) before introducing scaling or optimization complexity.`,
        },
        {
          stem: (modTitle) =>
            `Which core practice is essential when first implementing concepts from "${modTitle}"?`,
          correct: () =>
            'Decomposing requirements into small, verifiable units with clear naming and documentation',
          distractors: () => [
            'Relying on implicit global state across unrelated subsystems',
            'Ignoring edge-case inputs during initial implementation',
            'Disabling automated checks until final release day',
          ],
          explanation: (modTitle) =>
            `Clear modular decomposition and documented contracts form the entry-level baseline of "${modTitle}".`,
        },
      ],
      Intermediate: [
        {
          stem: (modTitle, summary) =>
            `When applying "${modTitle}" in a live scenario (${summary}), how should recurring workflow errors be diagnosed and handled?`,
          correct: (modTitle) =>
            `Validate state boundaries with structured error handling and targeted tests scoped to ${modTitle}`,
          distractors: () => [
            'Suppress exceptions silently so users never see warning telemetry',
            'Restart the application container manually on every unexpected payload',
            'Bypass schema checks whenever incoming payload formats change',
          ],
          explanation: (modTitle) =>
            `Intermediate practice in "${modTitle}" requires isolating failing boundaries, handling errors explicitly, and verifying fixes with reproducible tests.`,
        },
        {
          stem: (modTitle) =>
            `How do you maintain reliable data flow and maintainability when integrating "${modTitle}" with adjacent modules?`,
          correct: () =>
            'Enforce typed interface contracts, clean state transitions, and bounded retries at integration points',
          distractors: () => [
            'Duplicate stateful logic independently inside every consumer view',
            'Poll shared storage continuously in an unbounded synchronous loop',
            'Hardcode environment-specific URLs inside reusable library modules',
          ],
          explanation: (modTitle) =>
            `Typed contracts and explicit state boundaries keep "${modTitle}" dependable as multiple modules collaborate.`,
        },
      ],
      Advanced: [
        {
          stem: (modTitle, summary) =>
            `At production scale, what architectural trade-off best strengthens "${modTitle}" (${summary}) under high concurrency and security scrutiny?`,
          correct: () =>
            'Combining parameterized boundary enforcement, idempotent state transitions, and observability instrumentation',
          distractors: () => [
            'Removing database isolation and cache invalidation to reduce lock contention',
            'Running unsanitized dynamic expressions for faster prototyping in production',
            'Coupling critical-path background tasks synchronously inside user HTTP requests',
          ],
          explanation: (modTitle) =>
            `Advanced mastery of "${modTitle}" balances throughput, defensive security boundaries, and observable failure recovery at production scale.`,
        },
        {
          stem: (modTitle) =>
            `When evaluating end-to-end resilience for "${modTitle}" across the full system lifecycle, which strategy prevents cascading degradation?`,
          correct: () =>
            'Applying circuit breakers, backpressure controls, and atomic persistence boundaries',
          distractors: () => [
            'Retrying failed downstream calls immediately in tight infinite loops',
            'Sharing unpooled database connections across unauthenticated endpoints',
            'Disabling audit logging and rate limiting during peak traffic spikes',
          ],
          explanation: (modTitle) =>
            `Production-grade design in "${modTitle}" pairs bounded backpressure with atomic persistence to isolate faults cleanly.`,
        },
      ],
    };

    const questions: GeneratedQuestion[] = blueprints.map((bp, i) => {
      const modTitle = bp.moduleData.title || 'Core Engineering Principles';
      const summary = summarizeModuleTopics(bp.moduleData);
      const templatesForLevel = levelTemplates[bp.difficultyLevel];
      const tpl = templatesForLevel[i % templatesForLevel.length];

      const rawChoices: GeneratedOption[] = [
        { optionText: tpl.correct(modTitle), isCorrect: true, displayOrder: 1 },
        ...tpl.distractors(modTitle).map((text, idx) => ({
          optionText: text,
          isCorrect: false,
          displayOrder: idx + 2,
        })),
      ];

      const shuffled = shuffleGeneratedOptions(rawChoices);

      return {
        questionText: tpl.stem(modTitle, summary),
        questionType: 'single_choice',
        displayOrder: i + 1,
        explanation: tpl.explanation(modTitle, summary),
        difficultyLevel: bp.difficultyLevel,
        moduleTitle: bp.moduleTitle,
        options: shuffled,
      };
    });

    return {
      title: isFinal
        ? `Comprehensive Final Course Examination (${course.code})`
        : `${blueprints[0]?.moduleData.title || 'Module'} - Module Quiz`,
      instructions:
        'Questions span all course modules and progress across Beginner, Intermediate, and Advanced levels. Achieve 80% or higher to pass.',
      passingScore: 80,
      questions,
    };
  }
}

export const aiQuizService = new AiQuizService();
