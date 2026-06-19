import Firmware, { IFirmware } from '../../shared/models/Firmware';
import GenieAcsService from '../../integrations/genieacs/genieacs.service';
import logger from '../../core/logger/logger';

export class FirmwareService {
  static async registerFirmware(data: Partial<IFirmware>) {
    const firmware = new Firmware(data);
    await firmware.save();
    return firmware;
  }

  static async getFirmwareById(id: string) {
    return Firmware.findById(id);
  }

  static async validateUpgrade(deviceId: string, firmwareId: string) {
    const firmware = await this.getFirmwareById(firmwareId);
    if (!firmware) throw new Error('Firmware not found');

    const device = await GenieAcsService.getDeviceSummary(deviceId);
    if (!device) throw new Error('Device not found in ACS');

    // Validação de Segurança Anti-Brick
    const deviceVendor = device.DeviceID?.Manufacturer;
    const deviceProductClass = device.DeviceID?.ProductClass;
    
    // Simplificando comparação de vendor (muitas vezes vem como 'ZTE Corporation')
    const isVendorMatch = deviceVendor?.toLowerCase().includes(firmware.vendor.toLowerCase());
    const isProductMatch = deviceProductClass === firmware.productClass;

    if (!isVendorMatch || !isProductMatch) {
      const errorMsg = `Incompatibilidade: Firmware ${firmware.vendor}/${firmware.productClass} vs Dispositivo ${deviceVendor}/${deviceProductClass}`;
      logger.warn({ deviceId, firmwareId, errorMsg }, 'Validation Failed');
      throw new Error(errorMsg);
    }

    return { device, firmware };
  }
}
