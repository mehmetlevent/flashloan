# Multi-stage build için Node.js base image
FROM node:18-alpine AS base

# Çalışma dizini oluştur
WORKDIR /app

# Package files kopyala
COPY package*.json ./

# Dependencies yükle
RUN npm ci --only=production && npm cache clean --force

# Development stage
FROM base AS development
RUN npm ci
COPY . .
EXPOSE 3001
CMD ["npm", "run", "dev"]

# Production stage
FROM base AS production

# Non-root user oluştur
RUN addgroup -g 1001 -S nodejs
RUN adduser -S arbitrage -u 1001

# Uygulama dosyalarını kopyala
COPY --chown=arbitrage:nodejs . .

# Scripts klasörünü kopyala (bot için gerekli)
COPY --chown=arbitrage:nodejs ../scripts ./scripts

# User'a geç
USER arbitrage

# Health check
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD node healthcheck.js

EXPOSE 3001

CMD ["npm", "start"]