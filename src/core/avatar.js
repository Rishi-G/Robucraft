// Blocky characters. Every limb is one merged mesh with vertex colours, animated in code.
import * as THREE from 'three';
import { surface, TX } from './toy.js';
import { boxes } from './shapes.js';
import { sculpt, facePatch, BONES, REST } from './body.js';
import { farmClay, FARM_LEGS } from './fauna.js';
import { faceSheet, moodSprite, MOODS } from './faces.js';
export { boxes } from './shapes.js';
export const mat = surface(); mat.userData.herd = 1;
export { surface } from './toy.js';
export const glowMat = new THREE.MeshBasicMaterial({ vertexColors: true }); glowMat.color.setScalar(1.45);
glowMat.userData.herd = 1;
// Two props built from the same recipe share one shape, so herd.js can draw all of them at once
const same = new Map(); export const freshProps = () => same.clear();
const shape = list => { if (list.length > 28) return boxes(list); const k = JSON.stringify(list); let g = same.get(k); if (!g) same.set(k, g = boxes(list)); return g; };
export const prop = (list, glow) => { const m = new THREE.Mesh(shape(list), glow ? glowMat : mat); m.castShadow = m.receiveShadow = !glow; return m; };

const blobGeo = new THREE.CircleGeometry(.5, 12).rotateX(-Math.PI / 2), blobMat = new THREE.MeshBasicMaterial({ color: 0, transparent: true, opacity: .28, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }); blobMat.userData.herd = 1;
export const blob = s => { const m = new THREE.Mesh(blobGeo, blobMat); m.scale.setScalar(s); m.renderOrder = 1; return m; };

export const LOOKS = {
  rookie: { skin: 0xf2c79b, shirt: 0x14a89c, pants: 0x35426e, hair: 0x6a3a1e, hs: 'spike', scarf: 0xff7a1f, goggles: 0x3a3140, pack: 0x8a5a35, trim: 0xf4f1e8, glove: 0x6b3f22 },
  rudra: { big: .45, jaw: 1.08, skin: 0x9c6544, shirt: 0x9c6544, pants: 0x2d2f63, hair: 0x1d1720, hs: 'knot', beard: 1, sash: 0xff9331, band: 0xffc933, belt: 0xffc933, bead: 0x7a3a1c, scarf: 0xe04a2a, bare: 1 },
  explorer: { skin: 0xc98d62, shirt: 0xe9dcc0, pants: 0x6d5a41, hair: 0x3b2616, hs: 'short', hat: 0x8a5a35, strap: 0x6b3f22, pack: 0x7a5a38, glove: 0x6b3f22, scarf: 0xc83a3a },
  racer: { skin: 0xd9a27a, shirt: 0xe04848, pants: 0x26262e, helmet: 0xfafafa, visor: 0x26262e, trim: 0xfafafa, glove: 0x26262e, stripe: 0xffffff },
  ninja: { skin: 0xd9a27a, shirt: 0x2c2c3a, pants: 0x26262e, hair: 0x26262e, hs: 'short', mask: 0x26262e, sash: 0xe04848, scarf: 0xe04848, glove: 0x4a4a5a },
  royal: { skin: 0xb87952, shirt: 0x7d4bd8, pants: 0xfafafa, hair: 0x1d1720, hs: 'long', crown: 0xffc933, belt: 0xffc933, trim: 0xffc933, cape: 0xc8324a, lash: 1 },
  robot: { tx: { skin: TX.metal, shirt: TX.metal, pants: TX.metal }, skin: 0xd4dce8, shirt: 0x8f9bb0, pants: 0x59647a, eye: 0x5df0e0, antenna: 1, accent: 0xff8a1f },
  astronaut: { skin: 0xd9a27a, shirt: 0xf2f4fa, pants: 0xf2f4fa, helmet: 0xf2f4fa, visor: 0xff9331, belt: 0x3f6fe0, pack: 0xc8ccd8, trim: 0xff9331, glove: 0x3f6fe0 },
  dino: { tx: { skin: TX.skin, shirt: TX.skin, pants: TX.skin }, skin: 0x5fbf5a, shirt: 0x5fbf5a, pants: 0x4aa048, spikes: 0xffd84a, belly: 0xd8f0a0 },
  frost: { big: 1.3, jaw: 1.14, foe: 1, tx: { skin: TX.ice, shirt: TX.stone, pants: TX.stone }, skin: 0x8fb6cf, shirt: 0x4b6c86, pants: 0x33465c, eye: 0x9ff4ff, horns: 0xdfefff, pads: 0x6f94b0 },
  ember: { big: 1.3, jaw: 1.14, foe: 1, tx: { skin: TX.crust, shirt: TX.crust }, skin: 0x7a4038, shirt: 0x38242a, pants: 0x2a1c22, eye: 0xffa030, horns: 0xff6a1a, pads: 0x55302a },
  shade: { big: 1, jaw: 1.1, foe: 1, tx: { skin: TX.scales }, skin: 0x5b4a86, shirt: 0x2a2140, pants: 0x1c1730, eye: 0xe080ff, horns: 0xb77bff, pads: 0x3a2f5c },
  captain: { jaw: 1.06, skin: 0xc98d62, shirt: 0x2f4fa8, pants: 0xf2ead8, hair: 0x3b1a18, hs: 'short', tricorn: 0x2a2140, coat: 0x2a3f86, trim: 0xffc933, belt: 0xffc933, glove: 0x6b3f22, scarf: 0xffc02e },
};
// Things to wear, built from a few shapes and pinned to the head or the back. Head centre is y .32, radius about .3
const cy = (o = {}) => ({ s: 'cyl', n: 18, ...o }), bl = { s: 'ball', n: 16 }, G_ = undefined;
export const ACC = {
  phones: { n: 'Neon headphones', price: 120, at: 'head', hat: 1, l: [[.84, .1, .84, 0, .42, -.02, 0x2a2638, TX.rubber, 0, { s: 'pipe', rx: Math.PI / 2, n: 22 }], ...[-1, 1].flatMap(s => [[.24, .14, .24, s * .375, .28, 0, 0x2a2638, TX.rubber, 0, cy({ rz: Math.PI / 2 })]])], g: [-1, 1].map(s => [.19, .03, .19, s * .455, .28, 0, 0x18e0ff, G_, 0, { s: 'pipe', rz: Math.PI / 2, n: 18 }]) },
  shades: { n: 'Star shades', price: 80, at: 'head', l: [...[-1, 1].flatMap(s => [[.19, .13, .03, s * .125, .31, .36, 0x15121f, TX.ice, .5], [.03, .03, .32, s * .25, .33, .2, 0xffc933, TX.gold]]), [.1, .03, .03, 0, .34, .365, 0xffc933, TX.gold]] },
  beanie: { n: 'Pom-pom beanie', price: 90, at: 'head', hat: 1, l: [[.8, .68, .8, 0, .42, -.03, 0xff8a1f, TX.hair, 0, { s: 'dome', n: 22 }], [.84, .15, .84, 0, .46, -.03, 0x4a4668, TX.hair, 0, cy({ n: 24 })], [.2, .2, .2, 0, .8, -.03, 0x4a4668, TX.hair, 0, bl]] },
  ears: { n: 'Cat ears', price: 110, at: 'head', l: [-1, 1].flatMap(s => [[.2, .28, .1, s * .2, .66, -.02, 0x2a2638, TX.hair, 0, { s: 'cone', n: 4, rz: -s * .3 }], [.11, .17, .1, s * .195, .64, .025, 0xff8fb0, TX.plain, 0, { s: 'cone', n: 4, rz: -s * .3 }]]) },
  halo: { n: 'Halo', price: 260, at: 'head', l: [], g: [[.56, .05, .56, 0, .9, -.03, 0xffe07a, G_, 0, { s: 'pipe', n: 28 }]] },
  party: { n: 'Party hat', price: 40, at: 'head', hat: 1, l: [[.38, .52, .38, 0, .8, -.02, 0xff4f87, TX.plain, 0, { s: 'cone', n: 18 }], [.3, .05, .3, 0, .67, -.02, 0xffd23f, TX.plain, 0, cy()], [.18, .05, .18, 0, .84, -.02, 0x18e0ff, TX.plain, 0, cy()], [.12, .12, .12, 0, 1.06, -.02, 0xfff6e0, TX.hair, 0, bl]] },
  hammer: { n: 'Builder\'s hammer', price: 220, at: 'torso', l: [[.09, 1.25, .09, 0, .95, -.31, 0x8a5a34, TX.wood, 0, cy({ rz: .6 })], [.5, .3, .3, -.36, 1.46, -.31, 0x3a86ff, TX.metal, .2, { rz: .6 }], [.1, .34, .34, -.52, 1.35, -.31, 0xffc933, TX.gold, .2, { rz: .6 }], [.1, .34, .34, -.2, 1.57, -.31, 0xffc933, TX.gold, .2, { rz: .6 }]] },
  wings: { n: 'Light wings', price: 600, at: 'torso', l: [[.2, .34, .12, 0, 1.02, -.25, 0x4a4668, TX.metal, .4]], g: [-1, 1].flatMap(s => [0, 1, 2, 3, 4].map(i => { const A = .3 + i * .36, l = .98 - i * .13; return [.17, l, .035, s * (.1 + Math.sin(A) * l * .5), 1.06 + Math.cos(A) * l * .5, -.3 - i * .02, [0x18e0ff, 0x5ab0ff, 0x8f84ff, 0xd060e0, 0xff4f87][i], G_, 0, { s: 'cone', n: 6, rz: -s * A }]; })) },
  jet: { n: 'Jetpack', price: 420, at: 'torso', l: [...[-1, 1].flatMap(s => [[.22, .5, .22, s * .14, .97, -.3, 0xd8dce6, TX.metal, 0, cy()], [.22, .2, .22, s * .14, 1.31, -.3, 0xff3b5c, TX.paint, 0, { s: 'dome', n: 16 }], [.16, .12, .16, s * .14, .67, -.3, 0x3a3648, TX.metal, 0, { s: 'cone', n: 14 }]]), [.16, .3, .1, 0, 1, -.28, 0x3a3648, TX.metal, .3]], g: [-1, 1].map(s => [.1, .2, .1, s * .14, .56, -.3, 0xffa02a, G_, 0, { s: 'cone', n: 12, rx: Math.PI }]) },
  guitar: { n: 'Guitar', price: 180, at: 'torso', l: [[.44, .1, .4, .1, .82, -.29, 0xc8641e, TX.wood, 0, cy({ rx: Math.PI / 2 })], [.34, .1, .32, -.02, 1.08, -.29, 0xc8641e, TX.wood, 0, cy({ rx: Math.PI / 2 })], [.15, .03, .15, .05, .96, -.35, 0x2a1a10, TX.plain, 0, cy({ rx: Math.PI / 2 })], [.08, .7, .05, -.22, 1.44, -.31, 0x5a3418, TX.wood, .2, { rz: .42 }], [.14, .17, .05, -.39, 1.81, -.31, 0x2a1a10, TX.wood, .2, { rz: .42 }]] },
};
function wear(a, keys) { for (const k of keys) { const q = ACC[k]; if (!q) continue; const P = a.parts[q.at]; if (q.l.length) { const m = prop(q.l); m.receiveShadow = false; P.add(m); } if (q.g) P.add(prop(q.g, 1)); } }
const flatFace = new THREE.PlaneGeometry(.46, .46);
// Cloth that trails behind: a chain of points with weight, drag and wind
class Ribbon {
  constructor(group, at, color, o = {}) { this.g = group; this.at = new THREE.Vector3(...at); this.N = o.n || 7; this.len = o.len || .13; this.w = o.w || .15; this.p = Array.from({ length: this.N }, () => new THREE.Vector3()); this.o = Array.from({ length: this.N }, () => new THREE.Vector3()); const n = this.N, geo = new THREE.BufferGeometry(); this.pos = new Float32Array(n * 6); geo.setAttribute('position', new THREE.BufferAttribute(this.pos, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(n * 6), 3)); const ix = []; for (let i = 0; i < n - 1; i++) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); geo.setIndex(ix); this.m = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ color, side: THREE.DoubleSide })); this.m.frustumCulled = false; this.m.castShadow = true; group.add(this.m); this.t = Math.random() * 9; }
  update(dt) {
    const g = this.g, A = Ribbon.a, S = Ribbon.s, D = Ribbon.d; g.updateWorldMatrix(true, false); A.copy(this.at); (this.an || g).localToWorld(A); const sc = g.scale.y, L = this.len * sc; this.t += dt; if (!this.on || A.distanceToSquared(this.p[0]) > 9) { this.on = 1; this.p.forEach((q, i) => { q.copy(A); q.y -= i * L; this.o[i].copy(q); }); }
    S.set(1, 0, 0).transformDirection(g.matrixWorld); const f = Math.min(1.6, dt * 60); for (let i = 1; i < this.N; i++) { const q = this.p[i], o = this.o[i]; D.copy(q).sub(o).multiplyScalar(.93); o.copy(q); q.add(D); q.y -= .0042 * f; q.x += Math.sin(this.t * 3.1 + i * .8) * .0016 * f; q.z += Math.cos(this.t * 2.3 + i) * .0014 * f; } this.p[0].copy(A); D.set(0, 0, -1).transformDirection(g.matrixWorld);
    for (let k = 0; k < 4; k++) for (let i = 1; i < this.N; i++) { const a = this.p[i - 1], b = this.p[i], dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z, l = Math.hypot(dx, dy, dz) || 1e-4, m = L / l; b.set(a.x + dx * m, a.y + dy * m, a.z + dz * m); const back = (b.x - A.x) * D.x + (b.z - A.z) * D.z, need = .02 * sc * Math.min(i, 3) + .02; if (back < need) { b.x += D.x * (need - back); b.z += D.z * (need - back); } }
    for (let i = 0; i < this.N; i++) for (const s of [0, 1]) { const w = this.w * sc * (s ? .5 : -.5) * (1 - i * .03); A.copy(this.p[i]).addScaledVector(S, w); g.worldToLocal(A); A.toArray(this.pos, (i * 2 + s) * 3); } const G = this.m.geometry; G.attributes.position.needsUpdate = true; G.computeVertexNormals();
  }
}
Ribbon.a = new THREE.Vector3(); Ribbon.s = new THREE.Vector3(); Ribbon.d = new THREE.Vector3();
const INV = BONES.map(n => new THREE.Matrix4().makeTranslation(...REST[n].map(v => -v))), bodies = new Map();
export const lookKey = L => JSON.stringify(L, Object.keys(L).filter(k => k !== 'iris' && k !== 'acc').sort().concat(L.tx ? ['skin', 'shirt', 'pants'] : []));
export const normLook = l => { let L = typeof l === 'string' ? LOOKS[l] : l; if (L.eye && !L.foe && L.tx?.skin !== TX.metal) L = { ...L, foe: 1, big: 1.4, jaw: 1.14, tx: L.tx || { skin: TX.stone, shirt: TX.stone }, pads: L.pads || L.belt || L.pants, horns: L.horns || L.band, hs: L.topknot ? 'knot' : L.hs }; return L; };
// Baked bodies come from assets/bodies.bin. A look that is not in the pack is sculpted on the spot.
export function bodyFor(L, lod = 0) { const k = lookKey(L); if (!bodies.has(k)) { const g = sculpt(L, L.coat || L.helmet ? 1.15 : 1.6).geo(); bodies.set(k, [g, g]); } const b = bodies.get(k); if (!b[lod].isBufferGeometry) b[lod] = unpack(b[lod]); return b[lod]; }
// The same pack holds the animals
export function clayFor(k, make) { if (!bodies.has(k)) { const g = make().geo(); bodies.set(k, [g, g]); } const b = bodies.get(k); if (!b[0].isBufferGeometry) b[0] = unpack(b[0]); return b[0]; }
export const putBody = (k, g) => bodies.set(k, [g, g]);
function unpack([buf, o, v, n]) {
  const P = new Int16Array(buf, o, v * 3); o += v * 6; const N = new Int8Array(buf, o, v * 3); o += v * 3 + v * 3 % 2; const C = new Uint8Array(buf, o, v * 3); o += v * 3 + v * 3 % 2; const S = new Uint8Array(buf, o, v * 4); o += v * 4; const I = new Uint16Array(buf, o, n), p = new Float32Array(v * 3), q = new Int8Array(v * 4), c = new Float32Array(v * 3), t = new Float32Array(v), si = new Uint8Array(v * 4), sw = new Uint8Array(v * 4);
  for (let i = 0; i < v; i++) { for (let a = 0; a < 3; a++) { p[i * 3 + a] = P[i + a * v] / 9500; q[i * 4 + a] = N[i + a * v]; c[i * 3 + a] = (C[i + a * v] / 255) ** 2; } t[i] = S[i]; si[i * 4] = S[i + v]; si[i * 4 + 1] = S[i + v * 2]; sw[i * 4] = S[i + v * 3]; sw[i * 4 + 1] = 255 - S[i + v * 3]; }
  const g = new THREE.BufferGeometry(), at = (k, a, z, m) => g.setAttribute(k, new THREE.BufferAttribute(a, z, m)); at('position', p, 3); at('normal', q, 4, true); at('color', c, 3); at('aT', t, 1); at('skinIndex', si, 4); at('skinWeight', sw, 4, true); g.setIndex(new THREE.BufferAttribute(I, 1)); g.boundingSphere = BALL.clone(); return g;
}
export async function loadBodies(url) { try { const r = await fetch(url).then(r => r.ok ? r.blob() : Promise.reject(r.status)).catch(async () => { const { data } = await import('../../assets/bodies.js'); return new Blob([Uint8Array.from(atob(data), c => c.charCodeAt(0))]); }), b = await new Response(r.stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(), h = new Uint32Array(b, 0, 1)[0], base = 4 + h; for (const { k, m } of JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, h)))) if (!bodies.has(k)) bodies.set(k, m.map(([o, v, n]) => [b, base + o, v, n])); } catch (e) { console.warn('Character pack not loaded, sculpting instead', e); } }
const BALL = new THREE.Sphere(new THREE.Vector3(0, 1.1, 0), 1.9);
export class Avatar {
  constructor(look = LOOKS.rookie, scale = 1) {
    const L = normLook(look); this.look = L;
    this.group = new THREE.Group(); this.body = new THREE.Group(); this.group.add(this.body); this.group.scale.setScalar(scale);
    this.mat = surface(); this.mat.defines = { ...this.mat.defines, FIGURE: '' }; this.sq = 1; this.sv = 0; this.t = Math.random() * 9; this.phase = 0; this.act = null; this.flash = 0; this.parts = {};
    const bot = L.eye && !L.foe; for (const n of BONES) { const b = this.parts[n] = new THREE.Bone(), o = REST[n], up = n.endsWith('2') ? n.slice(0, -1) : null, r = up ? REST[up] : [0, 0, 0]; b.position.set(o[0] - r[0], o[1] - r[1], o[2] - r[2]); (up ? this.parts[up] : this.body).add(b); }
    this.skin = new THREE.SkinnedMesh(bodyFor(L), this.mat); this.skin.castShadow = this.skin.receiveShadow = true; this.skin.boundingSphere = BALL.clone(); this.skin.onBeforeRender = (r, sc, cam) => { if (cam.isPerspectiveCamera) { const e = this.skin.matrixWorld.elements, c = cam.matrixWorld.elements; this.dist = Math.hypot(e[12] - c[12], e[13] - c[13], e[14] - c[14]) / Math.max(.4, e[5]) * cam.fov / 60; } }; this.body.add(this.skin); this.skin.bind(new THREE.Skeleton(BONES.map(n => this.parts[n]), INV), new THREE.Matrix4());
    this.cloth = []; if (L.scarf) this.cloth.push(new Ribbon(this.group, [.09, 1.23, L.pack ? -.36 : -.16], L.scarf, { n: 7, len: .12, w: .15 })); if (L.cape) this.cloth.push(new Ribbon(this.group, [0, 1.2, -.2], L.cape, { n: 7, len: .15, w: .5 }));
    for (const c of this.cloth) c.an = this.parts.torso; this.fm = new (L.foe || bot ? THREE.MeshBasicMaterial : THREE.MeshStandardMaterial)({ ...(L.foe || bot ? {} : { roughness: .42, envMapIntensity: .8 }), map: faceSheet(L).clone(), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1 }); this.fm.map.repeat.set(.25, 1 / 3); if (L.foe || bot) this.fm.color.setScalar(1.6); this.face = new THREE.Mesh(bot ? flatFace : facePatch(L), this.fm); this.face.position.set(0, .28, 0); this.face.receiveShadow = true; if (bot) this.face.position.set(0, .3, .285); this.parts.head.add(this.face); this.blink = 1 + Math.random() * 3; this.mood = null; this.emo = null; this.lean = 0; this.ly = null;
    const P = this.parts; P.head.scale.setScalar(1.06);
    if (L.acc) wear(this, L.acc);
    this.hand = new THREE.Group(); this.hand.position.set(.03, -.35, .06); this.parts.armR2.add(this.hand);
    this.shadow = blob(1.1); this.shadow.position.y = .03; this.group.add(this.shadow);
  }
  // Moods change the face, the posture and the bubble. dur 0 keeps the mood until it is changed.
  feel(k, dur = 2.6, bubble = true) { if (!(k in MOODS)) return; if (!dur) { this.mood = k === 'calm' ? null : k; return; } this.emo = { k, t: 0, dur }; if (bubble && k !== 'calm') { this.bub?.removeFromParent(); this.bub = moodSprite(k); this.bub.position.y = 2.35; this.bub.scale.setScalar(.01); this.group.add(this.bub); this.bt = Math.min(dur, 2.6); this.b0 = this.bt; } }
  hold(mesh) { this.hand.clear(); if (mesh) this.hand.add(mesh); }
  play(name, dur = .4) { this.act = { name, t: 0, dur }; }
  update(dt, s = {}) {
    { const f = this.dist > (this.lod ? 12.5 : 14.5); if (f !== !!this.lod) { this.lod = f; this.skin.geometry = bodyFor(this.look, +f); } } const { armL, armR, legL, legR, armL2, armR2, legL2, legR2, head, torso } = this.parts, v = s.speed || 0, B = this.body; this.t += dt; const run = Math.max(0, Math.min(1, (v - 3) / 5)); this.phase += dt * Math.min(v, 15) * (2.7 - run * 1.02); { const st = Math.floor(this.phase / Math.PI + .5); if (st !== this.st && s.ground && v > 2) { if (this.st != null) this.foot?.(st & 1, run); } this.st = st; }
    // Gait: hips lead, the free leg folds as it passes, the body drops on contact and rises in flight
    const a = Math.min(v / 4.5, 1), ph = this.phase, amp = (.62 + run * .36) * a, sw = Math.sin(ph) * amp, br = Math.sin(this.t * 2.2) * .03, idle = 1 - a, fold = q => (.12 + (.75 + run * 1.05) * Math.max(0, Math.cos(q + .45)) ** 1.4) * a + .05;
    legL.rotation.set(-sw - run * .22 * a, 0, 0); legR.rotation.set(sw - run * .22 * a, 0, 0); armL.rotation.set(sw * (.75 + run * .35) + run * .12, 0, .1 + br + run * .06); armR.rotation.set(-sw * (.75 + run * .35) + run * .12, 0, -.1 - br - run * .06);
    this.sv += (1 - this.sq) * 260 * dt - this.sv * 15 * dt; this.sq = Math.max(.5, Math.min(1.5, this.sq + this.sv * dt)); B.scale.set(1 / Math.sqrt(this.sq), this.sq, 1 / Math.sqrt(this.sq));
    // acceleration tips the body; the head follows a beat later
    if (dt > 0) { const acc = Math.max(-1, Math.min(1, (v - (this.lv || 0)) / dt / 45)); this.lv = v; this.tip = (this.tip || 0) + (acc - (this.tip || 0)) * Math.min(1, dt * 9); this.nod = (this.nod || 0) + ((this.tip || 0) - (this.nod || 0)) * Math.min(1, dt * 5); this.dip = (this.dip || 0) * Math.exp(-7 * dt); }
    const twist = Math.sin(ph) * (.16 + run * .16) * a; torso.rotation.set(run * .1 + br * .4 * idle, twist, 0); head.rotation.set(br - run * .1 - this.nod * .22, -twist * .8, Math.sin(ph) * .03 * a); B.rotation.set(a * .05 + run * .13 + Math.max(0, v - 9) * .025 + this.tip * .24, 0, Math.sin(ph) * .045 * a);
    let eL = -.18 - a * (.35 + run * 1.05) - Math.max(0, -Math.sin(ph)) * .3 * a, eR = -.18 - a * (.35 + run * 1.05) - Math.max(0, Math.sin(ph)) * .3 * a, kL = fold(ph), kR = fold(ph + Math.PI); B.position.set(Math.sin(ph) * .03 * a * (1 - run), (Math.abs(Math.sin(ph)) * (.05 + run * .11) - run * .03) * a, 0);
    if (a < .1) { // standing still is acting too: breathe, shift weight, look about, fidget
      const T = this.t, sh = Math.sin(T * .8); B.position.x = sh * .025; B.rotation.z = sh * .025; legL.rotation.z = -sh * .025 + .05; legR.rotation.z = -sh * .025 - .05; torso.scale.set(1 + br * .35, 1 + br * .25, 1 + br * .6); head.rotation.y = Math.sin(T * .7) * .4 * Math.max(0, Math.sin(T * .31)); head.rotation.x += Math.sin(T * 1.1) * .03; const f = T % 13; if (f > 9 && f < 11.4 && !s.sit) { const q = Math.sin((f - 9) / 2.4 * Math.PI); if ((T / 13 | 0) % 2) { armL.rotation.set(-2.7 * q, 0, .5 * q); armR.rotation.set(-2.7 * q, 0, -.5 * q); torso.rotation.x -= .16 * q; head.rotation.x -= .25 * q; B.position.y += .03 * q; } else { armR.rotation.x = -1.25 * q; eR -= 1 * q; head.rotation.set(.34 * q, -.3 * q, 0); } } } else torso.scale.setScalar(1);
    if (this.dip > .02 && !s.air) { const q = this.dip; B.position.y -= q * .24; legL.rotation.x -= q * .8; legR.rotation.x -= q * .8; kL += q * 1.5; kR += q * 1.5; B.rotation.x += q * .3; armL.rotation.z += q * .7; armR.rotation.z -= q * .7; }
    if (s.skid && !s.air) { B.rotation.x = -.34; legL.rotation.x = -.75; legR.rotation.x = -.25; kL = .2; kR = .9; armL.rotation.set(-.4, 0, 1.1); armR.rotation.set(-.4, 0, -1.1); }
    if (s.ride) { legL.rotation.set(-1.35, 0, .25); legR.rotation.set(-1.35, 0, -.25); armL.rotation.x = armR.rotation.x = -1.15; B.rotation.x = s.lean || .15; kL = kR = 1.3; eL = eR = -.25; }
    else if (s.climb) { const q = Math.sin(this.t * 9) * .5; armL.rotation.x = -2.5 + q; armR.rotation.x = -2.5 - q; legL.rotation.x = -.5 - q; legR.rotation.x = -.5 + q; kL = .7 + q; kR = .7 - q; eL = eR = -.5; }
    else if (s.fly) { B.rotation.x = .25; legL.rotation.x = .3 + br; legR.rotation.x = .15 - br; armL.rotation.z = .5; armR.rotation.z = -.5; }
    else if (s.hover) { const q = Math.sin(this.t * 26) * .12; armL.rotation.set(0, 0, 1.5 + q); armR.rotation.set(0, 0, -1.5 - q); legL.rotation.set(.1, 0, .12); legR.rotation.set(.1, 0, -.12); kL = kR = .5; eL = eR = -.1; }
    else if (s.air) { const vy = s.vy ?? 0, up = Math.max(0, Math.min(1, vy / 8)), dn = Math.max(0, Math.min(1, -vy / 14)), fl = Math.sin(this.t * 21) * dn * .28, side = this.st & 1 ? 1 : -1; armL.rotation.set(-1.5 * up - .5 + dn * .2, 0, .55 + dn * 1.35 + fl); armR.rotation.set(-1.5 * up - .5 + dn * .2, 0, -.55 - dn * 1.35 - fl); legL.rotation.x = side > 0 ? -1.15 * up - .45 : .35 * up - .25; legR.rotation.x = side > 0 ? .35 * up - .25 : -1.15 * up - .45; kL = side > 0 ? 1.4 * up + .55 : .35 + dn * .5; kR = side > 0 ? .35 + dn * .5 : 1.4 * up + .55; legL.rotation.z = .12 * dn; legR.rotation.z = -.12 * dn; eL = eR = -.65 + dn * .3; B.rotation.x = .1 * up + dn * .2 + run * .1; head.rotation.x = -.22 * up + dn * .3; torso.rotation.y = 0; B.position.set(0, 0, 0); }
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
    if (s.care && !A && !s.ride && !s.climb && !s.fly && !s.sit) { const e = { eL, eR, kL, kR }; s.care.pose(this, e, s); ({ eL, eR, kL, kR } = e); }
    armL2.rotation.x = eL; armR2.rotation.x = eR; legL2.rotation.x = kL; legR2.rotation.x = kR;
    { // ease every joint from one pose to the next so states never snap
      const J = this.J ||= [armL, armR, legL, legR, armL2, armR2, legL2, legR2, head, torso].map(o => ({ o, x: 0, y: 0, z: 0 })), q = dt > 0 ? 1 - Math.exp(-(this.act ? 34 : 26) * dt) : 1, spin = this.act && /roll|flip|tumble|spin|whirl/.test(this.act.name); for (const j of J) { const R = j.o.rotation; R.x = j.x += (R.x - j.x) * q; R.y = j.y += (R.y - j.y) * q; R.z = j.z += (R.z - j.z) * q; }
      const b = this.Jb ||= { x: 0, z: 0, y: 0 }; if (spin) { b.x = 0; b.z = 0; b.y = B.position.y; } else { B.rotation.x = b.x += (B.rotation.x - b.x) * q * .8; B.rotation.z = b.z += (B.rotation.z - b.z) * q * .8; B.position.y = b.y += (B.position.y - b.y) * Math.min(1, q * 1.5); } }
    if (this.talking > 0) this.talking -= dt; this.blink -= dt; if (this.blink < -.12) this.blink = 1.5 + Math.random() * 3.5;
    { const n = A?.name, e = this.emo?.k || this.mood, F = n === 'cheer' || s.wave || n === 'dance' ? 2 : n === 'hurt' || n === 'die' ? 3 : n === 'tumble' ? 7 : (n === 'talk' || this.talking > 0) && Math.sin(this.t * 17) > (e ? .25 : -.1) ? 11 : e ? (this.blink < 0 && ![2, 8].includes(MOODS[e]) ? 1 : MOODS[e]) : s.happy ? 2 : this.blink < 0 ? 1 : 0; this.fm.map.offset.set((F % 4) * .25, 1 - ((F / 4 | 0) + 1) / 3); }
    if (this.bub) { this.bt -= dt; const k = Math.min(1, (this.b0 - this.bt) * 6, Math.max(0, this.bt * 5)); this.bub.scale.setScalar(Math.max(.01, k * (.72 + Math.sin(this.t * 6) * .03))); if (this.bt <= 0) { this.bub.removeFromParent(); this.bub = null; } } if (dt > 0 && this.group.parent) for (const c of this.cloth) c.update(dt);
    if (this.flash > 0) { this.flash -= dt; this.mat.emissive.setHex(this.flash > 0 ? this.flashColor || 0xffffff : 0).multiplyScalar(.6); }
  }
  land(p) { this.dip = Math.max(this.dip || 0, p); }
  squash(v) { this.sq = v; this.sv = 0; }
  hit(color = 0xffffff, t = .12) { this.flash = t; this.flashColor = color; }
}
export const trident = () => { const g = new THREE.Group(); g.add(prop([[.07, 1.7, .07, 0, .1, 0, 0x6b3f22], [.12, .1, .12, 0, .88, 0, 0xffc933], [.56, .08, .08, 0, .98, 0, 0xffc933]])); g.add(prop([[.08, .5, .06, 0, 1.24, 0, 0xc8f6ff], [.07, .38, .06, -.24, 1.18, 0, 0xc8f6ff], [.07, .38, .06, .24, 1.18, 0, 0xc8f6ff]], 1)); g.rotation.x = Math.PI / 2; return g; };
export const ANIMALS = ['sheep', 'cow', 'dog', 'pig', 'chicken', 'fox', 'deer'];
const fur = surface(); fur.defines = { ...fur.defines, FIGURE: '' };
export class Animal {
  constructor(kind = 'sheep') {
    if (!ANIMALS.includes(kind)) kind = 'sheep'; const s = kind === 'chicken' ? .5 : kind === 'cow' ? 1.15 : kind === 'fox' || kind === 'dog' ? .7 : kind === 'deer' ? 1 : .9, bird = kind === 'chicken'; this.group = new THREE.Group(); const b = new THREE.Bone(); this.group.add(b); this.root = b;
    this.legs = FARM_LEGS.map(([x, z]) => { const l = new THREE.Bone(); l.position.set(bird ? x * .7 : x, .56, bird ? 0 : z); b.add(l); return l; }); const m = new THREE.SkinnedMesh(clayFor('farm:' + kind, () => farmClay(kind, 1.5)), fur); m.castShadow = m.receiveShadow = true; m.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, .8, 0), 1.7); this.group.add(m); this.group.updateMatrixWorld(true); m.bind(new THREE.Skeleton([b, ...this.legs]), new THREE.Matrix4());
    this.group.add(blob(1.2)); this.group.scale.setScalar(s); this.t = 0; this.i = Math.random() * 9;
  }
  update(dt, { speed = 0 }) { this.t += dt * speed * 4; this.i += dt; const k = Math.min(speed, 1), w = Math.sin(this.t) * .6 * k; this.legs.forEach((l, i) => l.rotation.x = (i % 3 ? -w : w)); this.root.position.y = Math.abs(Math.sin(this.t)) * .06 * k; this.root.rotation.set(Math.sin(this.i * 1.7) * .02, 0, Math.sin(this.t) * .04 * k); }
}
