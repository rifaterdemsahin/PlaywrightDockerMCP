# 🧑‍✈️ Member Progression & Motivation Specification

**Status:** Draft v1 — 24 Dec 2026
**Scope:** Delivery Pilot community (`skool.com/delivery-pilot-8938`), members list at `/-/members`
**Owner:** Delivery Pilot / Erdem

---

## 1. 🎯 Purpose

Turn the existing 9-level cabin-crew ladder into a **clear, motivating progression system**:

- Every member understands their **current level**, **next level**, and **why it matters**.
- Members get a **personalised nudge** (course, event, or action) that moves them up the **leaderboard**.
- Higher levels unlock **real benefits** (onsite sessions, publishing, building apps, enterprise work, revenue).
- The community grows from passive passengers into active crew: **Passenger → Boarding → Navigator → Cadet → Co-Pilot → First Officer → Captain → Flight Instructor → Squadron Leader**.

---

## 2. 🪜 The Level Ladder

| Level | Name | Current % | Unlock / Benefit | What they do | Motivation nudge | Leaderboard reward |
|---:|---|---:|---|---|---|---|
| 1 | 🧳 **Passenger** | 92% | Unlock **🏅 Students → Certified Architect Professional**; you are always invited to cohort events or watch them | Watch, learn, attend cohort events, introduce themselves, finish a lesson then do its Assignment | "You're in! Watch a cohort session, finish your first lesson and complete its Assignment today — one post gets you on the board." | +5 intro post, +10 first lesson, +20 assignment |
| 2 | 🎫 **Boarding** | 4% | Unlock **📝 Students → Exam Prep**; full online courses | Take courses online, complete exam prep, build foundations | "Your seat is ready — finish the next online module and schedule your exam prep this week." | +15 module, +25 course complete |
| 3 | 🧭 **Navigator** | 3% | **Can participate in onsite sessions**; onsite coordinator role | Coordinate and host onsite meetups/sessions (Cambridge, Oxford, London, Reading) | "You can join onsite sessions — claim a coordinator slot at the next meetup and bring one guest." | +50 onsite coordination, +25 attendance |
| 4 | 🛫 **Cadet** | 0% | Publish **their own content** | Create lessons, posts, recordings, walkthroughs | "Start creating: publish one short lesson or post from what you just built." | +50 published content |
| 5 | 🎮 **Co-Pilot** | 1% | Build **their own apps** | Ship apps/agents, demo them to the community | "Turn your workflow into an app — ship a small demo and share the build." | +100 shipped app/demo |
| 6 | ✈️ **First Officer** | 0% | **Hire new crew** | Refer/invite members, help onboard new crew | "Grow the crew — invite one person who would benefit and help them board." | +100 verified referral |
| 7 | 👨‍✈️ **Captain** | 0% | Work with **enterprise customers** | Lead delivery for enterprise clients, own outcomes | "You're ready for enterprise work — pick an enterprise-facing task and report progress." | +150 enterprise delivery |
| 8 | 🏅 **Flight Instructor** | 0% | **Sell to enterprises**; mentor crew | Teach, mentor, sell enterprise engagements | "Teach and sell: mentor one member and bring one enterprise opportunity." | +150 mentoring / enterprise sale |
| 9 | 🌍 **Squadron Leader** | 0% | **Decide the direction** | Set strategy, lead squads, shape the roadmap | "Lead the squadron: propose the next quarter's direction and assign owners." | +200 strategy/leadership |

> Levels are read from the member badge on the Skool members page (`1`..`9`), then mapped to the names above.

---

## 3. 🧲 Incentives & Leaderboard

### 3.1 Why members move up
1. **Unlocks** — each level unlocks something concrete (courses, onsite participation, publishing, apps, hiring, enterprise work, revenue, direction).
2. **Visibility** — rising on the leaderboard earns recognition in the community and unlocks higher-level opportunities.
3. **Belonging** — every member has a named next step and a person/event to join (cohort, DO session, meetup).

### 3.2 Leaderboard points (proposed)
| Action | Points |
|---|---:|
| Introduce yourself in the Community tab | +5 |
| Complete a classroom lesson | +10 |
| Complete an online course module | +15 |
| Post an assignment / build result | +20 |
| Complete exam prep | +25 |
| Attend a cohort / live session | +25 |
| Coordinate or host an onsite session (Navigator+) | +50 |
| Publish original content (Cadet+) | +50 |
| Ship an app / agent demo (Co-Pilot+) | +100 |
| Refer a new crew member (First Officer+) | +100 |
| Enterprise delivery (Captain+) | +150 |
| Mentor / enterprise sale (Flight Instructor+) | +150 |
| Set squad direction (Squadron Leader) | +200 |

### 3.3 Leaderboard nudges
- Show each member **"next milestone"** and **points to next level**.
- Weekly spotlight: top 3 movers + one "most improved Passenger/Boarding".
- Level-up announcements in the Community tab (with consent).

---

## 4. 💬 Member Iteration & Personalised Motivation

### 4.1 Data source (read-only)
- URL: `https://www.skool.com/delivery-pilot-8938/-/members`
- Paginate through all pages (30 members/page; currently **67 active** across 3 pages).
- Fields to extract per member:
  - **Level** badge (1–9) → level name
  - **Name** (+ VIP flag), **@username**, profile link
  - **Bio / headline** (interest signal)
  - **Last active** (`Active 13m ago`, etc.), **Joined date**
  - **Membership** plan / renewal status, **Source** (Skool network / directly / LinkedIn / referred by)

### 4.2 Interest → course mapping
Recommend courses from the member's bio keywords:

| Interest signal (bio) | Recommended path |
|---|---|
| engineer, developer, dev, software, AI engineer, builder | 🤖 Building AI Agents + 💻 Certified Developer – Foundations |
| founder, CEO, business, entrepreneur, self-employed | 🏗️ Certified Architect – Foundations + ✈️ Become a Delivery Pilot |
| marketing, design, UX, product, PM, project manager | 🛠️ Daily Hands-On DO Sessions + 👥 Cohorts & Meetups |
| recruiter, HR, hiring, talent | 👥 Cohorts & Meetups + 🏅 Flight Instructor pathway |
| student, learning, curious, certifications | 🛠️ Daily Hands-On DO Sessions + 🎓 certification paths |
| scientist, PhD, academic, researcher | 🌱 Certified Associate – Foundations + 🎯 Exam Prep |
| no bio / unclear | 👥 Cohorts & Meetups + 🛠️ Daily Hands-On DO Sessions |

### 4.3 Message tone
- Friendly, short, emoji-led, one clear action, one link.
- Personalise with **first name**, **current level**, **benefit**, **specific next step**, and **leaderboard motivation**.
- Never shame inactivity; invite them back with a small first step.
- **Check before sending, never spam:** always verify the message is not already in the member's Skool chat history (and not in the local `out/dm-sent.json` log) before sending. Send **once** per member per message version, verify it persisted on a fresh load, then record the hash. Never send duplicate messages; never bulk-blast members.
- Rate-limit outreach; no automated bulk DMs without owner approval.

---

## 5. ⚙️ Implementation (after this spec)

1. **`scripts/skool-members.mjs`** — paginates the members page, extracts structured member records, maps levels, writes `out/members.json` (gitignored). Read-only.
2. **Plan generator** — same script computes per-member progression plan + draft message, writes `out/member-progression-plan.json` and `.md` (gitignored, includes personal data).
3. **`member-progression.html`** — public documentation page: level ladder, benefits, leaderboard points, interest mapping, current aggregate level counts (no personal data).
4. **Outreach** — drafts are review-first; sending via Skool Chat remains manual/approved to avoid spam and account risk.

### Deliverables checklist
- [ ] `docs/MEMBER_PROGRESSION_SPEC.md` (this doc)
- [ ] `scripts/skool-members.mjs`
- [ ] `out/members.json` + `out/member-progression-plan.{json,md}`
- [ ] `member-progression.html` page + nav link + deploy
- [ ] Commit, push, deploy

---

## 6. 📊 Success Metrics

- % of members who take their **next step** within 7 days (intro post, lesson, course module, event).
- Level movement: Passenger → Boarding, Boarding → Navigator, etc.
- Leaderboard participants per month; onsite attendance; content published; apps shipped; referrals; enterprise conversations.
- Retention of active members and reactivation of members inactive > 14 days.

---

## 7. 🛡️ Guardrails

- **No unsolicited bulk DMs** — generate approved drafts; send in batches after review.
- **Idempotent sending** (`scripts/skool-dm.mjs`): checks local `out/dm-sent.json` + opens the member's Skool chat and looks for the message markers. Only if absent does it send once, then re-opens the chat on a fresh load to confirm persistence before logging. A rerun is a no-op (`ALREADY_SENT_LOG=true` / `ALREADY_SENT_CHAT=true`).
- **Privacy** — member PII (names, bios, activity) stays in local `out/` and is never committed/published.
- **Accuracy** — only reference courses/links that exist in Delivery Pilot.
- **Respect opt-outs** and Skool terms; keep messaging human-sounding and useful.
