---
name: manage-skool-lessons
description: Own Skool classroom lessons end to end — creating new lessons and updating existing ones — with a related video at the top, emoji-friendly Skool formatting, and the standard Assignment section. Use whenever asked to create a Skool lesson/page or to update/fix an existing lesson.
---

# 🎬 Create & Update Skool Lessons

Updating lessons and creating lessons is your task. Every lesson you ship must follow this recipe.

## ✅ Lesson recipe (mandatory)

1. **🎥 Related video at the top.**
   - Find a genuinely related YouTube video first (e.g. search "Playwright MCP setup tutorial", pick the official/first strong hit) and attach it at the top of the lesson.
   - The Skool editor's `Add video` button attaches the video to the **lesson** (rendered above the body content), not inside the ProseMirror body. That is the desired "top of lesson" placement.
   - If no suitable YouTube video exists, upload a local video file through the same `Add video` dialog (`input#upload-mux` file input / "or select file").
   - Automation: `node scripts/skool-video.mjs --cli` (idempotent: reports `VIDEO_TOP_PRESENT=true` if a video thumbnail already sits above the editor). Override with `SKOOL_URL` / `VIDEO_URL`.
   - Verify: on a fresh load, an element with a `ytimg.com` (or video) background/iframe sits **above** `.ProseMirror` (`videoTop < editorTop`).

2. **✨ Skool-friendly emoji formatting.** See `fix-skool-lesson` skill:
   - emoji-led headings (`🚀`, `⚙️`, `🧱`, `📤`, `📝 Assignment`), emoji-led bullets/steps, no raw markdown artifacts, no empty spacer paragraphs, keep images intact.

3. **📝 Assignment section at the bottom.**
   - Heading `📝 Assignment`, short intro, numbered steps, emoji lead-ins, deliverable line.
   - The community step MUST say: "Post your result, screenshot, and total run time in the community tab using the guidelines in the assignment hub."
   - See `add-skool-assignment` skill.

4. **💾 Save and verify on a fresh reload.** Save in the same MCP session; navigate again; confirm video, headings, images, and Assignment snippet. Screenshot or DOM-check before declaring done.

## 🆕 Creating a new lesson

1. Open the target Skool classroom (course) page and pick the correct section/chapter.
2. Use the classroom **+ / Add lesson** control (inspect the live page with `browser_snapshot` / `browser_evaluate` first — Skool class names are generated and change between builds).
3. Enter the lesson title (emoji at the start, e.g. `🎯 Playwright MCP Setup & Workflow Guide`).
4. In the new lesson's editor (same TipTap/ProseMirror editor as editing):
   - Attach the related video with **Add video** (`button[title="Add video"]`, `input[data-testid="add-video-input"]`, then `form button:has-text("Add")`; wait for `Video added`).
   - Paste the formatted body HTML via the verified clipboard-event technique from `fix-skool-lesson` (select-all `Meta+A`, synthetic `ClipboardEvent('paste')` with `text/html`).
   - Finish with the `📝 Assignment` section.
5. Click **SAVE**, reload the lesson URL, and verify: video at top, emoji headings, images, Assignment text.

## ✏️ Updating an existing lesson

- Full reformat (emoji/Skool-friendly cleanup): `node scripts/skool-fix.mjs --cli --dry` then `node scripts/skool-fix.mjs --cli`.
- Small text edit: click the target paragraph/list item, `Meta+ArrowLeft`, `Meta+Shift+ArrowRight`, then `browser_type` `slowly: true`; save + reload verify (single MCP session).
- Add/refresh the top video: `node scripts/skool-video.mjs --cli`.
- Re-add assignment: `node scripts/skool-assignment.mjs --cli` (only if the lesson has no Assignment section — it appends and would duplicate).

## ⚠️ Gotchas

- **Skool's `video-meta` API rejects some YouTube videos with HTTP 400** (e.g. `27eV-qsY7Bg`); the dialog stays stuck. Use a video that succeeds — verified working: `https://www.youtube.com/watch?v=IixdI2bTR1g` (official Playwright channel, "Let AI Explore Your Site & Write Tests with Playwright MCP!"). Check the console/`Video added` toast before saving.
- **The lesson video is not a ProseMirror node.** It does not appear in the editor body DOM/JSON; SAVE becomes enabled and the page renders the video player above the body. Don't try to paste/insert it through the body HTML.
- **Wait ~2s after `browser_navigate` before probing** for the video — the player/thumbnail lazy-loads, so an immediate `browser_evaluate` sees `hasTopVideo: false` and can trigger a pointless add. `scripts/skool-video.mjs` includes this wait and aborts if the probe fails to parse.
- **SAVE in the same MCP session** — each `mcp-run` call opens a new browser and loses unsaved editor state.
- **Use `slowly: true`** for `browser_type` in the ProseMirror editor.
- **Read before replacing** — inspect existing lesson HTML and image `src`/`fileid`/`originalsrc` before a full-body paste; preserve images with the full Skool `<div style="display:flex...">` markup.
- **Never commit `.secrets/` or `out/`.**

## 📦 Commit & push

```bash
git add .kilo/skill/manage-skool-lessons/SKILL.md scripts/skool-video.mjs skills.html
git commit -m "Document Skool lesson ownership: top related video, create/update workflow, skills page"
git push origin main
```
