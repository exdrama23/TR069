const { execSync, spawnSync } = require("child_process");

function listCandidates() {
    const candidates = [];
    try {
        if (process.platform === "win32") {
            const script =
                "$c = Get-NetIPConfiguration | Where-Object { $_.IPv4DefaultGateway -ne $null -and $_.IPv4Address.IPAddress -notlike '169.254.*' }; " +
                "$c | ForEach-Object { $m = (Get-NetIPInterface -InterfaceIndex $_.InterfaceIndex -AddressFamily IPv4).InterfaceMetric; \"{0}|{1}\" -f $m, $_.IPv4DefaultGateway.NextHop }";
            const execRes = spawnSync("powershell", ["-NoProfile", "-Command", script], {
                encoding: "utf8",
                timeout: 15000,
            });
            const out = execRes.stdout || "";
            const rows = out
                .split(/\r?\n/)
                .map(line => line.trim())
                .filter(Boolean)
                .map(line => {
                    const [metricRaw, gateway] = line.split("|");
                    return { metric: Number.parseInt(metricRaw, 10) || 9999, gateway: (gateway || "").trim() };
                })
                .filter(row => row.gateway)
                .sort((a, b) => a.metric - b.metric);
            for (const row of rows) candidates.push(row.gateway);
        } else if (process.platform === "darwin") {
            const out = execSync("route -n get default | grep gateway", { encoding: "utf8" });
            const m = out.match(/gateway:\s*(\S+)/);
            if (m) candidates.push(m[1]);
        } else {
            const out = execSync("ip route show default", { encoding: "utf8" });
            for (const line of out.split(/\r?\n/)) {
                const m = line.match(/default via (\S+)/);
                if (m && !candidates.includes(m[1])) candidates.push(m[1]);
            }
        }
    } catch {
        return [];
    }
    return [...new Set(candidates)];
}

function isReachable(gateway) {
    const args =
        process.platform === "win32"
            ? ["-n", "1", "-w", "1200", gateway]
            : process.platform === "darwin"
              ? ["-c", "1", "-W", "1200", gateway]
              : ["-c", "1", "-W", "1", gateway];
    const res = spawnSync("ping", args, { stdio: "ignore", timeout: 4000 });
    return res.status === 0;
}

function detectGateway() {
    if (process.env.REAL_LAN_GATEWAY) return process.env.REAL_LAN_GATEWAY;
    const candidates = listCandidates();
    for (const gateway of candidates) {
        if (isReachable(gateway)) return gateway;
    }
    return candidates[0] || "";
}

module.exports = { listCandidates, isReachable, detectGateway };
