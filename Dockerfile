FROM node:22-alpine
RUN npm install -g pnpm@10.31.0 && mkdir /app /config && chown node:node /app /config
USER node
WORKDIR /app
COPY --chown=node:node . .
RUN pnpm install --frozen-lockfile
WORKDIR /app/packages/playground
CMD ["node", "/app/node_modules/vite/bin/vite.js", "--host", "0.0.0.0", "--port", "8800", "--strictPort"]
