// Digital clay. Characters are described as blended volumes, turned into one smooth skin, and bound to a skeleton.
// Clothes are shells grown outwards from the body underneath, so belts, sashes and collars always fit.
const { hypot, abs, min, max, sin, cos, sqrt } = Math;
export const rc = (ax, ay, az, bx, by, bz, r1, r2 = r1) => { const dx = bx - ax, dy = by - ay, dz = bz - az, l = dx * dx + dy * dy + dz * dz || 1e-9; return (x, y, z) => { const t = max(0, min(1, ((x - ax) * dx + (y - ay) * dy + (z - az) * dz) / l)); return hypot(x - ax - dx * t, y - ay - dy * t, z - az - dz * t) - r1 - (r2 - r1) * t; }; };
export const el = (cx, cy, cz, rx, ry, rz) => { const m = min(rx, ry, rz); return (x, y, z) => { const a = (x - cx) / rx, b = (y - cy) / ry, c = (z - cz) / rz, k = hypot(a, b, c), q = hypot(a / rx, b / ry, c / rz); return k < 1e-4 ? -m : k * (k - 1) / q; }; };
export const rb = (cx, cy, cz, hx, hy, hz, r) => (x, y, z) => { const a = abs(x - cx) - hx + r, b = abs(y - cy) - hy + r, c = abs(z - cz) - hz + r; return hypot(max(a, 0), max(b, 0), max(c, 0)) + min(max(a, b, c), 0) - r; };
export const ring = (cx, cy, cz, R, r, sz = 1) => (x, y, z) => hypot(hypot(x - cx, (z - cz) / sz) - R, y - cy) - r;
const sm = (a, b, k) => { const h = max(k - abs(a - b), 0) / k; return min(a, b) - h * h * k * .25; };
export const mix = (k, ...f) => (x, y, z) => { let d = f[0](x, y, z); for (let i = 1; i < f.length; i++) d = sm(d, f[i](x, y, z), k); return d; };
export const cut = (k, a, b) => (x, y, z) => -sm(-a(x, y, z), b(x, y, z), k); // a without b
export const both = (a, b) => (x, y, z) => max(a(x, y, z), b(x, y, z));
export const grow = (f, r) => (x, y, z) => f(x, y, z) - r;
// a lock of hair, a finger, a strap: a chain of tapering segments [x, y, z, radius]
export const chain = (k, ...p) => mix(k, ...p.slice(1).map((q, i) => rc(p[i][0], p[i][1], p[i][2], q[0], q[1], q[2], p[i][3], q[3])));
export const mirror = f => (x, y, z) => f(abs(x), y, z);
// Surface nets with refinement: vertices slide onto the true surface, normals come from the volume itself
export function skin(f, [x0, y0, z0, x1, y1, z1], s) {
  const nx = Math.ceil((x1 - x0) / s) + 1, ny = Math.ceil((y1 - y0) / s) + 1, nz = Math.ceil((z1 - z0) / s) + 1, D = new Float32Array(nx * ny * nz), B = 4, at = (i, j, k) => i + nx * (j + ny * k), R = B * s * .95;
  for (let k = 0; k < nz; k += B) for (let j = 0; j < ny; j += B) for (let i = 0; i < nx; i += B) { const c = f(x0 + (i + 1.5) * s, y0 + (j + 1.5) * s, z0 + (k + 1.5) * s), far = abs(c) > R * 1.6; for (let c2 = k; c2 < min(nz, k + B); c2++) for (let b = j; b < min(ny, j + B); b++) for (let a = i; a < min(nx, i + B); a++) D[at(a, b, c2)] = far ? c : f(x0 + a * s, y0 + b * s, z0 + c2 * s); }
  const V = new Int32Array(nx * ny * nz).fill(-1), P = [], I = [], o = [0, 0, 0], E = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]], d = new Float32Array(8);
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) { let m = 0; for (let q = 0; q < 8; q++) { d[q] = D[at(i + (q & 1), j + (q >> 1 & 1), k + (q >> 2))]; if (d[q] < 0) m |= 1 << q; } if (!m || m === 255) continue; let n = 0; o[0] = o[1] = o[2] = 0; for (const [a, b] of E) if ((d[a] < 0) !== (d[b] < 0)) { const t = d[a] / (d[a] - d[b]); o[0] += (a & 1) + ((b & 1) - (a & 1)) * t; o[1] += (a >> 1 & 1) + ((b >> 1 & 1) - (a >> 1 & 1)) * t; o[2] += (a >> 2) + ((b >> 2) - (a >> 2)) * t; n++; } V[at(i, j, k)] = P.length / 3; P.push(x0 + (i + o[0] / n) * s, y0 + (j + o[1] / n) * s, z0 + (k + o[2] / n) * s); }
  const quad = (a, b, c, e, flip) => { if (a < 0 || b < 0 || c < 0 || e < 0) return; flip ? I.push(a, c, b, a, e, c) : I.push(a, b, c, a, c, e); };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) { const a = D[at(i, j, k)] < 0; if (a !== D[at(i + 1, j, k)] < 0) quad(V[at(i, j - 1, k - 1)], V[at(i, j, k - 1)], V[at(i, j, k)], V[at(i, j - 1, k)], !a); if (a !== D[at(i, j + 1, k)] < 0) quad(V[at(i - 1, j, k - 1)], V[at(i - 1, j, k)], V[at(i, j, k)], V[at(i, j, k - 1)], !a); if (a !== D[at(i, j, k + 1)] < 0) quad(V[at(i - 1, j - 1, k)], V[at(i, j - 1, k)], V[at(i, j, k)], V[at(i - 1, j, k)], !a); }
  const N = new Float32Array(P.length), e = .0035; for (let q = 0; q < P.length; q += 3) { let x = P[q], y = P[q + 1], z = P[q + 2], a, b, c, l; for (let t = 0; t < 2; t++) { const v = f(x, y, z); a = f(x + e, y, z) - f(x - e, y, z); b = f(x, y + e, z) - f(x, y - e, z); c = f(x, y, z + e) - f(x, y, z - e); l = hypot(a, b, c) || 1; const w = max(-s * .5, min(s * .5, v)); x -= a / l * w; y -= b / l * w; z -= c / l * w; } P[q] = x; P[q + 1] = y; P[q + 2] = z; N[q] = a / l; N[q + 1] = b / l; N[q + 2] = c / l; }
  return { p: P, n: N, i: I };
}
export const S = (a, b, x) => { x = max(0, min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
