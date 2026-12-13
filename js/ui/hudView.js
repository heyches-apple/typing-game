// ===== MODULE: hudView =====
// Purpose:    header HUD: accuracy, WPM, streak + best, line bar, leg dots
// Public API: hudView.update({accuracy, wpm, streak, best, pos, len, legLine, legLength})
//             hudView.pct(x) -> '87%' | '—'   floored, so a line with an error never shows 100%
// Depends on: nothing (writes to the #hud* elements in index.html)
// Spec:       HANDOFF §2 (accuracy rounded down), §3.3
(() => {
'use strict';

const $ = id => document.getElementById(id);
const pct = x => x == null ? '—' : Math.floor(x * 100 + 1e-9) + '%';

function update(h) {
  $('hudAcc').textContent = pct(h.accuracy);
  $('hudWpm').textContent = h.wpm == null ? '—' : String(Math.round(h.wpm));
  $('hudStreak').textContent = String(h.streak);
  $('hudBest').textContent = h.best > 0 ? ` best ${h.best}` : '';
  $('hudBar').style.width = (h.len ? 100 * h.pos / h.len : 0) + '%';
  $('hudLine').textContent = `${h.pos}/${h.len}`;
  $('hudLegDots').textContent = Array.from({ length: h.legLength }, (_, i) => i < h.legLine ? '●' : '○').join('');
  $('hudLeg').textContent = `${h.legLine}/${h.legLength}`;
}

KW.hudView = Object.freeze({ update, pct });
})();
