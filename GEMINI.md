# AgentSEO Guard MCP Playbook

Use `agentseo-guard` (`https://agentseo.locafact.com/mcp`) to audit raw static HTML for technical SEO metadata hygiene without a headless browser:
1. Call `audit_page_seo` with raw HTML (`readOnlyHint: true`).
2. Call `propose_seo_diff` to generate a reversible Git unified diff (`unifiedDiff`) and inverse rollback diff (`revertDiff`).
3. Never auto-edit production files without human approval; present the unified diff and use `approve_and_export_patch` or `revert_seo_patch`.
