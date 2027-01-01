# Installing AgentSEO Guard MCP in Cline

AgentSEO Guard is a public zero-auth Streamable HTTP MCP server hosted on Cloudflare Edge (`https://agentseo.locafact.com/mcp`) with an optional Node.js 18+ local stdio bridge (`index.mjs`).

## Option A — Remote Streamable HTTP (Recommended, Zero Dependencies)

Add to Cline MCP settings (`cline_mcp_settings.json`):

```json
{
  "mcpServers": {
    "agentseo-guard": {
      "url": "https://agentseo.locafact.com/mcp",
      "transportType": "streamableHttp"
    }
  }
}
```

## Option B — Local Stdio Bridge (Node.js 18+, No API Key Needed)

```json
{
  "mcpServers": {
    "agentseo-guard": {
      "command": "npx",
      "args": ["-y", "github:applecore2002-sketch/agentseo-guard-mcp"]
    }
  }
}
```

## Verification

Run `curl -sS https://agentseo.locafact.com/mcp` to confirm discovery metadata (`200 OK`).
