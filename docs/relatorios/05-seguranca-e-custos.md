# Sistema de Gestão TR-069 — Relatório 5 de 5
## Segurança, Proteção de Dados e Custos Operacionais

| Campo | Valor |
|---|---|
| Documento | 05 — Segurança e Custos |
| Data | Setembro/2026 |
| Público | Gestão executiva e corpo técnico |

---

## Sumário executivo

Segurança foi tratada como requisito, não como pendência: autenticação forte, autorização por perfil, proteção anti-CSRF, auditoria total e segredos fora do código. Em dados pessoais, o desenho já minimiza exposição e prevê os próximos passos de conformidade. Em custos, a arquitetura foi escolhida para **começar nas faixas gratuitas/de entrada e crescer de forma linear e previsível** — sem servidor próprio, sem licença de software, sem surpresa.

---

## 1. Modelo de segurança

| Camada | Controles implementados |
|---|---|
| Borda | Helmet (headers), CORS por allowlist, rate limit global (300/15min) + limites por rota sensível (login, reboot) |
| Autenticação | JWT de curta duração (15 min) + refresh rotativo em cookie httpOnly; MFA TOTP; `tokenVersion` com revogação global e logout remoto de sessões |
| Autorização | RBAC por nível de acesso; perfis operacionais sem ações destrutivas |
| CSRF | Double-submit (cookie + header) em todas as mutações, com auto-recuperação de sessão |
| Validação | Schemas Zod em todas as bordas (corpo, query, upload CSV com teto de 5 MB) |
| Senhas | argon2id (memória 64 MB, 3 iterações); nunca em log (mascaradas) |
| Auditoria | Toda ação crítica registra usuário, dispositivo, detalhes e resultado, com retenção de 90 dias |
| Segredos | Exclusivamente via variáveis de ambiente; `.env` gitignored; exemplo versionado sem valores |

## 2. Proteção de dados (LGPD — panorama honesto)

**Onde estamos bem**: coleta mínima (só dados operacionais do parque), acesso por perfil, trilhas de auditoria, retenção definida, DPA viável com subprocessadores identificáveis (Atlas, Redis Cloud, Render, Vercel).

**Próximos passos mapeados** (Relatório 2, item 6): endpoint de portabilidade (Art. 18), fluxo de eliminação, checklist de conformidade por funcionalidade nova. Nenhum deles trava o piloto — entram no primeiro trimestre de operação.

## 3. Custos operacionais por fase

Princípio: **infraestrutura gerenciada em faixas que acompanham o uso**. Valores exatos variam por provedor e câmbio — abaixo, a lógica de crescimento, do menor para o maior custo:

| Fase | Frontend | API | MongoDB | Redis | Métricas | Ordem de grandeza |
|---|---|---|---|---|---|---|
| Desenvolvimento | Local (zero) | Local (zero) | Atlas gratuito | Cloud gratuito | Docker local (zero) | **Zero** |
| Piloto (100–1.000 CPEs) | CDN gratuito | Instância de entrada | Faixa básica | Faixa básica | Mesmo Postgres gerenciado básico | **Baixo e fixo mensal** |
| Produção (16k CPEs) | CDN gratuito | Instância dimensionada pelo p95 | Faixa por armazenamento + operações | Faixa por memória | Disco por retenção | **Linear e previsível** |

**Alavancas de custo já embutidas no código** (não são promessas): índices que evitam varreduras, cache Redis com TTL por caso, `insertMany` em lote, remoção automática de jobs concluídos, auditoria com retenção (não cresce infinito), workers com concorrência limitada.

**O que NÃO gera custo**: licenças de software (tudo open-source: Node, Express, MongoDB, Redis, BullMQ, Vite, Grafana free), servidores próprios, equipe de DBA/infra dedicada nesta escala.

## 4. Compromissos

1. Nenhum segredo em código ou em histórico de versionamento (verificado a cada publicação).
2. Custo acompanha uso — qualquer salto relevante aparece primeiro no dashboard (Relatório 4) antes de aparecer na fatura.
3. Conformidade evolui junto com a operação, com plano e dono definidos.
