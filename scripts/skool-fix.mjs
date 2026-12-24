import path from "node:path";
import { fileURLToPath } from "node:url";
import { runSteps } from "./mcp-run.mjs";

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const url =
  process.env.SKOOL_URL ??
  "https://www.skool.com/delivery-pilot-8938/classroom/2ed69230?md=cefcf23179cb430289578d0fdf8d000d";
const mode = process.argv.includes("--cli") ? "cli" : "docker";
const dry = process.argv.includes("--dry");
const timingPath =
  process.argv.find((arg) => arg.startsWith("--timing="))?.slice(9) ??
  path.join(root, "out", `skool-fix-${mode}.json`);

const img = (fileid, hash) =>
  `<div style="display: flex; align-items: center; justify-content: center;" contenteditable="false" draggable="true"><img id="${fileid}" style="max-height: 500px" src="https://assets.skool.com/f/1278f2aff9e14361a73da2c9c5b4b796/${hash}-md.png" alt="image.png" title="image.png" fileid="${fileid}" originalsrc="https://assets.skool.com/f/1278f2aff9e14361a73da2c9c5b4b796/${hash}.png"></div>`;

const html = `<p>👋 <strong>Welcome!</strong> This guide walks you through setting up a <strong>Playwright MCP</strong> (Model Context Protocol) project with <strong>Kilo CLI</strong> to automate browser tasks — like opening a Skool classroom lesson and updating its title — using both the local CLI and an isolated Docker environment.</p>
<p>🪟 <strong>Quick start:</strong> Keep the Kilo CLI on the left and the Skool lesson on the right. Running them side by side might need a little setup.</p>
${img("4607b7c592cd43d1999fa7099cde30ea", "cce0a66151f145e791d9f1812f036944e826296d34a04cefa29bdf9fa77a268c")}
<p>🧪 <strong>Why Docker?</strong> Playwright runs in its own browser environment. Running it in Docker keeps dependencies isolated and reproducible.</p>
${img("3fad816356fd4f56bd9b71d85403d095", "029f626a7e394adb99e32238d03c86da499740ce991643a09db9c0ee9ffb1d4a")}
<h3>🚀 1. Initial Workspace &amp; Approach</h3>
<ul>
<li><p>🪟 <strong>Dual-window setup:</strong> Start with the CLI tool (Kilo CLI) open on the left and the target browser window (Skool's <em>Delivery Pilot</em> classroom) open on the right. Note: running them side-by-side may not work smoothly without proper setup.</p></li>
<li><p>🐳 <strong>Environment isolation:</strong> Playwright uses its own dedicated browser environment, which can run inside <strong>Docker</strong> to keep dependencies contained.</p></li>
<li><p>🔐 <strong>Authentication check:</strong> In the first screenshot, Kilo CLI shows an <code>Authentication failed: Please reauthenticate to Kilo.</code> error — fix this before running commands.</p></li>
</ul>
<h3>⚙️ 2. Step 1: Initial Project Setup &amp; Automation Prompt</h3>
<p>💻 In Kilo CLI (configured with <strong>Code – DeepSeek V4.1 Flash 1214 (Deep Infra, medium)</strong> inside <code>~/projects/PlaywrightDockerMCP:main</code>), submit this prompt to set up the project and define the first automation task:</p>
<blockquote><p>📝 <strong>Rewritten Prompt:</strong> Create a Playwright MCP project and install all necessary components both inside Docker and on the CLI. Your first goal is to navigate to the <a href="https://www.skool.com/delivery-pilot-8938/classroom/2ed69230?md=81adf196b4734b97a92b25d30cc09897e">Skool lesson</a> and add an emoji to the lesson title ("How to use Browser MCP"). Document the entire installation and trigger process, and create a performance document recording how long each step takes to execute.</p></blockquote>
<h3>🧱 3. Step 2: Browser Installation &amp; Docker Build (with Timing)</h3>
<p>🛠️ The CLI runs two main installation phases while recording execution timestamps with Python:</p>
<ul>
<li><p>⬇️ <strong>Local CLI Browser Download:</strong> Downloads <strong>Chrome Headless Shell 160.0.8195.19</strong> (<code>playwright chromium-headless-shell v1259</code>, 102.6 MiB) to <code>/Users/rifaterdemsahin/Library/Caches/ms-playwright/chromium_headless_shell-1259</code>.</p><ul><li><p>⏱️ <strong>Timing output:</strong> <code>cli_browser_install_s</code> logged as <code>1798130397.197622 - 1798130378.4228532</code> (about <strong>18.77 seconds</strong>).</p></li></ul></li>
<li><p>🐳 <strong>Docker Image Build:</strong> Builds the containerized Playwright MCP image, logs output to <code>/tmp/pw-mcp-docker-build.log</code>, and prints the exit code (<code>docker_build_rc</code>) plus elapsed build duration (<code>docker_build_s</code>):</p></li>
</ul>
<pre><code class="language-shell">t0=$(python3 -c 'import time; print(time.time())')
docker build -t playwright-docker-mcp:local . &gt; /tmp/pw-mcp-docker-build.log 2&gt;&amp;1
rc=$?
t1=$(python3 -c 'import time; print(time.time())')
python3 -c "print(f'docker_build_rc=$rc docker_build_s={$t1-$t0}')"
tail -15 /tmp/pw-mcp-docker-build.log</code></pre>
<h3>📤 4. Step 3: Documentation &amp; Repository Push Prompt</h3>
<p>📚 Once the build is queued or completed, queue a follow-up prompt in Kilo CLI to document the project and publish it to Git.</p>
<h3>📝 Assignment</h3>
<p>✅ Complete this hands-on task to prove your Playwright MCP setup works end to end:</p>
<ol>
<li><p>📦 Export your logged-in Skool session: python3 scripts/export-skool-state.py</p></li>
<li><p>🤖 Run the Playwright Docker MCP task: node scripts/skool-emoji.mjs</p></li>
<li><p>🔁 Reload the lesson and confirm the emoji appears in the lesson title.</p></li>
<li><p>💬 Post your result, screenshot, and total run time in the community tab using the guidelines in the assignment hub.</p></li>
</ol>
<p>🎯 <strong>Deliverable:</strong> a passing run with TITLE_UPDATED=true and the timing in milliseconds.</p>`;

const pasteFunction = `() => {
  const html = ${JSON.stringify(html)};
  const ed = document.querySelector('.ProseMirror');
  const dt = new DataTransfer();
  dt.setData('text/html', html);
  dt.setData('text/plain', ed.innerText);
  const ev = new ClipboardEvent('paste', { bubbles: true, cancelable: true, clipboardData: dt });
  const notCanceled = ed.dispatchEvent(ev);
  return { notCanceled, html: ed.innerHTML };
}`;

const inspectFunction = `() => {
  const ed = document.querySelector('.ProseMirror');
  const save = [...document.querySelectorAll('button')].find(b => b.textContent.trim() === 'SAVE');
  return {
    len: ed ? ed.innerText.length : 0,
    imgs: ed ? [...ed.querySelectorAll('img')].map(i => ({ src: i.getAttribute('src'), id: i.id })) : [],
    empties: ed ? [...ed.children].filter(c => !c.textContent.trim() && !c.querySelector('img')).length : 0,
    headings: ed ? [...ed.querySelectorAll('h3')].map(h => h.textContent.trim()) : [],
    hasStrayFence: ed ? ed.innerText.includes('\`\`\`') : null,
    saveDisabled: save ? save.disabled : null,
  };
}`;

const verifyFunction = `() => {
  const text = document.body.innerText;
  const idx = text.indexOf('📝 Assignment');
  const ed = document.querySelector('.ProseMirror');
  return {
    pageTitle: document.title,
    hasAssignmentHeading: idx >= 0,
    snippet: idx >= 0 ? text.slice(idx, idx + 620) : null,
    imgs: ed ? ed.querySelectorAll('img').length : 0,
    hasCommunityHub: text.includes('community tab using the guidelines in the assignment hub'),
  };
}`;

const steps = [
  { tool: "browser_navigate", args: { url } },
  {
    tool: "browser_click",
    args: { element: "lesson options button", target: ".sc-7d1f88cd-0 button:not([aria-label])" },
  },
  { tool: "browser_click", args: { element: "lesson editor", target: ".ProseMirror" } },
  { tool: "browser_press_key", args: { key: "Meta+A" } },
  { tool: "browser_evaluate", args: { function: pasteFunction } },
  { tool: "browser_evaluate", args: { function: inspectFunction } },
];

if (!dry) {
  steps.push(
    { tool: "browser_click", args: { element: "save lesson button", target: 'button:has-text("SAVE")' } },
    { tool: "browser_navigate", args: { url } },
    { tool: "browser_evaluate", args: { function: verifyFunction } }
  );
}

const { results, timing } = await runSteps(mode, steps, { timingPath });

for (const result of results) {
  console.log(`=== ${result.tool} (${result.ms}ms, error=${result.isError}) ===`);
  console.log(result.text.slice(0, 2000));
}

const verify = dry ? results.at(-1)?.text ?? "" : results.at(-1)?.text ?? "";
const ok = dry
  ? verify.includes("saveDisabled") && verify.includes("false")
  : verify.includes("hasAssignmentHeading") && verify.includes("true") && verify.includes("hasCommunityHub") && verify.includes("true");
console.log(`\n${dry ? "FIX_DRY_READY" : "SKOOL_PAGE_FIXED"}=${ok}`);
console.log(`TIMING=${JSON.stringify(timing)}`);
if (!ok) process.exitCode = 1;
