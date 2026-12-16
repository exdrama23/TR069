const { detectGateway } = require("./lan-gateway.cjs");

const NBI_URL = process.env.GENIEACS_URL || "http://127.0.0.1:7557";
const POLL_TIMEOUT_MS = Number.parseInt(process.env.REAL_LAN_TIMEOUT_MS || "30000", 10);

function sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}

async function nbi(path, options = {}) {
    const res = await fetch(`${NBI_URL}${path}`, options);
    const text = await res.text();
    if (!res.ok) {
        throw new Error(`NBI ${options.method || "GET"} ${path} -> ${res.status} ${text.slice(0, 200)}`);
    }
    return text ? JSON.parse(text) : null;
}

function parameterRoot(device) {
    if (device["InternetGatewayDevice.IPPingDiagnostics.DiagnosticsState"]) {
        return {
            state: "InternetGatewayDevice.IPPingDiagnostics.DiagnosticsState",
            host: "InternetGatewayDevice.IPPingDiagnostics.Host",
            repetitions: "InternetGatewayDevice.IPPingDiagnostics.NumberOfRepetitions",
            success: "InternetGatewayDevice.IPPingDiagnostics.SuccessCount",
            failure: "InternetGatewayDevice.IPPingDiagnostics.FailureCount",
            avg: "InternetGatewayDevice.IPPingDiagnostics.AverageResponseTime",
        };
    }
    return {
        state: "Device.IP.Diagnostics.IPPing.DiagnosticsState",
        host: "Device.IP.Diagnostics.IPPing.Host",
        repetitions: "Device.IP.Diagnostics.IPPing.NumberOfRepetitions",
        success: "Device.IP.Diagnostics.IPPing.SuccessCount",
        failure: "Device.IP.Diagnostics.IPPing.FailureCount",
        avg: "Device.IP.Diagnostics.IPPing.AverageResponseTime",
    };
}

function valueOf(device, key) {
    const entry = device[key];
    if (!entry) return "";
    return entry._value ?? "";
}

async function runPing(deviceId, params, target) {
    const task = {
        name: "setParameterValues",
        parameterValues: [
            [params.host, target, "xsd:string"],
            [params.repetitions, 2, "xsd:unsignedInt"],
            [params.state, "Requested", "xsd:string"],
        ],
    };
    await nbi(`/devices/${deviceId}/tasks?connection_request`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(task),
    });

    const deadline = Date.now() + POLL_TIMEOUT_MS;
    const query = encodeURIComponent(JSON.stringify({ _id: deviceId }));
    let last = null;
    while (Date.now() < deadline) {
        await sleep(1000);
        const devices = await nbi(`/devices?query=${query}`);
        last = Array.isArray(devices) ? devices[0] : null;
        if (!last) continue;
        const state = valueOf(last, params.state);
        if (state === "Complete" || String(state).startsWith("Error")) {
            return {
                state,
                host: valueOf(last, params.host),
                success: valueOf(last, params.success),
                failure: valueOf(last, params.failure),
                avg: valueOf(last, params.avg),
            };
        }
    }
    return {
        state: last ? valueOf(last, params.state) : "sem device",
        host: last ? valueOf(last, params.host) : target,
        success: "-",
        failure: "-",
        avg: "-",
    };
}

async function main() {
    const gateway = detectGateway();
    const internet = process.env.REAL_LAN_INTERNET || "8.8.8.8";
    if (!gateway) {
        console.error("[real:lan] Nao foi possivel detectar o gateway da rede local. Defina REAL_LAN_GATEWAY.");
        process.exit(1);
    }
    console.log(`[real:lan] Gateway detectado: ${gateway}`);
    const probe1 = await fetch(`${NBI_URL}/__probe?host=${encodeURIComponent(gateway)}`).then(r => r.json()).catch(() => null);
    const probe2 = await fetch(`${NBI_URL}/__probe?host=${encodeURIComponent(internet)}`).then(r => r.json()).catch(() => null);
    console.log(`[real:lan] /__probe ${gateway} -> ${JSON.stringify(probe1)}`);
    console.log(`[real:lan] /__probe ${internet} -> ${JSON.stringify(probe2)}`);

    const devices = await nbi(`/devices?query=${encodeURIComponent("{}")}`);
    const summary = [];
    for (const device of devices) {
        const id = device._id;
        const params = parameterRoot(device);
        for (const target of [gateway, internet]) {
            const result = await runPing(id, params, target);
            const ok = result.state === "Complete" && Number(result.success) > 0;
            summary.push({ id, target, ok, result });
            console.log(
                `[real:lan] ${ok ? "OK " : "FAIL"} ${id} -> ${target} state=${result.state} success=${result.success} failure=${result.failure} avg=${result.avg}ms`,
            );
        }
    }
    const failed = summary.filter(s => !s.ok);
    if (failed.length > 0) {
        console.error(`[real:lan] ${failed.length} diagnostico(s) falharam`);
        process.exit(1);
    }
    console.log(`[real:lan] ${summary.length} diagnosticos reais concluidos com sucesso`);
}

main().catch(error => {
    console.error("[real:lan] Erro:", error.message);
    process.exit(1);
});
