import type { Request, Response } from "express";
import axios from "axios";
import mongoose from "mongoose";
import { env } from "../../config/env.config";
import { success } from "../../core/utils/response";
import { Auth } from "../../core/middleware/routeConfig";
import { getCacheClient } from "../../shared/cache/index";
import { metricsPool as pool } from "../../infra/database/pg";

const CHECK_TIMEOUT_MS = 3000;

export interface DependencyCheck {
    name: string;
    status: "Conectado" | "Desconectado";
    latencyMs: number | null;
}

async function withTimeout<T>(promise: Promise<T>, ms = CHECK_TIMEOUT_MS): Promise<T> {
    let timer: ReturnType<typeof setTimeout>;
    try {
        return await Promise.race([
            promise,
            new Promise<never>((_, reject) => {
                timer = setTimeout(() => reject(new Error("timeout")), ms);
            }),
        ]);
    } finally {
        clearTimeout(timer!);
    }
}

async function checkHttp(name: string, url: string): Promise<DependencyCheck> {
    const start = Date.now();
    try {
        // Qualquer resposta HTTP < 500 = serviço no ar (404 em raiz conta).
        await withTimeout(axios.get(url, { timeout: CHECK_TIMEOUT_MS, validateStatus: () => true }));
        return { name, status: "Conectado", latencyMs: Date.now() - start };
    } catch {
        return { name, status: "Desconectado", latencyMs: null };
    }
}

async function checkMongo(): Promise<DependencyCheck> {
    const start = Date.now();
    try {
        if (mongoose.connection.readyState !== 1) throw new Error("disconnected");
        await withTimeout(mongoose.connection.db!.admin().ping());
        return { name: "MongoDB", status: "Conectado", latencyMs: Date.now() - start };
    } catch {
        return { name: "MongoDB", status: "Desconectado", latencyMs: null };
    }
}

async function checkRedis(): Promise<DependencyCheck> {
    const start = Date.now();
    try {
        await withTimeout(getCacheClient().ping());
        return { name: "Redis", status: "Conectado", latencyMs: Date.now() - start };
    } catch {
        return { name: "Redis", status: "Desconectado", latencyMs: null };
    }
}

async function checkTimescale(): Promise<DependencyCheck> {
    const start = Date.now();
    try {
        await withTimeout(pool.query("SELECT 1"));
        return { name: "TimescaleDB", status: "Conectado", latencyMs: Date.now() - start };
    } catch {
        return { name: "TimescaleDB", status: "Desconectado", latencyMs: null };
    }
}

export class StatusController {
    // Público de propósito: status page acessível sem login.
    @Auth(false)
    static async getStatus(_req: Request, res: Response) {
        const checks = await Promise.all([
            checkMongo(),
            checkRedis(),
            checkTimescale(),
            checkHttp("GenieACS", env.GENIEACS_URL),
            checkHttp("IXC Soft", env.IXC_URL),
        ]);

        const down = checks.filter(c => c.status === "Desconectado").length;
        return success(res, {
            status: down === 0 ? "operational" : "degraded",
            timestamp: new Date().toISOString(),
            checks,
        });
    }
}
