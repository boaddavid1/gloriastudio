-- Migration: 008_seed_interactive_content.sql
-- Description: Seeds rich interactive lessons, WebVTT subtitles, video markers, playground exercises, and quizzes.

-- 1. Update Lesson Content and Video Reference for les-1-1
UPDATE course_lessons 
SET 
  video_url = 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4',
  description = 'Learn the architectural foundations of modern web engineering: monorepo orchestration, shared contract enforcement, and reproducible build tooling.',
  content = '# Monorepo Architecture & Modern Web Tooling\n\nWelcome to **Gloria Studio** — the engineering platform designed for resilient web applications.\n\n### Core Engineering Principles\n1. **Contract First**: Always define domain models and validation schemas before writing route handlers.\n2. **Type Safety**: Enforce strict TypeScript compilation without implicit `any`.\n3. **Network Isolation**: Protect server credentials and prevent frontend direct database connections.\n\n> "Resilience in distributed systems begins with zero assumptions about client-side integrity."\n\nReview the video lecture above, monitor the interactive timeline markers, and take notes directly in your workspace.'
WHERE id = 'les-1-1';

-- Update les-1-2 reading content
UPDATE course_lessons
SET
  description = 'Deep dive into runtime validation, boundary isolation, and domain model serialization with Zod schemas.',
  content = '# Shared Schema Design with Zod\n\nClient-side form validation is essential for good user experience, but **server-side schema verification** is mandatory for system security.\n\n### Why Zod?\n- **Inferred Types**: Eliminate drift between runtime schemas and compile-time TypeScript interfaces.\n- **Defensive Parsing**: Reject malformed request payloads before they reach business controllers.\n- **Sanitized Errors**: Return structured field-level validation errors to clients without disclosing internal server stack traces.\n\n```typescript\nimport { z } from "zod";\n\nexport const CreateCourseSchema = z.object({\n  title: z.string().min(5).max(100),\n  category: z.string().min(2),\n  durationHours: z.number().int().positive()\n});\n```\n\nComplete the assessment quiz below to verify your mastery of schema boundaries.'
WHERE id = 'les-1-2';

-- Update les-1-3 lab exercise description
UPDATE course_lessons
SET
  description = 'Interactive code lab: Construct a responsive, accessible profile card using semantic HTML5, modern CSS Grid/Flexbox, and DOM event listeners.',
  content = '# Hands-on Lab: Component Architecture & DOM State\n\nIn this exercise, you will build a responsive Learner Profile Card using the in-browser sandbox.\n\n### Requirements:\n1. Update the HTML structure with semantic tags.\n2. Style the card using CSS custom properties and Flexbox.\n3. Write JavaScript to handle interactive state changes when the learner clicks the status toggle.'
WHERE id = 'les-1-3';

-- 2. Seed WebVTT Subtitles for les-1-1
INSERT IGNORE INTO video_subtitles (id, lesson_id, language, label, vtt_content, is_default) VALUES
(1, 'les-1-1', 'en', 'English (Full)', 'WEBVTT - Monorepo Workspaces & Architecture Lecture

00:00:01.000 --> 00:00:06.000
Welcome to Module 1 of Full-Stack Systems & Resilient Web Engineering.

00:00:06.500 --> 00:00:12.000
In this lecture, we explore monorepo workspaces and shared type safety across Africa-focused platforms.

00:00:13.000 --> 00:00:20.000
Notice how dividing our codebase into apps and shared packages prevents duplicate domain schemas.

00:00:21.000 --> 00:00:29.000
At this stage, we configure contract boundaries to guarantee that frontend requests match backend Zod schemas exactly.

00:00:30.000 --> 00:00:40.000
Next, observe how parameterized prepared statements guard against SQL injection while maintaining sub-millisecond query execution.
', TRUE);

-- 3. Seed Interactive Video Markers for les-1-1
INSERT IGNORE INTO video_interactive_markers (id, lesson_id, timestamp_seconds, marker_type, title, content, question_payload, duration_seconds) VALUES
(1, 'les-1-1', 10, 'reflection', 'Architectural Reflection', 'Why should a frontend web client never connect directly to MySQL or store raw database credentials?', NULL, 15),
(2, 'les-1-1', 25, 'quiz', 'Quick Knowledge Check', 'Which design pattern guarantees that API request validation matches client types?', JSON_OBJECT(
  'question', 'What guarantees runtime schema validation and compile-time TypeScript type synchronization?',
  'options', JSON_ARRAY('Shared Zod schemas', 'Manual interface copying', 'Plain JSON comments', 'Browser cookies'),
  'correctIndex', 0
), 20);

-- 4. Seed In-Browser Code Playground Exercise for les-1-3
INSERT IGNORE INTO code_exercises (
  id, lesson_id, title, instructions, initial_html, initial_css, initial_js, solution_html, solution_css, solution_js, test_rubric
) VALUES
(
  1,
  'les-1-3',
  'Interactive Learner Profile Card',
  '### Objective\nBuild an interactive African Developer Profile Card.\n\n1. Replace the placeholder text in `<h1 id="name">` with your full name.\n2. Change the `--accent-color` in CSS to `#2563EB` (Electric Blue).\n3. Add a click event listener in JavaScript to toggle the status badge between "Online Learning" and "Focused on Code".\n\nClick **Run Code** to compile your layout in the safe sandbox preview below!',
  '<!-- Learner Profile Card -->
<div class="card">
  <div class="avatar-badge">GS</div>
  <h2 id="name">Kofi Mensah</h2>
  <p class="role">Full-Stack Cloud Engineer</p>
  <span id="status-pill" class="pill">Online Learning</span>
  <div class="actions">
    <button id="toggle-btn" class="btn">Toggle Activity Status</button>
  </div>
</div>',
  '/* Card Theme Styles */
:root {
  --primary: #0f172a;
  --accent-color: #4f46e5;
  --bg: #f8fafc;
}

body {
  font-family: system-ui, -apple-system, sans-serif;
  background: var(--bg);
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 100vh;
  margin: 0;
  padding: 20px;
}

.card {
  background: #ffffff;
  border: 1px solid #e2e8f0;
  border-radius: 16px;
  padding: 32px 24px;
  text-align: center;
  max-width: 340px;
  width: 100%;
  box-shadow: 0 10px 25px -5px rgba(0, 0, 0, 0.05);
}

.avatar-badge {
  width: 56px;
  height: 56px;
  background: var(--accent-color);
  color: #fff;
  font-weight: 700;
  font-size: 20px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 50%;
  margin: 0 auto 16px;
}

h2 {
  margin: 0 0 6px;
  color: var(--primary);
  font-size: 20px;
}

.role {
  margin: 0 0 16px;
  color: #64748b;
  font-size: 14px;
}

.pill {
  display: inline-block;
  padding: 4px 12px;
  border-radius: 9999px;
  background: #ecfdf5;
  color: #059669;
  font-size: 12px;
  font-weight: 600;
  margin-bottom: 20px;
}

.btn {
  background: var(--primary);
  color: #ffffff;
  border: none;
  padding: 10px 18px;
  border-radius: 8px;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
  transition: transform 0.1s ease;
}

.btn:active {
  transform: scale(0.98);
}',
  '// Interactive DOM Event Binding
const toggleBtn = document.getElementById("toggle-btn");
const statusPill = document.getElementById("status-pill");

if (toggleBtn && statusPill) {
  toggleBtn.addEventListener("click", () => {
    const isOnline = statusPill.textContent === "Online Learning";
    statusPill.textContent = isOnline ? "Focused on Code" : "Online Learning";
    statusPill.style.background = isOnline ? "#eff6ff" : "#ecfdf5";
    statusPill.style.color = isOnline ? "#2563eb" : "#059669";
  });
}',
  NULL,
  NULL,
  NULL,
  JSON_ARRAY(
    JSON_OBJECT('name', 'Has profile card container', 'selector', '.card'),
    JSON_OBJECT('name', 'Includes interactive status button', 'selector', '#toggle-btn')
  )
);

-- 5. Seed Quiz for les-1-2 (Assessment Tracking)
INSERT IGNORE INTO quizzes (id, lesson_id, title, instructions, passing_score) VALUES
(1, 'les-1-2', 'Zod Schema & API Security Assessment', 'Answer the following questions to verify your understanding of runtime validation boundaries. You must score 70% or higher to achieve competency mastery.', 70);

-- Questions for Quiz 1
INSERT IGNORE INTO quiz_questions (id, quiz_id, question_text, question_type, display_order, explanation) VALUES
(1, 1, 'Why is client-side validation alone insufficient for web API security?', 'single_choice', 1, 'HTTP requests can be sent directly to backend endpoints using tools like curl, Postman, or custom scripts, completely bypassing browser validation controls.'),
(2, 1, 'What is the primary benefit of exporting TypeScript types directly from Zod schemas using z.infer?', 'single_choice', 2, 'z.infer derives TypeScript types directly from runtime schemas, guaranteeing zero drift between your compile-time types and runtime checks.'),
(3, 1, 'How should an API handle unknown or unexpected properties in a request body when strict mode is active?', 'single_choice', 3, 'Strict schemas reject or strip unexpected properties, preventing mass-assignment attacks.');

-- Options for Question 1
INSERT IGNORE INTO quiz_options (id, question_id, option_text, is_correct, display_order) VALUES
(1, 1, 'Browsers always execute JavaScript correctly and without error.', FALSE, 1),
(2, 1, 'Callers can bypass the frontend client and transmit arbitrary HTTP requests directly to backend endpoints.', TRUE, 2),
(3, 1, 'Client validation is slower than database verification.', FALSE, 3),
(4, 1, 'SQL databases do not support strings longer than 255 characters.', FALSE, 4);

-- Options for Question 2
INSERT IGNORE INTO quiz_options (id, question_id, option_text, is_correct, display_order) VALUES
(5, 2, 'It eliminates manual interface duplication and ensures compile-time types never drift from runtime validation rules.', TRUE, 1),
(6, 2, 'It accelerates database indexing in MySQL.', FALSE, 2),
(7, 2, 'It automatically encrypts cookies in browser storage.', FALSE, 3),
(8, 2, 'It compresses HTTP response payloads by 50%.', FALSE, 4);

-- Options for Question 3
INSERT IGNORE INTO quiz_options (id, question_id, option_text, is_correct, display_order) VALUES
(9, 3, 'Save unexpected properties directly into MySQL tables as unvalidated columns.', FALSE, 1),
(10, 3, 'Ignore database foreign key constraints.', FALSE, 2),
(11, 3, 'Reject unexpected properties with a 400 Validation Error or strip them to prevent mass-assignment vulnerabilities.', TRUE, 3),
(12, 3, 'Convert unexpected properties into environment variables.', FALSE, 4);

