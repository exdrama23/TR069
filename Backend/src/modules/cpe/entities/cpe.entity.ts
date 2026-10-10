export interface CpeEntity {
    id: string;
    serialNumber: string;
    modelName: string;
    productClass: string;
    hardwareVersion: string;
    softwareVersion: string;
    status: "Online" | "Offline" | "Warning" | "Pending";
    ipAddress: string;
    pppoeUser: string;
    macAddress: string;
    uptime: number;
    lastInform: string;
    opticalSignal: number;
    cpuUsage: number;
    memUsage: number;
    latency: number;
    packetLoss: number;
    trafficRx: number;
    trafficTx: number;
    genieAcsId: string | null;
    wifi24: {
        ssid: string;
        channel: number;
        clients: number;
        enabled: boolean;
    };
    wifi5: {
        ssid: string;
        channel: number;
        clients: number;
        enabled: boolean;
    };
}

export type CpeStatus = CpeEntity["status"];

export interface CreateCpeInput {
    serialNumber: string;
    modelName: string;
    ipAddress?: string;
    pppoeUser?: string;
}
