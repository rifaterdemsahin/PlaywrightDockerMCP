import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { runSteps } from "./mcp-run.mjs";

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const url =
  process.env.SKOOL_URL ??
  "https://www.skool.com/delivery-pilot-8938/classroom/2ed69230?md=cefcf23179cb430289578d0fdf8d000d";
const mode = process.argv.includes("--cli") ? "cli" : "docker";
const timingPath =
  process.argv.find((arg) => arg.startsWith("--timing="))?.slice(9) ??
  path.join(root, "out", `skool-assignment-${mode}.json`);

const items = [
  "Export your logged-in Skool session: python3 scripts/export-skool-state.py",
  "Run the Playwright Docker MCP task: node scripts/skool-emoji.mjs",
  "Reload the lesson and confirm the emoji appears in the lesson title.",
  "Post your result, screenshot, and total run time in the community tab using the guidelines in the assignment hub.",
];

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
    tool: "browser_click",
    args: {
      element: "last paragraph of lesson editor",
      target: ".ProseMirror > p:last-child",
    },
  },
  {
    tool: "browser_click",
    args: { element: "Heading 3 toolbar button", target: 'button[title="Heading 3"]' },
  },
  {
    tool: "browser_type",
    args: { element: "lesson editor", target: ".ProseMirror", text: "📝 Assignment", slowly: true },
  },
  { tool: "browser_press_key", args: { key: "Enter" } },
  {
    tool: "browser_type",
    args: {
      element: "lesson editor",
      target: ".ProseMirror",
      text: "Complete this hands-on task to prove your Playwright MCP setup works end to end:",
      slowly: true,
    },
  },
  { tool: "browser_press_key", args: { key: "Enter" } },
  {
    tool: "browser_click",
    args: { element: "Numbered list toolbar button", target: 'button[title="Numbered list"]' },
  },
];

items.forEach((item, index) => {
  steps.push({
    tool: "browser_type",
    args: { element: "lesson editor", target: ".ProseMirror", text: item, slowly: true },
  });
  if (index < items.length - 1) {
    steps.push({ tool: "browser_press_key", args: { key: "Enter" } });
  }
});

steps.push(
  { tool: "browser_press_key", args: { key: "Enter" } },
  { tool: "browser_press_key", args: { key: "Enter" } },
  {
    tool: "browser_type",
    args: {
      element: "lesson editor",
      target: ".ProseMirror",
      text: "Deliverable: a passing run with TITLE_UPDATED=true and the timing in milliseconds.",
      slowly: true,
    },
  },
  {
    tool: "browser_evaluate",
    args: {
      function: `() => {
        const ed = document.querySelector('.ProseMirror');
        const save = [...document.querySelectorAll('button')].find(b => b.textContent.trim() === 'SAVE');
        return {
          tail: ed ? ed.innerHTML.slice(-900) : null,
          saveDisabled: save ? save.disabled : null,
        };
      }`,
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
        const text = document.body.innerText;
        const idx = text.indexOf('📝 Assignment');
        return {
          pageTitle: document.title,
          hasAssignmentHeading: idx >= 0,
          snippet: idx >= 0 ? text.slice(idx, idx + 620) : null,
          headings: [...document.querySelectorAll('h3')].map(e => e.textContent.trim()).filter(Boolean),
        };
      }`,
    },
  }
);

const { results, timing } = await runSteps(mode, steps, { timingPath });

for (const result of results) {
  console.log(`=== ${result.tool} (${result.ms}ms, error=${result.isError}) ===`);
  console.log(result.text.slice(0, 900));
}

const verify = results.at(-1)?.text ?? "";
const ok = verify.includes("hasAssignmentHeading") && verify.includes("true") && verify.includes("Deliverable:");
console.log(`\nASSIGNMENT_ADDED=${ok}`);
console.log(`TIMING=${JSON.stringify(timing)}`);
if (!ok) process.exitCode = 1;
