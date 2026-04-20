# ─── Stage 1: Builder ────────────────────────────────────────────────────────
# Install ALL deps (including devDeps like prisma CLI) so we can generate client
FROM node:20-alpine AS builder
WORKDIR /app

COPY package*.json ./
# Install everything (dev + prod) for the build stage
RUN npm ci

# Copy prisma schema and generate the client
COPY prisma ./prisma
RUN npx prisma generate

# ─── Stage 2: Production ─────────────────────────────────────────────────────
# Strip devDeps — copy only what's needed to run
FROM node:20-alpine AS production
WORKDIR /app

# Install only production dependencies
COPY package*.json ./
RUN npm ci --only=production

# Copy generated Prisma client from builder stage
COPY --from=builder /app/node_modules/.prisma ./node_modules/.prisma
COPY --from=builder /app/node_modules/@prisma/client ./node_modules/@prisma/client

# Copy prisma schema (needed at runtime for migrate deploy)
COPY prisma ./prisma

# Copy application source
COPY src ./src

# Copy entrypoint script
COPY docker-entrypoint.sh ./docker-entrypoint.sh
RUN chmod +x ./docker-entrypoint.sh

# Cloud Run sets PORT automatically — default 3000
EXPOSE 3000

# Entrypoint runs migrations then starts server
ENTRYPOINT ["./docker-entrypoint.sh"]
