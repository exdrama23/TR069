const { spawn } = require("child_process");

const overrides = {
    MONGODB_URI: process.env.REAL_MONGODB_URI || "mongodb://127.0.0.1:27017/tr069_acs_test",
    REDIS_HOST: process.env.REAL_REDIS_HOST || "127.0.0.1",
    REDIS_PORT: process.env.REAL_REDIS_PORT || "6379",
    REDIS_PASSWORD: "",
    REDIS_TLS: "false",
    GENIEACS_URL: process.env.REAL_GENIEACS_URL || "http://127.0.0.1:7557",
    IXC_URL: process.env.REAL_IXC_URL || "http://localhost:3002",
    TIMESCALE_URL: process.env.REAL_TIMESCALE_URL || "postgresql://postgres:postgres@127.0.0.1:5435/tr069_metrics",
};

const env = { ...process.env, ...overrides };

const pnpmArgs = ["--parallel", "--filter", "Backend", "--filter", "frontend", "dev"];
const child =
    process.platform === "win32"
        ? spawn("cmd.exe", ["/d", "/s", "/c", "pnpm", ...pnpmArgs], { stdio: "inherit", env })
        : spawn("pnpm", pnpmArgs, { stdio: "inherit", env });

child.on("exit", code => {
    process.exit(code ?? 0);
});

for (const signal of ["SIGINT", "SIGTERM"]) {
    process.on(signal, () => {
        child.kill(signal);
    });
}
