FROM node:24-alpine AS builder
WORKDIR /app
RUN corepack enable
COPY pnpm-lock.yaml pnpm-workspace.yaml package.json ./
COPY Backend/package.json ./Backend/package.json
RUN pnpm install --frozen-lockfile
COPY Backend/ ./Backend/
RUN pnpm --filter Backend build

FROM node:24-alpine AS runner
WORKDIR /app
RUN corepack enable
COPY --from=builder /app/Backend/dist ./dist
COPY --from=builder /app/Backend/package.json .
COPY --from=builder /app/node_modules/.pnpm ./node_modules/.pnpm
COPY --from=builder /app/Backend/node_modules/ ./node_modules/
EXPOSE 3001

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD wget --no-verbose --tries=1 --spider http://localhost:3001/health || exit 1

CMD ["node", "dist/index.js"]
