# Project: Sistema de Gerenciamento TR-069

## Vision
Ecossistema de gerenciamento de CPEs (ONUs/Roteadores) via protocolo TR-069, focado em segurança, resiliência e escalabilidade para operações de NOC.

## Tech Stack
### Backend
- **Runtime:** Node.js (TypeScript)
- **Framework:** Express.js
- **Database:** MongoDB (Mongoose)
- **Messaging:** Redis + BullMQ
- **External APIs:** GenieACS (NBI), IXC Soft (ERP), Zabbix

### Frontend
- **Framework:** React + Vite (TypeScript)
- **Styling:** Tailwind CSS + Lucide React
- **Data Fetching:** React Query
- **Routing:** React Router DOM

## Architecture
Padrão de microsserviços com separação estrita entre o Serviço de Integração (Backend) e o Dashboard do NOC (Frontend).

### Backend Structure (`Backend/`)
- `src/index.ts`: Entry point.
- `src/config/`: Service connections.
- `src/services/`: Core business logic (GenieAcs, Ixc, Zabbix).
- `src/queues/`: Background workers.
- `src/models/`: Audit logging schemas.

### Frontend Structure (`frontend/`)
- `src/App.tsx`: Layout and routing.
- `src/hooks/`: Encapsulated logic (e.g., `useCpeData`).
- `src/services/api.ts`: API client.

## Security
- **NBI Isolation:** GenieACS NBI (7557) restricted to Backend IP.
- **Credential Protection:** Secrets stored in `.env` (Backend only), never exposed to Frontend.
