---
name: skool-member-outreach
description: Send a Delivery Pilot progression/motivation DM to one Skool member exactly once — always check the chat history and local sent log first, send only if not already sent, verify persistence on a fresh load, and never spam or bulk-send.
---

# 💬 Skool Member Outreach (check first, send once, never spam)

Send a personalized member progression message (from the generated plan) to a Skool member's chat. **Hard rule: always check if the message was already sent; send only if absent; never spam.**

## ✅ Prerequisites

- Member onboarding answers scraped first (when present): `node scripts/skool-member-answers.mjs --cli --member="<Name>"` — reads the member card → Membership → Questions tab (goals, niche, track) into `out/member-answers.json`.
- Member plan generated: `node scripts/skool-members.mjs --cli --member="<Name>"` → `out/member-plan-<username>.json` (contains `plan.draftMessage`). The plan always includes **related courses picked from the answered questions**; VIP plans include the onsite courses invite with the Module 2 Index link.
- Skool session storage fresh (`.secrets/skool-state.json`).

## 🤖 Fast path

```bash
# check + send once + verify persisted (no-op if already sent)
node scripts/skool-dm.mjs --cli --member="Samuel Chan"

# idempotency check — must print ALREADY_SENT_LOG=true (or ALREADY_SENT_CHAT=true)
node scripts/skool-dm.mjs --cli --member="Samuel Chan"
```

Outcome markers:
- `ALREADY_SENT_LOG=true` / `ALREADY_SENT_CHAT=true` → skipped, nothing sent.
- `MESSAGE_SENT=true` + `MESSAGE_PERSISTED=true` → sent once, verified, logged.
- `SEND_UNVERIFIED=true` → no duplicate attempt was made; inspect chat manually.

## 🪜 Procedure

1. **Load the plan** (`out/member-plan-<slug>.json`) → member name, @username, profile URL, `plan.draftMessage`.
2. **Local dedupe:** read `out/dm-sent.json`; if the member already has the message hash, stop.
3. **Remote dedupe:** navigate to the member profile; `browser_click` `button:has-text("CHAT")`; read `document.body.innerText` of the open chat. Check all markers of the message are present (e.g. `Passenger (Level 1)`, `always invited to cohort events`, `Assignment for that lesson`, `Write your intro post`). If present → stop and record the hash.
4. **Send once:** focus `textarea[placeholder^="Message "]`, set the full multi-line message via the native textarea value setter + `input` event (do **not** use `browser_type` with newlines — Enter would send early), then `browser_press_key` `Enter` once. Wait 3s.
5. **Verify:** confirm markers now appear in chat; reopen the profile + CHAT on a fresh load and confirm markers persist (proves Skool saved it).
6. **Log:** only after persistence confirmation, add `{name, hashes, at}` to `out/dm-sent.json` (gitignored).

## ⚠️ Gotchas

- **Never send a second time** if the first attempt looks uncertain — verify manually first. Never loop-send across members.
- **Profile page has a `CHAT` button** (`button:has-text("CHAT")`); members list cards also have `Chat`, but profile is direct via `/@username?g=delivery-pilot-8938`.
- **Chat composer** textarea placeholder is `Message <FirstName>`; it's a React-controlled textarea, so use the native value setter + `input` event.
- **Enter sends**; do not `pressSequentially` over text containing `\n`.
- **Markers** must come from the actual `draftMessage` (e.g. `Passenger (Level 1)`), not older welcome messages that already contain course links.
- **PII + send log stay in `out/`** (gitignored) — never commit member data.
- Skool chat history updates after send; verifying on a fresh navigation avoids false positives.
