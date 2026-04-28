# ═══════════════════════════════════════════════════════════════════════════════
# Election Assistant — Unified Dockerfile for Google Cloud Run
# Strategy: Single container serving React static build + Express API
# ═══════════════════════════════════════════════════════════════════════════════

# ─── Stage 1: Build the React client ──────────────────────────────────────────
FROM node:22-slim AS client-builder

WORKDIR /build/client
COPY client/package*.json ./
RUN npm ci --legacy-peer-deps

COPY client/ ./

# Build-time env: API is served from the same origin, so /api
ARG VITE_API_URL=/api
ENV VITE_API_URL=${VITE_API_URL}

RUN npm run build


# ─── Stage 2: Install server production dependencies ──────────────────────────
FROM node:22-slim AS server-builder

WORKDIR /build/server
COPY server/package*.json ./
RUN npm ci --omit=dev


# ─── Stage 3: Production image ───────────────────────────────────────────────
FROM node:22-slim AS production

# ── Metadata ──
LABEL maintainer="Election Assistant Team"
LABEL description="Election Assistant — AI-powered civic platform"
LABEL org.opencontainers.image.source="https://github.com/bhanuprakashpeddi/AI_Assistant-for-Election"

# ── Security: Create non-root user ──
RUN groupadd -r election && useradd -r -g election -m appuser

WORKDIR /app

# Copy server production dependencies
COPY --from=server-builder /build/server/node_modules ./node_modules

# Copy server source code
COPY server/package*.json ./
COPY server/index.js ./
COPY server/src ./src
COPY server/data ./data

# Copy client build output into /app/client/dist
COPY --from=client-builder /build/client/dist ./client/dist

# Create required runtime directories
RUN mkdir -p uploads logs && chown -R appuser:election /app

# Switch to non-root user
USER appuser

# ── Cloud Run uses $PORT env var (default 8080) ──
ENV NODE_ENV=production
ENV PORT=8080

# ── Health check ──
HEALTHCHECK --interval=30s --timeout=10s --start-period=10s --retries=3 \
  CMD node -e "fetch('http://localhost:' + (process.env.PORT || 8080) + '/api/health').then(r => { if (!r.ok) process.exit(1) }).catch(() => process.exit(1))"

EXPOSE 8080

CMD ["node", "index.js"]
