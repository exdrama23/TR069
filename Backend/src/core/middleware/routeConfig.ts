// import type { RequestHandler } from 'express';
import type { ZodTypeAny } from "zod";

export interface RateLimitConfig {
    windowMs: number;
    max: number;
    message?: string;
}

export interface ValidationConfig {
    schema: ZodTypeAny;
    source?: "body" | "query" | "params";
}

export interface RouteConfig {
    auth?: boolean;
    roles?: string[];
    permissions?: string[];
    rateLimit?: RateLimitConfig;
    validation?: ValidationConfig;
    description?: string;
}

const ROUTE_CONFIG_KEY = Symbol("route:config");

export function setRouteConfig(target: object, propertyKey: string, config: RouteConfig): void {
    const existing = (Reflect.getOwnMetadata(ROUTE_CONFIG_KEY, target, propertyKey) as RouteConfig) || {};
    Reflect.defineMetadata(ROUTE_CONFIG_KEY, { ...existing, ...config }, target, propertyKey);
}

export function getRouteConfig(target: object, propertyKey: string): RouteConfig | undefined {
    return Reflect.getOwnMetadata(ROUTE_CONFIG_KEY, target, propertyKey) as RouteConfig | undefined;
}

export function Auth(required = true): MethodDecorator {
    return (target, propertyKey) => {
        setRouteConfig(target as object, propertyKey as string, { auth: required });
    };
}

export function Roles(...roles: string[]): MethodDecorator {
    return (target, propertyKey) => {
        setRouteConfig(target as object, propertyKey as string, { roles });
    };
}

/** Exige que o usuário autenticado tenha TODAS as permissões informadas. */
export function RequirePermissions(...permissions: string[]): MethodDecorator {
    return (target, propertyKey) => {
        setRouteConfig(target as object, propertyKey as string, { permissions });
    };
}

export function RateLimit(config: RateLimitConfig): MethodDecorator {
    return (target, propertyKey) => {
        setRouteConfig(target as object, propertyKey as string, { rateLimit: config });
    };
}

export function Validate(schema: ZodTypeAny, source: "body" | "query" | "params" = "body"): MethodDecorator {
    return (target, propertyKey) => {
        setRouteConfig(target as object, propertyKey as string, { validation: { schema, source } });
    };
}
