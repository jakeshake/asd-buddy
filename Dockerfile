# ASD Buddy home server: the web version of the app plus the sync API.
FROM node:22-alpine AS web
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY app.json app.config.js tsconfig.json ./
COPY assets ./assets
COPY src ./src
RUN CI=1 npx expo export --platform web

FROM node:22-alpine
RUN apk add --no-cache su-exec
WORKDIR /app
COPY server/server.mjs ./server/
COPY --from=web /app/dist ./web
COPY docker/entrypoint.sh /entrypoint.sh
ENV NODE_ENV=production PORT=8420 DATA_DIR=/data WEB_DIR=/app/web PUID=99 PGID=100
VOLUME /data
EXPOSE 8420
HEALTHCHECK --interval=60s --timeout=5s CMD wget -qO /dev/null "http://127.0.0.1:${PORT}/api/health" || exit 1
ENTRYPOINT ["/bin/sh", "/entrypoint.sh"]
