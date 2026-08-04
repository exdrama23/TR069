# src/tasks/

**Tarefas agendadas** (scheduled tasks) que rodam em background durante todo o ciclo de vida do servidor. São iniciadas no boot do app e executam em intervalos fixos usando `setInterval`.

---

## Arquivos

### `index.ts`

**Propósito:** Orquestrador que inicia/para todas as tarefas agendadas.

**Funções exportadas:**

| Nome | Descrição |
|------|-----------|
| `startScheduledTasks()` | Inicia todas as 5 tarefas e loga confirmação |
| `stopScheduledTasks()` | Para todas as 5 tarefas graciosamente |

**Tarefas iniciadas:**

```ts
export function startScheduledTasks(): void {
  startLogCleanup();           // Limpeza de logs antigos
  startIxcSync();              // Sincronização com IXC
  startBackupRotation();       // Rotação de backups
  startMonitoringSchedule();   // Agendamento de monitoramento
  startBulkActionScheduler();  // Scheduler de ações em massa

  logger.info('[Tasks] Todas as tarefas agendadas iniciadas');
}
```

**Chamado em `index.ts:43`:**

```ts
registerDependencies();
connectDB();
startScheduledTasks();  // ← Inicia todas as tasks após conectar no banco
```

---

### `cleanupLogs.ts`

**Propósito:** Remove logs de auditoria antigos do MongoDB para controlar o crescimento do banco.

**Funções exportadas:**

| Nome | Descrição |
|------|-----------|
| `startLogCleanup()` | Inicia task que roda a cada 24h |
| `stopLogCleanup()` | Para a task |

**Lógica esperada:** Deleta registros de `AuditLog` com mais de X dias (configurável).

---

### `syncIxc.ts`

**Propósito:** Sincroniza dados entre o sistema e o IXC Soft (ERP) em background.

**Funções exportadas:**

| Nome | Descrição |
|------|-----------|
| `startIxcSync()` | Inicia sincronização periódica |
| `stopIxcSync()` | Para a sincronização |

**Lógica esperada:** Busca contratos atualizados do IXC e atualiza dados locais.

---

### `backupRotation.ts`

**Propósito:** Gerencia rotação de backups de configuração de CPEs — remove backups antigos para liberar espaço.

**Funções exportadas:**

| Nome | Descrição |
|------|-----------|
| `startBackupRotation()` | Inicia rotação periódica |
| `stopBackupRotation()` | Para a rotação |

---

### `monitoringSchedule.ts`

**Propósito:** Agenda verificações periódicas de monitoramento nos dispositivos.

**Funções exportadas:**

| Nome | Descrição |
|------|-----------|
| `startMonitoringSchedule()` | Inicia schedule |
| `stopMonitoringSchedule()` | Para o schedule |

---

### `bulkActionScheduler.ts`

**Propósito:** Processa ações em massa agendadas (ex: reboot em lote às 3h da manhã).

**Funções exportadas:**

| Nome | Descrição |
|------|-----------|
| `startBulkActionScheduler()` | Inicia scheduler |
| `stopBulkActionScheduler()` | Para o scheduler |

---

## Estrutura de cada task

Todas seguem o mesmo padrão:

```ts
// Exemplo genérico
let intervalId: ReturnType<typeof setInterval> | null = null;

export function startMinhaTask(): void {
  if (intervalId) return;              // Evita múltiplas inicializações
  intervalId = setInterval(async () => {
    try {
      // Lógica da task
      logger.info('[MinhaTask] Executando...');
    } catch (error) {
      logger.error({ error }, '[MinhaTask] Erro na execução');
    }
  }, 24 * 60 * 60 * 1000);  // A cada 24h
}

export function stopMinhaTask(): void {
  if (intervalId) {
    clearInterval(intervalId);
    intervalId = null;
  }
}
```

## Conceito: setInterval vs. Cron

- `setInterval` é simples e não requer dependências externas
- **Limitação:** não persiste — se o servidor reiniciar, tasks perdem o schedule
- **Para produção:** considere substituir por **BullMQ repeatable jobs** ou **node-cron** que persistem os agendamentos

---

## Como modificar

- **Criar nova task:** (1) crie arquivo com `start`/`stop`, (2) importe e adicione no `index.ts`, (3) chame no `startScheduledTasks()`
- **Mudar intervalo:** altere o valor em ms do `setInterval` (ex: `60000` = 1 min, `3600000` = 1h, `86400000` = 24h)
- **Fix:** se uma task não está executando, verifique (1) se está importada no `index.ts`, (2) se `startScheduledTasks()` é chamado, (3) se não há erro silencioso no `try/catch`
