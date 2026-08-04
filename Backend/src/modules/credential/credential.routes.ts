import { Router } from 'express';
import { applyRoute } from '../../core/middleware/applyRoute';
import { asController } from '../../core/middleware/types';
import { CredentialController } from './credential.controller';

const router: Router = Router();

applyRoute(router, 'post', '/', asController(CredentialController), 'create');
applyRoute(router, 'get', '/', asController(CredentialController), 'list');
applyRoute(router, 'get', '/:id', asController(CredentialController), 'getById');
applyRoute(router, 'put', '/:id', asController(CredentialController), 'update');
applyRoute(router, 'delete', '/:id', asController(CredentialController), 'delete');

export { router as credentialRoutes };
export default router;
