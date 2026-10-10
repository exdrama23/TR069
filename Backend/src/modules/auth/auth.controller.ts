import type { Request, Response } from "express";
import { AuthRequest } from "../../core/middleware/types";
import { AuthService } from "./auth.service";
import { success, noContent } from "../../core/utils/response";
import { Auth, RateLimit, Validate } from "../../core/middleware/routeConfig";
import {
    loginSchema,
    registerSchema,
    resendCodeSchema,
    confirmRegisterSchema,
    forgetPasswordSchema,
    resetPasswordSchema,
    removeAccountSchema,
    updateMfaSchema,
    loginMfaSchema,
} from "./dto/auth.schema";
import {
    setAccessTokenCookie,
    setRefreshTokenCookie,
    clearAccessTokenCookie,
    clearRefreshTokenCookie,
    setMfaTokenCookie,
    clearMfaTokenCookie,
    setConfirmTokenCookie,
    clearConfirmTokenCookie,
    setXsrfTokenCookie,
    clearXsrfTokenCookie,
} from "../../core/utils/cookie.util";

function userAgent(req: Request): string {
    const ua = req.headers["user-agent"];
    return Array.isArray(ua) ? (ua[0] ?? "") : (ua ?? "");
}

function clientIp(req: Request): string {
    return req.ip ?? "";
}

export class AuthController {
    @Auth(false)
    @RateLimit({
        windowMs: 15 * 60 * 1000,
        max: 5,
        message: "Muitas tentativas de login. Tente novamente em 15 minutos.",
    })
    @Validate(loginSchema)
    static async login(req: Request, res: Response) {
        const { email, password, lembreMe } = req.body;
        const result = await AuthService.login(email, password, userAgent(req), clientIp(req), lembreMe);

        if (result.mfaRequired && result.accessToken) {
            setMfaTokenCookie(result.accessToken, res);
            return success(res, { mfaRequired: true });
        }

        if (result.accessToken && result.refreshToken) {
            setAccessTokenCookie(result.accessToken, res);
            setRefreshTokenCookie(result.refreshToken, res, lembreMe);
            setXsrfTokenCookie(res);
        }

        return success(res, { user: result.user });
    }

    @Auth(false)
    static async refresh(req: Request, res: Response) {
        const oldRefreshToken = req.cookies?.refreshToken;
        const result = await AuthService.refresh(oldRefreshToken, userAgent(req), clientIp(req));

        setAccessTokenCookie(result.accessToken, res);
        setRefreshTokenCookie(result.refreshToken, res, result.rememberMe);
        setXsrfTokenCookie(res);

        return success(res, { message: "Token renovado com sucesso." });
    }

    @Auth()
    static async logout(req: Request, res: Response) {
        const authReq = req as AuthRequest;
        await AuthService.logout(authReq.user!, userAgent(req), clientIp(req));

        clearAccessTokenCookie(res);
        clearRefreshTokenCookie(res);
        clearXsrfTokenCookie(res);

        return success(res, { message: "Deslogado com sucesso." });
    }

    @Auth()
    static async globalLogout(req: Request, res: Response) {
        const authReq = req as AuthRequest;
        await AuthService.globalLogout(authReq.user!, userAgent(req), clientIp(req));

        clearAccessTokenCookie(res);
        clearRefreshTokenCookie(res);
        clearXsrfTokenCookie(res);

        return success(res, { message: "Logout global realizado." });
    }

    @Auth()
    static async me(req: Request, res: Response) {
        const userId = (req as AuthRequest).user!.sub;
        const result = await AuthService.me(userId);
        return success(res, result);
    }

    @Auth()
    static async findSessions(req: Request, res: Response) {
        const authReq = req as AuthRequest;
        const sessions = await AuthService.findSessions(authReq.user!);
        return success(res, sessions);
    }

    @Auth()
    static async findSessionBySessionId(req: Request, res: Response) {
        const authReq = req as AuthRequest;
        const id = String(req.params.id);
        const session = await AuthService.findSessionBySessionId(id, authReq.user!);
        return success(res, session);
    }

    @Auth()
    static async remoteLogoutBySessionId(req: Request, res: Response) {
        const authReq = req as AuthRequest;
        const id = String(req.params.id);
        await AuthService.remoteLogoutBySessionId(id, authReq.user!, userAgent(req), clientIp(req));
        return noContent(res);
    }

    @Auth(false)
    @Validate(registerSchema)
    static async preRegister(req: Request, res: Response) {
        const { name, email, password, accessLevelId } = req.body;
        const result = await AuthService.preRegister(
            { name, email, password, accessLevelId },
            userAgent(req),
            clientIp(req),
        );

        setConfirmTokenCookie(result.confirmToken, res);

        return success(res, { message: "Código de verificação enviado." });
    }

    @Auth(false)
    @Validate(resendCodeSchema)
    static async resendCode(req: Request, res: Response) {
        const { email } = req.body;
        const confirmTokenCookie = req.cookies?.confirmToken;
        const result = await AuthService.resendCode(email, confirmTokenCookie, userAgent(req), clientIp(req));

        setConfirmTokenCookie(result.confirmToken, res);

        return success(res, { message: "Código reenviado." });
    }

    @Auth(false)
    @Validate(confirmRegisterSchema)
    static async confirmRegister(req: Request, res: Response) {
        const { email, codigo } = req.body;
        const confirmTokenCookie = req.cookies?.confirmToken;
        const result = await AuthService.confirmRegister(
            email,
            codigo,
            confirmTokenCookie,
            userAgent(req),
            clientIp(req),
        );

        clearConfirmTokenCookie(res);

        return success(res, { user: result });
    }

    @Auth(false)
    @Validate(forgetPasswordSchema)
    static async forgetPassword(req: Request, res: Response) {
        const { email } = req.body;
        await AuthService.forgetPassword(email, userAgent(req), clientIp(req));
        return success(res, { message: "Se o email existir, um link de redefinição será enviado." });
    }

    @Auth(false)
    @Validate(resetPasswordSchema)
    static async resetPassword(req: Request, res: Response) {
        const { email, token, novaSenha } = req.body;
        await AuthService.resetPassword(email, token, novaSenha, userAgent(req), clientIp(req));
        return success(res, { message: "Senha redefinida com sucesso." });
    }

    @Auth()
    @Validate(removeAccountSchema)
    static async removeAccount(req: Request, res: Response) {
        const authReq = req as AuthRequest;
        const { senha } = req.body;
        await AuthService.removeAccount(senha, authReq.user!, userAgent(req), clientIp(req));

        clearAccessTokenCookie(res);
        clearRefreshTokenCookie(res);
        clearXsrfTokenCookie(res);

        return success(res, { message: "Conta removida com sucesso." });
    }

    @Auth()
    @Validate(updateMfaSchema)
    static async updateMfa(req: Request, res: Response) {
        const authReq = req as AuthRequest;
        const { ativo } = req.body;
        await AuthService.updateMfa(ativo, authReq.user!, userAgent(req), clientIp(req));
        return success(res, { message: `MFA ${ativo ? "ativado" : "desativado"} com sucesso.` });
    }

    @Auth(false)
    @Validate(loginMfaSchema)
    @RateLimit({
        windowMs: 15 * 60 * 1000,
        max: 5,
        message: "Muitas tentativas de código MFA. Tente novamente em 15 minutos.",
    })
    static async loginMfa(req: Request, res: Response) {
        const { codigo, lembreMe } = req.body;
        const mfaTokenCookie = req.cookies?.mfaToken;
        const result = await AuthService.loginMfa(
            codigo,
            lembreMe ?? false,
            mfaTokenCookie,
            userAgent(req),
            clientIp(req),
        );

        clearMfaTokenCookie(res);
        setAccessTokenCookie(result.accessToken, res);
        setRefreshTokenCookie(result.refreshToken, res, lembreMe);
        setXsrfTokenCookie(res);

        return success(res, { message: "Autenticado com MFA." });
    }
}
