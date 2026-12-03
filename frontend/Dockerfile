# ===== Frontend Angular : build multi-étapes (Node → Nginx) =====

# --- Étape 1 : compilation Angular ---
FROM node:22-slim AS build
WORKDIR /app

COPY package.json package-lock.json ./
# Cache npm conservé entre les builds + nouvelles tentatives : un réseau lent ne fait plus tout recommencer
RUN --mount=type=cache,target=/root/.npm npm ci --fetch-retries=5 --fetch-retry-mintimeout=20000 --fetch-retry-maxtimeout=120000 --fetch-timeout=600000 --prefer-offline

COPY . .
# Build de production (l'URL de l'API vient de src/environments/environment.ts)
RUN npm run build

# --- Étape 2 : service des fichiers statiques par Nginx ---
FROM nginx:1.27-alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist/frontend/browser /usr/share/nginx/html

EXPOSE 80

HEALTHCHECK --interval=10s --timeout=3s --start-period=5s --retries=5 \
  CMD wget -qO- http://127.0.0.1/ >/dev/null || exit 1
