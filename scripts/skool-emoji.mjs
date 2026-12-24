import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { runSteps } from "./mcp-run.mjs";

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const url =
  process.env.SKOOL_URL ??
  "https://www.skool.com/delivery-pilot-8938/classroom/2ed69230?md=b1adf196b4734b97a92625d30c69889e";
const emoji = process.env.LESSON_EMOJI ?? "🧩";
const newTitle = `${emoji} How to use Browser MCP`;
const mode = process.argv.includes("--cli") ? "cli" : "docker";
const timingPath =
  process.argv.find((arg) => arg.startsWith("--timing="))?.slice(9) ??
  path.join(root, "out", `skool-emoji-${mode}.json`);

const steps = [
  { tool: "browser_navigate", args: { url } },
  {
    tool: "browser_click",
    args: {
      element: "lesson options button",
      target: ".sc-7d1f88cd-0 button:not([aria-label])",
    },
  },
  {
    tool: "browser_type",
    args: {
      element: "lesson title input",
      target: 'input[placeholder="Title"]',
      text: newTitle,
    },
  },
  {
    tool: "browser_click",
    args: { element: "save lesson button", target: 'button:has-text("SAVE")' },
  },
  { tool: "browser_navigate", args: { url } },
  {
    tool: "browser_evaluate",
    args: {
      function: `() => {
        const mainTitle = document.querySelector('.sc-7d1f88cd-1');
        const sideTitle = [...document.querySelectorAll('div[title]')].map(e => e.getAttribute('title'));
        return {
          pageTitle: document.title,
          mainTitle: mainTitle ? mainTitle.textContent.trim() : null,
          titlesInSidebar: sideTitle.filter(t => t.includes('Browser MCP')),
        };
      }`,
    },
  },
];

const { results, timing } = await runSteps(mode, steps, { timingPath });

for (const result of results) {
  console.log(`=== ${result.tool} (${result.ms}ms, error=${result.isError}) ===`);
  console.log(result.text.slice(0, 1200));
}

const verify = results.at(-1)?.text ?? "";
const ok = verify.includes(newTitle);
console.log(`\nTITLE_UPDATED=${ok}`);
console.log(`TIMING=${JSON.stringify(timing)}`);
if (!ok) process.exitCode = 1;
