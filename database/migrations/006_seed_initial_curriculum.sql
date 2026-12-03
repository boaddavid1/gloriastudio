-- Migration: 006_seed_initial_curriculum.sql
-- Description: Seeds initial demonstration users (instructor & student) and validated curriculum tracks.

-- Seed Users (passwords: InstructorPass123!, StudentPass123!, AdminPass123!)
INSERT IGNORE INTO users (id, email, password_hash, full_name, role, account_status) VALUES
(1, 'instructor@gloriastudio.org', '$2a$10$fGRrR0v/sTjc9zyJyTd7XOBOj1xjyd92fstBezqCOyCzax10DpUZ.', 'Kofi Mensah', 'instructor', 'active'),
(2, 'amara@student.org', '$2a$10$gR5sWt1EE0n83hj.7ZJ7QuzSOcWhyNEjJmQ50z.4jUCDd0bHHdSYm', 'Amara Okafor', 'student', 'active'),
(3, 'admin@gloriastudio.org', '$2a$10$fGRrR0v/sTjc9zyJyTd7XOBOj1xjyd92fstBezqCOyCzax10DpUZ.', 'System Administrator', 'admin', 'active');

-- Seed Courses
INSERT IGNORE INTO courses (
  id, code, title, tagline, category, level, duration_hours, weekly_commitment_hours, total_modules, rating, review_count, enrolled_count, instructor_name, instructor_title, instructor_org, instructor_bio, overview, learning_outcomes, prerequisites, banner_gradient, featured, status
) VALUES
(
  'fullstack-cloud-systems',
  'SWE-301',
  'Full-Stack Systems & Resilient Web Engineering',
  'Architect high-throughput, offline-tolerant web applications for African connectivity ecosystems.',
  'Software Engineering',
  'Intermediate',
  64,
  8,
  6,
  4.92,
  148,
  680,
  'Kofi Mensah',
  'Principal Distributed Systems Architect',
  'Lagos Tech Hub',
  'Over 12 years designing payment rails and low-bandwidth synchronization protocols.',
  'Engineered specifically for developers building mission-critical services in regions where network bandwidth fluctuates. You will build production-grade web systems utilizing TypeScript, Express, MySQL connection pools, Redis caching strategies, and service worker background synchronization.',
  '["Design normalized relational schemas in MySQL with strict transaction isolation and prepared statements","Implement defensive RESTful API architectures with Zod schema validation and centralized telemetry","Deploy offline-first Progressive Web App synchronization engines using IndexedDB and Workbox","Profile database query execution plans, indexes, and connection pool saturation under simulated concurrent load"]',
  '["Intermediate proficiency in JavaScript or TypeScript","Fundamental understanding of HTTP protocols and relational database concepts","Familiarity with Git branching and terminal environments"]',
  'from-blue-900 via-surface-900 to-indigo-950',
  TRUE,
  'published'
),
(
  'applied-ai-african-languages',
  'AI-204',
  'Applied Natural Language Processing for African Languages',
  'Train and fine-tune transformer models for multilingual speech, sentiment, and translation across regional dialects.',
  'Applied AI & Data',
  'Advanced',
  54,
  9,
  5,
  4.88,
  92,
  410,
  'Amina Diop',
  'Senior Computational Linguist & AI Researcher',
  'Dakar AI Research Collective',
  'Specialist in low-resource language modeling and speech corpus curation.',
  'Most mainstream AI tools underperform on indigenous African languages. This rigorous course guides you through curating clean speech and text datasets, tokenization strategies for morphologically rich tongues (e.g. Swahili, Wolof, Yoruba), and deploying quantized edge models that operate within bandwidth constraints.',
  '["Build specialized subword tokenizers optimized for agglutinative African languages","Fine-tune small language models (SLMs) using parameter-efficient fine-tuning (PEFT/LoRA)","Evaluate model hallucination rates and dialectal bias across regional demographic groups","Export and serve quantized ONNX models on local edge servers without continuous cloud latency"]',
  '["Solid command of Python and NumPy/PyTorch fundamentals","Understanding of gradient descent, neural network layers, and linear algebra"]',
  'from-purple-950 via-surface-900 to-indigo-950',
  TRUE,
  'published'
),
(
  'digital-storytelling-media-lab',
  'MED-102',
  'Interactive Digital Storytelling & Audio-Visual Production',
  'Master documentary editing, web-native interactive video branching, and acoustic design for creators.',
  'Media & Production',
  'Beginner',
  42,
  6,
  4,
  4.95,
  210,
  940,
  'Nnedi Okonkwo',
  'Creative Director & Documentary Filmmaker',
  'Pan-African Vanguard Studio',
  'Award-winning narrative creator whose investigative cultural shorts have screened internationally.',
  'Transform raw footage into gripping educational and cultural media. Discover how to record broadcast-clarity audio in noisy environments, compose narrative video arcs, and export optimized HLS/DASH media streams tailored for mobile-first consumption across the continent.',
  '["Master field audio capture, noise gating, and dialogue equalization using open tools","Structure engaging short-form and long-form visual narratives with rhythmic pacing","Encode multi-bitrate video streams supporting adaptive mobile networks without buffering","Design interactive decision-tree branching videos using HTML5 video and media events"]',
  '["Access to a computer capable of basic video playback and editing","A smartphone or dedicated camera for capturing practice footage"]',
  'from-amber-950 via-surface-900 to-slate-900',
  TRUE,
  'published'
),
(
  'secure-api-enterprise-identity',
  'SEC-401',
  'Enterprise Identity Architecture & Defensive Security',
  'Implement zero-trust authentication, token rotation, RBAC matrices, and threat modeling.',
  'Cloud & Security',
  'Advanced',
  58,
  8,
  5,
  4.89,
  77,
  320,
  'Tariq Al-Mansoor',
  'Principal Security Operations Lead',
  'Nairobi Cyber Defense Forum',
  'Threat modeling expert who conducts penetration testing and vulnerability assessments for financial switches.',
  'Move beyond simple password hashing. Dive deep into OAuth 2.1, asymmetric signing with RS256, cryptographically safe token renewal, distributed session revocation, and automated OWASP vulnerability scanning in CI pipelines.',
  '["Enforce server-side authorization matrices resistant to privilege escalation attacks","Implement asymmetric JSON Web Token rotation with cryptographic replay defense","Harden Express middleware against timing attacks, header injection, and CSRF vulnerabilities","Audit dependencies and establish automated provenance checks in software build steps"]',
  '["Strong proficiency with Node.js and TypeScript server architecture","Understanding of asymmetric cryptography and public-key infrastructure"]',
  'from-emerald-950 via-surface-900 to-slate-950',
  FALSE,
  'published'
),
(
  'modern-frontend-design-systems',
  'DEV-101',
  'Modern Frontend Architecture & Accessible UI Systems',
  'Build resilient, keyboard-navigable, mobile-first design systems with React 18 and Tailwind CSS.',
  'Software Engineering',
  'Beginner',
  48,
  6,
  4,
  4.96,
  310,
  1420,
  'Kofi Mensah',
  'Principal Distributed Systems Architect',
  'Lagos Tech Hub',
  'Pioneer of high-performance mobile-first interfaces and design tokens.',
  'Learn how elite engineering teams construct bulletproof UI design systems. Emphasizes WCAG 2.2 AA accessibility, semantic HTML5 landmarks, responsive viewport containment, and component-driven architecture without CSS bloat.',
  '["Build fully keyboard-navigable accessible dialogs, dropdowns, and form controls","Manage complex client-side state without redundant rerenders using React hooks","Enforce strict design token consistency using Tailwind theme extensions","Write automated component tests with Vitest and Testing Library"]',
  '["Basic HTML, CSS, and modern JavaScript syntax"]',
  'from-cyan-950 via-surface-900 to-indigo-950',
  FALSE,
  'published'
);

-- Seed Initial Modules for SWE-301
INSERT IGNORE INTO course_modules (id, course_id, module_order, title, duration_hours, description, lab_project) VALUES
('mod-1', 'fullstack-cloud-systems', 1, 'Monorepo Architecture & TypeScript Strictness', 10, 'Establishing shared contracts, boundary isolation, and build pipelines.', 'Deploy a multi-tier workspace with zero circular dependencies.'),
('mod-2', 'fullstack-cloud-systems', 2, 'Relational Database Integrity & Migration Engines', 12, 'Writing non-destructive SQL migrations, indexing strategies, and connection pool tuning.', 'Construct a transactional migration executor with version table validation.'),
('mod-3', 'fullstack-cloud-systems', 3, 'API Resilience, Rate-Limiting & Structured Logging', 11, 'Production logging standards, request tracing, and backoff mechanisms.', 'Handle network drops with exponential backoff.');

-- Seed Lessons for SWE-301 Module 1 & 2
INSERT IGNORE INTO course_lessons (id, module_id, lesson_order, title, duration_minutes, type) VALUES
('les-1-1', 'mod-1', 1, 'Monorepo Workspaces & Tooling Hygiene', 45, 'video'),
('les-1-2', 'mod-1', 2, 'Shared Schema Design with Zod', 60, 'reading'),
('les-1-3', 'mod-1', 3, 'Hands-on Lab: Setting Up Strict Contract Boundaries', 120, 'lab'),
('les-2-1', 'mod-2', 1, 'Connection Pooling & Deadlock Avoidance in MySQL', 50, 'video'),
('les-2-2', 'mod-2', 2, 'Parameterized Prepared Statements vs Injection Vectors', 40, 'reading'),
('les-2-3', 'mod-2', 3, 'Interactive Lab: Building an Automated Migration Runner', 150, 'lab');

-- Seed Initial Enrollment for Student (Amara -> SWE-301)
INSERT IGNORE INTO enrollments (user_id, course_id, progress_percentage, status) VALUES
(2, 'fullstack-cloud-systems', 45, 'active'),
(2, 'digital-storytelling-media-lab', 20, 'active');

