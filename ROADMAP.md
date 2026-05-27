# Roadmap: Sistema de Gerenciamento TR-069

## Phase 1: Infrastructure & Core Services (Completed)
- [x] Initial Backend setup (Express, MongoDB, Redis).
- [x] Initial Frontend setup (React, Tailwind).
- [x] GenieACS NBI integration service.
- [x] IXC Soft webhook integration.

## Phase 2: Testing & Reliability (Current)
- [x] Isolated test environment with Docker.
- [x] Stubs for IXC and GenieACS.
- [x] Integration tests for core CPE routes.
- [ ] Automated CI/CD pipeline for tests.

## Phase 3: Advanced Features (Planned)
- [ ] Real-time event correlation (Zabbix).
- [ ] Bulk actions for massive firmware updates.
- [ ] Advanced diagnostics tab for ONUs.
- [ ] User access levels and permissions.

## Phase 4: Ações Tab Validation (Current)
- [ ] Fix empty stubs (`reboot`, `getHealth`) in CpeController.
- [ ] Fix `useCpeActions.sync()` to call real backend endpoint.
- [ ] Fix `useCpeActions.updateWifi()` to call real backend endpoint.
- [ ] Fix URL mismatch in wifiService (`/devices/` → `/cpes/`).
- [ ] Replace mock data in `getLogs` with real device logs.
- [ ] Add actual BullMQ scheduling to `scheduleTask`.
- [ ] End-to-end verification all 10 actions work with real data.
