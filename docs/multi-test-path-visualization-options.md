# Multi-Test Path Visualization Options

**Use case:** User runs multiple automated tests; each test can take a different path through the flow. We need to show aggregate status (passed/completed vs error/failed) on the canvas so users can see which path segments were exercised and with what outcome.

---

## Option 1: Multiple lines on the same path

**Concept:** For each connector (edge) between elements, draw **two parallel lines** when that edge was traversed by runs with different outcomes. One line represents “passed” runs, one represents “failed/error” runs.

**Visual:**
- **Single outcome:** One line only (current behavior): green (passed) or red (error/failed), stroke width 4.
- **Both outcomes:** Two thin lines stacked (e.g. 2–3px apart):
  - **Top/left line:** Green (`#2e844a` or `--slds-g-color-palette-green-50`) for passed.
  - **Bottom/right line:** Red (`var(--slds-g-color-palette-red-40)`) for failed/error.
- Lines share the same path geometry (same `d`); only offset by a few pixels perpendicular to the path so they don’t overlap.

**Data needed per edge:** `{ passedCount: number, failedCount: number }` (or at least “has passed” and “has failed” booleans).

**Implementation notes:**
- For straight vertical connectors: render two `<path>` elements with the same `d`, one with `transform="translate(-2,0)"` and one with `transform="translate(2,0)"` (or use separate path elements with offset in the path data).
- For curved/branch paths: compute a parallel path (offset curve) or draw the same path twice with a small perpendicular offset.
- Keep stroke width 2 for each line when both are shown so the pair doesn’t dominate the layout.

**Pros:** Clear separation of statuses; no extra UI elements.  
**Cons:** Slightly more complex path math for curves; can get busy on narrow connectors.

---

## Option 2: Single line with status symbols (#error, #check)

**Concept:** Keep **one line per connector** (current behavior). When an edge has **multiple statuses** (both passed and failed runs), add a small **status indicator** (icon or badge) on or next to the line.

**Visual:**
- **Single outcome:** Current behavior — one line, green or red, no badge.
- **Multiple outcomes:** One line (e.g. neutral or dominant color, or dashed). On the connector (e.g. midpoint), show a **small badge or icon group**:
  - **#check** (e.g. `utility:check`) for “at least one passed” — green tint or success badge.
  - **#error** (e.g. `utility:error`) for “at least one failed/error” — red tint or error badge.
  - If both: show both icons side by side (e.g. check + error) or a single “mixed” icon with tooltip “X passed, Y failed”.

**Data needed per edge:** Same as Option 1: passed count and failed count (or booleans).

**Implementation notes:**
- Reuse existing connector `<path>`; add a `<div>` or `<g>` at the connector midpoint (or a fixed offset from the card) that contains:
  - `lightning-icon` or SVG icons for check and error.
  - Optional: small counts, e.g. “2 ✓, 1 ✗” in a pill.
- Connector stroke could stay neutral (gray) when mixed, or use a pattern (e.g. dash array) to signal “multiple statuses”.
- Ensure the badge doesn’t overlap the “Add element” (+) button; nudge it slightly or show on hover.

**Pros:** Single line keeps layout simple; symbols are explicit and accessible.  
**Cons:** Badges can clutter dense areas; need clear placement rules.

---

## Option 3: Segmented / striped connector (free option)

**Concept:** Keep **one line per connector**, but when an edge has **both** passed and failed runs, show a **single line with two visual segments** (e.g. two colored stripes or a gradient) so “multiple statuses” is visible at a glance without extra nodes.

**Visual:**
- **Single outcome:** One solid line — green (passed) or red (failed), as today.
- **Both outcomes:** One connector drawn as a **double stripe**:
  - **Stripe A:** Half the line (e.g. left or top half) in green.
  - **Stripe B:** Other half in red.
  - Implement as: two narrow paths running side by side (e.g. two 1.5px paths with a 1px gap), or one path with a linear gradient (e.g. `stroke: url(#greenRedGradient)` with gradient perpendicular to the line).
- Alternative: **dashed pattern** — e.g. long green dash, long red dash, repeating (stroke-dasharray), to show “both outcomes” without a second line.

**Data needed per edge:** Same: passed and failed (or booleans).

**Implementation notes:**
- **Two narrow paths:** Same `d`, one stroke green, one stroke red, with a small horizontal (or vertical) offset so they sit next to each other like a single striped line.
- **Gradient:** Define `<linearGradient id="passed-failed">` with two stops (green, red) perpendicular to the connector; use `stroke="url(#passed-failed)"` on the path. Gradient direction may need to be computed per-connector angle.
- **Dashed:** One path, `stroke-dasharray: "8 4 2 4"` (or similar), two colors via multiple overlayed paths with different dash offsets.

**Pros:** One “line” per edge; no icons to place; works for straight and curved paths.  
**Cons:** Stripes/gradients can be subtle; need to ensure contrast and accessibility.

---

## Data model (all options)

Aggregate run results per **edge** (fromNodeId → toNodeId):

```js
// Example: edgeRunCounts[edgeKey] = { passed: number, failed: number }
// edgeKey = `${fromNodeId}-${toNodeId}`
```

- When “Run” or “Run selected” completes, merge the execution path of that run into `edgeRunCounts` (e.g. for each consecutive pair in `executionNodes`, increment `passed` or `failed` by 1).
- Optionally: persist or accumulate across sessions; or reset when the user clicks “Clear” or starts a new test set.

---

## Recommendation summary

| Option | Best for |
|--------|----------|
| **1. Multiple lines** | Clearest “two statuses” reading; good when paths are not too dense. |
| **2. Single line + symbols** | When you want explicit labels (e.g. counts, icons) and don’t mind small badges on the canvas. |
| **3. Segmented / striped** | Minimal UI, one line per edge, no extra controls; good for quick “mixed” signal. |

Implementing **Option 1** or **Option 3** requires only path/line rendering changes; **Option 2** adds a small status component per connector when an edge has multiple statuses.
