import { Router } from 'express';
import { applyRoute } from '../../core/middleware/applyRoute';
import { asController } from '../../core/middleware/types';
import { BulkActionController } from './bulk-action.controller';

const router: Router = Router();

applyRoute(router, 'post', '/', asController(BulkActionController), 'create');
applyRoute(router, 'get', '/', asController(BulkActionController), 'list');
applyRoute(router, 'delete', '/:id', asController(BulkActionController), 'delete');

export { router as bulkActionRoutes };
export default router;
