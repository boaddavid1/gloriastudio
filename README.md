# AI-Assisted Interactive E-Learning & Media Studio Platform ("Media Vanguard")

> **Final-Year Project — Phases 1 to 6 Complete**  
> An interactive learning environment and educational media studio platform engineered specifically for tertiary and vocational computing learners, particularly African students studying web development, software engineering, and multimedia computing.

---

## 1. System Overview & Core Capabilities

- **Interactive Multi-Modal Learning Workspace:** In-browser video lecture player with WebVTT closed-captioning, interactive timed checkpoint overlays, and synchronized curriculum modules.
- **Client-Isolated Code Playground Sandbox:** Multi-tab HTML5, CSS3, and modern JavaScript live development studio running inside an isolated iframe sandbox (`sandbox="allow-scripts allow-modals"`). **Student code is never executed on the backend**, eliminating remote execution vulnerabilities.
- **Authoritative Server-Graded Assessment Engine:** Anti-cheat quiz grading system where question answers and scoring logic are strictly evaluated on the server and never leaked in client payloads.
- **Socratic AI Learning Tutor & Media Studio:** Contextual AI assistant powered by Google Gemini 1.5 Flash. Adheres to strict Socratic guidance without dumping raw answers; includes instructor media studio tools for lesson script drafts and WebVTT subtitle formatting. Protected by sliding-window rate limiters (30 req/min) and daily user quotas (50 queries/day) with deterministic offline fallback.
- **Tamper-Evident Certificates of Completion:** Server-side criteria evaluation (100% lessons completed + all quizzes passed) issuing unique verification identifiers (`VANGUARD-YYYY-XXXX-XXXX`) with vector/print PDF formatting and a public registry lookup (`/verify/:code`) preserving learner privacy.
- **Database-Backed Analytics Dashboards:** Real MySQL-powered telemetry across Student (progress, quiz history, activity log), Instructor (courses authored, enrollment totals, quiz pass rates), and Administrator (user role distribution, MySQL pool status, 24h error telemetry).

---

## 2. Architecture & Monorepo Structure

```
gloria/
├── apps/
│   ├── backend/                     # Express REST API (Node.js + TypeScript)
│   │   ├── src/
│   │   │   ├── config/              # Zod environment schemas & validation
│   │   │   ├── controllers/         # Auth, Course, Lesson, Quiz, AI, Certificate, Analytics, Admin
│   │   │   ├── db/                  # MySQL connection pool & transactional migration runner
│   │   │   ├── errors/              # Centralized AppError abstractions
│   │   │   ├── middlewares/         # Auth, RBAC, Rate Limiting (Auth & AI), CSURF, Error Sanitizer
│   │   │   ├── routes/              # Versioned API routes (/api/v1/certificates, /analytics, /ai, etc.)
│   │   │   ├── services/            # CertificateService, AnalyticsService, AiService, CourseService, etc.
│   │   │   ├── app.ts               # Express application initialization & middleware pipeline
│   │   │   └── server.ts            # Server boot & graceful termination handlers
│   │   ├── tests/                   # 10 Vitest integration test suites (80 passing tests)
│   │   ├── Dockerfile               # Multi-stage production container build
│   │   └── package.json
│   └── frontend/                    # React 18 + Vite + Tailwind CSS SPA
│       ├── src/
│       │   ├── components/
│       │   │   ├── ai/              # StudentAiTutorDrawer, LessonAiToolsModal
│       │   │   ├── auth/            # ProtectedRoute with RBAC guards & session restoration
│       │   │   ├── certificate/     # CertificateModal (Print / Save as PDF vector credential)
│       │   │   ├── course/          # CourseCard, syllabus components
│       │   │   ├── layout/          # PublicLayout, NavigationBar, Footer
│       │   │   ├── playground/      # CodePlayground (Client-isolated iframe sandbox)
│       │   │   ├── quiz/            # LessonQuizPanel (Server-scored assessments)
│       │   │   └── video/           # InteractiveVideoPlayer (WebVTT subtitles & timed overlays)
│       │   ├── context/             # AuthContext (HTTP-only session cookie management)
│       │   ├── pages/
│       │   │   ├── admin/           # AdminDashboardPage (Platform health & analytics)
│       │   │   ├── auth/            # LoginPage, RegisterPage, ForgotPasswordPage
│       │   │   ├── instructor/      # InstructorDashboardPage, InstructorMediaStudioPage
│       │   │   ├── lesson/          # LessonLearningPage
│       │   │   ├── playground/      # PlaygroundPage
│       │   │   ├── student/         # StudentDashboardPage (Real analytics & certificate claims)
│       │   │   ├── CertificateVerifyPage.tsx # Public credential verification (/verify/:code)
│       │   │   ├── CoursesPage.tsx  # Dynamic public & student course catalogue
│       │   │   └── HomePage.tsx     # Landing page
│       │   ├── services/            # certificateService, analyticsService, aiService, etc.
│       │   ├── App.tsx              # Router v6 tree with public, protected, and verify routes
│       │   └── main.tsx
│       ├── test/ & tests/           # 7 Vitest component & view suites (32 passing tests)
│       ├── Dockerfile               # Production multi-stage build + Nginx Alpine
│       └── package.json
├── database/
│   └── migrations/                  # 11 versioned, idempotent MySQL migrations (001 to 011)
├── docs/
│   ├── academic/                    # Usability instruments, AI rubric, Chapter 1-5 report outline
│   ├── architecture/                # System architecture & Mermaid diagrams
│   ├── deployment/                  # Production deployment & operations guide
│   └── DEMONSTRATION_SCRIPT.md      # 10-step evaluation and presentation runbook
├── packages/
│   └── shared/                      # Shared TypeScript definitions (@elearning/shared)
├── scripts/                         # Database backup and restoration scripts (.sh and .bat)
├── docker-compose.yml               # Containerized orchestration
├── .env.example                     # Environment template with placeholder values only
└── package.json                     # Monorepo workspace root
```

---

## 3. Quick Start & Development Setup

### Prerequisites
- **Node.js**: v18.0.0 or v20+
- **npm**: v9+ (npm workspaces enabled)
- **MySQL**: 8.0+ / MariaDB (Remote host or local server)

### 3.1 Initial Setup (Windows & Linux)
```bash
# 1. Clone repository
git clone <repository_url>
cd gloria

# 2. Install monorepo dependencies across all workspaces
npm install

# 3. Configure environment variables
# Copy template to .env and configure your MySQL credentials and Gemini API Key
cp .env.example .env
cp .env.example apps/backend/.env

# 4. Build shared workspace
npm run build --workspace=@elearning/shared

# 5. Run database migrations (applies migrations 001 through 011)
npm --prefix apps/backend run db:migrate
```

### 3.2 Starting Development Servers
```bash
# Run both Backend (Port 4000) and Frontend (Port 5173) concurrently:
npm run dev

# Or run individually in separate terminal sessions:
npm run dev:backend   # Express REST API at http://localhost:4000
npm run dev:frontend  # Vite React SPA at http://localhost:5173
```

---

## 4. Test Suite & Verification

The project includes **112 passing automated tests** across the full stack:

```bash
# Run all backend integration tests (80 tests across 10 suites):
npm --prefix apps/backend run test

# Run all frontend component tests (32 tests across 7 suites):
npm --prefix apps/frontend run test

# Run full monorepo test suite:
npm run test --workspaces

# Run type check and linter:
npm run build --workspace=@elearning/shared
npm run build --workspace=@elearning/backend
npm run build --workspace=@elearning/frontend
```

---

## 5. Demonstration Accounts

| Role | Email | Password | Access Highlights |
| :--- | :--- | :--- | :--- |
| **Student** | `student@domain.edu` | `Password123!` | Enrolled tracks, code playground, quizzes, Socratic AI tutor, certificates (`/student/dashboard`). |
| **Instructor** | `instructor@domain.edu` | `Password123!` | Course drafting, AI media studio, subtitle formatting, author-scoped analytics (`/instructor/dashboard`). |
| **Administrator** | `admin@domain.edu` | `Password123!` | User governance, course publishing, system health & MySQL pool telemetry (`/admin/dashboard`). |

Public verification lookup is available without authentication at: `http://localhost:5173/verify`.

---

## 6. Academic Documentation & Resources

- **Usability Evaluation Instruments:** [`docs/academic/USABILITY_EVALUATION_INSTRUMENTS.md`](file:///d:/inter/gloria/docs/academic/USABILITY_EVALUATION_INSTRUMENTS.md) (SUS Questionnaire, task checklists, blank results template).
- **AI Pedagogical Evaluation & Rubric:** [`docs/academic/AI_PEDAGOGICAL_EVALUATION.md`](file:///d:/inter/gloria/docs/academic/AI_PEDAGOGICAL_EVALUATION.md) (40-prompt test set, fallback architecture).
- **System Architecture & Mermaid Diagrams:** [`docs/architecture/SYSTEM_ARCHITECTURE.md`](file:///d:/inter/gloria/docs/architecture/SYSTEM_ARCHITECTURE.md).
- **Production Deployment Guide:** [`docs/deployment/DEPLOYMENT_GUIDE.md`](file:///d:/inter/gloria/docs/deployment/DEPLOYMENT_GUIDE.md).
- **Demonstration Runbook:** [`docs/DEMONSTRATION_SCRIPT.md`](file:///d:/inter/gloria/docs/DEMONSTRATION_SCRIPT.md).
- **Academic Dissertation Outline (Chapters 1–5):** [`docs/academic/FINAL_YEAR_PROJECT_REPORT_OUTLINE.md`](file:///d:/inter/gloria/docs/academic/FINAL_YEAR_PROJECT_REPORT_OUTLINE.md).
