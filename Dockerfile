FROM node:22-alpine AS builder
WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci

COPY . .
RUN npm run build

FROM node:22-alpine AS runner
WORKDIR /app

ENV NODE_ENV=production
ENV PORT=8080
ENV DATA_DIR=/app/data

COPY --from=builder /app/package.json ./package.json
COPY --from=builder /app/dist ./dist
COPY --from=builder /app/server ./server
COPY --from=builder /app/src/data/quests.json ./src/data/quests.json
COPY --from=builder /app/src/data/seed-save.json ./src/data/seed-save.json

RUN mkdir -p /app/data

EXPOSE 8080
CMD ["node", "server/index.mjs"]
