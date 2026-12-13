// ===== MODULE: config =====
// Purpose:    every tunable number + the temporary demo exercises; creates the KW namespace
// Public API: KW.CONFIG  (frozen object; see fields below)
// Depends on: nothing. MUST be the first <script> in index.html.
// Spec:       HANDOFF §7.1 (KW pattern), §2 (metric definitions), §8 (Settings), D3 (leg length)
window.KW = {};
(() => {
'use strict';

const CONFIG = Object.freeze({
  version: '0.3.1',
  milestone: 'R1',
  storageKey: 'keyway.settings',
  minPressVisibleMs: 120,       // keep quick taps visible on the virtual keyboard
  flashMs: 380,                 // ✓ / ✕ key flash duration
  nextExerciseGuardMs: 400,     // ignore Space/Enter right after finishing (reflex presses)
  layoutMismatchWindow: 20,     // letter keystrokes sampled for the layout heuristic
  layoutMismatchThreshold: 3,
  legLength: 5,                 // D3: lines per leg (leg screen arrives in M7)
  metrics: Object.freeze({
    gapCapMs: 2000,             // §2 active time: each gap between keystrokes capped at 2.0 s
    minGapsForConsistency: 2,   // fewer gaps than this -> consistency shown as "—"
    liveWpmMinChars: 5          // live HUD WPM appears after this many characters
  }),
  // Temporary fixed exercises. The content + generator modules replace these in M5.
  demoExercises: Object.freeze([
    'fff jjj fj jf fjf jfj',          // artificial on purpose: find the F/J bumps (motor skill)
    'dad sad lad add ask all fall',
    'a lad asks dad; all salads fall',
    'Sal adds a flask; Dad falls.'    // capitals (opposite-hand Shift) + punctuation
  ]),
  defaults: Object.freeze({           // §8 Settings
    soundVol: 0.6, musicVol: 0.4, muted: false, animation: 'full',
    highContrast: false, layout: 'us-qwerty', digit6Finger: 'RI'
  })
});

KW.CONFIG = CONFIG;
})();
