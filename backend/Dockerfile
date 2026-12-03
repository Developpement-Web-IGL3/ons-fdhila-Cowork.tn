# ===== API CoWorkTN : Node.js + Express + SQLite =====
FROM node:22-slim

ENV NODE_ENV=production
WORKDIR /app

# Dépendances d'abord (couche mise en cache tant que package*.json ne change pas).
# Les scripts d'installation DOIVENT s'exécuter : better-sqlite3 télécharge ainsi son binaire
# précompilé (linux x64 / arm64) pendant « npm ci ». Avec --ignore-scripts, l'API planterait
# au démarrage (« Could not locate the bindings file »).
COPY package.json package-lock.json ./
# Cache npm conservé entre les builds + nouvelles tentatives : un réseau lent ne fait plus tout recommencer
RUN --mount=type=cache,target=/root/.npm npm ci --omit=dev --fetch-retries=5 --fetch-retry-mintimeout=20000 --fetch-retry-maxtimeout=120000 --fetch-timeout=600000 --prefer-offline

COPY src ./src

# Dossier de la base SQLite (monté en volume par docker-compose pour conserver les données)
RUN mkdir -p /app/data && chown -R node:node /app
USER node

EXPOSE 5000

HEALTHCHECK --interval=10s --timeout=5s --start-period=10s --retries=5 \
  CMD node -e "fetch('http://127.0.0.1:5000/api/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"

CMD ["node", "src/server.js"]
