import type { OpenAPIObject } from 'openapi3-ts/oas30';
import { OpenAPIRegistry, OpenApiGeneratorV3, extendZodWithOpenApi } from '@asteasolutions/zod-to-openapi';
import { z } from 'zod';

extendZodWithOpenApi(z);
console.log('[openapi] extendZodWithOpenApi called');
console.log('[openapi] z.ZodType.prototype.openapi =', typeof z.ZodType.prototype.openapi);
import {
  loginSchema,
} from '../../shared/schemas/controllers/auth.schema';
import {
  getCpesSchema,
  getCpeParamsSchema,
  pingDiagnosticSchema,
  tracerouteDiagnosticSchema,
  getDiagnosticParamsSchema,
  createCpeSchema,
} from '../../shared/schemas/controllers/cpe.schema';
import {
  requestBackupSchema,
  massBackupSchema,
  restoreBackupParamsSchema,
  getDownloadUrlParamsSchema,
  listBackupsParamsSchema,
} from '../../shared/schemas/controllers/backup.schema';
import {
  firmwareUploadSchema,
  bulkFirmwareUpdateSchema,
} from '../../shared/schemas/controllers/firmware.schema';
import { cpeModelSchema } from '../../shared/schemas/models/cpe.schema';
import { auditLogModelSchema } from '../../shared/schemas/models/auditLog.schema';
import { paginationSchema } from '../../shared/schemas/shared/pagination.schema';
import { deviceId } from '../../shared/schemas/shared/deviceId.schema';

export const registry = new OpenAPIRegistry();

registry.register('Cpe', cpeModelSchema);

registry.registerComponent('securitySchemes', 'bearerAuth', {
  type: 'http',
  scheme: 'bearer',
  bearerFormat: 'JWT',
});
registry.register('AuditLog', auditLogModelSchema);
registry.register('Pagination', paginationSchema);

const ErrorResponse = z.object({
  error: z.string(),
});
const SuccessMessage = z.object({
  status: z.string(),
});

registry.registerPath({
  method: 'get',
  path: '/health',
  summary: 'Health check',
  tags: ['Health'],
  responses: {
    200: {
      description: 'Server health status',
      content: { 'application/json': { schema: z.object({ status: z.string(), timestamp: z.string() }) } },
    },
  },
});

registry.registerPath({
  method: 'post',
  path: '/api/auth/login',
  summary: 'Authenticate user',
  tags: ['Auth'],
  request: {
    body: { content: { 'application/json': { schema: loginSchema } } },
  },
  responses: {
    200: { description: 'Login successful', content: { 'application/json': { schema: z.object({ token: z.string(), user: z.any() }) } } },
    401: { description: 'Invalid credentials', content: { 'application/json': { schema: ErrorResponse } } },
  },
});

registry.registerPath({
  method: 'get',
  path: '/api/auth/me',
  summary: 'Get current user profile',
  tags: ['Auth'],
  security: [{ bearerAuth: [] }],
  responses: {
    200: { description: 'Current user data', content: { 'application/json': { schema: z.object({ user: z.any() }) } } },
    401: { description: 'Unauthorized', content: { 'application/json': { schema: ErrorResponse } } },
  },
});

registry.registerPath({
  method: 'get',
  path: '/api/cpes',
  summary: 'List all CPEs (devices)',
  tags: ['CPE'],
  security: [{ bearerAuth: [] }],
  request: {
    query: getCpesSchema,
  },
  responses: {
    200: { description: 'List of CPEs with metrics', content: { 'application/json': { schema: z.any() } } },
  },
});

registry.registerPath({
  method: 'post',
  path: '/api/cpes',
  summary: 'Register a new CPE',
  tags: ['CPE'],
  security: [{ bearerAuth: [] }],
  request: {
    body: { content: { 'application/json': { schema: createCpeSchema } } },
  },
  responses: {
    201: { description: 'Device registered', content: { 'application/json': { schema: z.object({ message: z.string(), device: z.any() }) } } },
    400: { description: 'Validation error', content: { 'application/json': { schema: ErrorResponse } } },
  },
});

registry.registerPath({
  method: 'get',
  path: '/api/cpes/{id}',
  summary: 'Get CPE by ID',
  tags: ['CPE'],
  security: [{ bearerAuth: [] }],
  request: { params: getCpeParamsSchema },
  responses: {
    200: { description: 'CPE details with metrics', content: { 'application/json': { schema: z.any() } } },
    404: { description: 'Not found', content: { 'application/json': { schema: ErrorResponse } } },
  },
});

registry.registerPath({
  method: 'put',
  path: '/api/cpes/{id}',
  summary: 'Update CPE metadata',
  tags: ['CPE'],
  security: [{ bearerAuth: [] }],
  request: {
    params: getCpeParamsSchema,
    body: { content: { 'application/json': { schema: z.object({ modelName: z.string().optional(), ipAddress: z.string().optional() }) } } },
  },
  responses: {
    200: { description: 'Updated device', content: { 'application/json': { schema: z.any() } } },
  },
});

registry.registerPath({
  method: 'delete',
  path: '/api/cpes/{id}',
  summary: 'Delete a CPE',
  tags: ['CPE'],
  security: [{ bearerAuth: [] }],
  request: { params: getCpeParamsSchema },
  responses: {
    200: { description: 'Device deleted', content: { 'application/json': { schema: SuccessMessage } } },
  },
});

registry.registerPath({
  method: 'post',
  path: '/api/cpes/{id}/reboot',
  summary: 'Reboot a CPE device',
  tags: ['CPE'],
  security: [{ bearerAuth: [] }],
  request: { params: getCpeParamsSchema },
  responses: {
    200: { description: 'Reboot command sent', content: { 'application/json': { schema: SuccessMessage } } },
  },
});

registry.registerPath({
  method: 'post',
  path: '/api/cpes/{id}/sync',
  summary: 'Sync CPE (refreshObject)',
  tags: ['CPE'],
  security: [{ bearerAuth: [] }],
  request: { params: getCpeParamsSchema },
  responses: {
    200: { description: 'Sync command sent', content: { 'application/json': { schema: SuccessMessage } } },
  },
});

registry.registerPath({
  method: 'get',
  path: '/api/cpes/{id}/health',
  summary: 'Get CPE health status',
  tags: ['CPE'],
  security: [{ bearerAuth: [] }],
  request: { params: getCpeParamsSchema },
  responses: {
    200: { description: 'Health metrics', content: { 'application/json': { schema: z.any() } } },
  },
});

registry.registerPath({
  method: 'get',
  path: '/api/cpes/{id}/connected-devices',
  summary: 'List devices connected to the CPE',
  tags: ['CPE'],
  security: [{ bearerAuth: [] }],
  request: { params: getCpeParamsSchema },
  responses: {
    200: { description: 'Connected hosts list', content: { 'application/json': { schema: z.any() } } },
  },
});

registry.registerPath({
  method: 'get',
  path: '/api/cpes/{id}/ports',
  summary: 'Get CPE port status and stats',
  tags: ['CPE'],
  security: [{ bearerAuth: [] }],
  request: { params: getCpeParamsSchema },
  responses: {
    200: { description: 'Ports information', content: { 'application/json': { schema: z.any() } } },
  },
});

registry.registerPath({
  method: 'get',
  path: '/api/cpes/{id}/logs',
  summary: 'Get CPE event logs',
  tags: ['CPE'],
  security: [{ bearerAuth: [] }],
  request: { params: getCpeParamsSchema },
  responses: {
    200: { description: 'Device logs', content: { 'application/json': { schema: z.any() } } },
  },
});

registry.registerPath({
  method: 'get',
  path: '/api/cpes/{id}/location',
  summary: 'Get CPE geographic location',
  tags: ['CPE'],
  security: [{ bearerAuth: [] }],
  request: { params: getCpeParamsSchema },
  responses: {
    200: { description: 'Location data', content: { 'application/json': { schema: z.any() } } },
  },
});

registry.registerPath({
  method: 'get',
  path: '/api/cpes/{id}/discovery',
  summary: 'Get network discovery data',
  tags: ['CPE'],
  security: [{ bearerAuth: [] }],
  request: { params: getCpeParamsSchema },
  responses: {
    200: { description: 'Discovery data', content: { 'application/json': { schema: z.any() } } },
  },
});

registry.registerPath({
  method: 'post',
  path: '/api/cpes/{id}/diagnostics/ping',
  summary: 'Run ping diagnostic',
  tags: ['CPE Diagnostics'],
  security: [{ bearerAuth: [] }],
  request: {
    params: getCpeParamsSchema,
    body: { content: { 'application/json': { schema: pingDiagnosticSchema.omit({ id: true }) } } },
  },
  responses: {
    202: { description: 'Ping diagnostic initiated', content: { 'application/json': { schema: z.any() } } },
  },
});

registry.registerPath({
  method: 'post',
  path: '/api/cpes/{id}/diagnostics/traceroute',
  summary: 'Run traceroute diagnostic',
  tags: ['CPE Diagnostics'],
  security: [{ bearerAuth: [] }],
  request: {
    params: getCpeParamsSchema,
    body: { content: { 'application/json': { schema: tracerouteDiagnosticSchema.omit({ id: true }) } } },
  },
  responses: {
    202: { description: 'Traceroute initiated', content: { 'application/json': { schema: z.any() } } },
  },
});

registry.registerPath({
  method: 'get',
  path: '/api/cpes/{id}/diagnostics/{type}',
  summary: 'Get diagnostic results',
  tags: ['CPE Diagnostics'],
  security: [{ bearerAuth: [] }],
  request: { params: getDiagnosticParamsSchema },
  responses: {
    200: { description: 'Diagnostic results', content: { 'application/json': { schema: z.any() } } },
  },
});

registry.registerPath({
  method: 'get',
  path: '/api/cpes/{id}/rpc-parameters',
  summary: 'List writable TR-069 parameters',
  tags: ['CPE'],
  security: [{ bearerAuth: [] }],
  request: { params: getCpeParamsSchema },
  responses: {
    200: { description: 'RPC parameters', content: { 'application/json': { schema: z.any() } } },
  },
});

registry.registerPath({
  method: 'post',
  path: '/api/cpes/custom-rpc',
  summary: 'Execute custom TR-069 RPC',
  tags: ['CPE'],
  security: [{ bearerAuth: [] }],
  request: {
    body: { content: { 'application/json': { schema: z.object({ deviceId: z.string(), rpc: z.string(), params: z.any().optional() }) } } },
  },
  responses: {
    200: { description: 'RPC result', content: { 'application/json': { schema: z.any() } } },
  },
});

registry.registerPath({
  method: 'post',
  path: '/api/cpes/schedule',
  summary: 'Schedule a device task',
  tags: ['CPE'],
  security: [{ bearerAuth: [] }],
  request: {
    body: { content: { 'application/json': { schema: z.object({ deviceId: z.string(), action: z.string() }) } } },
  },
  responses: {
    201: { description: 'Task scheduled', content: { 'application/json': { schema: z.any() } } },
  },
});

registry.registerPath({
  method: 'get',
  path: '/api/cpes/{id}/wifi',
  summary: 'Get Wi-Fi settings',
  tags: ['Wi-Fi'],
  security: [{ bearerAuth: [] }],
  request: { params: getCpeParamsSchema },
  responses: {
    200: { description: 'Wi-Fi configuration', content: { 'application/json': { schema: z.any() } } },
  },
});

registry.registerPath({
  method: 'post',
  path: '/api/cpes/{id}/wifi/{band}',
  summary: 'Update Wi-Fi configuration for a band',
  tags: ['Wi-Fi'],
  security: [{ bearerAuth: [] }],
  request: {
    params: z.object({ id: deviceId, band: z.string() }),
    body: { content: { 'application/json': { schema: z.any() } } },
  },
  responses: {
    202: { description: 'Wi-Fi update enqueued', content: { 'application/json': { schema: z.object({ jobId: z.string() }) } } },
  },
});

registry.registerPath({
  method: 'get',
  path: '/api/cpes/{id}/wifi/job/{jobId}',
  summary: 'Check Wi-Fi update job status',
  tags: ['Wi-Fi'],
  security: [{ bearerAuth: [] }],
  request: { params: z.object({ id: deviceId, jobId: z.string() }) },
  responses: {
    200: { description: 'Job status', content: { 'application/json': { schema: z.any() } } },
  },
});

registry.registerPath({
  method: 'post',
  path: '/api/cpes/{id}/wifi/password',
  summary: 'Update Wi-Fi password (deprecated)',
  tags: ['Wi-Fi'],
  security: [{ bearerAuth: [] }],
  request: { params: getCpeParamsSchema },
  responses: {
    200: { description: 'Password updated', content: { 'application/json': { schema: SuccessMessage } } },
  },
});

registry.registerPath({
  method: 'post',
  path: '/api/cpes/{id}/wifi/channel',
  summary: 'Update Wi-Fi channel (deprecated)',
  tags: ['Wi-Fi'],
  security: [{ bearerAuth: [] }],
  request: { params: getCpeParamsSchema },
  responses: {
    200: { description: 'Channel updated', content: { 'application/json': { schema: SuccessMessage } } },
  },
});

registry.registerPath({
  method: 'get',
  path: '/api/audit',
  summary: 'List audit logs',
  tags: ['Audit'],
  security: [{ bearerAuth: [] }],
  request: { query: paginationSchema },
  responses: {
    200: { description: 'Paginated audit logs', content: { 'application/json': { schema: z.any() } } },
  },
});

registry.registerPath({
  method: 'get',
  path: '/api/audit/device/{deviceId}',
  summary: 'Get audit logs by device',
  tags: ['Audit'],
  security: [{ bearerAuth: [] }],
  request: { params: z.object({ deviceId: z.string() }) },
  responses: {
    200: { description: 'Device audit logs', content: { 'application/json': { schema: z.any() } } },
  },
});

registry.registerPath({
  method: 'get',
  path: '/api/monitoring/history/{serialNumber}',
  summary: 'Get monitoring history for a device',
  tags: ['Monitoring'],
  security: [{ bearerAuth: [] }],
  request: { params: z.object({ serialNumber: z.string() }) },
  responses: {
    200: { description: 'Metrics history', content: { 'application/json': { schema: z.any() } } },
  },
});

registry.registerPath({
  method: 'get',
  path: '/api/monitoring/alerts/active',
  summary: 'List active alerts',
  tags: ['Monitoring'],
  security: [{ bearerAuth: [] }],
  responses: {
    200: { description: 'Active alerts list', content: { 'application/json': { schema: z.any() } } },
  },
});

registry.registerPath({
  method: 'get',
  path: '/api/monitoring/summary',
  summary: 'Get monitoring summary',
  tags: ['Monitoring'],
  security: [{ bearerAuth: [] }],
  responses: {
    200: { description: 'Summary statistics', content: { 'application/json': { schema: z.any() } } },
  },
});

registry.registerPath({
  method: 'get',
  path: '/api/monitoring/integrations',
  summary: 'Check integration health',
  tags: ['Monitoring'],
  security: [{ bearerAuth: [] }],
  responses: {
    200: { description: 'Integration statuses', content: { 'application/json': { schema: z.any() } } },
  },
});

registry.registerPath({
  method: 'post',
  path: '/api/bulk-actions',
  summary: 'Create a bulk action',
  tags: ['Bulk Actions'],
  security: [{ bearerAuth: [] }],
  request: {
    body: { content: { 'application/json': { schema: z.any() } } },
  },
  responses: {
    201: { description: 'Bulk action created', content: { 'application/json': { schema: z.any() } } },
  },
});

registry.registerPath({
  method: 'get',
  path: '/api/bulk-actions',
  summary: 'List bulk actions',
  tags: ['Bulk Actions'],
  security: [{ bearerAuth: [] }],
  responses: {
    200: { description: 'Bulk actions list', content: { 'application/json': { schema: z.any() } } },
  },
});

registry.registerPath({
  method: 'delete',
  path: '/api/bulk-actions/{id}',
  summary: 'Delete a bulk action',
  tags: ['Bulk Actions'],
  security: [{ bearerAuth: [] }],
  request: { params: z.object({ id: deviceId }) },
  responses: {
    200: { description: 'Bulk action deleted', content: { 'application/json': { schema: SuccessMessage } } },
  },
});

registry.registerPath({
  method: 'get',
  path: '/api/templates',
  summary: 'List templates',
  tags: ['Templates'],
  security: [{ bearerAuth: [] }],
  responses: {
    200: { description: 'Templates list', content: { 'application/json': { schema: z.any() } } },
  },
});

registry.registerPath({
  method: 'post',
  path: '/api/templates',
  summary: 'Create a template',
  tags: ['Templates'],
  security: [{ bearerAuth: [] }],
  request: {
    body: { content: { 'application/json': { schema: z.any() } } },
  },
  responses: {
    201: { description: 'Template created', content: { 'application/json': { schema: z.any() } } },
  },
});

registry.registerPath({
  method: 'put',
  path: '/api/templates/{id}',
  summary: 'Update a template',
  tags: ['Templates'],
  security: [{ bearerAuth: [] }],
  request: { params: z.object({ id: deviceId }) },
  responses: {
    200: { description: 'Template updated', content: { 'application/json': { schema: z.any() } } },
  },
});

registry.registerPath({
  method: 'delete',
  path: '/api/templates/{id}',
  summary: 'Delete a template',
  tags: ['Templates'],
  security: [{ bearerAuth: [] }],
  request: { params: z.object({ id: deviceId }) },
  responses: {
    200: { description: 'Template deleted', content: { 'application/json': { schema: SuccessMessage } } },
  },
});

registry.registerPath({
  method: 'post',
  path: '/api/templates/apply',
  summary: 'Apply templates in bulk',
  tags: ['Templates'],
  security: [{ bearerAuth: [] }],
  request: {
    body: { content: { 'application/json': { schema: z.any() } } },
  },
  responses: {
    200: { description: 'Templates applied', content: { 'application/json': { schema: z.any() } } },
  },
});

registry.registerPath({
  method: 'get',
  path: '/api/message-templates',
  summary: 'List message templates',
  tags: ['Message Templates'],
  security: [{ bearerAuth: [] }],
  responses: {
    200: { description: 'Message templates list', content: { 'application/json': { schema: z.any() } } },
  },
});

registry.registerPath({
  method: 'get',
  path: '/api/message-templates/{id}',
  summary: 'Get message template by ID',
  tags: ['Message Templates'],
  security: [{ bearerAuth: [] }],
  request: { params: z.object({ id: deviceId }) },
  responses: {
    200: { description: 'Message template details', content: { 'application/json': { schema: z.any() } } },
  },
});

registry.registerPath({
  method: 'post',
  path: '/api/message-templates',
  summary: 'Create a message template',
  tags: ['Message Templates'],
  security: [{ bearerAuth: [] }],
  request: {
    body: { content: { 'application/json': { schema: z.any() } } },
  },
  responses: {
    201: { description: 'Message template created', content: { 'application/json': { schema: z.any() } } },
  },
});

registry.registerPath({
  method: 'put',
  path: '/api/message-templates/{id}',
  summary: 'Update a message template',
  tags: ['Message Templates'],
  security: [{ bearerAuth: [] }],
  request: { params: z.object({ id: deviceId }) },
  responses: {
    200: { description: 'Message template updated', content: { 'application/json': { schema: z.any() } } },
  },
});

registry.registerPath({
  method: 'delete',
  path: '/api/message-templates/{id}',
  summary: 'Delete a message template',
  tags: ['Message Templates'],
  security: [{ bearerAuth: [] }],
  request: { params: z.object({ id: deviceId }) },
  responses: {
    200: { description: 'Message template deleted', content: { 'application/json': { schema: SuccessMessage } } },
  },
});

registry.registerPath({
  method: 'get',
  path: '/api/map/cpes',
  summary: 'Get CPE locations for map',
  tags: ['Map'],
  security: [{ bearerAuth: [] }],
  responses: {
    200: { description: 'CPE geo-coordinates', content: { 'application/json': { schema: z.any() } } },
  },
});

registry.registerPath({
  method: 'post',
  path: '/api/automations/hook',
  summary: 'Receive GenieACS hook (public)',
  tags: ['Provisioning'],
  responses: {
    200: { description: 'Hook processed', content: { 'application/json': { schema: SuccessMessage } } },
  },
});

registry.registerPath({
  method: 'get',
  path: '/api/automations',
  summary: 'List automation rules',
  tags: ['Provisioning'],
  security: [{ bearerAuth: [] }],
  responses: {
    200: { description: 'Automations list', content: { 'application/json': { schema: z.any() } } },
  },
});

registry.registerPath({
  method: 'post',
  path: '/api/automations',
  summary: 'Create an automation rule',
  tags: ['Provisioning'],
  security: [{ bearerAuth: [] }],
  request: {
    body: { content: { 'application/json': { schema: z.any() } } },
  },
  responses: {
    201: { description: 'Automation created', content: { 'application/json': { schema: z.any() } } },
  },
});

registry.registerPath({
  method: 'patch',
  path: '/api/automations/{id}/toggle',
  summary: 'Toggle automation rule status',
  tags: ['Provisioning'],
  security: [{ bearerAuth: [] }],
  request: { params: z.object({ id: deviceId }) },
  responses: {
    200: { description: 'Automation toggled', content: { 'application/json': { schema: z.any() } } },
  },
});

registry.registerPath({
  method: 'get',
  path: '/api/credentials',
  summary: 'List credentials',
  tags: ['Credentials'],
  security: [{ bearerAuth: [] }],
  responses: {
    200: { description: 'Credentials list', content: { 'application/json': { schema: z.any() } } },
  },
});

registry.registerPath({
  method: 'post',
  path: '/api/credentials',
  summary: 'Create a credential',
  tags: ['Credentials'],
  security: [{ bearerAuth: [] }],
  request: {
    body: { content: { 'application/json': { schema: z.any() } } },
  },
  responses: {
    201: { description: 'Credential created', content: { 'application/json': { schema: z.any() } } },
  },
});

registry.registerPath({
  method: 'get',
  path: '/api/credentials/{id}',
  summary: 'Get credential by ID',
  tags: ['Credentials'],
  security: [{ bearerAuth: [] }],
  request: { params: z.object({ id: deviceId }) },
  responses: {
    200: { description: 'Credential details', content: { 'application/json': { schema: z.any() } } },
  },
});

registry.registerPath({
  method: 'put',
  path: '/api/credentials/{id}',
  summary: 'Update a credential',
  tags: ['Credentials'],
  security: [{ bearerAuth: [] }],
  request: { params: z.object({ id: deviceId }) },
  responses: {
    200: { description: 'Credential updated', content: { 'application/json': { schema: z.any() } } },
  },
});

registry.registerPath({
  method: 'delete',
  path: '/api/credentials/{id}',
  summary: 'Delete a credential',
  tags: ['Credentials'],
  security: [{ bearerAuth: [] }],
  request: { params: z.object({ id: deviceId }) },
  responses: {
    200: { description: 'Credential deleted', content: { 'application/json': { schema: SuccessMessage } } },
  },
});

registry.registerPath({
  method: 'get',
  path: '/api/profiles',
  summary: 'List profiles',
  tags: ['Profiles'],
  security: [{ bearerAuth: [] }],
  responses: {
    200: { description: 'Profiles list', content: { 'application/json': { schema: z.any() } } },
  },
});

registry.registerPath({
  method: 'post',
  path: '/api/profiles',
  summary: 'Create a profile',
  tags: ['Profiles'],
  security: [{ bearerAuth: [] }],
  request: {
    body: { content: { 'application/json': { schema: z.any() } } },
  },
  responses: {
    201: { description: 'Profile created', content: { 'application/json': { schema: z.any() } } },
  },
});

registry.registerPath({
  method: 'delete',
  path: '/api/profiles/{id}',
  summary: 'Delete a profile',
  tags: ['Profiles'],
  security: [{ bearerAuth: [] }],
  request: { params: z.object({ id: deviceId }) },
  responses: {
    200: { description: 'Profile deleted', content: { 'application/json': { schema: SuccessMessage } } },
  },
});

registry.registerPath({
  method: 'get',
  path: '/api/files',
  summary: 'List uploaded files',
  tags: ['Files'],
  security: [{ bearerAuth: [] }],
  responses: {
    200: { description: 'Files list', content: { 'application/json': { schema: z.any() } } },
  },
});

registry.registerPath({
  method: 'post',
  path: '/api/files',
  summary: 'Upload a file',
  tags: ['Files'],
  security: [{ bearerAuth: [] }],
  request: {
    body: { content: { 'multipart/form-data': { schema: z.any() } } },
  },
  responses: {
    201: { description: 'File uploaded', content: { 'application/json': { schema: z.any() } } },
  },
});

registry.registerPath({
  method: 'delete',
  path: '/api/files/{id}',
  summary: 'Delete a file',
  tags: ['Files'],
  security: [{ bearerAuth: [] }],
  request: { params: z.object({ id: deviceId }) },
  responses: {
    200: { description: 'File deleted', content: { 'application/json': { schema: SuccessMessage } } },
  },
});

registry.registerPath({
  method: 'get',
  path: '/api/users',
  summary: 'List users',
  tags: ['Users'],
  security: [{ bearerAuth: [] }],
  responses: {
    200: { description: 'Users list', content: { 'application/json': { schema: z.any() } } },
  },
});

registry.registerPath({
  method: 'post',
  path: '/api/users',
  summary: 'Create a user',
  tags: ['Users'],
  security: [{ bearerAuth: [] }],
  request: {
    body: { content: { 'application/json': { schema: z.any() } } },
  },
  responses: {
    201: { description: 'User created', content: { 'application/json': { schema: z.any() } } },
  },
});

registry.registerPath({
  method: 'put',
  path: '/api/users/{id}',
  summary: 'Update a user',
  tags: ['Users'],
  security: [{ bearerAuth: [] }],
  request: { params: z.object({ id: deviceId }) },
  responses: {
    200: { description: 'User updated', content: { 'application/json': { schema: z.any() } } },
  },
});

registry.registerPath({
  method: 'delete',
  path: '/api/users/{id}',
  summary: 'Delete a user',
  tags: ['Users'],
  security: [{ bearerAuth: [] }],
  request: { params: z.object({ id: deviceId }) },
  responses: {
    200: { description: 'User deleted', content: { 'application/json': { schema: SuccessMessage } } },
  },
});

registry.registerPath({
  method: 'get',
  path: '/api/users/levels',
  summary: 'List access levels',
  tags: ['Users'],
  security: [{ bearerAuth: [] }],
  responses: {
    200: { description: 'Access levels list', content: { 'application/json': { schema: z.any() } } },
  },
});

registry.registerPath({
  method: 'get',
  path: '/api/services/definitions',
  summary: 'List service definitions',
  tags: ['Services'],
  security: [{ bearerAuth: [] }],
  responses: {
    200: { description: 'Service definitions list', content: { 'application/json': { schema: z.any() } } },
  },
});

registry.registerPath({
  method: 'get',
  path: '/api/services/definitions/{id}',
  summary: 'Get service definition',
  tags: ['Services'],
  security: [{ bearerAuth: [] }],
  request: { params: z.object({ id: deviceId }) },
  responses: {
    200: { description: 'Service definition details', content: { 'application/json': { schema: z.any() } } },
  },
});

registry.registerPath({
  method: 'post',
  path: '/api/services/definitions',
  summary: 'Create service definition',
  tags: ['Services'],
  security: [{ bearerAuth: [] }],
  request: {
    body: { content: { 'application/json': { schema: z.any() } } },
  },
  responses: {
    201: { description: 'Service definition created', content: { 'application/json': { schema: z.any() } } },
  },
});

registry.registerPath({
  method: 'put',
  path: '/api/services/definitions/{id}',
  summary: 'Update service definition',
  tags: ['Services'],
  security: [{ bearerAuth: [] }],
  request: { params: z.object({ id: deviceId }) },
  responses: {
    200: { description: 'Service definition updated', content: { 'application/json': { schema: z.any() } } },
  },
});

registry.registerPath({
  method: 'delete',
  path: '/api/services/definitions/{id}',
  summary: 'Delete service definition',
  tags: ['Services'],
  security: [{ bearerAuth: [] }],
  request: { params: z.object({ id: deviceId }) },
  responses: {
    200: { description: 'Service definition deleted', content: { 'application/json': { schema: SuccessMessage } } },
  },
});

registry.registerPath({
  method: 'get',
  path: '/api/services/instances',
  summary: 'List service instances',
  tags: ['Services'],
  security: [{ bearerAuth: [] }],
  responses: {
    200: { description: 'Service instances list', content: { 'application/json': { schema: z.any() } } },
  },
});

registry.registerPath({
  method: 'get',
  path: '/api/services/instances/{id}',
  summary: 'Get service instance',
  tags: ['Services'],
  security: [{ bearerAuth: [] }],
  request: { params: z.object({ id: deviceId }) },
  responses: {
    200: { description: 'Service instance details', content: { 'application/json': { schema: z.any() } } },
  },
});

registry.registerPath({
  method: 'post',
  path: '/api/services/instances',
  summary: 'Create service instance',
  tags: ['Services'],
  security: [{ bearerAuth: [] }],
  request: {
    body: { content: { 'application/json': { schema: z.any() } } },
  },
  responses: {
    201: { description: 'Service instance created', content: { 'application/json': { schema: z.any() } } },
  },
});

registry.registerPath({
  method: 'post',
  path: '/api/services/instances/{id}/retry',
  summary: 'Retry service instance',
  tags: ['Services'],
  security: [{ bearerAuth: [] }],
  request: { params: z.object({ id: deviceId }) },
  responses: {
    200: { description: 'Retry initiated', content: { 'application/json': { schema: z.any() } } },
  },
});

registry.registerPath({
  method: 'post',
  path: '/api/services/validate-script',
  summary: 'Validate a script',
  tags: ['Services'],
  security: [{ bearerAuth: [] }],
  request: {
    body: { content: { 'application/json': { schema: z.any() } } },
  },
  responses: {
    200: { description: 'Validation result', content: { 'application/json': { schema: z.any() } } },
  },
});

registry.registerPath({
  method: 'post',
  path: '/api/services/test-script',
  summary: 'Test a script against a device',
  tags: ['Services'],
  security: [{ bearerAuth: [] }],
  request: {
    body: { content: { 'application/json': { schema: z.any() } } },
  },
  responses: {
    200: { description: 'Test result', content: { 'application/json': { schema: z.any() } } },
  },
});

registry.registerPath({
  method: 'get',
  path: '/api/settings',
  summary: 'Get settings',
  tags: ['Settings'],
  security: [{ bearerAuth: [] }],
  responses: {
    200: { description: 'Settings object', content: { 'application/json': { schema: z.any() } } },
  },
});

registry.registerPath({
  method: 'post',
  path: '/api/settings',
  summary: 'Create settings entry',
  tags: ['Settings'],
  security: [{ bearerAuth: [] }],
  request: {
    body: { content: { 'application/json': { schema: z.any() } } },
  },
  responses: {
    201: { description: 'Settings created', content: { 'application/json': { schema: z.any() } } },
  },
});

registry.registerPath({
  method: 'put',
  path: '/api/settings',
  summary: 'Update settings',
  tags: ['Settings'],
  security: [{ bearerAuth: [] }],
  request: {
    body: { content: { 'application/json': { schema: z.any() } } },
  },
  responses: {
    200: { description: 'Settings updated', content: { 'application/json': { schema: z.any() } } },
  },
});

registry.registerPath({
  method: 'delete',
  path: '/api/settings',
  summary: 'Delete settings',
  tags: ['Settings'],
  security: [{ bearerAuth: [] }],
  responses: {
    200: { description: 'Settings deleted', content: { 'application/json': { schema: SuccessMessage } } },
  },
});

registry.registerPath({
  method: 'get',
  path: '/api/firmwares',
  summary: 'List firmware files',
  tags: ['Firmware'],
  security: [{ bearerAuth: [] }],
  responses: {
    200: { description: 'Firmware list', content: { 'application/json': { schema: z.any() } } },
  },
});

registry.registerPath({
  method: 'post',
  path: '/api/firmwares/upload',
  summary: 'Upload firmware metadata',
  tags: ['Firmware'],
  security: [{ bearerAuth: [] }],
  request: {
    body: { content: { 'multipart/form-data': { schema: firmwareUploadSchema } } },
  },
  responses: {
    201: { description: 'Firmware uploaded', content: { 'application/json': { schema: z.any() } } },
  },
});

registry.registerPath({
  method: 'post',
  path: '/api/firmwares/bulk-update',
  summary: 'Bulk firmware update',
  tags: ['Firmware'],
  security: [{ bearerAuth: [] }],
  request: {
    body: { content: { 'application/json': { schema: bulkFirmwareUpdateSchema } } },
  },
  responses: {
    202: { description: 'Bulk update initiated', content: { 'application/json': { schema: z.any() } } },
  },
});

registry.registerPath({
  method: 'get',
  path: '/api/backups/device/{deviceId}',
  summary: 'List backups for a device',
  tags: ['Backups'],
  security: [{ bearerAuth: [] }],
  request: { params: listBackupsParamsSchema },
  responses: {
    200: { description: 'Backups list', content: { 'application/json': { schema: z.any() } } },
  },
});

registry.registerPath({
  method: 'post',
  path: '/api/backups/request',
  summary: 'Request a device backup',
  tags: ['Backups'],
  security: [{ bearerAuth: [] }],
  request: {
    body: { content: { 'application/json': { schema: requestBackupSchema } } },
  },
  responses: {
    202: { description: 'Backup requested', content: { 'application/json': { schema: z.any() } } },
  },
});

registry.registerPath({
  method: 'post',
  path: '/api/backups/mass-backup',
  summary: 'Request backup for multiple devices',
  tags: ['Backups'],
  security: [{ bearerAuth: [] }],
  request: {
    body: { content: { 'application/json': { schema: massBackupSchema } } },
  },
  responses: {
    202: { description: 'Mass backup requested', content: { 'application/json': { schema: z.any() } } },
  },
});

registry.registerPath({
  method: 'get',
  path: '/api/backups/download-url/{id}',
  summary: 'Get backup download URL',
  tags: ['Backups'],
  security: [{ bearerAuth: [] }],
  request: { params: getDownloadUrlParamsSchema },
  responses: {
    200: { description: 'Download URL', content: { 'application/json': { schema: z.any() } } },
  },
});

registry.registerPath({
  method: 'post',
  path: '/api/backups/restore/{id}',
  summary: 'Restore a device backup',
  tags: ['Backups'],
  security: [{ bearerAuth: [] }],
  request: { params: restoreBackupParamsSchema },
  responses: {
    200: { description: 'Restore initiated', content: { 'application/json': { schema: z.any() } } },
  },
});

registry.registerPath({
  method: 'post',
  path: '/api/webhooks/ixc',
  summary: 'Receive IXC Soft webhook',
  tags: ['Webhooks'],
  responses: {
    200: { description: 'Webhook processed', content: { 'application/json': { schema: SuccessMessage } } },
  },
});

export function generateOpenApiDoc(): OpenAPIObject {
  const generator = new OpenApiGeneratorV3(registry.definitions);
  return generator.generateDocument({
    openapi: '3.0.3',
    info: {
      title: 'TR-069 ACS API',
      version: '1.0.0',
      description:
        'API de gerenciamento de CPEs TR-069. Documentacao gerada automaticamente a partir dos schemas Zod.',
    },
    servers: [
      { url: 'http://localhost:3001', description: 'Desenvolvimento local' },
    ],
  });
}
