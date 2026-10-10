import { z } from "zod";
import { registry } from "../../core/config/openapi/registry";

export function registerMapRoutes() {
    registry.registerPath({
        method: "get",
        path: "/api/map/cpes",
        summary: "Get CPE locations for map",
        tags: ["Map"],
        security: [{ bearerAuth: [] }],
        responses: {
            200: { description: "CPE geo-coordinates", content: { "application/json": { schema: z.any() } } },
        },
    });
}
