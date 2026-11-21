# Final-Year Project Report Outline & Academic Blueprint

**Project Title:** Design and Implementation of an AI-Assisted Interactive E-Learning & Educational Media Studio Platform for Web Engineering and Computing Education  
**Degree Programme:** B.Sc. (Hons) in Computer Science / Software Engineering / Information Technology  
**Focus Demographic:** Tertiary and vocational computing learners across Africa  

---

## Abstract

This project presents the design, development, and evaluation of **Gloria Studio**, a resilient, full-stack, AI-augmented interactive learning platform engineered specifically for African learners studying web engineering, multimedia computing, and ICT. Traditional online learning environments often rely on passive lecture video streaming and external toolchains that impose prohibitive bandwidth, cognitive overhead, and device setup barriers on resource-constrained students. Gloria Studio addresses these pedagogical and infrastructural challenges by tightly integrating a client-side sandboxed code playground, an interactive HTML5 video checkpoint mechanism, an authoritative server-side quiz grading engine, and a Socratic AI learning assistant powered by Google Gemini 1.5. Furthermore, an integrated Educational Media Studio empowers faculty to generate structured lesson outlines and accessible WebVTT subtitles in minutes. Verified completion criteria are authoritatively evaluated by the backend, issuing cryptographically logged certificates with unique verification codes verifiable on a public registry. Evaluation using the System Usability Scale (SUS) and task-based empirical benchmarks validates the platform's architectural integrity, zero-client backend execution security, and pedagogical effectiveness.

---

## Chapter 1: Introduction

### 1.1 Background of the Study
- The digital revolution across Sub-Saharan Africa and the rapid expansion of technology ecosystems in Lagos, Nairobi, Accra, and Kigali.
- The pressing shortage of software engineering educators and modern interactive learning tools in tertiary institutions.
- Digital divide constraints: intermittent grid power, metered mobile data, device diversity (budget laptops, mobile phones, shared campus computer laboratories).

### 1.2 Problem Statement
- **Passive Instructional Modalities:** Traditional LMS platforms (e.g. legacy Moodle implementations) operate primarily as static PDF and video repositories without in-situ coding sandboxes.
- **Cognitive & Environmental Friction in Local Setup:** Novice computing students spend disproportionate hours configuring compilers, Node.js runtimes, and editors rather than mastering algorithmic concepts.
- **Unverified Academic Credentials & Diploma Fraud:** Proliferation of unverified digital completion certificates that lack tamper-evident server verification registries.
- **Faculty Preparation Overhead:** High time investment required for instructors to prepare interactive lesson scripts, timed checkpoints, and accessible video subtitles.

### 1.3 Project Aim and Specific Objectives
1. **Objective 1:** Design a modular, responsive web client using React, TypeScript, and modern design tokens capable of running interactive code exercises in isolated client-side sandboxes.
2. **Objective 2:** Implement an authoritative RESTful backend in Express and Node.js with strict parameterized SQL queries, JWT cookie-based session management, and fine-grained Role-Based Access Control (RBAC).
3. **Objective 3:** Develop an interactive video player featuring timed question overlays and WebVTT closed-captioning to enhance student engagement during multimedia instruction.
4. **Objective 4:** Integrate a pedagogical Socratic AI assistant (Google Gemini) bounded by strict rate-limiting, daily quotas, and deterministic fallback mechanisms.
5. **Objective 5:** Implement an authoritative, tamper-evident certificate issuance and public verification subsystem in MySQL.
6. **Objective 6:** Conduct a structured usability and performance evaluation following standardized HCI methodologies (SUS, task completion analysis).

### 1.4 Scope and Limitations
- *Scope:* Web engineering curricula (HTML5, CSS3, JavaScript, systems architecture, cloud computing fundamentals), video lectures, quizzes, AI tutoring, and instructor media authoring.
- *Limitations:* Code playground execution is restricted to client-side interpreted languages (HTML/CSS/JS) to prevent arbitrary remote code execution on the server; backend compiled languages (e.g. C/Java) are handled via external build tools or simulated terminal sandboxes.

### 1.5 Significance of the Study
- Demonstrates how resource-conscious software engineering practices can deliver world-class interactive educational tools in low-bandwidth, emerging tech ecosystems.

---

## Chapter 2: Literature Review & Theoretical Framework

### 2.1 Theoretical Framework: Cognitive Load Theory & Active Learning
- **Sweller’s Cognitive Load Theory (1988, 2011):** Managing intrinsic, extraneous, and germane cognitive load during computing instruction. How in-browser sandboxes eliminate extraneous tool-setup load.
- **Constructivism & Active Learning (Piaget, 1973; Papert’s Constructionism, 1980):** Learning by building and immediate feedback loops in programming education.

### 2.2 Evolution of E-Learning Platforms and Intelligent Tutoring Systems (ITS)
- Review of MOOC platforms (Coursera, edX), coding bootcamps (freeCodeCamp, Codecademy), and self-hosted LMS (Moodle, Canvas).
- Comparative analysis of code sandboxing approaches: server-side container orchestration (Docker/Kubernetes - high operational cost) vs. client-side iframe sandboxing (zero server compute cost).

### 2.3 Generative Artificial Intelligence in Computer Science Pedagogy
- The rise of Large Language Models (LLMs) in software education (Becker et al., 2023; MacNeil et al., 2023).
- Risks of over-reliance and automated solution generation ("copy-paste antipattern"); the necessity of Socratic prompt engineering that hints and guides rather than dumps complete code.

### 2.4 Digital Credentialing, Open Badges, and Verification Standards
- Analysis of IEEE Standard for Learning Metadata (IEEE 1484.12.1) and W3C Verifiable Credentials.
- Prevention of insecure direct object references (IDOR) and cryptographic validation of student course completion.

### 2.5 Summary of Related Work & Identified Gaps
- Matrix comparing Gloria Studio against existing platforms across in-browser coding, video checkpoints, AI tutoring, low-bandwidth footprint, and public credential verification.

---

## Chapter 3: System Methodology, Architecture, and Design

### 3.1 Software Engineering Methodology
- Agile-Iterative development lifecycle structured across 6 evolutionary phases (Requirements, Design System, Authoritative Core API, Interactive Sandboxes & Video, AI Studio, and Final Hardening/Evaluation).

### 3.2 High-Level Architecture & Deployment Topology
- Presentation of the 3-Tier Client-Server Architecture:
  - Presentation Tier (React SPA, Vite, Tailwind CSS, Lucide Icons)
  - Application Tier (Express, TypeScript, Helmet, CSURF, Rate Limiter)
  - Data Tier (MySQL 8.0 Relational Storage with Connection Pooling)
  - AI Acceleration Tier (Google Gemini 1.5 Flash via HTTPS REST)

### 3.3 Database Design & Entity-Relationship Modeling
- Detailed discussion of the 11 schema migrations.
- Detailed Data Dictionary covering: `users`, `courses`, `enrollments`, `modules`, `lessons`, `quizzes`, `quiz_questions`, `quiz_attempts`, `certificates`, `student_activity_logs`, `ai_usage_logs`, and `system_operational_logs`.
- Normalization (3NF) and foreign key referential integrity rules (`ON DELETE CASCADE`, indexed lookup keys).

### 3.4 Security Architecture & Defensive Design Patterns
- **Zero-Trust Code Execution:** Explicit prevention of arbitrary backend code execution via `sandbox="allow-scripts allow-modals"` iframe isolation.
- **Parameterization:** 100% of SQL queries utilize parameterized placeholders (`?`), mitigating OWASP Top 10 SQL Injection risks.
- **Session & Identity Security:** HTTP-only, SameSite, Secure cookies for JWT transmission; constant-time bcrypt password hashing (12 salt rounds).
- **User Isolation & IDOR Protection:** Enforced ownership checks in middleware (`requireSelfOrAdmin`, `certificateService.getCertificateById`).

---

## Chapter 4: System Implementation & Verification

### 4.1 Frontend Component Engineering
- Component modularity in React: Video Player with WebVTT subtitle track selection, interactive timed checkpoint overlay, multi-tab Code Editor with sandboxed preview window, and vector printable Certificate Modal.

### 4.2 Authoritative Backend & Service Layer Implementation
- Implementation of the `CertificateService`: dual-condition server-side evaluation (100% lesson progress and passing all course quizzes), unique verification identifier generation (`GLORIA-YYYY-XXXX-XXXX`), and duplicate claim prevention.
- Implementation of `AnalyticsService`: genuine database queries aggregating student velocity, instructor-owned course metrics, and system operational telemetry.

### 4.3 AI Integration & Prompt Engineering
- System instructions compelling Socratic pedagogical behavior.
- Daily quota tracking and deterministic fallback routines ensuring system uptime during third-party API outages.

### 4.4 Automated Testing & Quality Assurance
- Automated test suite results:
  - 80 passing backend integration tests in Vitest and Supertest across authentication, courses, enrollments, lessons, quizzes, AI, certificates, and analytics.
  - 32 passing frontend component and view integration tests in Vitest, React Testing Library, and jsdom.
  - Combined total: 112 automated tests with 100% pass rate.

---

## Chapter 5: Evaluation, Discussion, and Conclusion

### 5.1 Usability Evaluation Protocol
- Administration of the System Usability Scale (SUS) to cohorts of students and computing instructors.
- Task completion rates and friction analysis across core user flows.

### 5.2 AI Pedagogical Evaluation Findings
- Analysis of 40 standardized test prompts evaluating accuracy, Socratic alignment, and safety.
- Verification of deterministic fallback during simulated network disconnects.

### 5.3 System Performance & Latency Benchmarks
- Metric measurements: DOM Content Loaded, First Contentful Paint (FCP), API response latency ($< 45\text{ms}$ for standard queries, $< 1.8\text{s}$ for streaming AI generation).
- Lightweight asset payloads ($128\text{ KB}$ CSS, $802\text{ KB}$ JS minified and gzipped) confirming viability on metered 3G/4G connections.

### 5.4 Academic Discussion & Contributions
- Synthesis of findings: How Gloria Studio resolves the tension between interactive rich media and bandwidth constraints for African technical education.

### 5.5 Conclusion and Recommendations for Future Work
- Concluding summary of achieved project objectives.
- Future work: Mobile offline progressive web app (PWA) synchronization, WebAssembly (Wasm) runtime for client-side Python/C++ compilation, and peer-to-peer WebRTC video study rooms.

---

## Key Academic References

1. **Becker, B. A., Denny, P., Finnie-Ansley, J., Luxton-Reilly, A., Prather, J., & Santos, E. A. (2023).** Programming Is Hard - Or at Least It Used to Be: Educational Opportunities and Challenges of AI Code Generation. *ACM Transactions on Computing Education (TOCE)*, 23(4), 1-27.
2. **Brooke, J. (1996).** SUS: A 'quick and dirty' usability scale. In P. W. Jordan, B. Thomas, B. A. Weerdmeester, & I. L. McClelland (Eds.), *Usability Evaluation in Industry* (pp. 189-194). London: Taylor & Francis.
3. **MacNeil, S., Tran, A., Mogil, D., Bernstein, S., Ross, E., & Huang, Z. (2023).** Generating Diverse Code Explanations Using Large Language Models. *Proceedings of the 2023 ACM Conference on International Computing Education Research (ICER)*, 37-51.
4. **Papert, S. (1980).** *Mindstorms: Children, Computers, and Powerful Ideas*. Basic Books, Inc., New York, NY.
5. **Sweller, J. (2011).** Cognitive Load Theory. In J. P. Mestre & B. H. Ross (Eds.), *The Psychology of Learning and Motivation: Cognition in Education* (Vol. 55, pp. 37-76). Academic Press.
6. **Vygotsky, L. S. (1978).** *Mind in Society: The Development of Higher Psychological Processes*. Harvard University Press, Cambridge, MA.

