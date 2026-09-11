/**
 * DeviceService — Fachada Fina (Fase 3)
 *
 * Mantém API legada (DeviceService.list, getById, create...) para não quebrar
 * CpeController, mas delega para services coesos:
 *  - CpeQueryService   → leitura (list, getById, getHealth)
 *  - CpeCommandService → escrita (create, update, delete)
 *  - CpeGenieAdapter   → GenieACS NBI
 *
 * Fluxo: Controller → DeviceService (fachada) → Query/Command → Adapter → GenieACS/Mongo
 */

import 'reflect-metadata';
import { container } from '../../core/di/container';
import { CpeQueryService } from './services/cpe-query.service';
import { CpeCommandService } from './services/cpe-command.service';
import type { ListCpesParams } from './services/cpe-query.service';

export type { ListCpesParams } from './services/cpe-query.service';

export class DeviceService {
  private static get queryService(): CpeQueryService {
    return container.resolve(CpeQueryService);
  }

  private static get commandService(): CpeCommandService {
    return container.resolve(CpeCommandService);
  }

  // ── Query (leitura) ────────────────────────────────────────────
  static async list(params: ListCpesParams = {}) {
    return DeviceService.queryService.list(params);
  }

  static async getById(id: string) {
    return DeviceService.queryService.getById(id);
  }

  static async getHealth(id: string) {
    return DeviceService.queryService.getHealth(id);
  }

  // ── Command (escrita) ──────────────────────────────────────────
  static async create(params: {
    serialNumber: string;
    modelName: string;
    ipAddress?: string;
    pppoeUser?: string;
    userEmail: string;
  }) {
    return DeviceService.commandService.create(params);
  }

  static async update(id: string, updates: Record<string, any>, userEmail: string) {
    return DeviceService.commandService.update(id, updates, userEmail);
  }

  static async delete(id: string, userEmail: string) {
    return DeviceService.commandService.delete(id, userEmail);
  }
}

// Compatibilidade: alguns imports usam `CpeService`
export { DeviceService as CpeService };
export default DeviceService;
