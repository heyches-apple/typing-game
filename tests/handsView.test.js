// ===== MODULE: handsView.test =====
// Purpose:    tests for handsView (finger -> diagram part mapping; no DOM needed)
// Depends on: tests (harness), layout, handsView
// Spec:       HANDOFF §3.7, §12.1
(() => {
'use strict';
const { tests, layout, handsView } = KW;

tests.add('handsView', 'hands: every finger in the layout has a part on the diagram (thumb → both thumbs)', () => {
  const miss = Object.keys(layout.FINGERS).filter(f => {
    const p = handsView.targetsFor(f); return !p.length || p.some(x => !handsView.PARTS.includes(x));
  });
  const th = handsView.targetsFor('TH').length;
  return (!miss.length && th === 2 && handsView.PARTS.length === 10) || `missing: ${miss.join(', ')}; thumbs: ${th}`;
});
})();
