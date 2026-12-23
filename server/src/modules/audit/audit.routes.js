import { Router } from 'express';
import { authenticate } from '../../middlewares/authenticate.js';
import { authorize } from '../../middlewares/authorize.js';
import { validate } from '../../middlewares/validate.js';
import { ROLES } from '../../utils/constants.js';
import { listAuditLogsQuerySchema } from './audit.validator.js';
import { getAuditLogs } from './audit.controller.js';

const router = Router();

router.use(authenticate, authorize(ROLES.ADMIN));

router.get('/logs', validate({ query: listAuditLogsQuerySchema }), getAuditLogs);

export default router;
