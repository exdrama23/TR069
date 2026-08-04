import type { OpenAPIObject } from 'openapi3-ts/oas30';
import { OpenApiGeneratorV3 } from '@asteasolutions/zod-to-openapi';
import { env } from '../../../config/env.config';
import { registry } from './registry';
import './components';

import { registerAuthRoutes }            from '../../../modules/auth/auth.openapi';
import { registerCpeRoutes }             from '../../../modules/cpe/cpe.openapi';
import { registerAuditRoutes }           from '../../../modules/audit/audit.openapi';
import { registerBackupRoutes }          from '../../../modules/backup/backup.openapi';
import { registerBulkActionRoutes }      from '../../../modules/bulk-action/bulk-action.openapi';
import { registerCredentialRoutes }      from '../../../modules/credential/credential.openapi';
import { registerFileRoutes }            from '../../../modules/file/file.openapi';
import { registerFirmwareRoutes }        from '../../../modules/firmware/firmware.openapi';
import { registerMapRoutes }             from '../../../modules/map/map.openapi';
import { registerMessageTemplateRoutes } from '../../../modules/message-template/message-template.openapi';
import { registerMonitoringRoutes }      from '../../../modules/monitoring/monitoring.openapi';
import { registerNotificationRoutes }    from '../../../modules/notification/notification.openapi';
import { registerProfileRoutes }         from '../../../modules/profile/profile.openapi';
import { registerProvisioningRoutes }    from '../../../modules/provisioning/provisioning.openapi';
import { registerServiceRoutes }         from '../../../modules/service/service.openapi';
import { registerSettingsRoutes }        from '../../../modules/settings/settings.openapi';
import { registerTemplateRoutes }        from '../../../modules/template/template.openapi';
import { registerUserRoutes }            from '../../../modules/user/user.openapi';
import { registerWebhookRoutes }         from '../../../modules/webhook/webhook.openapi';
import { registerWifiRoutes }            from '../../../modules/wifi/wifi.openapi';

const modules = [
  registerAuthRoutes,
  registerCpeRoutes,
  registerAuditRoutes,
  registerBackupRoutes,
  registerBulkActionRoutes,
  registerCredentialRoutes,
  registerFileRoutes,
  registerFirmwareRoutes,
  registerMapRoutes,
  registerMessageTemplateRoutes,
  registerMonitoringRoutes,
  registerNotificationRoutes,
  registerProfileRoutes,
  registerProvisioningRoutes,
  registerServiceRoutes,
  registerSettingsRoutes,
  registerTemplateRoutes,
  registerUserRoutes,
  registerWebhookRoutes,
  registerWifiRoutes,
];

modules.forEach((register) => register());

export function generateOpenApiDoc(): OpenAPIObject {
  const generator = new OpenApiGeneratorV3(registry.definitions);
  const serverUrl = env.NODE_ENV === 'production' 
    ? `https://api.seudominio.com.br` 
    : `http://localhost:${env.PORT}`;

  return generator.generateDocument({
    openapi: '3.0.3',
    info: {
      title: 'TR-069 ACS API',
      version: '1.0.0',
      description: 'API de gerenciamento de CPEs TR-069. Documentação gerada automaticamente a partir dos schemas Zod.',
    },
    servers: [
      { 
        url: serverUrl, 
        description: env.NODE_ENV === 'production' ? 'Servidor de Produção' : 'Desenvolvimento local' 
      },
    ],
  });
}