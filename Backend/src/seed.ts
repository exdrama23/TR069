import dns from "dns";
import mongoose from "mongoose";
import dotenv from "dotenv";
import User from "./modules/user/user.model";
import AccessLevel from "./modules/auth/auth.model";
import { READ_ONLY_PERMISSIONS } from "./core/middleware/permissions";
import { resolveSeedConfig, SeedConfigError, type SeedConfig } from "./seed.config";
import logger from "./core/logger/logger";

dotenv.config({ quiet: true });

if (process.env.DNS_SERVERS) {
    dns.setServers(
        process.env.DNS_SERVERS.split(",")
            .map(server => server.trim())
            .filter(Boolean),
    );
}

function loadConfig(): SeedConfig {
    try {
        return resolveSeedConfig(process.env);
    } catch (error) {
        if (error instanceof SeedConfigError) {
            logger.error(error.message);
            process.exit(1);
        }
        throw error;
    }
}

async function seed(config: SeedConfig): Promise<void> {
    await mongoose.connect(config.mongodbUri);
    logger.info("Connected to MongoDB");

    let adminLevel = await AccessLevel.findOne({ name: "Administrador" });
    if (!adminLevel) {
        adminLevel = await AccessLevel.create({
            name: "Administrador",
            permissions: ["*"],
        });
        logger.info("Admin AccessLevel created");
    } else if (!adminLevel.permissions.includes("*")) {
        adminLevel.permissions.push("*");
        await adminLevel.save();
        logger.info("Admin AccessLevel permissions updated");
    }

    const operatorLevel = await AccessLevel.findOne({ name: "Operador" });
    if (!operatorLevel) {
        await AccessLevel.create({
            name: "Operador",
            permissions: READ_ONLY_PERMISSIONS,
        });
        logger.info("Operator AccessLevel created");
    }

    const existingAdmin = await User.findOne({ email: config.adminEmail });
    if (existingAdmin) {
        logger.info({ email: config.adminEmail }, "Admin user already exists; password unchanged");
    } else {
        await User.create({
            name: config.adminName,
            email: config.adminEmail,
            password: config.adminPassword,
            accessLevelId: adminLevel._id,
            isActive: true,
        });
        logger.info({ email: config.adminEmail }, "Admin user created");
    }
}

const config = loadConfig();

seed(config)
    .then(async () => {
        await mongoose.disconnect();
        process.exit(0);
    })
    .catch(async error => {
        logger.error({ error }, "Seed error");
        await mongoose.disconnect().catch(() => undefined);
        process.exit(1);
    });
