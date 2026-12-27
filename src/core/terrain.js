// Smooth rolling ground with blended grass, sand, rock and paving. Shares the collision interface of VoxelWorld.
import * as THREE from 'three';
import { surface } from './toy.js';
export class Terrain {
  constructor(size, H, paint) { this.size = size; this.height = H; this.paint = paint; this.boxes = []; this.group = new THREE.Group(); this.sx = 1; this.mat = surface({}, 'terrain'); }
  solid() { return false; } get() { return 0; } at() { return 0; } flush() { } dispose() { this.group.traverse(o => o.geometry?.dispose()); }
  top(x, z) { return this.height(x, z); }
  build(step = 1.6, chunk = 40) {
    const S = this.size / 2; for (let cx = -S; cx < S; cx += chunk) for (let cz = -S; cz < S; cz += chunk) {
      const n = Math.round(chunk / step), p = [], nn = [], w = [], c = [], ix = []; let any = false; for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) { const x = cx + i * step, z = cz + j * step, y = this.height(x, z), e = .7; if (y > -2.6) any = true; const hx = this.height(x + e, z) - this.height(x - e, z), hz = this.height(x, z + e) - this.height(x, z - e), l = Math.hypot(hx, 2 * e, hz); p.push(x, y, z); nn.push(-hx / l, 2 * e / l, -hz / l); const t = this.paint(x, z, y, 2 * e / l); w.push(t[0], t[1], t[2], t[3]); const v = t[4] ?? 1; c.push(v, v, v); if (i < n && j < n) { const a = j * (n + 1) + i; ix.push(a, a + n + 1, a + 1, a + 1, a + n + 1, a + n + 2); } }
      if (!any) continue; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nn, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setAttribute('aW', new THREE.Float32BufferAttribute(w, 4)); g.setIndex(ix); g.computeBoundingSphere(); const m = new THREE.Mesh(g, this.mat); m.receiveShadow = true; m.matrixAutoUpdate = false; this.group.add(m); }
  }
  ray(o, d, max) { for (let t = .4; t < max; t += .25) { const x = o.x + d.x * t, y = o.y + d.y * t, z = o.z + d.z * t; if (y < this.height(x, z) + .25) return { t }; for (const b of this.boxes) if (!b.off && !b.thin && x > b.x0 - .15 && x < b.x1 + .15 && y > b.y0 && y < b.y1 + .15 && z > b.z0 - .15 && z < b.z1 + .15) return { t }; } return null; }
}
