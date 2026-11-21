# Missing Evidence and Outstanding Work Inventory

**Project Title:** AI-Assisted Interactive E-Learning & Media Studio Platform (**Gloria Studio**)  
**Document Classification:** Academic Integrity and Empirical Scope Declaration  

---

## 1. Verified Implementation vs. Empirical Field Evidence

In strict accordance with academic ethics and scientific integrity standards, this document distinguishes between **verified technical functionality** and **future empirical human evaluation**.

### 1.1 What Has Been Implemented & 100% Technically Verified
- **Software Architecture:** Modular monorepo with React 18, Vite, Tailwind CSS, Express, TypeScript, and MySQL 8.0.
- **Automated Test Suite:** **112 passing automated tests** (80 backend integration tests, 32 frontend component tests) with zero failures.
- **Security & Sandboxing:** Zero-backend-execution iframe sandbox (`sandbox="allow-scripts allow-modals"`), parameterized SQL prepared statements, HTTP-only cookie JWTs, double-submit CSRF tokens, and sliding-window rate limiters.
- **Interactive Multimedia:** Video player with WebVTT subtitle track selection and synchronized timed question checkpoints.
- **Authoritative Quizzes:** Server-side grading logic that never leaks correct answer keys in client payloads.
- **Socratic AI Gateway:** Google Gemini 1.5 Flash integration with system prompt constraints, quotas, and deterministic offline fallback.
- **Certificates & Public Registry:** Dual-condition completion criteria (100% lessons + quizzes), unique code generation (`GLORIA-YYYY-XXXX-XXXX`), vector print modal, and public verification lookup (`/verify/:code`).
- **Scoped Database Analytics:** Student, author-scoped instructor, and administrator platform health telemetry.

---

### 1.2 What Constitutes Outstanding Work & Requires Empirical Cohort Trials
The following items represent empirical evaluation activities that require human participant trials across academic semesters:

1. **Large-Scale Longitudinal Student Field Trials:**
   - *Status:* Evaluation protocol, task checklists, and standardized System Usability Scale (SUS) questionnaires are fully designed in [`docs/academic/USABILITY_EVALUATION_INSTRUMENTS.md`](file:///d:/inter/gloria/docs/academic/USABILITY_EVALUATION_INSTRUMENTS.md).
   - *Outstanding Requirement:* Administering the instruments to a cohort of 50–100 actual university students over a full 12-week semester to collect authentic empirical SUS scores.
   - *Academic Honesty Rule:* The dissertation **does not fabricate** artificial survey numbers, average SUS scores, or fake student quotes. A blank results template is provided for post-defense research data collection.

2. **Comparative Learning Gain Studies (Retention Claims):**
   - *Status:* Not yet evaluated.
   - *Outstanding Requirement:* A randomized controlled trial (RCT) comparing a control cohort (passive video + PDF slides) against an experimental cohort (interactive checkpoints + in-browser sandboxing) to measure pre-test and post-test exam score variances.
   - *Academic Honesty Rule:* The dissertation explicitly refrains from claiming that the platform "improves academic performance or retention rates," as such claims require longitudinal empirical evidence.

3. **Multi-Institution Bandwidth Field Tests:**
   - *Status:* Benchmarked via local network emulation and production bundle analysis (< 225 KB gzipped initial transfer).
   - *Outstanding Requirement:* Physical field testing across cellular data networks (MTN, Airtel, Safaricom) in rural or low-bandwidth campus environments to measure real-world packet latency and streaming jitter.

---

## 2. Checklist of Items Requiring Candidate Confirmation

Before final dissertation binding and presentation to the departmental examination committee, the candidate should review and personalize the following items:

| # | Item Requiring Review / Personalization | Location in Report | Recommended Action |
| :---: | :--- | :--- | :--- |
| **1** | **Candidate & Departmental Details** | Title Page & Abstract | Insert full legal candidate name, matriculation/registration number, official department name, and supervisor title. |
| **2** | **Project Dedication & Acknowledgments** | Preliminary Pages | Author personal acknowledgments to project supervisor, faculty members, and family. |
| **3** | **Institutional Font & Margin Requirements** | Report Formatting | Ensure font size (typically Times New Roman 12pt or Arial 11pt), 1.5 line spacing, and 1.5-inch left binding margin meet institutional handbook specifications. |
| **4** | **Candidate Oral Presentation Slides** | Defense Materials | Extract key bullet points and Mermaid architecture diagrams from `docs/academic/PROJECT_DEFENSE_PREPARATION.md` into 12–15 slide PowerPoint presentation. |
| **5** | **Curriculum Adaptation Context** | Section 4.3.2 | If sample course tracks (*Full-Stack Systems*, *Cloud Collaboration*, *IT Law*) are aligned with specific departmental course codes (e.g., CSC 301, SWE 402), update code prefixes to match. |

---

## 3. Post-Defense Research Roadmap

For candidates continuing to postgraduate studies (M.Sc. or Ph.D.) or open-source community releases:
1. **WebAssembly (Wasm) Integration:** Implement Pyodide to allow in-browser execution of Python code labs with zero server cost.
2. **Progressive Web App (PWA) Offline Sync:** Implement service worker caching for offline video and lesson reading.
3. **Peer-to-Peer Collaborative Sandboxes:** Introduce WebRTC data channels for real-time collaborative pair programming between students.
