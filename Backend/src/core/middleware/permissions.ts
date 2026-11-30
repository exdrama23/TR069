/**
 * Catálogo de permissões do sistema.
 *
 * Formato: `<recurso>:<ação>`.
 * - `*` concede todas as permissões (usado pelo nível Administrador).
 * - `<recurso>:*` concede todas as ações de um recurso.
 *
 * As permissões ficam no AccessLevel (`modules/auth/auth.model.ts`) e são
 * assinadas no access token no momento do login/refresh.
 */
export const PERMISSIONS = {
    ALL: "*",

    AUDIT_VIEW: "audit:view",

    BACKUP_VIEW: "backup:view",
    BACKUP_MANAGE: "backup:manage",

    BULK_ACTION_VIEW: "bulk-action:view",
    BULK_ACTION_MANAGE: "bulk-action:manage",

    CPE_VIEW: "cpe:view",
    CPE_MANAGE: "cpe:manage",
    CPE_EXECUTE: "cpe:execute",

    CREDENTIAL_VIEW: "credential:view",
    CREDENTIAL_MANAGE: "credential:manage",

    CSV_IMPORT_VIEW: "csv-import:view",
    CSV_IMPORT_MANAGE: "csv-import:manage",

    FILE_VIEW: "file:view",
    FILE_MANAGE: "file:manage",

    FIRMWARE_VIEW: "firmware:view",
    FIRMWARE_MANAGE: "firmware:manage",

    MAP_VIEW: "map:view",

    MESSAGE_TEMPLATE_VIEW: "message-template:view",
    MESSAGE_TEMPLATE_MANAGE: "message-template:manage",

    MONITORING_VIEW: "monitoring:view",

    PROFILE_VIEW: "profile:view",
    PROFILE_MANAGE: "profile:manage",

    PROVISIONING_VIEW: "provisioning:view",
    PROVISIONING_MANAGE: "provisioning:manage",

    SERVICE_VIEW: "service:view",
    SERVICE_MANAGE: "service:manage",
    SERVICE_EXECUTE: "service:execute",

    SETTINGS_VIEW: "settings:view",
    SETTINGS_MANAGE: "settings:manage",

    STATUS_VIEW: "status:view",

    TEMPLATE_VIEW: "template:view",
    TEMPLATE_MANAGE: "template:manage",

    USER_VIEW: "user:view",
    USER_MANAGE: "user:manage",

    WIFI_VIEW: "wifi:view",
    WIFI_MANAGE: "wifi:manage",
} as const;

export type Permission = (typeof PERMISSIONS)[keyof typeof PERMISSIONS];

/**
 * Permissões do nível padrão atribuído a novos cadastros.
 * Somente leitura: o usuário enxerga o inventário, mas não altera nada.
 */
export const READ_ONLY_PERMISSIONS: Permission[] = [
    PERMISSIONS.STATUS_VIEW,
    PERMISSIONS.CPE_VIEW,
    PERMISSIONS.WIFI_VIEW,
    PERMISSIONS.MONITORING_VIEW,
    PERMISSIONS.MAP_VIEW,
];

/** Verifica uma permissão, respeitando `*` e `<recurso>:*`. */
export function hasPermission(
    granted: readonly string[] | null | undefined,
    required: string,
): boolean {
    if (!granted || granted.length === 0) return false;

    return granted.some(permission => {
        if (permission === PERMISSIONS.ALL || permission === required) return true;
        return permission.endsWith(":*") && required.startsWith(permission.slice(0, -1));
    });
}

/** Todas as permissões informadas precisam estar presentes. */
export function hasEveryPermission(
    granted: readonly string[] | null | undefined,
    required: readonly string[],
): boolean {
    return required.every(permission => hasPermission(granted, permission));
}
