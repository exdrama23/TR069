# src/shared/enums/

**⚠️ Pasta vazia atualmente.**

Reservada para **Enums globais** — constantes do tipo enum que são compartilhadas entre módulos.

---

## O que colocar aqui

Enums que são usados em **2+ módulos** devem ficar aqui para evitar duplicação.

### Exemplo esperado — Status de dispositivo

```ts
// shared/enums/device-status.enum.ts
export const DeviceStatus = {
  ONLINE: 'Online',
  OFFLINE: 'Offline',
  WARNING: 'Warning',
  PENDING: 'Pending',
} as const;

export type DeviceStatusType = (typeof DeviceStatus)[keyof typeof DeviceStatus];
```

### Exemplo esperado — Níveis de acesso

```ts
// shared/enums/access-level.enum.ts
export const AccessLevel = {
  ADMIN: 'Administrator',
  SUPERVISOR: 'Supervisor',
  TECHNICIAN: 'Technician',
  VIEWER: 'Viewer',
} as const;

export type AccessLevelType = (typeof AccessLevel)[keyof typeof AccessLevel];
```

### Exemplo esperado — Ações de auditoria

```ts
// shared/enums/audit-action.enum.ts
export const AuditAction = {
  REBOOT: 'Reboot Device',
  SYNC: 'Sync Device',
  FIRMWARE_UPGRADE: 'Firmware Upgrade',
  WIFI_UPDATE: 'Wifi Update',
  DELETE: 'Delete CPE',
  LOGIN: 'User Login',
} as const;

export type AuditActionType = (typeof AuditAction)[keyof typeof AuditAction];
```

### Como usar com Zod:

```ts
import { z } from 'zod';
import { DeviceStatus } from '../../shared/enums/device-status.enum';

const deviceStatusSchema = z.enum([
  DeviceStatus.ONLINE,
  DeviceStatus.OFFLINE,
  DeviceStatus.WARNING,
  DeviceStatus.PENDING,
]);
```

---

## Quando criar um enum aqui

- O valor é usado em **2+ arquivos** em módulos diferentes
- O valor representa um **conceito de negócio** (status, nível, tipo)
- Você quer **evitar magic strings** espalhadas pelo código

Se o enum é usado apenas dentro de um único módulo, mantenha-o lá (ex: em `modules/meu-modulo/types/`).
