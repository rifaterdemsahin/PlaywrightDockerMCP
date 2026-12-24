import path from "node:path";
import { fileURLToPath } from "node:url";
import { runSteps } from "./mcp-run.mjs";

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const url =
  process.env.SKOOL_URL ??
  "https://www.skool.com/delivery-pilot-8938/classroom/2ed69230?md=cefcf23179cb430289578d0fdf8d000d";
const videoUrl = process.env.VIDEO_URL ?? "https://www.youtube.com/watch?v=IixdI2bTR1g";
const mode = process.argv.includes("--cli") ? "cli" : "docker";
const timingPath =
  process.argv.find((arg) => arg.startsWith("--timing="))?.slice(9) ??
  path.join(root, "out", `skool-video-${mode}.json`);

const checkFunction = `() => {
  const ed = document.querySelector('.ProseMirror');
  const edTop = ed ? ed.getBoundingClientRect().top : Infinity;
  const videoEl = [...document.querySelectorAll('*')].find(e => {
    const bg = getComputedStyle(e).backgroundImage || '';
    return /ytimg\\.com|youtube|vimeo|mux\\.com/i.test(bg) && e.getBoundingClientRect().top < edTop;
  });
  const rect = videoEl ? videoEl.getBoundingClientRect() : null;
  return {
    hasTopVideo: Boolean(videoEl),
    videoTop: rect ? Math.round(rect.top) : null,
    editorTop: ed ? Math.round(edTop) : null,
    background: videoEl ? getComputedStyle(videoEl).backgroundImage.slice(0, 180) : null,
  };
}`;

const parse = (results) => {
  const text = results.at(-1)?.text ?? "";
  const m = text.match(/### Result\s*\n([\s\S]*?)\n### Ran Playwright code/);
  if (!m) return null;
  try {
    return JSON.parse(m[1]);
  } catch {
    return null;
  }
};

const probe = await runSteps(
  mode,
  [
    { tool: "browser_navigate", args: { url } },
    { tool: "browser_wait_for", args: { time: 2 } },
    { tool: "browser_evaluate", args: { function: checkFunction } },
  ],
  { timingPath: timingPath.replace(/\.json$/, "-probe.json") }
);

const before = parse(probe.results);
if (before?.hasTopVideo) {
  console.log(`VIDEO_TOP_PRESENT=true`);
  console.log(JSON.stringify(before, null, 2));
  process.exit(0);
}
if (!before) {
  console.error("Could not probe lesson video state; aborting before editing.");
  process.exit(1);
}

const steps = [
  { tool: "browser_navigate", args: { url } },
  {
    tool: "browser_click",
    args: { element: "lesson options button", target: ".sc-7d1f88cd-0 button:not([aria-label])" },
  },
  { tool: "browser_click", args: { element: "Add video toolbar button", target: 'button[title="Add video"]' } },
  {
    tool: "browser_type",
    args: { element: "video link input", target: 'input[data-testid="add-video-input"]', text: videoUrl },
  },
  { tool: "browser_click", args: { element: "dialog add button", target: 'form button:has-text("Add")' } },
  { tool: "browser_wait_for", args: { text: "Video added", time: 15 } },
  { tool: "browser_click", args: { element: "save lesson button", target: 'button:has-text("SAVE")' } },
  { tool: "browser_wait_for", args: { time: 2 } },
  { tool: "browser_navigate", args: { url } },
  { tool: "browser_wait_for", args: { time: 2 } },
  { tool: "browser_evaluate", args: { function: checkFunction } },
];

const { results, timing } = await runSteps(mode, steps, { timingPath });

for (const result of results) {
  console.log(`=== ${result.tool} (${result.ms}ms, error=${result.isError}) ===`);
  console.log(result.text.slice(0, 700));
}

const after = parse(results);
const ok = Boolean(after?.hasTopVideo);
console.log(`\nVIDEO_TOP_ADDED=${ok}`);
console.log(`TIMING=${JSON.stringify(timing)}`);
if (!ok) process.exitCode = 1;
