---
name: fix-skool-lesson
description: Fix and reformat a Skool classroom lesson page into clean, Skool-friendly, emoji-rich content. Use when asked to fix, clean up, beautify, or make a Skool lesson page readable (broken code fences, empty paragraphs, raw markdown) via Playwright MCP. Covers safe full-body replacement, image preservation, emoji headings, saving, and verification.
---

# 🛠️ Fix a Skool Lesson Page (Skool-friendly + Emojis)

Reformat a messy Skool classroom lesson into clean Skool-native markup: emoji-led headings, short paragraphs, tidy bullet/numbered lists, blockquotes, real code blocks, and an emoji-rich Assignment section.

## ✅ Prerequisites

- `.secrets/skool-state.json` is fresh: `python3 scripts/export-skool-state.py`
- Playwright MCP available via `node scripts/mcp-run.mjs --cli` (or Docker mode without `--cli`)
- Target lesson URL has an `md=` lesson ID, e.g.
  `https://www.skool.com/delivery-pilot-8938/classroom/2ed69230?md=cefcf23179cb430289578d0fdf8d000d`

## 🤖 Fast path (automated)

```bash
node scripts/skool-fix.mjs --cli --dry   # probe: replaces editor state only, nothing saved
node scripts/skool-fix.mjs --cli         # applies, saves, reloads, verifies
```

Success markers:

- dry: `FIX_DRY_READY=true` (check `imgs` count, `empties: 0`, `hasStrayFence: false`, `saveDisabled: false`)
- live: `SKOOL_PAGE_FIXED=true`

The page content lives in the `html` template inside `scripts/skool-fix.mjs`.

## 🎥 Related video at the top (part of the lesson standard)

Every lesson needs a related video at the top, above the body content. Attach it with the Skool editor's **Add video** button (`button[title="Add video"]` → `input[data-testid="add-video-input"]` → `form button:has-text("Add")`, wait for `Video added`, then `SAVE`). Skool attaches it to the lesson itself (rendered above `.ProseMirror`), not as a body node. If no related YouTube video exists, upload a local file through the same dialog. Automation: `node scripts/skool-video.mjs --cli`. Full lesson create/update ownership lives in the `manage-skool-lessons` skill.

## 🎨 Skool-friendly content style

- **Emoji per heading**: `🚀 1. ...`, `⚙️ 2. ...`, `🧱 3. ...`, `📤 4. ...`, `📝 Assignment`.
- **Emoji lead-in per bullet / step**: `🪟 **Dual-window setup:** ...`, `🐳 **Environment isolation:** ...`, `🔐 **Authentication check:** ...`.
- **One emoji per block** — lead with it, never mid-sentence spam.
- **Callout paragraphs** for tips: `🧪 **Why Docker?** ...`, `🎯 **Deliverable:** ...`, `💬 ...`.
- **No raw markdown artifacts**: no stray triple-backtick code fences, no `Bash` label, no empty `<p><br></p>` or empty `<h3>` spacers, no `![...](...)` text — use real headings, lists, `<blockquote>`, `<pre><code class="language-shell">`, and anchors.
- **Keep the Assignment section** at the bottom. Its community step must read: "Post your result, screenshot, and total run time in the community tab using the guidelines in the assignment hub."
- **Preserve images** exactly (see below) and place short caption/tip paragraphs around them.

## 🪜 Step-by-step MCP procedure (full-body replace)

1. **Navigate** to the lesson URL (`browser_navigate`).
2. **Open edit mode**: `browser_click` target `.sc-7d1f88cd-0 button:not([aria-label])`. Verify toolbar + `SAVE` appear.
3. **Focus the editor and select everything**: `browser_click` target `.ProseMirror`, then `browser_press_key` `{ "key": "Meta+A" }`.
   - This updates **ProseMirror's internal selection**. A DOM-only Range/Selection does NOT.
4. **Paste clean HTML via a synthetic ClipboardEvent** (`browser_evaluate`):

```js
() => {
  const html = `<p>👋 <strong>Welcome!</strong> ...</p>`;
  const ed = document.querySelector('.ProseMirror');
  const dt = new DataTransfer();
  dt.setData('text/html', html);
  dt.setData('text/plain', ed.innerText);
  const ev = new ClipboardEvent('paste', { bubbles: true, cancelable: true, clipboardData: dt });
  const notCanceled = ed.dispatchEvent(ev);
  return { notCanceled, html: ed.innerHTML };
}
```

5. **Inspect before saving** (`browser_evaluate`): image count/SRCs, empty top-level children (`empties` should be `0`), `h3` texts, `hasStrayFence`, and `saveDisabled` must be `false`.
6. **Save** in the SAME session: `browser_click` target `button:has-text("SAVE")`.
7. **Verify after reload**: `browser_navigate` same URL, then `browser_evaluate` the snippet from `👋` and the `📝 Assignment` block; confirm images are back (`imgs` count matches).

## 🖼️ Preserving existing images

Skool stores lesson images as a custom ProseMirror node whose rendered DOM is:

```html
<div style="display: flex; align-items: center; justify-content: center;" contenteditable="false" draggable="true">
  <img id="<fileid>" style="max-height: 500px" src="https://assets.skool.com/f/.../<hash>-md.png" alt="image.png" title="image.png" fileid="<fileid>" originalsrc="https://assets.skool.com/f/.../<hash>.png">
</div>
```

Paste this exact markup back into the HTML and ProseMirror round-trips it without re-uploading. Read `originalsrc`/`fileid`/`id` from the current lesson before replacing (the probe in dry mode shows them). Do not paste bare `<img>` tags without these attributes.

## ⚠️ Gotchas learned from the live run

- **Meta+A is mandatory before paste.** Setting `window.getSelection()` to the editor contents via `browser_evaluate` only moves the DOM selection; ProseMirror's own selection stays where the click put it, so the paste inserts mid-document and leaves the old content behind.
- **Synthetic `ClipboardEvent('paste')` works** (Chrome). It returns `notCanceled: false` because ProseMirror calls `preventDefault`, which is expected. It updates ProseMirror state properly and enables `SAVE`.
- **Do not use `document.execCommand('insertHTML')`** — DOM changes without ProseMirror state (`SAVE` stays disabled).
- **SAVE and verify in the same MCP session.** Each `mcp-run` invocation opens a fresh browser; unsaved editor state is lost when the session closes.
- **Tiny edits**: click the target `.ProseMirror ol li:nth-child(N) p`, `Meta+ArrowLeft`, `Meta+Shift+ArrowRight`, then `browser_type` with `slowly: true`.
- **Never batch more than one paste** — one select-all + paste replaces the whole body.
- **`slowly: true`** is required for `browser_type` in the Tiptap/ProseMirror editor; without it Playwright calls `fill()` and overwrites/does not fire real input events.
- **Editor classes are generated** (`.sc-7d1f88cd-0`); re-inspect if Skool ships a new build.

## 📦 Commit & push

```bash
git add scripts/skool-fix.mjs .kilo/skill/fix-skool-lesson/SKILL.md
git commit -m "Add Skool lesson fix automation and emoji-friendly formatting skill"
git push origin main
```

If push is rejected because the remote advanced:

```bash
git fetch origin
git pull --rebase origin main
git add <resolved-files>
GIT_EDITOR=true git rebase --continue
git push origin main
```
