#!/usr/bin/env node
/**
 * Zero-dependency end-to-end verifier for AgentSEO Guard Remote MCP.
 * Validates Streamable HTTP JSON-RPC 2.0 lifecycle, CORS/OPTIONS preflight,
 * Glama TDQS 1.0 Grade A tool schemas & annotations, and error handling.
 */
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, "..");
const ENDPOINT =
  process.env.AGENTSEO_MCP_URL ||
  "https://agentseo-guard.applecore-mcp.workers.dev/mcp";

const SAMPLE_HTML = [
  "<!doctype html>",
  '<html lang="en">',
  "<head>",
  "  <title>Docs</title>",
  "</head>",
  "<body>",
  "  <h1>Guide</h1>",
  "  <h1>Extra Heading</h1>",
  "  <p>Static documentation page.</p>",
  "</body>",
  "</html>",
].join("\n");

let passed = 0;

async function check(name, fn) {
  await fn();
  passed += 1;
  console.log(`PASS [${passed}] ${name}`);
}

/** Mark each verifier request so sample audits stay out of external metrics. */
function verifierFetch(init = {}) {
  const headers = new Headers(init.headers);
  headers.set("x-agentseo-internal", "1");
  return fetch(ENDPOINT, { ...init, headers });
}

async function rpc(method, params, id = 1) {
  const res = await verifierFetch({
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json, text/event-stream",
    },
    body: JSON.stringify({ jsonrpc: "2.0", id, method, params }),
  });
  const text = await res.text();
  let json = null;
  if (text) json = JSON.parse(text);
  return { status: res.status, headers: res.headers, json, text };
}

async function main() {
  let proposalId = "";

  await check("server.json and glama.json metadata hygiene", async () => {
    const serverJson = JSON.parse(
      await fs.readFile(path.join(REPO_ROOT, "server.json"), "utf8"),
    );
    const glamaJson = JSON.parse(
      await fs.readFile(path.join(REPO_ROOT, "glama.json"), "utf8"),
    );
    assert.ok(serverJson.$schema.includes("server.schema.json"));
    assert.match(serverJson.name, /^io\.github\./);
    assert.ok(serverJson.description.length <= 100);
    assert.equal(serverJson.remotes[0].type, "streamable-http");
    assert.ok(serverJson.remotes[0].url.startsWith("https://"));
    assert.ok(Array.isArray(glamaJson.maintainers));
    assert.ok(glamaJson.maintainers.length >= 1);
  });

  await check("GET /mcp discovery metadata and CORS header", async () => {
    const res = await verifierFetch();
    assert.equal(res.status, 200);
    assert.equal(res.headers.get("access-control-allow-origin"), "*");
    const body = await res.json();
    assert.equal(body.transport, "streamable-http");
    assert.equal(body.tools.length, 4);
  });

  await check("OPTIONS /mcp CORS preflight", async () => {
    const res = await verifierFetch({ method: "OPTIONS" });
    assert.equal(res.status, 204);
    assert.equal(res.headers.get("access-control-allow-origin"), "*");
    assert.match(res.headers.get("access-control-allow-methods") || "", /POST/);
  });

  await check("POST initialize returns protocolVersion, title, and instructions", async () => {
    const res = await rpc(
      "initialize",
      {
        protocolVersion: "2025-03-26",
        capabilities: {},
        clientInfo: { name: "verify-mcp", version: "0.1.0" },
      },
      1,
    );
    assert.equal(res.status, 200);
    assert.equal(res.headers.get("access-control-allow-origin"), "*");
    assert.equal(res.json.result.protocolVersion, "2025-03-26");
    assert.equal(res.json.result.serverInfo.name, "agentseo-guard-mcp");
    assert.equal(res.json.result.serverInfo.title, "AgentSEO Guard MCP");
    assert.ok(res.json.result.instructions.length >= 60);
  });

  await check("POST notifications/initialized returns 202", async () => {
    const res = await verifierFetch({
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        jsonrpc: "2.0",
        method: "notifications/initialized",
      }),
    });
    assert.equal(res.status, 202);
  });

  await check("POST ping returns empty result object", async () => {
    const res = await rpc("ping", {}, 2);
    assert.equal(res.status, 200);
    assert.deepEqual(res.json.result, {});
  });

  await check("POST tools/list passes Glama TDQS 1.0 schema and annotation checks", async () => {
    const res = await rpc("tools/list", {}, 3);
    assert.equal(res.status, 200);
    const tools = res.json.result.tools;
    assert.equal(tools.length, 4);
    const names = tools.map((t) => t.name);
    assert.deepEqual(names, [
      "audit_page_seo",
      "propose_seo_diff",
      "approve_and_export_patch",
      "revert_seo_patch",
    ]);

    for (const tool of tools) {
      assert.ok(tool.description.length >= 60, `Short description: ${tool.name}`);
      assert.equal(tool.inputSchema.type, "object");
      assert.equal(tool.inputSchema.additionalProperties, false);
      assert.ok(
        Array.isArray(tool.inputSchema.required) &&
          tool.inputSchema.required.length >= 1,
      );
      for (const [prop, def] of Object.entries(tool.inputSchema.properties)) {
        assert.ok(typeof def.type === "string", `Missing type: ${tool.name}.${prop}`);
        assert.ok(
          typeof def.description === "string" && def.description.length >= 20,
          `Short prop description: ${tool.name}.${prop}`,
        );
      }
      const ann = tool.annotations;
      assert.ok(ann && typeof ann.title === "string" && ann.title.length >= 10);
      assert.equal(typeof ann.readOnlyHint, "boolean");
      assert.equal(typeof ann.destructiveHint, "boolean");
      assert.equal(typeof ann.idempotentHint, "boolean");
      assert.equal(typeof ann.openWorldHint, "boolean");
      if (ann.readOnlyHint) {
        assert.equal(ann.destructiveHint, false);
        assert.equal(ann.idempotentHint, true);
      }
      assert.equal(ann.destructiveHint, false);
      assert.equal(ann.openWorldHint, false);
    }
  });

  await check("tools/call audit_page_seo inspects static HTML read-only", async () => {
    const res = await rpc(
      "tools/call",
      {
        name: "audit_page_seo",
        arguments: { html: SAMPLE_HTML, filePath: "docs/index.html" },
      },
      4,
    );
    assert.equal(res.status, 200);
    assert.equal(res.json.result.isError, false);
    assert.equal(res.json.result.structuredContent.liveSiteMutated, false);
    assert.equal(res.json.result.structuredContent.rankingGuarantee, false);
    assert.equal(typeof res.json.result.structuredContent.score, "number");
  });

  await check("tools/call propose_seo_diff creates unifiedDiff and revertDiff", async () => {
    const res = await rpc(
      "tools/call",
      {
        name: "propose_seo_diff",
        arguments: {
          html: SAMPLE_HTML,
          filePath: "docs/index.html",
          baseUrl: "https://example.com",
        },
      },
      5,
    );
    assert.equal(res.status, 200);
    assert.equal(res.json.result.isError, false);
    const data = res.json.result.structuredContent;
    proposalId = data.proposalId;
    assert.match(proposalId, /^prop_/);
    assert.ok(data.unifiedDiff.startsWith("--- a/docs/index.html"));
    assert.ok(data.revertDiff.startsWith("--- a/docs/index.html"));
    assert.equal(data.scoreAfter, 100);
    assert.equal(data.liveSiteMutated, false);
  });

  await check("tools/call approve_and_export_patch is idempotent", async () => {
    const r1 = await rpc(
      "tools/call",
      {
        name: "approve_and_export_patch",
        arguments: { proposalId, approver: "verify-mcp" },
      },
      6,
    );
    assert.equal(r1.status, 200);
    assert.equal(r1.json.result.isError, false);
    assert.equal(r1.json.result.structuredContent.status, "approved");

    const r2 = await rpc(
      "tools/call",
      {
        name: "approve_and_export_patch",
        arguments: { proposalId, approver: "verify-mcp" },
      },
      7,
    );
    assert.equal(r2.status, 200);
    assert.equal(r2.json.result.structuredContent.idempotentReplay, true);
  });

  await check("tools/call revert_seo_patch verifies byte-exact restore", async () => {
    const res = await rpc(
      "tools/call",
      {
        name: "revert_seo_patch",
        arguments: {
          proposalId,
          actor: "verify-mcp",
          reason: "end_to_end_verification",
        },
      },
      8,
    );
    assert.equal(res.status, 200);
    assert.equal(res.json.result.isError, false);
    assert.equal(res.json.result.structuredContent.status, "reverted");
    assert.equal(res.json.result.structuredContent.exactRestoreVerified, true);
  });

  await check("Error handling for unknown method, malformed JSON, and unknown tool", async () => {
    const badMethod = await rpc("unknown/method", {}, 9);
    assert.equal(badMethod.status, 404);
    assert.equal(badMethod.json.error.code, -32601);

    const badJson = await verifierFetch({
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: "{not-json",
    });
    assert.equal(badJson.status, 400);
    const badJsonBody = await badJson.json();
    assert.equal(badJsonBody.error.code, -32700);

    const badTool = await rpc(
      "tools/call",
      { name: "does_not_exist", arguments: {} },
      10,
    );
    assert.equal(badTool.status, 200);
    assert.equal(badTool.json.result.isError, true);
  });

  console.log(`\nALL ${passed}/${passed} CHECKS PASSED against ${ENDPOINT}`);
}

main().catch((err) => {
  console.error("VERIFY FAILED:", err);
  process.exit(1);
});
