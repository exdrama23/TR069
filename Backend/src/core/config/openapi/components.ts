import { z } from "zod";
import { registry } from "./registry";
import { cpeModelSchema } from "../../../modules/cpe/dto/cpe-model.schema";
import { auditLogModelSchema } from "../../../modules/audit/dto/audit-log.schema";
import { paginationSchema } from "../../../shared/schemas/shared/pagination.schema";

export const ErrorResponse = z.object({ error: z.string() });
export const SuccessMessage = z.object({ status: z.string() });

registry.register("Cpe", cpeModelSchema);
registry.register("AuditLog", auditLogModelSchema);
registry.register("Pagination", paginationSchema);

registry.registerComponent("securitySchemes", "bearerAuth", {
    type: "http",
    scheme: "bearer",
    bearerFormat: "JWT",
});

registry.registerPath({
    method: "get",
    path: "/health",
    summary: "Health check",
    tags: ["Health"],
    responses: {
        200: {
            description: "Server health status",
            content: {
                "application/json": {
                    schema: z.object({ status: z.string(), timestamp: z.string() }),
                },
            },
        },
    },
});
