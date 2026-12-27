// Blocky characters. Every limb is one merged mesh with vertex colours, animated in code.
import * as THREE from 'three';
import { surface, TX } from './toy.js';
import { boxes } from './shapes.js';
import { faceSheet, moodSprite, MOODS } from './faces.js';
export { boxes } from './shapes.js';
export const mat = surface();
export { surface } from './toy.js';
export const glowMat = new THREE.MeshBasicMaterial({ vertexColors: true }); glowMat.color.setScalar(1.45);
export const prop = (list, glow) => { const m = new THREE.Mesh(boxes(list), glow ? glowMat : mat); m.castShadow = m.receiveShadow = !glow; return m; };

const blobGeo = new THREE.CircleGeometry(.5, 12).rotateX(-Math.PI / 2), blobMat = new THREE.MeshBasicMaterial({ color: 0, transparent: true, opacity: .28, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
export const blob = s => { const m = new THREE.Mesh(blobGeo, blobMat); m.scale.setScalar(s); m.renderOrder = 1; return m; };

export const LOOKS = {
  rookie: { skin: 0xf2c79b, shirt: 0x14a89c, pants: 0x35426e, hair: 0x6a3a1e, hs: 'spike', scarf: 0xff7a1f, goggles: 0x3a3140, pack: 0x8a5a35, trim: 0xf4f1e8, glove: 0x6b3f22 },
  rudra: { skin: 0x9c6544, shirt: 0x9c6544, pants: 0x2d2f63, hair: 0x1d1720, hs: 'knot', beard: 1, sash: 0xff9331, band: 0xffc933, belt: 0xffc933, bead: 0x7a3a1c, scarf: 0xe04a2a, bare: 1 },
  explorer: { skin: 0xc98d62, shirt: 0xe9dcc0, pants: 0x6d5a41, hair: 0x3b2616, hs: 'short', hat: 0x8a5a35, strap: 0x6b3f22, pack: 0x7a5a38, glove: 0x6b3f22, scarf: 0xc83a3a },
  racer: { skin: 0xd9a27a, shirt: 0xe04848, pants: 0x26262e, helmet: 0xfafafa, visor: 0x26262e, trim: 0xfafafa, glove: 0x26262e, stripe: 0xffffff },
  ninja: { skin: 0xd9a27a, shirt: 0x2c2c3a, pants: 0x26262e, hair: 0x26262e, hs: 'short', mask: 0x26262e, sash: 0xe04848, scarf: 0xe04848, glove: 0x4a4a5a },
  royal: { skin: 0xb87952, shirt: 0x7d4bd8, pants: 0xfafafa, hair: 0x1d1720, hs: 'long', crown: 0xffc933, belt: 0xffc933, trim: 0xffc933, cape: 0xc8324a, lash: 1 },
  robot: { tx: { skin: TX.metal, shirt: TX.metal, pants: TX.metal }, skin: 0xd4dce8, shirt: 0x8f9bb0, pants: 0x59647a, eye: 0x5df0e0, antenna: 1, accent: 0xff8a1f },
  astronaut: { skin: 0xd9a27a, shirt: 0xf2f4fa, pants: 0xf2f4fa, helmet: 0xf2f4fa, visor: 0xff9331, belt: 0x3f6fe0, pack: 0xc8ccd8, trim: 0xff9331, glove: 0x3f6fe0 },
  dino: { tx: { skin: TX.scales, pants: TX.scales }, skin: 0x5fbf5a, shirt: 0x5fbf5a, pants: 0x4aa048, spikes: 0xffd84a, belly: 0xd8f0a0 },
  frost: { foe: 1, tx: { skin: TX.ice, shirt: TX.stone, pants: TX.stone }, skin: 0x8fb6cf, shirt: 0x4b6c86, pants: 0x33465c, eye: 0x9ff4ff, horns: 0xdfefff, pads: 0x6f94b0 },
  ember: { foe: 1, tx: { skin: TX.crust, shirt: TX.crust }, skin: 0x7a4038, shirt: 0x38242a, pants: 0x2a1c22, eye: 0xffa030, horns: 0xff6a1a, pads: 0x55302a },
  shade: { foe: 1, tx: { skin: TX.scales }, skin: 0x5b4a86, shirt: 0x2a2140, pants: 0x1c1730, eye: 0xe080ff, horns: 0xb77bff, pads: 0x3a2f5c },
  captain: { skin: 0xc98d62, shirt: 0x2f4fa8, pants: 0xf2ead8, hair: 0x3b1a18, hs: 'short', tricorn: 0x2a2140, coat: 0x2a3f86, trim: 0xffc933, belt: 0xffc933, glove: 0x6b3f22, scarf: 0xffc02e },
};
const HEAD = { w: .64, h: .58, d: .56, r: .2 };
// The face sits on a patch that follows the curve of the head
const flatFace = new THREE.PlaneGeometry(.5, .5), faceGeo = (() => { const N = 14, g = new THREE.PlaneGeometry(.55, .55, N, N), P = g.attributes.position, { w, h, d, r } = HEAD; for (let i = 0; i < P.count; i++) { const dx = Math.max(0, Math.abs(P.getX(i)) - (w / 2 - r)), dy = Math.max(0, Math.abs(P.getY(i)) - (h / 2 - r)); P.setZ(i, d / 2 - r + Math.sqrt(Math.max(0, r * r - dx * dx - dy * dy)) + .006); } g.computeVertexNormals(); return g; })();
// Cloth that trails behind: a chain of points with weight, drag and wind
class Ribbon {
  constructor(group, at, color, o = {}) { this.g = group; this.at = new THREE.Vector3(...at); this.N = o.n || 7; this.len = o.len || .13; this.w = o.w || .15; this.p = Array.from({ length: this.N }, () => new THREE.Vector3()); this.o = Array.from({ length: this.N }, () => new THREE.Vector3()); const n = this.N, geo = new THREE.BufferGeometry(); this.pos = new Float32Array(n * 6); geo.setAttribute('position', new THREE.BufferAttribute(this.pos, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(n * 6), 3)); const ix = []; for (let i = 0; i < n - 1; i++) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); geo.setIndex(ix); this.m = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ color, side: THREE.DoubleSide })); this.m.frustumCulled = false; this.m.castShadow = true; group.add(this.m); this.t = Math.random() * 9; }
  update(dt) {
    const g = this.g, A = Ribbon.a, S = Ribbon.s, D = Ribbon.d; g.updateWorldMatrix(true, false); A.copy(this.at); g.localToWorld(A); const sc = g.scale.y, L = this.len * sc; this.t += dt; if (!this.on || A.distanceToSquared(this.p[0]) > 9) { this.on = 1; this.p.forEach((q, i) => { q.copy(A); q.y -= i * L; this.o[i].copy(q); }); }
    S.set(1, 0, 0).transformDirection(g.matrixWorld); const f = Math.min(1.6, dt * 60); for (let i = 1; i < this.N; i++) { const q = this.p[i], o = this.o[i]; D.copy(q).sub(o).multiplyScalar(.93); o.copy(q); q.add(D); q.y -= .0042 * f; q.x += Math.sin(this.t * 3.1 + i * .8) * .0016 * f; q.z += Math.cos(this.t * 2.3 + i) * .0014 * f; } this.p[0].copy(A); D.set(0, 0, -1).transformDirection(g.matrixWorld);
    for (let k = 0; k < 4; k++) for (let i = 1; i < this.N; i++) { const a = this.p[i - 1], b = this.p[i], dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z, l = Math.hypot(dx, dy, dz) || 1e-4, m = L / l; b.set(a.x + dx * m, a.y + dy * m, a.z + dz * m); const back = (b.x - A.x) * D.x + (b.z - A.z) * D.z, need = .02 * sc * Math.min(i, 3) + .02; if (back < need) { b.x += D.x * (need - back); b.z += D.z * (need - back); } }
    for (let i = 0; i < this.N; i++) for (const s of [0, 1]) { const w = this.w * sc * (s ? .5 : -.5) * (1 - i * .03); A.copy(this.p[i]).addScaledVector(S, w); g.worldToLocal(A); A.toArray(this.pos, (i * 2 + s) * 3); } const G = this.m.geometry; G.attributes.position.needsUpdate = true; G.computeVertexNormals();
  }
}
Ribbon.a = new THREE.Vector3(); Ribbon.s = new THREE.Vector3(); Ribbon.d = new THREE.Vector3();
const HAIR = {
  cap: c => [[.7, .32, .64, 0, .5, -.02, c, , .45, { n: 3 }], [.69, .4, .24, 0, .34, -.2, c, , .45]],
  spike: c => [...HAIR.cap(c), ...[[-.24, .62, .16, .5, .5], [-.08, .66, .22, .7, .15], [.1, .67, .2, .7, -.2], [.25, .6, .14, .5, -.55], [-.2, .68, -.05, -.1, .4], [.04, .72, -.02, -.1, -.05], [.22, .67, -.08, -.2, -.4], [-.12, .62, -.24, -.8, .2], [.14, .6, -.25, -.8, -.2]].map(([x, y, z, rx, rz]) => [.24, .32, .2, x, y, z, c, , 0, { s: 'cone', rx, rz, n: 8 }]), ...[[-.21, .3], [-.05, .1], [.12, -.16], [.25, -.4]].map(([x, rz]) => [.2, .22, .12, x, .53, .26, c, , .5, { rz, rx: .2, t: 1.1, b: .35 }])],
  short: c => [...HAIR.cap(c), [.62, .14, .16, 0, .56, .23, c, , .5], [.3, .16, .14, .14, .6, .25, c, , .5, { rz: -.2 }], [.08, .24, .2, -.33, .38, .04, c, , .5], [.08, .24, .2, .33, .38, .04, c, , .5]],
  long: c => [...HAIR.cap(c), [.62, .16, .16, -.04, .55, .23, c, , .5, { rz: .1 }], [.7, .6, .22, 0, .14, -.23, c, , .5, { b: .8 }], [.12, .56, .22, -.33, .2, .02, c, , .5], [.12, .56, .22, .33, .2, .02, c, , .5]],
  bun: c => [...HAIR.cap(c), [.64, .15, .14, 0, .55, .23, c, , .5], [.34, .32, .32, 0, .66, -.3, c, , .5, { s: 'ball' }], [.09, .3, .16, -.33, .34, .1, c, , .5], [.09, .3, .16, .33, .34, .1, c, , .5]],
  tail: c => [...HAIR.cap(c), [.5, .16, .15, .08, .56, .24, c, , .5, { rz: -.18 }], [.2, .18, .2, 0, .56, -.36, 0xff4f87, , .4], [.26, .62, .22, 0, .3, -.45, c, , .5, { rx: .25, t: 1.1, b: .4 }]],
  knot: c => [...HAIR.cap(c), [.3, .28, .3, 0, .74, -.08, c, , .5, { s: 'ball' }], [.3, .07, .3, 0, .64, -.08, 0xffc933, TX.gold, .5, { s: 'cyl' }], [.5, .12, .12, 0, .56, .24, c, , .5]],
};
export class Avatar {
  constructor(look = LOOKS.rookie, scale = 1) {
    let L = typeof look === 'string' ? LOOKS[look] : look; const S = L.skin; if (L.eye && !L.foe && L.tx?.skin !== TX.metal) L = { ...L, foe: 1, tx: L.tx || { skin: TX.stone, shirt: TX.stone }, pads: L.pads || L.belt || L.pants, horns: L.horns || L.band, hs: L.topknot ? 'knot' : L.hs }; this.look = L;
    this.group = new THREE.Group(); this.body = new THREE.Group(); this.group.add(this.body); this.group.scale.setScalar(scale);
    this.mat = surface(); this.sq = 1; this.sv = 0; this.t = Math.random() * 9; this.phase = 0; this.act = null; this.flash = 0; this.parts = {};
    const bot = L.eye && !L.foe, C = 'cyl', B = 'ball', dk = (h, k) => new THREE.Color(h).multiplyScalar(k).getHex(), trim = L.trim || dk(L.shirt, .72);
    const torso = [[.66, .44, .4, 0, 1, 0, L.shirt, , .4, { b: .88, n: 3 }], [.57, .26, .36, 0, .76, 0, L.shirt, , .36, { shade: .15 }], [.56, .2, .37, 0, .64, 0, L.pants, , .4], [.25, .2, .25, 0, 1.22, 0, S, , 0, { s: C }]];
    if (bot) torso.push([.42, .06, .06, 0, 1.13, .19, 0x3a4058, TX.rubber, .4], [.36, .26, .08, 0, .99, .18, 0x2a2f48, TX.plain, .3], [.6, .08, .4, 0, .84, 0, 0x3a4058, TX.rubber, .3], [.2, .2, .2, .36, 1.12, 0, L.accent || L.belt || 0xffb01f, TX.metal, 0, { s: B }], [.2, .2, .2, -.36, 1.12, 0, L.accent || L.belt || 0xffb01f, TX.metal, 0, { s: B }]);
    else if (!L.foe && !L.bare && !L.spikes) torso.push([.4, .1, .36, 0, 1.2, .01, trim, TX.fabric, .5], [.59, .07, .38, 0, .665, 0, trim, TX.fabric, .4], [.02, .4, .02, 0, .96, .2, dk(L.shirt, .6), TX.fabric], ...[.86, .98, 1.1].map(y => [.05, .05, .03, .05, y, .2, L.trim || 0xf4f1e8, TX.plain, 0, { s: B, n: 6 }]));
    if (L.bare) torso.push([.24, .15, .06, .14, 1.06, .185, S, , .5], [.24, .15, .06, -.14, 1.06, .185, S, , .5], ...Array.from({ length: 9 }, (_, i) => { const q = (i / 8 - .5) * 2.5; return [.08, .08, .08, Math.sin(q) * .2, 1.13 - Math.cos(q) * .13, .19, i === 4 ? 0xffc933 : L.bead, i === 4 ? TX.gold : TX.wood, 0, { s: B, n: 8 }]; }));
    if (L.stripe) torso.push([.14, .42, .02, 0, 1, .2, L.stripe, TX.plain], [.2, .16, .02, .19, 1.06, .195, 0xffd23f, TX.plain, .3]);
    if (L.belly) torso.push([.42, .5, .1, 0, .92, .16, L.belly, TX.scales, .5]);
    if (L.sash) torso.push([.17, .8, .05, 0, .97, .19, L.sash, TX.fabric, .4, { rz: .72 }], [.17, .8, .05, 0, .97, -.19, L.sash, TX.fabric, .4, { rz: -.72 }], [.6, .13, .4, 0, .7, 0, L.sash, TX.fabric, .4], [.13, .36, .05, .22, .55, .19, L.sash, TX.fabric, .4, { rz: .12, t: .8 }]);
    if (L.strap) torso.push([.08, .74, .04, 0, .98, .2, L.strap, TX.scales, .4, { rz: -.7 }], [.08, .74, .04, 0, .98, -.2, L.strap, TX.scales, .4, { rz: .7 }], [.22, .2, .13, -.3, .66, .08, L.strap, TX.scales, .3]);
    if (L.belt) torso.push([.6, .1, .4, 0, .69, 0, dk(L.belt, .5), TX.scales, .3], [.16, .13, .05, 0, .69, .2, L.belt, TX.gold, .3]);
    if (L.pack) torso.push([.46, .48, .2, 0, 1, -.28, L.pack, TX.scales, .35], [.36, .2, .12, 0, .88, -.4, dk(L.pack, .8), TX.scales, .35], [.5, .14, .22, 0, 1.26, -.28, L.scarf || 0xc83a3a, TX.fabric, .5], [.08, .4, .05, .2, 1.02, .19, dk(L.pack, .7), TX.scales, .3], [.08, .4, .05, -.2, 1.02, .19, dk(L.pack, .7), TX.scales, .3]);
    if (L.scarf) torso.push([.42, .13, .42, 0, 1.23, .01, L.scarf, TX.fabric, .5, { n: 3 }], [.16, .13, .12, .1, 1.18, .2, L.scarf, TX.fabric, .5]);
    if (L.apron) torso.push([.46, .62, .03, 0, .78, .2, L.apron, TX.fabric, .4], [.2, .14, .03, 0, .72, .22, dk(L.apron, .85), TX.fabric, .4]);
    if (L.skirt) torso.push([.86, .36, .72, 0, .52, 0, L.skirt, TX.fabric, 0, { s: C, t: .68, n: 18, shade: .2 }], [.88, .05, .74, 0, .36, 0, L.trim || 0xffc933, TX.gold, 0, { s: C, n: 18 }]);
    if (L.coat) torso.push([.7, .5, .14, 0, .55, -.15, L.coat, TX.fabric, .4, { t: .84 }], [.17, .74, .1, .28, .78, .15, L.coat, TX.fabric, .4], [.17, .74, .1, -.28, .78, .15, L.coat, TX.fabric, .4], [.05, .7, .03, .2, .8, .205, L.trim || 0xffc933, TX.gold], [.05, .7, .03, -.2, .8, .205, L.trim || 0xffc933, TX.gold]);
    if (L.pads) for (const q of [1, -1]) torso.push([.34, .26, .42, q * .4, 1.18, 0, L.pads, TX.stone, .4, { rz: -q * .3 }], [.12, .24, .12, q * .5, 1.36, 0, L.horns, TX.marble, 0, { s: 'cone', rz: -q * .5, n: 7 }]);
    if (L.spikes) for (let i = 0; i < 4; i++) torso.push([.16, .24, .22, 0, .72 + i * .17, -.24, L.spikes, TX.plain, 0, { s: 'cone', rx: -1, n: 6 }]);
    if (L.spikes) torso.push([.26, .26, .5, 0, .62, -.34, S, , .5, { rx: -.35 }], [.16, .16, .44, 0, .5, -.66, S, , .5, { rx: -.2 }]);
    this.add('torso', torso, 0, 0, 0);
    const head = [[HEAD.w, HEAD.h, HEAD.d, 0, .29, 0, S, , HEAD.r / HEAD.d, { n: 4 }]];
    if (!L.foe && !bot && !L.spikes && !L.mask) head.push([.09, .085, .1, 0, .225, .285, S, , 0, { s: B, n: 8 }]); if (!L.helmet && !bot && !L.spikes) head.push([.1, .17, .14, .33, .27, -.01, S, , 0, { s: B, n: 8 }], [.1, .17, .14, -.33, .27, -.01, S, , 0, { s: B, n: 8 }]);
    if (L.hair && !L.hat && !L.cap && !L.turban && !L.tricorn && L.hs !== 'bald') head.push(...(HAIR[L.hs] || HAIR.short)(L.hair)); else if (L.hair && L.hs !== 'bald') head.push([.68, .3, .3, 0, .34, -.17, L.hair, , .45], [.08, .22, .2, -.33, .38, .06, L.hair, , .5], [.08, .22, .2, .33, .38, .06, L.hair, , .5]);
    if (L.beard) head.push([.56, .2, .16, 0, .06, .21, L.hair, , .5], [.36, .2, .14, 0, -.06, .21, L.hair, , .5, { b: .5 }], [.2, .09, .09, .09, .165, .285, L.hair, , .5, { rz: -.3 }], [.2, .09, .09, -.09, .165, .285, L.hair, , .5, { rz: .3 }], [.09, .28, .24, .31, .18, .08, L.hair, , .5], [.09, .28, .24, -.31, .18, .08, L.hair, , .5]);
    if (L.goggles) head.push([.7, .09, .64, 0, .5, 0, L.goggles, TX.scales, .4, { rx: -.12 }], ...[-.15, .15].flatMap(x => [[.24, .1, .24, x, .53, .31, 0xc98a12, TX.gold, 0, { s: C, rx: 1.25 }], [.18, .11, .18, x, .535, .32, 0x7fe0ff, TX.ice, 0, { s: C, rx: 1.25 }]]));
    if (L.glasses) head.push(...[-.16, .16].map(x => [.27, .27, .27, x, .3, .3, L.glasses, TX.metal, 0, { s: 'pipe', rx: Math.PI / 2, n: 10 }]), [.08, .025, .025, 0, .31, .31, L.glasses, TX.metal]);
    if (L.turban) head.push([.76, .24, .7, 0, .52, -.01, L.turban, TX.fabric, .5, { rz: .1, n: 3 }], [.7, .22, .66, 0, .64, -.02, L.turban, TX.fabric, .5, { rz: -.12, n: 3 }], [.44, .16, .42, 0, .74, -.02, L.turban, TX.fabric, .5], [.12, .16, .06, 0, .6, .34, 0xffc933, TX.gold, .5], [.17, .34, .09, .02, .8, .3, dk(L.turban, 1.25), TX.fabric, 0, { s: B, rx: -.2, n: 10 }]);
    if (L.hat) head.push([1.06, .07, 1, 0, .5, 0, L.hat, TX.fabric, 0, { s: C, n: 20 }], [.62, .3, .58, 0, .63, 0, L.hat, TX.fabric, 0, { s: C, t: .82 }], [.65, .08, .61, 0, .55, 0, dk(L.hat, .4), TX.scales, 0, { s: C }]);
    if (L.tricorn) head.push([1.02, .1, .84, 0, .52, 0, L.tricorn, TX.fabric, 0, { s: C, n: 18 }], [.62, .3, .56, 0, .64, 0, L.tricorn, TX.fabric, .5], ...[0, 2.09, 4.19].map(a => [.8, .26, .08, Math.sin(a) * .36, .62, Math.cos(a) * .34, L.tricorn, TX.fabric, .5, { ry: a, rx: -.2 }]), ...[0, 2.09, 4.19].map(a => [.8, .04, .09, Math.sin(a) * .385, .74, Math.cos(a) * .36, L.trim || 0xffc933, TX.gold, .5, { ry: a }]));
    if (L.cap) head.push([.7, .3, .64, 0, .54, -.02, L.cap, TX.fabric, .5, { n: 3 }], [.5, .05, .34, 0, .45, -.42, dk(L.cap, .8), TX.fabric, .5], [.08, .06, .08, 0, .7, -.02, dk(L.cap, .8), TX.fabric, .5]);
    if (L.helmet) head.push([.76, .5, .72, 0, .48, -.03, L.helmet, TX.plain, .5, { n: 3 }], [.76, .5, .3, 0, .24, -.24, L.helmet, TX.plain, .45], [.1, .44, .5, .37, .2, -.06, L.helmet, TX.plain, .5], [.1, .44, .5, -.37, .2, -.06, L.helmet, TX.plain, .5], [.6, .12, .1, 0, .6, .3, L.visor, TX.plain, .5], [.16, .16, .7, 0, .72, -.05, L.accent || L.belt || 0xe04848, TX.plain, .5], [.16, .4, .14, 0, .5, -.36, L.accent || L.belt || 0xe04848, TX.plain, .5]);
    if (L.mask) head.push([.66, .26, .58, 0, .1, .005, L.mask, TX.fabric, .35], [.68, .1, .6, 0, .5, 0, 0xe04848, TX.fabric, .4], [.1, .28, .05, .1, .42, -.34, 0xe04848, TX.fabric, .4, { rz: .4, rx: .4 }]);
    if (L.crown) head.push([.54, .12, .5, 0, .66, 0, L.crown, TX.gold, 0, { s: C, n: 16 }], ...Array.from({ length: 7 }, (_, i) => { const a = i / 7 * 6.283; return [.13, .2, .13, Math.sin(a) * .23, .79, Math.cos(a) * .21, L.crown, TX.gold, 0, { s: 'cone', n: 6 }]; }), [.1, .12, .06, 0, .67, .25, 0xe0284a, TX.crystal, .5]);
    if (bot) head.push([.6, .44, .12, 0, .3, .255, 0x1c2440, TX.plain, .45], [.66, .5, .1, 0, .3, .225, L.accent || 0x5a6480, TX.metal, .45], [.14, .26, .26, .35, .29, 0, L.accent || 0x5a6480, TX.metal, 0, { s: C, rz: Math.PI / 2 }], [.14, .26, .26, -.35, .29, 0, L.accent || 0x5a6480, TX.metal, 0, { s: C, rz: Math.PI / 2 }], [.5, .06, .44, 0, .6, 0, L.accent || 0x5a6480, TX.metal, .4]); if (L.antenna) head.push([.05, .24, .05, .16, .72, 0, 0x59647a, TX.metal, 0, { s: C, n: 6 }], [.14, .14, .14, .16, .88, 0, 0xff4a3a, TX.plain, 0, { s: B, n: 10 }]);
    if (L.horns) for (const q of [1, -1]) head.push([.2, .3, .2, q * .3, .6, 0, L.horns, TX.marble, 0, { s: C, rz: -q * .7, t: .7, n: 8 }], [.15, .36, .15, q * .45, .82, .02, L.horns, TX.marble, 0, { s: 'cone', rz: q * .15, n: 8 }]); if (L.foe) head.push([.5, .12, .14, 0, .5, .26, L.pads || S, TX.stone, .4], [.44, .14, .2, 0, .04, .2, S, , .4]);
    if (L.spikes) head.push([.44, .24, .3, 0, .13, .3, S, , .5], [.05, .05, .04, .1, .2, .45, 0x2a4a28, TX.plain], [.05, .05, .04, -.1, .2, .45, 0x2a4a28, TX.plain], ...[0, 1, 2].map(i => [.16, .24, .22, 0, .64 - i * .1, .1 - i * .19, L.spikes, TX.plain, 0, { s: 'cone', rx: -.3 - i * .4, n: 6 }]));
    if (L.ear) for (const q of [1, -1]) head.push([.08, .1, .08, q * .35, .15, .02, 0xffc933, TX.gold, 0, { s: B, n: 8 }]);
    this.add('head', head, 0, 1.24, 0);
    const slv = L.bare ? S : L.shirt, short = L.short || L.apron, arm = [[.25, .36, .25, 0, -.11, 0, slv, , 0, { s: C, b: .86, shade: .1 }], [.27, .24, .27, 0, -.02, 0, slv, , 0, { s: B, n: 12 }]], fore = [[.2, .27, .2, 0, -.1, 0, short ? S : slv, , 0, { s: C, b: .85 }], [.21, .2, .21, 0, 0, 0, short ? S : slv, , 0, { s: B, n: 10 }], [.225, .07, .225, 0, -.2, 0, L.bare ? 0xffc933 : trim, L.bare ? TX.gold : TX.fabric, 0, { s: C, n: 12 }], [.19, .2, .21, 0, -.3, .01, L.glove || S, L.glove ? TX.fabric : undefined, .45], [.075, .14, .085, 0, -.28, .12, L.glove || S, L.glove ? TX.fabric : undefined, .5, { rx: -.5 }]];
    if (bot) { arm.push([.29, .1, .29, 0, -.16, 0, L.accent || 0x5a6480, TX.metal, 0, { s: C }]); fore.push([.27, .12, .27, 0, -.1, 0, L.accent || 0x5a6480, TX.metal, 0, { s: C }]); } if (L.band) arm.push([.28, .08, .28, 0, -.15, 0, L.band, TX.gold, 0, { s: C, n: 12 }]); if (L.foe) fore.push([.28, .22, .28, 0, -.12, 0, L.pads, TX.stone, .35]);
    for (const [n, x] of [['armL', .44], ['armR', -.44]]) { this.add(n, arm, x, 1.12, 0); this.add(n + '2', fore, 0, -.28, 0, this.parts[n]); }
    const shoe = L.shoe || (L.band && !bot ? 0x6b3f22 : L.foe ? L.pads : bot ? 0x4a5268 : 0x4a3a52), leg = [[.29, .36, .3, 0, -.13, 0, L.pants, , 0, { s: C, b: .9 }], [.28, .24, .29, 0, 0, 0, L.pants, , 0, { s: B, n: 10 }]], shin = [[.24, .26, .25, 0, -.09, 0, L.pants, , 0, { s: C }], [.24, .2, .25, 0, .01, 0, L.pants, , 0, { s: B, n: 10 }], [.265, .07, .275, 0, -.18, 0, dk(L.pants, .75), , 0, { s: C, n: 12 }], [.27, .19, .3, 0, -.225, 0, shoe, TX.fabric, .5], [.275, .16, .32, 0, -.25, .13, shoe, TX.fabric, .5, { n: 3 }], [.29, .055, .5, 0, -.315, .05, L.sole || 0xf4f1e8, TX.plain, .5, { n: 3 }], [.12, .03, .14, 0, -.155, .13, 0xf4f1e8, TX.plain, .5, { rx: .35 }]];
    for (const [n, x] of [['legL', .15], ['legR', -.15]]) { this.add(n, leg, x, .62, 0); this.add(n + '2', shin, 0, -.28, 0, this.parts[n]); }
    if (bot) { const g = new THREE.Mesh(boxes([[.26, .16, .03, 0, .99, .225, L.eye, TX.plain, .3], [.08, .08, .08, .16, 2.12, 0, 0xff5a4a, TX.plain, .4]].slice(0, 1)), glowMat); this.parts.torso.add(g); }
    this.cloth = []; if (L.scarf) this.cloth.push(new Ribbon(this.group, [.1, 1.24, -.2 - (L.pack ? .16 : 0)], L.scarf, { n: 7, len: .12, w: .15 })); if (L.cape) this.cloth.push(new Ribbon(this.group, [0, 1.2, -.2], L.cape, { n: 7, len: .15, w: .56 }));
    this.fm = new (L.foe || bot ? THREE.MeshBasicMaterial : THREE.MeshLambertMaterial)({ map: faceSheet(L).clone(), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1 }); this.fm.map.repeat.set(.25, 1 / 3); if (L.foe || bot) this.fm.color.setScalar(1.6); this.face = new THREE.Mesh(faceGeo, this.fm); this.face.position.set(0, .28, bot ? -.028 : 0); this.face.receiveShadow = true; if (bot) { this.face.geometry = flatFace; this.face.position.set(0, .285, .32); } this.parts.head.add(this.face); this.blink = 1 + Math.random() * 3; this.mood = null; this.emo = null; this.lean = 0; this.ly = null;
    const P = this.parts; P.head.scale.setScalar(1.1);
    this.hand = new THREE.Group(); this.hand.position.set(0, -.3, .1); this.parts.armR2.add(this.hand);
    this.shadow = blob(1.1); this.shadow.position.y = .03; this.group.add(this.shadow);
  }
  add(n, l, x, y, z, to = this.body) { const L = this.look, t = L.tx || {}, M = new Map([[L.hair, TX.hair], [L.pants, t.pants ?? TX.fabric], [L.shirt, t.shirt ?? TX.fabric], [L.skin, t.skin ?? TX.skin]]); const m = new THREE.Mesh(boxes(l.map(b => b[7] != null ? b : [...b.slice(0, 7), M.get(b[6]) ?? TX.fabric, b[8], b[9]])), this.mat); m.castShadow = m.receiveShadow = true; m.position.set(x, y, z); this.parts[n] = m; to.add(m); }
  // Moods change the face, the posture and the bubble. dur 0 keeps the mood until it is changed.
  feel(k, dur = 2.6, bubble = true) { if (!(k in MOODS)) return; if (!dur) { this.mood = k === 'calm' ? null : k; return; } this.emo = { k, t: 0, dur }; if (bubble && k !== 'calm') { this.bub?.removeFromParent(); this.bub = moodSprite(k); this.bub.position.y = 2.35; this.bub.scale.setScalar(.01); this.group.add(this.bub); this.bt = Math.min(dur, 2.6); this.b0 = this.bt; } }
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
    { const y = this.group.rotation.y; if (this.ly != null && dt > 0) { let d = y - this.ly; d = Math.atan2(Math.sin(d), Math.cos(d)); this.lean += (Math.max(-.3, Math.min(.3, -d / dt * .035 * a)) - this.lean) * Math.min(1, dt * 9); if (!s.grind) B.rotation.z += this.lean; } this.ly = y; }
    const mk = this.emo?.k || this.mood; if (this.emo && (this.emo.t += dt) > this.emo.dur) this.emo = null; if (mk && a < .3 && !s.air && !s.ride && !s.climb && !s.carry && !s.sit && !s.fly && !this.act) { const t = this.t; eL = eR = -.2; switch (mk) {
      case 'happy': B.position.y += Math.abs(Math.sin(t * 6)) * .07; armL.rotation.z = .5; armR.rotation.z = -.5; eL = eR = -.9; head.rotation.z = Math.sin(t * 6) * .08; break;
      case 'sad': head.rotation.x = .38; torso.rotation.x = .1; armL.rotation.set(-.1, 0, 0); armR.rotation.set(-.1, 0, 0); B.position.y -= .015 + Math.sin(t * 2) * .012; eL = eR = -.05; if (this.emo) { armR.rotation.set(-1.9, 0, .25); eR = -1.5; } break;
      case 'angry': head.rotation.x = .14; armL.rotation.set(.25, 0, .35); armR.rotation.set(.25, 0, -.35); eL = eR = -1.1; B.rotation.x = .1; legR.rotation.x = Math.max(0, Math.sin(t * 9)) * -.5; kR = Math.max(0, Math.sin(t * 9)) * .8; B.position.x = Math.sin(t * 40) * .008; break;
      case 'scared': B.position.x = Math.sin(t * 46) * .018; armL.rotation.set(-1.75, 0, -.4); armR.rotation.set(-1.75, 0, .4); eL = eR = -1.7; B.position.y -= .06; kL = kR = .3; legL.rotation.x = legR.rotation.x = -.15; head.rotation.x = .1; break;
      case 'wow': armL.rotation.set(-.5, 0, .9); armR.rotation.set(-.5, 0, -.9); eL = eR = -.6; B.rotation.x = -.12; head.rotation.x = -.12; break;
      case 'laugh': B.rotation.x = -.14 + Math.sin(t * 15) * .05; head.rotation.x = -.22 + Math.sin(t * 15) * .07; armL.rotation.set(-.75, 0, -.35); armR.rotation.set(-.75, 0, .35); eL = eR = -1.35; B.position.y += Math.abs(Math.sin(t * 15)) * .03; break;
      case 'love': armL.rotation.set(-1.1, 0, -.5); armR.rotation.set(-1.1, 0, .5); eL = eR = -1.5; head.rotation.z = .2 * Math.sin(t * 2.4); B.rotation.z += Math.sin(t * 2.4) * .06; break;
      case 'cool': armL.rotation.set(-.55, 0, -.35); armR.rotation.set(-.55, 0, .35); eL = eR = -1.75; head.rotation.x = -.1; torso.rotation.y = .12; break; } }
    if (s.look != null && a < .4 && !this.act) head.rotation.y = Math.max(-1, Math.min(1, s.look));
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
        case 'dig': { const q = Math.sin(k * Math.PI * 2 - 1.2); armR.rotation.set(-1 - q * .8, 0, .35); armL.rotation.set(-1 - q * .8, 0, -.35); B.rotation.x = .35 + q * .3; torso.rotation.y = q * .3; kL = .5; legL.rotation.x = -.5; break; }
        case 'tumble': B.rotation.x = -k * Math.PI * 4; B.rotation.z = Math.sin(k * 9) * .5; armL.rotation.set(-2, 0, 1.2); armR.rotation.set(-2, 0, -1.2); legL.rotation.x = -1; legR.rotation.x = .6; kL = kR = 1; break;
        case 'point': armR.rotation.set(-1.55, 0, .1); head.rotation.x = 0; break;
        case 'kneel': legL.rotation.x = -1.5; kL = 1.5; legR.rotation.x = .1; kR = 1.6; B.position.y -= .3; armR.rotation.x = -1; armL.rotation.x = -1; break;
        case 'cheer': armL.rotation.set(0, 0, 2.8); armR.rotation.set(0, 0, -2.8); B.position.y += Math.abs(Math.sin(k * 12)) * .3; break;
        case 'die': B.rotation.x = -Math.PI / 2 * Math.min(1, e * 1.2); B.position.y = .2 * e; break;
      }
      if (A.name === 'slam' || A.name === 'wind') { eL = eR = -.3; }
      if (k >= 1 && A.name !== 'die') this.act = null;
    }
    armL2.rotation.x = eL; armR2.rotation.x = eR; legL2.rotation.x = kL; legR2.rotation.x = kR; if (this.talking > 0) this.talking -= dt; this.blink -= dt; if (this.blink < -.12) this.blink = 1.5 + Math.random() * 3.5;
    { const n = A?.name, e = this.emo?.k || this.mood, F = n === 'cheer' || s.wave || n === 'dance' ? 2 : n === 'hurt' || n === 'die' ? 3 : n === 'tumble' ? 7 : (n === 'talk' || this.talking > 0) && Math.sin(this.t * 17) > (e ? .25 : -.1) ? 11 : e ? (this.blink < 0 && ![2, 8].includes(MOODS[e]) ? 1 : MOODS[e]) : s.happy ? 2 : this.blink < 0 ? 1 : 0; this.fm.map.offset.set((F % 4) * .25, 1 - ((F / 4 | 0) + 1) / 3); }
    if (this.bub) { this.bt -= dt; const k = Math.min(1, (this.b0 - this.bt) * 6, Math.max(0, this.bt * 5)); this.bub.scale.setScalar(Math.max(.01, k * (.72 + Math.sin(this.t * 6) * .03))); if (this.bt <= 0) { this.bub.removeFromParent(); this.bub = null; } } if (dt > 0 && this.group.parent) for (const c of this.cloth) c.update(dt);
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
