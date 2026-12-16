const { execSync } = require("child_process");
const { detectGateway } = require("./lan-gateway.cjs");

const cleanupCommands = [
    "docker compose -f tests/docker-compose.test.yml stop",
    "docker rm -f tr069_genieacs_mock_test tr069_ixc_stub_test",
];

for (const cmd of cleanupCommands) {
    try {
        execSync(cmd, { stdio: "ignore" });
    } catch {
        continue;
    }
}

const lanGateway = detectGateway();

try {
    execSync("docker compose -f docker/docker-compose.real.yml up -d --build", {
        stdio: "inherit",
        env: { ...process.env, REAL_LAN_GATEWAY: lanGateway },
    });
    if (lanGateway) {
        console.log(`[dev:real] Gateway da LAN real detectado: ${lanGateway}`);
    }
    if (process.env.SEED_ADMIN_EMAIL && process.env.SEED_ADMIN_PASSWORD) {
        execSync("pnpm --filter Backend seed", {
            stdio: "inherit",
            env: {
                ...process.env,
                MONGODB_URI: process.env.REAL_MONGODB_URI || "mongodb://127.0.0.1:27017/tr069_acs_test",
            },
        });
    } else {
        console.log("[dev:real] Seed pulado: defina SEED_ADMIN_EMAIL e SEED_ADMIN_PASSWORD para criar o admin.");
    }
    console.log("[dev:real] Rede real TR-069 (GenieACS + CPEs + OpenWrt) pronta");
} catch (error) {
    console.error("[dev:real] Falha ao preparar ambiente real", error);
    process.exit(1);
}
