import { Request, Response, NextFunction } from 'express';
import { courseService } from '../services/course.service';
import { aiQuizService } from '../services/ai-quiz.service';
import {
  CourseFilterQuerySchema,
  CreateCourseRequestSchema,
  UpdateCourseRequestSchema,
  CreateModuleRequestSchema,
  UpdateModuleRequestSchema,
  GenerateAiQuizRequestSchema,
} from '@elearning/shared';
import { AppError } from '../errors/app-error';

export class CourseController {
  public static async listCategories(_req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const categories = await courseService.getCategories();
      res.status(200).json({
        success: true,
        data: categories,
        meta: { timestamp: new Date().toISOString() },
      });
    } catch (err) {
      next(err);
    }
  }

  public static async listCourses(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const filter = await CourseFilterQuerySchema.parseAsync(req.query);
      const result: any = await courseService.listCourses(filter, req.user?.role, req.user?.id);
      const items = Array.isArray(result) ? result : (result?.items ?? []);
      const pagination = Array.isArray(result)
        ? { page: 1, limit: items.length, total: items.length, totalPages: 1 }
        : (result?.pagination ?? { page: 1, limit: items.length, total: items.length, totalPages: 1 });

      res.status(200).json({
        success: true,
        data: items,
        pagination,
        meta: {
          count: items.length,
          timestamp: new Date().toISOString(),
        },
      });
    } catch (err) {
      next(err);
    }
  }

  public static async getCourseById(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;
      if (!id) {
        throw AppError.badRequest('Course ID or slug parameter is required');
      }

      const course = await courseService.getCourseById(id, req.user?.role, req.user?.id);

      res.status(200).json({
        success: true,
        data: course,
        meta: { timestamp: new Date().toISOString() },
      });
    } catch (err) {
      next(err);
    }
  }

  public static async createCourse(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user) {
        throw AppError.unauthorized('Authentication required');
      }

      const validated = await CreateCourseRequestSchema.parseAsync(req.body);
      const course = await courseService.createCourse(validated, {
        id: req.user.id,
        name: req.user.fullName || 'Instructor',
      });

      res.status(201).json({
        success: true,
        data: course,
        meta: { timestamp: new Date().toISOString() },
      });
    } catch (err) {
      next(err);
    }
  }

  public static async updateCourse(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user) {
        throw AppError.unauthorized('Authentication required');
      }

      const { id } = req.params;
      const validated = await UpdateCourseRequestSchema.parseAsync(req.body);
      const course = await courseService.updateCourse(id, validated, req.user.role, req.user.id);

      res.status(200).json({
        success: true,
        data: course,
        meta: { timestamp: new Date().toISOString() },
      });
    } catch (err) {
      next(err);
    }
  }

  public static async addModule(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user) {
        throw AppError.unauthorized('Authentication required');
      }

      const { id } = req.params;
      const validated = await CreateModuleRequestSchema.parseAsync(req.body);
      const course = await courseService.addModuleToCourse(id, validated, req.user.id, req.user.role);

      res.status(201).json({
        success: true,
        data: course,
        meta: { timestamp: new Date().toISOString() },
      });
    } catch (err) {
      next(err);
    }
  }

  public static async generateModuleQuiz(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user) {
        throw AppError.unauthorized('Authentication required');
      }

      const { courseId, moduleId } = req.params;
      const validated = await GenerateAiQuizRequestSchema.parseAsync(req.body || {});
      const quiz = await aiQuizService.generateModuleQuiz(courseId, moduleId, {
        isFinalModule: validated.isFinalModule,
        questionCount: validated.questionCount,
        instructorId: req.user.id,
        userRole: req.user.role,
      });

      res.status(201).json({
        success: true,
        data: quiz,
        meta: { timestamp: new Date().toISOString() },
      });
    } catch (err) {
      next(err);
    }
  }

  public static async deleteCourse(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user) {
        throw AppError.unauthorized('Authentication required');
      }

      const { id } = req.params;
      const result = await courseService.deleteCourse(id, req.user.role, req.user.id);

      res.status(200).json({
        success: true,
        message: 'Course deleted successfully',
        data: result,
        meta: { timestamp: new Date().toISOString() },
      });
    } catch (err) {
      next(err);
    }
  }

  public static async updateModule(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user) {
        throw AppError.unauthorized('Authentication required');
      }

      const { courseId, moduleId } = req.params;
      const validated = await UpdateModuleRequestSchema.parseAsync(req.body);
      const course = await courseService.updateModule(courseId, moduleId, validated, req.user.id, req.user.role);

      res.status(200).json({
        success: true,
        data: course,
        meta: { timestamp: new Date().toISOString() },
      });
    } catch (err) {
      next(err);
    }
  }

  public static async deleteModule(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user) {
        throw AppError.unauthorized('Authentication required');
      }

      const { courseId, moduleId } = req.params;
      const result = await courseService.deleteModule(courseId, moduleId, req.user.id, req.user.role);

      res.status(200).json({
        success: true,
        message: 'Module deleted successfully',
        data: result,
        meta: { timestamp: new Date().toISOString() },
      });
    } catch (err) {
      next(err);
    }
  }
}
