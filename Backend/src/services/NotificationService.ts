import axios from 'axios';

class NotificationService {
  
  static async sendAlert(serial: string, type: string, message: string) {
    console.log(`[Notification]  ENVIANDO ALERTA (${type}) para ${serial}: ${message}`);
    
    
    if (process.env.WEBHOOK_URL) {
      try {
        await axios.post(process.env.WEBHOOK_URL, {
          serial,
          type,
          message,
          timestamp: new Date().toISOString()
        });
      } catch (err) {
        console.error(`[Notification] Erro ao enviar para Webhook:`, err);
      }
    }
  }

  
  static async sendRegionalAlert(region: string, offlineCount: number) {
    const msg = `️ [INCIDENTE REGIONAL] ${offlineCount} dispositivos offline na região ${region}`;
    console.log(`[Notification]  ${msg}`);
    
    
  }
}

export default NotificationService;
