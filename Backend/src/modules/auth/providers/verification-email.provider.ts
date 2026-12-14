import axios from "axios";
import { injectable } from "tsyringe";
import { env } from "../../../config/env.config";
import logger from "../../../core/logger/logger";
import { AppError } from "../../../core/utils/errorClasses";

export interface VerificationEmailPayload {
    to: string;
    name: string;
    codigo: string;
}

@injectable()
export class VerificationEmailProvider {
    async sendVerificationCode(payload: VerificationEmailPayload): Promise<void> {
        const { to, name, codigo } = payload;

        if (!env.RESEND_API_KEY) {
            if (env.NODE_ENV === "production") {
                throw new AppError("Serviço de envio de e-mail não configurado.", 503, "EMAIL_NOT_CONFIGURED");
            }
            logger.warn({ email: to }, "[REGISTER] RESEND_API_KEY não configurada; envio externo ignorado fora de produção");
            return;
        }

        await axios.post(
            "https://api.resend.com/emails",
            {
                from: "TR-069 <noreply@tr069.local>",
                to: [to],
                subject: "Código de verificação de cadastro",
                text: `Olá ${name}, seu código de verificação é: ${codigo}`,
            },
            {
                headers: {
                    Authorization: `Bearer ${env.RESEND_API_KEY}`,
                    "Content-Type": "application/json",
                },
                timeout: 5000,
            },
        );
    }
}
