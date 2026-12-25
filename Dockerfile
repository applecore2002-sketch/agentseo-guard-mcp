FROM node:22-alpine
WORKDIR /app
COPY package.json index.mjs ./
ENV AGENTSEO_MCP_URL=https://agentseo-guard.applecore-mcp.workers.dev/mcp
ENTRYPOINT ["node", "/app/index.mjs"]
