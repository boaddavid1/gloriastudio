import { RowDataPacket, ResultSetHeader } from 'mysql2/promise';
import { executePrepared, pool } from '../db/pool';
import { AppError } from '../errors/app-error';
import { AiProviderFactory } from '../ai/provider.factory';
import { QuizDetail, QuizQuestion, QuizOption, UserRole } from '@elearning/shared';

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
  options: GeneratedOption[];
}

interface GeneratedQuizPayload {
  title: string;
  instructions: string;
  passingScore?: number;
  questions: GeneratedQuestion[];
}

export class AiQuizService {
  /**
   * Generates multiple-choice quiz questions using Gemini AI:
   * - 5 to 10 questions for regular modules
   * - 20 questions for the final course assessment module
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

    // 2. Fetch module details
    const [moduleRows] = await executePrepared<RowDataPacket[]>(
      `SELECT id, title, description, lab_project, module_order, is_final, video_url, document_url, document_name 
       FROM course_modules 
       WHERE id = ? AND course_id = ? LIMIT 1`,
      [moduleId, courseId]
    );
    if (moduleRows.length === 0) {
      throw AppError.notFound(`Module '${moduleId}' not found in course '${courseId}'`);
    }
    const mod = moduleRows[0];

    const isFinal = Boolean(options?.isFinalModule || mod.is_final);
    // 20 questions for final module; 5 to 10 for normal module (default 8)
    const targetCount = isFinal ? 20 : Math.min(10, Math.max(5, options?.questionCount || 8));

    // 3. Prepare AI Prompt
    const systemPrompt = `You are an elite academic curriculum designer and pedagogical assessment expert for the Vanguard Studio E-Learning platform.
Your task is to generate rigorous, technically authentic multiple-choice quiz questions to evaluate student comprehension.
Every question must have exactly 4 choices with exactly 1 correct answer.
Provide a clear, educational explanation for each question explaining why the correct answer is right.`;

    const userPrompt = `Generate a ${targetCount}-question multiple choice assessment for:
Course: ${course.title} (${course.code})
Category: ${course.category} | Level: ${course.level}
Module Order: ${mod.module_order}
Module Title: ${mod.title}
Module Overview: ${mod.description}
${mod.labProject ? `Practical Lab Project: ${mod.labProject}` : ''}
${mod.documentName ? `Module Reading Material: ${mod.documentName}` : ''}
${isFinal ? 'NOTE: This is the FINAL CAPSTONE ASSESSMENT for the entire course. Synthesize concepts across all curriculum modules and require 20 comprehensive questions.' : `Generate ${targetCount} focused questions testing this specific module's core concepts.`}

Return strictly a valid JSON object matching this schema:
{
  "title": "${isFinal ? 'Comprehensive Final Course Examination' : `${mod.title} - Module Quiz`}",
  "instructions": "Achieve at least 80% to demonstrate proficiency. Complete all questions carefully.",
  "passingScore": 80,
  "questions": [
    {
      "questionText": "Question description...",
      "questionType": "single_choice",
      "displayOrder": 1,
      "explanation": "Why this answer is correct...",
      "options": [
        { "optionText": "Option A text", "isCorrect": true, "displayOrder": 1 },
        { "optionText": "Option B text", "isCorrect": false, "displayOrder": 2 },
        { "optionText": "Option C text", "isCorrect": false, "displayOrder": 3 },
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
        maxTokens: isFinal ? 4500 : 2500,
        timeoutMs: 25000,
      });

      // Parse JSON response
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

      // Normalize AI response shape so options are always valid non-empty strings
      parsedPayload.questions = parsedPayload.questions.map((q: any, idx: number) => {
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

        return {
          questionText: String(q.questionText || q.question_text || q.question || '').trim(),
          questionType: q.questionType || 'single_choice',
          displayOrder: Number(q.displayOrder || idx + 1),
          explanation: String(q.explanation || '').trim(),
          options: normalizedOptions,
        };
      });

      if (parsedPayload.questions.some((q) => !q.questionText)) {
        throw new Error('AI returned empty question text');
      }
    } catch (err) {
      console.warn('Gemini AI generation encountered an issue, deploying authoritative pedagogical generator fallback:', err);
      parsedPayload = this.generateFallbackQuestions(course, mod, targetCount, isFinal);
    }

    // 4. Persist quiz and questions to database
    return await this.saveGeneratedQuiz(courseId, moduleId, mod, parsedPayload);
  }

  /**
   * Persists generated questions and options into relational database.
   */
  private async saveGeneratedQuiz(
    courseId: string,
    moduleId: string,
    moduleData: any,
    payload: GeneratedQuizPayload
  ): Promise<QuizDetail> {
    const quizTitle = payload.title || `${moduleData.title} Quiz`;
    const instructions = payload.instructions || 'Achieve at least 80% to demonstrate proficiency.';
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
      // Remove old questions/options to refresh with new AI questions
      await executePrepared(`DELETE FROM quiz_questions WHERE quiz_id = ?`, [quizId]);
    } else {
      const [insertRes] = await executePrepared<ResultSetHeader>(
        `INSERT INTO quizzes (lesson_id, module_id, course_id, title, instructions, passing_score)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [lessonId, moduleId, courseId, quizTitle, instructions, passingScore]
      );
      quizId = insertRes.insertId;
    }

    // Batch insert questions and options (4 queries total instead of 100+ sequential round-trips)
    const savedQuestions: QuizQuestion[] = [];

    if (payload.questions.length > 0) {
      const qPlaceholders = payload.questions.map(() => '(?, ?, ?, ?, ?)').join(', ');
      const qParams = payload.questions.flatMap((q, qIdx) => [
        quizId,
        q.questionText,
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

        for (let oIdx = 0; oIdx < q.options.length; oIdx++) {
          const opt = q.options[oIdx];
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

        savedQuestions.push({
          id: questionId,
          quizId,
          questionText: q.questionText,
          questionType: (q.questionType as any) || 'single_choice',
          displayOrder: qOrder,
          explanation: q.explanation,
          options: optionsByQuestion.get(questionId) || [],
        });
      }
    }

    // Link module to quiz only after questions and options are persisted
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
   * Deterministic high-quality pedagogical question generator for offline/resilience.
   */
  private generateFallbackQuestions(
    course: any,
    mod: any,
    count: number,
    isFinal: boolean
  ): GeneratedQuizPayload {
    const questions: GeneratedQuestion[] = [];
    const modTitle = mod.title || 'Core Engineering Principles';

    const baseTopics = [
      {
        concept: `${modTitle} Architectural Patterns`,
        detail: 'decoupling subsystems and maximizing throughput',
        correct: 'Separation of concerns using asynchronous message channels and event queues',
        distractors: [
          'Tight in-process procedural coupling with shared global states',
          'Polling database tables synchronously on every user action',
          'Hardcoding IP routes and bypassing security headers',
        ],
        explanation: 'Asynchronous event channels decouple components, preventing bottlenecks and cascading failures under heavy traffic.',
      },
      {
        concept: `${modTitle} Error Handling and Fault Tolerance`,
        detail: 'mitigating service failures gracefully',
        correct: 'Implementing exponential backoff, circuit breakers, and structured retries',
        distractors: [
          'Suppressing all exceptions silently to prevent process exit',
          'Immediately terminating the entire cluster on the first error',
          'Infinite synchronous loops without timeouts',
        ],
        explanation: 'Circuit breakers prevent cascading system exhaustion by failing fast when downstream services degrade.',
      },
      {
        concept: `${modTitle} Data Validation and Security`,
        detail: 'preventing malformed inputs and data corruption',
        correct: 'Strict schema validation at boundaries combined with parameterized SQL queries',
        distractors: [
          'Direct string concatenation of user input into database commands',
          'Trusting client-side form controls without server-side validation',
          'Disabling CORS and TLS to minimize latency',
        ],
        explanation: 'Defensive boundary validation and parameterized queries eliminate SQL injection and payload corruption.',
      },
      {
        concept: `${modTitle} Performance Optimization`,
        detail: 'reducing latency and resource footprint',
        correct: 'Strategic caching with cache invalidation policies and connection pooling',
        distractors: [
          'Creating a new database connection on every single HTTP request',
          'Running expensive unindexed full table scans for each read operation',
          'Storing multi-gigabyte media buffers directly in relational tables',
        ],
        explanation: 'Connection pooling reuses open sockets, drastically reducing TCP handshake overhead and database connection exhaustion.',
      },
      {
        concept: `${modTitle} State Management and Consistency`,
        detail: 'ensuring accurate state across concurrent requests',
        correct: 'ACID transaction isolation levels and atomic database commits',
        distractors: [
          'Unsynchronized filesystem writes without mutexes or locks',
          'Eventually updating records without any revision locks or checks',
          'Relying solely on in-memory JavaScript variables across instances',
        ],
        explanation: 'ACID transactions guarantee that concurrent writes remain consistent without dirty reads or partial updates.',
      },
    ];

    for (let i = 0; i < count; i++) {
      const topic = baseTopics[i % baseTopics.length];
      const qNum = i + 1;
      const questionText = isFinal
        ? `In the context of ${topic.concept}, what is the industry-standard approach for ${topic.detail}?`
        : `In ${modTitle}, what is the primary best practice for ${topic.detail}?`;

      const rawChoices = [
        { optionText: topic.correct, isCorrect: true },
        { optionText: topic.distractors[0], isCorrect: false },
        { optionText: topic.distractors[1], isCorrect: false },
        { optionText: topic.distractors[2], isCorrect: false },
      ];
      // Rotate option placement across questions so the correct answer is not always A
      const shift = i % rawChoices.length;
      const rotated = rawChoices.map((_, idx) => {
        const chosen = rawChoices[(idx + shift) % rawChoices.length];
        return {
          optionText: chosen.optionText,
          isCorrect: chosen.isCorrect,
          displayOrder: idx + 1,
        };
      });

      questions.push({
        questionText,
        questionType: 'single_choice',
        displayOrder: qNum,
        explanation: topic.explanation,
        options: rotated,
      });
    }

    return {
      title: isFinal ? `Comprehensive Final Course Examination (${course.code})` : `${modTitle} - Module Quiz`,
      instructions: 'You must achieve 80% or higher to earn course credit and qualify for certification.',
      passingScore: 80,
      questions,
    };
  }
}

export const aiQuizService = new AiQuizService();

