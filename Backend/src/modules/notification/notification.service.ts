import axios from "axios";
import logger from "../../core/logger/logger";

class NotificationService {
    static async sendAlert(serial: string, type: string, message: string) {
        logger.info(`[Notification] ENVIANDO ALERTA (${type}) para ${serial}: ${message}`);

        if (process.env.WEBHOOK_URL) {
            try {
                await axios.post(process.env.WEBHOOK_URL, {
                    serial,
                    type,
                    message,
                    timestamp: new Date().toISOString(),
                });
            } catch (err) {
                logger.error(`[Notification] Erro ao enviar para Webhook: ${err}`);
            }
        }
    }

    static async sendRegionalAlert(region: string, offlineCount: number) {
        const msg = `️ [INCIDENTE REGIONAL] ${offlineCount} dispositivos offline na região ${region}`;
        logger.info(`[Notification] ${msg}`);
    }
}

export default NotificationService;
