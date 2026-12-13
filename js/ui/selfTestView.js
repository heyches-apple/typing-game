// ===== MODULE: selfTestView =====
// Purpose:    the "Self-test N/N" badge and its result list
// Public API: selfTestView.render(detailsEl, listEl, results)
//             results = KW.tests.run() output: [{group, name, pass, detail}]
// Depends on: util
// Spec:       HANDOFF §12.1; AGENTS.md "Tests"
(() => {
'use strict';
const { util } = KW;

function render(box, list, results) {
  const passed = results.filter(r => r.pass).length;
  const ok = results.length > 0 && passed === results.length; // 0 tests loaded is never a pass
  box.className = ok ? 'pass' : 'fail';
  box.querySelector('summary').textContent = `Self-test ${passed}/${results.length} ${ok ? '✓' : '✕'}`;
  list.innerHTML = results.map(r =>
    `<li class="${r.pass ? '' : 'bad'}">${r.pass ? '✓' : '✕'} ${util.esc(r.name)}${r.detail ? ' (' + util.esc(r.detail) + ')' : ''}</li>`
  ).join('');
}

KW.selfTestView = Object.freeze({ render });
})();
