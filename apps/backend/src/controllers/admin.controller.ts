import { Request, Response, NextFunction } from 'express';
import { adminService } from '../services/admin.service';
import { AppError } from '../errors/app-error';
import { UserRole } from '@elearning/shared';

export class AdminController {
  public async getDashboardStats(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const range = (req.query.range as string) || '30d';
      const stats = await adminService.getDashboardStats(range);
      res.status(200).json({ success: true, data: stats });
    } catch (err) {
      next(err);
    }
  }

  public async getUsers(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const result = await adminService.getUsers({
        search: req.query.search as string,
        role: req.query.role as string,
        status: req.query.status as string,
        page: req.query.page ? parseInt(req.query.page as string, 10) : 1,
        limit: req.query.limit ? parseInt(req.query.limit as string, 10) : 15,
        sortBy: req.query.sortBy as string,
        sortOrder: req.query.sortOrder as 'ASC' | 'DESC',
      });
      res.status(200).json({ success: true, data: result.users, pagination: result.pagination });
    } catch (err) {
      next(err);
    }
  }

  public async getUserById(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const id = parseInt(req.params.id, 10);
      const user = await adminService.getUserById(id);
      res.status(200).json({ success: true, data: user });
    } catch (err) {
      next(err);
    }
  }

  public async createUser(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user) throw AppError.unauthorized('Authentication required');
      const { email, fullName, role, password, accountStatus } = req.body;
      if (!email || !fullName || !role) {
        throw AppError.badRequest('Email, Full Name, and Role are mandatory');
      }

      const created = await adminService.createUser(
        { email, fullName, role, password, accountStatus },
        { id: req.user.id, email: req.user.email, role: req.user.role }
      );
      res.status(201).json({ success: true, data: created });
    } catch (err) {
      next(err);
    }
  }

  public async updateUser(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user) throw AppError.unauthorized('Authentication required');
      const id = parseInt(req.params.id, 10);
      const updated = await adminService.updateUser(
        id,
        req.body,
        { id: req.user.id, email: req.user.email, role: req.user.role }
      );
      res.status(200).json({ success: true, data: updated });
    } catch (err) {
      next(err);
    }
  }

  public async deleteUser(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user) throw AppError.unauthorized('Authentication required');
      const id = parseInt(req.params.id, 10);
      if (isNaN(id)) throw AppError.badRequest('Invalid user ID');
      const result = await adminService.deleteUser(
        id,
        { id: req.user.id, email: req.user.email, role: req.user.role }
      );
      res.status(200).json({ success: true, data: result });
    } catch (err) {
      next(err);
    }
  }

  public async updateUserStatus(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user) throw AppError.unauthorized('Authentication required');
      const id = parseInt(req.params.id, 10);
      const { status, reason } = req.body;
      if (!status) throw AppError.badRequest('Status is required');

      const result = await adminService.updateUserStatus(
        id,
        status,
        { id: req.user.id, email: req.user.email, role: req.user.role },
        reason
      );
      res.status(200).json({ success: true, data: result });
    } catch (err) {
      next(err);
    }
  }

  public async resetUserPassword(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user) throw AppError.unauthorized('Authentication required');
      const id = parseInt(req.params.id, 10);
      const result = await adminService.resetUserPassword(
        id,
        { id: req.user.id, email: req.user.email, role: req.user.role }
      );
      res.setHeader('Cache-Control', 'no-store');
      res.status(200).json({ success: true, data: result });
    } catch (err) {
      next(err);
    }
  }

  public async bulkUpdateUsers(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user) throw AppError.unauthorized('Authentication required');
      const { userIds, action } = req.body;
      const result = await adminService.bulkUpdateUsers(
        userIds,
        action,
        { id: req.user.id, email: req.user.email, role: req.user.role }
      );
      res.status(200).json({ success: true, data: result });
    } catch (err) {
      next(err);
    }
  }

  public async getCourses(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const result = await adminService.getCourses({
        search: req.query.search as string,
        status: req.query.status as string,
        category: req.query.category as string,
        page: req.query.page ? parseInt(req.query.page as string, 10) : 1,
        limit: req.query.limit ? parseInt(req.query.limit as string, 10) : 20,
      });
      res.status(200).json({ success: true, data: result.courses, pagination: result.pagination });
    } catch (err) {
      next(err);
    }
  }

  public async createCourse(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user) throw AppError.unauthorized('Authentication required');
      const course = await adminService.createCourse(
        req.body,
        { id: req.user.id, email: req.user.email, role: req.user.role }
      );
      res.status(201).json({ success: true, data: course });
    } catch (err) {
      next(err);
    }
  }

  public async updateCourse(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user) throw AppError.unauthorized('Authentication required');
      const courseId = req.params.id;
      const updated = await adminService.updateCourse(
        courseId,
        req.body,
        { id: req.user.id, email: req.user.email, role: req.user.role }
      );
      res.status(200).json({ success: true, data: updated });
    } catch (err) {
      next(err);
    }
  }

  public async updateCourseStatus(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user) throw AppError.unauthorized('Authentication required');
      const courseId = req.params.id;
      const { status } = req.body;
      const updated = await adminService.updateCourseStatus(
        courseId,
        status,
        { id: req.user.id, email: req.user.email, role: req.user.role }
      );
      res.status(200).json({ success: true, data: updated });
    } catch (err) {
      next(err);
    }
  }

  public async deleteCourse(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user) throw AppError.unauthorized('Authentication required');
      const courseId = req.params.id;
      const result = await adminService.deleteCourse(
        courseId,
        { id: req.user.id, email: req.user.email, role: req.user.role }
      );
      res.status(200).json({ success: true, data: result });
    } catch (err) {
      next(err);
    }
  }

  public async getEnrollments(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const result = await adminService.getEnrollments({
        search: req.query.search as string,
        courseId: req.query.courseId as string,
        status: req.query.status as string,
        page: req.query.page ? parseInt(req.query.page as string, 10) : 1,
        limit: req.query.limit ? parseInt(req.query.limit as string, 10) : 20,
      });
      res.status(200).json({ success: true, data: result.enrollments, pagination: result.pagination });
    } catch (err) {
      next(err);
    }
  }

  public async createEnrollment(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user) throw AppError.unauthorized('Authentication required');
      const { userId, courseId } = req.body;
      const enrollment = await adminService.createEnrollment(
        parseInt(userId, 10),
        courseId,
        { id: req.user.id, email: req.user.email, role: req.user.role }
      );
      res.status(201).json({ success: true, data: enrollment });
    } catch (err) {
      next(err);
    }
  }

  public async cancelEnrollment(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user) throw AppError.unauthorized('Authentication required');
      const enrollmentId = parseInt(req.params.id, 10);
      const result = await adminService.cancelEnrollment(
        enrollmentId,
        { id: req.user.id, email: req.user.email, role: req.user.role }
      );
      res.status(200).json({ success: true, data: result });
    } catch (err) {
      next(err);
    }
  }

  public async getAnnouncements(_req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const list = await adminService.getAnnouncements();
      res.status(200).json({ success: true, data: list });
    } catch (err) {
      next(err);
    }
  }

  public async createAnnouncement(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user) throw AppError.unauthorized('Authentication required');
      const ann = await adminService.createAnnouncement(
        req.body,
        { id: req.user.id, email: req.user.email, role: req.user.role }
      );
      res.status(201).json({ success: true, data: ann });
    } catch (err) {
      next(err);
    }
  }

  public async deleteAnnouncement(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user) throw AppError.unauthorized('Authentication required');
      const id = parseInt(req.params.id, 10);
      const result = await adminService.deleteAnnouncement(
        id,
        { id: req.user.id, email: req.user.email, role: req.user.role }
      );
      res.status(200).json({ success: true, data: result });
    } catch (err) {
      next(err);
    }
  }

  public async getCertificates(_req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const certs = await adminService.getCertificates();
      res.status(200).json({ success: true, data: certs });
    } catch (err) {
      next(err);
    }
  }

  public async issueCertificate(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user) throw AppError.unauthorized('Authentication required');
      const { userId, courseId } = req.body;
      const cert = await adminService.issueCertificate(
        parseInt(userId, 10),
        courseId,
        { id: req.user.id, email: req.user.email, role: req.user.role }
      );
      res.status(201).json({ success: true, data: cert });
    } catch (err) {
      next(err);
    }
  }

  public async revokeCertificate(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user) throw AppError.unauthorized('Authentication required');
      const certId = parseInt(req.params.id, 10);
      const { reason } = req.body;
      const result = await adminService.revokeCertificate(
        certId,
        reason || 'Administrative policy audit revocation',
        { id: req.user.id, email: req.user.email, role: req.user.role }
      );
      res.status(200).json({ success: true, data: result });
    } catch (err) {
      next(err);
    }
  }

  public async getAuditLogs(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const logs = await adminService.getAuditLogs({
        limit: req.query.limit ? parseInt(req.query.limit as string, 10) : 50,
      });
      res.status(200).json({ success: true, data: logs });
    } catch (err) {
      next(err);
    }
  }

  public async getPlatformSettings(_req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const settings = await adminService.getPlatformSettings();
      res.status(200).json({ success: true, data: settings });
    } catch (err) {
      next(err);
    }
  }

  public async updatePlatformSettings(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user) throw AppError.unauthorized('Authentication required');
      const updated = await adminService.updatePlatformSettings(
        req.body,
        { id: req.user.id, email: req.user.email, role: req.user.role }
      );
      res.status(200).json({ success: true, data: updated });
    } catch (err) {
      next(err);
    }
  }

  public async exportCsv(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const type = (req.query.type as 'users' | 'courses' | 'enrollments' | 'analytics') || 'users';
      const csv = await adminService.exportDataToCsv(type);
      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', `attachment; filename="vanguardstudio-${type}-${Date.now()}.csv"`);
      res.status(200).send(csv);
    } catch (err) {
      next(err);
    }
  }
}

export const adminController = new AdminController();
