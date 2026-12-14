import { describe, expect, it } from "@jest/globals";
import { OpenApiGeneratorV3 } from "@asteasolutions/zod-to-openapi";
import { registry } from "../../core/config/openapi/registry";
import { registerCpeRoutes } from "./cpe.openapi";

describe("CPE OpenAPI", () => {
    it("gera especificação OpenAPI 3.0 válida com os schemas atualizados do módulo CPE", () => {
        registerCpeRoutes();

        const generator = new OpenApiGeneratorV3(registry.definitions);
        const doc = generator.generateDocument({
            openapi: "3.0.0",
            info: { title: "TR069 API", version: "1.0.0" },
        });

        expect(doc.paths["/api/cpes/{id}"]?.put?.requestBody).toBeDefined();
        expect(doc.paths["/api/cpes/{id}/reboot"]?.post?.responses["202"]).toBeDefined();
        expect(doc.paths["/api/cpes/{id}/sync"]?.post?.responses["202"]).toBeDefined();
        expect(doc.paths["/api/cpes/{id}/diagnostics/ping"]?.post?.responses["202"]).toBeDefined();
        expect(doc.paths["/api/cpes/{id}/diagnostics/traceroute"]?.post?.responses["202"]).toBeDefined();
        expect(doc.paths["/api/cpes/schedule"]?.post?.responses["202"]).toBeDefined();
    });
});
