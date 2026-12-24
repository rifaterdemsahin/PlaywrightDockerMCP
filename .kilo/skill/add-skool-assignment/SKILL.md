---
name: add-skool-assignment
description: Add a formatted Assignment section to the bottom of a Skool classroom lesson using Playwright MCP (Docker or CLI), verify it after reload, and commit/push the result. Use when asked to add an assignment block or section to a Skool lesson page.
---

# 📝 Add a Skool Assignment Section

Reusable procedure for appending an **Assignment** section (heading + intro + numbered steps + deliverable) to the bottom of a Skool classroom lesson with Playwright MCP.

## ✅ Prerequisites

- `.secrets/skool-state.json` is fresh: `python3 scripts/export-skool-state.py`
- Docker image exists: `docker build -t playwright-docker-mcp:local .`
- Target lesson URL has an `md=` lesson ID, e.g.
  `https://www.skool.com/delivery-pilot-8938/classroom/2ed69230?md=cefcf23179cb430289578d0fdf8d000d`

## 🤖 Fast path (automated)

```bash
node scripts/skool-assignment.mjs --timing=out/skool-assignment-docker.json
node scripts/skool-assignment.mjs --cli
```

Success marker: `ASSIGNMENT_ADDED=true`.

The script runs the MCP tool sequence below in a single Docker MCP session.

## 🪜 Step-by-step MCP procedure

1. **Navigate** to the lesson page.
   - `browser_navigate` `{ "url": "<lesson-url>" }`
   - Confirm the page title is the expected lesson.
2. **Open edit mode** by clicking the lesson options button in the main header.
   - `browser_click` target `.sc-7d1f88cd-0 button:not([aria-label])`
   - Verify the toolbar (`Heading 1..4`, `Bold`, ...) and `SAVE` button appear.
3. **Place the caret at the bottom** of the lesson editor.
   - `browser_click` target `.ProseMirror > p:last-child`
   - Use the direct-child selector so you hit the trailing empty paragraph at the end, not a nested list paragraph.
4. **Create the heading**.
   - `browser_click` target `button[title="Heading 3"]`
   - `browser_type` target `.ProseMirror`, `text: "📝 Assignment"`, `slowly: true`
5. **Add the intro paragraph**.
   - `browser_press_key` `{ "key": "Enter" }`
   - `browser_type` target `.ProseMirror`, `text: "Complete this hands-on task to prove your Playwright MCP setup works end to end:"`, `slowly: true`
6. **Start a numbered list**.
   - `browser_press_key` `{ "key": "Enter" }`
   - `browser_click` target `button[title="Numbered list"]`
7. **Type each step** (repeat per item; press Enter between items, not after the last one).
   - `browser_type` target `.ProseMirror`, `text: "<item>"`, `slowly: true`
   - Example items used:
     - `Export your logged-in Skool session: python3 scripts/export-skool-state.py`
     - `Run the Playwright Docker MCP task: node scripts/skool-emoji.mjs`
     - `Reload the lesson and confirm the emoji appears in the lesson title.`
     - `Post your result, screenshot, and total run time in the community tab using the guidelines in the assignment hub.`
8. **Exit the list and add the deliverable line**.
   - `browser_press_key` `{ "key": "Enter" }` twice (first creates item 5, second exits the list to a paragraph)
   - `browser_type` target `.ProseMirror`, `text: "Deliverable: a passing run with TITLE_UPDATED=true and the timing in milliseconds."`, `slowly: true`
9. **Save the lesson**.
   - `browser_click` target `button:has-text("SAVE")`
   - Wait for the editor to close and content to re-render.
10. **Verify after reload**.
    - `browser_navigate` to the same lesson URL
    - `browser_evaluate`:
      ```js
      () => {
        const text = document.body.innerText;
        const idx = text.indexOf('📝 Assignment');
        return {
          pageTitle: document.title,
          hasAssignmentHeading: idx >= 0,
          snippet: idx >= 0 ? text.slice(idx, idx + 620) : null,
          headings: [...document.querySelectorAll('h3')].map(e => e.textContent.trim()).filter(Boolean),
        };
      }
      ```
    - Expect `hasAssignmentHeading: true`, the numbered items, and `Deliverable: ...`.

## ✏️ Update an existing assignment item

If the lesson already has a `📝 Assignment` section, do not re-run the append script (it would duplicate the section). Edit the existing list item in place, in a **single MCP session**:

1. `browser_navigate` to the lesson URL.
2. `browser_click` target `.sc-7d1f88cd-0 button:not([aria-label])` to open the editor.
3. `browser_click` target `.ProseMirror ol li:last-child p` (or the target item's `ol li:nth-child(N) p`).
4. `browser_press_key` `{ "key": "Meta+ArrowLeft" }` to go to the start of the line.
5. `browser_press_key` `{ "key": "Meta+Shift+ArrowRight" }` to select the whole line.
6. `browser_type` target `.ProseMirror`, replacement text, `slowly: true`.
7. `browser_click` target `button:has-text("SAVE")`.
8. `browser_navigate` again and `browser_evaluate` the Assignment snippet to confirm the new text persisted.

> The final community-post step must say: **"Post your result, screenshot, and total run time in the community tab using the guidelines in the assignment hub."**

## ⚠️ Gotchas learned from the live run

- **Use `slowly: true` with `browser_type` in the Tiptap/ProseMirror editor.** Without it, Playwright calls `locator.fill()` and would overwrite the editor content. With `slowly: true` it calls `pressSequentially`, firing real keyboard input so ProseMirror updates state and enables SAVE.
- **Do not use `document.execCommand('insertHTML')`.** It changes the DOM but ProseMirror's internal state does not change; `SAVE` stays disabled and the edit would be lost.
- **Save selector:** use `button:has-text("SAVE")`. `button:text-is("SAVE")` failed with `does not match any elements` (accessible/text casing) and then navigation triggered a `beforeunload` dialog because the lesson was still in edit mode. Always confirm the save click succeeded before navigating.
- **Editor classes are generated** (`.sc-7d1f88cd-0`). If Skool ships a new build, re-inspect the header/options button and title input selectors.
- **List behavior:** pressing Enter after the last item creates another list item; pressing Enter a second time exits to a paragraph. The script does both before typing the deliverable.
- **Auth:** Skool must be logged in via the isolated storage state; otherwise edit controls are disabled.

## 🕒 Measured timing (second test, Docker MCP)

| Metric | Value |
|---|---:|
| Connect (compose start + MCP initialize) | 572 ms |
| Tool calls | 23 |
| Sum of tool call times | 18,243 ms |
| Total script wall time | **18,973 ms (18.97 s)** |
| Outcome | `ASSIGNMENT_ADDED=true` |
| Failed first attempt (wrong SAVE selector) | 15.89 s |

## 📦 Commit & push

```bash
git add scripts/skool-assignment.mjs .kilo/skill/add-skool-assignment/SKILL.md
git commit -m "Add Skool assignment automation and skill document"
git push origin main
```

If push is rejected because the remote advanced:

```bash
git fetch origin
git pull --rebase origin main
# resolve conflicts, then:
git add <resolved-files>
GIT_EDITOR=true git rebase --continue
git push origin main
```
