import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { runSteps } from "./mcp-run.mjs";

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const args = process.argv.slice(2);
const mode = args.includes("--cli") ? "cli" : "docker";
const memberArg = args.find((a) => a.startsWith("--member="))?.slice("--member=".length);
const outDir = path.join(root, "out");
const answersPath = path.join(outDir, "member-answers.json");

if (!memberArg) {
  console.error('Usage: node scripts/skool-member-answers.mjs --cli --member="Name"');
  process.exit(1);
}

const norm = (s) => String(s || "").replace(/\s+/g, " ").trim().toLowerCase();
const members = JSON.parse(fs.readFileSync(path.join(outDir, "members.json"), "utf8"));
const target = members.find(
  (m) => norm(m.name).includes(norm(memberArg)) || norm(m.username).includes(norm(memberArg))
);
if (!target) {
  console.error(`Member not found in out/members.json: ${memberArg}`);
  process.exit(1);
}

const scrapeFn = `async () => {
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const target = ${JSON.stringify(norm(target.name))};
  const nameNorm = (s) => String(s || '').replace(/\\s+/g, ' ').trim().toLowerCase();
  for (let p = 0; p < 6; p++) {
    const cards = [...document.querySelectorAll('.sc-db9ce526-0')];
    const card = cards.find((c) => nameNorm(c.innerText).includes(target) || nameNorm(c.innerText).includes(${JSON.stringify(norm(target.username))}));
    if (card) {
      const btn = [...card.querySelectorAll('button')].find((b) => /Membership/i.test(b.innerText));
      if (!btn) return { ok: false, reason: 'membership button not found' };
      btn.click();
      await sleep(900);
      const modal = document.querySelector('.skool-ui-base-modal');
      if (!modal) return { ok: false, reason: 'modal not found' };
      const qTab = [...modal.querySelectorAll('button,a,[role=tab],div,span')].filter(
        (e) => e.children.length <= 1 && /^Questions$/i.test((e.innerText || '').trim())
      )[0];
      if (!qTab) return { ok: false, reason: 'questions tab not found', modalText: modal.innerText.slice(0, 800) };
      qTab.click();
      await sleep(900);
      return { ok: true, page: p + 1, modalText: modal.innerText };
    }
    const next = [...document.querySelectorAll('button')].find((b) => b.innerText.trim() === 'Next');
    if (!next || next.disabled) break;
    next.click();
    await sleep(1200);
  }
  return { ok: false, reason: 'member card not found in pagination' };
}`;

const { results } = await runSteps(mode, [
  { tool: "browser_navigate", args: { url: "https://www.skool.com/delivery-pilot-8938/-/members" } },
  { tool: "browser_wait_for", args: { time: 3 } },
  { tool: "browser_evaluate", args: { function: scrapeFn } },
]);

const raw = results.at(-1)?.text ?? "";
const m = raw.match(/### Result\s*\n([\s\S]*?)\n### Ran Playwright code/);
let data = null;
if (m) {
  try {
    data = JSON.parse(m[1]);
  } catch {
    data = null;
  }
}
if (!data?.ok) {
  console.error("Could not read questions:", data?.reason || raw.slice(0, 400));
  process.exit(1);
}

const lines = data.modalText.split("\n").map((s) => s.trim()).filter(Boolean);
const startIdx = lines.findIndex((l) => /^Membership questions:?$/i.test(l));
let qa = [];
let rawAnswerText = "";
if (startIdx >= 0) {
  const rest = lines.slice(startIdx + 1);
  rawAnswerText = rest.join("\n");
  for (let i = 0; i < rest.length; i += 2) {
    const q = rest[i];
    const a = rest[i + 1] ?? "";
    if (q) qa.push({ question: q, answer: a });
  }
}

let store = {};
if (fs.existsSync(answersPath)) {
  try {
    store = JSON.parse(fs.readFileSync(answersPath, "utf8"));
  } catch {
    store = {};
  }
}
store[target.username] = {
  name: target.name,
  username: target.username,
  vip: target.vip,
  level: target.level,
  questions: qa,
  raw: rawAnswerText,
  scrapedAt: new Date().toISOString(),
};
fs.writeFileSync(answersPath, JSON.stringify(store, null, 2));

console.log(`MEMBER_ANSWERS=${target.name} (@${target.username}) count=${qa.length}`);
for (const item of qa) console.log(`Q: ${item.question}\nA: ${item.answer}`);
console.log(`STORE=${answersPath}`);
