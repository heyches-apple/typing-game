// ===== MODULE: layout =====
// Purpose:    key geometry, finger map, char→key lookup (US QWERTY)
// Public API: layout.FINGERS                   FingerId -> {name, type, hand}
//             layout.ROWS                      key geometry, spacers marked {spacer:true}
//             layout.keyByCode(code)           -> key | undefined
//             layout.allKeys()                 -> key[]
//             layout.fingerFor(code, digit6)   -> FingerId | null
//             layout.keyForChar(ch, digit6)    -> {code, shift, shiftCode, finger} | null
//             layout.shiftName(code)           -> 'Left Shift' | 'Right Shift'
// Depends on: none
// Spec:       HANDOFF §3.7 (finger map, opposite-hand Shift), §7.3, D4 (digit 6)
(() => {
'use strict';

const FINGERS = Object.freeze({
  LP: { name: 'Left pinky',   type: 'pinky',  hand: 'L' },
  LR: { name: 'Left ring',    type: 'ring',   hand: 'L' },
  LM: { name: 'Left middle',  type: 'middle', hand: 'L' },
  LI: { name: 'Left index',   type: 'index',  hand: 'L' },
  RI: { name: 'Right index',  type: 'index',  hand: 'R' },
  RM: { name: 'Right middle', type: 'middle', hand: 'R' },
  RR: { name: 'Right ring',   type: 'ring',   hand: 'R' },
  RP: { name: 'Right pinky',  type: 'pinky',  hand: 'R' },
  TH: { name: 'Thumb',        type: 'thumb',  hand: null }
});

// K(code, base, shift, finger, width, label)
const K = (code, base, shift, finger, w = 1, label = null) => ({ code, base, shift, finger, w, label });
const L = (ch, finger) => K('Key' + ch.toUpperCase(), ch, ch.toUpperCase(), finger);

const ROWS = [
  [K('Backquote','`','~','LP'), K('Digit1','1','!','LP'), K('Digit2','2','@','LR'), K('Digit3','3','#','LM'),
   K('Digit4','4','$','LI'), K('Digit5','5','%','LI'), K('Digit6','6','^','RI'), K('Digit7','7','&','RI'),
   K('Digit8','8','*','RM'), K('Digit9','9','(','RR'), K('Digit0','0',')','RP'), K('Minus','-','_','RP'),
   K('Equal','=','+','RP'), K('Backspace',null,null,'RP',2,'⌫ Backspace')],
  [K('Tab',null,null,'LP',1.5,'Tab ⇥'), L('q','LP'), L('w','LR'), L('e','LM'), L('r','LI'), L('t','LI'),
   L('y','RI'), L('u','RI'), L('i','RM'), L('o','RR'), L('p','RP'),
   K('BracketLeft','[','{','RP'), K('BracketRight',']','}','RP'), K('Backslash','\\','|','RP',1.5)],
  [K('CapsLock',null,null,'LP',1.75,'Caps'), L('a','LP'), L('s','LR'), L('d','LM'), L('f','LI'), L('g','LI'),
   L('h','RI'), L('j','RI'), L('k','RM'), L('l','RR'),
   K('Semicolon',';',':','RP'), K('Quote',"'",'"','RP'), K('Enter',null,null,'RP',2.25,'Enter ⏎')],
  [K('ShiftLeft',null,null,'LP',2.25,'⇧ Shift'), L('z','LP'), L('x','LR'), L('c','LM'), L('v','LI'), L('b','LI'),
   L('n','RI'), L('m','RI'), K('Comma',',','<','RM'), K('Period','.','>','RR'), K('Slash','/','?','RP'),
   K('ShiftRight',null,null,'RP',2.75,'Shift ⇧')],
  [{ spacer: true, w: 4.25 }, K('Space',' ',null,'TH',6.25,'Space')]
];

const BY_CODE = new Map();
const CHAR_MAP = new Map();
for (const row of ROWS) for (const k of row) {
  if (k.spacer) continue;
  BY_CODE.set(k.code, k);
  if (k.base != null) CHAR_MAP.set(k.base, { code: k.code, shift: false });
  if (k.shift != null) CHAR_MAP.set(k.shift, { code: k.code, shift: true });
}

function keyByCode(code) { return BY_CODE.get(code); }
function allKeys() { return [...BY_CODE.values()]; }

function fingerFor(code, digit6 = 'RI') {
  if (code === 'Digit6') return digit6 === 'LI' ? 'LI' : 'RI';   // D4
  const k = BY_CODE.get(code);
  return k ? k.finger : null;
}

function keyForChar(ch, digit6 = 'RI') {
  const m = CHAR_MAP.get(ch);
  if (!m) return null;
  const finger = fingerFor(m.code, digit6);
  const hand = FINGERS[finger].hand;
  // §3.7 opposite-hand Shift technique
  const shiftCode = m.shift ? (hand === 'L' ? 'ShiftRight' : 'ShiftLeft') : null;
  return { code: m.code, shift: m.shift, shiftCode, finger };
}

function shiftName(code) { return code === 'ShiftLeft' ? 'Left Shift' : 'Right Shift'; }

KW.layout = Object.freeze({ FINGERS, ROWS, keyByCode, allKeys, fingerFor, keyForChar, shiftName });
})();
