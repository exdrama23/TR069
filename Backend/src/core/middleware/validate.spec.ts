import { describe, expect, it } from "@jest/globals";
import express from "express";
import request from "supertest";
import { z } from "zod";
import { validate, validatePaginatedQuery, validateParams } from "./validate";

describe("validate middleware no Express 5", () => {
    it("valida e transforma query sem erro de propriedade somente leitura", async () => {
        const app = express();
        const querySchema = z.object({
            page: z.coerce.number().int().min(1).default(1),
            limit: z.coerce.number().int().min(1).max(100).default(20),
            status: z.enum(["Online", "Offline"]).optional(),
        });

        app.get("/devices", validatePaginatedQuery(querySchema), (req, res) => {
            res.json(req.query);
        });

        const ok = await request(app).get("/devices").query({ page: "2", limit: "50", status: "Online" });
        expect(ok.status).toBe(200);
        expect(ok.body).toEqual({ page: 2, limit: 50, status: "Online" });

        const bad = await request(app).get("/devices").query({ page: "0" });
        expect(bad.status).toBe(400);
        expect(bad.body.success).toBe(false);
        expect(bad.body.error.code).toBe("VALIDATION_ERROR");
    });

    it("valida params e body corretamente", async () => {
        const app = express();
        app.use(express.json());

        const paramsSchema = z.object({ id: z.string().min(3) });
        const bodySchema = z.object({ host: z.string().trim().min(1) });

        app.post("/devices/:id/ping", validateParams(paramsSchema), validate(bodySchema, "body"), (req, res) => {
            res.json({ id: req.params.id, host: req.body.host });
        });

        const ok = await request(app).post("/devices/cpe-1/ping").send({ host: "  8.8.8.8  " });
        expect(ok.status).toBe(200);
        expect(ok.body).toEqual({ id: "cpe-1", host: "8.8.8.8" });

        const badParams = await request(app).post("/devices/ab/ping").send({ host: "8.8.8.8" });
        expect(badParams.status).toBe(400);

        const badBody = await request(app).post("/devices/cpe-1/ping").send({ host: "   " });
        expect(badBody.status).toBe(400);
    });
});
