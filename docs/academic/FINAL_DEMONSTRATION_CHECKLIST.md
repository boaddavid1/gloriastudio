# Final Demonstration Checklist & Presentation Runbook

**Project Title:** AI-Assisted Interactive E-Learning & Media Studio Platform (**Gloria Studio**)  
**Demo Duration:** 12 to 15 Minutes  
**Examination Setting:** Final-Year Project Oral Defense / Committee Review  

---

## 1. Pre-Flight Verification Checklist (15 Minutes Before Defense)

Complete this physical checklist prior to commencing the presentation:

- [ ] **1. Node.js & Tooling Verification:**
  - Verify Node.js version is $\ge 18.0.0$ (`node -v`).
  - Verify npm is operational (`npm -v`).
- [ ] **2. Database Connectivity Check:**
  - Verify MySQL database connectivity:
    ```bash
    curl -f http://localhost:4000/api/v1/health/ready
    ```
  - Expected output: `{"status":"ready","checks":{"database":{"status":"connected"}}}`.
- [ ] **3. Background Dev Server Processes Running:**
  - Backend API running on `http://localhost:4000` (`npm run dev:backend`).
  - Frontend SPA running on `http://localhost:5173` (`npm run dev:frontend`).
- [ ] **4. Browser Environment Preparation:**
  - Open primary browser (Google Chrome or Microsoft Edge) at `http://localhost:5173`.
  - Open a second Incognito / Private window at `http://localhost:5173/verify` for the public verification demonstration.
  - Zoom level set to 100% with DevTools docked to the bottom or right.
- [ ] **5. Test Account Credentials Ready:**
  - Student: `student@domain.edu` / `Password123!`
  - Instructor: `instructor@domain.edu` / `Password123!`
  - Administrator: `admin@domain.edu` / `Password123!`

---

## 2. Step-by-Step Defense Demonstration Sequence

### Step 1: Platform Introduction & Public Curriculum Exploration
- **Target URL:** `http://localhost:5173` &rarr; `http://localhost:5173/courses`
- **Elapsed Time:** 00:00 – 02:00 (2 minutes)
- **Demonstration Action:**
  1. Open homepage; point out clean, accessible layout and dark-mode aesthetics.
  2. Click **"Curriculum"** in the top navigation bar.
  3. Filter by category (e.g. *Software Engineering*, *Cloud Collaboration*).
  4. Click on **"Full-Stack Systems & Resilient Web Engineering"** to inspect syllabus, modules, and instructor profile.
  5. Click **"Enroll in Programme"** (demonstrate prompt to log in or instant authenticated enrollment).
- **Key Talking Point:**  
  *"The platform features an optimized, lightweight SPA architecture with an initial gzipped bundle under 225 KB, engineered specifically to load responsively on constrained mobile broadband connections."*

---

### Step 2: Interactive Video Lecture with WebVTT Subtitles & Checkpoint Question
- **Target URL:** `http://localhost:5173/courses/fullstack-cloud-systems/learn/les-1-1`
- **Elapsed Time:** 02:00 – 04:30 (2.5 minutes)
- **Demonstration Action:**
  1. Click **Play** on the lecture video.
  2. Click the **CC / Subtitles** button; toggle English WebVTT closed captions on and off.
  3. Scrub playhead forward to the checkpoint timestamp (or let it reach the cue).
  4. Observe playback **pausing automatically** as the interactive question overlay appears.
  5. Select an answer; observe immediate formative feedback; click **Continue** to resume playback.
- **Key Talking Point:**  
  *"Rather than passive video viewing where attention drops after six minutes, our player enforces active retrieval by halting playback at critical pedagogical moments, requiring student response before resuming."*

---

### Step 3: Client-Isolated Code Playground Sandbox
- **Target URL:** `http://localhost:5173/playground` (or the lesson code tab)
- **Elapsed Time:** 04:30 – 07:00 (2.5 minutes)
- **Demonstration Action:**
  1. Switch between the **HTML**, **CSS**, and **JavaScript** editor tabs.
  2. Type or modify a responsive element (e.g. `<button class="btn" onclick="sayHello()">Click Me</button>`).
  3. Click **"Run Code"** (or press `Ctrl+Enter`).
  4. Observe the live preview rendering instantly in the sandbox pane.
  5. Open DevTools Elements tab to show the `<iframe>`:
     - Highlight: `sandbox="allow-scripts allow-modals"`.
     - Point out the absence of `allow-same-origin`.
- **Key Talking Point:**  
  *"Notice that student code is executed 100% on the client. It is never sent to our backend server. This completely protects our infrastructure from cryptocurrency mining, fork-bombs, and server takeover, while incurring exactly $0.00 in cloud compute costs."*

---

### Step 4: Authoritative Server-Graded Quiz (Anti-Cheat)
- **Target URL:** Lesson learning page (scroll to Quiz section)
- **Elapsed Time:** 07:00 – 09:00 (2 minutes)
- **Demonstration Action:**
  1. Open DevTools Network tab.
  2. Inspect the lesson payload: point out that **no correct answer key is sent to the client**.
  3. Select responses to the multiple-choice questions.
  4. Click **"Submit Assessment"**.
  5. Observe the server response: authoritative grading, tallying score percentage, pass/fail evaluation, and logging to MySQL.
- **Key Talking Point:**  
  *"Unlike basic platforms that bundle the answer key in client JavaScript, our quiz engine evaluates all submissions authoritatively on the backend, ensuring academic assessment integrity."*

---

### Step 5: Socratic AI Tutor & Rate-Limiting Guard
- **Target URL:** Any lesson page &rarr; Click floating AI Tutor pill (`✦`)
- **Elapsed Time:** 09:00 – 11:00 (2 minutes)
- **Demonstration Action:**
  1. Click the glowing **Gloria AI Tutor** icon in the sidebar.
  2. Submit a technical question:
     > *"Why does `typeof null` return `'object'` in JavaScript?"*
  3. Observe the Socratic response explaining historical ECMAScript type tags with an everyday analogy.
  4. Point out the displayed **Daily Quota indicator** (e.g., *48 queries remaining today*).
- **Key Talking Point:**  
  *"Our prompt engineering prevents the AI from simply writing homework solutions. It acts as a Socratic guide, constrained by daily quotas and sliding-window rate limiters to prevent API credit exhaustion."*

---

### Step 6: Certificate Generation & Public Verification Registry
- **Target URL:** `http://localhost:5173/student/dashboard?view=certificates` &rarr; `http://localhost:5173/verify`
- **Elapsed Time:** 11:00 – 13:00 (2 minutes)
- **Demonstration Action:**
  1. Navigate to **Student Dashboard** &rarr; **Certificates** tab.
  2. Point out the completion status: certificates are locked until 100% of lessons and quizzes are verified on the server.
  3. Click **"View & Print"** on an earned credential:
     - Show the vector certificate modal with gold seal, student display name, course title, and code `GLORIA-YYYY-XXXX-XXXX`.
     - Click **"Print / Save PDF"** to trigger the browser's clean print dialog.
  4. Copy the certificate code (e.g. `GLORIA-2026-X9Y8-Z7W6`).
  5. Switch to the unauthenticated Incognito window and visit `http://localhost:5173/verify`.
  6. Paste the code and click **"Verify"**:
     - Display the authentic verification record.
     - Highlight the privacy notice confirming private student email addresses are withheld.
- **Key Talking Point:**  
  *"This provides employers with instantaneous credential verification while respecting data protection regulations by never exposing student account IDs or private emails."*

---

### Step 7: Educational Media Studio & Scoped Faculty Analytics
- **Target URL:** `http://localhost:5173/instructor/media-studio` &rarr; `http://localhost:5173/instructor/dashboard`
- **Elapsed Time:** 13:00 – 15:00 (2 minutes)
- **Demonstration Action:**
  1. Log in as Instructor (`instructor@domain.edu`).
  2. Open **Educational Media Studio** (`/instructor/media-studio`).
  3. Demonstrate the **AI Lesson Script Generator** and the **WebVTT Subtitle Formatter**.
  4. Switch to the **Instructor Dashboard** (`/instructor/dashboard`).
  5. Review author-scoped analytics: courses owned, student enrollment totals, completion rates, and quiz pass summaries.
- **Key Talking Point:**  
  *"Instructors can only view analytics for courses they author. Multi-tenant data leakage is strictly blocked by our service-layer relational scoping."*

---

## 3. Emergency Troubleshooting & Fallback Procedures

| Potential Issue | Symptom | Immediate Remediation Action |
| :--- | :--- | :--- |
| **Local Port 4000 or 5173 Busy** | `EADDRINUSE` in console | In PowerShell, run: `Get-Process -Id (Get-NetTCPConnection -LocalPort 4000).OwningProcess \| Stop-Process -Force` |
| **Gemini API Key Expired / Offline** | AI requests timeout (>20s) | The system **automatically catches timeouts** and returns curated deterministic pedagogical fallback advice. Simply explain the graceful degradation architecture to examiners. |
| **Database Connection Hiccup** | API returns 503 Service Unavailable | Check internet connection to `srv1925.hstgr.io`. If offline, use local MySQL instance by switching `DB_HOST=localhost` in `apps/backend/.env`. |
| **Browser Print Modal Freezes** | Print dialog does not dismiss | Press `Escape` or click Cancel; point out that standard vector PDF export is supported by all Chromium print drivers. |
