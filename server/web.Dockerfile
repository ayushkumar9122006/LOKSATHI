# Build from the repository root: docker build -f server/web.Dockerfile .
FROM node:22-slim AS ui
WORKDIR /app/frontend
COPY frontend/package*.json ./
RUN npm ci
COPY frontend/ ./
RUN npm run build

FROM node:22-slim
ENV NODE_ENV=production DATA_DIR=/data
WORKDIR /app/backend
COPY backend/package*.json ./
RUN npm ci --omit=dev
COPY backend/ ./
COPY db/ /app/db/
COPY --from=ui /app/frontend/dist /app/frontend/dist
RUN mkdir -p /data && chown node:node /data
USER node
EXPOSE 8000
CMD ["sh", "-c", "node scripts/migrate.js && node src/server.js"]
