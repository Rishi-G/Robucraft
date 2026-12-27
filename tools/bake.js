// Sculpts every character at full detail, simplifies it, and packs the result into assets/bodies.bin (gzip).
// Run through tools/bake.py with the game served on port 8099. meshopt_simplifier.js is by Arseny Kapoulkine (MIT).
import { MeshoptSimplifier as M } from './meshopt_simplifier.js';
import { LOOKS, normLook, lookKey } from '../src/core/avatar.js';
import '../src/core/people.js';
import { sculpt } from '../src/core/body.js';
import { beastClay, clothClay, farmClay } from '../src/core/fauna.js';
import { ANIMALS } from '../src/core/avatar.js';
import { CHAPTERS } from '../src/worlds/story.js';
const HERO = new Set(['rookie', 'rudra', 'explorer', 'racer', 'ninja', 'royal', 'robot', 'astronaut', 'dino', 'captain', 'kabaad', 'mira']);
const ERA = new Set('rishi vanvasi devkanya mahout rajput raniji kisan babu bengali coolie kotwal marathi dabbawala teacher khadi jawan techie student driver modern bangle metroeng priest scientist'.split(' '));
export async function bake() {
  await M.ready; const parts = [], head = []; let off = 0, tris = [0, 0]; const add = a => { const b = new Uint8Array(a.buffer, a.byteOffset, a.byteLength); parts.push(b); off += b.length; if (off % 2) { parts.push(new Uint8Array(1)); off++; } };
  const jobs = [...Object.entries(LOOKS), ...CHAPTERS.map((c, i) => ['boss' + i, c.boss.look])].map(([n, l]) => { const L = normLook(l); return [lookKey(L), () => sculpt(L, .82), HERO.has(n) ? [17000, 3000] : ERA.has(n) ? [7000, 2200] : [11000, 3000]]; }); for (const k of ['tiger', 'elephant', 'bear', 'raptor', 'horse']) jobs.push(['beast:' + k, () => beastClay(k, .8), [15000]], ['cloth:' + k, () => clothClay(k, .8), [3500]]); for (const k of ANIMALS) jobs.push(['farm:' + k, () => farmClay(k, .8), [5000]]);
  for (const [key, make, lods] of jobs) {
    const C = make(), n = C.p.length / 3, P = new Float32Array(C.p), A = new Float32Array(n * 6), I = new Uint32Array(C.ix), row = { k: key, m: [] }; for (let i = 0; i < n * 3; i++) { A[(i / 3 | 0) * 6 + i % 3] = C.n[i]; A[(i / 3 | 0) * 6 + 3 + i % 3] = C.k[i]; }
    for (const [lod, t] of lods.entries()) {
      const [ix] = M.simplifyWithAttributes(I, P, 3, A, 6, [.35, .35, .35, .25, .25, .25], null, t * 3, .05, []), map = new Int32Array(n).fill(-1); let v = 0; for (const i of ix) if (map[i] < 0) map[i] = v++; const p = new Int16Array(v * 3), q = new Int8Array(v * 3), c = new Uint8Array(v * 3), s = new Uint8Array(v * 4);
      for (let i = 0; i < n; i++) { const j = map[i]; if (j < 0) continue; for (let a = 0; a < 3; a++) { p[j + a * v] = Math.round(P[i * 3 + a] * 9500); q[j + a * v] = Math.round(C.n[i * 3 + a] * 127); c[j + a * v] = Math.round(Math.sqrt(Math.max(0, Math.min(1, C.k[i * 3 + a]))) * 255); } s[j] = C.t[i]; s[j + v] = C.si[i * 4]; s[j + v * 2] = C.si[i * 4 + 1]; s[j + v * 3] = Math.round(C.sw[i * 4] * 255); }
      row.m.push([off, v, ix.length]); tris[lod] += ix.length / 3; add(p); add(q); add(c); add(s); add(Uint16Array.from(ix, i => map[i])); if (v > 65535) throw Error('too many vertices');
    } head.push(row);
  }
  const h = new TextEncoder().encode(JSON.stringify(head)), pad = (4 - h.length % 4) % 4, all = new Blob([new Uint32Array([h.length + pad]), h, new Uint8Array(pad).fill(32), ...parts]), z = new Uint8Array(await new Response(all.stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer()); let s = ''; for (let i = 0; i < z.length; i += 8192) s += String.fromCharCode(...z.subarray(i, i + 8192)); return { looks: head.length, tris, raw: all.size, gz: z.length, data: btoa(s) };
}
