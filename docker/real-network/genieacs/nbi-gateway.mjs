import http from "node:http";
import { execFile } from "node:child_process";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);

const UPSTREAM_HOST = "127.0.0.1";
const UPSTREAM_PORT = 17557;
const LISTEN_PORT = 7557;
const IPV4_REGEX = /^(?:\d{1,3}\.){3}\d{1,3}$/;

function isValidIpv4(host) {
    if (!host || !IPV4_REGEX.test(host)) return false;
    return host.split(".").every(part => {
        const num = Number(part);
        return Number.isInteger(num) && num >= 0 && num <= 255;
    });
}

async function runPingProbe(host, timeoutSec) {
    const safeTimeout = Math.min(10, Math.max(1, Number.parseInt(String(timeoutSec ?? 2), 10) || 2));
    if (!isValidIpv4(host)) {
        return { alive: false, time: 0, host };
    }
    try {
        const { stdout } = await execFileAsync(
            "ping",
            ["-c", "1", "-W", String(safeTimeout), host],
            { timeout: (safeTimeout + 2) * 1000 },
        );
        const match = stdout.match(/time[=<]([0-9.]+)\s*ms/i);
        const time = match ? Number.parseFloat(match[1]) : 1;
        return { alive: true, time: Number.isFinite(time) ? time : 1, host };
    } catch {
        return { alive: false, time: 0, host };
    }
}

function flattenTree(node, prefix, target) {
    if (!node || typeof node !== "object" || Array.isArray(node)) return;
    if (Object.prototype.hasOwnProperty.call(node, "_value")) {
        target[prefix] = node;
        return;
    }
    if (prefix && !(prefix in target)) {
        target[prefix] = node;
    }
    for (const [key, child] of Object.entries(node)) {
        if (key.startsWith("_")) continue;
        const nextPrefix = prefix ? `${prefix}.${key}` : key;
        flattenTree(child, nextPrefix, target);
    }
}

function normalizeDevice(raw) {
    if (!raw || typeof raw !== "object") return raw;
    const doc = { ...raw };
    const deviceIdObj = raw._deviceId;
    if (!doc.DeviceID && deviceIdObj && typeof deviceIdObj === "object") {
        doc.DeviceID = {
            SerialNumber: deviceIdObj._SerialNumber,
            ProductClass: deviceIdObj._ProductClass,
            Manufacturer: deviceIdObj._Manufacturer,
            OUI: deviceIdObj._OUI,
        };
    }
    if (!doc.lastInform && raw._lastInform) {
        doc.lastInform = raw._lastInform;
    }
    if (raw.InternetGatewayDevice && typeof raw.InternetGatewayDevice === "object") {
        flattenTree(raw.InternetGatewayDevice, "InternetGatewayDevice", doc);
    }
    if (raw.Device && typeof raw.Device === "object") {
        flattenTree(raw.Device, "Device", doc);
    }
    return doc;
}

const QUERY_KEY_MAP = {
    "DeviceID.SerialNumber": "_deviceId._SerialNumber",
    "DeviceID.ProductClass": "_deviceId._ProductClass",
    "DeviceID.Manufacturer": "_deviceId._Manufacturer",
    "DeviceID.OUI": "_deviceId._OUI",
    lastInform: "_lastInform",
};

function translateQueryKey(key) {
    if (key in QUERY_KEY_MAP) return QUERY_KEY_MAP[key];
    if ((key.startsWith("InternetGatewayDevice.") || key.startsWith("Device.")) && !key.endsWith("._value")) {
        return `${key}._value`;
    }
    return key;
}

function translateQueryValue(value) {
    if (Array.isArray(value)) {
        return value.map(translateQueryValue);
    }
    if (!value || typeof value !== "object") {
        return value;
    }
    const out = {};
    for (const [k, v] of Object.entries(value)) {
        const mappedKey = k.startsWith("$") ? k : translateQueryKey(k);
        out[mappedKey] = translateQueryValue(v);
    }
    return out;
}

const DEVICE_ID_CACHE_MS = 5000;
let deviceIdCache = { expiresAt: 0, ids: [] };

function decodeIdSafe(value) {
    try {
        return decodeURIComponent(value);
    } catch {
        return value;
    }
}

async function loadDeviceIds() {
    if (Date.now() < deviceIdCache.expiresAt) return deviceIdCache.ids;
    const upstream = await upstreamRequest({
        method: "GET",
        path: "/devices?query=%7B%7D&projection=_id",
    });
    const ids = [];
    if (upstream.statusCode >= 200 && upstream.statusCode < 300) {
        try {
            const parsed = JSON.parse(upstream.body.toString("utf8"));
            if (Array.isArray(parsed)) {
                for (const item of parsed) {
                    if (item && typeof item._id === "string") ids.push(item._id);
                }
            }
        } catch {
            ids.length = 0;
        }
    }
    if (ids.length > 0) {
        deviceIdCache = { expiresAt: Date.now() + DEVICE_ID_CACHE_MS, ids };
    }
    return deviceIdCache.ids;
}

async function resolveDeviceId(value) {
    if (typeof value !== "string" || value.length === 0) return value;
    const ids = await loadDeviceIds();
    if (ids.includes(value)) return value;
    const decoded = decodeIdSafe(value);
    const match = ids.find(id => decodeIdSafe(id) === decoded);
    return match || value;
}

async function resolveQueryDeviceId(query) {
    if (!query || typeof query !== "object" || Array.isArray(query)) return query;
    if (!Object.prototype.hasOwnProperty.call(query, "_id")) return query;
    const rawId = query._id;
    if (typeof rawId === "string") {
        return { ...query, _id: await resolveDeviceId(rawId) };
    }
    if (Array.isArray(rawId)) {
        const resolved = [];
        for (const item of rawId) resolved.push(await resolveDeviceId(item));
        return { ...query, _id: resolved };
    }
    if (rawId && typeof rawId === "object" && Array.isArray(rawId.$in)) {
        const resolved = [];
        for (const item of rawId.$in) resolved.push(await resolveDeviceId(item));
        return { ...query, _id: { ...rawId, $in: resolved } };
    }
    return query;
}

async function encodeDevicePath(pathname) {
    const match = pathname.match(/^(\/devices\/)([^/]+)(.*)$/);
    if (!match) return pathname;
    const requested = decodeIdSafe(match[2]);
    const resolved = await resolveDeviceId(requested);
    return `${match[1]}${encodeURIComponent(resolved)}${match[3]}`;
}

function upstreamRequest({ method, path, headers = {}, body = null }) {
    return new Promise((resolve, reject) => {
        const req = http.request(
            {
                hostname: UPSTREAM_HOST,
                port: UPSTREAM_PORT,
                path,
                method,
                headers,
            },
            res => {
                const chunks = [];
                res.on("data", chunk => chunks.push(chunk));
                res.on("end", () => {
                    resolve({
                        statusCode: res.statusCode || 500,
                        headers: res.headers,
                        body: Buffer.concat(chunks),
                    });
                });
            },
        );
        req.on("error", reject);
        if (body && body.length > 0) {
            req.write(body);
        }
        req.end();
    });
}

function readRequestBody(req) {
    return new Promise((resolve, reject) => {
        const chunks = [];
        req.on("data", chunk => chunks.push(chunk));
        req.on("end", () => resolve(Buffer.concat(chunks)));
        req.on("error", reject);
    });
}

function sendJson(res, statusCode, payload) {
    const data = Buffer.from(JSON.stringify(payload));
    res.writeHead(statusCode, {
        "Content-Type": "application/json",
        "Content-Length": String(data.length),
    });
    res.end(data);
}

async function bootstrapDefaultProvision() {
    const provisionScript = [
        "const now = Date.now();",
        'const hasIgd = declare("InternetGatewayDevice.DeviceInfo.SoftwareVersion", null).size > 0;',
        'const hasDev = declare("Device.DeviceInfo.SoftwareVersion", null).size > 0;',
        "if (hasIgd) {",
        '  declare("InternetGatewayDevice.IPPingDiagnostics.DiagnosticsState", { path: now, value: now });',
        '  declare("InternetGatewayDevice.IPPingDiagnostics.Host", { path: now, value: now });',
        '  declare("InternetGatewayDevice.IPPingDiagnostics.SuccessCount", { path: now, value: now });',
        '  declare("InternetGatewayDevice.IPPingDiagnostics.FailureCount", { path: now, value: now });',
        '  declare("InternetGatewayDevice.IPPingDiagnostics.AverageResponseTime", { path: now, value: now });',
        '  declare("InternetGatewayDevice.TraceRouteDiagnostics.DiagnosticsState", { path: now, value: now });',
        '  declare("InternetGatewayDevice.TraceRouteDiagnostics.ResponseTime", { path: now, value: now });',
        "}",
        "if (hasDev) {",
        '  declare("Device.IP.Diagnostics.IPPing.DiagnosticsState", { path: now, value: now });',
        '  declare("Device.IP.Diagnostics.IPPing.Host", { path: now, value: now });',
        '  declare("Device.IP.Diagnostics.IPPing.SuccessCount", { path: now, value: now });',
        '  declare("Device.IP.Diagnostics.IPPing.FailureCount", { path: now, value: now });',
        '  declare("Device.IP.Diagnostics.IPPing.AverageResponseTime", { path: now, value: now });',
        '  declare("Device.IP.Diagnostics.TraceRoute.DiagnosticsState", { path: now, value: now });',
        '  declare("Device.IP.Diagnostics.TraceRoute.ResponseTime", { path: now, value: now });',
        "}",
    ].join("\n");

    const presetPayload = JSON.stringify({
        weight: 0,
        precondition: "",
        configurations: [{ type: "provision", name: "default" }],
    });

    for (let attempt = 0; attempt < 30; attempt++) {
        try {
            const check = await upstreamRequest({
                method: "GET",
                path: "/devices?query=%7B%7D&projection=_id",
            });
            if (check.statusCode >= 200 && check.statusCode < 300) {
                await upstreamRequest({
                    method: "PUT",
                    path: "/provisions/default",
                    headers: {
                        "Content-Type": "text/plain",
                        "Content-Length": String(Buffer.byteLength(provisionScript)),
                    },
                    body: Buffer.from(provisionScript),
                });
                await upstreamRequest({
                    method: "PUT",
                    path: "/presets/default",
                    headers: {
                        "Content-Type": "application/json",
                        "Content-Length": String(Buffer.byteLength(presetPayload)),
                    },
                    body: Buffer.from(presetPayload),
                });
                return;
            }
        } catch {
            await new Promise(r => setTimeout(r, 2000));
            continue;
        }
        await new Promise(r => setTimeout(r, 2000));
    }
}

const server = http.createServer(async (req, res) => {
    try {
        const reqUrl = new URL(req.url || "/", `http://127.0.0.1:${LISTEN_PORT}`);
        const pathname = reqUrl.pathname;

        if (req.method === "GET" && pathname === "/health") {
            try {
                const check = await upstreamRequest({
                    method: "GET",
                    path: "/devices?query=%7B%7D&projection=_id",
                });
                if (check.statusCode >= 200 && check.statusCode < 300) {
                    return sendJson(res, 200, { status: "ok", service: "genieacs-real" });
                }
            } catch {
                return sendJson(res, 503, { status: "starting", service: "genieacs-real" });
            }
            return sendJson(res, 503, { status: "starting", service: "genieacs-real" });
        }

        if (req.method === "GET" && pathname === "/__probe") {
            const host = reqUrl.searchParams.get("host") || "";
            if (!isValidIpv4(host)) {
                return sendJson(res, 400, { error: "invalid_host" });
            }
            const timeout = reqUrl.searchParams.get("timeout") || "2";
            const result = await runPingProbe(host, timeout);
            return sendJson(res, 200, result);
        }

        if (req.method === "GET" && (pathname === "/devices" || pathname === "/devices/")) {
            const rawQuery = reqUrl.searchParams.get("query");
            const projection = reqUrl.searchParams.get("projection");
            const upstreamParams = new URLSearchParams();

            if (rawQuery) {
                try {
                    const parsed = JSON.parse(rawQuery);
                    const translated = await resolveQueryDeviceId(translateQueryValue(parsed));
                    upstreamParams.set("query", JSON.stringify(translated));
                } catch {
                    upstreamParams.set("query", rawQuery);
                }
            } else {
                upstreamParams.set("query", "{}");
            }

            if (projection === "_id") {
                upstreamParams.set("projection", "_id");
            }

            const upstream = await upstreamRequest({
                method: "GET",
                path: `/devices?${upstreamParams.toString()}`,
            });

            if (upstream.statusCode >= 200 && upstream.statusCode < 300) {
                const parsed = JSON.parse(upstream.body.toString("utf8"));
                const normalized = Array.isArray(parsed) ? parsed.map(normalizeDevice) : parsed;
                return sendJson(res, upstream.statusCode, normalized);
            }

            res.writeHead(upstream.statusCode, upstream.headers);
            return res.end(upstream.body);
        }

        const taskGetMatch = pathname.match(/^\/devices\/([^/]+)\/tasks\/([^/]+)$/);
        if (req.method === "GET" && taskGetMatch) {
            const deviceId = taskGetMatch[1];
            const taskId = taskGetMatch[2];
            const query = encodeURIComponent(JSON.stringify({ _id: taskId }));
            const upstream = await upstreamRequest({
                method: "GET",
                path: `/tasks?query=${query}`,
            });
            if (upstream.statusCode >= 200 && upstream.statusCode < 300) {
                const tasks = JSON.parse(upstream.body.toString("utf8"));
                if (Array.isArray(tasks) && tasks.length > 0) {
                    const task = tasks[0];
                    return sendJson(res, 200, {
                        ...task,
                        status: "pending",
                        timestamp: task.timestamp || new Date().toISOString(),
                    });
                }
                return sendJson(res, 200, {
                    _id: taskId,
                    device: deviceId,
                    name: "setParameterValues",
                    status: "completed",
                    timestamp: new Date().toISOString(),
                });
            }
            res.writeHead(upstream.statusCode, upstream.headers);
            return res.end(upstream.body);
        }

        const taskPostMatch = pathname.match(/^\/devices\/([^/]+)\/tasks\/?$/);
        if (req.method === "POST" && taskPostMatch) {
            const deviceId = taskPostMatch[1];
            const body = await readRequestBody(req);
            const forwardHeaders = { ...req.headers };
            delete forwardHeaders.host;
            forwardHeaders["content-length"] = String(body.length);

            const upstream = await upstreamRequest({
                method: "POST",
                path: `${await encodeDevicePath(pathname)}${reqUrl.search}`,
                headers: forwardHeaders,
                body,
            });

            if (upstream.statusCode >= 200 && upstream.statusCode < 300) {
                let parsed = {};
                const rawText = upstream.body.toString("utf8").trim();
                if (rawText) {
                    try {
                        parsed = JSON.parse(rawText);
                    } catch {
                        parsed = {};
                    }
                }
                const responsePayload = {
                    _id: parsed._id || `task-${Date.now()}`,
                    device: parsed.device || deviceId,
                    timestamp: parsed.timestamp || new Date().toISOString(),
                    ...parsed,
                };
                return sendJson(res, upstream.statusCode, responsePayload);
            }

            res.writeHead(upstream.statusCode, upstream.headers);
            return res.end(upstream.body);
        }

        const body = await readRequestBody(req);
        const forwardHeaders = { ...req.headers };
        delete forwardHeaders.host;
        if (body.length > 0) {
            forwardHeaders["content-length"] = String(body.length);
        } else {
            delete forwardHeaders["content-length"];
        }

        const upstream = await upstreamRequest({
            method: req.method || "GET",
            path: `${await encodeDevicePath(pathname)}${reqUrl.search}`,
            headers: forwardHeaders,
            body,
        });

        res.writeHead(upstream.statusCode, upstream.headers);
        return res.end(upstream.body);
    } catch (err) {
        return sendJson(res, 502, {
            error: "gateway_error",
            message: err instanceof Error ? err.message : "unknown",
        });
    }
});

server.listen(LISTEN_PORT, "0.0.0.0", () => {
    bootstrapDefaultProvision().catch(() => undefined);
});
