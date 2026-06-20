# TR-069 Frontend — Dashboard do NOC

Dashboard React para gerenciamento de CPEs via protocolo TR-069.

## Tech Stack

- **Framework:** React + Vite (TypeScript)
- **Styling:** Tailwind CSS + Lucide React
- **Data Fetching:** React Query
- **Routing:** React Router DOM

## Desenvolvimento

```bash
pnpm dev
```

Roda em `http://localhost:5173`

## Build

```bash
pnpm build
# Saída em dist/
```

## Estrutura

```
src/
├── pages/          # Páginas por rota (Dashboard, Devices, Services, etc.)
├── components/     # Componentes reutilizáveis (layout, forms, tables, modals)
├── hooks/          # Custom hooks (useAuth, useCpeData, useToast)
├── services/       # Cliente HTTP (api.ts)
├── types/          # Tipos TypeScript
└── utils/          # Utilitários (formatters, validators)
```
