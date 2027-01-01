// Smooth rolling ground with blended grass, sand, rock and paving. Shares the collision interface of VoxelWorld.
import * as THREE from 'three';
import { surface } from './toy.js';
export class Terrain {
  constructor(size, H, paint, road) { this.size = size; this.height = H; this.paint = paint; this.boxes = []; this.solids = []; this.group = new THREE.Group(); this.sx = 1; this.mat = surface({}, 'terrain', road); }
  solid() { return false; } get() { return 0; } at() { return 0; } flush() { } dispose() { this.group.traverse(o => o.geometry?.dispose()); }
  // Cars, people and anything else that turns or moves: oriented boxes {x, z, yaw, hw, hl, y0, y1, vx, vz, off}
  resolve(b, dt) {
    const p = b.pos, r = b.hw; for (const s of this.solids) { if (s.off || s === b.self) continue; const dx = p.x - s.x, dz = p.z - s.z, R = s.hw + s.hl + r + .3; if (dx * dx + dz * dz > R * R || p.y >= s.y1 + .02 || p.y + b.h <= s.y0) continue;
      const S = Math.sin(s.yaw), C = Math.cos(s.yaw), lx = dx * C - dz * S, lz = dx * S + dz * C, ox = s.hw + r - Math.abs(lx), oz = s.hl + r - Math.abs(lz); if (ox <= 0 || oz <= 0) continue;
      if (!s.soft && b.vel.y <= .5 && p.y > s.y1 - (.5 + Math.max(0, -b.vel.y) * dt) && ox > .1 && oz > .1) { p.y = s.y1; b.vel.y = 0; b.grounded = true; b.on = s; continue; }
      let nx = 0, nz = 0; if (ox < oz) nx = (Math.sign(lx) || 1) * ox; else nz = (Math.sign(lz) || 1) * oz; const wx = nx * C + nz * S, wz = -nx * S + nz * C, k = s.soft ? Math.min(1, dt * 14) : 1, X = p.x + wx * k, Z = p.z + wz * k; if (!b.hit(this, X, p.y + .02, Z)) { p.x = X; p.z = Z; } const l = Math.hypot(wx, wz) || 1, v = (b.vel.x * wx + b.vel.z * wz) / l; if (v < 0) { b.vel.x -= wx / l * v; b.vel.z -= wz / l * v; } b.wall = b.wall || !s.soft; s.bump = 1; }
  }
  top(x, z) { return this.height(x, z); }
  build(step = 1.6, chunk = 40) {
    const S = this.size / 2; for (let cx = -S; cx < S; cx += chunk) for (let cz = -S; cz < S; cz += chunk) {
      const n = Math.round(chunk / step), p = [], nn = [], w = [], c = [], ix = []; let any = false; for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) { const x = cx + i * step, z = cz + j * step, y = this.height(x, z), e = .7; if (y > -2.6) any = true; const hx = this.height(x + e, z) - this.height(x - e, z), hz = this.height(x, z + e) - this.height(x, z - e), l = Math.hypot(hx, 2 * e, hz); p.push(x, y, z); nn.push(-hx / l, 2 * e / l, -hz / l); const t = this.paint(x, z, y, 2 * e / l); w.push(t[0], t[1], t[2], t[3]); const v = t[4] ?? 1; c.push(v, v, v); if (i < n && j < n) { const a = j * (n + 1) + i; ix.push(a, a + n + 1, a + 1, a + 1, a + n + 1, a + n + 2); } }
      if (!any) continue; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nn, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setAttribute('aW', new THREE.Float32BufferAttribute(w, 4)); g.setIndex(ix); g.computeBoundingSphere(); const m = new THREE.Mesh(g, this.mat); m.receiveShadow = true; m.matrixAutoUpdate = false; this.group.add(m); }
  }
  ray(o, d, max) { for (let t = .4; t < max; t += .25) { const x = o.x + d.x * t, y = o.y + d.y * t, z = o.z + d.z * t; if (y < this.height(x, z) + .25) return { t }; for (const b of this.boxes) if (!b.off && !b.thin && x > b.x0 - .15 && x < b.x1 + .15 && y > b.y0 && y < b.y1 + .15 && z > b.z0 - .15 && z < b.z1 + .15) return { t }; } return null; }
}
