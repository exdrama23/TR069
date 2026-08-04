import GenieAcsService from '../../integrations/genieacs/genieacs.service';
import AuditLog from '../audit/audit.model';
import logger from '../../core/logger/logger';
import { ValidationError, NotFoundError } from '../../core/utils/errorClasses';
import { taskSchedulerQueue } from '../bulk-action/queues/scheduler.queue';

/**
 * Device operations service — handles reboot, sync, scheduling, and logs.
 * Extracted from CpeController to keep controller thin.
 */
export class CpeDeviceService {
  /**
   * Send reboot command to a device via GenieACS.
   */
  static async reboot(deviceId: string, userEmail: string): Promise<{
    message: string;
    status: string;
    detail: string;
  }> {
    if (!deviceId) throw new ValidationError('Device ID is required');

    const summary = await GenieAcsService.getDeviceSummary(deviceId);
    if (!summary) throw new NotFoundError('Dispositivo');

    const serial = summary.DeviceID?.SerialNumber || deviceId;
    const result = await GenieAcsService.createTask(deviceId, { name: 'reboot' });

    await AuditLog.create({
      deviceId, serialNumber: serial,
      action: 'Reboot Device',
      details: `Comando enviado (${result.detail})`,
      user: userEmail || 'admin',
      status: 'Sucesso', timestamp: new Date(),
    });

    return {
      message: `Comando de reboot enviado para ${serial}`,
      status: result.status,
      detail: result.detail,
    };
  }

  /**
   * Request device synchronization (refreshObject) via GenieACS.
   */
  static async sync(deviceId: string, userEmail: string): Promise<{
    message: string;
    status: string;
  }> {
    if (!deviceId) throw new ValidationError('Device ID is required');

    const summary = await GenieAcsService.getDeviceSummary(deviceId);
    if (!summary) throw new NotFoundError('Dispositivo');

    const serial = summary.DeviceID?.SerialNumber || deviceId;
    const result = await GenieAcsService.createTask(deviceId, { name: 'refreshObject', objectName: '' });

    await AuditLog.create({
      deviceId, serialNumber: serial,
      action: 'Sync Device',
      details: `Sincronização solicitada (${result.detail})`,
      user: userEmail || 'admin',
      status: 'Sucesso', timestamp: new Date(),
    });

    return {
      message: `Tarefa de sincronização criada para ${serial}`,
      status: result.status,
    };
  }

  /**
   * Schedule a task for a device using BullMQ.
   */
  static async scheduleTask(params: {
    deviceId: string;
    action: string;
    time: string;
    userEmail: string;
  }): Promise<{ message: string; jobId: string }> {
    const { deviceId, action, time, userEmail } = params;
    const delay = new Date(time).getTime() - Date.now();

    const job = await taskSchedulerQueue.add(
      `scheduled_${action}_${deviceId}`,
      { deviceId, action, timestamp: time },
      { delay: Math.max(0, delay) },
    );

    await AuditLog.create({
      deviceId, serialNumber: 'Scheduled',
      action: `Schedule ${action}`,
      details: `Agendado para: ${new Date(time).toLocaleString()} (Job: ${job.id})`,
      user: userEmail || 'admin',
      status: 'Sucesso', timestamp: new Date(),
    });

    return { message: 'Tarefa agendada com sucesso', jobId: job.id ?? '' };
  }

  /**
   * Retrieve device logs from GenieACS.
   */
  static async getLogs(deviceId: string): Promise<any> {
    if (!deviceId) throw new ValidationError('Device ID is required');
    return GenieAcsService.getDeviceLogs(deviceId);
  }
}
