import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { runSteps } from "./mcp-run.mjs";

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const args = process.argv.slice(2);
const mode = args.includes("--cli") ? "cli" : "docker";
const arg = (name) => {
  const hit = args.find((a) => a.startsWith(`--${name}=`));
  return hit ? hit.slice(name.length + 3) : undefined;
};
const planPathArg = arg("plan");
const memberArg = arg("member");
const outDir = path.join(root, "out");
const sentLogPath = path.join(outDir, "dm-sent.json");

function norm(s) {
  return String(s || "").replace(/\s+/g, " ").trim().toLowerCase();
}

// 1. locate plan
let planFile = planPathArg ? path.resolve(root, planPathArg) : null;
if (!planFile && memberArg) {
  const needle = norm(memberArg);
  const files = fs.readdirSync(outDir).filter((f) => /^member-plan-.*\.json$/.test(f));
  for (const f of files) {
    const p = JSON.parse(fs.readFileSync(path.join(outDir, f), "utf8"));
    if (norm(p.member?.name).includes(needle) || norm(p.member?.username).includes(needle)) {
      planFile = path.join(outDir, f);
      break;
    }
  }
}
if (!planFile || !fs.existsSync(planFile)) {
  console.error("No member plan found. Run: node scripts/skool-members.mjs --cli --member=\"<name>\"");
  process.exit(1);
}
const plan = JSON.parse(fs.readFileSync(planFile, "utf8"));
const member = plan.member;
const message = plan.plan?.draftMessage;
if (!message) {
  console.error("Plan has no draftMessage:", planFile);
  process.exit(1);
}
const profileUrl = member.profileUrl.startsWith("http")
  ? member.profileUrl
  : `https://www.skool.com${member.profileUrl}`;

// markers used to detect the message in chat history (must match rendered message)
const markers = [
  "Passenger (Level 1)",
  "Boarding (Level 2)",
  "Navigator (Level 3)",
  "always invited to cohort events",
  "Assignment for that lesson",
  "Write your intro post",
  "invited to our onsite courses",
  "Module 2 Index",
].filter((m) => norm(message).includes(norm(m)));
// always include the first line as a unique marker for this specific message
const firstLine = norm(message.split("\n")[0]);
if (firstLine) markers.push(firstLine);

// local sent log guard
let sentLog = {};
if (fs.existsSync(sentLogPath)) {
  try {
    sentLog = JSON.parse(fs.readFileSync(sentLogPath, "utf8"));
  } catch {
    sentLog = {};
  }
}
const memberKey = member.username || norm(member.name);
const messageHash = Buffer.from(norm(message)).toString("base64").slice(0, 48);
const prior = sentLog[memberKey];
const logSaysSent = Boolean(prior && Array.isArray(prior.hashes) && prior.hashes.includes(messageHash));

const chatTextFunction = `() => {
  const ta = document.querySelector('textarea[placeholder^="Message "]');
  return { opened: !!ta, text: document.body.innerText };
}`;

const openChat = [
  { tool: "browser_navigate", args: { url: profileUrl } },
  { tool: "browser_wait_for", args: { time: 2 } },
  { tool: "browser_click", args: { element: "CHAT button", target: 'button:has-text("CHAT")' } },
  { tool: "browser_wait_for", args: { time: 2 } },
];

if (logSaysSent) {
  console.log(`ALREADY_SENT_LOG=true member=${member.name} hash=${messageHash}`);
  process.exit(0);
}

// 2. read-only check: open chat and look for the message markers
const check = await runSteps(mode, [
  ...openChat,
  { tool: "browser_evaluate", args: { function: chatTextFunction } },
]);

const extractJson = (text) => {
  const m = text.match(/### Result\s*\n([\s\S]*?)\n### Ran Playwright code/);
  if (!m) return null;
  try {
    return JSON.parse(m[1]);
  } catch {
    return null;
  }
};
const checkData = extractJson(check.results.at(-1)?.text ?? "");
if (!checkData) {
  console.error("Could not read chat state; aborting without sending.");
  process.exit(1);
}
const chatNorm = norm(checkData.text);
const found = markers.filter((mk) => chatNorm.includes(norm(mk)));
if (found.length === markers.length) {
  console.log(`ALREADY_SENT_CHAT=true member=${member.name} markers=${markers.length}`);
  sentLog[memberKey] = sentLog[memberKey] || { name: member.name, hashes: [], at: [] };
  if (!sentLog[memberKey].hashes.includes(messageHash)) {
    sentLog[memberKey].hashes.push(messageHash);
    sentLog[memberKey].at.push(new Date().toISOString());
    fs.writeFileSync(sentLogPath, JSON.stringify(sentLog, null, 2));
  }
  process.exit(0);
}

// 3. not sent -> send ONCE in one session
const setTextFunction = `() => {
  const ta = document.querySelector('textarea[placeholder^="Message "]');
  if (!ta) return { ok: false, reason: 'textarea not found' };
  ta.focus();
  const setter = Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype, 'value').set;
  setter.call(ta, ${JSON.stringify(message)});
  ta.dispatchEvent(new Event('input', { bubbles: true }));
  return { ok: ta.value.length > 0, length: ta.value.length, preview: ta.value.slice(0, 80) };
}`;

const sendSteps = [
  ...openChat,
  { tool: "browser_evaluate", args: { function: setTextFunction } },
  { tool: "browser_press_key", args: { key: "Enter" } },
  { tool: "browser_wait_for", args: { time: 3 } },
  { tool: "browser_evaluate", args: { function: chatTextFunction } },
];

console.log(`SENDING_ONCE member=${member.name} (@${member.username}) markers=${markers.length}`);
const send = await runSteps(mode, sendSteps);
for (const r of send.results) {
  if (r.isError) console.log(`step error: ${r.tool} ${r.text.slice(0, 200)}`);
}
const sendData = extractJson(send.results.at(-1)?.text ?? "");
const afterNorm = norm(sendData?.text || "");
const appeared = markers.every((mk) => afterNorm.includes(norm(mk)));

if (!appeared) {
  console.error("SEND_UNVERIFIED=true — no duplicate attempt made. Check chat manually.");
  process.exit(2);
}

// 4. verify on a fresh load that the message is in chat history
const verify = await runSteps(mode, [
  ...openChat,
  { tool: "browser_evaluate", args: { function: chatTextFunction } },
]);
const verifyData = extractJson(verify.results.at(-1)?.text ?? "");
const verifyNorm = norm(verifyData?.text || "");
const persisted = markers.every((mk) => verifyNorm.includes(norm(mk)));

console.log(`MESSAGE_SENT=true`);
console.log(`MESSAGE_PERSISTED=${persisted}`);
if (persisted) {
  sentLog[memberKey] = sentLog[memberKey] || { name: member.name, hashes: [], at: [] };
  sentLog[memberKey].hashes.push(messageHash);
  sentLog[memberKey].at.push(new Date().toISOString());
  fs.writeFileSync(sentLogPath, JSON.stringify(sentLog, null, 2));
  console.log(`SENT_LOG=${sentLogPath}`);
} else {
  console.warn("Message appeared in session but not on fresh load — not logging as sent. Check manually.");
  process.exitCode = 2;
}
