# 🚀 Install & Trigger Process

This project runs the official **Playwright MCP** server (`@playwright/mcp`) in two ways:

- 🐳 **Docker mode** — reproducible container, used by Kilo and the automation scripts.
- 💻 **CLI mode** — local npm install for fast debugging and comparison.

Everything below is the exact sequence that was executed on macOS (Apple Silicon, Docker Desktop 29.10.2, Node v26.10.0).

---

## 1. 📦 Prerequisites

| Requirement | Why |
|---|---|
| Node.js + npm | installs `@playwright/mcp` and the MCP client SDK |
| Docker Desktop (running) | builds and runs the Playwright MCP container |
| Google Chrome with a logged-in Skool session | source of the `auth_token` cookie for the lesson edit |
| Python 3 + `cryptography` | decrypts Chrome cookies into a Playwright storage state |

Verify:

```bash
docker info
node --version
npm --version
```

---

## 2. 💻 CLI install

```bash
npm install --no-audit --no-fund
npx playwright install chromium
```

What this installs:

- `@playwright/mcp@0.0.88` — Playwright MCP server (stdio transport) + `playwright-mcp` binary in `node_modules/.bin/`
- `@modelcontextprotocol/sdk@1.32.3` — used by `scripts/mcp-run.mjs` to drive the server
- Chromium + Chrome Headless Shell for the CLI transport (`v1259`, `102.6 MiB` download)

Measured: **1.70 s** for npm install (98 packages), **18.77 s** for the Chromium download.

---

## 3. 🐳 Docker install

Build the image:

```bash
docker build -t playwright-docker-mcp:local .
```

`Dockerfile` does:

1. Starts from `mcr.microsoft.com/playwright:v1.66.1-noble` (browser system dependencies preinstalled).
2. Runs `npm ci --omit=dev` from `package-lock.json`.
3. Runs `npx --no-install playwright install chromium` to install the Chromium build required by the bundled Playwright version.
4. Sets `ENTRYPOINT ["npx", "--no-install", "playwright-mcp"]` with default flags:
   `--browser chromium --isolated --headless --no-sandbox --storage-state /state/skool-state.json`.

Measured: **54.61 s** cold build (including a `128.2 MiB` Chromium download), final image **3.32 GB**.

The compose service (used for stdio MCP transport):

```bash
docker compose run --rm -T playwright-mcp
```

`docker-compose.yml` mounts `./.secrets` read-only at `/state` so the MCP server can read `skool-state.json`.

Two flags are mandatory and were found during the first run:

- `--browser chromium` — the default MCP browser channel is `chrome`, which is not installed in the image (`/opt/google/chrome/chrome` missing error).
- `--isolated` — `--storage-state` only applies to isolated sessions. Without it, Playwright MCP uses a persistent profile and silently ignores the exported cookies, so Skool renders logged out.

---

## 4. 🔐 Auth state export (Skool login)

Chrome's active `Default` profile is the source of truth for the Skool session.

```bash
python3 scripts/export-skool-state.py
```

What `scripts/export-skool-state.py` does:

1. Copies `~/Library/Application Support/Google/Chrome/Default/Cookies` to a temporary location (safe while Chrome is open).
2. Reads the `Chrome Safe Storage` key from the macOS Keychain.
3. Decrypts `v10` AES-CBC cookies with PBKDF2-SHA1 (1003 iterations, salt `saltysalt`, IV of 16 spaces), strips Chrome's 32-byte SHA-256 host prefix.
4. Keeps all `*skool.com*` cookies (15 cookies including `auth_token`) and writes Playwright storage state to `.secrets/skool-state.json` with mode `0600`.
5. Never prints cookie values.

Measured: **0.115 s**.

`.secrets/` is gitignored. Refresh the export whenever the Skool session changes or the token expires.

---

## 5. ▶️ Trigger options

### A. 🧠 Trigger from Kilo (MCP server config)

`kilo.json` registers the container as a local MCP server:

```json
{
  "mcp": {
    "playwright-docker": {
      "type": "local",
      "command": [
        "docker", "compose",
        "-f", "/Users/rifaterdemsahin/projects/PlaywrightDockerMCP/docker-compose.yml",
        "run", "--rm", "-T", "playwright-mcp"
      ],
      "enabled": true,
      "timeout": 30000
    }
  }
}
```

Trigger: restart Kilo (or open a new session in this project) so the MCP tools are discovered. Kilo then exposes tools like `playwright-docker_browser_navigate`, `playwright-docker_browser_snapshot`, `playwright-docker_browser_click`, `playwright-docker_browser_type`, `playwright-docker_browser_evaluate`.

Optional permission auto-approval in `kilo.json`:

```json
{
  "permission": {
    "playwright-docker_*": "allow"
  }
}
```

### B. 🐳 Trigger from a script through the Docker MCP server (primary)

```bash
node scripts/mcp-run.mjs browser_navigate '{"url":"https://example.com"}'
node scripts/mcp-run.mjs browser_navigate '{"url":"https://www.skool.com/delivery-pilot-8938/classroom/2ed69230?md=b1adf196b4734b97a92625d30c69889e"}' browser_snapshot '{}'
```

`scripts/mcp-run.mjs` spawns `docker compose -f docker-compose.yml run --rm -T playwright-mcp`, performs the MCP `initialize` handshake over stdio, calls the listed tools in one browser session, prints their results, and optionally writes per-call timings:

```bash
node scripts/mcp-run.mjs --timing out/timing.json <tool> '<json-args>' ...
```

### C. 💻 Trigger from the CLI MCP server

Add `--cli` to use the local `node_modules/.bin/playwright-mcp` with the same storage state:

```bash
node scripts/mcp-run.mjs --cli browser_navigate '{"url":"https://example.com"}'
```

Or run the raw server yourself:

```bash
npm run mcp:cli
```

### D. 🎯 Task trigger — Skool lesson emoji

```bash
node scripts/skool-emoji.mjs
node scripts/skool-emoji.mjs --cli
```

The script runs this MCP tool sequence in one Docker container session:

1. `browser_navigate` → Skool lesson page
2. `browser_click` → lesson options button (`.sc-7d1f88cd-0 button:not([aria-label])`)
3. `browser_type` → fills `input[placeholder="Title"]` with `🧩 How to use Browser MCP`
4. `browser_click` → `button:has-text("SAVE")`
5. `browser_navigate` → reload the lesson page
6. `browser_evaluate` → verify main title and sidebar title both contain `🧩 How to use Browser MCP`

Result: `TITLE_UPDATED=true`, and the page `<title>` changed to `🧩 How to use Browser MCP - ☀️ Everyday AI Usage: Email, Writing & Planning · Delivery Pilot`.

---

## 6. ▶️ Trigger workflow (summary)

```
Chrome Default profile
        │  scripts/export-skool-state.py (Keychain decrypt)
        ▼
.secrets/skool-state.json ──mounted at──▶ /state/skool-state.json in container
        │
        ├─▶ Kilo MCP client ──stdio──▶ docker compose run --rm -T playwright-mcp
        ├─▶ mcp-run.mjs / skool-emoji.mjs ──stdio──▶ docker compose run --rm -T playwright-mcp
        └─▶ mcp-run.mjs --cli ──stdio──▶ node_modules/.bin/playwright-mcp
```

---

## 7. 🧹 Troubleshooting

| Symptom | Cause | Fix |
|---|---|---|
| `Chromium distribution 'chrome' is not found` | MCP defaults to Chrome channel | add `--browser chromium` |
| Skool shows **Log In** despite storage state | `--storage-state` ignored outside isolated sessions | add `--isolated` |
| `services.playwright-mcp.build additional properties 'image' not allowed` | compose schema rejects `build.image` | use top-level `image:` |
| `Connection closed` on stdio | compose failed validation before server start | run `docker compose config` / `docker compose run --rm -T playwright-mcp --help` |
| auth_token stale | Skool session rotated | re-run `npm run state:export` |

---

## 8. 🔗 Related docs

- ⏱️ [Performance report](./PERFORMANCE.md)
- 🏠 [Project home](../index.html)
- ⚙️ [How it works](../how-it-works.html)
- 🎯 [What it does](../what-it-does.html)
- 💡 [Why use it](../why-use-it.html)
