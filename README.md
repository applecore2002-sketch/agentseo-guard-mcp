# AgentSEO Guard MCP

[![Listed in Awesome MCP Servers](https://sagargupta.online/awesome-mcp-servers/badge.svg)](https://github.com/Sagargupta16/awesome-mcp-servers)
[![Indexed on TensorBlock MCP Index](https://mcp-index.tensorblock.co/v1/servers/github-applecore2002-sketch-agentseo-guard-mcp-5a9ae94f/badge.svg)](https://www.tensorblock.co/mcp/servers/github-applecore2002-sketch-agentseo-guard-mcp-5a9ae94f)


Remote **Streamable HTTP MCP server** (and zero-dependency local **stdio** bridge) for browserless static HTML SEO metadata auditing, deterministic Git unified diff generation, human approval export, and byte-exact revert patches.

- **Remote MCP Endpoint:** `https://agentseo.locafact.com/mcp`
- **Interactive Sandbox:** https://agentseo.locafact.com/
- **Protocol:** JSON-RPC 2.0 over Streamable HTTP (`2025-03-26`) with CORS & `OPTIONS` preflight support
- **Auth:** No signup and no API key required for the public sandbox (`storageMode: ephemeral-sandbox`)

## Try a live URL or sample audit without installing anything

Open the [interactive sandbox](https://agentseo.locafact.com/) and either enter **any public `https://` URL** (`Audit Live URL` checks the 6 static HTML signals plus `/robots.txt` and `/llms.txt` availability) or keep the sample HTML and click **1. Audit HTML SEO**.

From any audit result you can click **2. Generate PR Diff Proposal** to inspect a reversible unified Git diff, or click **Export Printable Client Audit Report (HTML)** to download a standalone client-ready report. Nothing is published to your site. Use sample or public data only in the public sandbox.

## 3-Line Quickstart

For developer verification, run these commands from the repository root. They contact the hosted endpoint.

```bash
curl -sS https://agentseo.locafact.com/mcp
node scripts/verify-mcp.mjs
```

Or add `https://agentseo.locafact.com/mcp` directly to any remote MCP client below.

## Client Configuration

### Gemini CLI Extension (Zero-Config Install)

Install directly via [`gemini-extension.json`](./gemini-extension.json):

```bash
gemini extensions install https://github.com/applecore2002-sketch/agentseo-guard-mcp
```

### Claude Desktop, Cursor & Windsurf (Remote Streamable HTTP)

```json
{
  "mcpServers": {
    "agentseo-guard": {
      "url": "https://agentseo.locafact.com/mcp"
    }
  }
}
```

### Claude Code

```bash
claude mcp add --transport http agentseo-guard https://agentseo.locafact.com/mcp
```

### VS Code (`.vscode/mcp.json`)

```json
{
  "servers": {
    "agentseo-guard": {
      "type": "http",
      "url": "https://agentseo.locafact.com/mcp"
    }
  }
}
```

### Local Stdio Bridge (Optional, Node.js 18+)

Use the zero-dependency stdio-to-Streamable-HTTP bridge in [`index.mjs`](./index.mjs):

```json
{
  "mcpServers": {
    "agentseo-guard": {
      "command": "node",
      "args": ["index.mjs"]
    }
  }
}
```

Optional environment variables:
- `AGENTSEO_MCP_URL` — Override the MCP endpoint (defaults to `https://agentseo.locafact.com/mcp`)
- `AGENTSEO_API_TOKEN` — Optional bearer token header for self-hosted deployments behind authentication (unused on the public sandbox)

## Available MCP Tools (Glama TDQS 1.0 Compliant)

All four tools define strict JSON schemas (`additionalProperties: false`, required fields, per-property descriptions) and zero-contradiction MCP annotations.

| Tool | Required Inputs | Key Optional Inputs | Output Summary | Annotations |
| --- | --- | --- | --- | --- |
| **`audit_page_seo`** | `html` (string) | `filePath` (string) | Read-only 6-signal audit (`title`, `meta description`, `canonical`, `og:image`, `JSON-LD`, single `h1`), score `0–100`, structured issues, `liveSiteMutated: false`, `rankingGuarantee: false`. | `readOnlyHint: true` · `destructiveHint: false` · `idempotentHint: true` · `openWorldHint: false` |
| **`propose_seo_diff`** | `html` (string) | `filePath`, `baseUrl`, `autoDraft`, `auditRunId`, `fixes` (`title`, `description`, `canonical`, `ogImage`, `h1`, `demoteExtraH1`, `jsonLd`) | Pending proposal (`proposalId`), `scoreBefore`/`scoreAfter`, SHA-256 `beforeHash`/`afterHash`, Git-compatible `unifiedDiff`, inverse `revertDiff`, `liveSiteMutated: false`. | `readOnlyHint: false` · `destructiveHint: false` · `idempotentHint: false` · `openWorldHint: false` |
| **`approve_and_export_patch`** | `proposalId` (string) | `approver` (string) | Marks proposal `approved`, records audit log entry, returns verified `unifiedDiff`, `revertDiff`, SHA-256 hashes, and `git apply` instructions. Repeatable (`idempotentReplay`). | `readOnlyHint: false` · `destructiveHint: false` · `idempotentHint: true` · `openWorldHint: false` |
| **`revert_seo_patch`** | `proposalId` (string) | `actor` (string), `reason` (string) | Marks proposal `reverted`, returns verified inverse `revertDiff` with `exactRestoreVerified: true` confirming byte-exact rollback to `beforeHash`. | `readOnlyHint: false` · `destructiveHint: false` · `idempotentHint: true` · `openWorldHint: false` |

## Example ASCII Unified Diff Output

Captured directly from `tools/call` → `propose_seo_diff` against `https://agentseo-guard.applecore-mcp.workers.dev/mcp`:

```diff
--- a/index.html
+++ b/index.html
@@ -1,11 +1,23 @@
 <!doctype html>
 <html lang="en">
 <head>
-  <title>Docs</title>
+  <title>Guide — Static Reference Guide and Technical Documentation</title>
+  <meta name="description" content="Guide: technical documentation, static HTML metadata checklist, and reviewable Git diff guidance for web maintainers. Includes structured metadata and rol." />
+  <link rel="canonical" href="https://example.com/" />
+  <meta property="og:image" content="https://example.com/og-card.png" />
+  <script type="application/ld+json">
+{
+  "@context": "https://schema.org",
+  "@type": "WebPage",
+  "name": "Guide — Static Reference Guide and Technical Documentation",
+  "description": "Guide: technical documentation, static HTML metadata checklist, and reviewable Git diff guidance for web maintainers. Includes structured metadata and rol.",
+  "url": "https://example.com/"
+}
+  </script>
 </head>
 <body>
   <h1>Guide</h1>
-  <h1>Extra</h1>
+  <h2>Extra</h2>
   <p>Static documentation page.</p>
 </body>
 </html>
```

## Free Hosted/CLI vs Self-Host Kit ($29 Solo / $79 Agency)

Disclosure: I maintain AgentSEO Guard. The public sandbox MCP endpoint, GitHub Marketplace Action, and zero-dependency CLI are free. The paid edition is a separate 13-file Cloudflare Worker Self-Host Kit ZIP for teams that want to run audits inside their own Cloudflare account.

| | Free (Hosted MCP + CLI + Action) | Self-Host Kit ($29 Solo / $79 Agency) |
| --- | --- | --- |
| What you get | Hosted `/mcp` sandbox (`io.github.applecore2002-sketch/agentseo-guard-mcp`), [GitHub Marketplace Action](https://github.com/marketplace/actions/agentseo-guard-static-html-audit) (`v1.0.0`), and [`agentseo-check`](https://github.com/applecore2002-sketch/agentseo-check) CLI | 13-file Cloudflare Worker Self-Host Kit ZIP (source code included, editable for internal pipelines) |
| Pricing | $0, MIT open-source tooling and public ephemeral sandbox | $29 Solo / $79 Agency, one-time (no subscription, no monthly fee, no usage renewal) |
| Data path | Ephemeral public Worker sandbox (`storageMode: ephemeral-sandbox`) | Deploys to your Cloudflare account, where you manage storage and access to unpublished or client HTML |
| Best for | Testing static HTML audits, solo experiments, and open-source CI checks | Agencies auditing multiple client sites or teams needing account isolation and source ownership |

Start with the free hosted endpoint (no signup, no API key):

```json
{
  "mcpServers": {
    "agentseo-guard": {
      "url": "https://agentseo.locafact.com/mcp"
    }
  }
}
```

```bash
curl -sS https://agentseo.locafact.com/mcp
```

- **Product page & interactive sandbox:** https://agentseo.locafact.com/
- **Official MCP Registry:** `io.github.applecore2002-sketch/agentseo-guard-mcp` (`v1.0.0`)
- **Glama Connector:** [OWNERSHIP_VERIFIED](https://glama.ai/mcp/connectors/dev.workers.applecore-mcp.agentseo-guard/agent-seo-guard-mcp) (`TDQS A 4.2/5.0`, uptime `100.0%`)
- **GitHub Marketplace Action:** https://github.com/marketplace/actions/agentseo-guard-static-html-audit
- **Honest limits:** Static HTML only (no browser-side JS rendering and no headless browser). Evaluate your site with the free sandbox or CLI before buying; Solo and Agency ship the same 13-file ZIP (Solo for single-site/personal use, Agency for multi-client/team use). No ranking, indexing, or traffic guarantees.

## Honest Scope & Free Sandbox Boundaries

- **Ephemeral Public Sandbox:** The hosted endpoint runs in `storageMode: "ephemeral-sandbox"` with a bounded FIFO in-memory store (up to `100` audit runs, `100` proposals, and `100` audit logs per Worker isolate). Data is non-durable and may evict after traffic or isolate restarts.
- **Static HTML Only:** Parses raw HTML text without running JavaScript or a headless browser. Client-side JS-injected metadata tags are outside scope.
- **Human Approval Gate:** No tool edits your repository or live production site directly. Maintainers review and apply exported patches manually via `git apply`.
- **No Ranking Guarantees:** Audits technical HTML metadata hygiene only. Does not promise or guarantee search engine indexing, rankings, or traffic outcomes.
- **Safe URL & Path Validation:** Rejects non-HTTPS canonical/`og:image` URLs, loopback/private/metadata IP ranges, unsafe URI schemes, and path traversal sequences in `filePath`.

## Verification

Run the included zero-dependency end-to-end check against the live endpoint:

```bash
npm run verify
```

`scripts/verify-mcp.mjs` checks:
- `server.json` & `glama.json` schema hygiene
- `GET /mcp` discovery metadata & CORS headers
- `OPTIONS /mcp` `204` preflight response
- `initialize` (`protocolVersion`, `serverInfo.title`, `instructions`), `notifications/initialized` (`202`), `ping`
- `tools/list` Glama TDQS 1.0 schema and annotation checks across all 4 tools
- Full `tools/call` lifecycle: `audit_page_seo` → `propose_seo_diff` → `approve_and_export_patch` (idempotent replay) → `revert_seo_patch` (`exactRestoreVerified: true`)
- Error responses for unknown method (`-32601`), malformed JSON (`-32700`), and unknown tool (`isError: true`)

## Guides & Resources

- [Static Site SEO Audit for Cloudflare Pages](https://agentseo.locafact.com/guides/static-site-seo-audit-cloudflare-pages)
- [Safe AI SEO Edits With Git Unified Diff Workflow](https://agentseo.locafact.com/guides/git-unified-diff-seo-workflow)
- [Remote MCP SEO Audit Without Headless Chrome](https://agentseo.locafact.com/guides/remote-mcp-seo-audit-without-headless-chrome)
- [AgentSEO Guard `llms.txt`](https://agentseo.locafact.com/llms.txt)
- [n8n Human-Approval Workflow Template](https://agentseo.locafact.com/templates/n8n-agentseo-approval.json)

## License

[MIT](./LICENSE) © 2026 AgentSEO Guard
