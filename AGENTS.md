# AGENTS.md — rules for any AI working on Keyway

Read this file first, then `docs/HANDOFF.md` (the product spec and single source of truth).
Only open the code files the current task needs (see the roadmap "Files" column in HANDOFF §10).

## What this is
Keyway: a browser-based adaptive touch-typing tutor shown as a calm scenic journey game.
Vanilla JavaScript, no build step, no server, no network. Open `index.html` by double-clicking.

## Working rules (binding)
1. **One milestone per reply.** Never try to build several at once (past sessions timed out).
2. **Full files only.** The user never hand-edits code or applies diffs. Make surgical changes
   internally against the latest real source, then output the *complete* content of every changed
   file. Do not repeat unchanged files. Start each reply with a list: `changed: …`, `new: …`.
3. **Never rebuild code from memory.** If you don't have the real current file, ask for it.
4. **Honesty:** nothing counts as working until it's implemented and tested. No placeholder buttons,
   no fake features. A milestone is ✅ only after the user confirms the manual test (until then 🧪).
5. **Priority when goals conflict:** Learning correctness > Accessibility & comfort > Typing focus >
   Game feel > Economy & cosmetics.
6. **After a milestone or decision**, update `docs/HANDOFF.md` (bump the doc version, §10 roadmap,
   §13 decisions, §14 changelog) and output it in full.
7. End every reply with: what was done, what's next, the app version, and a short
   **thread-bloat indicator** (🟢 / 🟡 / 🔴).
8. **Code pasted through chat** may be damaged: wrapped in table pipes (`| … |`), missing `(` before a
   backtick, or missing spaces right after a backtick. Repair only obvious damage and list each repair.
   If the code arrives as rendered page text, ask for it again inside ``` fences.

## Code conventions
- **One module per file.** Filename = module name. Keep each file under about 300 lines; split it if
  it grows past that. Data files (`js/data/`) are exempt.
- **Every file has the same shape:**
  ```js
  // ===== MODULE: layout =====
  // Purpose:    key geometry, finger map, char→key lookup (US QWERTY)
  // Public API: layout.fingerFor(code, digit6) -> FingerId | null
  //             ...
  // Depends on: CONFIG
  // Spec:       HANDOFF §3.7, §7.3
  (() => {
  'use strict';
  const { CONFIG } = KW;            // "imports": only modules loaded EARLIER in index.html
  // ... implementation ...
  KW.layout = Object.freeze({ fingerFor, ... });   // exactly one export, on the last line
  })();
  ```
- `js/core/config.js` is loaded first and creates `window.KW = {}`. No other globals.
- **Script order in `index.html` = dependency order.** A new file means one new `<script src>` tag.
- **Folder = layer:**
  - `js/core/` — pure logic. No `document`, `window`, `localStorage` or `indexedDB`. Time is passed
    in as an argument. Unit-testable.
  - `js/io/` — browser APIs: keyboard input, settings (localStorage), persistence (IndexedDB), audio.
  - `js/ui/` — DOM rendering only. Views receive data; they don't compute learning results.
  - `js/app.js` — wires everything together, owns screens and session state.
  - `js/data/` — large static data (word lists, shop catalogue). No logic.
- **Dependency direction:** ui → core, io → core, app → everything. core never depends on io or ui.
  The economy only *reads* learning results and never writes to them.
- Plain functions and object literals, no classes or frameworks. Clear names over clever code.
- Reference spec sections in comments (`// §4.3 mastery formula`).
- Every tunable number goes in `js/core/config.js`, never as a magic number in a module.
- `CONFIG.version` follows the milestone: M4 = 0.4.0; patches bump the last digit.

## Tests
- `tests/harness.js` defines `KW.tests.add(group, name, fn)`. `fn` returns `true` on pass, or a
  string describing the failure. Shared helpers (such as `drive()` for the typing engine) live there.
- One file per module: `tests/<module>.test.js`. **When you change a module, update its test file.**
- The in-app "Self-test" badge runs all tests and must show N/N ✓ before a milestone ships.

## File map (target after R1; ⬜ = arrives with that milestone)
```
index.html              markup + <script> tags in dependency order
css/keyway.css
js/core/config.js       CONFIG (all tunables), creates window.KW
js/core/util.js         esc, uuid
js/core/layout.js       finger map, key geometry, char→key
js/core/metrics.js      accuracy, WPM, consistency, clean words (pure)
js/core/typingEngine.js Practice state machine (Flow ⬜ M9)
js/core/mastery.js      ⬜ M4 aggregates, mastery formula, spaced repetition
js/core/content.js      ⬜ M5   js/core/generator.js ⬜ M5   js/data/words.js ⬜ M5
js/core/movement.js     ⬜ M6   js/core/economy.js   ⬜ M7   js/core/assistance.js ⬜ M9
js/io/settings.js       localStorage settings
js/io/input.js          the ONE keyboard listener, normalize()
js/io/persistence.js    ⬜ M4 IndexedDB, export/import
js/io/audio.js          ⬜ M10
js/ui/keyboardView.js   js/ui/handsView.js   js/ui/promptView.js   js/ui/hudView.js
js/ui/selfTestView.js   test panel
js/ui/sceneView.js      ⬜ M6   js/ui/legScreen.js ⬜ M7   js/ui/shopView.js ⬜ M8
js/app.js               wiring, screens, session
tests/harness.js        tests/<module>.test.js …
docs/HANDOFF.md         product spec, decisions, roadmap, changelog
```

## Sharing with a cloud chat (no repo access)
Paste `AGENTS.md`, `docs/HANDOFF.md`, and only the files listed for the milestone in HANDOFF §10,
each inside its own ``` fence with its path on the line above.