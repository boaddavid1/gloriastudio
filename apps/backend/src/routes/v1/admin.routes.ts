import { Router } from 'express';
import { adminController } from '../../controllers/admin.controller';
import { authenticateToken, requireRole } from '../../middlewares/auth.middleware';
import { UserRole } from '@elearning/shared';

const router = Router();

// Protect entire administrative routing subtree with authentication and admin roles
router.use(authenticateToken);
router.use(requireRole(UserRole.ADMIN, UserRole.SUPER_ADMIN));

// 1. Dashboard Overview
router.get('/stats', (req, res, next) => adminController.getDashboardStats(req, res, next));

// 2. User Management
router.get('/users', (req, res, next) => adminController.getUsers(req, res, next));
router.post('/users', (req, res, next) => adminController.createUser(req, res, next));
router.get('/users/:id', (req, res, next) => adminController.getUserById(req, res, next));
router.put('/users/:id', (req, res, next) => adminController.updateUser(req, res, next));
router.delete('/users/:id', (req, res, next) => adminController.deleteUser(req, res, next));
router.patch('/users/:id/status', (req, res, next) => adminController.updateUserStatus(req, res, next));
router.post('/users/:id/reset-password', (req, res, next) => adminController.resetUserPassword(req, res, next));
router.post('/users/bulk', (req, res, next) => adminController.bulkUpdateUsers(req, res, next));

// 3. Course Management
router.get('/courses', (req, res, next) => adminController.getCourses(req, res, next));
router.post('/courses', (req, res, next) => adminController.createCourse(req, res, next));
router.put('/courses/:id', (req, res, next) => adminController.updateCourse(req, res, next));
router.patch('/courses/:id', (req, res, next) => adminController.updateCourse(req, res, next));
router.patch('/courses/:id/status', (req, res, next) => adminController.updateCourseStatus(req, res, next));
router.delete('/courses/:id', (req, res, next) => adminController.deleteCourse(req, res, next));

// 4. Enrollment Management
router.get('/enrollments', (req, res, next) => adminController.getEnrollments(req, res, next));
router.post('/enrollments', (req, res, next) => adminController.createEnrollment(req, res, next));
router.delete('/enrollments/:id', (req, res, next) => adminController.cancelEnrollment(req, res, next));

// 5. Announcements
router.get('/announcements', (req, res, next) => adminController.getAnnouncements(req, res, next));
router.post('/announcements', (req, res, next) => adminController.createAnnouncement(req, res, next));
router.delete('/announcements/:id', (req, res, next) => adminController.deleteAnnouncement(req, res, next));

// 6. Certificates
router.get('/certificates', (req, res, next) => adminController.getCertificates(req, res, next));
router.post('/certificates/issue', (req, res, next) => adminController.issueCertificate(req, res, next));
router.patch('/certificates/:id/revoke', (req, res, next) => adminController.revokeCertificate(req, res, next));

// 7. Platform Settings & Audit Logs (Elevated Super Admin Only)
router.get('/audit-logs', requireRole(UserRole.SUPER_ADMIN), (req, res, next) => adminController.getAuditLogs(req, res, next));
router.get('/settings', (req, res, next) => adminController.getPlatformSettings(req, res, next));
router.put('/settings', requireRole(UserRole.SUPER_ADMIN), (req, res, next) => adminController.updatePlatformSettings(req, res, next));

// 8. CSV Reports Export
router.get('/export', (req, res, next) => adminController.exportCsv(req, res, next));

export default router;
