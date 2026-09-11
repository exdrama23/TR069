/**
 * Domain Events — definições canónicas de payloads TR-069.
 * Cada interface representa o `payload` de um `DomainEvent<T>`.
 */

// ── CPE ────────────────────────────────────────────────────────────────────

export interface CpeCreatedPayload {
  serialNumber: string;
  modelName: string;
  ipAddress?: string;
  userEmail: string;
  cpeId: string;
  genieAcsId: string | null;
}

export interface CpeDeletedPayload {
  deviceId: string;
  serialNumber: string;
  genieAcsDeleted: boolean;
  mongoDeleted: boolean;
  userEmail: string;
}

export interface CpeUpdatedPayload {
  deviceId: string;
  updates: Record<string, unknown>;
  userEmail: string;
}

// ── WiFi ───────────────────────────────────────────────────────────────────

export interface WifiConfiguredPayload {
  deviceId: string;
  band: string;
  radioIndex: number;
  taskId: string;
  model: string;
}

export interface WifiConfigFailedPayload {
  deviceId: string;
  band: string;
  error: string;
}

// ── RPC ────────────────────────────────────────────────────────────────────

export interface RpcExecutedPayload {
  deviceId: string;
  rpc: string;
  params: unknown;
  result: unknown;
  userEmail: string;
}

// ── Audit (genérico — usado se algum domínio quiser delegar log genérico) ─

export interface AuditLogPayload {
  action: string;
  details: string;
  user: string;
  deviceId: string;
  serialNumber?: string;
  status?: 'Sucesso' | 'Falha';
}

// ── Union de tipos de evento ───────────────────────────────────────────────

export const DomainEventTypes = {
  CpeCreated: 'cpe.created',
  CpeDeleted: 'cpe.deleted',
  CpeUpdated: 'cpe.updated',
  WifiConfigured: 'wifi.configured',
  WifiConfigFailed: 'wifi.config_failed',
  RpcExecuted: 'rpc.executed',
  AuditLog: 'audit.log',
} as const;

export type DomainEventType = (typeof DomainEventTypes)[keyof typeof DomainEventTypes];

// Mapa payload por tipo (útil para tipagem de handlers)
export interface DomainEventPayloadMap {
  'cpe.created': CpeCreatedPayload;
  'cpe.deleted': CpeDeletedPayload;
  'cpe.updated': CpeUpdatedPayload;
  'wifi.configured': WifiConfiguredPayload;
  'wifi.config_failed': WifiConfigFailedPayload;
  'rpc.executed': RpcExecutedPayload;
  'audit.log': AuditLogPayload;
}
