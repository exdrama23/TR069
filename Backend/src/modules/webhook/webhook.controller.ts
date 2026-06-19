import { Request, Response } from 'express';
import { z } from 'zod';
import logger from '../../core/logger/logger';

const ixcWebhookSchema = z.object({
  evento: z.string().optional(),
  tipo: z.string().optional(),
  id_contrato: z.string().or(z.number()).optional(),
  id_cliente: z.string().or(z.number()).optional(),
  serial: z.string().optional(),
  mac: z.string().optional(),
}).passthrough();

class WebhookController {
  static async ixcWebhook(req: Request, res: Response) {
    try {
      const parsed = ixcWebhookSchema.safeParse(req.body);
      if (!parsed.success) {
        logger.warn({ errors: parsed.error.issues }, 'IXC Webhook: payload inválido');
        return res.status(400).json({ error: 'Payload inválido' });
      }

      const data = parsed.data;
      logger.info({ evento: data.evento, id_contrato: data.id_contrato }, 'IXC Webhook recebido');

      res.json({ status: 'success', message: 'Webhook received' });
    } catch (error) {
      logger.error({ error }, 'IXC Webhook Error');
      res.status(500).json({ error: 'Internal Server Error' });
    }
  }
}

export default WebhookController;
