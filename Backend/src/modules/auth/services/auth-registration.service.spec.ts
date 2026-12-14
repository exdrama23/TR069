import "reflect-metadata";
import { beforeEach, describe, expect, it, jest } from "@jest/globals";
import { AuthRegistrationService } from "./auth-registration.service";
import { PRE_CREATE_MAX_ATTEMPTS, type PreCreateData, type PreCreateUsuarioProvider } from "../providers/pre-create-usuario.provider";
import type { VerificationEmailProvider } from "../providers/verification-email.provider";
import User from "../../user/user.model";
import AccessLevel from "../auth.model";
import AuditLog from "../../audit/audit.model";
import { AuthError } from "../../../core/utils/errorClasses";

describe("AuthRegistrationService", () => {
    beforeEach(() => {
        jest.restoreAllMocks();
        jest.spyOn(AuditLog, "create").mockResolvedValue([] as never);
    });

    it("envia o código gerado ao provedor de e-mail em preRegister e valida em confirmRegister", async () => {
        let stored: PreCreateData | null = null;
        let sentCode = "";

        const preCreateMock: Partial<PreCreateUsuarioProvider> = {
            verifyState: jest.fn<PreCreateUsuarioProvider["verifyState"]>().mockResolvedValue({
                emailExists: false,
                blockExists: false,
            }),
            save: jest.fn<PreCreateUsuarioProvider["save"]>().mockImplementation(async data => {
                stored = data;
                return true;
            }),
            find: jest.fn<PreCreateUsuarioProvider["find"]>().mockImplementation(async () => stored),
            delete: jest.fn<PreCreateUsuarioProvider["delete"]>().mockResolvedValue(1),
        };

        const emailMock: Partial<VerificationEmailProvider> = {
            sendVerificationCode: jest
                .fn<VerificationEmailProvider["sendVerificationCode"]>()
                .mockImplementation(async payload => {
                    sentCode = payload.codigo;
                }),
        };

        jest.spyOn(User, "findOne").mockResolvedValue(null as never);
        jest.spyOn(AccessLevel, "findOne").mockResolvedValue({ _id: "level-operador" } as never);
        jest.spyOn(User, "create").mockResolvedValue({
            _id: "user-1",
            name: "Novo Operador",
            email: "novo@isp.com",
        } as never);

        const service = new AuthRegistrationService(
            preCreateMock as unknown as PreCreateUsuarioProvider,
            emailMock as unknown as VerificationEmailProvider,
        );

        const { confirmToken } = await service.preRegister({
            name: "Novo Operador",
            email: "novo@isp.com",
            password: "SenhaForte@2026",
        });

        expect(emailMock.sendVerificationCode).toHaveBeenCalledWith({
            to: "novo@isp.com",
            name: "Novo Operador",
            codigo: expect.stringMatching(/^\d{8}$/),
        });
        expect(sentCode).toMatch(/^\d{8}$/);

        const confirmed = await service.confirmRegister("novo@isp.com", sentCode, confirmToken);
        expect(confirmed).toEqual({
            id: "user-1",
            name: "Novo Operador",
            email: "novo@isp.com",
            accessLevel: "level-operador",
        });
    });

    it("rotaciona e envia novo código em resendCode", async () => {
        let stored: PreCreateData | null = null;
        const sentCodes: string[] = [];

        const preCreateMock: Partial<PreCreateUsuarioProvider> = {
            verifyState: jest.fn<PreCreateUsuarioProvider["verifyState"]>().mockResolvedValue({
                emailExists: false,
                blockExists: false,
            }),
            verifyTimeout: jest.fn<PreCreateUsuarioProvider["verifyTimeout"]>().mockResolvedValue(0),
            save: jest.fn<PreCreateUsuarioProvider["save"]>().mockImplementation(async data => {
                stored = data;
                return true;
            }),
            find: jest.fn<PreCreateUsuarioProvider["find"]>().mockImplementation(async () => stored),
        };

        const emailMock: Partial<VerificationEmailProvider> = {
            sendVerificationCode: jest
                .fn<VerificationEmailProvider["sendVerificationCode"]>()
                .mockImplementation(async payload => {
                    sentCodes.push(payload.codigo);
                }),
        };

        jest.spyOn(User, "findOne").mockResolvedValue(null as never);

        const service = new AuthRegistrationService(
            preCreateMock as unknown as PreCreateUsuarioProvider,
            emailMock as unknown as VerificationEmailProvider,
        );

        const first = await service.preRegister({
            name: "Operador",
            email: "resend@isp.com",
            password: "SenhaForte@2026",
        });
        const second = await service.resendCode("resend@isp.com", first.confirmToken);

        expect(second.confirmToken).not.toBe(first.confirmToken);
        expect(sentCodes).toHaveLength(2);
    });

    it("bloqueia pré-cadastro ao atingir PRE_CREATE_MAX_ATTEMPTS tentativas inválidas", async () => {
        let stored: PreCreateData | null = null;
        const block = jest.fn<PreCreateUsuarioProvider["block"]>().mockResolvedValue(undefined);

        const preCreateMock: Partial<PreCreateUsuarioProvider> = {
            verifyState: jest.fn<PreCreateUsuarioProvider["verifyState"]>().mockResolvedValue({
                emailExists: false,
                blockExists: false,
            }),
            save: jest.fn<PreCreateUsuarioProvider["save"]>().mockImplementation(async data => {
                stored = data;
                return true;
            }),
            find: jest.fn<PreCreateUsuarioProvider["find"]>().mockImplementation(async () => stored),
            incrementAttempts: jest
                .fn<PreCreateUsuarioProvider["incrementAttempts"]>()
                .mockResolvedValue(PRE_CREATE_MAX_ATTEMPTS),
            block,
        };

        const emailMock: Partial<VerificationEmailProvider> = {
            sendVerificationCode: jest.fn<VerificationEmailProvider["sendVerificationCode"]>().mockResolvedValue(undefined),
        };

        jest.spyOn(User, "findOne").mockResolvedValue(null as never);

        const service = new AuthRegistrationService(
            preCreateMock as unknown as PreCreateUsuarioProvider,
            emailMock as unknown as VerificationEmailProvider,
        );

        const { confirmToken } = await service.preRegister({
            name: "Operador",
            email: "block@isp.com",
            password: "SenhaForte@2026",
        });

        await expect(service.confirmRegister("block@isp.com", "00000000", confirmToken)).rejects.toThrow(AuthError);
        expect(block).toHaveBeenCalledWith("block@isp.com");
    });
});
