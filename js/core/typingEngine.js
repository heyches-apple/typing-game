// ===== MODULE: typingEngine =====
// Purpose:    exercise state machine. Practice mode = block-and-show (D2): a wrong key is NOT inserted;
//             the position is marked as a first-try error (it stays an error even after correction);
//             the correct key must be pressed. Flow mode arrives in M9.
// Public API: typingEngine.create(text, {mode:'practice', digit6, assistance, keyboardVisible}) -> engine
//               engine.handle(NormalizedKey) -> {type:'correct'|'done'|'error'|'ignored', ...}
//               engine.state()        -> {text, chars, pos, done, errorPositions:Set, typedAt:Map}
//               engine.expectedInfo() -> {char, code, shift, shiftCode, finger} | null
//               engine.summary()      -> {length, firstTryCorrect, firstTryErrors, techniqueNotes, keystrokes, rawMs}
//               engine.events()       -> KeystrokeEvent[] (§8, plus pos)
//               engine.setOptions({digit6})
//               engine.mode
// Depends on: layout
// Spec:       HANDOFF §3.4 (feedback, D2), §3.7 (Shift technique notes), §4.1, §8 KeystrokeEvent
(() => {
'use strict';
const { layout } = KW;

const NONE = { code: null, shift: false, shiftCode: null, finger: null };

function create(text, options = {}) {
  const opts = Object.assign({ mode: 'practice', digit6: 'RI', assistance: 1, keyboardVisible: true }, options);
  if (opts.mode !== 'practice') throw new Error('Only Practice mode exists so far (Flow arrives in M9)');
  const chars = [...String(text)];
  if (!chars.length) throw new Error('Empty exercise');
  let pos = 0, done = false, startT = null, lastT = null;
  const errorPositions = new Set();
  const typedAt = new Map();
  const events = [];
  const notes = [];
  const IGN = reason => ({ type: 'ignored', reason });

  function handle(ev) {
    if (done) return IGN('done');
    if (!ev || ev.repeat) return IGN('repeat');
    if (ev.kind === 'backspace') return IGN('backspace');
    if (ev.kind !== 'char' || typeof ev.char !== 'string') return IGN(ev.kind || 'unknown');
    // Time is passed in (core stays pure). input always sets ev.t; fall back to the previous key's time.
    const t = typeof ev.t === 'number' ? ev.t : (lastT === null ? 0 : lastT);
    if (startT === null) { startT = t; lastT = t; }
    const dtMs = Math.max(0, t - lastT);
    lastT = t;
    const i = pos, expected = chars[i];
    const exp = layout.keyForChar(expected, opts.digit6) || NONE;
    const ok = ev.char === expected;
    const firstTry = ok && !errorPositions.has(i);
    events.push({ expected, typed: ev.char, code: ev.code || '', firstTry, dtMs, finger: exp.finger,
      assistance: opts.assistance, keyboardVisible: opts.keyboardVisible, t, pos: i });
    if (!ok) {
      errorPositions.add(i);
      typedAt.set(i, ev.char);
      return { type: 'error', pos: i, expected, typed: ev.char, code: ev.code, expectedCode: exp.code };
    }
    // §3.7 wrong-side Shift = technique note, never an accuracy error
    let note = null;
    if (exp.shift && (ev.shiftSide === 'left' || ev.shiftSide === 'right')) {
      const want = exp.shiftCode === 'ShiftLeft' ? 'left' : 'right';
      if (ev.shiftSide !== want) { note = { pos: i, expected, used: ev.shiftSide, want: exp.shiftCode }; notes.push(note); }
    }
    pos++;
    const wordDone = expected !== ' ' && (pos === chars.length || chars[pos] === ' ');
    if (pos === chars.length) done = true;
    return { type: done ? 'done' : 'correct', pos: i, expected, code: ev.code, firstTry, note, wordDone,
      summary: done ? summary() : null };
  }

  function summary() {
    return { length: chars.length, firstTryCorrect: chars.length - errorPositions.size,
      firstTryErrors: errorPositions.size, techniqueNotes: notes.length, keystrokes: events.length,
      rawMs: startT === null ? 0 : lastT - startT };
  }

  function state() {
    return { text: String(text), chars, pos, done, errorPositions: new Set(errorPositions), typedAt: new Map(typedAt) };
  }

  function expectedInfo() {
    if (done) return null;
    const ch = chars[pos];
    return Object.assign({ char: ch }, layout.keyForChar(ch, opts.digit6) || NONE);
  }

  function setOptions(o) { if (o && (o.digit6 === 'LI' || o.digit6 === 'RI')) opts.digit6 = o.digit6; }

  return { handle, state, expectedInfo, summary, events: () => events.slice(), setOptions, mode: opts.mode };
}

KW.typingEngine = Object.freeze({ create });
})();
