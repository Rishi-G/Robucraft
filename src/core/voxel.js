// Voxel world: flat-coloured blocks, baked ambient occlusion, 16x16 chunks.
// No textures and no shadow maps, so it stays quick on phones and old laptops.
import * as THREE from 'three';
import { surface, TX } from './toy.js';

const D = (name, color, o = {}) => ({ name, color, ...o });
export const BLOCKS = [
  null,
  D('Grass', 0xa8703f, { top: 0x6fd35a }), D('Dirt', 0xa8703f), D('Stone', 0x8f95a3), D('Sand', 0xffe09a),
  D('Water', 0x2cc4f0, { alpha: 1, liquid: 1 }), D('Log', 0x7a5236), D('Leaves', 0x3fbf5c), D('Planks', 0xc58f55),
  D('Brick', 0xb9573f), D('Snow', 0xf2f7ff), D('Ice', 0x9fd8f5), D('Lava', 0xff6a1a, { glow: 1, liquid: 1, hurt: 1 }),
  D('Gold', 0xffc933), D('Glass', 0xc6eefc, { alpha: 1 }), D('Dark stone', 0x4d5164), D('Obsidian', 0x2a2438),
  D('Crystal', 0x5df0e0, { glow: 1 }), D('Red', 0xe04848), D('Blue', 0x3f6fe0), D('Yellow', 0xffd84a),
  D('White', 0xfafafa), D('Black', 0x26262e), D('Pink', 0xff8fc0), D('Lamp', 0xffe6a0, { glow: 1 }),
  D('Marble', 0xe4e0d8), D('Path', 0xb9a27c), D('Purple', 0x8d5be0), D('Orange', 0xff9331), D('Green', 0x3dbb5e),
  D('Vines', 0x2f7d3c, { climb: 1 }), D('Blossom', 0xff9ccb), D('Rune', 0xb77bff, { glow: 1 }),
];
export const B = {};
BLOCKS.forEach((b, i) => { if (b) B[b.name.toLowerCase().replace(/ /g, '')] = i; });
const N = BLOCKS.length;
const OPAQUE = new Uint8Array(256), SOLID = new Uint8Array(256), KIND = new Uint8Array(256);
for (let i = 1; i < N; i++) { const b = BLOCKS[i]; OPAQUE[i] = b.alpha ? 0 : 1; SOLID[i] = b.liquid ? 0 : 1; KIND[i] = b.alpha ? 2 : b.glow ? 1 : 0; }

const col = new THREE.Color();
const RGB = BLOCKS.map(b => b && [b.top ?? b.color, b.color].map(h => { col.setHex(h); return [col.r, col.g, col.b]; }));

export const hash = (x, y, z = 0) => { let h = (x * 374761393 + y * 668265263 + z * 2147483647) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
export function rng(seed) { let s = seed >>> 0 || 1; return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
export function noise2(x, z, seed = 0) {
  const xi = Math.floor(x), zi = Math.floor(z), f = t => t * t * (3 - 2 * t), u = f(x - xi), v = f(z - zi);
  const a = hash(xi, zi, seed), b = hash(xi + 1, zi, seed), c = hash(xi, zi + 1, seed), d = hash(xi + 1, zi + 1, seed);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
export const fbm = (x, z, s = 0) => noise2(x, z, s) * .6 + noise2(x * 2.1, z * 2.1, s + 7) * .27 + noise2(x * 4.3, z * 4.3, s + 13) * .13;

// dir, corners, and the light each side gets
const F = [
  { d: [0, 1, 0], s: 1, c: [[0, 1, 1], [1, 1, 1], [1, 1, 0], [0, 1, 0]] },
  { d: [0, -1, 0], s: .8, c: [[0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1]] },
  { d: [1, 0, 0], s: .92, c: [[1, 0, 1], [1, 0, 0], [1, 1, 0], [1, 1, 1]] },
  { d: [-1, 0, 0], s: .9, c: [[0, 0, 0], [0, 0, 1], [0, 1, 1], [0, 1, 0]] },
  { d: [0, 0, 1], s: .96, c: [[0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]] },
  { d: [0, 0, -1], s: .86, c: [[1, 0, 0], [0, 0, 0], [0, 1, 0], [1, 1, 0]] },
];
const AO = [.5, .7, .86, 1], C = 16;

// Which texture each block wears: [top, sides]
const FT = BLOCKS.map(b => { if (!b) return null; const n = b.name, m = { Grass: ['grass', 'turf'], Dirt: 'dirt', Stone: 'stone', Sand: 'sand', Water: 'ice', Log: 'bark', Leaves: 'leaves', Planks: 'wood', Brick: 'brick', Snow: 'snow', Ice: 'ice', Lava: 'crust', Gold: 'gold', Glass: 'plain', 'Dark stone': 'paving', Obsidian: 'crust', Crystal: 'crystal', Lamp: 'plain', Marble: 'marble', Path: 'paving', Vines: 'leaves', Blossom: 'leaves', Rune: 'panel', White: 'plaster', Black: 'metal', Red: 'tiles', Blue: 'tiles', Purple: 'panel', Yellow: 'plaster', Orange: 'leaves', Green: 'leaves', Pink: 'frosting' }[n] || 'plain'; return [].concat(m, m).slice(0, 2).map(k => TX[k]); });
export const voxelMats = {
  0: surface({}, 'voxel'),
  1: new THREE.MeshBasicMaterial({ vertexColors: true }),
  2: surface({ transparent: true, opacity: .72, depthWrite: false }, 'voxel'),
};

export class VoxelWorld {
  constructor(sx, sy, sz) {
    Object.assign(this, { sx, sy, sz });
    this.data = new Uint8Array(sx * sy * sz);
    this.group = new THREE.Group();
    this.cx = Math.ceil(sx / C); this.cz = Math.ceil(sz / C);
    this.chunks = new Map(); this.dirty = new Set();
    this.boxes = []; // moving or temporary solid boxes
    this.live = false;
  }
  i(x, y, z) { return (y * this.sz + z) * this.sx + x; }
  inside(x, y, z) { return x >= 0 && y >= 0 && z >= 0 && x < this.sx && y < this.sy && z < this.sz; }
  get(x, y, z) { return this.inside(x, y, z) ? this.data[this.i(x, y, z)] : 0; }
  at(x, y, z) { return this.get(Math.floor(x), Math.floor(y), Math.floor(z)); }
  solid(x, y, z) { return SOLID[this.get(x, y, z)] === 1; }
  set(x, y, z, id) {
    if (!this.inside(x, y, z)) return false;
    const k = this.i(x, y, z); if (this.data[k] === id) return false;
    this.data[k] = id;
    if (this.live) { const a = x >> 4, b = z >> 4, X = x & 15, Z = z & 15;
      for (let i = X ? 0 : -1; i <= (X === 15 ? 1 : 0); i++) for (let j = Z ? 0 : -1; j <= (Z === 15 ? 1 : 0); j++) this.mark(a + i, b + j); }
    return true;
  }
  mark(a, b) { if (a >= 0 && b >= 0 && a < this.cx && b < this.cz) this.dirty.add(b * this.cx + a); }
  fill(x0, y0, z0, x1, y1, z1, id) { for (let y = y0; y <= y1; y++) for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) this.set(x, y, z, id); }
  top(x, z) { x = Math.floor(x); z = Math.floor(z); for (let y = this.sy - 1; y >= 0; y--) if (this.solid(x, y, z)) return y + 1; return 0; }
  buildAll() { for (let k = 0; k < this.cx * this.cz; k++) this.dirty.add(k); this.flush(1e9); this.live = true; }
  flush(max = 3) { for (const k of this.dirty) { if (max-- <= 0) break; this.dirty.delete(k); this.mesh(k); } }
  mesh(k) {
    const old = this.chunks.get(k); if (old) for (const m of old) { this.group.remove(m); m.geometry.dispose(); }
    const X0 = (k % this.cx) * C, Z0 = Math.floor(k / this.cx) * C, out = [0, 1, 2].map(() => ({ p: [], n: [], c: [], ix: [], t: [] }));
    const g = (x, y, z) => OPAQUE[this.get(x, y, z)];
    for (let z = Z0; z < Math.min(Z0 + C, this.sz); z++) for (let x = X0; x < Math.min(X0 + C, this.sx); x++) for (let y = 0; y < this.sy; y++) {
      const id = this.data[this.i(x, y, z)]; if (!id) continue;
      const kind = KIND[id], o = out[kind], jit = kind === 1 ? 1 : .94 + hash(x, y, z) * .12, liq = BLOCKS[id].liquid && this.get(x, y + 1, z) !== id;
      for (let f = 0; f < 6; f++) {
        const { d, c, s } = F[f], nx = x + d[0], ny = y + d[1], nz = z + d[2];
        if (ny < 0) continue;
        const nb = this.get(nx, ny, nz); if (OPAQUE[nb] || (kind === 2 && nb === id)) continue;
        const rgb = RGB[id][f === 0 ? 0 : 1], base = o.p.length / 3, ao = [];
        for (let v = 0; v < 4; v++) {
          const q = c[v]; let a = 3;
          if (kind === 0) {
            const ax = d[0] ? 1 : 0, t1 = [0, 0, 0], t2 = [0, 0, 0], u = ax, w = d[2] ? 1 : 2;
            t1[u] = q[u] ? 1 : -1; t2[w] = q[w] ? 1 : -1;
            const s1 = g(nx + t1[0], ny + t1[1], nz + t1[2]), s2 = g(nx + t2[0], ny + t2[1], nz + t2[2]);
            a = s1 && s2 ? 0 : 3 - s1 - s2 - g(nx + t1[0] + t2[0], ny + t1[1] + t2[1], nz + t1[2] + t2[2]);
          }
          ao.push(a); const l = AO[a] * jit * (kind === 1 ? .8 + s * .25 : s);
          o.p.push(x + q[0], y + (liq && q[1] ? .86 : q[1]), z + q[2]); o.n.push(d[0], d[1], d[2]); o.c.push(rgb[0] * l, rgb[1] * l, rgb[2] * l); o.t.push(FT[id][f === 0 ? 0 : 1]);
        }
        if (ao[0] + ao[2] > ao[1] + ao[3]) o.ix.push(base, base + 1, base + 2, base, base + 2, base + 3);
        else o.ix.push(base + 1, base + 2, base + 3, base + 1, base + 3, base);
      }
    }
    const ms = [];
    out.forEach((o, kind) => {
      if (!o.ix.length) return; const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(o.p, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(o.n, 3));
      geo.setAttribute('color', new THREE.Float32BufferAttribute(o.c, 3)); geo.setAttribute('aT', new THREE.Float32BufferAttribute(o.t, 1)); geo.setIndex(o.ix); geo.computeBoundingSphere();
      const m = new THREE.Mesh(geo, voxelMats[kind]); m.matrixAutoUpdate = false; if (kind === 0) m.castShadow = m.receiveShadow = true; this.group.add(m); ms.push(m);
    });
    this.chunks.set(k, ms);
  }
  // Grid raycast. Returns the block hit and the empty cell in front of it.
  ray(o, d, max, test = id => SOLID[id]) {
    let x = Math.floor(o.x), y = Math.floor(o.y), z = Math.floor(o.z), px = x, py = y, pz = z, t = 0;
    const sx = Math.sign(d.x), sy = Math.sign(d.y), sz = Math.sign(d.z), dx = Math.abs(1 / d.x), dy = Math.abs(1 / d.y), dz = Math.abs(1 / d.z);
    let tx = d.x ? (sx > 0 ? x + 1 - o.x : o.x - x) * dx : Infinity, ty = d.y ? (sy > 0 ? y + 1 - o.y : o.y - y) * dy : Infinity, tz = d.z ? (sz > 0 ? z + 1 - o.z : o.z - z) * dz : Infinity;
    while (t <= max) {
      const id = this.get(x, y, z); if (id && test(id)) return { x, y, z, id, px, py, pz, t };
      px = x; py = y; pz = z;
      if (tx < ty && tx < tz) { t = tx; tx += dx; x += sx; } else if (ty < tz) { t = ty; ty += dy; y += sy; } else { t = tz; tz += dz; z += sz; }
    }
    return null;
  }
  dispose() { for (const ms of this.chunks.values()) for (const m of ms) m.geometry.dispose(); }
}

// Box-shaped body that walks on blocks, steps up one block, and rides moving boxes.
export class Body {
  constructor(x, y, z, hw = .32, h = 1.7) { this.pos = new THREE.Vector3(x, y, z); this.vel = new THREE.Vector3(); this.hw = hw; this.h = h; this.grounded = false; this.lift = 0; this.step = 1.05; this.wall = false; this.on = null; }
  hit(w, x, y, z) {
    const e = 1e-4, r = this.hw; this.hb = null;
    for (let j = Math.floor(y + e); j <= Math.floor(y + this.h - e); j++) for (let k = Math.floor(z - r + e); k <= Math.floor(z + r - e); k++) for (let i = Math.floor(x - r + e); i <= Math.floor(x + r - e); i++) if (w.solid(i, j, k)) return true;
    for (const b of this.nb || w.boxes) if (!b.off && x + r > b.x0 && x - r < b.x1 && z + r > b.z0 && z - r < b.z1 && y + this.h > b.y0 + e && y < b.y1 - e) { this.hb = b; return true; }
    return false;
  }
  move(w, dt) {
    this.wall = false; const R = 3 + Math.hypot(this.vel.x, this.vel.z) * dt + this.hw, Pp = this.pos; this.nb = w.boxes.length > 24 ? w.boxes.filter(b => !b.off && b.x1 > Pp.x - R && b.x0 < Pp.x + R && b.z1 > Pp.z - R && b.z0 < Pp.z + R) : null;
    if (this.on && !this.on.off) { this.pos.x += (this.on.vx || 0) * dt; this.pos.z += (this.on.vz || 0) * dt; if (this.on.vy) this.pos.y = this.on.y1; }
    const n = Math.max(1, Math.ceil(Math.max(Math.abs(this.vel.x), Math.abs(this.vel.y), Math.abs(this.vel.z)) * dt / .3)), h = dt / n; this.was = this.grounded; this.grounded = false; this.on = null;
    for (let s = 0; s < n; s++) {
      for (const a of ['x', 'z']) {
        const d = this.vel[a] * h; if (!d) continue; const p = this.pos, nx = a === 'x' ? p.x + d : p.x, nz = a === 'z' ? p.z + d : p.z;
        if (w.height && w.height(nx, nz) - p.y > .85) { this.wall = true; continue; }
        if (!this.hit(w, nx, p.y, nz)) p[a] += d;
        else if (this.step && (this.was || this.grounded) && this.vel.y <= .1 && !this.hit(w, p.x, p.y + this.step, p.z) && !this.hit(w, nx, p.y + this.step, nz)) { p[a] += d; const y0 = p.y; p.y += this.step; let g = 0; while (g < this.step && !this.hit(w, p.x, p.y - .05, p.z)) { p.y -= .05; g += .05; } this.lift -= p.y - y0; }
        else { this.wall = true; }
      }
      const dy = this.vel.y * h, p = this.pos, ny = p.y + dy;
      if (!this.hit(w, p.x, ny, p.z)) p.y = ny;
      else if (dy <= 0) { p.y = this.hb ? this.hb.y1 : Math.min(p.y, Math.floor(ny + 1e-4) + 1); this.on = this.hb; this.vel.y = 0; this.grounded = true; }
      else this.vel.y = 0;
    }
    if (w.height) { const g = w.height(this.pos.x, this.pos.z), p = this.pos; if (p.y <= g || (this.was && this.vel.y <= .5 && p.y - g < .5 && !this.grounded)) { if (p.y < g && g - p.y < 1.2) this.lift -= (g - p.y) * .5; p.y = g; if (this.vel.y < 0) this.vel.y = 0; this.grounded = true; this.on = null; } }
    if (w.resolve) w.resolve(this, dt);
    this.lift *= Math.exp(-14 * dt);
  }
}
