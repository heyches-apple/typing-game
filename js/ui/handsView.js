// ===== MODULE: handsView =====
// Purpose:    SVG hand diagram; highlights the finger for the next key (and the Shift finger)
// Public API: handsView.PARTS  ['LP','LR','LM','LI','THL','THR','RI','RM','RR','RP']
//             handsView.targetsFor(fingerId) -> part ids (TH -> both thumbs)
//             handsView.render(leftEl, rightEl)
//             handsView.setActive(finger, shiftFinger)  solid outline + ▼ = key finger, dashed + ▼ = Shift finger
// Depends on: layout
// Spec:       HANDOFF §3.5 (Level 1 always for now; Levels 2/3 in M9), §3.7, §3.9
(() => {
'use strict';
const { layout } = KW;

const W = 130, H = 150;
// Left-hand geometry in viewBox units; the right hand is mirrored.
const LEFT = [
  { part: 'LP', x: 8,  y: 52, w: 19, h: 50 },
  { part: 'LR', x: 30, y: 30, w: 20, h: 72 },
  { part: 'LM', x: 53, y: 20, w: 20, h: 82 },
  { part: 'LI', x: 76, y: 30, w: 20, h: 72 }
];
const PALM = { x: 6, y: 84, w: 92, h: 54 };
const THUMB = { bx: 90, by: 136, w: 19, h: 46, angle: 50 };
const MIRROR = { LP: 'RP', LR: 'RR', LM: 'RM', LI: 'RI' };
const PARTS = Object.freeze(['LP', 'LR', 'LM', 'LI', 'THL', 'THR', 'RI', 'RM', 'RR', 'RP']);
const els = new Map();
let cur = { finger: null, shift: null };

function targetsFor(f) {
  if (!f) return [];
  if (f === 'TH') return ['THL', 'THR'];
  return PARTS.includes(f) ? [f] : [];
}

function tint(part) {
  const type = part.startsWith('TH') ? 'thumb' : layout.FINGERS[part].type;
  return `fill:var(--f-${type})`;
}

function handSvg(side) {
  const mx = (x, w) => side === 'L' ? x : W - x - w;
  let s = `<svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg">`;
  for (const f of LEFT) {
    const part = side === 'L' ? f.part : MIRROR[f.part];
    const x = mx(f.x, f.w), cx = x + f.w / 2;
    s += `<g class="fg" data-part="${part}">` +
      `<path class="mk" d="M${cx - 6} ${f.y - 13} h12 l-6 9z"/>` +
      `<rect class="shape" style="${tint(part)}" x="${x}" y="${f.y}" width="${f.w}" height="${f.h}" rx="${f.w / 2}"/>` +
      `<text x="${cx}" y="${f.y + 15}">${part}</text></g>`;
  }
  const px = mx(PALM.x, PALM.w);
  s += `<rect class="palm" x="${px}" y="${PALM.y}" width="${PALM.w}" height="${PALM.h}" rx="20"/>`;
  s += `<text class="palm-label" x="${px + PALM.w / 2}" y="${PALM.y + PALM.h / 2 + 8}">${side === 'L' ? 'LEFT' : 'RIGHT'}</text>`;
  const part = side === 'L' ? 'THL' : 'THR';
  const bx = side === 'L' ? THUMB.bx : W - THUMB.bx;
  const a = side === 'L' ? THUMB.angle : -THUMB.angle;
  const rad = a * Math.PI / 180, r = THUMB.h - 13;
  const tx = bx + Math.sin(rad) * r, ty = THUMB.by - Math.cos(rad) * r + 3;
  s += `<g class="fg" data-part="${part}">` +
    `<rect class="shape" style="${tint(part)}" x="${bx - THUMB.w / 2}" y="${THUMB.by - THUMB.h}" width="${THUMB.w}" height="${THUMB.h}" rx="${THUMB.w / 2}" transform="rotate(${a} ${bx} ${THUMB.by})"/>` +
    `<text x="${tx.toFixed(1)}" y="${ty.toFixed(1)}">TH</text></g>`;
  return s + '</svg>';
}

function render(leftEl, rightEl) {
  els.clear();
  leftEl.innerHTML = handSvg('L');
  rightEl.innerHTML = handSvg('R');
  for (const root of [leftEl, rightEl])
    for (const g of root.querySelectorAll('[data-part]')) els.set(g.dataset.part, g);
  setActive(cur.finger, cur.shift);
}

function setActive(finger, shiftFinger) {
  for (const g of els.values()) g.classList.remove('on', 'shift');
  cur = { finger: finger || null, shift: shiftFinger || null };
  for (const p of targetsFor(cur.shift)) { const g = els.get(p); if (g) g.classList.add('shift'); }
  for (const p of targetsFor(cur.finger)) { const g = els.get(p); if (g) { g.classList.remove('shift'); g.classList.add('on'); } }
}

KW.handsView = Object.freeze({ PARTS, targetsFor, render, setActive });
})();
