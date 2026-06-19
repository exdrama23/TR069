import { Request, Response } from 'express';
import { z } from 'zod';
import { ProvisioningService } from '../services/ProvisioningService';
import ProvisioningPreset from '../shared/models/ProvisioningPreset';

const presetSchema = z.object({
  name: z.string().min(3),
  conditions: z.record(z.string(), z.any()),
  configTemplateId: z.string().length(24),
  priority: z.number().default(0),
  enabled: z.boolean().default(true),
});

export class ProvisioningController {
  public static async create(req: Request, res: Response) {
    try {
      const data = presetSchema.parse(req.body);
      const preset = new ProvisioningPreset({
        ...data,
        createdBy: 'admin',
      });
      await preset.save();
      
      // Sincroniza instantaneamente com o GenieACS
      await ProvisioningService.syncWithAcs(preset._id.toString());
      
      res.status(201).json(preset);
    } catch (error: any) {
      res.status(400).json({ error: error.errors || error.message });
    }
  }

  public static async list(req: Request, res: Response) {
    try {
      const presets = await ProvisioningPreset.find().sort({ priority: -1 });
      res.json(presets);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  }

  public static async toggle(req: Request, res: Response) {
    try {
      const { id } = req.params;
      const preset = await ProvisioningPreset.findById(id);
      if (!preset) return res.status(404).json({ error: 'Preset não encontrado' });

      preset.enabled = !preset.enabled;
      await preset.save();

      await ProvisioningService.syncWithAcs(preset._id.toString());
      
      res.json(preset);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  }

  /**
   * Endpoint simulado que o GenieACS chamaria via Webhook no 'Inform'
   */
  public static async handleAcsHook(req: Request, res: Response) {
    const { deviceId, event, serialNumber } = req.body;

    if (event === '0 BOOTSTRAP' || event === '1 BOOT') {
      // Dispara o provisionamento automático
      ProvisioningService.processInitialProvisioning(deviceId, serialNumber)
        .catch(err => console.error('Background Provisioning Error:', err));
    }

    res.status(200).send();
  }
}
