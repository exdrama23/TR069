# Roadmap: Sistema de Gerenciamento TR-069

## Fase 1: Infraestrutura e Servicos Core (CONCLUIDA)

- [x] Setup inicial Backend (Express, MongoDB, Redis)
- [x] Setup inicial Frontend (React, Tailwind, Vite)
- [x] Integracao com GenieACS NBI (getDevices, createTask, reboot, sync)
- [x] Integracao com IXC Soft webhooks
- [x] Autenticacao JWT + bcrypt
- [x] Audit logging (MongoDB)
- [x] Modelos de dados (User, Cpe, AuditLog, ServiceDefinition, etc.)

## Fase 2: Testes e Confiabilidade (CONCLUIDA)

- [x] Ambiente de testes isolado com Docker Compose (5 servicos)
- [x] Stubs para IXC e GenieACS (TypeScript)
- [x] Testes de integracao Jest + ts-jest
- [x] Retry mechanism com BullMQ e Redis
- [x] Script test:full automatizado com concurrently + wait-on
- [x] TimescaleDB para metricas temporais (NOC)

## Fase 3: Funcionalidades Avancadas (PARCIALMENTE CONCLUIDA)

- [x] Socket.io para eventos real-time
- [x] Bulk actions (reboot, firmware, config em massa)
- [x] Aba de diagnostico (ping, traceroute, conectividade)
- [x] Niveis de acesso e permissoes RBAC
- [x] Configuracao WiFi dual-band (2.4GHz + 5GHz)
- [x] Gerenciamento de firmware (upload + applied remota)
- [x] Backup/Restore de CPEs com rotacao
- [x] Script Engine multi-linguagem (JavaScript, Python, Go)
- [x] Mapa de geo-localizacao (Leaflet + react-leaflet)
- [x] Gerenciamento de credenciais
- [x] Templates de CPE e mensagens
- [x] Automacao de tarefas (triggers + agendamento)

## Fase 4: Melhorias e Polimento (ATUAL)

- [ ] Aumentar cobertura de testes para 80%+
- [ ] CI/CD pipeline (GitHub Actions)
- [ ] Documentacao OpenAPI/Swagger
- [ ] Export de relatorios (PDF/Excel)
- [ ] Refatorar CpeController (~1248 linhas) em services menores
- [ ] Remover logicas simuladas e substituir por implementacoes reais

## Fase 5: Performance e Observabilidade (FUTURO)

- [ ] Cache distribuido (Redis集群)
- [ ] OpenTelemetry para distributed tracing
- [ ] Prometheus + Grafana
- [ ] Health checks avancados
- [ ] Load testing (k6/artillery)

## Fase 6: Seguranca e Compliance (FUTURO)

- [ ] 2FA (Two-Factor Authentication)
- [ ] LDAP/Active Directory
- [ ] GDPR compliance
- [ ] End-to-end encryption
- [ ] Backup automatico e disaster recovery
