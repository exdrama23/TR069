import Firmware, { IFirmware } from "./firmware.model";
import GenieAcsService from "../../integrations/genieacs/genieacs.service";
import AuditLog from "../audit/audit.model";
import logger from "../../core/logger/logger";
import { NotFoundError, ValidationError } from "../../core/utils/errorClasses";

export interface FirmwareIdentity {
    vendor: string;
    productClass: string;
}

export interface DeviceIdentity {
    vendor?: string | null;
    productClass?: string | null;
}

export class FirmwareService {
    static isCompatible(firmware: FirmwareIdentity, device: DeviceIdentity): boolean {
        const vendorMatch = device.vendor?.toLowerCase().includes(firmware.vendor.toLowerCase()) ?? false;
        return vendorMatch && device.productClass === firmware.productClass;
    }

    static async registerFirmware(data: Partial<IFirmware>) {
        const firmware = new Firmware(data);
        await firmware.save();
        return firmware;
    }

    static async getFirmwareById(id: string) {
        const firmware = await Firmware.findById(id);
        if (!firmware) throw new NotFoundError("Firmware");
        return firmware;
    }

    static async list() {
        return Firmware.find().sort({ createdAt: -1 });
    }

    static async uploadMetadata(
        vendor: string,
        productClass: string,
        hardwareVersion: string,
        softwareVersion: string,
        md5Checksum: string,
        file: Express.Multer.File,
        uploadedBy: string,
    ) {
        const firmware = await Firmware.create({
            vendor,
            productClass,
            hardwareVersion,
            softwareVersion,
            md5Checksum,
            fileUrl: file.path,
            fileName: file.filename,
            fileSize: file.size,
            uploadedBy,
        });

        await AuditLog.create({
            deviceId: "system",
            serialNumber: "FW-UPLOAD",
            action: "Firmware Uploaded",
            details: `Novo firmware registrado: ${String(firmware._id)}. Vendor: ${vendor}, Versão: ${softwareVersion}`,
            user: uploadedBy,
            timestamp: new Date(),
        });

        return firmware;
    }

    static async validateUpgrade(deviceId: string, firmwareId: string) {
        const firmware = await Firmware.findById(firmwareId);
        if (!firmware) throw new NotFoundError("Firmware");

        const device = await GenieAcsService.getDeviceSummary(deviceId);
        if (!device) throw new NotFoundError("Dispositivo no ACS");

        const deviceVendor = device.DeviceID?.Manufacturer;
        const deviceProductClass = device.DeviceID?.ProductClass;

        if (
            !FirmwareService.isCompatible(
                { vendor: firmware.vendor, productClass: firmware.productClass },
                { vendor: deviceVendor, productClass: deviceProductClass },
            )
        ) {
            const errorMsg = `Incompatibilidade: Firmware ${firmware.vendor}/${firmware.productClass} vs Dispositivo ${deviceVendor}/${deviceProductClass}`;
            logger.warn({ deviceId, firmwareId, errorMsg }, "Validation Failed");
            throw new ValidationError(errorMsg);
        }

        return { device, firmware };
    }
}
