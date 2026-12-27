// Blocky characters. Every limb is one merged mesh with vertex colours, animated in code.
import * as THREE from 'three';
import { pushBox, surface, guess, TX } from './toy.js';
const c = new THREE.Color();
export function boxes(list, round = true) { // [w,h,d, x,y,z, colour]
  const o = { p: [], n: [], k: [], ix: [], t: [] }; for (const [w, h, d, x, y, z, hex, tx, rd] of list) pushBox(o, w, h, d, x, y, z, c.setHex(hex), tx ?? guess(hex), rd ?? round);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(o.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(o.n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(o.k, 3)); g.setAttribute('aT', new THREE.Float32BufferAttribute(o.t, 1)); g.setIndex(o.ix); return g;
}
export const mat = surface();
export { surface } from './toy.js';
export const glowMat = new THREE.MeshBasicMaterial({ vertexColors: true }); glowMat.color.setScalar(1.45);
export const prop = (list, glow) => { const m = new THREE.Mesh(boxes(list), glow ? glowMat : mat); m.castShadow = m.receiveShadow = !glow; return m; };

const blobGeo = new THREE.CircleGeometry(.5, 12).rotateX(-Math.PI / 2), blobMat = new THREE.MeshBasicMaterial({ color: 0, transparent: true, opacity: .28, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
export const blob = s => { const m = new THREE.Mesh(blobGeo, blobMat); m.scale.setScalar(s); m.renderOrder = 1; return m; };

export const LOOKS = {
  rudra: { skin: 0x9c6544, shirt: 0x9c6544, pants: 0x2d2f63, hair: 0x1d1720, beard: 1, sash: 0xff9331, topknot: 1, band: 0xffc933, belt: 0xffc933 },
  explorer: { skin: 0xc98d62, shirt: 0xe9dcc0, pants: 0x6d5a41, hair: 0x3b2616, hat: 0x8a5a35, strap: 0x6b3f22 },
  racer: { skin: 0xd9a27a, shirt: 0xe04848, pants: 0x26262e, helmet: 0xfafafa, visor: 0x26262e },
  rookie: { skin: 0xf2c79b, shirt: 0x19b8a8, pants: 0x34406b, hair: 0x5b3420 },
  ninja: { skin: 0xd9a27a, shirt: 0x26262e, pants: 0x26262e, hair: 0x26262e, mask: 0x26262e, sash: 0xe04848 },
  royal: { skin: 0xb87952, shirt: 0x8d5be0, pants: 0xfafafa, hair: 0x1d1720, crown: 0xffc933, belt: 0xffc933 },
  robot: { tx: { skin: TX.metal, shirt: TX.metal, pants: TX.metal }, skin: 0xc4ccd8, shirt: 0x8f9bb0, pants: 0x59647a, eye: 0x5df0e0, antenna: 1 },
  astronaut: { skin: 0xd9a27a, shirt: 0xf2f4fa, pants: 0xf2f4fa, helmet: 0xf2f4fa, visor: 0xff9331, belt: 0x3f6fe0 },
  dino: { tx: { skin: TX.scales, pants: TX.scales }, skin: 0x5fbf5a, shirt: 0x5fbf5a, pants: 0x4aa048, spikes: 0xffd84a },
  frost: { foe: 1, tx: { skin: TX.ice, shirt: TX.stone, pants: TX.stone }, skin: 0x8fb6cf, shirt: 0x4b6c86, pants: 0x33465c, eye: 0x9ff4ff, horns: 0xdfefff },
  ember: { foe: 1, tx: { skin: TX.crust, shirt: TX.crust }, skin: 0x7a4038, shirt: 0x38242a, pants: 0x2a1c22, eye: 0xffa030, horns: 0xff6a1a },
  shade: { foe: 1, tx: { skin: TX.scales }, skin: 0x5b4a86, shirt: 0x2a2140, pants: 0x1c1730, eye: 0xe080ff, horns: 0xb77bff },
};
// Painted faces: open, blinking, happy and hurt, four frames side by side
const faces = {};
function faceFor(L) {
  const key = [L.eye || 0, L.beard || 0, L.mask || 0, L.skin].join(); if (faces[key]) return faces[key]; const W = 256, c = document.createElement('canvas'); c.width = W * 4; c.height = W; const x = c.getContext('2d'), hex = v => '#' + v.toString(16).padStart(6, '0'), el = (a, b, r, q, f) => { x.fillStyle = f; x.beginPath(); x.ellipse(a, b, r, q, 0, 0, 7); x.fill(); };
  const iris = { 0x9c6544: '#7a4a12', 0xf2c79b: '#1f8fd0', 0xc98d62: '#3f8a3a', 0xb87952: '#7b3fd0' }[L.skin] || '#3a78c8', robot = L.eye && !L.foe;
  for (let f = 0; f < 4; f++) { x.save(); x.translate(f * W, 0); for (const s of [-1, 1]) { const X = 128 + s * 58, Y = 112;
    if (L.foe || robot) { const g = hex(L.eye); if (f === 1) { x.fillStyle = g; x.fillRect(X - 26, Y - 4, 52, 8); } else if (robot) { x.fillStyle = '#17203c'; x.beginPath(); x.roundRect(X - 38, Y - 42, 76, 84, 22); x.fill(); el(X, Y, 20, f === 2 ? 14 : 26, g); el(X - 7, Y - 9, 6, 7, '#fff'); } else { x.fillStyle = g; x.beginPath(); x.moveTo(X - s * 34, Y - 6); x.lineTo(X + s * 36, Y - 34); x.lineTo(X + s * 32, Y + 22); x.lineTo(X - s * 22, Y + 24); x.fill(); el(X, Y + 4, 7, 12, '#fff'); } continue; }
    x.lineCap = 'round'; x.lineWidth = 11; x.strokeStyle = '#2a1714'; if (f === 1) { x.beginPath(); x.arc(X, Y - 14, 30, .5, 2.64); x.stroke(); } else if (f === 2) { x.beginPath(); x.arc(X, Y + 22, 30, 3.6, 5.8); x.stroke(); } else if (f === 3) { x.beginPath(); x.moveTo(X - s * -22, Y - 20); x.lineTo(X + s * -18, Y); x.lineTo(X + s * 22, Y + 20); x.stroke(); }
    else { el(X, Y, 33, 43, '#2a1714'); el(X, Y + 1, 29, 39, '#fff'); el(X - s * 4, Y + 5, 21, 29, iris); el(X - s * 4, Y + 8, 12, 17, '#140c10'); el(X - s * 4, Y + 22, 13, 8, 'rgba(255,255,255,.28)'); el(X - s * 4 - 8, Y - 8, 8, 10, '#fff'); el(X - s * 4 + 8, Y + 14, 4, 5, '#fff'); }
    x.lineWidth = 12; x.strokeStyle = L.hair ? hex(L.hair) : '#3a2418'; x.beginPath(); x.moveTo(X - 26, Y - (f === 3 ? 48 + s * 12 : 58 - s * 0)); x.quadraticCurveTo(X, Y - 74, X + 26, Y - (f === 3 ? 48 - s * 12 : 58)); x.stroke(); if (!L.mask && !L.beard) { x.globalAlpha = .33; el(X + s * 20, 176, 22, 13, '#ff6a6a'); x.globalAlpha = 1; } }
    if (!L.mask && !L.foe) { const Y = L.beard ? 200 : 190; x.strokeStyle = '#6b2620'; x.fillStyle = '#7c1f26'; x.lineWidth = 8; x.beginPath(); if (f === 2) { x.arc(128, Y - 10, 30, 0, 3.1416); x.closePath(); x.fill(); el(128, Y + 10, 14, 8, '#ff8a90'); } else if (f === 3) { el(128, Y, 13, 16, '#7c1f26'); } else { x.arc(128, Y - 26, 32, .7, 2.44); x.stroke(); } } else if (L.foe) { x.strokeStyle = hex(L.eye); x.lineWidth = 7; x.beginPath(); for (let i = 0; i <= 6; i++) x.lineTo(74 + i * 18, 196 + (i % 2 ? 12 : 0)); x.stroke(); }
    x.restore(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return faces[key] = t;
}
const faceGeo = new THREE.PlaneGeometry(.5, .5);
export class Avatar {
  constructor(look = LOOKS.rookie, scale = 1) {
    const L = typeof look === 'string' ? LOOKS[look] : look, S = L.skin; this.look = L;
    this.group = new THREE.Group(); this.body = new THREE.Group(); this.group.add(this.body); this.group.scale.setScalar(scale);
    this.mat = surface(); this.sq = 1; this.sv = 0; this.t = Math.random() * 9; this.phase = 0; this.act = null; this.flash = 0; this.parts = {};
    const torso = [[.66, .68, .36, 0, 1.1, 0, L.shirt], [.6, .12, .34, 0, .74, 0, L.belt || L.pants]];
    if (L.sash) torso.push([.2, .76, .4, -.1, 1.1, 0, L.sash], [.7, .14, .4, 0, .8, 0, L.sash]);
    if (L.strap) torso.push([.1, .7, .39, .14, 1.1, 0, L.strap], [.4, .44, .2, 0, 1.12, -.27, L.strap]);
    if (L.spikes) for (let i = 0; i < 3; i++) torso.push([.12, .16, .16, 0, .9 + i * .24, -.24, L.spikes]);
    if (L.belt) torso.push([.18, .16, .4, 0, .78, 0, 0xfff3dc]);
    this.add('torso', torso, 0, 0, 0);
    const head = [[.56, .54, .54, 0, .27, 0, S, undefined, .4]];
    if (L.hair && !L.hat) head.push([.58, .14, .54, 0, .53, 0, L.hair], [.58, .36, .12, 0, .38, -.24, L.hair]);
    if (L.beard) head.push([.56, .16, .1, 0, .06, .24, L.hair], [.3, .12, .08, 0, -.05, .25, L.hair], [.4, .1, .06, 0, .13, .27, L.hair]);
    if (L.topknot) head.push([.2, .2, .2, 0, .68, -.08, L.hair], [.22, .05, .22, 0, .6, -.08, L.band]);
    if (L.hat) head.push([.84, .07, .8, 0, .5, 0, L.hat], [.5, .2, .46, 0, .62, 0, L.hat], [.52, .06, .48, 0, .56, 0, 0x3b2616], [.56, .2, .1, 0, .36, -.24, L.hair]);
    if (L.helmet) head.push([.64, .34, .62, 0, .47, -.01, L.helmet], [.64, .34, .3, 0, .2, -.18, L.helmet], [.62, .1, .1, 0, .47, .29, L.visor]);
    if (L.mask) head.push([.56, .2, .52, 0, .1, .01, L.mask], [.57, .06, .53, 0, .44, 0, 0xe04848]);
    if (L.crown) head.push([.5, .1, .46, 0, .62, 0, L.crown], [.1, .16, .1, -.18, .72, .16, L.crown], [.1, .16, .1, .18, .72, .16, L.crown], [.1, .2, .1, 0, .74, .18, L.crown]);
    if (L.antenna) head.push([.05, .22, .05, 0, .62, 0, 0x59647a], [.12, .12, .12, 0, .76, 0, 0xe04848]);
    if (L.horns) head.push([.12, .3, .12, -.27, .6, 0, L.horns], [.12, .3, .12, .27, .6, 0, L.horns], [.1, .16, .1, -.34, .8, 0, L.horns], [.1, .16, .1, .34, .8, 0, L.horns]);
    if (L.spikes) head.push([.12, .14, .14, 0, .58, .06, L.spikes], [.12, .14, .14, 0, .56, -.16, L.spikes], [.4, .18, .16, 0, .14, .3, S]);
    this.add('head', head, 0, 1.45, 0);
    const arm = [[.23, .34, .25, 0, -.12, 0, L.shirt]], fore = [[.215, .24, .235, 0, -.08, 0, L.shirt], [.24, .2, .26, 0, -.27, 0, S], [.1, .12, .1, .1, -.24, .1, S]]; if (L.band) { arm.push([.26, .08, .28, 0, -.1, 0, L.band]); fore.push([.25, .12, .27, 0, -.08, 0, L.band]); }
    for (const [n, x] of [['armL', .45], ['armR', -.45]]) { this.add(n, arm, x, 1.38, 0); this.add(n + '2', fore, 0, -.28, 0, this.parts[n]); }
    const shoe = L.shoe || (L.band ? 0x6b3f22 : 0x3a3140), leg = [[.29, .36, .31, 0, -.14, 0, L.pants]], shin = [[.27, .3, .29, 0, -.1, 0, L.pants], [.31, .15, .42, 0, -.33, .05, shoe], [.32, .05, .44, 0, -.4, .05, 0xf4f1e8]];
    for (const [n, x] of [['legL', .17], ['legR', -.17]]) { this.add(n, leg, x, .7, 0); this.add(n + '2', shin, 0, -.3, 0, this.parts[n]); }
    this.fm = new (L.foe || (L.eye && !L.foe) ? THREE.MeshBasicMaterial : THREE.MeshLambertMaterial)({ map: faceFor(L).clone(), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1 }); this.fm.map.repeat.x = .25; if (L.foe) this.fm.color.setScalar(1.8); this.face = new THREE.Mesh(faceGeo, this.fm); this.face.position.set(0, .26, L.beard ? .285 : .278); this.parts.head.add(this.face); this.blink = 1 + Math.random() * 3;
    const P = this.parts; P.head.scale.setScalar(1.12); P.head.position.y = 1.2; P.torso.scale.set(1.12, .9, 1.02); P.torso.position.y = -.09; for (const l of [P.legL, P.legR]) { l.scale.set(1.18, .86, 1.1); l.position.y = .6; } for (const l of [P.armL, P.armR]) { l.scale.set(1.12, .98, 1.1); l.position.y = 1.15; l.position.x *= 1.13; }
    this.hand = new THREE.Group(); this.hand.position.set(0, -.3, .1); this.parts.armR2.add(this.hand);
    this.shadow = blob(1.1); this.shadow.position.y = .03; this.group.add(this.shadow);
  }
  add(n, l, x, y, z, to = this.body) { const L = this.look, t = L.tx || {}, M = new Map([[L.hair, TX.hair], [L.hat, TX.fabric], [L.pants, t.pants ?? TX.fabric], [L.shirt, t.shirt ?? TX.fabric], [L.sash, TX.fabric], [L.skin, t.skin ?? TX.skin], [L.crown, TX.gold], [L.belt, TX.gold], [L.band, TX.gold], [L.horns, TX.marble], [L.helmet, TX.plain], [L.strap, TX.scales]]); const m = new THREE.Mesh(boxes(l.map(b => b[7] != null ? b : [...b.slice(0, 7), M.get(b[6]), b[8]])), this.mat); m.castShadow = true; m.position.set(x, y, z); this.parts[n] = m; to.add(m); }
  hold(mesh) { this.hand.clear(); if (mesh) this.hand.add(mesh); }
  play(name, dur = .4) { this.act = { name, t: 0, dur }; }
  update(dt, s = {}) {
    const { armL, armR, legL, legR, armL2, armR2, legL2, legR2, head, torso } = this.parts, v = s.speed || 0, B = this.body; this.t += dt; this.phase += dt * Math.min(v, 14) * 1.55;
    const a = Math.min(v / 6, 1), sw = Math.sin(this.phase) * .95 * a, br = Math.sin(this.t * 2.2) * .03;
    legL.rotation.set(sw, 0, 0); legR.rotation.set(-sw, 0, 0); armL.rotation.set(-sw * .9, 0, .08 + br); armR.rotation.set(sw * .9, 0, -.08 - br);
    this.sv += (1 - this.sq) * 260 * dt - this.sv * 15 * dt; this.sq = Math.max(.5, Math.min(1.5, this.sq + this.sv * dt)); B.scale.set(1 / Math.sqrt(this.sq), this.sq, 1 / Math.sqrt(this.sq));
    head.rotation.set(br, 0, Math.sin(this.phase) * .05 * a); torso.rotation.set(0, Math.sin(this.phase) * .2 * a, 0); B.rotation.set(a * .1 + Math.max(0, v - 8) * .035, 0, Math.sin(this.phase) * .035 * a); if (a < .1) { head.rotation.y = Math.sin(this.t * .7) * .35 * Math.max(0, Math.sin(this.t * .31)); }
    let eL = -.16 - a * 1.15, eR = eL, kL = .06 + a * 1.35 * Math.max(0, Math.sin(this.phase + .9)), kR = .06 + a * 1.35 * Math.max(0, -Math.sin(this.phase + .9)); B.position.set(0, Math.abs(Math.cos(this.phase)) * .07 * a, 0);
    if (s.ride) { legL.rotation.set(-1.35, 0, .25); legR.rotation.set(-1.35, 0, -.25); armL.rotation.x = armR.rotation.x = -1.15; B.rotation.x = s.lean || .15; kL = kR = 1.3; eL = eR = -.25; }
    else if (s.climb) { const q = Math.sin(this.t * 9) * .5; armL.rotation.x = -2.5 + q; armR.rotation.x = -2.5 - q; legL.rotation.x = -.5 - q; legR.rotation.x = -.5 + q; kL = .7 + q; kR = .7 - q; eL = eR = -.5; }
    else if (s.fly) { B.rotation.x = .25; legL.rotation.x = .3 + br; legR.rotation.x = .15 - br; armL.rotation.z = .5; armR.rotation.z = -.5; }
    else if (s.hover) { const q = Math.sin(this.t * 26) * .12; armL.rotation.set(0, 0, 1.5 + q); armR.rotation.set(0, 0, -1.5 - q); legL.rotation.set(.1, 0, .12); legR.rotation.set(.1, 0, -.12); kL = kR = .5; eL = eR = -.1; }
    else if (s.air) { armL.rotation.set(-.6, 0, .9); armR.rotation.set(-.6, 0, -.9); legL.rotation.x = -.9; legR.rotation.x = .3; kL = 1.2; kR = .7; eL = eR = -.7; }
    if (s.wave) { armR.rotation.set(0, 0, -2.6 + Math.sin(this.t * 8) * .3); }
    if (s.sit) { legL.rotation.set(-1.5, 0, .08); legR.rotation.set(-1.5, 0, -.08); kL = kR = 1.45; armL.rotation.set(-.5, 0, .1); armR.rotation.set(-.5, 0, -.1); eL = eR = -.5; B.position.y -= .28; B.rotation.set(0, 0, 0); }
    if (s.carry) { armL.rotation.set(-1.55, 0, -.1); armR.rotation.set(-1.55, 0, .1); eL = eR = -.25; }
    if (s.grind) { legL.rotation.set(-.5, 0, .3); legR.rotation.set(.35, 0, -.3); kL = .8; kR = .5; armL.rotation.set(0, 0, 1.4 + Math.sin(this.t * 7) * .2); armR.rotation.set(0, 0, -1.4 + Math.sin(this.t * 7) * .2); eL = eR = -.2; B.rotation.set(.12, .9, (s.tilt || 0)); }
    const A = this.act;
    if (A) { eL *= .3; eR *= .3;
      A.t += dt; const k = Math.min(A.t / A.dur, 1), e = 1 - (1 - k) ** 3, L = (x, y) => x + (y - x) * e;
      switch (A.name) {
        case 'slash1': armR.rotation.set(L(-2.7, .3), 0, L(-.9, .6)); B.rotation.y = L(-.7, .6); break;
        case 'slash2': armR.rotation.set(L(-1.2, -1.5), 0, L(1.4, -1.4)); B.rotation.y = L(.9, -.6); break;
        case 'spin': armR.rotation.set(-1.5, 0, -1); armL.rotation.set(-1.5, 0, 1); B.rotation.y = -e * Math.PI * 2; break;
        case 'slam': armR.rotation.x = armL.rotation.x = k < .45 ? -3 : L(-6, -.4); B.position.y += Math.sin(Math.min(k * 2, 1) * Math.PI) * .7; B.rotation.x = k < .45 ? -.3 : .4; break;
        case 'whirl': B.rotation.y = k * Math.PI * 4; armL.rotation.set(0, 0, 1.5); armR.rotation.set(0, 0, -1.5); legL.rotation.z = .25; legR.rotation.z = -.25; break;
        case 'throw': armR.rotation.x = L(-3.2, -.6); B.rotation.y = L(-.8, .3); break;
        case 'wind': armR.rotation.x = armL.rotation.x = -2.8 + Math.sin(this.t * 40) * .06; B.rotation.x = -.2; break;
        case 'cast': armL.rotation.x = armR.rotation.x = -1.6; armL.rotation.z = .3; armR.rotation.z = -.3; break;
        case 'roll': B.rotation.x = k * Math.PI * 2; B.position.y = .35 * Math.sin(k * Math.PI) + .75 - Math.cos(k * Math.PI * 2) * .75; B.position.z = -Math.sin(k * Math.PI * 2) * .75; break;
        case 'hurt': B.rotation.x = -.45 * Math.sin(k * Math.PI); break;
        case 'mantle': armL.rotation.x = armR.rotation.x = L(-2.9, -.2); legL.rotation.x = -1.4 * (1 - k); kL = 1.5 * (1 - k); B.rotation.x = .35 * (1 - k); break;
        case 'flip': B.rotation.x = e * Math.PI * 2; legL.rotation.x = legR.rotation.x = -1.2; kL = kR = 1.6; break;
        case 'talk': armR.rotation.x = -1.1 + Math.sin(this.t * 7) * .3; armL.rotation.x = -.7 + Math.sin(this.t * 5 + 1) * .3; head.rotation.x = Math.sin(this.t * 6) * .06; break;
        case 'dance': { const q = this.t * 7; armL.rotation.set(-1.6 + Math.sin(q) * 1.1, 0, .7); armR.rotation.set(-1.6 - Math.sin(q) * 1.1, 0, -.7); B.rotation.y = Math.sin(q / 2) * .7; B.position.y += Math.abs(Math.sin(q)) * .14; legL.rotation.x = Math.max(0, Math.sin(q)) * -.7; legR.rotation.x = Math.max(0, -Math.sin(q)) * -.7; kL = Math.max(0, Math.sin(q)) * 1.1; kR = Math.max(0, -Math.sin(q)) * 1.1; head.rotation.z = Math.sin(q) * .15; break; }
        case 'cheer': armL.rotation.set(0, 0, 2.8); armR.rotation.set(0, 0, -2.8); B.position.y += Math.abs(Math.sin(k * 12)) * .3; break;
        case 'die': B.rotation.x = -Math.PI / 2 * Math.min(1, e * 1.2); B.position.y = .2 * e; break;
      }
      if (A.name === 'slam' || A.name === 'wind') { eL = eR = -.3; }
      if (k >= 1 && A.name !== 'die') this.act = null;
    }
    armL2.rotation.x = eL; armR2.rotation.x = eR; legL2.rotation.x = kL; legR2.rotation.x = kR; this.blink -= dt; if (this.blink < -.12) this.blink = 1.5 + Math.random() * 3.5; this.fm.map.offset.x = (A?.name === 'cheer' || s.wave || s.happy ? 2 : A?.name === 'hurt' || A?.name === 'die' ? 3 : this.blink < 0 ? 1 : 0) * .25;
    if (this.flash > 0) { this.flash -= dt; this.mat.emissive.setHex(this.flash > 0 ? this.flashColor || 0xffffff : 0).multiplyScalar(.6); }
  }
  squash(v) { this.sq = v; this.sv = 0; }
  hit(color = 0xffffff, t = .12) { this.flash = t; this.flashColor = color; }
}
export const trident = () => { const g = new THREE.Group(); g.add(prop([[.07, 1.7, .07, 0, .1, 0, 0x6b3f22], [.12, .1, .12, 0, .88, 0, 0xffc933], [.56, .08, .08, 0, .98, 0, 0xffc933]])); g.add(prop([[.08, .5, .06, 0, 1.24, 0, 0xc8f6ff], [.07, .38, .06, -.24, 1.18, 0, 0xc8f6ff], [.07, .38, .06, .24, 1.18, 0, 0xc8f6ff]], 1)); g.rotation.x = Math.PI / 2; return g; };
const AN = { sheep: [0xf6f3ea, 0x4a3f3a], cow: [0xfafafa, 0x3a2d2a], dog: [0xc58f55, 0x7a5236], pig: [0xffa8b8, 0xe58398], chicken: [0xfafafa, 0xffb020], fox: [0xf07a2c, 0xfafafa] };
export const ANIMALS = Object.keys(AN);
export class Animal {
  constructor(kind = 'sheep') {
    const [a, b] = Object.hasOwn(AN, kind) ? AN[kind] : AN.sheep, s = kind === 'chicken' ? .5 : kind === 'cow' ? 1.15 : kind === 'fox' || kind === 'dog' ? .7 : .9;
    this.group = new THREE.Group(); this.legs = []; const m = prop([[.7, .62, 1.1, 0, .82, 0, a], [.44, .44, .42, 0, 1.12, .68, kind === 'sheep' ? b : a], [.07, .09, .02, -.12, 1.18, .9, 0x1a1620], [.07, .09, .02, .12, 1.18, .9, 0x1a1620], [.2, .12, .06, 0, 1.02, .91, b], [.1, .18, .08, -.2, 1.38, .62, b], [.1, .18, .08, .2, 1.38, .62, b], [.14, .14, kind === 'fox' ? .6 : .24, 0, .95, -.65, kind === 'fox' ? a : b], ...(kind === 'cow' ? [[.72, .3, .4, 0, .9, -.2, b]] : [])]); this.group.add(m);
    for (const [x, z] of [[-.2, .35], [.2, .35], [-.2, -.35], [.2, -.35]]) { const l = prop([[.18, .5, .18, 0, -.25, 0, b]]); l.position.set(x, .52, z); this.legs.push(l); this.group.add(l); }
    this.group.add(blob(1.2)); this.group.scale.setScalar(s); this.t = 0;
  }
  update(dt, { speed = 0 }) { this.t += dt * speed * 4; const w = Math.sin(this.t) * .6 * Math.min(speed, 1); this.legs.forEach((l, i) => l.rotation.x = (i % 3 ? -w : w)); }
}
