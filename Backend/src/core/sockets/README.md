# src/core/sockets/

Comunicação **real-time** via **Socket.io**. Permite que o frontend receba eventos instantâneos dos dispositivos (ex: status change, alarme disparado) sem precisar ficar fazendo polling no backend.

---

## Arquivos

### `index.ts`

**Propósito:** Configura e gerencia o servidor Socket.io, organizando conexões por salas de dispositivo.

**Variáveis:**

| Nome | Tipo | Escopo | Descrição |
|------|------|--------|-----------|
| `io` | `SocketIOServer \| null` | Privado (módulo) | Instância do servidor Socket.io. Inicializada por `createSocketServer()` |

**Funções exportadas:**

| Nome | Parâmetros | Retorno | Descrição |
|------|------------|---------|-----------|
| `getIO()` | — | `SocketIOServer` | Retorna a instância do Socket.io. **Erro** se não foi inicializada |
| `createSocketServer(server)` | `server: http.Server` | `SocketIOServer` | Cria e configura o servidor Socket.io, registra eventos de conexão |
| `emitDeviceEvent(deviceId, event, data)` | `deviceId: string`, `event: string`, `data: unknown` | `void` | Emite um evento para **todos os sockets** na sala `device:{deviceId}` |

**Configuração do Socket.io:**

```ts
io = new SocketIOServer(server, {
  cors: {
    origin: env.CORS_ORIGIN?.split(',') || 'http://localhost:5173',
    methods: ['GET', 'POST'],
  },
  pingInterval: 25000,  // A cada 25s, servidor envia ping
  pingTimeout: 20000,   // Se sem resposta por 20s, desconecta
});
```

**Eventos de conexão:**

| Evento (cliente → servidor) | Parâmetros | Descrição |
|----------------------------|------------|-----------|
| `join:device` | `deviceId: string` | Cliente entra na sala do dispositivo (para receber atualizações) |
| `leave:device` | `deviceId: string` | Cliente sai da sala do dispositivo |

**Conceito: Sala (Room)**
- Cada dispositivo tem uma sala `device:{id}`
- Clientes entram na sala quando abrem a página de detalhe do dispositivo
- `emitDeviceEvent()` envia para todos na sala — **sem broadcast global desnecessário**
- Se o frontend abrir 3 abas do mesmo dispositivo, todas recebem o evento

**Exemplo de uso no backend (ex: após um reboot):**

```ts
import { emitDeviceEvent } from '../../core/sockets';

// Após executar o reboot:
emitDeviceEvent(deviceId, 'device:reboot', {
  status: 'success',
  message: `Comando de reboot enviado para ${serial}`
});
```

**Exemplo de uso no frontend (React/Socket.io-client):**

```ts
import { io } from 'socket.io-client';

const socket = io('http://localhost:3001');

// Entrar na sala do dispositivo
socket.emit('join:device', deviceId);

// Ouvir eventos
socket.on('device:reboot', (data) => {
  console.log('Reboot status:', data);
  // Atualizar UI
});

// Sair ao desmontar o componente
socket.emit('leave:device', deviceId);
```

**Como modificar:**

- **Adicionar novo evento:** crie um event name padronizado (`modulo:acao`) e chame `emitDeviceEvent(id, 'modulo:acao', data)`
- **Adicionar nova sala (ex: por usuário):** use `socket.join(`user:${userId}`)` e emita para `io.to(`user:${userId}`).emit(...)`
- **Fix:** se eventos não estão chegando, verifique se `createSocketServer(server)` foi chamado (no `index.ts` ao subir o HTTP server)
