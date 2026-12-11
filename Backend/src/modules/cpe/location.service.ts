import "reflect-metadata";
import type { Request, Response } from "express";
import GenieAcsService from "../../integrations/genieacs/genieacs.service";
import Cpe from "./models/cpe.model";
import { qs } from "../../core/utils/query";
import mongoose from "mongoose";
import { Auth, RequirePermissions } from "../../core/middleware/routeConfig";
import { PERMISSIONS } from "../../core/middleware/permissions";

export class LocationService {
    @Auth()
    @RequirePermissions(PERMISSIONS.CPE_VIEW)
    static async getDeviceLocation(req: Request, res: Response) {
        const id = qs(req.params.id);
        if (!id) return res.status(400).json({ error: "ID do dispositivo é obrigatório" });

        const devices = await GenieAcsService.getDevices({ _id: id });
        if (!devices || devices.length === 0) {
            return res.status(404).json({ error: "Dispositivo não encontrado" });
        }
        const device = devices[0]!;
        const serialNumber = device.DeviceID?.SerialNumber || id;
        const ipAddress =
            device["InternetGatewayDevice.WANDevice.1.WANConnectionDevice.1.WANPPPConnection.1.ExternalIPAddress"]
                ?._value ?? null;

        const query: Record<string, unknown>[] = [{ serialNumber }, { genieAcsId: id }];
        if (mongoose.isValidObjectId(id)) {
            query.push({ _id: id });
        }

        const cpeRecord = await Cpe.findOne({ $or: query });

        if (cpeRecord?.latitude != null && cpeRecord?.longitude != null) {
            return res.json({
                serialNumber: cpeRecord.serialNumber,
                latitude: cpeRecord.latitude,
                longitude: cpeRecord.longitude,
                address: cpeRecord.address,
                city: cpeRecord.city,
                state: cpeRecord.state,
                ipAddress,
                source: "database",
            });
        }

        return res.status(404).json({
            error: "Localização não cadastrada para este dispositivo",
            serialNumber,
            ipAddress,
        });
    }
}
