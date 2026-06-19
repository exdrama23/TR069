import { Request, Response } from 'express';
import FileMetadata from '../../shared/models/FileMetadata';
import AuditLog from '../../shared/models/AuditLog';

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
        user: (req as any).user?.email || 'unknown',
        timestamp: new Date(),
      });

      res.status(201).json(file);
    } catch {
      res.status(500).json({ error: 'Failed to register file' });
    }
  }

  public static async list(req: Request, res: Response) {
    try {
      const files = await FileMetadata.find().sort({ createdAt: -1 });
      res.json(files);
    } catch {
      res.status(500).json({ error: 'Failed to fetch files' });
    }
  }

  public static async delete(req: Request, res: Response) {
    try {
      const { id } = req.params;
      await FileMetadata.findByIdAndDelete(id);
      res.status(204).send();
    } catch {
      res.status(500).json({ error: 'Failed to delete file' });
    }
  }
}
