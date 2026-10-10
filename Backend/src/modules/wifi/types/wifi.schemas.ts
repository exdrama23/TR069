/**
 * Wi-Fi Configuration Validation Schemas (Zod)
 *
 * Valida integridade de dados ANTES de enviar para o TR-069
 * Previne configurações inválidas que quebrariam o rádio
 */

import { z } from "zod";
import { VALID_CHANNELS_2_4GHZ, VALID_CHANNELS_5GHZ } from "./wifi.types";

// ============ Radio Settings Schema ============

export const WifiRadioSettingsSchema = z
    .object({
        deviceId: z.string().min(1, "Device ID is required"),
        radioIndex: z.string().regex(/^[1-2]$/, "Radio index must be 1 or 2"),
        band: z.enum(["2.4GHz", "5GHz"]),
        enable: z.boolean(),
        autoChannel: z.boolean(),
        channel: z.number().int().positive().optional().nullable(),
        bandwidth: z.enum(["20MHz", "40MHz", "80MHz", "160MHz"]),
        transmitPower: z.number().min(1).max(100, "Transmit power must be 1-100%"),
        standards: z.string().optional(),
    })
    .transform(data => {
        if (data.autoChannel) {
            return { ...data, channel: null };
        }
        return data;
    })
    .refine(
        data => {
            if (!data.autoChannel && (data.channel === undefined || data.channel === null)) {
                return false;
            }
            return true;
        },
        {
            message: "Channel is required when Auto Channel is disabled",
            path: ["channel"],
        },
    )
    .refine(
        data => {
            if (!data.autoChannel && data.channel) {
                if (data.band === "2.4GHz" && !VALID_CHANNELS_2_4GHZ.includes(data.channel)) {
                    return false;
                }
                if (data.band === "5GHz" && !VALID_CHANNELS_5GHZ.includes(data.channel)) {
                    return false;
                }
            }
            return true;
        },
        {
            message: "Invalid channel for selected band",
            path: ["channel"],
        },
    )
    .refine(
        data => {
            if (data.band === "5GHz" && data.bandwidth === "160MHz" && !data.autoChannel && data.channel) {
                const valid160MhzChannels = [36, 52, 100, 149];
                if (!valid160MhzChannels.includes(data.channel)) {
                    return false;
                }
            }
            return true;
        },
        {
            message: "Invalid bandwidth for selected channel",
            path: ["bandwidth"],
        },
    );

export const WifiAccessPointSettingsSchema = z
    .object({
        deviceId: z.string().min(1, "Device ID is required"),
        apIndex: z.string().regex(/^[1-2]$/, "AP index must be 1 or 2"),
        ssid: z
            .string()
            .min(1, "SSID cannot be empty")
            .max(32, "SSID must be 32 characters or less")
            .regex(/^[\x20-\x7E]*$/, "SSID contains invalid characters"),
        ssidAdvertisementEnabled: z.boolean(),
        securityMode: z.enum(["None", "WPA2-Personal", "WPA2/WPA3-Personal"]),
        password: z
            .string()
            .regex(/^[\x20-\x7E]*$/, "Password contains invalid characters")
            .optional()
            .nullable(),
        muMimoEnabled: z.boolean().optional(),
        apIsolationEnabled: z.boolean().optional(),
    })
    .refine(
        data => {
            if (data.password && (data.password.length < 8 || data.password.length > 63)) {
                return false;
            }
            return true;
        },
        {
            message: "Password must be 8-63 characters",
            path: ["password"],
        },
    );

// ============ Complete Wi-Fi Configuration Schema ============

export const WifiConfigPayloadSchema = z
    .object({
        deviceId: z.string().min(1, "Device ID is required"),
        radioSettings: WifiRadioSettingsSchema,
        accessPointSettings: WifiAccessPointSettingsSchema,
    })
    .refine(
        data => {
            // Garantir que radio e AP estão no mesmo índice
            return data.radioSettings.radioIndex === data.accessPointSettings.apIndex;
        },
        {
            message: "Radio and AP indices must match",
            path: ["accessPointSettings"],
        },
    );

// ============ Password Change Schema (Read-Safe) ============

export const WifiPasswordChangeSchema = z.object({
    deviceId: z.string().min(1, "Device ID is required"),
    apIndex: z.string().regex(/^[1-2]$/, "AP index must be 1 or 2"),
    newPassword: z
        .string()
        .min(8, "Password must be at least 8 characters")
        .max(63, "Password must be 63 characters or less")
        .regex(/^[\x20-\x7E]*$/, "Password contains invalid characters"),
});

// ============ Exports ============

export type WifiRadioSettings = z.infer<typeof WifiRadioSettingsSchema>;
export type WifiAccessPointSettings = z.infer<typeof WifiAccessPointSettingsSchema>;
export type WifiConfigPayload = z.infer<typeof WifiConfigPayloadSchema>;
export type WifiPasswordChange = z.infer<typeof WifiPasswordChangeSchema>;
