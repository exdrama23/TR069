# Phase 5 Research: Backend Hardening & Real Integration

## Logical Errors & Gaps Identified

### 1. GenieAcsService Implementation Gaps
- **Missing Methods:** `upgradeFirmware` and `applyTemplateToDevice` are currently empty placeholders (`// ... (existing code)`). This prevents firmware updates and automated provisioning from working.
- **`getParameterValues` Implementation:** The manual tree traversal for parameters is fragile and should use a more robust path resolver.

### 2. Backup Service Simulations
- **`syncFileToS3`:** Currently simulated. There is no real logic to move files from GenieACS FS to a permanent storage (S3/MinIO).
- **`getSecureDownloadUrl`:** Simulated token generation.
- **Cleanup Logic:** The logic to delete from GenieACS FS after sync is correct but depends on the unimplemented sync.

### 3. Provisioning Service Inconsistencies
- **Hardcoded Data:** `processInitialProvisioning` uses a hardcoded `pppoeData` object instead of fetching real data from `IxcService`.
- **Commented Logic:** Essential integration logic with IXC is commented out.

### 4. Controller Redundancy & CRUD Gaps
- **Wi-Fi Logic:** `CpeController.updateWifi` and `WifiController` have overlapping responsibilities for the same feature.
- **Incomplete CRUD:**
  - `UserController`: Missing `update` and `delete`.
  - `CpeController`: `update` is empty; `deleteCpe` does not remove from MongoDB.
- **Consistency:** Deleting a CPE from GenieACS should also remove or deactivate it in MongoDB.

### 5. Validation & Error Handling
- **`CpeController.create`:** Manual registration in GenieACS is attempted but failure doesn't block MongoDB creation (which is acceptable as 'Pending', but needs clear state management).
- **Audit Logs:** Some operations lack detailed audit logging (e.g., `getHealth`).

## Recommendations
- Implement a unified `WifiService` that both controllers use.
- Use a robust `lodash.get` equivalent for parameter resolution in `GenieAcsService`.
- Implement a real file storage abstraction (even if local FS for now) to replace "Simulated S3".
- Enable real `IxcService` calls with proper error handling and fallbacks.
- Standardize CRUD across all controllers using a common pattern.
