import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { runSteps } from "./mcp-run.mjs";

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const args = process.argv.slice(2);
const mode = args.includes("--cli") ? "cli" : "docker";
const memberArg = args.find((a) => a.startsWith("--member="))?.slice("--member=".length);
const url = "https://www.skool.com/delivery-pilot-8938/-/members";
const outDir = path.join(root, "out");
fs.mkdirSync(outDir, { recursive: true });
const answersPath = path.join(outDir, "member-answers.json");
let answersStore = {};
if (fs.existsSync(answersPath)) {
  try {
    answersStore = JSON.parse(fs.readFileSync(answersPath, "utf8"));
  } catch {
    answersStore = {};
  }
}

const LEVELS = {
  1: { name: "Passenger", emoji: "🧳", benefit: 'Unlock "🏅 Students → Certified Architect Professional"; you are always invited to cohort events or watch them.', nextStep: "Introduce yourself in the Community tab, finish one lesson from the classroom, then complete the 📝 Assignment for that lesson.", leaderboard: "Write your intro post", points: 5 },
  2: { name: "Boarding", emoji: "🎫", benefit: 'Unlock "📝 Students → Exam Prep" and full online courses.', nextStep: "Complete the next online course module and book your Exam Prep session this week.", leaderboard: "Finish an online course module", points: 15 },
  3: { name: "Navigator", emoji: "🧭", benefit: "You can participate in onsite sessions and act as an onsite coordinator.", nextStep: "Claim a coordinator slot at the next onsite meetup (Cambridge, Oxford, London or Reading) and bring one guest.", leaderboard: "Coordinate or host an onsite session", points: 50 },
  4: { name: "Cadet", emoji: "🛫", benefit: "Publish your own content to the community.", nextStep: "Create and publish one short lesson, post or walkthrough from what you just built.", leaderboard: "Publish original content", points: 50 },
  5: { name: "Co-Pilot", emoji: "🎮", benefit: "Build your own apps and agents.", nextStep: "Turn your workflow into a small app/agent demo and share the build.", leaderboard: "Ship an app or agent demo", points: 100 },
  6: { name: "First Officer", emoji: "✈️", benefit: "Hire new crew and help onboard them.", nextStep: "Refer or invite one person who would benefit, then help them get boarded.", leaderboard: "Refer a new crew member", points: 100 },
  7: { name: "Captain", emoji: "👨‍✈️", benefit: "Work with enterprise customers.", nextStep: "Pick an enterprise-facing delivery task and report your progress.", leaderboard: "Deliver an enterprise task", points: 150 },
  8: { name: "Flight Instructor", emoji: "🏅", benefit: "Sell to enterprises and mentor the crew.", nextStep: "Mentor one member and bring one enterprise opportunity.", leaderboard: "Mentor a member or close an enterprise conversation", points: 150 },
  9: { name: "Squadron Leader", emoji: "🌍", benefit: "Decide the direction of Delivery Pilot.", nextStep: "Propose the next quarter's direction and assign owners.", leaderboard: "Lead the next squad direction", points: 200 },
};

const COURSES = {
  cohorts: { emoji: "👥", name: "Cohorts & Meetups", url: "https://www.skool.com/delivery-pilot-8938/classroom/781f28c5" },
  doSessions: { emoji: "🛠️", name: "Daily Hands-On DO Sessions", url: "https://www.skool.com/delivery-pilot-8938/classroom/3f828d2b" },
  agents: { emoji: "🤖", name: "Building AI Agents for Your Business", url: "https://www.skool.com/delivery-pilot-8938/classroom/37b310a6" },
  associate: { emoji: "🌱", name: "Certified Associate – Foundations", url: "https://www.skool.com/delivery-pilot-8938/classroom/3a42dab0" },
  developer: { emoji: "💻", name: "Certified Developer – Foundations", url: "https://www.skool.com/delivery-pilot-8938/classroom/2193c55b" },
  architect: { emoji: "🏛️", name: "Certified Architect – Foundations", url: "https://www.skool.com/delivery-pilot-8938/classroom/dcf1225f" },
  architectPro: { emoji: "🏅", name: "Certified Architect Professional", url: "https://www.skool.com/delivery-pilot-8938/classroom/4d0285cc" },
  examPrep: { emoji: "📝", name: "Exam Prep", url: "https://www.skool.com/delivery-pilot-8938/classroom/b0a02d54" },
  deliveryPilot: { emoji: "✈️", name: "Become a Delivery Pilot", url: "https://www.skool.com/delivery-pilot-8938/classroom/ff3b4943" },
};

function pickCourses(bio) {
  const b = (bio || "").toLowerCase();
  const has = (re) => re.test(b);
  let keys;
  if (has(/engineer|developer|\bdev\b|software|ai engineer|builder|programmer|coder/)) {
    keys = ["agents", "developer"];
  } else if (has(/founder|ceo|business|entrepreneur|self[- ]?employed|owner|director|manager/)) {
    keys = ["architect", "deliveryPilot"];
  } else if (has(/recruit|hr\b|hiring|talent|people/)) {
    keys = ["cohorts", "deliveryPilot"];
  } else if (has(/marketing|design|ux|ui|product|project manager|prince|innovation/)) {
    keys = ["doSessions", "cohorts"];
  } else if (has(/scientist|phd|academic|researcher|retired|stud/)) {
    keys = ["associate", "examPrep"];
  } else if (has(/student|learning|curious|certif|stronger|smarter|improve|growth/)) {
    keys = ["doSessions", "associate"];
  } else {
    keys = ["cohorts", "doSessions"];
  }
  return keys.map((k) => COURSES[k]);
}

function extractScore(member) {
  const info = member;
  const c = pickCourses(info.bio);
  return c.map((x) => `${x.emoji} ${x.name}`).join(" + ");
}

const ONSITE_COURSE_URL =
  "https://www.skool.com/delivery-pilot-8938/classroom/37b310a6?md=3dfbf96dee7b4a169956917609ad4e8a";

function answersInsights(member) {
  const qa = (member.answers || []).filter(
    (x) => x && x.question && x.answer && !/has not answered/i.test(x.question) && String(x.answer).trim()
  );
  const find = (re) => qa.find((x) => re.test(x.question))?.answer?.trim() || "";
  return {
    qa,
    goal: find(/hope|goal/i),
    niche: find(/niche|interest/i),
    track: find(/track|path/i),
  };
}

function answerCourseKeys(goal, niche, track) {
  const keys = [];
  const add = (k) => {
    if (COURSES[k] && !keys.includes(k)) keys.push(k);
  };
  const all = `${goal} ${niche} ${track}`.toLowerCase();
  if (/certif|exam/.test(all)) {
    add("examPrep");
    add("architect");
  }
  if (/founder|business|own business|fba|succeed|automat|running my business|monet|sales|client/.test(all)) {
    add("agents");
    add("deliveryPilot");
  }
  if (/teach|mentor/.test(all)) {
    add("deliveryPilot");
    add("cohorts");
  }
  if (/agent|agi|real-world|adapts|secure|workflow|create/.test(all)) {
    add("agents");
  }
  if (/trains|learns|data|patterns|learn|trends|smarter|stronger/.test(all)) {
    add("associate");
    add("doSessions");
  }
  if (/referans|refer|network|cohort/.test(all)) {
    add("cohorts");
  }
  if (/not sure|help me choose/.test(all)) {
    add("cohorts");
    add("doSessions");
  }
  return keys;
}

function answerTail(goal, niche, track) {
  const all = `${goal} ${niche} ${track}`.toLowerCase();
  if (/not sure|help me choose/.test(all)) return "We'll start with the foundations and choose the best track together.";
  if (/founder|own business|fba|succeed|automat|running my business/.test(all)) return "Let's turn that into a business workflow you can ship.";
  if (/teach|mentor/.test(all)) return "Teaching and mentoring is the fastest way to level up — share what you know in the Community tab.";
  if (/secure/.test(all)) return "We'll build guardrails and security thinking into your agent work.";
  if (/certif|exam/.test(all)) return "Let's get you certified — start with Exam Prep and pick your path.";
  if (/agent|agi|workflow/.test(all)) return "Let's get you building agents that do real work.";
  if (/learn|trend|train/.test(all)) return "Let's turn that into a weekly learning habit — one lesson at a time.";
  return "Let's turn your goal into your next shipped result.";
}

function buildPlan(member) {
  const level = LEVELS[member.level] || LEVELS[1];
  const firstName = (member.name || "there").split(/\s+/)[0];
  const { qa, goal, niche, track } = answersInsights(member);
  const bioCourses = pickCourses(member.bio);
  const answerKeys = answerCourseKeys(goal, niche, track);
  const combined = [];
  for (const k of answerKeys) {
    const c = COURSES[k];
    if (c && !combined.find((x) => x.name === c.name)) combined.push(c);
  }
  for (const c of bioCourses) {
    if (!combined.find((x) => x.name === c.name)) combined.push(c);
  }
  const courses = combined.slice(0, 3);
  const courseLine = courses.map((c) => `${c.emoji} ${c.name}: ${c.url}`).join("\n");
  const greet = `👋 Hi ${firstName}! You're a ${level.emoji} ${level.name} (Level ${member.level}) at Delivery Pilot.`;
  const benefit = `${level.emoji} ${level.benefit}`;
  const next = `🚀 Next step: ${level.nextStep}`;
  const vipLine = member.vip
    ? `🎫 VIP member: you're invited to our onsite courses and sessions — start with the Module 2 Index: ${ONSITE_COURSE_URL}`
    : null;
  const answerLines = [];
  if (goal) answerLines.push(`🎯 Your goal from our questions: ${goal}`);
  if (niche) answerLines.push(`🔎 Your niche: ${niche}`);
  if (track) answerLines.push(`🛤️ Your track: ${track}`);
  const answerLine = qa.length ? answerTail(goal, niche, track) : null;
  const coursesLabel = qa.length
    ? "✅ Related courses picked from your answers:"
    : "📚 Courses for you (based on your interests):";
  const leaderboard = `🏅 Leaderboard: ${level.leaderboard} (+${level.points} pts), then share it in the Community tab so you start climbing!`;
  const inactivity =
    /(\d+)\s*d ago/.exec(member.active || "") && parseInt(/(\d+)\s*d ago/.exec(member.active)[1], 10) >= 14
      ? `👋 It's been a little while — one small step today is all it takes to get back on the board.`
      : null;
  const message = [
    greet,
    inactivity,
    vipLine,
    ...answerLines,
    answerLine,
    benefit,
    next,
    `${coursesLabel}\n${courseLine}`,
    leaderboard,
    "Any questions, just reply here. 🙌",
    "Erdem",
  ]
    .filter(Boolean)
    .join("\n");

  return {
    levelNumber: member.level,
    levelName: level.name,
    levelEmoji: level.emoji,
    benefit: level.benefit,
    nextStep: level.nextStep,
    leaderboardAction: level.leaderboard,
    leaderboardPoints: level.points,
    answers: qa,
    recommendedCourses: courses,
    draftMessage: message,
  };
}

function csvEscape(v) {
  const s = String(v ?? "");
  return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
}

const scrapeFunction = `async () => {
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const readPage = () => {
    const cards = [...document.querySelectorAll('.sc-db9ce526-0')];
    const out = [];
    for (const card of cards) {
      const outerLines = (card.innerText || '').split('\\n').map((s) => s.trim()).filter(Boolean);
      const inner = card.querySelector('.sc-db9ce526-1') || card;
      const lines = (inner.innerText || '').split('\\n').map((s) => s.trim()).filter(Boolean);
      const core = card.querySelector('.sc-db9ce526-2');
      const coreLines = core ? (core.innerText || '').split('\\n').map((s) => s.trim()).filter(Boolean) : [];
      const link = card.querySelector('a[href*="?g=delivery-pilot-8938"]');
      const levelMatch = outerLines[0] && /^\\d+$/.test(outerLines[0]) ? parseInt(outerLines[0], 10) : 1;
      let name = coreLines[0] || lines[0] || 'Unknown';
      const badgeText = coreLines.concat(lines).join(' ');
      const vip = /\\(VIP\\)/i.test(badgeText);
      const premium = /\\(Premium\\)/i.test(badgeText);
      name = name.replace(/\\s*\\((VIP|Premium)\\)\\s*/g, '').trim();
      const usernameLine = (coreLines.find((l) => l.startsWith('@')) || lines.find((l) => l.startsWith('@')) || '');
      const username = usernameLine.replace(/^@/, '');
      const memIdx = lines.findIndex((l) => /^MEMBERSHIP$/i.test(l));
      const activeIdx = lines.findIndex((l) => /^Active /.test(l));
      const joinedIdx = lines.findIndex((l) => /^Joined /.test(l));
      const bio = memIdx >= 0 && activeIdx > memIdx ? lines.slice(memIdx + 1, activeIdx).join(' ') : '';
      const active = activeIdx >= 0 ? lines[activeIdx] : '';
      const joined = joinedIdx >= 0 ? lines[joinedIdx] : '';
      let membershipLines = [];
      if (joinedIdx >= 0) {
        const rest = lines.slice(joinedIdx + 1);
        const srcIdx = rest.findIndex((l) => /^Joined (from|directly)/.test(l) || /^Referred by/.test(l));
        membershipLines = srcIdx >= 0 ? rest.slice(0, srcIdx) : rest;
      }
      const source = lines.slice(joinedIdx + 1).filter((l) => /^Joined (from|directly)/.test(l) || /^Referred by/.test(l)).join(' ');
      out.push({
        level: levelMatch,
        name,
        vip,
        premium,
        username,
        profileUrl: link ? link.getAttribute('href') : '',
        bio,
        active,
        joined,
        membership: membershipLines.join(' · '),
        source,
      });
    }
    return out;
  };
  const all = [];
  const seen = new Set();
  for (let page = 0; page < 8; page++) {
    await sleep(page === 0 ? 800 : 1000);
    const batch = readPage();
    for (const m of batch) {
      const k = m.username || (m.name + '|' + m.joined);
      if (!seen.has(k)) { seen.add(k); all.push(m); }
    }
    const next = [...document.querySelectorAll('button')].find((b) => b.innerText.trim() === 'Next');
    if (!next || next.disabled) break;
    next.click();
  }
  return all;
}`;

const { results, timing } = await runSteps(
  mode,
  [
    { tool: "browser_navigate", args: { url } },
    { tool: "browser_evaluate", args: { function: scrapeFunction } },
  ],
  { timingPath: path.join(outDir, `skool-members-${mode}.json`) }
);

const text = results.at(-1)?.text ?? "";
const match = text.match(/### Result\s*\n([\s\S]*?)\n### Ran Playwright code/);
let members = [];
if (match) {
  try {
    members = JSON.parse(match[1]);
  } catch (err) {
    console.error("Failed to parse members JSON:", err.message);
  }
}
if (!members.length) {
  console.error("No members scraped. Raw result:");
  console.error(text.slice(0, 1200));
  process.exit(1);
}

// normalise + plan (attach scraped onboarding answers when available)
members = members.map((m) => {
  const level = LEVELS[m.level] ? m.level : 1;
  const lvl = LEVELS[level];
  const answers = answersStore[m.username]?.questions || [];
  const norm = { ...m, level, levelName: lvl.name, levelEmoji: lvl.emoji, answers };
  return { ...norm, plan: buildPlan(norm) };
});

const levelCounts = {};
for (let i = 1; i <= 9; i++) {
  levelCounts[i] = members.filter((m) => m.level === i).length;
}
const summary = {
  scrapedAt: new Date().toISOString(),
  source: url,
  totalMembers: members.length,
  levelCounts,
  levelNames: Object.fromEntries(Object.entries(LEVELS).map(([k, v]) => [k, `${v.emoji} ${v.name}`])),
  timing,
};

fs.writeFileSync(path.join(outDir, "members.json"), JSON.stringify(members, null, 2));
fs.writeFileSync(path.join(outDir, "member-progression-summary.json"), JSON.stringify(summary, null, 2));

let targets = members;
if (memberArg) {
  const norm = (s) => String(s || "").replace(/\s+/g, " ").trim().toLowerCase();
  const needle = norm(memberArg);
  targets = members.filter(
    (m) => norm(m.name).includes(needle) || norm(m.username).includes(needle)
  );
  if (!targets.length) {
    console.error(`No member matched "${memberArg}".`);
    process.exit(1);
  }
  const t = targets[0];
  const slug = t.username || t.name.toLowerCase().replace(/[^a-z0-9]+/g, "-");
  const singlePlan = {
    scrapedAt: summary.scrapedAt,
    member: {
      level: t.level,
      levelName: t.levelName,
      name: t.name,
      username: t.username,
      vip: t.vip,
      bio: t.bio,
      active: t.active,
      joined: t.joined,
      membership: t.membership,
      source: t.source,
      profileUrl: t.profileUrl,
    },
    plan: t.plan,
  };
  fs.writeFileSync(path.join(outDir, `member-plan-${slug}.json`), JSON.stringify(singlePlan, null, 2));
  const singleMd = [
    `# ${t.levelEmoji} ${t.name} — ${t.levelName} (Level ${t.level})`,
    "",
    `- **Username:** @${t.username}`,
    `- **Bio:** ${t.bio || "—"}`,
    `- **Activity:** ${t.active || "—"} · **Joined:** ${t.joined || "—"} · **Membership:** ${t.membership || "—"}`,
    `- **Profile:** https://www.skool.com${t.profileUrl}`,
    "",
    "## 🎯 Plan",
    "",
    `- **Unlock:** ${t.plan.benefit}`,
    `- **Next step:** ${t.plan.nextStep}`,
    `- **Leaderboard:** ${t.plan.leaderboardAction} (+${t.plan.leaderboardPoints} pts)`,
    `- **Courses:** ${t.plan.recommendedCourses.map((c) => `${c.emoji} ${c.name}`).join(", ")}`,
    "",
    "## 💬 Draft message",
    "",
    "```text",
    t.plan.draftMessage,
    "```",
    "",
  ].join("\n");
  fs.writeFileSync(path.join(outDir, `member-plan-${slug}.md`), singleMd);
  console.log(`MEMBER_MATCHED=${t.name} (@${t.username}) level=${t.level} ${t.levelName}`);
  console.log(`MEMBER_PLAN=${path.join(outDir, `member-plan-${slug}.md`)}`);
  console.log("--- DRAFT MESSAGE ---");
  console.log(t.plan.draftMessage);
  console.log("--- END DRAFT ---");
  process.exit(0);
}

if (args.includes("--vip")) {
  const vips = members.filter((m) => m.vip);
  for (const t of vips) {
    const slug = t.username || t.name.toLowerCase().replace(/[^a-z0-9]+/g, "-");
    const singlePlan = {
      scrapedAt: summary.scrapedAt,
      member: {
        level: t.level,
        levelName: t.levelName,
        name: t.name,
        username: t.username,
        vip: t.vip,
        bio: t.bio,
        active: t.active,
        joined: t.joined,
        membership: t.membership,
        source: t.source,
        profileUrl: t.profileUrl,
      },
      plan: t.plan,
    };
    fs.writeFileSync(path.join(outDir, `member-plan-${slug}.json`), JSON.stringify(singlePlan, null, 2));
    console.log(`VIP_PLAN=${slug}|${t.name}|${t.levelName}|${t.membership}`);
  }
  console.log(`VIP_COUNT=${vips.length}`);
  process.exit(0);
}

fs.writeFileSync(path.join(outDir, "member-progression-plan.json"), JSON.stringify({ summary, members }, null, 2));

// markdown plan
const md = [];
md.push("# 🧑‍✈️ Member Progression & Motivation Plan");
md.push("");
md.push(`Scraped **${members.length}** active members at ${summary.scrapedAt}.`);
md.push("");
md.push("## Level distribution");
md.push("");
md.push("| Level | Name | Members | Share |");
md.push("|---:|---|---:|---:|");
for (let i = 1; i <= 9; i++) {
  const pct = members.length ? ((levelCounts[i] / members.length) * 100).toFixed(1) : "0.0";
  md.push(`| ${i} | ${LEVELS[i].emoji} ${LEVELS[i].name} | ${levelCounts[i]} | ${pct}% |`);
}
md.push("");
md.push("## Per-member plan & draft outreach");
for (const m of [...members].sort((a, b) => a.level - b.level || a.name.localeCompare(b.name))) {
  md.push("");
  md.push(`### ${m.levelEmoji} ${m.name} (${m.levelName}) — @${m.username}`);
  md.push(`- **Bio:** ${m.bio || "—"}`);
  md.push(`- **Activity:** ${m.active || "—"} · **Joined:** ${m.joined || "—"} · **Membership:** ${m.membership || "—"}`);
  md.push(`- **Recommended courses:** ${m.plan.recommendedCourses.map((c) => `${c.emoji} ${c.name}`).join(", ")}`);
  md.push("");
  md.push("```text");
  md.push(m.plan.draftMessage);
  md.push("```");
}
fs.writeFileSync(path.join(outDir, "member-progression-plan.md"), md.join("\n"));

// csv for spreadsheets
const csv = ["level,level_name,name,username,vip,active,joined,membership,source,bio,next_step,leaderboard_action,leaderboard_points,recommended_courses,draft_message"];
for (const m of members) {
  csv.push([
    m.level, m.levelName, m.name, m.username, m.vip, m.active, m.joined, m.membership, m.source, m.bio,
    m.plan.nextStep, m.plan.leaderboardAction, m.plan.leaderboardPoints,
    m.plan.recommendedCourses.map((c) => c.name).join(" | "), m.plan.draftMessage,
  ].map(csvEscape).join(","));
}
fs.writeFileSync(path.join(outDir, "member-progression-plan.csv"), csv.join("\n"));

console.log(`MEMBERS_SCRAPED=${members.length}`);
console.log(`LEVEL_COUNTS=${JSON.stringify(levelCounts)}`);
console.log(`PLAN=${path.join(outDir, "member-progression-plan.md")}`);
console.log(`CSV=${path.join(outDir, "member-progression-plan.csv")}`);
console.log(`TIMING_MS=${timing.totalMs}`);
