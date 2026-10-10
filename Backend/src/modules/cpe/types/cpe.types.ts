export interface ICpe {
    id: string;
    serialNumber: string;
    modelName: string;
    softwareVersion: string;
    status: "Online" | "Offline" | "Warning";
    uptime: number;
    lastInform: string;
    opticalSignal: number;
    ipAddress: string;
    pppoeUser: string;
    macAddress: string;
    cpuUsage: number;
    memUsage: number;
    latency: number;
    packetLoss: number;
    trafficRx: number;
    trafficTx: number;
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
