# Academic Usability Evaluation Instruments & Empirical Protocol

**Project Title:** AI-Assisted Interactive E-Learning & Media Studio Platform (**Gloria Studio**)  
**Target Demographic:** African students and vocational learners in Web Development, Software Engineering, and Multimedia Computing  
**Document Type:** Final-Year Project (FYP) Usability Evaluation Framework & Instruments  

---

## 1. Ethical Considerations & Participant Consent

In compliance with academic research standards and ethics board guidelines for human-computer interaction (HCI) research:
- **Voluntary Participation:** Participation in this evaluation is entirely voluntary. Participants may withdraw at any point without penalty or academic disadvantage.
- **Data Anonymity:** Responses are anonymized. No government identifiers, IP addresses, or student email addresses are published or linked to evaluation responses.
- **Data Minimization:** Only demographic data directly relevant to educational technology (prior programming experience, device type, network type) is collected.
- **Informed Consent Protocol:** Prior to starting the task-based session, each participant is provided with a participant information sheet and must sign/affirm the consent statement below.

```
================================================================================
PARTICIPANT INFORMED CONSENT DECLARATION
================================================================================
Project: AI-Assisted Interactive E-Learning & Media Studio Platform
Investigator: Final-Year Computing Degree Candidate

I confirm that:
1. I have read and understood the information sheet for the study.
2. I have had the opportunity to ask questions and have received satisfactory answers.
3. I understand that my participation is voluntary and that I am free to withdraw at any time.
4. I understand that data collected from this evaluation will be anonymized and utilized solely
   for academic analysis in the final-year project dissertation and related publications.

Participant Signature (or Digital Affirmation): ______________________  Date: ____________
Participant Identifier Code (e.g. STU-01): _________________________
================================================================================
```

---

## 2. Participant Profile & Demographics Questionnaire

*(Administered prior to testing)*

1. **Assigned Role in Study:**
   - [ ] Student / Learner
   - [ ] Instructor / Teaching Assistant
   - [ ] Academic Evaluator / Peer Reviewer

2. **Self-Reported Experience Level in Web Technologies (HTML/CSS/JavaScript):**
   - [ ] Novice (0–6 months)
   - [ ] Intermediate (6–24 months)
   - [ ] Advanced (2+ years)

3. **Primary Evaluation Hardware & Operating Environment:**
   - Device: [ ] Desktop / Laptop PC   [ ] Mobile / Tablet Device
   - Operating System: [ ] Windows   [ ] macOS   [ ] Linux / Android
   - Primary Browser: [ ] Google Chrome   [ ] Mozilla Firefox   [ ] Microsoft Edge   [ ] Safari

4. **Network Connection Characteristics:**
   - [ ] High-Speed Broadband / Campus Fiber
   - [ ] Mobile Cellular (3G / 4G LTE)
   - [ ] Intermittent / Metered Connection

---

## 3. Task-Based Testing Checklists

### 3.1 Student User Task-Based Protocol

Participants are given the following 8 standard tasks without direct coaching from the evaluator. Evaluators record completion success (`Pass`, `Fail`, `Assisted`), time taken, and observed hesitation or errors.

| Task # | Task Description | Target Endpoint / UI Landmark | Success Condition |
| :--- | :--- | :--- | :--- |
| **ST-01** | Account Registration & Authentication | `/register` &rarr; `/login` | Successfully creates an account, logs in, and lands on student portal. |
| **ST-02** | Curriculum Discovery & Enrollment | `/courses` &rarr; Course Detail | Explores published courses, filters by category, and enrolls in a track. |
| **ST-03** | Lesson Navigation & Progress Tracking | `/courses/:id/learn/:lessonId` | Navigates through module tree; marks a lesson as completed; progress bar updates. |
| **ST-04** | Client-Side Code Playground Sandbox | `/playground` or in-lesson code tab | Enters HTML/CSS/JS, clicks "Run Code", observes real-time sandboxed DOM render. |
| **ST-05** | Interactive Video Player & Subtitles | Lesson Video Player | Plays video, toggles WebVTT English subtitles, and answers a timed video checkpoint. |
| **ST-06** | Authoritative Quiz Submission | Lesson Quiz Section | Selects answers, submits quiz, and receives authoritative server-graded score. |
| **ST-07** | AI Learning Tutor Consultation | Gloria AI Tutor Drawer (`✦`) | Asks a contextual programming question; receives structured pedagogical guidance. |
| **ST-08** | Certificate Verification & Claim | `/student/dashboard` &rarr; `/verify` | Inspects earned credentials, views vector certificate modal, and verifies code on `/verify`. |

---

### 3.2 Instructor User Task-Based Protocol

| Task # | Task Description | Target Endpoint / UI Landmark | Success Condition |
| :--- | :--- | :--- | :--- |
| **IT-01** | Instructor Authentication & Overview | `/login` &rarr; `/instructor/dashboard` | Accesses instructor console; verifies role badge and security guard notice. |
| **IT-02** | Curriculum Inspection & Draft Review | `/instructor/dashboard` (Curriculum Tab) | Toggles between published catalog and draft curricula; opens course structure. |
| **IT-03** | Educational Media Studio Generation | `/instructor/media-studio` | Uses AI script assistant to generate an interactive lesson script draft. |
| **IT-04** | WebVTT Subtitle Generation & Validation | Media Studio (Subtitles Tab) | Formats and validates subtitle cues against W3C WebVTT syntax standards. |
| **IT-05** | Author-Scoped Analytics Review | Instructor Dashboard (Analytics) | Inspects enrollment totals, quiz pass rates, and completion metrics for owned courses. |
| **IT-06** | Student Assessment & Grading Roster | Instructor Dashboard (Grading) | Inspects pending lab submissions and logs an assessment evaluation grade. |

---

## 4. Standard Usability Questionnaire (SUS)

The System Usability Scale (Brooke, 1996) is a standardized, reliable tool for measuring usability. Scored on a 5-point Likert scale (1 = Strongly Disagree, 5 = Strongly Agree).

| # | Item Statement | 1 (SD) | 2 (D) | 3 (N) | 4 (A) | 5 (SA) |
| :---: | :--- | :---: | :---: | :---: | :---: | :---: |
| 1 | I think that I would like to use this system frequently. | [ ] | [ ] | [ ] | [ ] | [ ] |
| 2 | I found the system unnecessarily complex. | [ ] | [ ] | [ ] | [ ] | [ ] |
| 3 | I thought the system was easy to use. | [ ] | [ ] | [ ] | [ ] | [ ] |
| 4 | I think that I would need the support of a technical person to be able to use this system. | [ ] | [ ] | [ ] | [ ] | [ ] |
| 5 | I found the various functions in this system were well integrated. | [ ] | [ ] | [ ] | [ ] | [ ] |
| 6 | I thought there was too much inconsistency in this system. | [ ] | [ ] | [ ] | [ ] | [ ] |
| 7 | I would imagine that most people would learn to use this system very quickly. | [ ] | [ ] | [ ] | [ ] | [ ] |
| 8 | I found the system very cumbersome to use. | [ ] | [ ] | [ ] | [ ] | [ ] |
| 9 | I felt very confident using the system. | [ ] | [ ] | [ ] | [ ] | [ ] |
| 10 | I needed to learn a lot of things before I could get going with this system. | [ ] | [ ] | [ ] | [ ] | [ ] |

### SUS Score Calculation Formula:
- For odd items ($1, 3, 5, 7, 9$): Score contribution = $\text{Scale Position} - 1$
- For even items ($2, 4, 6, 8, 10$): Score contribution = $5 - \text{Scale Position}$
- Total SUS Score = $\sum (\text{Contributions}) \times 2.5$ (Produces a normalized score from $0$ to $100$)
- *Benchmark Interpretation:* A score $> 68$ is considered above average (Grade B); $> 80.3$ is Grade A (top 10% usability).

---

## 5. Domain-Specific Pedagogical & Feature Usability Questionnaire

### 5.1 Student Domain Questions (5-Point Likert)

1. **Code Playground Sandbox:** "The in-browser code editor and live preview helped me understand web development concepts without installing complex local software."
   - `[1] Strongly Disagree` `[2] Disagree` `[3] Neutral` `[4] Agree` `[5] Strongly Agree`
2. **Interactive Video Checkpoints:** "Having timed checkpoint questions appear during lecture videos kept me engaged and improved my concept retention."
   - `[1] Strongly Disagree` `[2] Disagree` `[3] Neutral` `[4] Agree` `[5] Strongly Agree`
3. **AI Learning Tutor:** "The AI Tutor gave helpful, clear hints and explanations that matched the lesson objectives without just writing the code for me."
   - `[1] Strongly Disagree` `[2] Disagree` `[3] Neutral` `[4] Agree` `[5] Strongly Agree`
4. **Certificate Verification:** "The verifiable certificate with unique identification code and public registry lookup added clear academic value to my achievements."
   - `[1] Strongly Disagree` `[2] Disagree` `[3] Neutral` `[4] Agree` `[5] Strongly Agree`
5. **Bandwidth & Low-Resource Accessibility:** "The platform loaded quickly and was responsive on my network connection."
   - `[1] Strongly Disagree` `[2] Disagree` `[3] Neutral` `[4] Agree` `[5] Strongly Agree`

---

### 5.2 Instructor Domain Questions (5-Point Likert)

1. **Media Studio Utility:** "The AI Media Studio reduced the preparation time required to draft lesson scripts, outlines, and practice exercises."
   - `[1] Strongly Disagree` `[2] Disagree` `[3] Neutral` `[4] Agree` `[5] Strongly Agree`
2. **Subtitle & Accessibility Workflow:** "The WebVTT subtitle formatting tool allowed me to ensure video content meets accessibility requirements efficiently."
   - `[1] Strongly Disagree` `[2] Disagree` `[3] Neutral` `[4] Agree` `[5] Strongly Agree`
3. **Analytics Scoping & Accuracy:** "The course analytics clearly reported real student completion rates, quiz outcomes, and drop-off points for my classes."
   - `[1] Strongly Disagree` `[2] Disagree` `[3] Neutral` `[4] Agree` `[5] Strongly Agree`

---

## 6. Qualitative Observation & Bug Log Template

| Obs # | Participant ID | Task ID | Observation Description / Error Encountered | Severity (`Low` / `Med` / `High` / `Critical`) | Evaluator Action / Remediation |
| :---: | :---: | :---: | :--- | :---: | :--- |
| *e.g.* | *STU-01* | *ST-04* | *Learner attempted to run infinite `while(true)` loop; preview froze until sandbox timeout triggered.* | *Medium* | *Verified sandbox isolation prevented parent page freeze.* |
| `01` | | | | | |
| `02` | | | | | |
| `03` | | | | | |
| `04` | | | | | |
| `05` | | | | | |

---

## 7. Blank Empirical Results Summary Template

*(To be populated after completing trials with genuine study participants)*

### 7.1 Quantitative Usability Metrics

- **Total Participants Enrolled ($N$):** `_____` (Students: `___`, Instructors: `___`)
- **Mean Overall SUS Score:** `_____` / 100 ($\sigma = \text{_____}$)
- **SUS Adjective Rating:** `[ ] Acceptable (Grade A/B)   [ ] Marginal (Grade C)   [ ] Unacceptable`
- **Average Task Completion Rate:** `_____%`
- **Mean Time to Complete Core Flow (Tasks 1–6):** `_____ minutes`

### 7.2 Domain Score Breakdown (Mean Values)

| Domain Dimension | Mean Student Rating (1–5) | Mean Instructor Rating (1–5) |
| :--- | :---: | :---: |
| Navigation & Information Architecture | `___ / 5.0` | `___ / 5.0` |
| Code Playground Utility & Sandbox Speed | `___ / 5.0` | N/A |
| Interactive Video Checkpoint Engagement | `___ / 5.0` | N/A |
| AI Tutor Relevance & Clarity | `___ / 5.0` | N/A |
| AI Media Studio Content Generation Quality | N/A | `___ / 5.0` |
| Certificate & Credential Verification Confidence | `___ / 5.0` | `___ / 5.0` |
| Overall System Responsiveness | `___ / 5.0` | `___ / 5.0` |

### 7.3 Participant Recommendations & Academic Synthesis

```
[BLANK FOR THESIS SUBMISSION]
Summarize recurring themes from open-ended responses:
- Most valued features: ___________________________________________________________
- Observed friction points: ________________________________________________________
- Recommended future refinements: _________________________________________________
```

