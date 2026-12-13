// ===== TESTS: input =====
// Purpose:    input.normalize() classification and Shift-side detection (3 tests)
// Depends on: tests (harness), input
// Spec:       HANDOFF §7.3, §3.7
(() => {
'use strict';
const { input, tests } = KW;
const t = (name, fn) => tests.add('input', name, fn);

t('input: printable key → char; auto-repeat flag kept', () => {
  const a = input.normalize({ key: 'f', code: 'KeyF' }, new Set(), 1);
  const b = input.normalize({ key: 'f', code: 'KeyF', repeat: true }, new Set(), 2);
  return (a.kind === 'char' && a.char === 'f' && !a.repeat && b.repeat === true) || JSON.stringify([a.kind, a.char, b.repeat]);
});
t('input: dead key, IME, Ctrl/Cmd/Alt combos and modifiers are not typing', () => {
  const H = new Set(), N = e => input.normalize(e, H, 0).kind;
  const k = [N({ key: 'Dead', code: 'Quote' }), N({ key: 'a', code: 'KeyA', isComposing: true }),
    N({ key: 'c', code: 'KeyC', ctrlKey: true }), N({ key: 'v', code: 'KeyV', metaKey: true }),
    N({ key: 'å', code: 'KeyA', altKey: true }), N({ key: 'Shift', code: 'ShiftLeft' })].join();
  return k === 'dead,compose,other,other,other,modifier' || k;
});
t('input: Shift side read from held keys', () => {
  const S = h => input.normalize({ key: 'S', code: 'KeyS', shiftKey: true }, new Set(h), 0).shiftSide;
  const r = [S(['ShiftRight']), S(['ShiftLeft']), S(['ShiftLeft', 'ShiftRight']), S([])].join();
  return r === 'right,left,both,' || r;
});
})();
