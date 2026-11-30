import type { Request, Response } from "express";
import GenieAcsService from "../../integrations/genieacs/genieacs.service";
import { success } from "../../core/utils/response";
import { Auth, RequirePermissions } from "../../core/middleware/routeConfig";
import { PERMISSIONS } from "../../core/middleware/permissions";
import type { GenieAcsDevice } from "../cpe/types/genie-acs-device.type";

export class MapController {
    @Auth()
    @RequirePermissions(PERMISSIONS.MAP_VIEW)
    static async getCpeLocations(req: Request, res: Response) {
        const devices = (await GenieAcsService.getDevices()) as GenieAcsDevice[];

        const locations = devices.map(device => {
            const hash =
                device.DeviceID?.SerialNumber?.split("").reduce(
                    (acc: number, char: string) => acc + char.charCodeAt(0),
                    0,
                ) || 0;
            const lastSeen = device.lastInform ? new Date(device.lastInform).getTime() : 0;

            return {
                id: device._id,
                serialNumber: device.DeviceID?.SerialNumber,
                model: device.DeviceID?.ProductClass,
                status: new Date().getTime() - lastSeen < 300000 ? "Online" : "Offline",
                lat: -23.5505 + (hash % 100) * 0.001,
                lng: -46.6333 + (hash % 80) * 0.001,
            };
        });

        return success(res, locations);
    }
}
