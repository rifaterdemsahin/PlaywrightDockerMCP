# 🎭 Playwright Docker MCP

Playwright MCP (`@playwright/mcp`) running in Docker and on the CLI, with a real Skool session exported from Chrome into a Playwright storage state.

## 🚀 Quick start

```bash
npm install
npx playwright install chromium
python3 scripts/export-skool-state.py
docker build -t playwright-docker-mcp:local .
node scripts/skool-emoji.mjs --timing=out/skool-emoji-docker.json
```

## 📚 Documentation

- 🌍 **Live site (Fly.io):** [playwright-docker-mcp.fly.dev](https://playwright-docker-mcp.fly.dev/)
- 🕒 [Session timing page (live)](https://playwright-docker-mcp.fly.dev/session-timing.html)
- 🌐 [Project site](index.html)
- 🚀 [Install & Trigger guide](docs/INSTALL_TRIGGER.md)
- ⏱️ [Performance report](docs/PERFORMANCE.md)
- 🕒 [Session timing report (17m 46s)](docs/SESSION_TIMING.md)
- ⚙️ [How it works](how-it-works.html)
- 🎯 [What it does](what-it-does.html)
- 💡 [Why use it](why-use-it.html)
- 🕒 [Session timing page](session-timing.html) · [markdown](docs/SESSION_TIMING.md)
- 💰 [Cost comparison: Playwright vs Claude in Chrome vs Browser MCP](cost.html)
- 📝 [Add Skool assignment skill](.kilo/skill/add-skool-assignment/SKILL.md)

## 🧠 DeepSeek + Playwright vs Browser MCP

**DeepSeek with Playwright (or Playwright MCP / CLI)** will be noticeably more consistent than **Browser MCP** for the kind of Skool lesson-editing task you showed earlier.

Here is why, broken down by the specific failure points you just hit:

| Factor | Browser MCP | DeepSeek + Playwright (MCP / CLI) |
| --- | --- | --- |
| **Tab & State Management** | Runs inside your everyday Chrome extension where repeated `goto` calls or retries can easily open duplicate tabs in the `Browsermcp-cli` group. | Uses explicit `page` / context handles and deterministic profiles (isolated, persistent, or extension mode), making it much harder for parallel retries to scatter work across tabs. |
| **Model Familiarity** | Exposes 12+ custom MCP tool schemas that the model has to learn and keep in context. | LLMs like DeepSeek already know Playwright syntax deeply from training data, so writing/executing Playwright code directly causes fewer parameter mistakes and shell-escaping loops. |
| **Waiting & Dynamic UIs (like Skool's `.ProseMirror`)** | Often relies on manual `wait 1500` / `wait 4000` commands and brittle CSS selectors (like `.bvhTpI`). | Playwright has built-in auto-waiting and accessibility-tree snapshots/locators (targeting roles/text instead of randomized classes), so it waits cleanly for buttons and editors to be ready. |
| **Token Efficiency** | Carrying 12+ tool schemas plus retries quickly eats up context and causes stalling. | **Playwright CLI** (or single-tool wrappers) avoids bloated schemas and writes artifacts to disk, keeping DeepSeek focused on one step at a time. |
| **Where Browser MCP Wins** | Better if a workflow hits a **2FA code, CAPTCHA, or human choice**—it has a `browser_ask_user` tool that pauses in your signed-in Chrome tab and resumes cleanly once you intervene. | Playwright has no built-in `ask_user` prompt tool in its standard toolset (though Playwright MCP's `--extension` mode can still attach to your logged-in Chrome when you need your existing Skool session). |

### Which setup should you pick?

* **For maximum consistency on your Skool task:** Use **DeepSeek + Playwright** (either Playwright MCP with `--extension` to reuse your logged-in Chrome tab, or a short Playwright script/CLI command that attaches to that single page). Because DeepSeek V4.1 Flash 1214 handles Playwright code far more naturally than custom CLI-wrapper escaping (`bc.mjs` + `@file`), it will finish in fewer turns with fewer dropped steps.
* **When to keep Browser MCP:** Only when you specifically need a human-in-the-loop pause for 2FA/CAPTCHAs inside your desktop Chrome. Even then, tell DeepSeek to execute strictly sequentially (one tool call at a time) so it stops spawning multiple tabs.
