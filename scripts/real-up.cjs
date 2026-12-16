const { execSync } = require("child_process");
const { detectGateway } = require("./lan-gateway.cjs");

const lanGateway = detectGateway();

try {
    execSync("docker compose -f docker/docker-compose.real.yml up -d --build", {
        stdio: "inherit",
        env: { ...process.env, REAL_LAN_GATEWAY: lanGateway },
    });
    if (lanGateway) {
        console.log(`[real:up] Gateway da LAN real detectado: ${lanGateway}`);
    }
    console.log("[real:up] Rede real TR-069 pronta");
} catch (error) {
    console.error("[real:up] Falha ao subir docker/docker-compose.real.yml", error);
    process.exit(1);
}
