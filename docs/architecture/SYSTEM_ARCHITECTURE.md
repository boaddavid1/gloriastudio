# Gloria Studio: System Architecture & Technical Specifications

**Platform:** AI-Assisted Interactive E-Learning & Media Studio Platform (**Gloria Studio**)  
**Architectural Paradigm:** Multi-Tier Decoupled Monorepo (React SPA + Express REST API + MySQL 8.0 + Google Gemini AI)  

---

## 1. High-Level System Architecture

```mermaid
flowchart TD
    subgraph Client["Presentation Tier (Browser Client)"]
        UI["React 18 SPA (Vite + Tailwind CSS)"]
        Router["React Router v6"]
        AuthCtx["Auth Context & State"]
        Player["Interactive Video Player (WebVTT + Overlays)"]
        Sandbox["Code Playground (Client-Side Iframe Sandbox)"]
        TutorUI["Socratic AI Tutor Drawer"]
        CertModal["Printable Certificate Modal"]
    end

    subgraph Gateway["Application Tier (Node.js & Express)"]
        Middlewares["Security Middlewares<br/>(Helmet, CORS, RateLimiter, CookieParser, CSURF)"]
        AuthMiddleware["JWT Authentication & RBAC Guard"]
        V1Router["V1 API Router (/api/v1)"]
        
        subgraph Services["Core Application Services"]
            CourseSvc["Course & Content Service"]
            EnrollSvc["Enrollment Service"]
            QuizSvc["Authoritative Quiz Engine"]
            CertSvc["Certificate Service & Public Registry"]
            AnalyticsSvc["Database-Backed Analytics Service"]
            AiSvc["AI Gateway & Fallback Controller"]
        end
    end

    subgraph Storage["Data & External Services Tier"]
        MySQL[("MySQL 8.0 Database<br/>Connection Pool")]
        GeminiAPI["Google Gemini 1.5 Flash API<br/>(Pedagogical LLM)"]
    end

    UI --> Gateway
    Gateway --> Middlewares
    Middlewares --> AuthMiddleware
    AuthMiddleware --> V1Router
    V1Router --> Services
    
    CourseSvc --> MySQL
    EnrollSvc --> MySQL
    QuizSvc --> MySQL
    CertSvc --> MySQL
    AnalyticsSvc --> MySQL
    AiSvc --> GeminiAPI
    AiSvc -.->|Quota & Logs| MySQL
```

---

## 2. Database Entity-Relationship Diagram (ERD)

```mermaid
erDiagram
    USERS ||--o{ ENROLLMENTS : "has"
    USERS ||--o{ CERTIFICATES : "earns"
    USERS ||--o{ QUIZ_ATTEMPTS : "submits"
    USERS ||--o{ STUDENT_ACTIVITY_LOGS : "generates"
    USERS ||--o{ AI_USAGE_LOGS : "incurs"
    
    COURSES ||--o{ MODULES : "contains"
    COURSES ||--o{ ENROLLMENTS : "receives"
    COURSES ||--o{ CERTIFICATES : "issues"
    
    MODULES ||--o{ LESSONS : "contains"
    LESSONS ||--o{ QUIZZES : "assesses"
    LESSONS ||--o{ PROGRESS : "tracks"
    
    QUIZZES ||--o{ QUIZ_QUESTIONS : "comprises"
    QUIZZES ||--o{ QUIZ_ATTEMPTS : "records"

    USERS {
        int id PK
        string email UK
        string password_hash
        string full_name
        string role "student | instructor | admin | super_admin"
        string account_status "active | suspended | disabled"
        datetime created_at
    }

    COURSES {
        string id PK
        string code UK
        string title
        string category
        int instructor_id FK
        string status "draft | published | archived"
        int total_modules
        int enrolled_count
    }

    CERTIFICATES {
        int id PK
        int user_id FK
        string course_id FK
        string certificate_code UK
        string student_name
        string course_title
        string instructor_name
        string issuing_organization
        json completion_criteria_met
        datetime issued_at
    }

    QUIZZES {
        int id PK
        int lesson_id FK
        string title
        int passing_score
        datetime created_at
    }

    STUDENT_ACTIVITY_LOGS {
        int id PK
        int user_id FK
        string activity_type
        string description
        json metadata
        datetime created_at
    }
```

---

## 3. Certificate Issuance & Public Verification Flow

```mermaid
sequenceDiagram
    autonumber
    actor Student
    participant UI as Frontend (React)
    participant API as Backend (Express)
    participant DB as MySQL Database
    actor Employer as Public Visitor

    Note over Student,DB: 1. Server-Side Criteria Validation & Claim
    Student->>UI: Clicks "Claim Certificate"
    UI->>API: POST /api/v1/certificates/claim { courseId }
    API->>DB: Query completed lessons & passed quizzes for (user_id, course_id)
    DB-->>API: Return lesson and quiz completion metrics
    alt Criteria Not Met (< 100% lessons OR failed quizzes)
        API-->>UI: 400 Bad Request { code: 'CRITERIA_NOT_MET' }
        UI-->>Student: Display incomplete requirement notification
    else Criteria Fully Met (100% lessons AND passed quizzes)
        API->>API: Generate unique verification code (GLORIA-YYYY-XXXX-XXXX)
        API->>DB: INSERT INTO certificates (...) (enforces UNIQUE uq_user_course_cert)
        API->>DB: INSERT INTO student_activity_logs ('cert_earned')
        DB-->>API: Certificate record persisted
        API-->>UI: 201 Created { Certificate Data }
        UI-->>Student: Opens vector CertificateModal (Print/Save PDF)
    end

    Note over Employer,DB: 2. Public Credential Verification
    Employer->>UI: Visits /verify/GLORIA-2026-X9Y8-Z7W6
    UI->>API: GET /api/v1/certificates/verify/GLORIA-2026-X9Y8-Z7W6
    API->>DB: SELECT snapshot fields FROM certificates WHERE certificate_code = ?
    DB-->>API: Return student_name, course_title, issued_at, criteria
    API-->>UI: 200 OK { isValid: true, maskedData } (No email or user_id)
    UI-->>Employer: Renders Official Authentic Verification Record
```

---

## 4. Client-Side Code Playground Sandbox Isolation

```mermaid
sequenceDiagram
    autonumber
    actor Learner
    participant Editor as Code Editor Tabs (HTML/CSS/JS)
    participant Parent as Gloria Studio SPA Window
    participant Iframe as Sandboxed Preview Frame<br/>(sandbox="allow-scripts allow-modals")

    Learner->>Editor: Types HTML, CSS, and JavaScript
    Learner->>Parent: Clicks "Run Code" (or Ctrl+Enter)
    Parent->>Parent: Assemble combined document (HTML + style tag + script tag)
    Parent->>Iframe: Write document content via srcdoc
    
    Note over Iframe: Code runs in completely isolated execution context:<br/>1. No access to parent window.localStorage or cookies<br/>2. No access to parent DOM<br/>3. Learner code NEVER sent to backend server
    
    Iframe-->>Learner: Real-time visual DOM rendering & execution feedback
```

