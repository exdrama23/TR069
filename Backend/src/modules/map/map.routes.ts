import { Router } from 'express';
import { applyRoute } from '../../core/middleware/applyRoute';
import { asController } from '../../core/middleware/types';
import { MapController } from './map.controller';

const router: Router = Router();

applyRoute(router, 'get', '/cpes', asController(MapController), 'getCpeLocations');

export { router as mapRoutes };
export default router;
