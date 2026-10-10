import pino from "pino";

const base = { level: process.env.LOG_LEVEL || "info" };

const logger = pino(
    process.env.NODE_ENV !== "production"
        ? {
              ...base,
              transport: {
                  target: "pino-pretty",
                  options: {
                      colorize: true,
                      translateTime: "HH:MM:ss Z",
                      ignore: "pid,hostname",
                  },
              },
          }
        : base,
);

export default logger;
