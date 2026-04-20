# ─── Stage 1: Production ─────────────────────────────────────────────────────
FROM node:20-alpine AS production
WORKDIR /app

# Install openssl for Prisma engines on Alpine, and dos2unix for entrypoint scripts
RUN apk add --no-cache openssl dos2unix

# Install only production dependencies
COPY package*.json ./

# Copy prisma schema so postinstall scripts and generate can find it
COPY prisma ./prisma

# Install dependencies (since prisma is in dependencies, this includes it)
RUN npm ci --omit=dev

# Explicitly generate Prisma client
RUN npx prisma generate

# Copy application source
COPY src ./src

# Copy entrypoint script and fix typical windows line ending issues
COPY docker-entrypoint.sh ./docker-entrypoint.sh
RUN dos2unix ./docker-entrypoint.sh && chmod +x ./docker-entrypoint.sh

# Cloud Run sets PORT automatically — default 3000
EXPOSE 3000

# Entrypoint runs migrations then starts server
ENTRYPOINT ["./docker-entrypoint.sh"]
