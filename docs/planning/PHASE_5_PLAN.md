# Phase 5 Plan: Backend Hardening & Real Integration

## Goal
Transform the backend from a prototype with simulated logic into a production-ready, fully integrated system with robust CRUD and real service integrations.

## Tasks

### 1. GenieACS Service Completion
- [ ] Implement `GenieAcsService.upgradeFirmware` using the `download` task.
- [ ] Implement `GenieAcsService.applyTemplateToDevice` using `setParameterValues`.
- [ ] Refactor `getParameterValues` to use a robust path resolver.

### 2. Real Integration: IXC & Provisioning
- [ ] Implement real PPPoE lookup in `ProvisioningService` via `IxcService`.
- [ ] Uncomment and fix contract status validation logic.
- [ ] Remove hardcoded `pppoeData` from `processInitialProvisioning`.

### 3. Service Refinement & Storage
- [ ] Implement a local file storage provider to replace simulated S3 in `BackupService`.
- [ ] Implement real `syncFileToS3` (even if to local 'permanent' storage).
- [ ] Fix `BackupController` to handle real download URLs.

### 4. Controller & CRUD Hardening
- [ ] **UserController:** Add `update` and `delete` methods.
- [ ] **CpeController:** Implement `update` method.
- [ ] **CpeController:** Update `deleteCpe` to remove from both GenieACS and MongoDB.
- [ ] **Wifi Logic:** Deprecate `CpeController.updateWifi` in favor of the specialized `WifiController`.
- [ ] **SettingsController:** Add full CRUD for system settings.

### 5. Verification & Testing
- [ ] Create integration tests for each of the new/fixed methods.
- [ ] Verify end-to-end flow for Firmware Upgrade (simulated with mock NBI).
- [ ] Verify end-to-end flow for Auto Provisioning with IXC stub.

## Strategy
- **Surgical Edits:** Focus on replacing simulated logic without breaking existing routes.
- **Service-First:** Fix `GenieAcsService` first as it is the foundation for almost everything else.
- **Validation:** Use the existing integration test suite and expand it to cover these new "real" paths.
