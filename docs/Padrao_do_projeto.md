# Padrões de Projeto e Arquitetura do Sistema TR-069

Este documento descreve detalhadamente as decisões arquiteturais e os Padrões de Projeto (*Design Patterns*) adotados no **Backend do Sistema de Gestão TR-069**. O sistema foi desenhado para suportar alto volume de tráfego, escalabilidade (16.000+ CPEs simultâneos) e integração resiliente com o servidor ACS (GenieACS).

---

## 1. Arquitetura Base: Modular Clean Architecture

A estrutura do projeto baseia-se na **Arquitetura Limpa Modular** (também conhecida como *Screaming Architecture*). Em vez de dividir o projeto por categorias técnicas (uma pasta enorme com todos os `controllers`, outra com `services`), o sistema é fatiado por **Domínios de Negócio**.

### Estrutura de Pastas
```text
src/
├── core/               # Infraestrutura transversal, middlewares, erros e utils
├── infra/              # Conexões de DB, Redis, Circuit Breakers (Mundo Externo)
├── integrations/       # Adaptadores de sistemas externos (GenieACS, IXC)
└── modules/            # Domínios de Negócio
    ├── auth/           # Autenticação, MFA, Sessões
    ├── cpe/            # Dispositivos, RPCs, Localização, Descoberta
    ├── wifi/           # Gestão de Rádio, SSIDs, Senhas TR-181/TR-098
    ├── monitoring/     # Telemetria, TimescaleDB, Pings
    └── webhook/        # Escuta de eventos do IXC e GenieACS
```
**Vantagem:** O acoplamento ocorre apenas dentro de um módulo. Se o domínio de `wifi` precisar ser refatorado, os outros módulos permanecem intocados.

---

## 2. Design Patterns Implementados

Abaixo listamos os padrões clássicos (GoF) e nativos de Cloud utilizados no sistema, com seus respectivos papéis.

### 2.1. Injeção de Dependências (DI) e Inversão de Controle (IoC)
**Onde ocorre:** Em todo o sistema, gerenciado pela biblioteca `tsyringe`.
**Como funciona:** As classes não criam suas dependências usando `new` diretamente. Elas declaram o que precisam no construtor, e o Contêiner de Injeção injeta as instâncias.
```typescript
@injectable()
export class WifiConfigService {
  constructor(
    @inject(WifiGenieAdapter) private adapter: WifiGenieAdapter,
    @inject(WifiStrategyFactory) private strategyFactory: WifiStrategyFactory
  ) {}
}
```
**Benefício:** Promove altíssima testabilidade (facilita o *Mock* no Jest) e garante ciclo de vida (Singleton) sem gastar memória desnecessária.

### 2.2. Strategy Pattern (Padrão Estratégia)
**Onde ocorre:** `modules/wifi/strategies/`
**Como funciona:** Provedores de internet lidam com roteadores modernos (TR-181) e antigos (TR-098). A camada principal do Wi-Fi não possui centenas de blocos `if/else`. Em vez disso, ela detecta o roteador e seleciona a "Estratégia" correspondente em tempo real:
```typescript
const strategy = this.strategyFactory.detect(device); 
// Retorna a classe Tr181Strategy ou Tr098Strategy
return strategy.parseDevice(device);
```
**Benefício:** Se amanhã surgir um novo protocolo (ex: TR-369 USP), basta adicionar uma nova classe Strategy, cumprindo o **Princípio Aberto-Fechado (OCP)** do SOLID.

### 2.3. Facade Pattern (Padrão Fachada)
**Onde ocorre:** `wifi.service.ts`, `cpe.service.ts`, `auth.service.ts`
**Como funciona:** Antigamente, essas eram "God Classes" (Classes Deus) gigantes com mais de 700 linhas. Durante a refatoração, elas foram fragmentadas em micro-serviços específicos (`auth-session`, `auth-registration`, etc). Contudo, a classe original foi mantida como uma "Fachada", repassando a chamada silenciosamente.
**Benefício:** O Controlador HTTP e as rotas não precisaram ser reescritos. O Frontend manteve a estabilidade durante uma refatoração nuclear.

### 2.4. Adapter / Wrapper Pattern (Adaptador)
**Onde ocorre:** `CpeGenieAdapter`, `WifiGenieAdapter`, `GenieNbiAdapter`
**Como funciona:** Envelopa a camada de comunicação crua (Axios/HTTP) com os sistemas legados ou de terceiros (GenieACS). Eles "traduzem" a linguagem do GenieACS para a linguagem do nosso Domínio.
**Benefício:** Isolamento. Se amanhã trocarmos o GenieACS por outra solução de ACS, apenas o Adaptador muda, e 100% da lógica de negócio do sistema é reaproveitada.

### 2.5. Event Bus & Pub-Sub (Observer)
**Onde ocorre:** `core/events/event-bus.ts`, `audit.subscriber.ts`, `socket.subscriber.ts`
**Como funciona:** O código de negócio não possui comandos para salvar Logs de Auditoria no MongoDB nem disparar WebSockets. Ele se limita a executar a ação e "Gritar" que ela aconteceu:
```typescript
await eventBus.publish(createDomainEvent(DomainEventTypes.RpcExecuted, cpeId, details));
```
**Benefício:** Desacoplamento vertical. O `audit.subscriber` escuta o grito e salva no banco de forma assíncrona, sem penalizar o tempo de resposta da API principal.

### 2.6. Cloud-Native Resilience Patterns (Circuit Breaker & Retry)
**Onde ocorre:** `integrations/genieacs/genie-nbi.adapter.ts`
**Como funciona:** Sistemas ACS costumam engasgar.
- **Circuit Breaker:** Se o GenieACS falhar 5 vezes seguidas, nosso sistema "Abre o Disjuntor" cortando a energia e negando as requisições ativamente (Fast-Fail). Isso evita que o Node.js crie filas infinitas de requisições travadas, estourando a RAM e derrubando o Backend inteiro. De tempos em tempos ele "Testa" se o ACS voltou (`Half-Open`).
- **Retry com Jitter:** Para falhas de rede rápidas, o sistema tenta novamente (Retry), porém com atraso de tempo aleatório (Jitter), impedindo um efeito manada de requisições de uma só vez contra o ACS.

### 2.7. Repository Pattern (Repositório)
**Onde ocorre:** `core/di/base.repository.ts` e arquivos `*.repository.ts`
**Como funciona:** O sistema herda uma classe Abstrata de Banco de Dados. Nenhum serviço conhece o formato das queries do Mongoose/MongoDB. Eles apenas pedem ao repositório: `repository.findByGenieAcsId(id)`.
**Benefício:** Centraliza as tratativas de Erro do banco e facilita uma futura troca de ORM ou Banco de Dados (ex: sair do MongoDB para Postgres).

### 2.8. Builder Pattern (Construtor)
**Onde ocorre:** `modules/wifi/builders/wifi-parameter.builder.ts`
**Como funciona:** Configurar um Wi-Fi TR-181 demanda um Array complexo com múltiplos *paths*, *tipos* e *valores*. Em vez de gerar esse monstro dentro do fluxo, o construtor compõe esse Objeto passo a passo de forma estritamente testável e sem chamadas externas.

### 2.9. Outbox Pattern
**Onde ocorre:** `modules/outbox/`
**Como funciona:** Resiliência em microsserviços. Os Webhooks recebidos não são disparados cegamente. Eles são salvos em uma "Caixa de Saída" atômica do banco. Um *Worker* lê essa caixa e entrega. Se houver queda de energia, a transação não é perdida e o sistema reinicia a entrega de onde parou.

---

## 3. Conclusão

Essa arquitetura foi desenhada priorizando a **Confiabilidade**. Um sistema em telecomunicações (ISPs) não pode cair porque um dispositivo respondeu errado ou porque uma senha foi esquecida. Os padrões em conjunto garantem um código previsível, testável e extremamente tolerante a falhas.