/**
 * Socket.io Event Catalog
 * Centralized event names and TypeScript interfaces for real-time communication
 * between backend workers and frontend consumers.
 */

// ── Event Names ──────────────────────────────────────────────────
export const SOCKET_EVENTS = {
  // Device room management
  JOIN_DEVICE: 'join:device',
  LEAVE_DEVICE: 'leave:device',

  // Wi-Fi
  WIFI_CONFIG_COMPLETED: 'wifi:config:completed',
  WIFI_CONFIG_FAILED: 'wifi:config:failed',

  // Firmware
  FIRMWARE_UPGRADE_COMPLETED: 'firmware:upgrade:completed',
  FIRMWARE_UPGRADE_FAILED: 'firmware:upgrade:failed',

  // Template / Golden Config
  TEMPLATE_CONFIG_COMPLETED: 'template:config:completed',
  TEMPLATE_CONFIG_FAILED: 'template:config:failed',

  // Bulk Actions
  BULK_ACTION_COMPLETED: 'bulk-action:completed',
  BULK_ACTION_FAILED: 'bulk-action:failed',

  // Scheduled Tasks
  TASK_COMPLETED: 'task:completed',
  TASK_FAILED: 'task:failed',

  // Service Execution
  SERVICE_COMPLETED: 'service:completed',
  SERVICE_FAILED: 'service:failed',

  // Backup
  BACKUP_COMPLETED: 'backup:completed',
  BACKUP_FAILED: 'backup:failed',

  // Monitoring
  MONITORING_STATUS_CHANGED: 'monitoring:status:changed',
} as const;

export type SocketEventName = (typeof SOCKET_EVENTS)[keyof typeof SOCKET_EVENTS];

// ── Payload Interfaces ───────────────────────────────────────────

/** Base payload emitted by every worker on completion or failure. */
export interface BaseWorkerPayload {
  jobId: string;
  deviceId: string;
}

export interface WorkerSuccessPayload extends BaseWorkerPayload {
  status: 'success';
}

export interface WorkerFailurePayload extends BaseWorkerPayload {
  status: 'failed';
  error: string;
}

// ── Wi-Fi ────────────────────────────────────────────────────────
export interface WifiConfigCompletedPayload extends WorkerSuccessPayload {
  taskId?: string;
}

export type WifiConfigFailedPayload = WorkerFailurePayload;

// ── Firmware ─────────────────────────────────────────────────────
export interface FirmwareUpgradeCompletedPayload extends WorkerSuccessPayload {
  detail?: string;
}

export type FirmwareUpgradeFailedPayload = WorkerFailurePayload;

// ── Template ─────────────────────────────────────────────────────
export interface TemplateConfigCompletedPayload extends WorkerSuccessPayload {
  detail?: string;
}

export type TemplateConfigFailedPayload = WorkerFailurePayload;

// ── Bulk Action ──────────────────────────────────────────────────
export interface BulkActionCompletedPayload extends WorkerSuccessPayload {
  bulkActionId?: string;
}

export interface BulkActionFailedPayload extends WorkerFailurePayload {
  bulkActionId?: string;
}

// ── Scheduled Task ───────────────────────────────────────────────
export interface TaskCompletedPayload extends WorkerSuccessPayload {
  action: string;
  detail?: string;
}

export interface TaskFailedPayload extends WorkerFailurePayload {
  action: string;
}

// ── Service ──────────────────────────────────────────────────────
export interface ServiceCompletedPayload extends WorkerSuccessPayload {
  instanceId: string;
}

export interface ServiceFailedPayload extends WorkerFailurePayload {
  instanceId: string;
}

// ── Backup ───────────────────────────────────────────────────────
export type BackupCompletedPayload = WorkerSuccessPayload;

export type BackupFailedPayload = WorkerFailurePayload;

// ── Monitoring ───────────────────────────────────────────────────
export interface MonitoringStatusChangedPayload {
  deviceId: string;
  serialNumber: string;
  status: 'Online' | 'Offline' | 'Warning';
  latency: number;
  packetLoss: number;
  rxSignal: number;
}

// ── Socket Event Map (for typed listeners) ───────────────────────
export interface SocketEventMap {
  [SOCKET_EVENTS.WIFI_CONFIG_COMPLETED]: WifiConfigCompletedPayload;
  [SOCKET_EVENTS.WIFI_CONFIG_FAILED]: WifiConfigFailedPayload;
  [SOCKET_EVENTS.FIRMWARE_UPGRADE_COMPLETED]: FirmwareUpgradeCompletedPayload;
  [SOCKET_EVENTS.FIRMWARE_UPGRADE_FAILED]: FirmwareUpgradeFailedPayload;
  [SOCKET_EVENTS.TEMPLATE_CONFIG_COMPLETED]: TemplateConfigCompletedPayload;
  [SOCKET_EVENTS.TEMPLATE_CONFIG_FAILED]: TemplateConfigFailedPayload;
  [SOCKET_EVENTS.BULK_ACTION_COMPLETED]: BulkActionCompletedPayload;
  [SOCKET_EVENTS.BULK_ACTION_FAILED]: BulkActionFailedPayload;
  [SOCKET_EVENTS.TASK_COMPLETED]: TaskCompletedPayload;
  [SOCKET_EVENTS.TASK_FAILED]: TaskFailedPayload;
  [SOCKET_EVENTS.SERVICE_COMPLETED]: ServiceCompletedPayload;
  [SOCKET_EVENTS.SERVICE_FAILED]: ServiceFailedPayload;
  [SOCKET_EVENTS.BACKUP_COMPLETED]: BackupCompletedPayload;
  [SOCKET_EVENTS.BACKUP_FAILED]: BackupFailedPayload;
  [SOCKET_EVENTS.MONITORING_STATUS_CHANGED]: MonitoringStatusChangedPayload;
}
