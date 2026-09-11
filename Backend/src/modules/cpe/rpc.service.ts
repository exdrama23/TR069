/**
 * @deprecated — Fachada de compatibilidade (Fase 3)
 *
 * O RpcService puro agora vive em `./services/rpc.service.ts` (sem Request/Response).
 * O Controller HTTP vive em `./rpc.controller.ts`.
 *
 * Este arquivo mantém compatibilidade para imports legados:
 * `import { RpcService } from './rpc.service'` continua funcionando,
 * mas delega para o service puro.
 *
 * Para rotas HTTP, use `RpcController` de `./rpc.controller.ts`.
 */

export { RpcService } from './services/rpc.service';
export { RpcService as default } from './services/rpc.service';
