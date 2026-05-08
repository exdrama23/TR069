# Requirements: Sistema de Gerenciamento TR-069

## Functional Requirements
- **CPE Orchestration:** Execute commands (Reboot, Sync, Factory Reset) via GenieACS.
- **ERP Integration:** Receive and process webhooks from IXC Soft.
- **Monitoring:** Fetch and display real-time metrics (Signal, Uptime, Connected Devices).
- **Audit Logging:** Record all actions performed by NOC operators in MongoDB.
- **Retry Mechanism:** Handle transient failures using BullMQ and Redis.

## Non-Functional Requirements
- **Security:** Strict separation of Backend/Frontend roles.
- **Performance:** Real-time status updates via polling/caching (React Query).
- **Reliability:** Background task processing for offline CPEs.
- **Observability:** Centralized logging for actions and correlations.
