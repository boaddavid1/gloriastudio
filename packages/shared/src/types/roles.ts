/**
 * User roles and permission matrix for the AI-Assisted E-Learning & Media Studio.
 * Supports Student and Instructor core roles, with Admin added via controlled system permissions.
 */

export const UserRole = {
  SUPER_ADMIN: 'super_admin',
  ADMIN: 'admin',
  INSTRUCTOR: 'instructor',
  STUDENT: 'student',
} as const;

export type UserRole = (typeof UserRole)[keyof typeof UserRole];

export const Permission = {
  // Course / Learning permissions
  COURSE_READ: 'course:read',
  COURSE_ENROLL: 'course:enroll',
  COURSE_CREATE: 'course:create',
  COURSE_UPDATE: 'course:update',
  COURSE_DELETE: 'course:delete',

  // Media Studio permissions
  MEDIA_VIEW: 'media:view',
  MEDIA_CREATE: 'media:create',
  MEDIA_EDIT: 'media:edit',

  // Interactive Code & Practice Lab permissions
  LAB_EXECUTE: 'lab:execute',
  LAB_AUTHOR: 'lab:author',

  // User & Administrative governance permissions
  USER_VIEW: 'user:view',
  USER_MANAGE: 'user:manage',
  ROLE_ASSIGN: 'role:assign',
  SYSTEM_CONFIG: 'system:config',
  AUDIT_READ: 'audit:read',

  // Assessment & Grading permissions
  ASSESSMENT_MANAGE: 'assessment:manage',
  SUBMISSION_GRADE: 'submission:grade',

  // Announcements & Certificates
  ANNOUNCEMENT_MANAGE: 'announcement:manage',
  CERTIFICATE_MANAGE: 'certificate:manage',
} as const;

export type Permission = (typeof Permission)[keyof typeof Permission];

/**
 * Role-to-Permissions assignment matrix.
 * Controls server-side authorisation enforcement.
 */
export const ROLE_PERMISSIONS: Record<UserRole, readonly Permission[]> = {
  [UserRole.STUDENT]: [
    Permission.COURSE_READ,
    Permission.COURSE_ENROLL,
    Permission.MEDIA_VIEW,
    Permission.LAB_EXECUTE,
  ],
  [UserRole.INSTRUCTOR]: [
    Permission.COURSE_READ,
    Permission.COURSE_ENROLL,
    Permission.COURSE_CREATE,
    Permission.COURSE_UPDATE,
    Permission.COURSE_DELETE,
    Permission.MEDIA_VIEW,
    Permission.MEDIA_CREATE,
    Permission.MEDIA_EDIT,
    Permission.LAB_EXECUTE,
    Permission.LAB_AUTHOR,
    Permission.USER_VIEW,
    Permission.ASSESSMENT_MANAGE,
    Permission.SUBMISSION_GRADE,
  ],
  [UserRole.ADMIN]: [
    Permission.COURSE_READ,
    Permission.COURSE_ENROLL,
    Permission.COURSE_CREATE,
    Permission.COURSE_UPDATE,
    Permission.COURSE_DELETE,
    Permission.MEDIA_VIEW,
    Permission.MEDIA_CREATE,
    Permission.MEDIA_EDIT,
    Permission.LAB_EXECUTE,
    Permission.LAB_AUTHOR,
    Permission.USER_VIEW,
    Permission.USER_MANAGE,
    Permission.ROLE_ASSIGN,
    Permission.SYSTEM_CONFIG,
    Permission.AUDIT_READ,
    Permission.ASSESSMENT_MANAGE,
    Permission.SUBMISSION_GRADE,
    Permission.ANNOUNCEMENT_MANAGE,
    Permission.CERTIFICATE_MANAGE,
  ],
  [UserRole.SUPER_ADMIN]: Object.values(Permission),
};

/**
 * Checks whether a given role has the required permission.
 */
export function hasRolePermission(role: UserRole, permission: Permission): boolean {
  const allowed = ROLE_PERMISSIONS[role];
  return allowed ? allowed.includes(permission) : false;
}

