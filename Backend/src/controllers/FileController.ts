import { Request, Response } from 'express';
import FileMetadata from '../models/FileMetadata';
import AuditLog from '../models/AuditLog';

export class FileController {
  public static async create(req: Request, res: Response) {
    try {
      const file = new FileMetadata(req.body);
      await file.save();
      
      await AuditLog.create({
        deviceId: 'system',
        serialNumber: 'FILE',
        action: 'Upload File Metadata',
        details: `Arquivo "${file.name}" (${file.type}) registrado.`,
        user: 'admin',
        timestamp: new Date(),
      });

      res.status(201).json(file);
    } catch (error) {
      res.status(500).json({ error: 'Failed to register file' });
    }
  }

  public static async list(req: Request, res: Response) {
    try {
      const files = await FileMetadata.find().sort({ createdAt: -1 });
      res.json(files);
    } catch (error) {
      res.status(500).json({ error: 'Failed to fetch files' });
    }
  }

  public static async delete(req: Request, res: Response) {
    try {
      const { id } = req.params;
      await FileMetadata.findByIdAndDelete(id);
      res.status(204).send();
    } catch (error) {
      res.status(500).json({ error: 'Failed to delete file' });
    }
  }
}
