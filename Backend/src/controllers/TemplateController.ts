import { Request, Response } from 'express';
import MessageTemplate from '../models/MessageTemplate';

export class TemplateController {
  public static async create(req: Request, res: Response): Promise<void> {
    try {
      const newTemplate = new MessageTemplate(req.body);
      const saved = await newTemplate.save();
      res.status(201).json(saved);
    } catch (error) {
      res.status(500).json({ error: error instanceof Error ? error.message : 'Unknown error' });
    }
  }

  public static async list(req: Request, res: Response): Promise<void> {
    try {
      const templates = await MessageTemplate.find().sort({ createdAt: -1 });
      res.json(templates);
    } catch (error) {
      res.status(500).json({ error: error instanceof Error ? error.message : 'Unknown error' });
    }
  }

  public static async delete(req: Request, res: Response): Promise<void> {
    try {
      await MessageTemplate.findByIdAndDelete(req.params.id);
      res.status(204).send();
    } catch (error) {
      res.status(500).json({ error: 'Erro ao deletar' });
    }
  }
}
