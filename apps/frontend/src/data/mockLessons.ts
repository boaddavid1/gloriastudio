import {
  LessonDetail,
  QuizDetail,
  CodeExercise,
  VideoMarker,
  VideoSubtitleTrack,
} from '@elearning/shared';
import { MOCK_COURSES } from './mockCourses';
import { Course, CourseModule } from '../types/course';

export interface LessonContextMatch {
  course: Course;
  module: {
    id: string;
    order: number;
    title: string;
    durationHours?: number;
    description?: string;
    lessons: Array<{
      id: string;
      title: string;
      durationMinutes: number;
      type: string;
    }>;
  };
  moduleIndex: number;
  lesson: {
    id: string;
    title: string;
    durationMinutes: number;
    type: string;
  };
  lessonIndex: number;
}

/**
 * Searches the entire curriculum catalog for the course and module containing the given lesson.
 */
export function findLessonContext(lessonId: string): LessonContextMatch | null {
  if (!lessonId) return null;
  for (const c of MOCK_COURSES) {
    if (!c.modules) continue;
    for (let mIdx = 0; mIdx < c.modules.length; mIdx++) {
      const mod = c.modules[mIdx];
      if (!mod.lessons) continue;
      for (let lIdx = 0; lIdx < mod.lessons.length; lIdx++) {
        const les = mod.lessons[lIdx];
        if (les.id === lessonId) {
          return {
            course: c,
            module: mod,
            moduleIndex: mIdx,
            lesson: les,
            lessonIndex: lIdx,
          };
        }
      }
    }
  }
  return null;
}

export const LESSON_4_2_EXERCISE: CodeExercise = {
  id: 42,
  lessonId: 'les-4-2',
  title: 'Workspace RBAC Policy Simulator',
  instructions:
    'Examine how role bindings are evaluated against resource requests. Change the active role in the simulation or edit the policy definition to test access grants.',
  initialHtml: `<div class="rbac-container">
  <div class="header">
    <div class="badge">IAM ENGINE v2.4</div>
    <h2>Workspace Role Evaluation</h2>
    <p>Simulating access permissions for collaborative team directories.</p>
  </div>

  <div class="control-panel">
    <label for="role-select">Test User Role:</label>
    <select id="role-select">
      <option value="viewer">Viewer (Read-Only)</option>
      <option value="contributor" selected>Contributor / Editor</option>
      <option value="admin">Workspace Admin</option>
      <option value="owner">Workspace Owner</option>
    </select>
  </div>

  <div class="matrix">
    <div class="row">
      <span>Read Documents</span>
      <span id="perm-read" class="tag allow">ALLOW</span>
    </div>
    <div class="row">
      <span>Edit / Comment</span>
      <span id="perm-write" class="tag allow">ALLOW</span>
    </div>
    <div class="row">
      <span>Manage Team Members</span>
      <span id="perm-members" class="tag deny">DENY</span>
    </div>
    <div class="row">
      <span>Delete Workspace / Billing</span>
      <span id="perm-delete" class="tag deny">DENY</span>
    </div>
  </div>

  <div id="log-output" class="console">Policy evaluated: Contributor role has read & write permissions.</div>
</div>`,
  initialCss: `body {
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
  background: #0d1117;
  color: #f0f6fc;
  padding: 20px;
  margin: 0;
}
.rbac-container {
  max-width: 520px;
  margin: 0 auto;
  background: #161b22;
  border: 1px solid #30363d;
  border-radius: 12px;
  padding: 24px;
  box-shadow: 0 8px 24px rgba(0,0,0,0.4);
}
.header .badge {
  display: inline-block;
  font-size: 10px;
  font-weight: 700;
  letter-spacing: 0.08em;
  padding: 3px 8px;
  background: #238636;
  color: #fff;
  border-radius: 999px;
  margin-bottom: 8px;
}
h2 {
  margin: 0 0 6px 0;
  font-size: 18px;
}
p {
  color: #8b949e;
  font-size: 13px;
  margin: 0 0 16px 0;
}
.control-panel {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 12px;
  background: #21262d;
  border-radius: 8px;
  margin-bottom: 16px;
}
label {
  font-size: 13px;
  font-weight: 600;
}
select {
  background: #0d1117;
  color: #f0f6fc;
  border: 1px solid #30363d;
  padding: 6px 10px;
  border-radius: 6px;
  font-size: 13px;
  cursor: pointer;
}
.matrix {
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin-bottom: 16px;
}
.row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 10px 14px;
  background: #0d1117;
  border-radius: 6px;
  border: 1px solid #30363d;
  font-size: 13px;
}
.tag {
  font-size: 11px;
  font-weight: 700;
  padding: 2px 8px;
  border-radius: 4px;
}
.tag.allow {
  background: rgba(35, 134, 54, 0.2);
  color: #3fb950;
  border: 1px solid rgba(63, 185, 80, 0.3);
}
.tag.deny {
  background: rgba(248, 81, 73, 0.15);
  color: #f85149;
  border: 1px solid rgba(248, 81, 73, 0.3);
}
.console {
  font-family: ui-monospace, monospace;
  font-size: 11px;
  color: #58a6ff;
  background: #090d13;
  padding: 10px;
  border-radius: 6px;
  border: 1px dashed #30363d;
}`,
  initialJs: `const roleSelect = document.getElementById('role-select');
const permRead = document.getElementById('perm-read');
const permWrite = document.getElementById('perm-write');
const permMembers = document.getElementById('perm-members');
const permDelete = document.getElementById('perm-delete');
const logOutput = document.getElementById('log-output');

const policies = {
  viewer: { read: true, write: false, members: false, delete: false },
  contributor: { read: true, write: true, members: false, delete: false },
  admin: { read: true, write: true, members: true, delete: false },
  owner: { read: true, write: true, members: true, delete: true }
};

function updatePermissions(role) {
  const p = policies[role];
  const setStatus = (el, allowed) => {
    el.textContent = allowed ? 'ALLOW' : 'DENY';
    el.className = 'tag ' + (allowed ? 'allow' : 'deny');
  };

  setStatus(permRead, p.read);
  setStatus(permWrite, p.write);
  setStatus(permMembers, p.members);
  setStatus(permDelete, p.delete);

  logOutput.textContent = 'Evaluated: "' + role.toUpperCase() + '" access rights updated successfully.';
}

roleSelect.addEventListener('change', (e) => {
  updatePermissions(e.target.value);
});`,
};

export const LESSON_4_2_QUIZ: QuizDetail = {
  id: 42,
  lessonId: 'les-4-2',
  title: 'Roles & Permissions Checkpoint',
  instructions: 'Answer all 3 questions to verify your understanding of cloud workspace security and role hierarchies.',
  passingScore: 70,
  totalQuestions: 3,
  questions: [
    {
      id: 4201,
      quizId: 42,
      questionText: 'What is the primary architectural purpose of Role-Based Access Control (RBAC)?',
      questionType: 'single_choice',
      displayOrder: 1,
      options: [
        { id: 1, questionId: 4201, optionText: 'To decouple access permissions from individual identities by grouping rights into roles', displayOrder: 1 },
        { id: 2, questionId: 4201, optionText: 'To encrypt hard drives whenever documents are saved', displayOrder: 2 },
        { id: 3, questionId: 4201, optionText: 'To ensure all users always have full admin privileges', displayOrder: 3 },
        { id: 4, questionId: 4201, optionText: 'To eliminate network latency during video meetings', displayOrder: 4 },
      ],
    },
    {
      id: 4202,
      quizId: 42,
      questionText: 'According to the Principle of Least Privilege (PoLP), what role should be assigned to an external reviewer who only needs to audit documents?',
      questionType: 'single_choice',
      displayOrder: 2,
      options: [
        { id: 5, questionId: 4202, optionText: 'Workspace Owner with Billing access', displayOrder: 1 },
        { id: 6, questionId: 4202, optionText: 'Viewer (Read-only access)', displayOrder: 2 },
        { id: 7, questionId: 4202, optionText: 'Administrator with member management capabilities', displayOrder: 3 },
        { id: 8, questionId: 4202, optionText: 'Database Root Administrator', displayOrder: 4 },
      ],
    },
    {
      id: 4203,
      quizId: 42,
      questionText: 'When a team member transfers departments or departs the project, what is the recommended procedure?',
      questionType: 'single_choice',
      displayOrder: 3,
      options: [
        { id: 9, questionId: 4203, optionText: 'Immediately revoke role bindings and rotate any sensitive API keys or shared credentials', displayOrder: 1 },
        { id: 10, questionId: 4203, optionText: 'Leave their permissions active indefinitely in case they return', displayOrder: 2 },
        { id: 11, questionId: 4203, optionText: 'Ask them to keep editing shared spreadsheets from home', displayOrder: 3 },
        { id: 12, questionId: 4203, optionText: 'Delete the entire organization workspace', displayOrder: 4 },
      ],
    },
  ],
};

export const LESSON_4_2_MARKERS: VideoMarker[] = [
  {
    id: 1,
    lessonId: 'les-4-2',
    timestampSeconds: 15,
    markerType: 'info',
    title: 'Workspace RBAC Foundations',
    content: 'Role-Based Access Control decouples user identities from direct resource policies.',
    durationSeconds: 8,
  },
  {
    id: 2,
    lessonId: 'les-4-2',
    timestampSeconds: 75,
    markerType: 'checkpoint',
    title: 'Role Hierarchy Matrix',
    content: 'Understanding Owner vs Admin vs Editor vs Viewer hierarchy in shared directories.',
    durationSeconds: 10,
  },
  {
    id: 3,
    lessonId: 'les-4-2',
    timestampSeconds: 160,
    markerType: 'checkpoint',
    title: 'Principle of Least Privilege',
    content: 'Assign the minimal set of privileges required to perform the intended job.',
    durationSeconds: 10,
  },
  {
    id: 4,
    lessonId: 'les-4-2',
    timestampSeconds: 230,
    markerType: 'info',
    title: 'Audit Logging & Deprovisioning',
    content: 'Log every grant, revoke, and permission elevation for enterprise compliance.',
    durationSeconds: 10,
  },
];

export const LESSON_4_2_SUBTITLES: VideoSubtitleTrack[] = [
  {
    id: 1,
    lessonId: 'les-4-2',
    language: 'en',
    label: 'English (US)',
    isDefault: true,
    vttContent: `WEBVTT

1
00:00:01.000 --> 00:00:05.000
Welcome to Module 4: Shared Workspaces.

2
00:00:05.500 --> 00:00:11.000
In this lesson, we master Roles and Permissions across cloud collaboration platforms.

3
00:00:11.500 --> 00:00:18.000
Role-Based Access Control, or RBAC, assigns permissions to roles rather than individuals.

4
00:00:18.500 --> 00:00:26.000
This prevents privilege creep and ensures team members only access what they need.

5
00:00:26.500 --> 00:00:34.000
Always adhere to the Principle of Least Privilege when assigning team permissions.`,
  },
];

/**
 * Returns a high-fidelity LessonDetail for any given lessonId,
 * falling back gracefully to catalog structure when specific fixtures are not hardcoded.
 */
export function getMockLessonDetail(lessonId: string, customCourseId?: string): LessonDetail {
  const match = findLessonContext(lessonId);
  const course = match?.course || MOCK_COURSES[0];
  const mod = match?.module || course?.modules?.[0];
  const lesson = match?.lesson || {
    id: lessonId,
    title: 'Roles and permissions',
    durationMinutes: 5,
    type: 'video',
  };

  const courseId = customCourseId || course?.id || 'course-workspace';
  const courseTitle = course?.title || 'Vanguard Studio Course Workspace';

  // Calculate prev and next lessons in current course syllabus
  let prevId: string | undefined = undefined;
  let nextId: string | undefined = undefined;
  if (course?.modules) {
    const flattened: string[] = [];
    course.modules.forEach((m: CourseModule) =>
      m.lessons?.forEach((l: { id: string }) => flattened.push(l.id))
    );
    const currIdx = flattened.indexOf(lessonId);
    if (currIdx > 0) prevId = flattened[currIdx - 1];
    if (currIdx >= 0 && currIdx < flattened.length - 1) nextId = flattened[currIdx + 1];
  }

  if (lessonId === 'les-4-2') {
    return {
      id: 'les-4-2',
      moduleId: 'mod-4',
      courseId,
      courseTitle,
      moduleTitle: 'Module 4: Shared workspaces',
      lessonOrder: 2,
      title: 'Roles and permissions',
      slug: 'roles-and-permissions',
      description:
        'Master Role-Based Access Control (RBAC), permission inheritance, and the principle of least privilege across enterprise cloud workspaces and team directories.',
      durationMinutes: 5,
      type: 'video',
      videoUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4',
      isPublished: true,
      isCompleted: false,
      previousLessonId: prevId || 'les-4-1',
      nextLessonId: nextId || 'les-4-3',
      exercise: LESSON_4_2_EXERCISE,
      subtitles: LESSON_4_2_SUBTITLES,
      markers: LESSON_4_2_MARKERS,
      content: `## 1. Architectural Foundations of Cloud Workspaces
In cloud-native collaboration systems, workspaces serve as isolation boundaries for team assets, shared documents, code repositories, and communication channels. Effective governance relies on Role-Based Access Control (RBAC), where permissions are linked to defined roles, and individual users are mapped to one or more roles.

### Key Roles Hierarchy
- **Owner**: Full system authority, administrative ownership, billing management, data destruction, and ownership transfer.
- **Administrator**: User provisioning, security policies, group assignments, audit log review, and workspace integration settings.
- **Contributor / Editor**: Creation, modification, deletion, and real-time collaboration on documents, channels, and tickets.
- **Viewer**: Read-only consumption, comment threads, and viewing historical revisions without write or edit capabilities.
- **External Guest**: Strictly scoped, single-resource access without access to general workspace discovery or sensitive directory listings.

## 2. The Principle of Least Privilege (PoLP)
Every identity (human or automated service principal) must be granted the minimum necessary permissions to perform their specific duties. Over-provisioning access ("granting everyone Admin because it's easier") is the leading cause of accidental deletion and unauthorized data exposure.

## 3. Inheritance & Scoped Overrides
Permissions set at the root workspace cascade down through folders, channels, and sub-projects by default. When sensitive projects require restricted visibility:
1. Break inheritance explicitly on the sensitive sub-directory.
2. Define a whitelist role binding restricted to authorized members only.
3. Enforce multi-factor authentication (MFA) for write operations.

## 4. Offboarding and Audit Log Monitoring
Whenever an employee changes roles or departs:
- Immediately revoke organization credentials via single sign-on (SSO).
- Reassign active file ownership to department leads.
- Inspect the cloud audit log for anomalous mass-download or export events.`,
    };
  }

  // Generic fallback for any other lesson id
  return {
    id: lesson.id,
    moduleId: mod?.id || 'mod-1',
    courseId,
    courseTitle,
    moduleTitle: mod?.title || 'Course Module',
    lessonOrder: (match?.lessonIndex || 0) + 1,
    title: lesson.title,
    slug: lesson.id,
    description: `Interactive lesson focusing on ${lesson.title}. Explore key architectural patterns, video explanations, hands-on exercises, and self-assessments.`,
    durationMinutes: lesson.durationMinutes || 10,
    type: (lesson.type as any) || 'video',
    videoUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4',
    isPublished: true,
    isCompleted: false,
    previousLessonId: prevId,
    nextLessonId: nextId,
    exercise: LESSON_4_2_EXERCISE,
    subtitles: LESSON_4_2_SUBTITLES,
    markers: LESSON_4_2_MARKERS,
    content: `## Lesson Overview: ${lesson.title}
This lesson provides hands-on guidance and foundational principles in cloud engineering and collaborative systems. Follow along with the video, complete the interactive checkpoint questions, and practice in the live sandbox lab.`,
  };
}

