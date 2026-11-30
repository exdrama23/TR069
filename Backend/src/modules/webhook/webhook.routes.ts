import { Router, Request, Response, NextFunction } from "express";
import rateLimit from "express-rate-limit";
import { WebhookController } from "./webhook.controller";
import { asyncHandler } from "../../core/middleware/asyncHandler";
import { isValidWebhookSecret } from "../../core/middleware/webhookSecret";

const webhookLimiter = rateLimit({
    windowMs: 1 * 60 * 1000,
    max: 30,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: "Muitas requisições ao webhook." },
});

const router: Router = Router();

const validateIxcWebhook = (req: Request, res: Response, next: NextFunction) => {
    const secret = req.headers["x-ixc-webhook-secret"] || req.headers["authorization"];
    if (!isValidWebhookSecret(secret)) {
        return res.status(401).json({ error: "Assinatura inválida" });
    }
    next();
};

router.post("/ixc", webhookLimiter, validateIxcWebhook, asyncHandler(WebhookController.ixcWebhook));

export { router as webhookRoutes };
export default router;
