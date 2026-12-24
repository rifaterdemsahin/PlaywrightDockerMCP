import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import { fileURLToPath } from "node:url";
import path from "node:path";
import fs from "node:fs";

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));

function dockerArgs(extra = []) {
  return [
    "compose",
    "-f",
    path.join(root, "docker-compose.yml"),
    "run",
    "--rm",
    "-T",
    "playwright-mcp",
    ...extra,
  ];
}

export async function connect(mode, extra = []) {
  const statePath = path.join(root, ".secrets", "skool-state.json");
  let transport;
  if (mode === "cli") {
    transport = new StdioClientTransport({
      command: path.join(root, "node_modules", ".bin", "playwright-mcp"),
      args: [
        "--browser",
        "chromium",
        "--isolated",
        "--headless",
        "--no-sandbox",
        "--storage-state",
        statePath,
        ...extra,
      ],
      cwd: root,
      stderr: "pipe",
    });
  } else {
    transport = new StdioClientTransport({
      command: "docker",
      args: dockerArgs(extra),
      cwd: root,
      stderr: "pipe",
    });
  }
  const stderrChunks = [];
  if (transport.stderr) {
    transport.stderr.on("data", (chunk) => {
      stderrChunks.push(chunk.toString());
    });
  }
  const client = new Client({
    name: "playwright-docker-mcp-script",
    version: "1.0.0",
  });
  await client.connect(transport);
  return {
    client,
    transport,
    stderr: () => stderrChunks.join(""),
    async close() {
      try {
        await client.close();
      } catch {}
      try {
        await transport.close();
      } catch {}
    },
  };
}

function writeTiming(timingPath, payload) {
  if (!timingPath) return;
  fs.mkdirSync(path.dirname(timingPath), { recursive: true });
  fs.writeFileSync(timingPath, JSON.stringify(payload, null, 2));
}

export async function runSteps(mode, steps, options = {}) {
  const started = performance.now();
  const session = await connect(mode, options.extra ?? []);
  const connected = performance.now();
  const results = [];
  try {
    for (const step of steps) {
      const t0 = performance.now();
      const result = await session.client.callTool({
        name: step.tool,
        arguments: step.args ?? {},
      });
      const t1 = performance.now();
      const text = (result.content ?? [])
        .filter((item) => item.type === "text")
        .map((item) => item.text)
        .join("\n");
      results.push({
        tool: step.tool,
        args: step.args ?? {},
        ms: Math.round(t1 - t0),
        isError: Boolean(result.isError),
        text,
      });
    }
  } finally {
    await session.close();
  }
  const finished = performance.now();
  const payload = {
    mode,
    totalMs: Math.round(finished - started),
    connectMs: Math.round(connected - started),
    steps: results.map(({ text, ...meta }) => meta),
  };
  writeTiming(options.timingPath, payload);
  return { results, timing: payload };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const argv = process.argv.slice(2);
  let mode = "docker";
  if (argv[0] === "--cli") {
    mode = "cli";
    argv.shift();
  }
  let timingPath = null;
  if (argv[0] === "--timing") {
    timingPath = argv[1];
    argv.splice(0, 2);
  }
  const steps = [];
  for (let i = 0; i < argv.length; i += 2) {
    steps.push({
      tool: argv[i],
      args: argv[i + 1] ? JSON.parse(argv[i + 1]) : {},
    });
  }
  if (!steps.length) {
    console.error(
      "usage: node scripts/mcp-run.mjs [--cli] [--timing out.json] <tool> [json-args] ..."
    );
    process.exit(1);
  }
  const { results, timing } = await runSteps(mode, steps, { timingPath });
  for (const result of results) {
    console.log(`\n=== ${result.tool} (${result.ms}ms, error=${result.isError}) ===`);
    console.log(result.text);
  }
  console.log(`\n=== timing: ${JSON.stringify(timing)} ===`);
}
