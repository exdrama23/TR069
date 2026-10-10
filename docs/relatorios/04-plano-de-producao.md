# Sistema de Gestão TR-069 — Relatório 4 de 5
## Plano de Entrada em Produção: Gates, Piloto Canário e Riscos

| Campo | Valor |
|---|---|
| Documento | 04 — Plano de Produção |
| Data | Setembro/2026 |
| Público | Gestão executiva e corpo técnico |

---

## Sumário executivo

A estratégia é **piloto canário em ondas** (100 → 1.000 → 16.000 dispositivos) com o sistema legado operando em paralelo, observabilidade ligada desde o primeiro dispositivo e critérios numéricos para avançar ou recuar. Nenhuma etapa depende de aposta: cada promoção de onda exige evidência.

---

## 1. Gates pré go-live (checklist)

| # | Gate | Status | Dono |
|---|---|---|---|
| 1 | Builds + testes verdes (unitários e integração) | Concluído | Engenharia |
| 2 | `.env` de produção preenchido (Atlas, Redis, Timescale, GenieACS, IXC, segredos gerados) | Pendente — aguardando credenciais | Gestão + Engenharia |
| 3 | Grafana scrape do `/metrics` ativo + dashboard base | Pendente (código pronto) | Engenharia |
| 4 | Alertas mínimos (erro 500, fila crescendo, worker morto, latência p95) | Pendente | Engenharia |
| 5 | Backup Mongo + Timescale configurado e **restore ensaiado uma vez** | Pendente | Engenharia |
| 6 | Smoke ponta a ponta em staging (login → listar → reboot em CPE laboratório) | Pendente | Engenharia |

## 2. Ondas do piloto

| Onda | Escopo | Duração típica | Critérios de promoção |
|---|---|---|---|
| Onda 0 — Staging | CPEs de laboratório + IXC/GenieACS reais | 1–2 semanas | Smoke verde, dashboards populados, custo/dia dentro do esperado |
| Onda 1 — Canário | ~100 CPEs reais voluntários | 2 semanas | Zero incidentes P0, p95 API < 500ms, ciclo de monitoramento fecha em < 5min |
| Onda 2 — Expansão | ~1.000 CPEs (uma região) | 2–4 semanas | Mesmos critérios + custo Atlas/Redis dentro da faixa + TMA de suporte estável ou melhor |
| Onda 3 — Total | 16.000 CPEs, paralelo com legado | 2–4 semanas | 2 semanas sem regressão; então desliga-se o legado por região |

**Regra de ouro**: qualquer P0 ou degradação sustentada retorna à onda anterior (rollback de escopo, não de código — o deploy continua no ar).

## 3. Riscos conhecidos e mitigações

| Risco | Probabilidade | Impacto | Mitigação pronta |
|---|---|---|---|
| Ciclo de monitoramento não fecha em 5 min com 16k | Média | Alto | Concurrency/batches calibrados na Onda 1; métricas de fila desde o dia 1; Go pontual como válvula (Relatório 2) |
| Divergência de campos no IXC real vs stub | Média | Médio | Sync começa somente-leitura; escrita só após validação campo a campo |
| Vendor com comportamento TR-069 atípico | Média | Médio | Estratégias por modelo + rollout por região (isola o blast radius) |
| Custo Atlas/Redis acima do previsto | Baixa | Médio | Índices e cache já aplicados; Database Profiler ligado; alertas de RPU |
| Crescimento do Timescale sem retenção | Baixa | Médio | Política de retenção definida antes da Onda 2; compressão de hypertable |
| Secrets vazados/fracos | Baixa | Alto | `.env` fora do git; rotação documentada; MFA obrigatório para admins |

## 4. Rollback

- **Escopo**: voltar dispositivos para o sistema legado por região (DNS/apontamento do ACS + pausa de jobs por fila — kill por queue, sem deploy).
- **Dados**: nenhuma migração destrutiva no piloto; Mongo e Timescale novos, legados intactos.
- **Tempo-alvo**: < 1 hora para reverter uma onda.

## 5. Operação mínima no go-live

- Dashboard Grafana aberto no NOC (requests, p95, filas, offline).
- Runbook de 1 página: onde ver logs, como pausar uma fila, como forçar rollback de escopo, quem chamar.
- Revisão semanal dos 4 números: p95, duração do ciclo, custo/dia, TMA de suporte.
