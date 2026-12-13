// ===== MODULE: promptView =====
// Purpose:    renders the exercise text: done / current / error states, typed labels, correction dots, word glow
// Public API: promptView.render(container, text)
//             promptView.update(engineState)   engineState = typingEngine engine.state()
//             promptView.glowWord(charIndex)
// Depends on: nothing (receives engine state as data)
// Spec:       HANDOFF §3.4, D2
(() => {
'use strict';

let chEls = [], wordEls = [], wordOf = [], chars = [];

function render(container, text) {
  container.innerHTML = '';
  chars = [...text]; chEls = []; wordEls = []; wordOf = [];
  let w = null;
  chars.forEach(ch => {
    if (!w) { w = document.createElement('span'); w.className = 'w'; container.appendChild(w); wordEls.push(w); }
    const c = document.createElement('span');
    c.className = 'ch' + (ch === ' ' ? ' sp' : '');
    w.appendChild(c);
    chEls.push(c);
    wordOf.push(wordEls.length - 1);
    if (ch === ' ') w = null; // the space belongs to the word before it
  });
  container.setAttribute('aria-label', 'Exercise text: ' + text);
}

function update(st) {
  for (let i = 0; i < chEls.length; i++) {
    const el = chEls[i], ch = chars[i];
    const isCur = i === st.pos && !st.done;
    const err = isCur && st.errorPositions.has(i);
    el.className = 'ch' + (ch === ' ' ? ' sp' : '') +
      (i < st.pos ? ' done' : '') + (i < st.pos && st.errorPositions.has(i) ? ' fixed' : '') +
      (isCur ? ' cur' : '') + (err ? ' err' : '');
    el.textContent = ch === ' ' ? (isCur ? '␣' : '\u00A0') : ch;
    if (err) {
      const typed = st.typedAt.get(i);
      const lbl = document.createElement('span');
      lbl.className = 'lbl';
      lbl.textContent = 'typed: ' + (typed === ' ' ? '␣' : typed);
      el.appendChild(lbl);
    }
  }
}

function glowWord(i) {
  const w = wordEls[wordOf[i]];
  if (!w) return;
  w.classList.remove('glow');
  void w.offsetWidth;
  w.classList.add('glow');
}

KW.promptView = Object.freeze({ render, update, glowWord });
})();
