import type { Response } from "express";
import { env } from "../../config/env.config";
import { createHighEntropyString } from "./crypto.utils";

const isProduction = env.NODE_ENV === "production";

export function setAccessTokenCookie(accessToken: string, res: Response) {
    res.cookie("accessToken", accessToken, {
        httpOnly: true,
        secure: isProduction,
        sameSite: "lax",
        maxAge: 15 * 60 * 1000,
        path: "/",
    });
}

export function clearAccessTokenCookie(res: Response) {
    res.clearCookie("accessToken", {
        httpOnly: true,
        secure: isProduction,
        sameSite: "lax",
        path: "/",
    });
}

export function setRefreshTokenCookie(refreshToken: string, res: Response, rememberMe = false) {
    res.cookie("refreshToken", refreshToken, {
        httpOnly: true,
        secure: isProduction,
        sameSite: "lax",
        // Path real da API (rotas montadas em /api/auth). Antes era '/auth', o que
        // impedia o cookie de ser enviado para /api/auth/refresh (path-match falha).
        path: "/api/auth",
        maxAge: rememberMe ? 7 * 24 * 60 * 60 * 1000 : 2 * 60 * 60 * 1000,
    });
}

export function clearRefreshTokenCookie(res: Response) {
    res.clearCookie("refreshToken", {
        httpOnly: true,
        secure: isProduction,
        sameSite: "lax",
        path: "/api/auth",
    });
    // Legado: browsers que ainda têm o cookie com path antigo
    res.clearCookie("refreshToken", {
        httpOnly: true,
        secure: isProduction,
        sameSite: "lax",
        path: "/auth",
    });
}

export function setMfaTokenCookie(mfaToken: string, res: Response) {
    res.cookie("mfaToken", mfaToken, {
        httpOnly: true,
        secure: isProduction,
        sameSite: "lax",
        path: "/api/auth",
        maxAge: 10 * 60 * 1000,
    });
}

export function clearMfaTokenCookie(res: Response) {
    res.clearCookie("mfaToken", {
        httpOnly: true,
        secure: isProduction,
        sameSite: "lax",
        path: "/api/auth",
    });
    res.clearCookie("mfaToken", {
        httpOnly: true,
        secure: isProduction,
        sameSite: "lax",
        path: "/auth",
    });
}

export function setConfirmTokenCookie(confirmToken: string, res: Response) {
    res.cookie("confirmToken", confirmToken, {
        httpOnly: true,
        secure: isProduction,
        sameSite: "lax",
        maxAge: 10 * 60 * 1000,
        path: "/api/auth",
    });
}

export function clearConfirmTokenCookie(res: Response) {
    res.clearCookie("confirmToken", {
        httpOnly: true,
        secure: isProduction,
        sameSite: "lax",
        path: "/api/auth",
    });
    res.clearCookie("confirmToken", {
        httpOnly: true,
        secure: isProduction,
        sameSite: "lax",
        path: "/auth/register",
    });
}

export function setGoogleStateCookie(googleState: string, res: Response) {
    res.cookie("googleState", googleState, {
        httpOnly: true,
        secure: isProduction,
        sameSite: "lax",
        maxAge: 10 * 60 * 1000,
        signed: true,
        path: "/api/auth",
    });
}

export function clearGoogleStateCookie(res: Response) {
    res.clearCookie("googleState", {
        httpOnly: true,
        secure: isProduction,
        sameSite: "lax",
        signed: true,
        path: "/api/auth",
    });
    res.clearCookie("googleState", {
        httpOnly: true,
        secure: isProduction,
        sameSite: "lax",
        signed: true,
        path: "/auth/google",
    });
}

export const XSRF_TOKEN_COOKIE = "XSRF-TOKEN";

/**
 * Cookie de CSRF (double-submit). NÃO é httpOnly de propósito: o axios
 * (withCredentials) lê o valor e o ecoa no header X-XSRF-TOKEN.
 */
export function setXsrfTokenCookie(res: Response) {
    res.cookie(XSRF_TOKEN_COOKIE, createHighEntropyString(), {
        httpOnly: false,
        secure: isProduction,
        sameSite: "lax",
        path: "/",
        maxAge: 7 * 24 * 60 * 60 * 1000,
    });
}

export function clearXsrfTokenCookie(res: Response) {
    res.clearCookie(XSRF_TOKEN_COOKIE, {
        httpOnly: false,
        secure: isProduction,
        sameSite: "lax",
        path: "/",
    });
}
