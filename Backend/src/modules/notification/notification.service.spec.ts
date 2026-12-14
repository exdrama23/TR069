import { beforeEach, describe, expect, it, jest } from "@jest/globals";
import NotificationService from "./notification.service";
import logger from "../../core/logger/logger";

describe("NotificationService", () => {
    beforeEach(() => {
        jest.restoreAllMocks();
    });

    it("gera alerta regional limpo sem caractere invisível U+FE0F ou emojis", async () => {
        const infoSpy = jest.spyOn(logger, "info").mockImplementation(() => logger);

        await NotificationService.sendRegionalAlert("Centro", 4);

        expect(infoSpy).toHaveBeenCalledTimes(1);
        const loggedMessage = String(infoSpy.mock.calls[0]?.[0] ?? "");
        expect(loggedMessage).toBe("[Notification] [INCIDENTE REGIONAL] 4 dispositivos offline na região Centro");
        expect(loggedMessage).not.toContain("\uFE0F");
    });

    it("registra alerta individual com severidade, serial e mensagem", async () => {
        const infoSpy = jest.spyOn(logger, "info").mockImplementation(() => logger);

        await NotificationService.sendAlert("ZTEGC1234567", "CRITICAL", "Dispositivo Offline!");

        expect(infoSpy).toHaveBeenCalledWith(
            "[Notification] ENVIANDO ALERTA (CRITICAL) para ZTEGC1234567: Dispositivo Offline!",
        );
    });
});
