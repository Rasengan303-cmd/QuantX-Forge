# syntax=docker/dockerfile:1
FROM node:22-alpine
WORKDIR /app

ENV NODE_ENV=production
RUN apk add --no-cache wget

COPY package.json package-lock.json* ./
RUN npm install --omit=dev --no-audit --no-fund

COPY index.js app.js schema.sql ./
COPY src ./src

RUN mkdir -p tmp/uploads && chown -R node:node /app
USER node

EXPOSE 8787
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD wget -qO- http://localhost:8787/healthz || exit 1

CMD ["node", "index.js"]
