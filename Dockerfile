FROM node:20-alpine AS builder

WORKDIR /app

# Corrige le bug npm avec les dépendances optionnelles
RUN npm install -g npm@latest

COPY package*.json ./
RUN npm ci --legacy-peer-deps

COPY . .
RUN npm run build