# Stage 1: Build avec Bun
FROM oven/bun:1-alpine AS builder

WORKDIR /app

# Copier les fichiers de dépendances (le vrai lockfile du projet)
COPY package.json bun.lock ./

# Installer les dépendances avec Bun
RUN bun install --frozen-lockfile

# Copier tout le code source
COPY . .

ARG VITE_API_URL
ENV VITE_API_URL=$VITE_API_URL

# Build l'application
RUN bun run build

# Stage 2: Production - exécuter le serveur Node généré par Nitro
FROM oven/bun:1-alpine

WORKDIR /app

COPY --from=builder /app/.output ./.output

ENV NODE_ENV=production
ENV PORT=3000
ENV HOST=0.0.0.0

EXPOSE 3000

CMD ["bun", "run", ".output/server/index.mjs"]