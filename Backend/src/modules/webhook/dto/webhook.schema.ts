import { z } from "zod";

export const ixcWebhookSchema = z
    .object({
        evento: z.string().optional(),
        tipo: z.string().optional(),
        id_contrato: z.string().or(z.number()).optional(),
        id_cliente: z.string().or(z.number()).optional(),
        serial: z.string().optional(),
        mac: z.string().optional(),
    })
    .passthrough();

export type IxcWebhookInput = z.infer<typeof ixcWebhookSchema>;
