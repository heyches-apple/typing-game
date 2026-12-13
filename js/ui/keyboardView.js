// ===== MODULE: keyboardView =====
// Purpose:    virtual keyboard built from layout rows: pressed state, ✓/✕ flashes, next-key markers
// Public API: keyboardView.render(container, digit6)
//             keyboardView.press(code) -> bool     keyboardView.release(code)     keyboardView.releaseAll()
//             keyboardView.flash(code, 'ok'|'bad') -> bool
//             keyboardView.setNext(codes[])
// Depends on: CONFIG, util, layout
// Spec:       HANDOFF §3.4, §3.7, §3.9
(() => {
'use strict';
const { CONFIG, util, layout } = KW;

const els = new Map(), downAt = new Map(), timers = new Map(), flashTimers = new Map();
let nextCodes = [];

function capHtml(k) {
  if (k.label) return { html: k.label, small: true };
  if (/^Key[A-Z]$/.test(k.code)) return { html: k.shift, small: false };
  return { html: `<span class="sh">${util.esc(k.shift)}</span>${util.esc(k.base)}`, small: false };
}

function render(container, digit6) {
  container.innerHTML = '';
  els.clear();
  for (const row of layout.ROWS) {
    const r = document.createElement('div');
    r.className = 'row';
    for (const k of row) {
      const d = document.createElement('div');
      d.style.setProperty('--w', k.w);
      if (k.spacer) { d.className = 'kspacer'; r.appendChild(d); continue; }
      const f = layout.fingerFor(k.code, digit6);
      const cap = capHtml(k);
      d.className = `key t-${layout.FINGERS[f].type}${cap.small ? ' small' : ''}`;
      d.dataset.code = k.code;
      d.innerHTML = cap.html + `<span class="fl">${f}</span><span class="mark"></span>` +
        ((k.code === 'KeyF' || k.code === 'KeyJ') ? '<span class="bump"></span>' : '');
      r.appendChild(d);
      els.set(k.code, d);
    }
    container.appendChild(r);
  }
  setNext(nextCodes); // keep the next-key marker after a re-render
}

function press(code) {
  const el = els.get(code);
  if (!el) return false;
  clearTimeout(timers.get(code));
  el.classList.add('down');
  downAt.set(code, performance.now());
  return true;
}

function release(code) {
  const el = els.get(code);
  if (!el) return;
  const left = CONFIG.minPressVisibleMs - (performance.now() - (downAt.get(code) || 0));
  clearTimeout(timers.get(code));
  if (left > 0) timers.set(code, setTimeout(() => el.classList.remove('down'), left));
  else el.classList.remove('down');
}

function releaseAll() { for (const code of els.keys()) release(code); }

function flash(code, kind) {
  const el = els.get(code);
  if (!el) return false;
  clearTimeout(flashTimers.get(code));
  el.classList.remove('ok', 'bad');
  void el.offsetWidth; // restart the animation on repeated hits
  el.classList.add(kind);
  flashTimers.set(code, setTimeout(() => el.classList.remove(kind), CONFIG.flashMs));
  return true;
}

function setNext(codes) {
  for (const c of nextCodes) { const el = els.get(c); if (el) el.classList.remove('next'); }
  nextCodes = (codes || []).filter(Boolean);
  for (const c of nextCodes) { const el = els.get(c); if (el) el.classList.add('next'); }
}

KW.keyboardView = Object.freeze({ render, press, release, releaseAll, flash, setNext });
})();
