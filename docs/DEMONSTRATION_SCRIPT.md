# Live Project Demonstration Runbook & Presentation Script

**Project Title:** AI-Assisted Interactive E-Learning & Media Studio Platform (**Gloria Studio**)  
**Demo Duration:** 12–15 Minutes  
**Audience:** Academic Supervisors, Departmental Examination Committee, External Assessors  

---

## 1. Demo Credentials & Test Accounts

| Role | Email Address | Password | Intended Workflow |
| :--- | :--- | :--- | :--- |
| **Student** | `student@domain.edu` (or register a fresh learner) | `Password123!` | Public exploration, course enrollment, interactive video checkpoints, code playground labs, quiz submission, AI tutor consultation, certificate view and verification. |
| **Instructor** | `instructor@domain.edu` | `Password123!` | Faculty console overview, course curriculum review, Educational Media Studio script and WebVTT subtitle authoring, author-scoped analytics. |
| **Administrator** | `admin@domain.edu` | `Password123!` | System-wide governance, user role assignment, platform health and MySQL pool telemetry, broadcast announcements, institutional report export. |

---

## 2. 10-Step Demonstration Script & Walkthrough

### Step 1: Platform Introduction & Public Landing Experience (1.5 min)
1. Navigate browser to `http://localhost:5173`.
2. **Talking Points:**
   - Present the project title: *AI-Assisted Interactive E-Learning & Media Studio Platform*.
   - Point out the clean, lightweight design system engineered for accessibility and bandwidth efficiency.
   - Highlight the live navigation bar featuring quick links to Curriculum (`/courses`), Interactive Playground (`/playground`), and Certificate Verification (`/verify`).

### Step 2: Curriculum Exploration & Instant Enrollment (1.5 min)
1. Click **"Curriculum"** in the top navigation or go to `http://localhost:5173/courses`.
2. Browse the catalogue of specialized tracks (e.g. *Full-Stack Systems & Resilient Web Engineering*, *Cloud Collaboration*, *Information Technology Law*).
3. Click a course card to inspect the syllabus, learning outcomes, module breakdown, and instructor credentials.
4. Click **"Enroll in Programme"** — system smoothly handles authenticated enrollment or redirects unauthenticated visitors to login.

### Step 3: Interactive Video Lecture with WebVTT Subtitles (1.5 min)
1. Open an active lesson: `/courses/:id/learn/:lessonId`.
2. Start the embedded HTML5 video player.
3. Demonstrate subtitle selection: click the **CC / Subtitles** button and select English closed captions.
4. Scrub forward to the checkpoint timestamp: observe the video pausing automatically as an interactive comprehension question overlay appears.
5. Answer the question: show immediate formative feedback and resume playback.

### Step 4: Client-Side Isolated Code Playground Sandbox (2 min)
1. In the lesson workspace, toggle to the **"Interactive Code Sandbox"** tab (or navigate directly to `http://localhost:5173/playground`).
2. Show the multi-file tab interface: `HTML`, `CSS`, and `JavaScript`.
3. Enter dynamic HTML markup and a responsive CSS rule (e.g. `body { background: #0f172a; color: #38bdf8; }`).
4. Click **"Run Code"** (or press `Ctrl+Enter` / `Cmd+Enter`).
5. **Key Security Talking Point:** Emphasize that execution occurs entirely inside an isolated client-side iframe (`sandbox="allow-scripts allow-modals"`). Point out that learner code is *never* sent to the server for remote execution, eliminating server hijacking and container OOM exploits completely.

### Step 5: Authoritative Server-Graded Quiz (1.5 min)
1. Scroll to the lesson **Assessment / Quiz** section.
2. Select answers for multiple-choice and conceptual questions.
3. Open Developer Tools Network tab to demonstrate security: show that correct answers are *not* leaked in the initial question payload.
4. Click **"Submit Assessment"**: the server grades the submission authoritatively, logs the attempt in MySQL (`quiz_attempts`), and returns the score with explanations.

### Step 6: Gloria Socratic AI Tutor Consultation (1.5 min)
1. Click the glowing **Gloria AI Tutor** floating pill (`✦`) on the side pane.
2. Ask a question regarding the active lesson, e.g.:
   > *"I don't understand why flex-direction: column changes the main axis. Can you explain with a real-world example?"*
3. Observe the response: the AI provides a Socratic explanation using an everyday analogy without dumping raw boilerplate.
4. Highlight the built-in guardrails: daily query quotas (50 queries/day) and rate limits (30 req/min) preventing API abuse.

### Step 7: Certificate of Completion & Public Cryptographic Verification (2 min)
1. Navigate to **Student Dashboard** &rarr; **Certificates** tab (`/student/dashboard?view=certificates`).
2. Point out that certificates cannot be claimed until the server verifies 100% lesson completion and passing all quizzes.
3. Click **"View & Print"** on an earned credential:
   - Present the vector certificate modal with academic gold seal, issuing institution (*Gloria Academy*), student display name, instructor signature, and unique code (e.g. `GLORIA-2026-X9Y8-Z7W6`).
   - Demonstrate the **"Print / Save PDF"** button (formatted with print CSS rules).
4. Copy the certificate code and open an incognito/unauthenticated browser tab at `http://localhost:5173/verify`.
5. Enter the certificate code and click **"Verify"**:
   - The public registry validates the database record and displays the recipient, course, and criteria met.
   - **Privacy Notice:** Emphasize that student email addresses and account IDs are withheld to protect student privacy.

### Step 8: Faculty Educational Media Studio (1.5 min)
1. Log in with instructor credentials (`instructor@domain.edu`).
2. Navigate to `/instructor/media-studio`.
3. Demonstrate the **AI Lesson Script Generator**: input a topic (*"Modern Web Security: Preventing XSS and CSRF"*) and click **"Generate Script"**.
4. Show the structured output: Narration script with `[VISUAL]` cues and timed checkpoints.
5. Demonstrate the **WebVTT Subtitle Formatter**: paste raw transcript text and generate standardized, validated WebVTT closed captions ready for immediate lecture embedding.

### Step 9: Database-Backed Scoped Analytics (1.5 min)
1. In the **Instructor Dashboard** (`/instructor/dashboard`), review:
   - Authored courses and enrollment totals.
   - Real course completion rates and certificate counts.
   - Quiz performance summaries (total attempts, pass rates, average scores).
2. **Key Security Talking Point:** Emphasize that instructors can *only* see data for courses they own (`courses.instructor_id = user.id`); cross-tenant access to other faculty data is strictly blocked by the backend service.

### Step 10: System Health, Administrator Governance & Architecture Summary (1 min)
1. Log in with administrator credentials (`admin@domain.edu`) at `/admin/dashboard`.
2. Inspect the **Institutional Learning Analytics & Platform Health** tab:
   - Total registered users by role, catalog status breakdown.
   - Real-time operational telemetry: MySQL database connection pool status, AI service status, and recorded system faults.
3. Conclude by summarizing how the system fulfills all functional, pedagogical, and security requirements of the final-year project.

