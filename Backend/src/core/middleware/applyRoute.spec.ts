import "reflect-metadata";
import { describe, expect, it } from "@jest/globals";
import express, { type Response } from "express";
import request from "supertest";
import { asController, type AuthRequest, type AuthUser } from "./types";
import { applyRoute } from "./applyRoute";
import { Auth, RequirePermissions } from "./routeConfig";
import { PERMISSIONS } from "./permissions";
import { errorHandler } from "./errorHandler";

function userWith(permissions: string[]): AuthUser {
    return {
        sub: "user-1",
        email: "operador@test.local",
        emailHash: "hash",
        tokenVersion: 1,
        role: "Operador",
        roleId: "role-1",
        permissions,
        sessionId: "session-1",
    };
}

/**
 * Controller falso decorado com o mesmo pipeline dos controllers reais.
 * `@Auth(false)` isola o teste de JWT/CSRF; o usuário é injetado por um
 * middleware anterior para exercitar apenas o RBAC do applyRoute.
 */
class RbacController {
    @Auth(false)
    @RequirePermissions(PERMISSIONS.CPE_MANAGE)
    static async manage(_req: AuthRequest, res: Response): Promise<void> {
        res.json({ ok: true });
    }

    @Auth(false)
    @RequirePermissions(PERMISSIONS.CPE_VIEW, PERMISSIONS.CPE_MANAGE)
    static async twoPermissions(_req: AuthRequest, res: Response): Promise<void> {
        res.json({ ok: true });
    }
}

function buildApp() {
    const app = express();

    app.use((req, _res, next) => {
        const header = req.header("x-test-permissions");
        if (header !== undefined) {
            (req as AuthRequest).user = userWith(header.split(",").map(p => p.trim()).filter(Boolean));
        }
        next();
    });

    const router = express.Router();
    applyRoute(router, "post", "/manage", asController(RbacController), "manage");
    applyRoute(router, "post", "/two", asController(RbacController), "twoPermissions");
    app.use(router);
    app.use(errorHandler);

    return app;
}

describe("applyRoute com RBAC", () => {
    it("permite quando o usuário tem a permissão exigida", async () => {
        const response = await request(buildApp())
            .post("/manage")
            .set("x-test-permissions", PERMISSIONS.CPE_MANAGE);

        expect(response.status).toBe(200);
        expect(response.body).toEqual({ ok: true });
    });

    it("permite com wildcard total", async () => {
        const response = await request(buildApp()).post("/manage").set("x-test-permissions", PERMISSIONS.ALL);

        expect(response.status).toBe(200);
    });

    it("permite com wildcard do recurso", async () => {
        const response = await request(buildApp()).post("/manage").set("x-test-permissions", "cpe:*");

        expect(response.status).toBe(200);
    });

    it("nega com 403 e código FORBIDDEN quando falta a permissão", async () => {
        const response = await request(buildApp())
            .post("/manage")
            .set("x-test-permissions", PERMISSIONS.CPE_VIEW);

        expect(response.status).toBe(403);
        expect(response.body.success).toBe(false);
        expect(response.body.error.code).toBe("FORBIDDEN");
        expect(response.body.message).toBe("Acesso negado");
    });

    it("nega quando não há usuário autenticado", async () => {
        const response = await request(buildApp()).post("/manage");

        expect(response.status).toBe(401);
        expect(response.body.error.code).toBe("AUTH_ERROR");
    });

    it("exige todas as permissões declaradas na rota", async () => {
        const onlyOne = await request(buildApp()).post("/two").set("x-test-permissions", PERMISSIONS.CPE_VIEW);
        expect(onlyOne.status).toBe(403);

        const both = await request(buildApp())
            .post("/two")
            .set("x-test-permissions", `${PERMISSIONS.CPE_VIEW},${PERMISSIONS.CPE_MANAGE}`);
        expect(both.status).toBe(200);
    });
});
