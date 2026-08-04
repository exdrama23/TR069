# TR-069 Management System

Sistema completo de gerenciamento de dispositivos de telecom via protocolo TR-069 com GenieACS.

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Backend | Node.js + Express + TypeScript |
| Frontend | React + TypeScript + Vite |
| Database | MongoDB + TimescaleDB + Redis |
| Queue | BullMQ (17+ workers) |
| ACS | GenieACS (TR-069/TR-369) |
| Real-time | Socket.io |

## Quick Start

### Prerequisites
- Node.js 20+
- pnpm 9+
- Docker & Docker Compose

### Development

```bash
# Clone
git clone https://github.com/exdrama23/TR069.git
cd TR069

# Install dependencies
pnpm install

# Setup environment
cp Backend/.env.example Backend/.env
# Edit Backend/.env with your settings

# Start infrastructure
docker compose -f tests/docker-compose.test.yml up -d

# Start development
pnpm dev
```

### Production (Docker)

```bash
# Clone and configure
cp .env.example .env
# Edit .env with production values

# Build and start all services
docker compose -f docker-compose.prod.yml up -d --build

# Check status
docker compose -f docker-compose.prod.yml ps
```

## Project Structure

```
TR069/
├── Backend/          # Express + TypeScript API
│   ├── src/modules/  # 22 feature modules
│   ├── src/tests/    # 133+ service tests
│   └── Dockerfile
├── frontend/         # React + TypeScript SPA
│   ├── src/modules/  # Feature modules with pages
│   └── Dockerfile
├── tests/            # Integration test infrastructure
├── docs/             # Documentation & planning
└── .github/workflows/ci.yml  # CI/CD pipeline
```

## API Documentation

Swagger UI available at: `http://localhost:3001/api-docs`

## Testing

```bash
# Backend service tests
cd Backend && pnpm exec jest --testPathPattern='src/tests/services'

# Frontend tests
cd frontend && pnpm test
```

## CI/CD

Automated pipeline on GitHub Actions:
1. **Lint & TypeCheck** — ESLint + TypeScript
2. **Unit Tests** — Jest (133+ tests)
3. **Build** — Backend tsc + Frontend Vite

## Environment Variables

See `.env.example` for all required configuration.

## License

ISC
