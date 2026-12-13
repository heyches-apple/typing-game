// ===== TESTS: layout =====
// Purpose:    finger map, geometry and char→key checks (10 tests)
// Depends on: tests (harness), layout
// Spec:       HANDOFF §3.7. SPEC_37 is copied independently from §3.7, so these tests are not tautological.
(() => {
'use strict';
const { layout, tests } = KW;
const t = (name, fn) => tests.add('layout', name, fn);

const SPEC_37 = {
  LP: ['Backquote','Digit1','KeyQ','KeyA','KeyZ','Tab','CapsLock','ShiftLeft'],
  LR: ['Digit2','KeyW','KeyS','KeyX'],
  LM: ['Digit3','KeyE','KeyD','KeyC'],
  LI: ['Digit4','Digit5','KeyR','KeyF','KeyV','KeyT','KeyG','KeyB'],
  RI: ['Digit6','Digit7','KeyY','KeyH','KeyN','KeyU','KeyJ','KeyM'],
  RM: ['Digit8','KeyI','KeyK','Comma'],
  RR: ['Digit9','KeyO','KeyL','Period'],
  RP: ['Digit0','Minus','Equal','KeyP','BracketLeft','BracketRight','Backslash','Semicolon','Quote','Slash','Enter','Backspace','ShiftRight'],
  TH: ['Space']
};

t('Finger map matches §3.7 for every listed key', () => {
  const bad = [];
  for (const [f, codes] of Object.entries(SPEC_37))
    for (const c of codes) { const got = layout.fingerFor(c, 'RI'); if (got !== f) bad.push(`${c}: expected ${f}, got ${got}`); }
  return bad.length ? bad.join('; ') : true;
});
t('No keys on the keyboard missing from §3.7 (54 keys)', () => {
  const listed = new Set(Object.values(SPEC_37).flat());
  const extra = layout.allKeys().map(k => k.code).filter(c => !listed.has(c));
  const n = layout.allKeys().length;
  return extra.length ? 'unlisted: ' + extra.join(', ') : (n === 54 ? true : `expected 54 keys, found ${n}`);
});
t('Rows 1–4 are each 15 units wide', () => {
  const w = layout.ROWS.slice(0, 4).map(r => r.reduce((a, k) => a + k.w, 0));
  return w.every(x => Math.abs(x - 15) < 1e-9) ? true : 'widths: ' + w.join(', ');
});
t('Digit 6 configurable: LI when set to LI', () => layout.fingerFor('Digit6', 'LI') === 'LI' || 'got ' + layout.fingerFor('Digit6', 'LI'));
t("'A' → KeyA + Right Shift (opposite hand)", () => {
  const r = layout.keyForChar('A'); return (r.code === 'KeyA' && r.shift && r.shiftCode === 'ShiftRight') || JSON.stringify(r);
});
t("'p' → KeyP, no Shift, RP", () => {
  const r = layout.keyForChar('p'); return (r.code === 'KeyP' && !r.shift && r.shiftCode === null && r.finger === 'RP') || JSON.stringify(r);
});
t("'?' → Slash + Left Shift", () => {
  const r = layout.keyForChar('?'); return (r.code === 'Slash' && r.shiftCode === 'ShiftLeft') || JSON.stringify(r);
});
t("' ' → Space, thumb", () => {
  const r = layout.keyForChar(' '); return (r.code === 'Space' && r.finger === 'TH' && !r.shift) || JSON.stringify(r);
});
t("'^' Shift side follows the digit-6 setting", () => {
  const a = layout.keyForChar('^', 'RI').shiftCode, b = layout.keyForChar('^', 'LI').shiftCode;
  return (a === 'ShiftLeft' && b === 'ShiftRight') || `RI→${a}, LI→${b}`;
});
t('All 95 printable US-ASCII chars (incl. space) resolve to a key', () => {
  const miss = [];
  for (let c = 32; c <= 126; c++) { const ch = String.fromCharCode(c); if (!layout.keyForChar(ch)) miss.push(JSON.stringify(ch)); }
  return miss.length ? 'missing: ' + miss.join(' ') : true;
});
})();
