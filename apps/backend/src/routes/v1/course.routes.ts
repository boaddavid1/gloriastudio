import { Router } from 'express';
import { CourseController } from '../../controllers/course.controller';
import { authenticateToken, optionalAuthenticateToken, requireRole } from '../../middlewares/auth.middleware';
import { UserRole } from '@elearning/shared';

const router = Router();

router.get('/categories', CourseController.listCategories);
router.get('/', optionalAuthenticateToken, CourseController.listCourses);
router.get('/:id', optionalAuthenticateToken, CourseController.getCourseById);

// Course CRUD
router.post(
  '/',
  authenticateToken,
  requireRole(UserRole.INSTRUCTOR, UserRole.ADMIN, UserRole.SUPER_ADMIN),
  CourseController.createCourse
);

router.patch(
  '/:id',
  authenticateToken,
  requireRole(UserRole.INSTRUCTOR, UserRole.ADMIN, UserRole.SUPER_ADMIN),
  CourseController.updateCourse
);

router.delete(
  '/:id',
  authenticateToken,
  requireRole(UserRole.INSTRUCTOR, UserRole.ADMIN, UserRole.SUPER_ADMIN),
  CourseController.deleteCourse
);

// Module CRUD
router.post(
  '/:id/modules',
  authenticateToken,
  requireRole(UserRole.INSTRUCTOR, UserRole.ADMIN, UserRole.SUPER_ADMIN),
  CourseController.addModule
);

router.patch(
  '/:courseId/modules/:moduleId',
  authenticateToken,
  requireRole(UserRole.INSTRUCTOR, UserRole.ADMIN, UserRole.SUPER_ADMIN),
  CourseController.updateModule
);

router.delete(
  '/:courseId/modules/:moduleId',
  authenticateToken,
  requireRole(UserRole.INSTRUCTOR, UserRole.ADMIN, UserRole.SUPER_ADMIN),
  CourseController.deleteModule
);

router.post(
  '/:courseId/modules/:moduleId/generate-quiz',
  authenticateToken,
  requireRole(UserRole.INSTRUCTOR, UserRole.ADMIN, UserRole.SUPER_ADMIN),
  CourseController.generateModuleQuiz
);

export default router;
