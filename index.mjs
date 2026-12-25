#!/usr/bin/env node
/**
 * Zero-dependency stdio-to-Streamable-HTTP MCP bridge for AgentSEO Guard.
 * Connects local MCP clients (Claude Desktop, Cursor, Windsurf, Inspector)
 * to https://agentseo-guard.applecore-mcp.workers.dev/mcp over JSON-RPC 2.0 on stdio.
 */
import readline from "node:readline";

const ENDPOINT =
  process.env.AGENTSEO_MCP_URL ||
  "https://agentseo-guard.applecore-mcp.workers.dev/mcp";
const API_TOKEN = process.env.AGENTSEO_API_TOKEN || "";
let sessionId = null;

const rl = readline.createInterface({
  input: process.stdin,
  crlfDelay: Infinity,
});

function send(obj) {
  process.stdout.write(JSON.stringify(obj) + "\n");
}

rl.on("line", async (line) => {
  const trimmed = line.trim();
  if (!trimmed) return;

  let msg;
  try {
    msg = JSON.parse(trimmed);
  } catch {
    return;
  }

  const headers = {
    "Content-Type": "application/json",
    Accept: "application/json, text/event-stream",
  };
  if (sessionId) headers["mcp-session-id"] = sessionId;
  if (API_TOKEN) headers["Authorization"] = `Bearer ${API_TOKEN}`;

  try {
    const res = await fetch(ENDPOINT, {
      method: "POST",
      headers,
      body: JSON.stringify(msg),
    });

    const newSession = res.headers.get("mcp-session-id");
    if (newSession) sessionId = newSession;

    if (res.status === 202 || res.status === 204) return;

    const ct = res.headers.get("content-type") || "";
    const text = await res.text();
    if (!text) return;

    if (ct.includes("text/event-stream")) {
      for (const block of text.split(/\r?\n\r?\n/)) {
        const dataLines = block
          .split(/\r?\n/)
          .filter((l) => l.startsWith("data:"))
          .map((l) => l.slice(5).trim());
        if (dataLines.length > 0) {
          const payload = dataLines.join("\n");
          if (payload) process.stdout.write(payload + "\n");
        }
      }
    } else {
      process.stdout.write(text.trim() + "\n");
    }
  } catch (err) {
    if (msg.id !== undefined) {
      send({
        jsonrpc: "2.0",
        id: msg.id,
        error: {
          code: -32603,
          message: err?.message || "Bridge request failed",
        },
      });
    }
  }
});
