import { Router } from 'express';
import WebhookController from '../controllers/WebhookController';

const router: Router = Router();

router.post('/ixc', WebhookController.ixcWebhook);

export default router;
