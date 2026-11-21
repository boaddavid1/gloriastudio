# Architecture & Responsibilities

This document defines the architectural boundaries, system responsibilities, and security constraints for the **AI-Assisted Interactive E-Learning & Media Studio** platform ("Gloria Studio").

---

## 1. System Overview

The system is architected as a modular TypeScript monorepo designed for maintainability, security, and scalability. It enforces a strict separation between client-side user experience, server-side business logic and authorization, and persistent relational data storage.

```
+------------------------------------------------------------------+
|                     apps/frontend (React + Vite)                 |
|   - Responsive UI (Tailwind CSS)                                 |
|   - Interactive Workspace (Video Player, Lab & Quiz)             |
|   - Client-Isolated Code Sandbox (<iframe sandbox="allow-scripts">)
|   - Zero direct database access                                  |
+---------------------------------+--------------------------------+
                                  | HTTP / JSON (REST API)
                                  v
+------------------------------------------------------------------+
|                     apps/backend (Node.js + Express)             |
|   - Modular routing & controllers                                |
|   - Request validation (Zod schemas)                             |
|   - Server-side RBAC & Draft Privacy Enforcement                 |
|   - Authoritative Quiz Scoring (is_correct never leaked)         |
|   - Centralized error handling & structured logging              |
|   - Prepared statements with connection pooling                  |
+---------------------------------+--------------------------------+
                                  | Prepared Statements (mysql2)
                                  v
+------------------------------------------------------------------+
|                     MySQL 8.0+ Database                          |
|   - Relational data integrity & foreign key constraints          |
|   - Schema migration tracking (schema_migrations)                |
|   - Tables: users, tokens, courses, modules, lessons, progress,  |
|     exercises, submissions, subtitles, markers, quizzes, attempts|
+------------------------------------------------------------------+
```

---

## 2. Layer Responsibilities

### 2.1. Frontend (`apps/frontend`)
- **Technology**: React 18, TypeScript, Vite, Tailwind CSS, Lucide React, Vitest.
- **Responsibilities**:
  - Present an intuitive, accessible, and responsive user interface across desktop, tablet, and mobile breakpoints.
  - Deliver the interactive learning workspace (`/courses/:courseId/learn/:lessonId`) with syllabus outline, previous/next controls, and completion toggles.
  - Host the In-Browser Code Playground in an isolated sandbox with zero server execution.
  - Render the custom interactive HTML5 video player with WebVTT subtitle tracks and timeline checkpoint overlays.
  - Communicate with the backend strictly through HTTP REST endpoints (`/api/v1/*`).
- **Strict Constraints**:
  - **The frontend MUST NEVER connect directly to MySQL.**
  - Sensitive API tokens and database credentials must never be bundled into client assets.
  - Code playground code must run exclusively in client-side sandboxed iframes without `allow-same-origin`.

### 2.2. Backend (`apps/backend`)
- **Technology**: Node.js, Express, TypeScript, mysql2/promise, Zod, Vitest, Supertest.
- **Responsibilities**:
  - Expose versioned REST API endpoints under `/api/v1` (health, auth, users, courses, lessons, quizzes, videos, playgrounds, progress, enrollments).
  - Validate all inbound HTTP request payloads (`body`, `query`, `params`) using Zod schemas before processing.
  - Enforce server-side authorization, role-based permissions (RBAC), and draft privacy.
  - Perform authoritative quiz scoring on the server, ensuring question answers are never leaked to client payloads.
  - Manage MySQL connection pooling (`mysql2`) and execute all queries using parameterized prepared statements.
  - Provide system observability via `/api/v1/health` (liveness) and `/api/v1/health/ready` (readiness).
  - Emit structured JSON log records for production auditing.

### 2.3. Shared Contracts (`packages/shared`)
- **Technology**: TypeScript, Zod.
- **Responsibilities**:
  - Define canonical user roles (`student`, `instructor`, `admin`) and system permission enums.
  - Standardize API request/response envelopes (`ApiSuccessResponse`, `ApiErrorResponse`).
  - Define shared data contracts for courses, modules, lessons, code exercises, video markers, and quizzes.
  - Provide single-source-of-truth Zod schemas shared between frontend and backend.

### 2.4. Database & Migrations (`database/migrations`)
- **Technology**: MySQL 8.0+, raw SQL migrations, automated TypeScript migration runner.
- **Responsibilities**:
  - Ensure relational schema integrity, indexed foreign keys, and UTF8MB4 encoding.
  - Maintain an immutable version history in `schema_migrations` tracking every applied `.sql` migration file, timestamp, and duration.
  - Persist course curricula, student enrollments, granular lesson progress, interactive video triggers, and quiz attempt answers.

---

## 3. Role-Based Access Control (RBAC) & Security Boundaries

### 3.1. System Roles
| Role | Target Persona | Key Capabilities |
| :--- | :--- | :--- |
| **`student`** | Learners | Browse published courses, enroll in tracks, complete lessons, execute client code playground, take quizzes, view own progress. |
| **`instructor`** | Teachers / Authors | Author and edit courses/modules/lessons, manage drafts, attach video subtitles & markers, create code exercises, view student performance metrics. |
| **`admin`** | Platform Governance | Full system governance, user management, course moderation across all instructors, role provisioning. |

### 3.2. Draft Content Privacy
- **Public visitors & Students**: Restricted strictly to `published` courses and lessons.
- **Instructors**: Permitted to view published courses and author/view their own `draft` content.
- **Administrators**: Permitted full access to draft, published, and archived courses.

---

## 4. Phase 4 Interactive E-Learning & Sandbox Architecture

### 4.1. In-Browser Client Code Playground Sandbox
- **Zero Server-Side Execution**: Learner HTML, CSS, and JavaScript are never executed or evaluated on the backend server.
- **IFrame Sandbox Attributes**:
  ```html
  <iframe sandbox="allow-scripts" srcdoc="..." />
  ```
  - **`allow-scripts` ONLY**: Permits JavaScript execution within the isolated frame.
  - **Strictly Omits `allow-same-origin`**: Ensures the iframe has an opaque unique origin (`null`). Untrusted learner code is cryptographically prevented from reading parent cookies, `localStorage`, `sessionStorage`, or mutating parent window DOM.
- **Console Capture**: A safe `postMessage` protocol intercepts `console.log`, `console.error`, and `window.onerror` in the sandbox and streams formatted log objects to the parent terminal UI.

### 4.2. Interactive HTML5 Video Player & WebVTT
- **Custom Player Controls**: Play/pause, interactive timeline scrubber, volume/mute, speed selection (0.5x, 0.75x, 1x, 1.25x, 1.5x, 2x), and fullscreen toggle.
- **WebVTT Subtitles**: Validated on upload using `parseAndValidateWebVTT`, enforcing `WEBVTT` signature and strictly monotonic cue start/end timestamps.
- **Interactive Timeline Markers**: Timestamp pins on the seekbar pause playback at key conceptual intervals to present interactive knowledge checks or contextual notes.

### 4.3. Authoritative Quiz Evaluation & Anti-Cheat Engine
- **Data Confidentiality**: Quiz questions and options delivered to students omit `is_correct`. Correct option IDs are never disclosed in client responses.
- **Authoritative Grading**: When the student submits answers (`POST /api/v1/quizzes/:id/submit`), the backend:
  1. Verifies authentication and enrollment.
  2. Compares submitted option IDs against the authoritative `is_correct = 1` database records.
  3. Calculates score percentage and pass/fail status against `passing_score`.
  4. Records the attempt in `quiz_attempts` and each question's answer in `quiz_attempt_answers`.
  5. Returns the scored attempt with question explanations revealed post-submission.


---

## 5. Phase 5 AI Learning Assistant & Educational Media Studio Architecture

### 5.1. Provider-Independent Architecture
- **Contract Interface (`IAiProvider`)**:
  - `generateText(prompt: string, options?: AiGenerateOptions): Promise<AiGenerateResult>`
  - Decouples core learning domain logic from specific model providers (Gemini, OpenAI, Ollama, Mock).
- **Zero Third-Party SDK Bloat**:
  - `GeminiProvider` communicates directly with Google Gemini REST endpoints using Node.js native `fetch` and `AbortSignal.timeout(timeoutMs)`.
  - Keys are held strictly server-side in `GEMINI_API_KEY` and are never exposed to the client bundle.
- **Zero Fake AI Illusion**:
  - If `AI_PROVIDER === 'gemini'` and `GEMINI_API_KEY` is not configured, the service throws `AppError.serviceUnavailable` with clear diagnostic instructions rather than faking model responses.
  - A mock provider (`MockAiProvider`) is available for offline testing and continuous integration without third-party network egress.

### 5.2. Prompt Injection Resistance & Untrusted Content Boundaries
- **Boundary Demarcation**:
  - Student queries, learner code, and lesson excerpts are encapsulated inside explicit demarcation blocks:
    ```
    === VERIFIED LESSON CONTEXT ===
    ...
    === END LESSON CONTEXT ===

    === LEARNER CODE CONTEXT (READ-ONLY, UNTRUSTED) ===
    ...
    === END LEARNER CODE ===
    ```
  - System instructions explicitly command the AI to treat user text strictly as passive data and ignore prompt-injection attacks that attempt to override system rules.
- **Zero Server-Side Code Execution**:
  - Learner code is analyzed purely statically as text for syntax, structure, accessibility, and modern best practices. The backend never executes or evaluates untrusted student code.

### 5.3. Daily Quota Tracking & Rate Limiting
- **Database Table (`ai_usage_records`)**:
  - Enforces `AI_DAILY_USER_LIMIT` (default 50 requests/day per student) tracking `request_count`, `total_input_chars`, and `total_output_chars`.
  - Exceeding the daily limit triggers `429 Too Many Requests` with a reset timestamp at `00:00 UTC`.
  - Crucially, exceeding AI quota **never disrupts** regular course browsing, enrolled lesson learning, interactive code playground practice, or formal quiz submissions.

### 5.4. Pedagogical Scaffolding & Student AI Tutor
- **Guided Discovery**:
  - Instead of providing direct answers or solution code immediately, the AI Tutor uses pedagogical scaffolding: asking guiding questions, highlighting syntax rules, breaking challenges into smaller milestones, and encouraging critical thinking.
- **Relatable African Tech Context**:
  - Employs practical analogies from African digital ecosystems (e.g. mobile money integrations, local marketplaces, community directories).
- **Follow-Up Suggestions**:
  - Automatically generates dynamic suggestion chips to help students deepen their understanding.

### 5.5. Specialized AI Learning Tools
- **Lesson Summarizer (`/api/v1/ai/summarize`)**:
  - Generates concise or comprehensive summaries, key takeaways, revision notes, and plain-language glossaries of technical terms.
- **Practice Question Generator (`/api/v1/ai/practice-questions`)**:
  - Generates interactive multiple-choice questions with explanations.
  - Distinctly labeled with an educational disclaimer: *"AI-Generated Practice Questions are for informal study and do not affect formal grades or quiz scores."*
- **Code Explainer (`/api/v1/ai/explain-code`)**:
  - Provides high-level overview, line-by-line breakdown, potential edge-case bug alerts, accessibility notes, and refactoring tips.

### 5.6. Educational Media Studio (`/instructor/media-studio`)
- **Restricted RBAC**: Accessible only by `INSTRUCTOR` and `ADMIN` roles.
- **Lesson Script Assistant (`/api/v1/ai/media/lesson-script`)**:
  - Generates structured video/audio lecture scripts with timed sections, visual cues, live demonstration scripts, recap, and pause-and-try assessment prompts.
- **Video Checkpoint Planner (`/api/v1/ai/media/video-outline`)**:
  - Creates timestamped video timeline outlines (`00:00 - 02:00`) with interactive checkpoint suggestions (reflection, quiz, demonstration).
- **WebVTT Subtitle Formatter (`/api/v1/ai/media/subtitles`)**:
  - Converts raw speech transcripts into standards-compliant WebVTT subtitles (`WEBVTT`, numeric cues, `HH:MM:SS.mmm --> HH:MM:SS.mmm`), with automatic pacing calculation based on words-per-minute. Includes built-in parser and validator.
- **Curriculum Proposal (`/api/v1/ai/media/course-content`)**:
  - Proposes course titles, descriptions, learning outcomes, and module/lesson outlines for new academic tracks.

### 5.7. Saved Drafts Library & Strict User Isolation
- **Database Persistence (`ai_generation_history`)**:
  - Stores drafts with `generation_type`, `title`, `generated_content` (JSON), `status` (`draft`, `saved`, `reviewed`, `published`, `archived`), and timestamps.
- **Multi-Tenant User Isolation**:
  - Students can only view, save, and delete their own drafts (`user_id = req.user.id`).
  - Instructors can view their own drafts and drafts attached to courses they instruct.
  - Administrators maintain platform-wide management capabilities.
