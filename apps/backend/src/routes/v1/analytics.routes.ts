import { Router } from 'express';
import { analyticsController } from '../../controllers/analytics.controller';
import { authenticateToken } from '../../middlewares/auth.middleware';

const analyticsRoutes = Router();

// Require authentication for all analytics queries
analyticsRoutes.use(authenticateToken);

// Student personal analytics
analyticsRoutes.get('/student', (req, res, next) => {
  analyticsController.getStudentAnalytics(req, res, next);
});

// Instructor course analytics (strictly scoped to owned courses)
analyticsRoutes.get('/instructor', (req, res, next) => {
  analyticsController.getInstructorAnalytics(req, res, next);
});

// Administrator platform health & overview telemetry
analyticsRoutes.get('/admin', (req, res, next) => {
  analyticsController.getAdminAnalytics(req, res, next);
});

export default analyticsRoutes;

