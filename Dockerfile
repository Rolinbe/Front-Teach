# Stage 1: Build
FROM node:20-alpine AS builder

WORKDIR /app

COPY package*.json ./
RUN npm ci --legacy-peer-deps

COPY . .

# Build avec Nitro en mode node-server (voir vite.config.ts)
RUN npm run build

# Stage 2: Production - on exécute le serveur Node généré
FROM node:20-alpine

WORKDIR /app

# Copier uniquement la sortie buildée par Nitro
COPY --from=builder /app/.output ./.output

ENV NODE_ENV=production
ENV PORT=3000
ENV HOST=0.0.0.0

EXPOSE 3000

CMD ["node", ".output/server/index.mjs"]