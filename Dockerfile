FROM oven/bun:1-alpine

WORKDIR /app

COPY package.json .
COPY server.ts .
COPY public/ public/

EXPOSE 3456

CMD ["bun", "run", "server.ts"]
