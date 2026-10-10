import { Router } from "express";
import { applyRoute } from "../../core/middleware/applyRoute";
import { asController } from "../../core/middleware/types";
import { AuthController } from "./auth.controller";

const router: Router = Router();

applyRoute(router, "post", "/login", asController(AuthController), "login");
applyRoute(router, "post", "/refresh", asController(AuthController), "refresh");
applyRoute(router, "post", "/logout", asController(AuthController), "logout");
applyRoute(router, "post", "/logout/global", asController(AuthController), "globalLogout");
applyRoute(router, "get", "/me", asController(AuthController), "me");
applyRoute(router, "get", "/sessions", asController(AuthController), "findSessions");
applyRoute(router, "get", "/sessions/:id", asController(AuthController), "findSessionBySessionId");
applyRoute(router, "delete", "/sessions/:id", asController(AuthController), "remoteLogoutBySessionId");
applyRoute(router, "post", "/register", asController(AuthController), "preRegister");
applyRoute(router, "post", "/register/resend", asController(AuthController), "resendCode");
applyRoute(router, "post", "/register/confirm", asController(AuthController), "confirmRegister");
applyRoute(router, "post", "/password/forget", asController(AuthController), "forgetPassword");
applyRoute(router, "post", "/password/reset", asController(AuthController), "resetPassword");
applyRoute(router, "delete", "/account", asController(AuthController), "removeAccount");
applyRoute(router, "put", "/mfa", asController(AuthController), "updateMfa");
applyRoute(router, "post", "/mfa/verify", asController(AuthController), "loginMfa");

export { router as authRoutes };
export default router;
