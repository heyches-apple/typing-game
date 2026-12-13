// ===== MODULE: settings =====
// Purpose:    load/save user settings in localStorage (IndexedDB persistence for progress arrives in M4)
// Public API: settings.load()  -> Settings (defaults filled in, digit6Finger validated)
//             settings.save(s) -> bool (false if storage is unavailable)
// Depends on: CONFIG
// Spec:       HANDOFF §8 Settings, D4
(() => {
'use strict';
const { CONFIG } = KW;

function load() {
  try {
    const raw = localStorage.getItem(CONFIG.storageKey);
    const parsed = raw ? JSON.parse(raw) : {};
    const s = Object.assign({}, CONFIG.defaults, parsed);
    if (s.digit6Finger !== 'LI' && s.digit6Finger !== 'RI') s.digit6Finger = 'RI';
    return s;
  } catch (_) { return Object.assign({}, CONFIG.defaults); }
}

function save(s) {
  try { localStorage.setItem(CONFIG.storageKey, JSON.stringify(s)); return true; }
  catch (_) { return false; }
}

KW.settings = Object.freeze({ load, save });
})();
