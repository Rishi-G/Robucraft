// Sculpting kit: soft boxes, balls, tapered cylinders, cones, gables and weathered rock, all merged into one mesh.
// Each entry is [w, h, d, x, y, z, colour, texture, roundness, options]. Options: s (shape), rx ry rz (turn),
// t (top size), b (bottom size), q (quarter turns), n (detail), bend, shade (darken towards the bottom).
import * as THREE from 'three';
import { pushBox, guess, TX } from './toy.js';
const cache = new Map(), v = new THREE.Vector3(), n = new THREE.Vector3(), E = new THREE.Euler(), Q = new THREE.Quaternion(), Q2 = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), c = new THREE.Color();
const pack = g => ({ p: g.attributes.position.array, n: g.attributes.normal.array, i: g.index ? g.index.array : Uint16Array.from({ length: g.attributes.position.count }, (_, k) => k) });
const lathe = (pts, seg) => { const g = new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), seg); return pack(g); };
export const lump = (x, y, z, s = 0) => Math.sin(x * 5.1 + s) * Math.sin(y * 4.3 + s * 1.7) * Math.sin(z * 4.7 - s) * .6 + Math.sin(x * 9.7 - s * 2) * Math.sin(y * 8.9) * Math.sin(z * 10.3 + s) * .3;
function unit(s, k) {
  const key = s + k; if (cache.has(key)) return cache.get(key); let g; const hi = k || 12;
  if (s === 'ball') g = pack(new THREE.SphereGeometry(.5, hi, Math.max(6, hi * .7 | 0)));
  else if (s === 'cyl') g = lathe([[0, -.5], [.4, -.5], [.47, -.475], [.5, -.43], [.5, .43], [.47, .475], [.4, .5], [0, .5]], hi);
  else if (s === 'cone') g = lathe([[0, -.5], [.44, -.5], [.5, -.46], [.02, .5], [0, .5]], hi);
  else if (s === 'pipe') g = pack(new THREE.TorusGeometry(.42, .08, 8, hi + 8).rotateX(Math.PI / 2));
  else if (s === 'dome') g = lathe([[0, 0], [.5, 0], [.49, .1], [.43, .25], [.3, .4], [.15, .477], [0, .5]], hi);
  else if (s === 'gable') { const P = [[-.5, -.5, .5], [.5, -.5, .5], [0, .5, .5], [.5, -.5, -.5], [-.5, -.5, -.5], [0, .5, -.5], [-.5, -.5, -.5], [-.5, -.5, .5], [0, .5, .5], [0, .5, -.5], [.5, -.5, .5], [.5, -.5, -.5], [0, .5, -.5], [0, .5, .5]], l = Math.SQRT1_2, N = [[0, 0, 1], [0, 0, 1], [0, 0, 1], [0, 0, -1], [0, 0, -1], [0, 0, -1], ...Array(4).fill([-l, l, 0]), ...Array(4).fill([l, l, 0])]; g = { p: P.flat(), n: N.flat(), i: [0, 1, 2, 3, 4, 5, 6, 7, 8, 6, 8, 9, 10, 11, 12, 10, 12, 13] }; }
  else if (s === 'rock' || s === 'leaf') { let q = new THREE.IcosahedronGeometry(.5, s === 'rock' ? (k > 50 ? 1 : 2) : k > 50 ? 1 : 2); const P = q.attributes.position; for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).normalize(); const w = s === 'rock' ? 1 + lump(v.x, v.y, v.z, hi) * .42 - Math.max(0, -v.y - .5) * .5 : 1 + Math.abs(Math.sin(v.x * 7 + hi) * Math.sin(v.y * 6.4) * Math.sin(v.z * 7.6 + hi)) * .26 + lump(v.x, v.y, v.z, hi) * .12; let m = .5 * w; if (s === 'rock') m = Math.round(m * 22) / 22 * .5 + m * .5; P.setXYZ(i, v.x * m, v.y * m, v.z * m); }
    // weld so the light rolls over the form
    const map = new Map(), pos = [], idx = []; for (let i = 0; i < P.count; i++) { const k2 = [P.getX(i), P.getY(i), P.getZ(i)].map(a => Math.round(a * 1e3)).join(); let j = map.get(k2); if (j == null) { j = pos.length / 3; map.set(k2, j); pos.push(P.getX(i), P.getY(i), P.getZ(i)); } idx.push(j); } q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); q.setIndex(idx); q.computeVertexNormals(); g = pack(q); }
  cache.set(key, g); return g;
}
const softs = new Map();
// A box whose edges are true arcs. k = arc steps per corner.
function soft(k) { if (softs.has(k)) return softs.get(k); const m = 2 * k + 2, g = new THREE.BoxGeometry(2, 2, 2, m - 1, m - 1, m - 1), P = g.attributes.position.array, step = 2 / (m - 1), o = new Float32Array(P.length); for (let i = 0; i < P.length; i++) { const j = Math.round((P[i] + 1) / step), hi = j > k; o[i] = hi ? Math.tan((j - k - 1) / k * Math.PI / 4) || 1e-9 : -Math.tan((k - j) / k * Math.PI / 4) || -1e-9; } const r = { o, i: g.index.array }; softs.set(k, r); return r; }
export function pushShape(out, e) {
  let [w, h, d, x, y, z, hex, tex, round, O = {}] = e; if (O.ghost) return; tex ??= guess(hex); c.setHex(hex); const b = out.p.length / 3, s = O.s || 'box'; E.set(O.rx || 0, O.ry || 0, O.rz || 0, 'YXZ'); Q.setFromEuler(E); if (O.q) Q.premultiply(Q2.setFromAxisAngle(UP, O.q * Math.PI / 2));
  const T = O.t ?? 1, B = O.b ?? 1, sh = O.shade ?? 0, put = (px, py, pz, nx, ny, nz) => { const f = py / h + .5, k = B + (T - B) * f; px *= k; pz *= k; if (T !== B) ny += (B - T) * (w + d) / 4 / h * Math.hypot(nx, nz); if (O.bend) px += O.bend * f * f; v.set(px, py, pz).applyQuaternion(Q); n.set(nx, ny, nz).normalize().applyQuaternion(Q); out.p.push(v.x + x, v.y + y, v.z + z); out.n.push(n.x, n.y, n.z); const m = 1 - sh * (1 - f); out.k.push(c.r * m, c.g * m, c.b * m); out.t.push(tex); };
  if (s === 'box') { const m = Math.min(w, h, d), k = O.n || (m > .24 ? 2 : 1), g = soft(k), r = Math.min(m * .5, m * (typeof round === 'number' ? round : .27)), H = [w / 2 - r, h / 2 - r, d / 2 - r], o = g.o; for (let i = 0; i < o.length; i += 3) { const l = Math.hypot(o[i], o[i + 1], o[i + 2]), a = o[i] / l, e_ = o[i + 1] / l, f = o[i + 2] / l; put(Math.sign(o[i]) * H[0] + a * r, Math.sign(o[i + 1]) * H[1] + e_ * r, Math.sign(o[i + 2]) * H[2] + f * r, a, e_, f); } for (const i of g.i) out.ix.push(i + b); return; }
  const g = unit(s, s === 'rock' || s === 'leaf' ? (O.n ?? Math.abs(Math.round(x * 3 + z * 7)) % 5) + 1 + (Math.max(w, h, d) < 1 ? 60 : 0) : O.n ?? (Math.max(w, d) < .5 ? 8 : Math.max(w, d) < 1.1 ? 10 : undefined)), P = g.p, N = g.n; for (let i = 0; i < P.length; i += 3) put(P[i] * w, P[i + 1] * h, P[i + 2] * d, N[i] / w, N[i + 1] / h, N[i + 2] / d); for (const i of g.i) out.ix.push(i + b);
}
// Older worlds describe foliage, boulders and logs as plain rounded boxes. Give those their natural form too.
const natural = q => { const [w, h, d, , , , , t, r] = q, m = Math.min(w, h, d), M = Math.max(w, h, d); if (q[9]) return q; if (t === TX.leaves && m > .85 && M / m < 1.9 && (r ?? .3) >= .3 && typeof r !== 'boolean') return [...q.slice(0, 9), { s: 'leaf' }]; if (t === TX.stone && typeof r === 'number' && r >= .3 && m > .8 && M / m < 2.2) return [...q.slice(0, 9), { s: 'rock' }]; return q; };
export function boxes(list, round = true) {
  const o = { p: [], n: [], k: [], ix: [], t: [] }; for (let q of list) { q = natural(q); if (q[9]) { const O = q[9]; if ((!O.s || O.s === 'box') && !O.rx && !O.ry && !O.rz && O.t == null && O.b == null && !O.n) { if (!O.ghost) { let [w, h, d, x, y, z, hex, tx, rd] = q; if (O.q & 1) [w, d] = [d, w]; pushBox(o, w, h, d, x, y, z, c.setHex(hex), tx ?? guess(hex), rd ?? round); } continue; } pushShape(o, O.n || O.s ? q : [...q.slice(0, 9), { ...O, n: 1 }]); continue; } const [w, h, d, x, y, z, hex, tx, rd] = q; pushBox(o, w, h, d, x, y, z, c.setHex(hex), tx ?? guess(hex), rd ?? round); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(o.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(o.n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(o.k, 3)); g.setAttribute('aT', new THREE.Float32BufferAttribute(o.t, 1)); g.setIndex(o.ix); return g;
}
