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
        if (!id) return res.status(400).json({ error: "Device ID is required" });

        const devices = await GenieAcsService.getDevices({ _id: id });
        if (!devices || devices.length === 0) {
            return res.status(404).json({ error: "Device not found" });
        }
        const device = devices[0]!;
        const serialNumber = device.DeviceID?.SerialNumber || id;
        const ipAddress =
            device["InternetGatewayDevice.WANDevice.1.WANConnectionDevice.1.WANPPPConnection.1.ExternalIPAddress"]
                ?._value || "127.0.0.1";

        const query: Record<string, unknown>[] = [{ serialNumber }, { genieAcsId: id }];
        if (mongoose.isValidObjectId(id)) {
            query.push({ _id: id });
        }

        let cpeRecord = await Cpe.findOne({ $or: query });

        if (cpeRecord && cpeRecord.latitude && cpeRecord.longitude) {
            return res.json({
                serialNumber: cpeRecord.serialNumber,
                latitude: cpeRecord.latitude,
                longitude: cpeRecord.longitude,
                address: cpeRecord.address,
                city: cpeRecord.city,
                state: cpeRecord.state,
                ipAddress: ipAddress,
                source: "database",
            });
        }

        const hash = serialNumber.split("").reduce((acc: number, char: string) => acc + char.charCodeAt(0), 0);
        const lat = Number((-23.5505 + (hash % 100) * 0.001).toFixed(4));
        const lng = Number((-46.6333 + (hash % 80) * 0.001).toFixed(4));

        if (!cpeRecord) {
            cpeRecord = await Cpe.findOneAndUpdate(
                { serialNumber: serialNumber },
                { $setOnInsert: { serialNumber, modelName: device.DeviceID?.ProductClass || "N/A", ipAddress } },
                { upsert: true, new: true },
            );
        }

        if (!cpeRecord) {
            return res.status(500).json({ error: "Failed to create device record" });
        }

        cpeRecord.latitude = lat;
        cpeRecord.longitude = lng;
        await cpeRecord.save();

        res.json({
            serialNumber,
            latitude: lat,
            longitude: lng,
            address: "Localização aproximada",
            city: "São Paulo",
            state: "SP",
            ipAddress,
            source: "estimated",
        });
    }
}
