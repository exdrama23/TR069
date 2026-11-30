import "reflect-metadata";
import crypto from "crypto";
import { injectable, inject } from "tsyringe";

import User from "../../user/user.model";
import AccessLevel from "../auth.model";
import AuditLog from "../../audit/audit.model";
import logger from "../../../core/logger/logger";
import { AuthError, NotFoundError } from "../../../core/utils/errorClasses";
import {
    createHmacSHA256Hash,
    createHighEntropyString,
    compareRawWithHmacSHA256Hash,
} from "../../../core/utils/crypto.utils";
import { Argon2Provider } from "../providers/argon2.provider";
import { PreCreateUsuarioProvider } from "../providers/pre-create-usuario.provider";
import { READ_ONLY_PERMISSIONS } from "../../../core/middleware/permissions";

export interface MeResult {
    id: unknown;
    name: string;
    email: string;
    accessLevel: unknown;
}

export interface PreRegisterInput {
    name: string;
    email: string;
    password: string;
}

export interface ConfirmCodeResult {
    codigo: string;
    codigoHash: string;
    confirmToken: string;
    confirmTokenHash: string;
}

@injectable()
export class AuthRegistrationService {
    private readonly argon2 = new Argon2Provider();

    constructor(
        @inject(PreCreateUsuarioProvider)
        private readonly preCreateProvider: PreCreateUsuarioProvider,
    ) {}

    /**
     * Nível atribuído a cadastros públicos. Nunca usa o primeiro nível do banco
     * (historicamente o Administrador com `*`) e não aceita `accessLevelId` do
     * cliente — caso contrário, qualquer pessoa se cadastraria como admin.
     */
    private async resolveDefaultAccessLevelId(): Promise<string> {
        const existing = await AccessLevel.findOne({ name: "Operador" });
        if (existing) return String(existing._id);

        try {
            const created = await AccessLevel.create({
                name: "Operador",
                permissions: READ_ONLY_PERMISSIONS,
            });
            return String(created._id);
        } catch {
            // Corrida entre dois cadastros: o índice único de `name` resolve.
            const level = await AccessLevel.findOne({ name: "Operador" });
            if (!level) throw new AuthError("Não foi possível definir o nível de acesso padrão.");
            return String(level._id);
        }
    }

    private async saveAuditLog(action: string, details: string, _userEmail: string, userName: string): Promise<void> {
        await AuditLog.create({
            deviceId: "system",
            serialNumber: "AUTH",
            action,
            details,
            user: _userEmail,
            timestamp: new Date(),
        });
    }

    // Gera código de 8 dígitos, hashes HMAC e token com prefixo CT-.
    generateConfirmCode(): ConfirmCodeResult {
        const codigo = crypto.randomInt(0, 100000000).toString().padStart(8, "0");
        const codigoHash = createHmacSHA256Hash(codigo);
        const confirmToken = `CT-${createHighEntropyString()}`;
        const confirmTokenHash = createHmacSHA256Hash(confirmToken);
        return { codigo, codigoHash, confirmToken, confirmTokenHash };
    }

    async me(userId: string): Promise<MeResult> {
        const user = await User.findById(userId).populate("accessLevelId").select("-password");
        if (!user) throw new NotFoundError("Usuário");
        return {
            id: user._id,
            name: user.name,
            email: user.email,
            accessLevel: user.accessLevelId,
        };
    }

    async preRegister(data: PreRegisterInput, _userAgent = "", _ip = ""): Promise<{ confirmToken: string }> {
        const state = await this.preCreateProvider.verifyState(data.email);
        if (state.emailExists) {
            throw new AuthError("Já existe um cadastro com este email aguardando confirmação.");
        }
        if (state.blockExists) {
            throw new AuthError("Pré-cadastro bloqueado temporariamente. Tente mais tarde.");
        }

        const existingUser = await User.findOne({ email: data.email });
        if (existingUser) {
            throw new AuthError("Já existe um usuário cadastrado com este email.");
        }

        const passwordHash = await this.argon2.hash(data.password);

        const { codigo, codigoHash, confirmToken, confirmTokenHash } = this.generateConfirmCode();

        const saved = await this.preCreateProvider.save({
            usuario: {
                name: data.name,
                email: data.email,
                password: passwordHash,
            },
            confirmTokenHash,
            codigoHash,
        });

        if (!saved) {
            throw new AuthError("Não foi possível processar o pré-cadastro. Tente novamente.");
        }

        logger.info({ email: data.email, codigo: "***" }, "[REGISTER] Código de verificação");

        await this.saveAuditLog(
            "PRE_REGISTER",
            `Pré-cadastro para ${data.email}. Código enviado.`,
            data.email,
            data.name,
        );

        return { confirmToken };
    }

    // Rate-limit 30s com rotação de código/token.
    async resendCode(
        email: string,
        providedConfirmToken: string | undefined,
        _userAgent = "",
        _ip = "",
    ): Promise<{ confirmToken: string }> {
        if (!providedConfirmToken) {
            throw new AuthError("Token de confirmação ausente.");
        }

        const timeout = await this.preCreateProvider.verifyTimeout(email);
        if (timeout > 0) {
            throw new AuthError(`Aguarde ${timeout} segundos para reenviar o código.`);
        }

        const preCreate = await this.preCreateProvider.find(email);
        if (!preCreate) {
            throw new NotFoundError("Pré-cadastro");
        }

        const validConfirmToken = compareRawWithHmacSHA256Hash(providedConfirmToken, preCreate.confirmTokenHash);
        if (!validConfirmToken) {
            throw new AuthError("Token de confirmação inválido.");
        }

        const { codigo, codigoHash, confirmToken, confirmTokenHash } = this.generateConfirmCode();

        const saved = await this.preCreateProvider.save({
            ...preCreate,
            confirmTokenHash,
            codigoHash,
        });

        if (!saved) {
            throw new AuthError("Não foi possível reenviar o código. Tente novamente.");
        }

        logger.info({ email, codigo: "***" }, "[REGISTER] Novo código de verificação");

        return { confirmToken };
    }

    // Bloqueia após 5 tentativas inválidas.
    async confirmRegister(
        email: string,
        codigo: string,
        providedConfirmToken: string | undefined,
        _userAgent = "",
        _ip = "",
    ): Promise<{ id: unknown; name: string; email: string; accessLevel: unknown }> {
        if (!providedConfirmToken) {
            throw new AuthError("Token de confirmação ausente.");
        }

        const preCreate = await this.preCreateProvider.find(email);
        if (!preCreate) {
            throw new NotFoundError("Pré-cadastro");
        }

        const validConfirmToken = compareRawWithHmacSHA256Hash(providedConfirmToken, preCreate.confirmTokenHash);
        if (!validConfirmToken) {
            throw new AuthError("Token de confirmação inválido.");
        }

        const validCode = compareRawWithHmacSHA256Hash(codigo, preCreate.codigoHash);
        if (!validCode) {
            const attempts = await this.preCreateProvider.incrementAttempts(email);
            if (attempts >= 5) {
                await this.preCreateProvider.block(email);
                throw new AuthError("Código errado muitas vezes. Pré-cadastro bloqueado temporariamente.");
            }
            throw new AuthError("Código inválido.");
        }

        const removed = await this.preCreateProvider.delete(email);
        if (removed <= 0) {
            throw new AuthError("Pré-cadastro expirado ou já confirmado.");
        }

        const accessLevelId = await this.resolveDefaultAccessLevelId();

        const newUser = await User.create({
            name: preCreate.usuario.name,
            email: preCreate.usuario.email,
            password: preCreate.usuario.password,
            accessLevelId,
            isActive: true,
            tokenVersion: 1,
            mfa: false,
        });

        await this.saveAuditLog(
            "REGISTER_CONFIRM",
            `Usuário ${newUser.email} cadastrado com sucesso.`,
            newUser.email,
            newUser.name,
        );

        return {
            id: newUser._id,
            name: newUser.name,
            email: newUser.email,
            accessLevel: accessLevelId,
        };
    }
}
