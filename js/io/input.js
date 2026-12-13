// ===== MODULE: input =====
// Purpose:    the ONE keyboard listener; normalizes events (repeat, IME, dead keys, Caps Lock, Shift side)
// Public API: input.normalize(e, heldSet, now) -> NormalizedKey (pure; used by attach() and tests)
//               { kind: 'char'|'backspace'|'enter'|'escape'|'tab'|'modifier'|'dead'|'compose'|'other',
//                 code, key, char, repeat, shiftSide: 'left'|'right'|'both'|null, caps, mods, t }
//             input.attach()  installs the document keydown/keyup listeners (call once)
//             input.on(fn)    subscribe: fn({type:'down', ev}) | fn({type:'up', code, key, caps}) | fn({type:'reset', reason})
// Depends on: none
// Spec:       HANDOFF §7.3 (keyboard handling rules)
(() => {
'use strict';

const held = new Set();
const subs = [];
const MODIFIERS = new Set(['Shift', 'Control', 'Alt', 'Meta', 'CapsLock', 'AltGraph', 'Fn', 'OS']);
const PREVENT = new Set(['Space', 'Quote', 'Slash', 'Backspace', 'Tab']);   // §7.3

function normalize(e, heldSet, now) {
  const mods = { ctrl: !!e.ctrlKey, meta: !!e.metaKey, alt: !!e.altKey, shift: !!e.shiftKey };
  const caps = typeof e.getModifierState === 'function' ? e.getModifierState('CapsLock') : false;
  let kind;
  if (e.isComposing || e.key === 'Process' || e.keyCode === 229) kind = 'compose';
  else if (e.key === 'Dead') kind = 'dead';
  else if (MODIFIERS.has(e.key)) kind = 'modifier';
  else if (e.key === 'Backspace') kind = 'backspace';
  else if (e.key === 'Enter') kind = 'enter';
  else if (e.key === 'Escape') kind = 'escape';
  else if (e.key === 'Tab') kind = 'tab';
  else if (typeof e.key === 'string' && e.key.length === 1 && !mods.ctrl && !mods.meta && !mods.alt) kind = 'char';
  else kind = 'other';
  const hl = heldSet.has('ShiftLeft'), hr = heldSet.has('ShiftRight');
  const shiftSide = hl && hr ? 'both' : hl ? 'left' : hr ? 'right' : null;
  return { kind, code: e.code || '', key: e.key, char: kind === 'char' ? e.key : null,
    repeat: !!e.repeat, shiftSide, caps, mods, t: now };
}

function emit(msg) { for (const fn of subs) fn(msg); }
function isFormControl(el) { return !!el && /^(INPUT|SELECT|TEXTAREA|BUTTON)$/.test(el.tagName); }
function reset(reason) { held.clear(); emit({ type: 'reset', reason }); }

function attach() {
  document.addEventListener('keydown', e => {
    const inControl = isFormControl(e.target);
    if (!inControl && PREVENT.has(e.code)) e.preventDefault();
    const ev = normalize(e, held, performance.now());   // Shift side read BEFORE adding this key
    ev.inControl = inControl;
    if (ev.kind !== 'compose' && e.code) held.add(e.code);
    emit({ type: 'down', ev });
  });
  document.addEventListener('keyup', e => {
    held.delete(e.code);
    const caps = typeof e.getModifierState === 'function' ? e.getModifierState('CapsLock') : undefined;
    emit({ type: 'up', code: e.code, key: e.key, caps });
    // macOS: while Cmd is held, other keys' keyup never fires. Clear everything on Meta release.
    if (e.key === 'Meta') reset('meta');
  });
  window.addEventListener('blur', () => reset('blur'));
  document.addEventListener('visibilitychange', () => { if (document.hidden) reset('blur'); });
}

function on(fn) { subs.push(fn); }

KW.input = Object.freeze({ normalize, attach, on });
})();
