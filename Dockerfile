FROM node:22-alpine

WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci --omit=dev

COPY mcp-server ./mcp-server

ENV NODE_ENV=production
USER node

CMD ["node", "/app/mcp-server/index.js"]
