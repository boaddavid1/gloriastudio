import { IAiProvider, AiGenerateOptions, AiGenerateResult } from './interfaces';

export class MockAiProvider implements IAiProvider {
  public readonly name = 'mock';
  public readonly defaultModel = 'mock-tutor-v1';

  public isConfigured(): boolean {
    return true;
  }

  public async generateText(prompt: string, options?: AiGenerateOptions): Promise<AiGenerateResult> {
    const isJson = options?.responseFormat === 'json';
    let text = '';

    if (isJson) {
      const lowerPrompt = prompt.toLowerCase();

      if (lowerPrompt.includes('lecture script') || lowerPrompt.includes('video lecture script')) {
        text = JSON.stringify({
          topic: 'Modern DOM Architecture',
          targetDurationMinutes: 15,
          audienceLevel: 'Beginner',
          introduction: 'Welcome African innovators! In this lesson, we explore how modern browsers construct and manipulate the Document Object Model.',
          sections: [
            {
              heading: '1. What is the DOM?',
              durationMinutes: 4,
              talkingPoints: [
                'Explain HTML parsing and node tree construction.',
                'Distinguish between markup on disk and the live DOM in memory.',
              ],
              visualCue: 'Show diagram of HTML document parsing into tree nodes.',
            },
            {
              heading: '2. DOM Event Propagation',
              durationMinutes: 6,
              talkingPoints: [
                'Explain the three phases: Capturing, Target, and Bubbling.',
                'Demonstrate event delegation using a parent container listener.',
              ],
              visualCue: 'Live coding demonstration of a button click with console logging.',
            },
          ],
          practicalDemonstration: 'Open the in-browser sandbox and build an interactive counter updating dynamically.',
          recap: 'We covered tree nodes, event listeners, and safe client state management.',
          assessmentPrompts: [
            'What is the difference between event.stopPropagation() and event.preventDefault()?',
            'Why is event delegation better than binding 100 individual listeners?',
          ],
        });
      } else if (lowerPrompt.includes('course curriculum proposal') || lowerPrompt.includes('curriculum proposal') || lowerPrompt.includes('modular syllabus')) {
        text = JSON.stringify({
          suggestedTitles: [
            'Full-Stack Web Development for African Innovators',
            'Modern Cloud & API Architecture',
            'Applied Software Engineering',
          ],
          description: 'A comprehensive, project-based curriculum designed for students mastering modern full-stack development, database persistence, and cloud systems.',
          learningOutcomes: [
            'Architect scalable backend REST services with Express and MySQL',
            'Build responsive, accessible user interfaces with React and Tailwind CSS',
            'Implement secure token-based authentication and role-based access control',
            'Deploy containerized web applications with automated testing',
          ],
          moduleOutcomes: [
            {
              moduleTitle: 'Module 1: Foundations & Architecture',
              lessons: [
                {
                  title: 'Introduction to Fullstack Architecture',
                  description: 'Core concepts of client-server models, HTTP protocol, and REST principles.',
                  type: 'video',
                },
                {
                  title: 'Database Schema Design & Parameterization',
                  description: 'Designing normalized relational schemas and preventing SQL injection.',
                  type: 'reading',
                },
              ],
            },
            {
              moduleTitle: 'Module 2: Interactive Frontend & State',
              lessons: [
                {
                  title: 'Building Interactive Components',
                  description: 'Component architecture, state lifting, and unidirectional data flow.',
                  type: 'lab',
                },
              ],
            },
          ],
        });
      } else if (lowerPrompt.includes('practice questions') || lowerPrompt.includes('quiz')) {
        text = JSON.stringify({
          topic: 'Web Fundamentals',
          difficulty: 'Beginner',
          questions: [
            {
              id: 'q-mock-1',
              questionText: 'What is the primary role of the Document Object Model (DOM)?',
              questionType: 'single_choice',
              options: [
                'To connect web pages to scripts or programming languages by representing document structure in memory',
                'To compile HTML markup into binary executable machine code',
                'To store user authentication cookies in the browser cache',
                'To route HTTP network requests across DNS gateways',
              ],
              correctOptionIndex: 0,
              explanation: 'The DOM represents an HTML document as a tree of objects that can be manipulated dynamically with JavaScript.',
              difficulty: 'Beginner',
            },
            {
              id: 'q-mock-2',
              questionText: 'Which CSS property is best suited for 1-dimensional responsive layouts with alignment?',
              questionType: 'single_choice',
              options: [
                'display: flex',
                'float: left',
                'position: fixed',
                'display: inline',
              ],
              correctOptionIndex: 0,
              explanation: 'Flexbox provides a robust model for distributing space and aligning items along a single axis (row or column).',
              difficulty: 'Beginner',
            },
          ],
        });
      } else if (lowerPrompt.includes('timeline outline') || lowerPrompt.includes('video outline') || lowerPrompt.includes('interactive checkpoint')) {
        text = JSON.stringify({
          title: 'Mastering Full-Stack DOM & State Management',
          estimatedDurationMinutes: 10,
          timeline: [
            {
              timestampRange: '00:00 - 02:00',
              sectionTitle: 'Introduction & Architecture Overview',
              visualFocus: 'Architecture slide showing browser rendering engine pipeline.',
              suggestedCheckpoint: {
                type: 'reflection',
                prompt: 'Think of one web app you use daily. How many dynamic elements change on its home screen?',
              },
            },
            {
              timestampRange: '02:00 - 06:30',
              sectionTitle: 'Live Coding: Event Delegation',
              visualFocus: 'Split screen with Code Playground and live browser preview.',
              suggestedCheckpoint: {
                type: 'quiz',
                prompt: 'Which phase of DOM event dispatch triggers first?',
              },
            },
            {
              timestampRange: '06:30 - 10:00',
              sectionTitle: 'Summary & Practice Lab Assignment',
              visualFocus: 'Summary checklist and link to the student coding lab.',
            },
          ],
        });
      } else if (lowerPrompt.includes('untrusted user code') || lowerPrompt.includes('statically') || lowerPrompt.includes('explain the following')) {
        text = JSON.stringify({
          overview: 'The provided code snippet demonstrates interactive event handling and DOM manipulation.',
          lineByLineAnalysis: [
            { lineRange: 'Lines 1-3', explanation: 'Initializes state variables and retrieves references to required DOM elements.' },
            { lineRange: 'Lines 4-8', explanation: 'Attaches an event listener to respond to user interactions and updates element text content.' },
          ],
          potentialIssues: [
            {
              issue: 'Missing null checks on document.getElementById',
              severity: 'medium',
              suggestion: 'Verify the element exists before attempting to attach event listeners.',
            },
          ],
          accessibilityAndBestPractices: [
            'Ensure interactive elements are keyboard focusable and carry descriptive aria labels.',
            'Keep style modifications within CSS classes rather than mutating inline styles directly.',
          ],
          suggestedImprovements: 'Wrap DOM access inside an event listener for DOMContentLoaded to prevent race conditions during script execution.',
        });
      } else if (lowerPrompt.includes('summarize') || lowerPrompt.includes('summary')) {
        text = JSON.stringify({
          summary: 'This lesson covers fundamental web engineering principles, demonstrating how HTML structures the page, CSS governs responsive layout, and JavaScript adds reactive behavior.',
          keyTakeaways: [
            'Separation of concerns is essential for maintainable frontend architectures.',
            'Event delegation leverages DOM propagation (capturing and bubbling) efficiently.',
            'Client-side state should dictate UI rendering predictably.',
          ],
          glossary: [
            { term: 'DOM', definition: 'Document Object Model, an in-memory tree representation of the HTML document.' },
            { term: 'Event Bubbling', definition: 'The phase where an event triggers on the innermost target element and bubbles upward through ancestor elements.' },
            { term: 'IFrame Sandbox', definition: 'A security mechanism isolating untrusted content within an opaque execution context.' },
          ],
          revisionNotes: [
            'Always use prepared statements on the backend for database queries.',
            'Never grant allow-same-origin to untrusted client code in sandboxed iframes.',
            'Verify server-side authorization before returning private course materials.',
          ],
        });
      } else {
        text = JSON.stringify({
          message: 'Mock pedagogical response generated successfully.',
        });
      }
    } else {
      // Freeform chat / tutor text
      text = `Hello learner! I am your Vanguard Studio AI Tutor. 

When working with web development and ICT concepts, remember:
1. Break down complex requirements into smaller milestones.
2. Use \`console.log()\` to inspect state changes in your browser sandbox.
3. Test edge cases such as empty inputs or missing elements.

How can I help you think through your current exercise?`;
    }

    return {
      text,
      provider: this.name,
      model: this.defaultModel,
      inputTokensEstimate: Math.ceil(prompt.length / 4),
      outputTokensEstimate: Math.ceil(text.length / 4),
    };
  }

  public async transcribeMedia(
    _buffer: Buffer,
    _mimeType: string,
    prompt: string
  ): Promise<AiGenerateResult> {
    const topicMatch = prompt.match(/Module Title:\s*(.+)/i);
    const topic = topicMatch?.[1]?.trim() || 'Video Lecture';

    const text = JSON.stringify({
      transcript: `Welcome to this lecture on ${topic}. In this session, we break down the core architectural principles, step-by-step workflow, and practical engineering guidelines you need to apply in real projects. Pay close attention to how each concept builds toward production reliability and clean system design.`,
      summary: `Comprehensive video lecture covering ${topic}, core terminology, and practical implementation steps.`,
      keyTakeaways: [
        `Understand the foundational principles behind ${topic}.`,
        'Apply structured engineering workflows from planning to verification.',
        'Review practical examples and check understanding with the module quiz.',
      ],
    });

    return {
      text,
      provider: this.name,
      model: this.defaultModel,
      inputTokensEstimate: Math.ceil(prompt.length / 4),
      outputTokensEstimate: Math.ceil(text.length / 4),
    };
  }
}

