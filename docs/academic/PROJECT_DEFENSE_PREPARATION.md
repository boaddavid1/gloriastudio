# Final-Year Project Defense Preparation & Oral Examination Guide

**Project Title:** AI-Assisted Interactive E-Learning & Media Studio Platform (**Gloria Studio**)  
**Candidate Degree:** B.Sc. (Hons) in Computer Science / Software Engineering  
**Document Purpose:** Oral Defense Reference, Technical Q&A, and Examiner Defense Strategy  

---

## 1. Executive Project Overview for Oral Presentation

### The Elevator Pitch (60 Seconds)
> *"Mr. Chairman, esteemed supervisors, and members of the examination committee: Traditional online learning in computer science reduces technical education to passive video watching and static PDF reading. For novice programmers, especially across African universities with limited laboratory infrastructure, local toolchain setup presents an immediate barrier to entry. Furthermore, instructors struggle with course authoring, and employers face widespread credential fraud.*
> 
> *Gloria Studio solves these challenges through a unified, high-performance web platform. It features an in-browser code sandbox running entirely on the client with zero server compute costs; an interactive video player with WebVTT subtitles and synchronized question checkpoints; an authoritative, anti-cheat server quiz engine; a Socratic AI learning tutor powered by Google Gemini 1.5; and an authoritative certificate verification registry. The entire system is validated across 112 automated tests with 100% pass rate."*

---

## 2. Core Problem & Engineering Solutions Summary

| Academic Challenge | Identified Problem | Gloria Studio Engineering Solution |
| :--- | :--- | :--- |
| **Passive Video Learning** | Attention drift after 6 minutes; lack of cognitive engagement during lecture streams. | **Active Video Checkpoints:** HTML5 player automatically pauses at defined timestamps and renders interactive question overlays that require student input before playback can resume. |
| **Toolchain & Setup Friction** | Novice learners spend hours troubleshooting local compiler paths, environment variables, and OS dependencies. | **Client-Side Iframe Sandbox:** Multi-tab HTML5/CSS3/JavaScript code editor executing inside an isolated iframe (`sandbox="allow-scripts allow-modals"`). Zero server compute cost, zero remote code execution risk. |
| **AI Answer Dumping** | Generative LLMs often dump completed homework code, bypassing student problem-solving and critical thinking. | **Socratic Prompt Engineering & Quotas:** System instructions compel step-by-step guidance, diagnostic hints, and analogies. Bounded by 30 req/min rate limiters, 50 queries/day quotas, and deterministic offline fallbacks. |
| **Faculty Preparation Overhead** | Instructors spend days writing lecture scripts and formatting accessible video subtitles. | **Educational Media Studio:** Dedicated instructor suite providing AI-assisted lesson script drafting, outline generation, and automated W3C WebVTT closed-caption formatting. |
| **Credential & Certificate Fraud** | Digital certificates are often unvalidated static images susceptible to tampering and forgery. | **Authoritative Server Verification:** Certificates are awarded only after server validation of 100% lessons and quizzes, issuing unique codes (`GLORIA-YYYY-XXXX-XXXX`) verifiable at `/verify/:code`. |
| **Multi-Tenant Data Leakage** | Instructors or students accessing unauthorized course or peer records (IDOR vulnerabilities). | **Strict User Isolation & Ownership Guards:** Relational scoping (`courses.instructor_id = user.id`) and middleware (`requireSelfOrAdmin`) preventing cross-user data leakage. |

---

## 3. Technology Stack Justification

| Layer | Chosen Technology | Engineering & Academic Justification | Alternatives Considered & Rejected |
| :--- | :--- | :--- | :--- |
| **Frontend Framework** | **React 18 + Vite** | Component modularity, fast Hot Module Replacement (HMR), virtual DOM rendering for dynamic video overlays and code editor state. | Angular (excessive boilerplate), Vanilla JS (unwieldy state synchronization across video and sandbox). |
| **CSS Styling** | **Tailwind CSS** | Atomic utility classes compile into a tiny production CSS footprint (only 22.3 KB gzipped), critical for low-bandwidth cellular connections. | Bootstrap (heavy, rigid styling), CSS Modules (slower prototyping). |
| **Backend Runtime** | **Node.js + Express** | Non-blocking, event-driven asynchronous I/O ideal for concurrent REST API traffic; unified TypeScript language across full stack. | Python/Django (higher memory footprint per worker thread), Java/Spring Boot (overly heavy for lightweight deployments). |
| **Type System** | **TypeScript 5.6** | Static compile-time type safety across shared contracts (`@elearning/shared`), eliminating runtime `TypeError` faults. | Plain JavaScript (prone to undefined attribute errors at runtime). |
| **Database Engine** | **MySQL 8.0** | Relational integrity, foreign key constraints (`ON DELETE CASCADE`), native JSON data type support for flexible criteria storage, connection pooling. | MongoDB (lacks declarative relational foreign keys for audit logs and progress), PostgreSQL (equally capable; MySQL chosen for regional hosting parity). |
| **AI LLM Gateway** | **Google Gemini 1.5 Flash** | High token throughput, low latency (<1.8s), large context window, generous free tier (up to 1,500 requests/day). | OpenAI GPT-4 (significantly higher operating cost per student API call). |

---

## 4. Suggested 10–15 Minute Demonstration Sequence

```
00:00 - 02:00: Platform Overview & Public Curriculum (/courses)
02:00 - 04:30: Interactive Video Player with WebVTT Subtitles & Checkpoint Question
04:30 - 07:00: Client-Isolated Code Playground Sandbox & Console Output
07:00 - 09:00: Server-Graded Quiz & Anti-Cheat Validation
09:00 - 11:00: Socratic AI Tutor Drawer & Quota Demonstration
11:00 - 13:00: Certificate Generation, Vector Print Modal & Public Verification (/verify)
13:00 - 15:00: Instructor Media Studio (WebVTT Formatting) & Scoped Analytics Dashboard
```

---

## 5. 25 Likely Defense Questions & Comprehensive Model Answers

### Category A: System Architecture & Technologies

#### Q1: Why did you build a decoupled Single Page Application (SPA) with a REST API instead of a server-rendered monolith like Django or Laravel?
**Model Answer:**  
*"A decoupled architecture was selected for three principal reasons: First, user experience: interactive components such as the video checkpoint overlay, live code editor, and AI tutor drawer require continuous, smooth client-side state transitions without full-page browser reloads. Second, network efficiency: in low-bandwidth African contexts, an SPA transfers HTML/CSS/JS once; subsequent interactions exchange only lightweight JSON payloads (often < 2 KB). Third, architectural separation of concerns: the Express REST API is entirely decoupled from the UI, allowing future client frontends (such as a Flutter mobile app or React Native tablet client) to reuse the exact same backend endpoints without modification."*

#### Q2: How does the monorepo architecture benefit the development and deployment of this platform?
**Model Answer:**  
*"We organized the project as an npm workspace monorepo consisting of `apps/backend`, `apps/frontend`, and `packages/shared`. This allows us to maintain a single source of truth for TypeScript data contracts, interfaces, and enums (e.g., `UserRole`, `Certificate`, `StudentAnalytics`, `ApiSuccessResponse`). When a schema or contract changes, both frontend and backend immediately inherit the updated types at compile time, eliminating API contract drift and runtime deserialization bugs."*

#### Q3: Why did you use MySQL instead of a NoSQL database like MongoDB?
**Model Answer:**  
*"Educational platforms are fundamentally relational in nature. A course contains ordered modules; modules contain lessons; lessons have prerequisite progress records, quizzes, attempts, and certificates. Relational databases like MySQL 8.0 enforce foreign key constraints (`ON DELETE CASCADE`), transactional ACID guarantees, and unique compound constraints (such as `uq_user_course_cert` preventing duplicate certificates). While NoSQL databases offer schema flexibility, relational integrity was paramount to prevent orphaned quiz submissions, duplicate enrollments, and invalid progress calculations."*

---

### Category B: Security & Code Sandboxing

#### Q4: How do you prevent student code in the playground from executing malicious operations or compromising the server?
**Model Answer:**  
*"The playground enforces a zero-trust, client-side isolation model. Student code is **never transmitted to the backend server for remote execution**. Instead, execution occurs entirely inside the client’s browser within an `<iframe>` protected by the HTML5 `sandbox="allow-scripts allow-modals"` attribute. Crucially, the `allow-same-origin` attribute is **omitted**. This forces the browser to treat the iframe content as an opaque, unique null origin. The sandboxed code cannot read parent cookies, access `localStorage`, interact with the parent DOM, or redirect the top-level window. Because the server executes zero learner code, server takeover, container breakout, and fork-bomb DoS attacks are rendered architecturally impossible."*

#### Q5: How do you prevent SQL injection across the application?
**Model Answer:**  
*"Every database interaction across our services utilizes the `mysql2/promise` library with prepared statements and parameterized placeholders (`?`). User inputs are strictly separated from SQL logic and passed as parameters to the database driver. No raw string concatenation or template literal interpolation is ever permitted in query construction. This completely neutralizes SQL injection vulnerabilities according to OWASP Top 10 standards."*

#### Q6: Where and how are authentication tokens stored, and how are you protected against XSS and CSRF?
**Model Answer:**  
*"Authentication uses signed JSON Web Tokens (JWT) using the HS256 algorithm. Tokens are stored exclusively in HTTP-only, `SameSite=Lax`, `Secure` cookies rather than browser `localStorage`. Storing tokens in HTTP-only cookies prevents JavaScript execution from reading the token during an XSS event. To defend against Cross-Site Request Forgery (CSRF), non-GET state-modifying requests require a double-submit `XSRF-TOKEN` cookie validated against an `X-XSRF-Token` HTTP header via our CSRF middleware."*

#### Q7: How does your system prevent Insecure Direct Object References (IDOR)?
**Model Answer:**  
*"IDOR occurs when an endpoint accepts a resource identifier without validating that the authenticated user owns that resource. In Gloria Studio, we enforce authorization at both the middleware and service layers. For example, our `requireSelfOrAdmin` middleware checks whether the authenticated `req.user.id` matches the targeted user ID. In `CertificateService`, requests to fetch certificate details verify that `certificate.user_id === authenticated_user_id` unless the user holds an administrative role. Similarly, `AnalyticsService` strictly filters instructor course analytics with `WHERE courses.instructor_id = ?` using the authenticated instructor's ID."*

---

### Category C: Multimedia & Active Learning

#### Q8: How does the interactive video player pause playback and display timed questions?
**Model Answer:**  
*"The player utilizes the native HTML5 `<video>` API wrapped in a React component. We register a `timeupdate` event listener that monitors the video's current playhead timestamp against an array of predefined checkpoint triggers. When `currentTime` reaches a trigger point, the component calls `videoRef.current.pause()`, disables native video seek controls, and mounts a modal checkpoint overlay in the viewport. The student must select an answer and review the formative feedback before the overlay unmounts and playback can resume."*

#### Q9: How are video subtitles managed and formatted?
**Model Answer:**  
*"Subtitles adhere to the W3C Web Video Text Tracks (WebVTT) standard. Subtitle tracks are embedded via HTML `<track>` elements with `kind='subtitles'`. To assist faculty in generating compliant captions, our Educational Media Studio includes an AI-assisted WebVTT formatting engine (`vtt-helper.ts`) that takes raw transcripts, segments text into temporal blocks, and validates strict timestamp syntax (`00:00:00.000 --> 00:00:00.000`), ensuring captions parse correctly in all compliant browser engines."*

---

### Category D: Artificial Intelligence & Reliability

#### Q10: How do you ensure the AI Tutor behaves Socratically rather than just giving away assignment answers?
**Model Answer:**  
*"We implement strict prompt engineering using system instructions on the Google Gemini 1.5 Flash model. The prompt mandates that the model act as an empathetic, encouraging computer science tutor. It explicitly instructs the model: 'Never provide the direct, complete code solution immediately. Instead, analyze the student's code, pinpoint the conceptual or syntax misunderstanding, provide a relatable real-world analogy, and give a guided hint that prompts the student to write the fix themselves.' During automated testing, our prompt evaluation test suite verifies that jailbreak attempts and direct answer requests are politely redirected."*

#### Q11: What happens if the Google Gemini API goes down, experiences latency, or exhausts its quota?
**Model Answer:**  
*"The platform is designed with a graceful degradation and fallback architecture. First, all outbound AI requests are bounded by a 20-second `AbortController` timeout to prevent hanging worker threads. Second, each authenticated user is capped at 50 queries per day, tracked in MySQL, and an in-memory sliding-window limiter restricts traffic to 30 req/min/IP. Third, if the Gemini API is unreachable, returns a 5xx error, or lacks an API key, the service intercepts the failure and returns curated, deterministic pedagogical advice. Under no circumstances does an AI outage disrupt core learning features: courses, video playback, code playground, quizzes, and certificates remain 100% operational."*

#### Q12: Why did you choose Google Gemini 1.5 Flash over OpenAI GPT-4?
**Model Answer:**  
*"Gemini 1.5 Flash was chosen specifically for educational deployment efficiency: it delivers extremely fast inference latency (typically < 1.8 seconds), possesses a lightweight token footprint, and provides a generous free tier of up to 1,500 requests per day and 15 requests per minute. For university environments with constrained operating budgets, this allows institution-wide deployment at zero API cost, whereas GPT-4 would introduce recurring credit card billing."*

---

### Category E: Assessments & Certificates

#### Q13: How does your quiz system prevent cheating through browser Developer Tools inspection?
**Model Answer:**  
*"In naive e-learning implementations, question arrays sent to the browser contain a `correctAnswer: 2` or `isCorrect: true` property, which students can inspect using browser DevTools. In Gloria Studio, question options are sanitized on the server before transmission—only the question text and option strings are delivered. When the student submits their choices via `POST /api/v1/quizzes/:id/submit`, the backend authoritatively grades each response against the database records, tallies the score, and returns the grade. Correct answers are never present in client memory prior to submission."*

#### Q14: How does the certificate issuance system ensure completion criteria are genuinely satisfied?
**Model Answer:**  
*"The certificate issuance logic resides strictly on the server in `CertificateService.claimCertificate`. The server does not accept or trust any progress percentage sent by the client. Instead, it queries the database to count total published lessons against completed rows in `lesson_progress`, and total published quizzes against passing rows in `quiz_attempts`. If `completedLessons < totalLessons` or `passedQuizzes < totalQuizzes`, the request is rejected with HTTP 400 (`CRITERIA_NOT_MET`). Only when both counts equal 100% is the certificate generated and inserted into MySQL."*

#### Q15: How does public certificate verification work without violating student privacy?
**Model Answer:**  
*"Every certificate is assigned a unique identifier formatted as `GLORIA-YYYY-XXXX-XXXX` generated with cryptographic random bytes. Anyone can visit `/verify/:code` without logging in. The backend queries the certificate record but sanitizes the output: it returns only the public recipient name, course title, issuing organization, issuance date, and criteria summary. Sensitive private data—such as the student's email address, user ID, password hashes, and internal tokens—is withheld, satisfying data protection and student privacy regulations."*

---

### Category F: Testing, Quality Assurance & Performance

#### Q16: What testing methodology did you adopt, and what were your actual test results?
**Model Answer:**  
*"We implemented automated test suites across both frontend and backend using Vitest, Supertest, and React Testing Library. Our automated test suite comprises **112 tests across 17 test suites**, all passing with a 100% success rate:
- **Backend (80 tests across 10 suites):** Covers authentication, RBAC, courses, lessons, authoritative quizzes, certificate criteria and IDOR, rate limiters, AI fallback, and health probes.
- **Frontend (32 tests across 7 suites):** Covers code playground sandbox switching, quiz masking, student and instructor dashboards, authentication forms, and route guards."*

#### Q17: What is the initial payload size of your application, and how does it support low-bandwidth users?
**Model Answer:**  
*"Through Vite's Rollup production bundler, tree-shaking, and Tailwind CSS pruning, our production build outputs an initial index HTML of 0.94 KB, a stylesheet of 128 KB (22.3 KB gzipped), and a JavaScript bundle of 803 KB (197 KB gzipped). The total network transfer on first visit is under 225 KB gzipped. This allows the application to load in under 2.5 seconds even over throttled 3G cellular connections typical in regional areas."*

---

### Category G: Limitations, Academic Rigor & Future Work

#### Q18: What are the main technical limitations of your current platform?
**Model Answer:**  
*"We acknowledge three primary technical limitations:
1. *Language Scope:* The in-browser playground currently executes web-interpreted languages (HTML, CSS, JS). Supporting compiled languages like C++ or Python client-side requires integrating WebAssembly runtimes (e.g., Pyodide).
2. *Empirical Study Cohort Size:* While the standardized System Usability Scale (SUS) instruments and 40-prompt AI benchmarks have been established and verified via automated testing, longitudinal empirical trials with hundreds of students across multiple semesters remain to be conducted post-defense.
3. *AI Offline Capability:* When offline, generative AI features gracefully fall back to pre-compiled pedagogical hints; real-time dynamic conversational tutoring requires an active internet connection to Google servers."*

#### Q19: Does your platform improve student retention or academic performance?
**Model Answer:**  
*"As a matter of academic rigor, we cannot scientifically claim that the platform improves long-term student retention or exam performance, because such claims require controlled longitudinal empirical studies (experimental vs. control cohorts over multiple academic semesters). What our technical evidence conclusively proves is that the platform successfully eliminates extraneous toolchain setup friction, prevents passive video consumption via active checkpoints, and provides authoritative, tamper-evident assessment and credentialing."*

#### Q20: If you had another six months to work on this project, what would be your top priorities?
**Model Answer:**  
*"Our top three extensions would be:
1. *WebAssembly (Wasm) Runtime Integration:* Integrate Pyodide to allow students to execute Python data science and algorithms code entirely in the browser with zero server cost.
2. *Progressive Web App (PWA) Offline Synchronization:* Implement service workers and IndexedDB caching so students can download course modules and write code without an internet connection, synchronizing progress when connected to campus Wi-Fi.
3. *Peer Collaborative Sandboxing:* Use WebRTC data channels to enable real-time collaborative pair programming between students without routing code streams through a central server."*

---

### Category H: Student Confirmation Items *(Institutional Review Flag)*

#### Q21: What was the primary motivation behind choosing the name 'Gloria Studio'?
> *(Candidate to confirm institutional/personal dedication context).*

#### Q22: How were the course syllabi and quiz questions in the database designed?
> *(Candidate to confirm whether sample curricula were adapted from departmental course outlines, e.g., Web Systems & Cloud Collaboration).*

#### Q23: Who participated in preliminary pilot testing of the user interface?
> *(Candidate to specify peer reviewers, lab classmates, or department faculty involved in early feedback).*

#### Q24: What database hosting provider is currently configured in production?
**Model Answer:**  
*"The platform is currently connected to a remote managed MySQL 8.0 database hosted on Hostinger Cloud infrastructure (`srv1925.hstgr.io:3306`), pre-seeded with 11 versioned migrations and curriculum data."*

#### Q25: How does the system handle concurrent users during examination periods?
**Model Answer:**  
*"The Express backend utilizes `mysql2/promise` with an optimized connection pool (configured for 15 simultaneous persistent connections with connection queuing). Furthermore, because code execution is completely offloaded to client browsers, the server only processes lightweight JSON state mutations, allowing a modest 1-vCPU server to support hundreds of concurrent active learners."*
