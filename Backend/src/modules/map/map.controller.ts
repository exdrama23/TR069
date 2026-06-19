import { Request, Response } from 'express';
import GenieAcsService from '../../integrations/genieacs/genieacs.service';

export class MapController {
  public static async getCpeLocations(req: Request, res: Response) {
    try {
      const devices = await GenieAcsService.getDevices();
      
      const locations = devices.map((device: any) => {
        // Simulação de coordenadas baseadas no Serial Number para visualização no mapa
        // Em produção, isso viria de metadados do CRM/ERP ou GPS do dispositivo
        const hash = device.DeviceID?.SerialNumber?.split('').reduce((acc: number, char: string) => acc + char.charCodeAt(0), 0) || 0;
        
        return {
          id: device._id,
          serialNumber: device.DeviceID?.SerialNumber,
          model: device.DeviceID?.ProductClass,
          status: (new Date().getTime() - new Date(device.lastInform).getTime()) < 300000 ? 'Online' : 'Offline',
          lat: -23.5505 + (hash % 100) * 0.001,
          lng: -46.6333 + (hash % 80) * 0.001,
        };
      });

      res.json(locations);
    } catch {
      res.status(500).json({ error: 'Failed to fetch map data' });
    }
  }
}
