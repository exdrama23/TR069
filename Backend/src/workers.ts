/** Centraliza inicialização de todos os BullMQ workers. */

export async function registerWorkers(): Promise<void> {
  // Import dinâmico garante que Workers só são instanciados após registro DI e conexão Redis
  await Promise.all([
    import("./modules/wifi/queues/wifi.worker"),
    import("./modules/firmware/queues/firmware.worker"),
    import("./modules/template/queues/template.worker"),
    import("./modules/bulk-action/queues/bulk-action.worker"),
    import("./modules/backup/queues/backup.worker"),
    import("./modules/bulk-action/queues/scheduler.worker"),
    import("./modules/service/queues/service.worker"),
    import("./modules/monitoring/queues/monitoring.worker"),
  ]);
}
