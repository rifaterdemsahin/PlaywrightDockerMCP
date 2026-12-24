---
name: place-lesson-image
description: Understand an image (diagram, screenshot, architecture chart) and place it in the most appropriate spot inside a Skool classroom lesson with a caption, using Playwright MCP + the TipTap editor, then save and verify. Use when asked to add or place an image/screenshot into a Skool lesson page.
---

# 🖼️ Place an Image in the Correct Spot of a Skool Lesson

Read the image and the lesson first, decide **where** the image belongs in the lesson flow, upload it through the Skool editor at that exact caret position, add a caption, then save and verify.

## 🧠 Step 1 — Understand the image before placing it

1. **Look at the image** (view the file with the Read tool) and note its title, labels, and subject — don't judge by filename alone.
2. **Read the lesson** (title + every heading + surrounding paragraphs). Fetch via:
   ```bash
   node scripts/mcp-run.mjs --cli \
     browser_navigate '{"url":"<lesson-url>"}' \
     browser_wait_for '{"time":2}' \
     browser_evaluate '{"function":"() => { const ed=document.querySelector(\".ProseMirror\"); return [...ed.children].map((c,i)=>i+\":\"+c.tagName+\":\"+c.textContent.trim().slice(0,80)); }"}'
   ```
3. **Match the image to the section it illustrates**, then pick the insertion point:
   - 🎯 **Rule of thumb:** insert **after the section that explains the diagram and before the next heading** (e.g. before `📚 Read more` or the assignment).
   - ✅ Example: a "Your bot's architecture" diagram on the lesson *Fix the Bottleneck, Not the Noise* goes after the *Spot the copy-paste bridge* takeaway and before `📚 Read more`.
   - Avoid placing diagrams at the very top (that slot is for the lesson cover image or the top video).

## 🪜 Step 2 — Upload the image at the chosen spot

Use the automation (recommended). It uses the TipTap `ed.editor` API to insert an empty paragraph **before the anchor heading** and place the caret inside it, uploads the image there, types the caption, saves, and verifies:

```bash
# 1. copy the image into the project (Playwright MCP only allows uploads from allowed roots)
cp "/path/to/image.png" .playwright-mcp/

# 2. dry run (nothing saved)
node scripts/skool-add-image.mjs --cli --dry \
  --image=".playwright-mcp/image.png" \
  --anchor="Read more" \
  --caption="🤖 Your bot's architecture: instructions → model, memory, guardrails, checks, and tools → answer."

# 3. live: upload + caption + SAVE + reload verify
node scripts/skool-add-image.mjs --cli \
  --image=".playwright-mcp/image.png" \
  --anchor="Read more" \
  --caption="…"
```

- `--anchor` is the text of the **next heading/block**; the image is placed immediately before it.
- `--caption` is optional but recommended (one emoji-led sentence describing the diagram).
- Success markers: dry → `IMAGE_DRY_READY=true`; live → `IMAGE_ADDED=true` (checks image count grew, caption present, anchor intact).

### Manual MCP sequence (what the script does)

1. `browser_navigate` to the lesson URL; `browser_wait_for` 2s.
2. `browser_click` target `button.bvhTpI` to open edit mode (the pencil next to the title; on some lessons `.sc-7d1f88cd-0 button:not([aria-label])`).
3. **Set the caret with TipTap** (`browser_evaluate`):
   ```js
   () => {
     const ed = document.querySelector('.ProseMirror');
     const editor = ed.editor;
     let pos = null;
     editor.state.doc.descendants((node, p) => {
       if (pos === null && node.isBlock && node.textContent.includes('Read more')) pos = p;
     });
     editor.chain().focus().insertContentAt(pos, { type: 'paragraph' }).run();
     editor.chain().focus().setTextSelection(pos + 1).run();
     return { pos, from: editor.state.selection.from };
   }
   ```
4. `browser_click` `button[title="Image"]` (opens the file chooser) → `browser_file_upload` `{ "paths": [".playwright-mcp/image.png"] }`.
5. `browser_wait_for` 4s, inspect children/images + `saveDisabled: false`.
6. `browser_type` `.ProseMirror` with the caption, `slowly: true` — the caret is in the new paragraph right after the image.
7. `browser_click` `button:has-text("SAVE")`, wait 2s, `browser_navigate` again, wait 2s, verify `imageCount` + caption + surrounding headings still intact.

## ⚠️ Gotchas learned from the live run

- **`browser_file_upload` rejects paths outside allowed roots.** Copy the image into the project (e.g. `.playwright-mcp/`) first; the error is `File access denied … outside allowed roots`.
- **`/Users/.../Downloads/...` cannot be uploaded directly.** Copy to `.playwright-mcp/`.
- **Do not place the caret by clicking paragraphs + `Meta+ArrowRight`.** In a wrapped paragraph, Cmd+ArrowRight stops at the visual line end; pressing Enter splits the paragraph mid-sentence and `Meta+ArrowLeft` on a heading creates extra empty heading nodes. Use the TipTap `ed.editor` API instead (`insertContentAt` + `setTextSelection`) — clean result: `… Takeaway paragraph → DIV image → P caption → H3 Read more`.
- **The edit pencil class:** `button.bvhTpI` on this lesson; the original `.sc-7d1f88cd-0 button:not([aria-label])` selector did not exist here and `.sc-7d1f88cd-2 button.bvhTpI, .sc-7d1f88cd-0 …` hits a strict-mode violation (2 matches). Use `button.bvhTpI`.
- **Skool images are custom block nodes** rendered as `<div style="display:flex…" contenteditable="false"><img …></div>`, not inline images. Inserting at a caret inside an empty paragraph yields that block node plus one trailing empty paragraph.
- **Save and verify in the same MCP session** — each `mcp-run` call starts a fresh browser and loses unsaved editor state.
- **The lesson may have a top video** (mux attachment) outside the editable body; it is not affected by body edits.
- **`slowly: true` is required** for `browser_type` in the ProseMirror editor.

## 📦 Commit & push

```bash
git add .kilo/skill/place-lesson-image/SKILL.md scripts/skool-add-image.mjs skills.html index.html
git commit -m "Add place-lesson-image skill and image placement automation"
git push origin main
```
