import "reflect-metadata";
import { describe, expect, it } from "@jest/globals";
import express, { type Response } from "express";
import request from "supertest";
import { z } from "zod";
import { asController, type AuthRequest, type AuthUser } from "./types";
import { applyRoute } from "./applyRoute";
import { Auth, RequirePermissions, Validate } from "./routeConfig";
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

const idParamSchema = z.object({
    id: z.string().regex(/^[a-z0-9-]+$/),
});

const payloadBodySchema = z.object({
    name: z.string().trim().min(2),
});

const queryFilterSchema = z.object({
    page: z.coerce.number().int().min(1).default(1),
});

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

    @Auth(false)
    @Validate(idParamSchema, "params")
    @Validate(payloadBodySchema, "body")
    @Validate(queryFilterSchema, "query")
    static async multiValidated(req: AuthRequest, res: Response): Promise<void> {
        res.json({
            params: req.params,
            body: req.body,
            query: req.query,
        });
    }
}

function buildApp() {
    const app = express();
    app.use(express.json());

    app.use((req, _res, next) => {
        const header = req.header("x-test-permissions");
        if (header !== undefined) {
            (req as AuthRequest).user = userWith(
                header
                    .split(",")
                    .map(p => p.trim())
                    .filter(Boolean),
            );
        }
        next();
    });

    const router = express.Router();
    applyRoute(router, "post", "/manage", asController(RbacController), "manage");
    applyRoute(router, "post", "/two", asController(RbacController), "twoPermissions");
    applyRoute(router, "post", "/items/:id", asController(RbacController), "multiValidated");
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

    it("executa múltiplos decorators @Validate na mesma rota sem sobrescrever", async () => {
        const invalidParams = await request(buildApp())
            .post("/items/INVALID_ID")
            .query({ page: "2" })
            .send({ name: "CPE" });
        expect(invalidParams.status).toBe(400);

        const invalidBody = await request(buildApp())
            .post("/items/dev-1")
            .query({ page: "2" })
            .send({ name: "a" });
        expect(invalidBody.status).toBe(400);

        const invalidQuery = await request(buildApp())
            .post("/items/dev-1")
            .query({ page: "0" })
            .send({ name: "CPE" });
        expect(invalidQuery.status).toBe(400);

        const valid = await request(buildApp())
            .post("/items/dev-1")
            .query({ page: "3" })
            .send({ name: "  Roteador  " });
        expect(valid.status).toBe(200);
        expect(valid.body).toEqual({
            params: { id: "dev-1" },
            body: { name: "Roteador" },
            query: { page: 3 },
        });
    });
});
