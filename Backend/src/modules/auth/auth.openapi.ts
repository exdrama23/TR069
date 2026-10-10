import { z } from "zod";
import { registry } from "../../core/config/openapi/registry";
import { ErrorResponse } from "../../core/config/openapi/components";
import { loginSchema } from "./dto/auth.schema";

export function registerAuthRoutes() {
    registry.registerPath({
        method: "post",
        path: "/api/auth/login",
        summary: "Authenticate user",
        tags: ["Auth"],
        request: {
            body: { content: { "application/json": { schema: loginSchema } } },
        },
        responses: {
            200: {
                description: "Login successful",
                content: {
                    "application/json": {
                        schema: z.object({ token: z.string(), user: z.any() }),
                    },
                },
            },
            401: {
                description: "Invalid credentials",
                content: { "application/json": { schema: ErrorResponse } },
            },
        },
    });

    registry.registerPath({
        method: "get",
        path: "/api/auth/me",
        summary: "Get current user profile",
        tags: ["Auth"],
        security: [{ bearerAuth: [] }],
        responses: {
            200: {
                description: "Current user data",
                content: {
                    "application/json": {
                        schema: z.object({ user: z.any() }),
                    },
                },
            },
            401: {
                description: "Unauthorized",
                content: { "application/json": { schema: ErrorResponse } },
            },
        },
    });
}
