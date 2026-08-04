import { Router } from 'express';
import { applyRoute } from '../../core/middleware/applyRoute';
import { asController } from '../../core/middleware/types';
import { ProfileController } from './profile.controller';

const router: Router = Router();

applyRoute(router, 'post', '/', asController(ProfileController), 'create');
applyRoute(router, 'get', '/', asController(ProfileController), 'list');
applyRoute(router, 'delete', '/:id', asController(ProfileController), 'delete');

export { router as profileRoutes };
export default router;
