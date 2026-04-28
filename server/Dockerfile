# ─── Build stage ───────────────────────────────────────────────────────
FROM node:22-slim AS builder

WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production
COPY . .

# ─── Production stage ─────────────────────────────────────────────────
FROM node:22-slim

# Security: run as non-root user
RUN groupadd -r election && useradd -r -g election appuser

WORKDIR /app

# Copy only production dependencies and source
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/package*.json ./
COPY --from=builder /app/index.js ./
COPY --from=builder /app/src ./src
COPY --from=builder /app/data ./data

# Create uploads directory with proper permissions
RUN mkdir -p uploads logs && chown -R appuser:election /app

# Switch to non-root user
USER appuser

# Health check
HEALTHCHECK --interval=30s --timeout=10s --start-period=5s --retries=3 \
  CMD node -e "fetch('http://localhost:${PORT:-5000}/api/health').then(r => { if (!r.ok) process.exit(1) }).catch(() => process.exit(1))"

EXPOSE 5000

CMD ["node", "index.js"]
