// ===== TESTS: typingEngine (+ demo content) =====
// Purpose:    Practice-mode engine behavior (9 tests) + demo exercises fit the layout (1 test)
// Depends on: tests (harness), typingEngine, layout, CONFIG
// Spec:       HANDOFF §3.4 (D2 block-and-show), §2 first-try accuracy, §3.7 Shift notes
(() => {
'use strict';
const { CONFIG, layout, typingEngine, tests } = KW;
const { drive } = tests;
const t = (name, fn) => tests.add('typingEngine', name, fn);

t('engine: correct keys complete the exercise with no errors', () => {
  const { res } = drive('fj f', ['f', 'j', ' ', 'f']);
  const last = res[3];
  return (res.slice(0, 3).every(r => r.type === 'correct') && last.type === 'done' &&
    last.summary.firstTryErrors === 0 && last.summary.length === 4) || JSON.stringify(res.map(r => r.type));
});
t('engine (block-and-show): wrong key does not advance, marks the error and records what was typed', () => {
  const { eng, res } = drive('fj', ['d']);
  const st = eng.state();
  return (res[0].type === 'error' && st.pos === 0 && st.errorPositions.has(0) && st.typedAt.get(0) === 'd') || JSON.stringify({ r: res[0], pos: st.pos });
});
t('engine (first-try rule): a corrected error still counts against accuracy', () => {
  const { eng, res } = drive('ab', ['x', 'a', 'b']);
  const s = res[2].summary, ft = eng.events().map(e => e.firstTry).join();
  return (s.firstTryErrors === 1 && s.firstTryCorrect === 1 && ft === 'false,false,true') || JSON.stringify({ s, ft });
});
t('engine: Backspace and auto-repeat are ignored in Practice', () => {
  const { eng, res } = drive('ab', [{ kind: 'backspace', char: null, key: 'Backspace', code: 'Backspace' },
    { char: 'a', key: 'a', code: 'KeyA', repeat: true }]);
  return (res.every(r => r.type === 'ignored') && eng.state().pos === 0 && eng.events().length === 0) || JSON.stringify(res);
});
t('engine: wrong-side Shift is a technique note, not an error', () => {
  const a = drive('A', [{ char: 'A', key: 'A', code: 'KeyA', shiftSide: 'left' }]).res[0];
  const b = drive('A', [{ char: 'A', key: 'A', code: 'KeyA', shiftSide: 'right' }]).res[0];
  return (a.type === 'done' && a.note && a.summary.firstTryErrors === 0 && b.note === null) || JSON.stringify({ a, b });
});
t('engine: wrong case is an error (s typed for S)', () => {
  const r = drive('S', ['s']).res[0];
  return r.type === 'error' || JSON.stringify(r);
});
t('engine: word-complete flags fire on the last letter of each word', () => {
  const f = drive('ab c', ['a', 'b', ' ', 'c']).res.map(r => r.wordDone).join();
  return f === 'false,true,false,true' || f;
});
t('engine: keys after the end are ignored; first keystroke dt = 0', () => {
  const { eng, res } = drive('a', ['a', 'b']);
  const ev = eng.events();
  return (res[1].type === 'ignored' && ev.length === 1 && ev[0].dtMs === 0) || JSON.stringify({ res, ev });
});
t('engine: Flow mode is refused until M9 (no fake mode)', () => {
  try { typingEngine.create('a', { mode: 'flow' }); return 'Flow mode was accepted'; }
  catch (_) { return true; }
});

tests.add('content', 'Demo exercises only use characters on the layout', () => {
  const miss = CONFIG.demoExercises.flatMap(x => [...x]).filter(ch => !layout.keyForChar(ch));
  return miss.length ? 'missing: ' + miss.join(' ') : true;
});
})();
