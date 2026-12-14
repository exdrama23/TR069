import "reflect-metadata";
import { beforeEach, describe, expect, it, jest } from "@jest/globals";
import type { Request, Response } from "express";
import { container } from "../../core/di/container";
import { GenieNbiAdapter } from "../../integrations/genieacs/genie-nbi.adapter";
import { DiscoveryService } from "./discovery.service";
import { NotFoundError, ValidationError } from "../../core/utils/errorClasses";

function mockRequest(overrides?: Partial<Request>): Request {
    return { params: {}, query: {}, body: {}, ...overrides } as Request;
}

function mockResponse() {
    const status = jest.fn();
    const json = jest.fn();
    const res = { status, json } as unknown as Response;
    status.mockReturnValue(res);
    json.mockReturnValue(res);
    return { res, status, json };
}

describe("DiscoveryService", () => {
    beforeEach(() => {
        jest.restoreAllMocks();
    });

    it("retorna dados TR-181 com IP LAN, gateway LAN e DNS separados em lista", async () => {
        const adapterMock = {
            getDevices: jest.fn<GenieNbiAdapter["getDevices"]>().mockResolvedValue([
                {
                    _id: "tr181-1",
                    DeviceID: { SerialNumber: "SN181", ProductClass: "AX3000" },
                    "Device.DeviceInfo.SoftwareVersion": { _value: "3.2.1" },
                    "Device.DeviceInfo.UpTime": { _value: 4500 },
                    "Device.Ethernet.Interface.1.MACAddress": { _value: "AA:BB:CC:DD:EE:FF" },
                    "Device.IP.Interface.1.IPv4Address.1.IPAddress": { _value: "192.168.10.1" },
                    "Device.DHCPv4.Server.Pool.1.IPRouters": { _value: "192.168.10.1" },
                    "Device.DHCPv4.Server.Pool.1.SubnetMask": { _value: "255.255.255.0" },
                    "Device.DHCPv4.Server.Pool.1.DNSServers": { _value: "1.1.1.1, 8.8.8.8" },
                    "InternetGatewayDevice.WANDevice.1.WANConnectionDevice.1.WANPPPConnection.1.ExternalIPAddress": {
                        _value: "203.0.113.99",
                    },
                },
            ]),
            getConnectedDevices: jest.fn<GenieNbiAdapter["getConnectedDevices"]>().mockResolvedValue({
                "Device.Hosts.Host": {
                    "1": {
                        HostName: { _value: "Notebook" },
                        IPAddress: { _value: "192.168.10.20" },
                        MACAddress: { _value: "11:22:33:44:55:66" },
                        InterfaceType: { _value: "WiFi" },
                        Active: { _value: true },
                    },
                },
            }),
        };

        jest.spyOn(container, "resolve").mockReturnValue(adapterMock as unknown as GenieNbiAdapter);

        const { res, status, json } = mockResponse();
        await DiscoveryService.getNetworkDevices(mockRequest({ params: { id: "tr181-1" } }), res);

        expect(status).toHaveBeenCalledWith(200);
        expect(json).toHaveBeenCalledWith(
            expect.objectContaining({
                success: true,
                data: expect.objectContaining({
                    serialNumber: "SN181",
                    softwareVersion: "3.2.1",
                    uptime: 4500,
                    localIp: "192.168.10.1",
                    macAddress: "AA:BB:CC:DD:EE:FF",
                    dhcpPool: expect.objectContaining({
                        gateway: "192.168.10.1",
                        dnsServers: ["1.1.1.1", "8.8.8.8"],
                    }),
                    totalHosts: 1,
                }),
            }),
        );
    });

    it("lança ValidationError quando id está vazio e NotFoundError quando CPE não existe", async () => {
        const adapterMock = {
            getDevices: jest.fn<GenieNbiAdapter["getDevices"]>().mockResolvedValue([]),
        };
        jest.spyOn(container, "resolve").mockReturnValue(adapterMock as unknown as GenieNbiAdapter);

        const { res } = mockResponse();
        await expect(DiscoveryService.getNetworkDevices(mockRequest({ params: {} }), res)).rejects.toThrow(
            ValidationError,
        );
        await expect(
            DiscoveryService.getNetworkDevices(mockRequest({ params: { id: "missing" } }), res),
        ).rejects.toThrow(NotFoundError);
    });
});
