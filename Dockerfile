FROM node:24-bookworm-slim
ENV NODE_ENV=production
WORKDIR /app
COPY --chown=node:node package*.json ./
RUN npm ci --omit=dev --no-audit --no-fund
COPY --chown=node:node server/ ./server/
COPY --chown=node:node *.html *.css *.js *.webp ./
USER node
EXPOSE 8080
CMD ["node", "server/start.js"]
