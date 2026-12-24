import path from "node:path";
import { fileURLToPath } from "node:url";
import { runSteps } from "./mcp-run.mjs";

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const args = process.argv.slice(2);
const arg = (name) => {
  const hit = args.find((a) => a.startsWith(`--${name}=`));
  return hit ? hit.slice(name.length + 3) : undefined;
};
const url =
  arg("url") ??
  process.env.SKOOL_URL ??
  "https://www.skool.com/delivery-pilot-8938/classroom/37b310a6?md=e22c2240b96c4cb9b9e16399b4145812";
const imagePath = arg("image") ?? process.env.IMAGE_PATH;
const anchor = arg("anchor") ?? process.env.ANCHOR ?? "Takeaway";
const caption = arg("caption") ?? process.env.CAPTION ?? "";
const mode = args.includes("--cli") ? "cli" : "docker";
const dry = args.includes("--dry");
const timingPath =
  arg("timing") ?? path.join(root, "out", `skool-add-image-${mode}.json`);

if (!imagePath) {
  console.error("Missing --image=<absolute path to local image>");
  process.exit(1);
}

const inspectFunction = `() => {
  const ed = document.querySelector('.ProseMirror');
  const save = [...document.querySelectorAll('button')].find(b => b.textContent.trim() === 'SAVE');
  const kids = [...ed.children].map((c, i) => i + ':' + c.tagName + ':' + c.textContent.trim().slice(0, 60));
  const imgs = [...ed.querySelectorAll('img')].map(i => i.getAttribute('src'));
  return { kids, imgs, saveDisabled: save ? save.disabled : null };
}`;

const verifyFunction = `() => {
  const ed = document.querySelector('.ProseMirror');
  const imgs = [...ed.querySelectorAll('img')].map(i => i.getAttribute('src'));
  const kids = [...ed.children].map((c, i) => i + ':' + c.tagName + ':' + c.textContent.trim().slice(0, 70));
  const txt = ed.innerText;
  return {
    pageTitle: document.title,
    imageCount: imgs.length,
    imgs,
    kids,
    hasCaption: ${JSON.stringify(caption)} ? txt.includes(${JSON.stringify(caption.slice(0, 40))}) : null,
    hasAnchor: txt.includes(${JSON.stringify(anchor)}),
  };
}`;

const prepareFunction = `() => {
  const ed = document.querySelector('.ProseMirror');
  const editor = ed.editor;
  let blockPos = null;
  editor.state.doc.descendants((node, pos) => {
    if (blockPos === null && node.isBlock && node.textContent.includes(${JSON.stringify(anchor)})) {
      blockPos = pos;
    }
  });
  if (blockPos === null) return { ok: false, reason: 'anchor not found' };
  editor.chain().focus().insertContentAt(blockPos, { type: 'paragraph' }).run();
  editor.chain().focus().setTextSelection(blockPos + 1).run();
  const sel = editor.state.selection;
  return { ok: true, blockPos, from: sel.from, parent: sel.$from.parent.type.name };
}`;

const anchorSelector = `.ProseMirror :is(p,h1,h2,h3,h4):has-text(${JSON.stringify(anchor)})`;

const steps = [
  { tool: "browser_navigate", args: { url } },
  { tool: "browser_wait_for", args: { time: 2 } },
  {
    tool: "browser_click",
    args: {
      element: "lesson options button",
      target: "button.bvhTpI",
    },
  },
  { tool: "browser_evaluate", args: { function: prepareFunction } },
  { tool: "browser_click", args: { element: "Image toolbar button", target: 'button[title="Image"]' } },
  { tool: "browser_file_upload", args: { paths: [imagePath] } },
  { tool: "browser_wait_for", args: { time: 4 } },
  { tool: "browser_evaluate", args: { function: inspectFunction } },
];

if (caption) {
  steps.push(
    { tool: "browser_type", args: { element: "lesson editor", target: ".ProseMirror", text: caption, slowly: true } },
    { tool: "browser_evaluate", args: { function: inspectFunction } }
  );
}

if (!dry) {
  steps.push(
    { tool: "browser_click", args: { element: "save lesson button", target: 'button:has-text("SAVE")' } },
    { tool: "browser_wait_for", args: { time: 2 } },
    { tool: "browser_navigate", args: { url } },
    { tool: "browser_wait_for", args: { time: 2 } },
    { tool: "browser_evaluate", args: { function: verifyFunction } }
  );
}

const { results, timing } = await runSteps(mode, steps, { timingPath });

for (const result of results) {
  console.log(`=== ${result.tool} (${result.ms}ms, error=${result.isError}) ===`);
  console.log(result.text.slice(0, 1200));
}

const last = results.at(-1)?.text ?? "";
const parseResult = (text) => {
  const m = text.match(/### Result\s*\n([\s\S]*?)\n### Ran Playwright code/);
  if (!m) return null;
  try {
    return JSON.parse(m[1]);
  } catch {
    return null;
  }
};
const data = parseResult(last);
const ok = dry
  ? Boolean(data && data.imgs?.length && data.saveDisabled === false)
  : Boolean(data && data.imageCount > 1 && data.hasCaption !== false);
console.log(`\n${dry ? "IMAGE_DRY_READY" : "IMAGE_ADDED"}=${ok}`);
console.log(`TIMING=${JSON.stringify(timing)}`);
if (!ok) process.exitCode = 1;
