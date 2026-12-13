// ===== MODULE: tests =====
// Purpose:    tiny in-browser test registry + shared helpers used by tests/*.test.js
// Public API: tests.add(group, name, fn)  fn returns true on pass, or a string describing the failure
//             tests.run()        -> [{group, name, pass, detail}]  in registration (= script) order
//             tests.near(a, b)   -> bool  |a - b| < 1e-6
//             tests.EV(ch, t)    -> synthetic NormalizedKey for a printable char
//             tests.drive(text, keys) -> {eng, res}  Practice engine fed keys 100 ms apart;
//                                 a key is a char string or a partial NormalizedKey object
// Depends on: layout, typingEngine
// Spec:       HANDOFF §12.1; AGENTS.md "Tests"
(() => {
'use strict';
const { layout, typingEngine } = KW;

const registry = [];

function add(group, name, fn) { registry.push({ group: String(group), name: String(name), fn }); }

function run() {
  return registry.map(({ group, name, fn }) => {
    try { const r = fn(); return { group, name, pass: r === true, detail: r === true ? '' : String(r) }; }
    catch (e) { return { group, name, pass: false, detail: 'threw: ' + (e && e.message) }; }
  });
}

const near = (a, b) => Math.abs(a - b) < 1e-6;

const EV = (ch, t) => ({ kind: 'char', char: ch, key: ch, code: (layout.keyForChar(ch) || {}).code || '',
  repeat: false, shiftSide: null, t });

function drive(text, keys) {
  const eng = typingEngine.create(text);
  let T = 1000;
  const res = keys.map(k => eng.handle(typeof k === 'string' ? EV(k, T += 100) : Object.assign(EV(k.char || '', T += 100), k)));
  return { eng, res };
}

KW.tests = Object.freeze({ add, run, near, EV, drive });
})();
