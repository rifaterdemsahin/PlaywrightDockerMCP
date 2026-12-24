# ⏱️ Performance Report

Measurements taken on **2026-12-24** on macOS (Apple Silicon), Docker Desktop `29.10.2`, Node `v26.10.0`, npm `11.19.1`.

All numbers are wall-clock milliseconds/seconds measured during the actual install and execution of this project.

---

## 1. 🧾 Install timings

| Stage | Command | Measured | Notes |
|---|---|---:|---|
| CLI npm install | `npm install --no-audit --no-fund` | **1.70 s** | 98 packages, `@playwright/mcp@0.0.88` + MCP SDK |
| CLI Chromium install | `npx playwright install chromium` | **18.77 s** | `102.6 MiB` Chrome Headless Shell `160.0.8195.19` (`chromium-headless-shell v1259`) |
| Docker image build | `docker build -t playwright-docker-mcp:local .` | **54.61 s** | cold build, base `mcr.microsoft.com/playwright:v1.66.1-noble`, `npm ci`, `128.2 MiB` Chromium install, layer export 1.7 s |
| Docker image size | `docker image ls` | **3.32 GB** | includes Playwright base image + Chromium |
| Skool auth export | `python3 scripts/export-skool-state.py` | **0.115 s** | decrypts 15 cookies from Chrome `Default` profile |

Notes:

- The CLI Chromium download and Docker build ran in parallel and shared network bandwidth, so the parallel setup wall time was driven by the Docker build (~54.6 s). Sequential worst case: `1.70 + 18.77 + 54.61 + 0.115 = 75.20 s`.
- Docker daemon cold start is not included in the build number; Docker Desktop was launched before measuring.

---

## 2. ⚡ MCP connect + session timings

| Transport | Connect / MCP initialize | Navigate | Snapshot | Total (2 calls) |
|---|---:|---:|---:|---:|
| 🐳 Docker MCP (`docker compose run --rm -T playwright-mcp`) | **669 ms** | 1,689 ms | 26 ms | **2,570 ms** |
| 💻 CLI MCP (`playwright-mcp --browser chromium --isolated ...`) | **197 ms** | 1,786 ms | 12 ms | **2,194 ms** |

The Docker transport adds roughly **0.4–0.5 s** per session for `docker compose run` + container startup; tool execution cost is equivalent.

---

## 3. 🎯 Skool emoji task — step-by-step (Docker MCP)

Command: `node scripts/skool-emoji.mjs --timing=out/skool-emoji-docker.json`

| # | MCP tool call | Time | Result |
|---|---|---:|---|
| 0 | MCP connect (compose start + initialize) | 612 ms | session ready |
| 1 | `browser_navigate` → lesson page | 1,459 ms | page loaded, logged in as Rifat Erdem Sahin |
| 2 | `browser_click` → lesson options button | 1,139 ms | editor opened (Title input + SAVE) |
| 3 | `browser_type` → fill title `🧩 How to use Browser MCP` | 20 ms | input updated, SAVE enabled |
| 4 | `browser_click` → `SAVE` | 1,149 ms | title persisted, page `<title>` updated |
| 5 | `browser_navigate` → reload lesson | 599 ms | cached reload |
| 6 | `browser_evaluate` → verify title | 1,010 ms | main title + 2 sidebar entries show emoji |
| | **Total script wall time (incl. connect)** | **6,143 ms** | **`TITLE_UPDATED=true`** |

Sum of tool call times: **5,376 ms** (5.38 s). Connect: **612 ms**. Script overhead / close: **155 ms**.

---

## 4. 🪄 What each part of the 6.14 s is

| Component | Time | Share |
|---|---:|---:|
| Container start + MCP handshake | 612 ms | 10.0% |
| Skool page load (2 navigations) | 2,058 ms | 33.5% |
| UI interactions (click editor, fill, click save) | 2,308 ms | 37.6% |
| Verification (`browser_evaluate`) | 1,010 ms | 16.4% |
| Session teardown / overhead | 155 ms | 2.5% |

The three UI-action calls each pay Playwright's actionability wait (~1.1 s) while the SPA transitions between view/edit mode.

---

## 5. 🕒 End-to-end wall clock (my execution)

| Phase | Wall time |
|---|---:|
| Environment inspection + starting Docker Desktop | ~45–60 s |
| CLI install + Docker build (parallel) + auth export | ~57 s |
| Exploration (snapshots, selectors, fixing `--browser chromium`, `--isolated`, compose schema) | ~3 min |
| Final scripted Skool emoji task (Docker MCP) | 6.14 s |
| **Total from session start to verified title change** | **~4.3 min** |
| **Fresh scripted path (already-installed image)** | **~4–6 s** |

---

## 6. 🚀 Optimization opportunities

- Run the Docker MCP container as a long-lived `--bind` server and attach with CDP instead of `docker compose run` per session → saves ~0.4–0.6 s per run.
- Combine "save + verify" into one MCP call chain; the reload currently costs 0.6–2.0 s.
- Cache a pre-built image in CI; warm builds are near-instant compared with the 54.6 s cold build.
- Use the CLI transport for local iteration (0.2 s connect) and Docker for Kilo/CI reproducibility.

---

## 8. 📝 Second test — add assignment section (Docker MCP)

Target: `https://www.skool.com/delivery-pilot-8938/classroom/2ed69230?md=cefcf23179cb430289578d0fdf8d000d` (the 🎯 Playwright MCP Setup & Workflow Guide lesson).

Command: `node scripts/skool-assignment.mjs --timing=out/skool-assignment-docker.json`

| Metric | Value |
|---|---:|
| First attempt (failed: `button:text-is("SAVE")` did not match) | 15,888 ms |
| Successful run total wall time | **18,973 ms (18.97 s)** |
| Connect (compose start + MCP initialize) | 572 ms |
| Tool calls | 23 |
| Sum of tool call times | 18,243 ms |
| Verification | `ASSIGNMENT_ADDED=true` after reload |

The assignment section appended at the bottom of the lesson:

- H3 heading: `📝 Assignment`
- Intro paragraph: `Complete this hands-on task to prove your Playwright MCP setup works end to end:`
- Numbered list (4 items): export session, run `skool-emoji.mjs`, verify emoji after reload, post result + timing
- Closing paragraph: `Deliverable: a passing run with TITLE_UPDATED=true and the timing in milliseconds.`

Why it is longer than the emoji task: the editor requires real keyboard input (`browser_type` with `slowly: true`) for 11 separate typing/press steps so Tiptap/ProseMirror state updates; each call pays actionability overhead (~0.5–1.0 s). See the reusable skill at `.kilo/skill/add-skool-assignment/SKILL.md`.

---

## 7. 🔗 Related docs

- 🕒 [Full session timing report — 17m 46s](./SESSION_TIMING.md)
- 🚀 [Install & Trigger process](./INSTALL_TRIGGER.md)
- 🏠 [Project home](../index.html)
- ⚙️ [How it works](../how-it-works.html)
- 🎯 [What it does](../what-it-does.html)
- 💡 [Why use it](../why-use-it.html)
