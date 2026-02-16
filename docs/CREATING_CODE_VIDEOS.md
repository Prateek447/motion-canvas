# Creating Code-Explanation Videos in Motion Canvas

This guide documents how to create algorithm/code explanation videos with voiceover in Motion Canvas: from script and audio generation through scene keyframes, time events, end-section diff, and export.

---

## 1. Introduction and stack

**What this guide covers**

- Algorithm or code explanation videos with voiceover
- Built with **Motion Canvas** (Vite + TypeScript)
- **Single project-level audio** for the whole video
- **Portrait** layout (e.g. 1080×1920)
- Export via **FFmpeg** (video + audio)

**Prerequisites**

- Node.js and npm
- Motion Canvas project set up (e.g. `npm create motion-canvas@latest` or existing repo)
- One main scene (e.g. algorithm diagram + code block + result line)

**Reference implementation in this project**

- Scene: [src/scenes/inorderTraversal.tsx](../src/scenes/inorderTraversal.tsx)
- Project config: [src/project.ts](../src/project.ts)
- Audio: [src/audio/tree/](../src/audio/tree/) (inorder + end clips, concatenated as `full.mp3`)
- Dijkstra voiceover script (LLM/TTS, with pauses): [docs/dijkstra-voiceover-script.md](dijkstra-voiceover-script.md)

---

## 2. Script and narration prompts

**Purpose**

The voiceover script should be **animation-friendly**: each phrase or sentence should map to a code line highlight, a diagram step (e.g. node visit), or a result update. That way you can drive keyframes from the script.

**Prompt template for script generation** (copy-paste and fill in topic)

```text
Write a voiceover script for [topic, e.g. iterative inorder traversal in Java] that:

1. **Intro** — Short opening (what we'll do in this video).
2. **Line-by-line** — Walk through the code block-by-block or line-by-line, with clear phrases that can be tied to specific line numbers (0-based or 1-based as you use in code).
3. **Algorithm visuals** — For algorithm scenes, clearly state when we:
   - "enter" a node,
   - "visit" it,
   - "add to result",
   - "move" (e.g. left, right, stack pop),
   so we can map to keyframe fields: code line index, node id, result array after this step.
4. **CTA** — End with a fixed closing line for the end section, e.g.:
   "If you found this helpful, please follow us for more coding and data structure videos. Thank you for watching."

Optional: also output a keyframe outline as a list of
{ order_or_approx_time, code_line_index, node_id_or_null, result_array_after_visit_or_undefined }
so the script and AUDIO_KEYFRAMES stay in sync.
```

---

## 2.5 TTL tags for audio generation

When generating the voiceover (TTS or human recording notes), use **TTL (text-to-speech / markup) tags** to control pauses, breaths, and fillers. Exact syntax depends on your TTS tool (brackets, XML, etc.); below are the **tag names and intent** so you can map them to your pipeline.

**Reference table**

| Tag name   | Purpose                                                                 | Example (generic) |
| ---------- | ----------------------------------------------------------------------- | ------------------ |
| **breath** | Short breath or inhale; natural pause between sentences or before a point | `[breath]`         |
| **emm**    | Filler (um / uh); hesitation or thinking pause; helps pacing and sync   | `[emm]` or `[um]`  |
| **pause**  | Explicit pause of configurable length before a highlight or after a list | `[pause 1s]`       |
| **silence**| Longer silence; between sections or before the end CTA                  | `[silence 2s]`     |
| **emphasis** | Emphasize a word (if your TTS supports it)                            | Tool-specific      |
| **prosody** | Change rate/pitch (if supported)                                       | Tool-specific      |
| **rate**   | Speaking rate (if supported)                                           | Tool-specific      |

Use these names in your script or TTS input; adapt the syntax (e.g. `<break time="1s"/>` for SSML) to your audio generation tool.

---

## 3. Animation structure and keyframes

**Scene layout**

- One **Code** block (main code).
- Optional **diagram** (e.g. tree with nodes and edges).
- Optional **result** line or row (e.g. `result: [1, 2, 3, ...]`).

**Time events instead of fixed timings**

Use `waitUntil('kf0')`, `waitUntil('kf1')`, … so timings can be adjusted in the Motion Canvas editor without code changes:

- **What** happens at each step is in your keyframe data (e.g. `AUDIO_KEYFRAMES`: code line, node, result).
- **When** it happens is stored in the scene’s **`.meta`** file as time events (`kf0`, `kf1`, … `endSection`) with `targetTime` in seconds.

After a first run, drag the event pills on the timeline to sync with the voiceover.

**Prompt for animation keyframes from the script** (copy-paste; paste your script and code)

```text
Given this voiceover script and the code [paste code], produce a keyframe list:
for each moment the narrator highlights a line, visits a node, or updates the result,
output one entry with: code line index (0-based), node id or null, result array after this step or undefined.
Also add an entry for the start of the end/CTA section (e.g. when they say "If you found this helpful…").
```

---

## 3.5 Reference: Theme colors, Lezer tags, time event names

### Premium code theme (recommended)

Saturated, vivid colors so code looks sharp on screen; blue accent `#0096FF` is the primary highlight. Used in [src/scenes/bubbleSort.tsx](../src/scenes/bubbleSort.tsx).

**Code syntax**

| Name / use                          | Hex       |
| ----------------------------------- | --------- |
| keyword                             | `#b392f0` |
| accent (function names, operators) | `#0096FF` |
| variables, tag names                | `#f07178` |
| strings                             | `#9ccc65` |
| numbers                             | `#ffb74d` |
| comments (italic)                   | `#6a737d` |
| braces, parens, brackets           | `#b0bec5` |
| types / classes                     | `#ffcb6b` |

**Lezer tags (premium)** — use in `HighlightStyle.define`:

| Tag name(s)                                                  | Color (hex)        |
| ------------------------------------------------------------ | ------------------ |
| `t.keyword`                                                  | `#b392f0`          |
| `t.function(t.variableName)`, `t.definition(t.variableName)` | `#0096FF`          |
| `t.variableName`                                             | `#f07178`          |
| `t.string`                                                   | `#9ccc65`          |
| `t.number`                                                   | `#ffb74d`          |
| `t.comment`                                                  | `#6a737d` (italic) |
| `t.brace`, `t.paren`                                         | `#b0bec5`          |
| `t.operator`                                                 | `#0096FF`          |
| `t.typeName`, `t.className`                                  | `#ffcb6b`          |
| `t.propertyName`                                             | `#0096FF`          |
| `t.tagName`                                                  | `#f07178`          |
| `t.squareBracket`                                            | `#b0bec5`          |

### Classic code theme (inorder)

Softer, One Dark–style palette. Used in [src/scenes/inorderTraversal.tsx](../src/scenes/inorderTraversal.tsx).

**Code syntax**

| Name / use                          | Hex       |
| ----------------------------------- | --------- |
| keyword                             | `#c678dd` |
| accent (function names, operators) | `#0096FF` |
| variables, tag names                | `#e06c75` |
| strings                             | `#98c379` |
| numbers                             | `#d19a66` |
| comments (italic)                   | `#5c6370` |
| braces, parens, brackets           | `#abb2bf` |
| types / classes                     | `#e5c07b` |

**Diagram / UI**

| Name / use        | Hex       |
| ----------------- | --------- |
| node default fill | `#2d3748` |
| node highlight    | `#0096FF` |
| tree edge stroke  | `#4a5568` |
| node label text   | `#e2e8f0` |
| result brackets/commas | `#abb2bf` |
| result numbers    | `#d19a66` |

### Lezer highlight tag names (classic theme)

From `@lezer/highlight`, used in `inorderTraversal.tsx` and `useEffect.tsx`:

| Tag name(s)                                                  | Color (hex)        | Used for                  |
| ------------------------------------------------------------ | ------------------ | ------------------------- |
| `t.keyword`                                                  | `#c678dd`          | Keywords                  |
| `t.function(t.variableName)`, `t.definition(t.variableName)` | `#0096FF`          | Function/definition names |
| `t.variableName`                                             | `#e06c75`          | Variables                 |
| `t.string`                                                   | `#98c379`          | Strings                   |
| `t.number`                                                   | `#d19a66`          | Numbers                   |
| `t.comment`                                                  | `#5c6370` (italic) | Comments                  |
| `t.brace`, `t.paren`                                         | `#abb2bf`          | Braces, parentheses       |
| `t.operator`                                                 | `#0096FF`          | Operators                 |
| `t.typeName`, `t.className`                                  | `#e5c07b`          | Types/classes             |
| `t.propertyName`                                             | `#0096FF`          | Property names            |
| `t.tagName`                                                  | `#e06c75`          | Tag names (e.g. JSX)      |
| `t.squareBracket`                                            | `#abb2bf`          | Square brackets           |

### Additional Lezer tags (Java and HTML/JSX)

Tags used by `@lezer/java` (or JS/TS for JSX) that you can add for a complete theme:

**Java**

| Tag name(s)                                                                 | Suggested color | Notes                    |
| --------------------------------------------------------------------------- | --------------- | ------------------------ |
| `t.lineComment`, `t.blockComment`                                          | `#5c6370`       | Same as `t.comment`      |
| `t.integer`, `t.float`                                                      | `#d19a66`       | Same as `t.number`       |
| `t.character`                                                               | `#98c379`       | Same as string           |
| `t.bool`                                                                    | `#d19a66`       | Or keyword color         |
| `t.modifier`, `t.controlKeyword`, `t.definitionKeyword`, `t.moduleKeyword` | `#c678dd`       | Keyword-like             |
| `t.arithmeticOperator`, `t.logicOperator`, `t.bitwiseOperator`, `t.compareOperator`, `t.definitionOperator`, `t.updateOperator` | `#0096FF` | Same as operator         |
| `t.punctuation`, `t.derefOperator`, `t.separator`                            | `#abb2bf`       | Punctuation              |
| `t.labelName`                                                               | `#e06c75`       | Like variableName        |

**HTML/JSX (JavaScript/TSX scenes)**

| Tag name(s)            | Suggested color | Notes        |
| ---------------------- | --------------- | ------------ |
| `t.angleBracket`       | `#abb2bf`       | Punctuation  |
| `t.attributeName`      | `#0096FF`       | Property-like|
| `t.attributeValue`     | `#98c379`       | String-like  |
| `t.content`            | `#e2e8f0`       | Plain text   |

### Time event names (inorder scene)

Used in [src/scenes/inorderTraversal.meta](../src/scenes/inorderTraversal.meta); referenced in code as `waitUntil('...')`:

- **Keyframe events:** `kf0`, `kf1`, `kf2`, … `kf26` (one per step; count = length of `AUDIO_KEYFRAMES`).
- **End section:** `endSection` — when the CTA/outro starts; triggers tree exit, result fade, code diff to end block.

Use the same naming pattern (`kf0`, `kf1`, … , `endSection`) when creating new scenes.

---

## 4. Audio pipeline and sync

**Single project audio**

Motion Canvas uses **one** project-level audio source. Set it in [src/project.ts](../src/project.ts) via `makeProject({ audio })`. To use multiple clips (e.g. main narration + end CTA), concatenate them into one file (e.g. with ffmpeg) and point `audio` to that file.

**Example: concatenate two clips**

```bash
# List file (use absolute paths for the list)
echo "file '/path/to/project/src/audio/tree/inorder.mp3'" > list.txt
echo "file '/path/to/project/src/audio/tree/end.mp3'" >> list.txt
ffmpeg -y -f concat -safe 0 -i list.txt -c copy src/audio/tree/full.mp3
```

Then in `project.ts`: `import audio from './audio/tree/full.mp3';` and `makeProject({ scenes: [...], audio });`.

**Sync workflow**

1. Record or obtain audio (main + end); concatenate to one file; put it in `src/audio/...` and set in `project.ts`.
2. In the scene, use `waitUntil('kf0')`, … `waitUntil('endSection')` so every beat is driven by time events.
3. Seed the scene `.meta` with time events whose `targetTime` values match a first-pass timing (e.g. from keyframe `t` values).
4. In the Motion Canvas editor: play the project, then **drag the time-event pills** on the timeline to align with the voiceover. Hold **Shift** when dragging to move only that event (no cascade).

**Prompt for audio sync instructions** (copy-paste)

```text
Write short instructions for syncing this Motion Canvas scene to voiceover:
(1) Use one concatenated audio file for the whole video.
(2) Use time events (waitUntil) for each keyframe and one for the end section.
(3) After a first run, open the scene in the editor and drag the event pills on the timeline to match when each line/node/result is said.
(4) If the whole animation is early or late, adjust project audio offset (or the first time event) accordingly.
```

---

## 5. End section: diff and visibility

**Behavior**

When the CTA/outro starts (e.g. “If you found this helpful…”):

1. **Diagram** — Move off-screen (e.g. `treeGroupRef().y(-1200, 1.2)`).
2. **Result line** — Fade out: `resultContainerRef().opacity(0, 0.5)`.
3. **Code block** — The **same** Code node that showed the main code **diffs** into the end text: `codeRef().code(END_CODE, 1.2)` with something like:

   ```js
   const END_CODE = `{
     Follow Us
     Thanks for watching
   }`;
   ```

   Use **braces** (not comment style) so the end block is not drawn as faded comments. Motion Canvas Code’s default token hook draws unselected text at 20% opacity; after the diff, select the entire end code so it’s fully visible.

**Visibility**

After the diff, select the whole end block and ensure full opacity:

```ts
yield* codeRef().selection(lines(0, N), 0);  // N = last line index (e.g. 3 for four lines including closing })
codeRef().opacity(1);
```

**Prompt for end section implementation** (copy-paste)

```text
Implement the end section for this Motion Canvas scene:
(1) Define END_CODE as a string with braces, e.g. `{` then two lines "Follow Us" and "Thanks for watching" then `}`.
(2) On the endSection time event, run in parallel: diagram y off-screen, result container opacity 0, and codeRef().code(END_CODE, 1.2) to diff the main code into END_CODE.
(3) Then set codeRef().selection(lines(0, lastLineIndex), 0) and codeRef().opacity(1) so the whole end block is clearly visible (no fade).
```

---

## 6. Optional: result numbers and extras

**Animated result numbers**

If the result is shown as a row of numbers (e.g. `result: [1, 2, 3, 4, 5, 6, 7]`), use **separate `Txt` refs** per number so each can animate (opacity, scale bounce) when it appears. When the full list is shown, run a short sequential bounce on each number for emphasis.

**Scene duration**

After the last keyframe, use `waitFor(…)` so the total scene length matches the full audio (e.g. main + end clip). For example, if audio is 76s and the last keyframe is at ~66s, add `yield* waitFor(10);` so the final frame holds until the audio ends.

---

## 7. Checklist and file reference

**Workflow checklist**

1. **Script** — Generate voiceover script (with optional keyframe outline) using the script prompt.
2. **Audio** — Generate or record audio; use TTL tags as needed; concatenate clips to one file.
3. **Project** — Set `audio` in `src/project.ts` to the concatenated file.
4. **Scene** — Implement scene with `waitUntil('kf0')`, … `waitUntil('endSection')` and keyframe logic.
5. **Meta** — Seed `src/scenes/<scene>.meta` with time events and initial `targetTime` values.
6. **Sync** — In the editor, drag event pills to match voiceover.
7. **End section** — Diff code into end block; set selection and opacity for full visibility.
8. **Export** — Export video (FFmpeg) with audio.

**Key files**

| File / path                 | Purpose                    |
| --------------------------- | -------------------------- |
| `src/project.ts`            | Scenes list, project audio |
| `src/scenes/<scene>.tsx`    | Scene logic and keyframes  |
| `src/scenes/<scene>.meta`   | Time events (targetTime)   |
| `src/audio/...`             | Audio clips and combined   |
