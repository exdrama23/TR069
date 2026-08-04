import { z } from 'zod';

export const integrationsSchema = z.object({
  ixcActive: z.boolean().optional(),
  zabbixActive: z.boolean().optional(),
  genieAcsActive: z.boolean().optional(),
});

export const createSettingsSchema = z.object({
  systemName: z.string().min(1).optional(),
  supportEmail: z.string().email('Email inválido').optional(),
  theme: z.enum(['light', 'dark']).optional(),
  refreshInterval: z.number().int().min(5).optional(),
  integrations: integrationsSchema.optional(),
});

export const updateSettingsSchema = createSettingsSchema;

export type CreateSettingsInput = z.infer<typeof createSettingsSchema>;
export type UpdateSettingsInput = z.infer<typeof updateSettingsSchema>;
