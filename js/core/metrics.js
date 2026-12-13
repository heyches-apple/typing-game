// ===== MODULE: metrics =====
// Purpose:    pure learning metrics, following the HANDOFF §2 definitions (no DOM)
// Public API: metrics.accuracy(events)               -> 0..1 | null  first-try accuracy over distinct positions attempted
//             metrics.errorPositions(events)         -> Set<pos>     positions whose FIRST attempt was wrong
//             metrics.activeMs(dts[], capMs?)        -> ms           each gap capped (default 2.0 s)
//             metrics.grossWpm(chars, activeMs)      -> (chars / 5) / active minutes
//             metrics.netWpm(gross, uncorrected, ms) -> gross - uncorrected / active minutes, never below 0
//             metrics.consistency(gaps[], capMs?)    -> clamp(1 - CV, 0, 1) | null (too few gaps)
//             metrics.cleanWords(chars[], errorSet)  -> {clean, total}
//             metrics.lineResult(chars[], events[], completedChars, uncorrected = 0) ->
//               {accuracy, positions, firstTryCorrect, grossWpm, netWpm, consistency, activeMs, rawMs, cleanWords, totalWords}
// Depends on: CONFIG
// Spec:       HANDOFF §2 (accuracy, WPM, active time, consistency, clean word)
(() => {
'use strict';
const { CONFIG } = KW;

const M = CONFIG.metrics;
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const capGap = (d, cap) => Math.min(Math.max(0, Number(d) || 0), cap);

function firstAttempts(events) {
  const first = new Map();
  for (const e of events) if (typeof e.pos === 'number' && !first.has(e.pos)) first.set(e.pos, e.typed === e.expected);
  return first;
}

function accuracy(events) {
  const first = firstAttempts(events);
  if (!first.size) return null;
  let ok = 0; for (const v of first.values()) if (v) ok++;
  return ok / first.size;
}

function errorPositions(events) {
  const out = new Set();
  for (const [p, ok] of firstAttempts(events)) if (!ok) out.add(p);
  return out;
}

function activeMs(dts, cap = M.gapCapMs) { return dts.reduce((a, d) => a + capGap(d, cap), 0); }
function grossWpm(chars, ms) { return ms > 0 ? (chars / 5) / (ms / 60000) : 0; }
function netWpm(gross, uncorrected, ms) { return ms > 0 ? Math.max(0, gross - uncorrected / (ms / 60000)) : 0; }

function consistency(gaps, cap = M.gapCapMs) {
  const g = gaps.map(d => capGap(d, cap));
  if (g.length < M.minGapsForConsistency) return null;
  const mean = g.reduce((a, b) => a + b, 0) / g.length;
  if (mean <= 0) return null;
  const sd = Math.sqrt(g.reduce((a, b) => a + (b - mean) ** 2, 0) / g.length);
  return clamp(1 - sd / mean, 0, 1);
}

function cleanWords(chars, errSet) {
  let clean = 0, total = 0, inWord = false, bad = false;
  for (let i = 0; i <= chars.length; i++) {
    const sp = i === chars.length || chars[i] === ' ';
    if (sp) { if (inWord) { total++; if (!bad) clean++; } inWord = false; bad = false; }
    else { inWord = true; if (errSet.has(i)) bad = true; }
  }
  return { clean, total };
}

function lineResult(chars, events, completed, uncorrected = 0) {
  const ms = activeMs(events.map(e => e.dtMs));
  const gross = grossWpm(completed, ms);
  const first = firstAttempts(events);
  let ftc = 0; for (const v of first.values()) if (v) ftc++;
  const cw = cleanWords(chars, errorPositions(events));
  return {
    accuracy: first.size ? ftc / first.size : null, positions: first.size, firstTryCorrect: ftc,
    grossWpm: gross, netWpm: netWpm(gross, uncorrected, ms),
    consistency: consistency(events.slice(1).map(e => e.dtMs)),   // first keystroke has no gap
    activeMs: ms, rawMs: events.length ? events[events.length - 1].t - events[0].t : 0,
    cleanWords: cw.clean, totalWords: cw.total
  };
}

KW.metrics = Object.freeze({ accuracy, errorPositions, activeMs, grossWpm, netWpm, consistency, cleanWords, lineResult });
})();
