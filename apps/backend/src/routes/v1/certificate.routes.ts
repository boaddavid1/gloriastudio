import { Router } from 'express';
import { certificateController } from '../../controllers/certificate.controller';
import { authenticate } from '../../middlewares/auth.middleware';

const certificateRoutes = Router();

// Public certificate verification endpoint (no login required)
certificateRoutes.get('/verify/:code', (req, res, next) => {
  certificateController.verifyCertificate(req, res, next);
});

// Authenticated student certificate endpoints
certificateRoutes.use(authenticate);

certificateRoutes.post('/claim', (req, res, next) => {
  certificateController.claimCertificate(req, res, next);
});

certificateRoutes.get('/my', (req, res, next) => {
  certificateController.getMyCertificates(req, res, next);
});

certificateRoutes.get('/:id', (req, res, next) => {
  certificateController.getCertificate(req, res, next);
});

export default certificateRoutes;

