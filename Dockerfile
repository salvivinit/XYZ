FROM node:22-slim AS client
WORKDIR /app/client
COPY client/package*.json ./
RUN npm ci
COPY client/ .
RUN npm run build

FROM node:22-slim
WORKDIR /app/server
ENV NODE_ENV=production
COPY server/package*.json ./
RUN npm ci --omit=dev
COPY server/ .
COPY --from=client /app/client/dist ../client/dist
RUN mkdir -p uploads && chown -R node:node uploads
USER node
EXPOSE 5000
CMD ["node", "server.js"]
