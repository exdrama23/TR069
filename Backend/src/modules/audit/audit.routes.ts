import { Router } from 'express';
import { applyRoute } from '../../core/middleware/applyRoute';
import { asController } from '../../core/middleware/types';
import { AuditController } from './audit.controller';

const router: Router = Router();

applyRoute(router, 'get', '/', asController(AuditController), 'getAll');
applyRoute(router, 'get', '/device/:deviceId', asController(AuditController), 'getByDevice');

export { router as auditRoutes };
export default router;
