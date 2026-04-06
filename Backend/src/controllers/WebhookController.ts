import { Request, Response } from 'express';

class WebhookController {
  static async ixcWebhook(req: Request, res: Response) {
    try {
      const data = req.body;
      console.log('Received IXC Webhook:', data);
      
      
      res.json({ status: 'success', message: 'Webhook received' });
    } catch (error) {
      console.error('Webhook Error:', error);
      res.status(500).json({ error: 'Internal Server Error' });
    }
  }
}

export default WebhookController;
