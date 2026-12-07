import { UserRole } from '@elearning/shared';

const STUDENT_PREFIXED_SEGMENTS = /^\/(courses|lesson|playground|notifications|profile|verify)(\/|$|\?|#)/;

/**
 * Returns true when navigation should stay scoped inside the `/student/` portal prefix.
 */
export function isStudentPortalContext(
  role?: UserRole | string | null,
  currentPathname?: string
): boolean {
  if (role === UserRole.STUDENT) {
    return true;
  }
  if (!role && currentPathname && currentPathname.startsWith('/student')) {
    return true;
  }
  return false;
}

export function getStudentPrefix(
  role?: UserRole | string | null,
  currentPathname?: string
): string {
  return isStudentPortalContext(role, currentPathname) ? '/student' : '';
}

export function getCoursesCatalogPath(
  role?: UserRole | string | null,
  currentPathname?: string
): string {
  return `${getStudentPrefix(role, currentPathname)}/courses`;
}

export function getCourseDetailPath(
  courseId: string,
  role?: UserRole | string | null,
  currentPathname?: string
): string {
  return `${getStudentPrefix(role, currentPathname)}/courses/${courseId}`;
}

export function getLessonLearnPath(
  lessonId: string,
  courseId?: string | null,
  role?: UserRole | string | null,
  currentPathname?: string,
  search = ''
): string {
  const prefix = getStudentPrefix(role, currentPathname);
  const base = courseId
    ? `${prefix}/courses/${courseId}/learn/${lessonId}`
    : `${prefix}/lesson/${lessonId}`;
  return `${base}${search}`;
}

export function getPlaygroundPath(
  role?: UserRole | string | null,
  currentPathname?: string
): string {
  return `${getStudentPrefix(role, currentPathname)}/playground`;
}

export function getProfilePath(
  role?: UserRole | string | null,
  currentPathname?: string
): string {
  return `${getStudentPrefix(role, currentPathname)}/profile`;
}

export function getNotificationsPath(
  role?: UserRole | string | null,
  currentPathname?: string
): string {
  return `${getStudentPrefix(role, currentPathname)}/notifications`;
}

export function getVerifyCertificatePath(
  code?: string,
  role?: UserRole | string | null,
  currentPathname?: string
): string {
  const prefix = getStudentPrefix(role, currentPathname);
  return code ? `${prefix}/verify/${code}` : `${prefix}/verify`;
}

/**
 * Rewrites legacy unprefixed paths (e.g. from notification actionUrl) to `/student/...` for students.
 */
export function toStudentPortalUrl(
  rawUrl: string,
  role?: UserRole | string | null,
  currentPathname?: string
): string {
  if (!isStudentPortalContext(role, currentPathname) || !rawUrl.startsWith('/')) {
    return rawUrl;
  }
  if (rawUrl === '/dashboard' || rawUrl === '/portal') {
    return '/student/dashboard';
  }
  if (rawUrl.startsWith('/student')) {
    return rawUrl;
  }
  if (STUDENT_PREFIXED_SEGMENTS.test(rawUrl)) {
    return `/student${rawUrl}`;
  }
  return rawUrl;
}

