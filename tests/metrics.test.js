// ===== TESTS: metrics =====
// Purpose:    §2 metric definitions (8 tests)
// Depends on: tests (harness), metrics, typingEngine (via drive)
// Spec:       HANDOFF §2
(() => {
'use strict';
const { metrics, tests } = KW;
const { drive, near } = tests;
const t = (name, fn) => tests.add('metrics', name, fn);

t('metrics: first-try accuracy — one corrected error in 4 characters = 75% (matches engine)', () => {
  const { eng } = drive('abcd', ['x', 'a', 'b', 'c', 'd']);
  const acc = metrics.accuracy(eng.events()), s = eng.summary();
  return (near(acc, 0.75) && near(acc, s.firstTryCorrect / s.length)) || `acc=${acc}`;
});
t('metrics: active time caps each gap at 2.0 s (0,100,5000,200 → 2300 ms)', () => {
  const a = metrics.activeMs([0, 100, 5000, 200]);
  return a === 2300 || `got ${a}`;
});
t('metrics: gross WPM = (chars ÷ 5) ÷ active minutes; 0 when no time', () => {
  const a = metrics.grossWpm(50, 60000), b = metrics.grossWpm(5, 0);
  return (near(a, 10) && b === 0) || `got ${a}, ${b}`;
});
t('metrics: net WPM subtracts uncorrected errors per minute, never below 0', () => {
  const a = metrics.netWpm(30, 2, 60000), b = metrics.netWpm(1, 10, 60000);
  return (near(a, 28) && b === 0) || `got ${a}, ${b}`;
});
t('metrics: consistency = clamp(1 − CV): steady 1, (100,300) 0.5, erratic 0', () => {
  const a = metrics.consistency([100, 100, 100]), b = metrics.consistency([100, 300]), c = metrics.consistency([0, 0, 3000]);
  return (near(a, 1) && near(b, 0.5) && c === 0) || `got ${a}, ${b}, ${c}`;
});
t('metrics: consistency is "—" (null) with fewer than 2 gaps', () => {
  const a = metrics.consistency([120]), b = metrics.consistency([]);
  return (a === null && b === null) || `got ${a}, ${b}`;
});
t('metrics: clean words — an error in "cd" leaves 2 of 3 clean', () => {
  const r = metrics.cleanWords([...'ab cd ef'], new Set([3]));
  return (r.clean === 2 && r.total === 3) || JSON.stringify(r);
});
t('metrics: full line "fj fj" at 100 ms/key → 150 WPM, 100%, consistency 1, 400 ms active', () => {
  const { eng } = drive('fj fj', ['f', 'j', ' ', 'f', 'j']);
  const st = eng.state(), m = metrics.lineResult(st.chars, eng.events(), st.pos);
  return (near(m.grossWpm, 150) && near(m.netWpm, 150) && m.accuracy === 1 && near(m.consistency, 1) &&
    m.activeMs === 400 && m.rawMs === 400 && m.cleanWords === 2 && m.totalWords === 2) || JSON.stringify(m);
});
})();
