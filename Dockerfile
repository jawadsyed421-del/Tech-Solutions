FROM node:22-alpine

WORKDIR /app
COPY package.json local.mjs index.html ./
COPY api ./api
COPY lib ./lib
COPY assets ./assets

ENV HOST=0.0.0.0 PORT=8080
USER node
EXPOSE 8080
CMD ["node", "local.mjs"]
