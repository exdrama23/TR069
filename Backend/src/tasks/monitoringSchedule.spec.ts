import "reflect-metadata";
import { afterAll, beforeEach, describe, expect, it, jest } from "@jest/globals";
import GenieAcsService from "../integrations/genieacs/genieacs.service";
import type { GenieAcsDevice } from "../modules/cpe/types/genie-acs-device.type";
import { enqueueAllDevicesForMonitoring, monitoringQueue } from "./monitoringSchedule";

describe("monitoringSchedule", () => {
    beforeEach(() => {
        jest.restoreAllMocks();
    });

    afterAll(async () => {
        await monitoringQueue.close();
    });

    it("ignora dispositivos sem IP WAN válido e nunca usa 127.0.0.1", async () => {
        const devices: GenieAcsDevice[] = [
            {
                _id: "dev-no-ip",
                DeviceID: { SerialNumber: "SN-NO-IP" },
            },
            {
                _id: "dev-loopback",
                DeviceID: { SerialNumber: "SN-LOOPBACK" },
                "Device.IP.Interface.1.IPv4Address.1.IPAddress": { _value: "127.0.0.1" },
            },
        ];

        jest.spyOn(GenieAcsService, "getDevices").mockResolvedValue(devices);
        const addBulkSpy = jest.spyOn(monitoringQueue, "addBulk").mockResolvedValue([] as never);

        await enqueueAllDevicesForMonitoring();

        expect(addBulkSpy).not.toHaveBeenCalled();
    });

    it("enfileira dispositivos com IP WAN TR-098 ou TR-181 válido", async () => {
        const devices: GenieAcsDevice[] = [
            {
                _id: "dev-no-ip",
                DeviceID: { SerialNumber: "SN-SKIP" },
            },
            {
                _id: "dev-tr098",
                DeviceID: { SerialNumber: "SN-098" },
                "InternetGatewayDevice.WANDevice.1.WANConnectionDevice.1.WANPPPConnection.1.ExternalIPAddress": {
                    _value: "198.51.100.10",
                },
            },
            {
                _id: "dev-tr181-ppp",
                DeviceID: { SerialNumber: "SN-181-PPP" },
                "Device.PPP.Interface.1.IPCP.LocalIPAddress": { _value: "198.51.100.11" },
            },
            {
                _id: "dev-tr181-ip",
                DeviceID: { SerialNumber: "SN-181-IP" },
                "Device.IP.Interface.1.IPv4Address.1.IPAddress": { _value: "198.51.100.12" },
            },
        ];

        jest.spyOn(GenieAcsService, "getDevices").mockResolvedValue(devices);
        const addBulkSpy = jest.spyOn(monitoringQueue, "addBulk").mockResolvedValue([] as never);

        await enqueueAllDevicesForMonitoring();

        expect(addBulkSpy).toHaveBeenCalledTimes(1);
        const jobs = addBulkSpy.mock.calls[0]?.[0];
        expect(jobs).toHaveLength(3);
        expect(jobs?.map(job => job.data)).toEqual([
            { serialNumber: "SN-098", ipAddress: "198.51.100.10", deviceId: "dev-tr098" },
            { serialNumber: "SN-181-PPP", ipAddress: "198.51.100.11", deviceId: "dev-tr181-ppp" },
            { serialNumber: "SN-181-IP", ipAddress: "198.51.100.12", deviceId: "dev-tr181-ip" },
        ]);
    });
});
