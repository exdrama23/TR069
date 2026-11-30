import { Router, Request, Response, NextFunction } from "express";
import { applyRoute } from "../../core/middleware/applyRoute";
import { asController } from "../../core/middleware/types";
import { ProvisioningController } from "./provisioning.controller";
import { asyncHandler } from "../../core/middleware/asyncHandler";
import { isValidWebhookSecret } from "../../core/middleware/webhookSecret";

const router: Router = Router();

// Middleware de validacao do webhook secret para o hook de provisioning
const validateProvisioningHook = (req: Request, res: Response, next: NextFunction) => {
    const secret = req.headers["x-webhook-secret"] || req.headers["authorization"];
    if (!isValidWebhookSecret(secret)) {
        return res.status(401).json({ error: "Webhook secret inválido" });
    }
    next();
};

// Hook endpoint - valida via webhook secret (GenieACS/IXC enviam via header)
router.post("/hook", validateProvisioningHook, asyncHandler(ProvisioningController.handleAcsHook));

applyRoute(router, "get", "/", asController(ProvisioningController), "list");
applyRoute(router, "post", "/", asController(ProvisioningController), "create");
applyRoute(router, "patch", "/:id/toggle", asController(ProvisioningController), "toggle");
applyRoute(router, "delete", "/:id", asController(ProvisioningController), "delete");

export { router as provisioningRoutes };
export default router;
