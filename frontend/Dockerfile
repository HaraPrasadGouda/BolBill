# syntax=docker/dockerfile:1

# ---- Build stage ---------------------------------------------------------
FROM node:22-alpine AS build

WORKDIR /app

# Install exactly what the lockfile pins for reproducible builds.
COPY package.json package-lock.json ./
RUN npm ci

COPY . .

# Optional, non-secret build-time hint used for receipt QR links.
# Empty by default so `docker compose up` works with no .env file.
ARG PUBLIC_BASE_URL=""
ENV VITE_PUBLIC_BASE_URL=$PUBLIC_BASE_URL

RUN npm run build

# ---- Runtime stage -------------------------------------------------------
FROM nginx:alpine AS runtime

COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html

EXPOSE 80

HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD wget -qO- http://127.0.0.1/healthz >/dev/null || exit 1
