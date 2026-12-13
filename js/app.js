// ===== MODULE: app =====
// Purpose:    wiring + session state: input -> typingEngine -> (metrics -> hudView) + promptView,
//             keyboardView, handsView; focus overlay, warnings, result card, self-test badge
// Public API: app.init()   called once by index.html after all scripts load
// Depends on: CONFIG, util, settings, layout, input, typingEngine, metrics,
//             keyboardView, handsView, promptView, hudView, selfTestView, tests
// Spec:       HANDOFF §3.3, §3.4, §7.3, §8. Fixed demo exercises until M5; results in memory until M4.
(() => {
'use strict';
const { CONFIG, util, settings, layout, input, typingEngine, metrics,
        keyboardView, handsView, promptView, hudView, selfTestView, tests } = KW;

const $ = id => document.getElementById(id);
const esc = util.esc;
let s = settings.load();
const warnings = new Map();
const letterSamples = [];
let exIndex = 0, engine = null, phase = 'typing', doneAt = 0, overlayOn = false;
const N = CONFIG.demoExercises.length;
const session = { results: [], streak: 0, best: 0, legLine: 0, levelRunId: util.uuid(), lineStartedAt: 0 };

function setWarn(id, text) {
  if (text) warnings.set(id, text); else warnings.delete(id);
  $('warnings').textContent = [...warnings.values()].join(' · ');
}
function setHint(html) { $('hint').innerHTML = html || ''; }
function announce(text) { $('live').textContent = text; }
function show(ch) { return ch === ' ' ? '␣ Space' : esc(ch); }
function updateCaps(caps) { if (caps !== undefined) setWarn('caps', caps ? '⚠ Caps Lock is on' : null); }

function showOverlay(text) {
  overlayOn = true;
  $('focusOverlay').textContent = text;
  $('focusOverlay').hidden = false;
  $('ready').style.visibility = 'hidden';
  keyboardView.releaseAll();
}
function hideOverlay() {
  overlayOn = false;
  $('focusOverlay').hidden = true;
  $('ready').style.visibility = 'visible';
}

function updateHud() {
  const st = engine.state();
  const m = metrics.lineResult(st.chars, engine.events(), st.pos);
  const showWpm = st.pos >= CONFIG.metrics.liveWpmMinChars;
  hudView.update({ accuracy: m.accuracy, wpm: showWpm ? m.netWpm : null, streak: session.streak, best: session.best,
    pos: st.pos, len: st.chars.length, legLine: session.legLine, legLength: CONFIG.legLength });
}

function startExercise(i) {
  if (session.legLine >= CONFIG.legLength) { session.legLine = 0; session.levelRunId = util.uuid(); }
  exIndex = ((i % N) + N) % N;
  const text = CONFIG.demoExercises[exIndex];
  engine = typingEngine.create(text, { mode: 'practice', digit6: s.digit6Finger, assistance: 1, keyboardVisible: true });
  phase = 'typing';
  session.lineStartedAt = 0;
  promptView.render($('promptText'), text);
  $('modeLabel').textContent = `M3 · Practice · demo line ${exIndex + 1}/${N}`;
  setHint('');
  refresh();
  updateHud();
}

function refresh() {
  promptView.update(engine.state());
  if (phase !== 'typing') return;
  const nx = engine.expectedInfo();
  if (!nx) return;
  keyboardView.setNext(nx.shiftCode ? [nx.code, nx.shiftCode] : [nx.code]);
  handsView.setActive(nx.finger, nx.shiftCode ? layout.fingerFor(nx.shiftCode, s.digit6Finger) : null);
  const F = nx.finger ? layout.FINGERS[nx.finger] : null;
  $('nextInfo').innerHTML = `Next: <b>${show(nx.char)}</b>` +
    (F ? ` · ${F.name} (${nx.finger})` : '') +
    (nx.shiftCode ? ` + <b>${layout.shiftName(nx.shiftCode)}</b>` : '');
}

function errorHint(r, ev) {
  const exp = layout.keyForChar(r.expected, s.digit6Finger);
  let msg = `✕ Expected <b>${show(r.expected)}</b>, you typed <b>${show(r.typed)}</b>.`;
  if (r.typed.toLowerCase() === r.expected.toLowerCase() && r.typed !== r.expected) {
    if (ev.caps) msg += ' Caps Lock is on.';
    else if (exp && exp.shift) msg += ` Hold <b>${layout.shiftName(exp.shiftCode)}</b> for the capital.`;
    else msg += ' Let go of Shift.';
  } else if (exp && exp.finger) {
    msg += ` Use your <b>${layout.FINGERS[exp.finger].name}</b>.`;
  }
  return msg;
}

function techniqueHint(note) {
  return `ⓘ Tip: for <b>${esc(note.expected)}</b>, try <b>${layout.shiftName(note.want)}</b> (opposite hand). This doesn't count as a mistake.`;
}

function finish(sum) {
  phase = 'done';
  doneAt = performance.now();
  const st = engine.state(), ev = engine.events();
  const m = metrics.lineResult(st.chars, ev, st.pos);
  // ExerciseResult (§8), kept in memory until persistence lands in M4.
  session.results.push({ id: util.uuid(), levelRunId: session.levelRunId, profileId: 'local', mode: 'practice',
    itemIds: [], text: st.text, events: ev, accuracy: m.accuracy, grossWpm: m.grossWpm, netWpm: m.netWpm,
    consistency: m.consistency, activeMs: m.activeMs, rawMs: m.rawMs, startedAt: session.lineStartedAt || Date.now(),
    cleanWords: m.cleanWords });
  session.legLine++;
  promptView.update(st);
  keyboardView.setNext(['Space', 'Enter']);
  handsView.setActive(null, null);
  const pct = hudView.pct;
  const cons = m.consistency == null ? '—' : pct(m.consistency);
  const wpm = Math.round(m.netWpm);
  $('nextInfo').innerHTML = `<span class="result"><span class="big">✓ ${pct(m.accuracy)}</span>accuracy` +
    ` <span class="muted">(${m.firstTryCorrect}/${m.positions} first try)</span> · <b>${wpm}</b> WPM ·` +
    ` consistency <b>${cons}</b> · clean words <b>${m.cleanWords}/${m.totalWords}</b> ·` +
    ` <span class="muted">${(m.activeMs / 1000).toFixed(1)} s active / ${(m.rawMs / 1000).toFixed(1)} s total</span></span>`;
  const legDone = session.legLine >= CONFIG.legLength;
  const last = exIndex === N - 1;
  const tips = [];
  if (m.positions - m.firstTryCorrect) tips.push('a red dot marks each character that needed a second try');
  if (sum.techniqueNotes) tips.push(`Shift tips: ${sum.techniqueNotes}`);
  setHint((legDone ? `🏁 <b>Leg complete (${CONFIG.legLength}/${CONFIG.legLength} lines).</b> The leg milestone and between-level screen arrive in M7. ` : '') +
    `Press <b>Space</b> or <b>Enter</b> for ${last ? 'demo line 1 again' : 'the next line'}` +
    (tips.length ? ` <span class="muted">(${tips.join(' · ')})</span>` : '') + '.');
  announce(`Line complete. Accuracy ${pct(m.accuracy).replace('%', ' percent')}. ${wpm} words per minute.` +
    ` Consistency ${cons === '—' ? 'not available' : cons.replace('%', ' percent')}. ${m.cleanWords} of ${m.totalWords} words clean.` +
    (legDone ? ' Leg complete.' : ''));
  updateHud();
}

function sampleLayout(ev) {
  if (ev.kind !== 'char' || !/^Key[A-Z]$/.test(ev.code)) return;
  const k = layout.keyByCode(ev.code);
  if (!k) return;
  letterSamples.push(ev.key.toLowerCase() === k.base);
  if (letterSamples.length > CONFIG.layoutMismatchWindow) letterSamples.shift();
  if (letterSamples.filter(x => !x).length >= CONFIG.layoutMismatchThreshold)
    setWarn('layout', "⚠ Your keyboard layout doesn't appear to be US QWERTY");
}

function handleDown(ev) {
  if (ev.kind !== 'compose' && !ev.repeat) keyboardView.press(ev.code);
  updateCaps(ev.caps);
  sampleLayout(ev);
  if (ev.inControl) return;                          // typing into the settings dropdown etc.
  if (overlayOn) { hideOverlay(); return; }           // the resuming key is not counted
  if (ev.kind === 'escape') { showOverlay('Paused. Click or press any key to resume.'); return; }
  if (ev.kind === 'dead') { setWarn('dead', "⚠ Dead key detected (accent composing). Keyway expects a US QWERTY layout."); return; }
  if (ev.kind === 'compose') return;
  if (phase === 'done') {
    if (!ev.repeat && (ev.kind === 'enter' || ev.code === 'Space') &&
        performance.now() - doneAt >= CONFIG.nextExerciseGuardMs) startExercise(exIndex + 1);
    return;
  }
  if (ev.kind === 'backspace') { setHint('No Backspace needed in Practice: just press the correct key.'); return; }
  const r = engine.handle(ev);
  if (r.type === 'ignored') return;
  if (!session.lineStartedAt) session.lineStartedAt = Date.now();
  if (r.type === 'error') {
    session.streak = 0;
    keyboardView.flash(ev.code, 'bad');
    setHint(errorHint(r, ev));
    refresh();
    updateHud();
    return;
  }
  if (r.firstTry) { session.streak++; if (session.streak > session.best) session.best = session.streak; }
  keyboardView.flash(ev.code, 'ok');
  setHint(r.note ? techniqueHint(r.note) : '');
  if (r.wordDone) promptView.glowWord(r.pos);
  if (r.type === 'done') finish(r.summary); else { refresh(); updateHud(); }
}

async function checkLayoutMap() {
  try {
    if (!navigator.keyboard || !navigator.keyboard.getLayoutMap) return;
    const m = await navigator.keyboard.getLayoutMap();
    const probes = { KeyQ: 'q', KeyW: 'w', KeyA: 'a', KeyZ: 'z', KeyY: 'y', KeyM: 'm' };
    const off = Object.entries(probes).filter(([c, ch]) => m.get(c) && m.get(c) !== ch);
    if (off.length) setWarn('layout', "⚠ Your keyboard layout doesn't appear to be US QWERTY");
  } catch (_) { /* not available here; the heuristic still runs */ }
}

function renderLegend() {
  $('legend').innerHTML = [
    ['pinky', 'Pinky (LP / RP)'], ['ring', 'Ring (LR / RR)'], ['middle', 'Middle (LM / RM)'],
    ['index', 'Index (LI / RI)'], ['thumb', 'Thumb (TH)']
  ].map(([t, l]) => `<span><i class="t-${t}"></i>${l}</span>`).join('') +
  '<span>Hands: ▼ + solid outline = finger for the next key · ▼ + dashed = finger holding Shift</span>';
}

function init() {
  $('ver').textContent = `v${CONFIG.version} (${CONFIG.milestone})`;
  const sel = $('digit6');
  sel.value = s.digit6Finger;
  sel.addEventListener('change', () => {
    s.digit6Finger = sel.value;
    settings.save(s);
    keyboardView.render($('kb'), s.digit6Finger);
    if (engine) { engine.setOptions({ digit6: s.digit6Finger }); refresh(); }
    sel.blur(); // so subsequent typing doesn't change the select
  });
  // Don't leave focus on the Self-test summary (Enter would toggle it while typing)
  $('selftest').addEventListener('toggle', () => {
    const a = document.activeElement;
    if (a && a.tagName === 'SUMMARY') a.blur();
  });
  keyboardView.render($('kb'), s.digit6Finger);
  handsView.render($('handL'), $('handR'));
  renderLegend();
  selfTestView.render($('selftest'), $('selftestList'), tests.run());
  input.on(msg => {
    if (msg.type === 'down') return handleDown(msg.ev);
    if (msg.type === 'up') { keyboardView.release(msg.code); updateCaps(msg.caps); return; }
    if (msg.type === 'reset') {
      keyboardView.releaseAll();
      if (msg.reason === 'blur') showOverlay('Click or press any key to resume.');
    }
  });
  input.attach();
  $('focusOverlay').addEventListener('click', hideOverlay);
  startExercise(0);
  if (!document.hasFocus()) showOverlay('Click or press any key to start.');
  checkLayoutMap();
}

KW.app = Object.freeze({ init });
})();
