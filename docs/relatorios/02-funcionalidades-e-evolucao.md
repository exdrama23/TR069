# Sistema de Gestão TR-069 — Relatório 2 de 5
## Catálogo de Funcionalidades e Evolução Planejada (Go)

| Campo | Valor |
|---|---|
| Documento | 02 — Funcionalidades e Evolução |
| Data | Setembro/2026 |
| Público | Gestão executiva e corpo técnico |

---

## Sumário executivo

O sistema cobre o ciclo completo de operação de um parque de CPEs: cadastro, provisionamento, configuração, diagnóstico, monitoramento contínuo e auditoria — tudo pelo navegador, sem acesso físico aos equipamentos. São **20 grupos funcionais** entregues, do login com MFA à topologia visual da rede do assinante.

A evolução planejada mantém o núcleo na stack atual (rápida de evoluir) e introduz **Go pontualmente nos caminhos de alta vazão** (ingestão de telemetria e workers massivos), onde a linguagem oferece mais throughput por recurso computacional. Nada do que funciona hoje será reescrito.

---

## 1. Catálogo de funcionalidades

### 1.1 Acesso e administração

| Funcionalidade | O que faz | Valor operacional |
|---|---|---|
| Login + MFA (TOTP) | Autenticação em dois fatores, sessão com renovação automática e revogação global | Credenciais vazadas sozinhas não dão acesso |
| RBAC por nível de acesso | Perfis (ex.: admin, operador, somente-leitura) limitando telas e ações | L1 não executa ação destrutiva por engano |
| Gestão de usuários e sessões | Criação, bloqueio, encerramento remoto de sessões | Resposta imediata a desligamento ou incidente |
| Auditoria completa | Todo comando critico registra quem, o quê, quando e resultado, com retenção de 90 dias | Rastreabilidade para incidentes e conformidade |

### 1.2 Gestão de dispositivos (CPEs)

| Funcionalidade | O que faz | Valor operacional |
|---|---|---|
| Cadastro e inventário | Registro por serial, modelo, IP, PPPoE, localização; busca e filtros | Base única e consultável do parque |
| Reboot e sincronização remotos | Comandos TR-069 com confirmação e tratamento de offline | Resolve grande parte dos chamados sem visita técnica |
| Wi-Fi (2.4/5 GHz) | SSID, senha, canal e rádio, com estratégias por modelo (TR-098/TR-181) | Atendimento de "Wi-Fi lento" em minutos |
| Portas e interfaces | Estado, velocidade, duplex, erros e descartes por porta | Diagnóstico físico sem deslocamento |
| Comandos TR-069 livres | Envio de parâmetros arbitrários + RPCs personalizados documentados | Cobre casos que a UI ainda não tem |
| Localização e mapa | Coordenadas, endereço e mapa por dispositivo | Logística de campo e regionalização |
| Dispositivos conectados e descoberta | Hosts da rede local (nome, IP, MAC, banda) + topologia visual em grafo | Enxerga a casa do assinante inteira |

### 1.3 Operação em massa e automação

| Funcionalidade | O que faz | Valor operacional |
|---|---|---|
| Ações em massa | Reboot, comandos e tarefas agendadas para conjuntos de dispositivos, com fila resiliente | Campanhas (ex.: reboot noturno) sem operação manual |
| Importação CSV | Upload com validação linha a linha, preview com erros, confirmação e progresso; milhares de linhas em lotes | Cadastra a base inicial sem digitação |
| Automação/provisionamento | Fluxos e templates de configuração aplicados por perfil | Zero-touch: equipamento novo já sai configurado |
| Firmware | Repositório, versionamento e atualização em massa com acompanhamento | Parque atualizado sem mutirão |
| Agendamentos | Tarefas programadas (reboot, comandos) com recorrência | Janelas de manutenção previsíveis |

### 1.4 Monitoramento e diagnóstico

| Funcionalidade | O que faz | Valor operacional |
|---|---|---|
| Monitoramento contínuo (5 min) | Ping, latência, perda e sinal de toda a frota, gravados como série temporal | Detecta degradação antes do chamado |
| Diagnóstico sob demanda | Ping e traceroute remotos com histórico | Prova técnica para suporte e SLA |
| Análise de local e performance | Sinal óptico, saúde da rede, uptime, alertas operacionais | Prioriza atendimento pelo impacto |
| Métricas Prometheus + Grafana | Contadores e latências (API, filas, GenieACS) exportados para dashboards | Enxerga a saúde do próprio sistema |
| Status page pública | `/status` com Mongo, Redis, Timescale, GenieACS e IXC em tempo real | Transparência e triagem rápida de incidentes |

---

## 2. Evolução planejada: Go nos caminhos quentes

### 2.1 Proposta (resumo para gestão)

Manter **100% do sistema atual** (API, regras, telas) em Node.js/TypeScript — onde a produtividade da equipe é maior — e adotar **Go exclusivamente nos componentes de alta vazão**: ingestão de telemetria dos 16 mil dispositivos e workers de consumo massivo. Estimativa: esses componentes sustentam **5–10× mais throughput por container** em Go, reduzindo custo computacional do monitoramento contínuo. Comunicação entre os mundos via filas e HTTP, sem acoplamento.

### 2.2 Detalhamento técnico

- **Onde entra**: (a) coletor de informs/status que grava no TimescaleDB; (b) consumidores de fila de monitoramento em rajada; (c) eventual exportador de métricas. Goroutines e baixo footprint de memória são ideais para fan-in de milhares de conexões curtas.
- **Onde NÃO entra**: API de gestão, regras de negócio, autenticação, frontend — reescrevê-los seria meses de trabalho com retorno incerto, pois o gargalo desse perfil é I/O e arquitetura de filas, não linguagem.
- **Como entra**: padrão strangler — o componente Go consome/produz nas mesmas filas e endpoints; o restante nem percebe a troca. Rollback = voltar o worker anterior.
- **Quando entra**: após o piloto provar por métricas (p95, lag de fila, memória) que a linguagem é o gargalo — otimização guiada por dados, não por hipótese.

### 2.3 O que isso NÃO é

Não é reescrita, não troca banco, não muda API nem telas, não exige retreinamento do time no curto prazo. É uma otimização cirúrgica e reversível.
