import "reflect-metadata";
import type { Request, Response } from "express";
import mongoose from "mongoose";
import { container } from "../../core/di/container";
import { GenieNbiAdapter } from "../../integrations/genieacs/genie-nbi.adapter";
import { CpeRepository } from "./cpe.repository";
import { qs } from "../../core/utils/query";
import { success } from "../../core/utils/response";
import { NotFoundError, ValidationError } from "../../core/utils/errorClasses";
import { Auth, RequirePermissions } from "../../core/middleware/routeConfig";
import { PERMISSIONS } from "../../core/middleware/permissions";

export class LocationService {
    @Auth()
    @RequirePermissions(PERMISSIONS.CPE_VIEW)
    static async getDeviceLocation(req: Request, res: Response) {
        const id = qs(req.params.id);
        if (!id) throw new ValidationError("ID do dispositivo é obrigatório");

        const genieAdapter = container.resolve(GenieNbiAdapter);
        const cpeRepo = container.resolve(CpeRepository);

        const devices = await genieAdapter.getDevices({ _id: id });
        if (!devices || devices.length === 0) {
            throw new NotFoundError("Dispositivo");
        }
        const device = devices[0]!;
        const serialNumber = device.DeviceID?.SerialNumber || id;
        const ipAddress =
            device["InternetGatewayDevice.WANDevice.1.WANConnectionDevice.1.WANPPPConnection.1.ExternalIPAddress"]
                ?._value ??
            device["Device.PPP.Interface.1.IPCP.LocalIPAddress"]?._value ??
            device["Device.IP.Interface.1.IPv4Address.1.IPAddress"]?._value ??
            null;

        const query: Record<string, unknown>[] = [{ serialNumber }, { genieAcsId: id }];
        if (mongoose.isValidObjectId(id)) {
            query.push({ _id: id });
        }

        const cpeRecord = await cpeRepo.findOne({ $or: query });

        if (cpeRecord?.latitude != null && cpeRecord?.longitude != null) {
            return success(res, {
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

        throw new NotFoundError("Localização do dispositivo");
    }
}
