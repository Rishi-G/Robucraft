// Things to play with. Everything here wobbles when brushed and does something when spun into.
import * as THREE from 'three';
import { prop, surface } from './avatar.js';
import { fx, confetti, buzz } from './engine.js';
import { sfx, note } from './audio.js';
import { TX } from './toy.js';
export const ballMesh = (c, r, c2 = 0xfff8ee) => { const g = new THREE.SphereGeometry(r, 20, 14), k = [], a = new THREE.Color(c), b = new THREE.Color(c2), P = g.attributes.position; for (let i = 0; i < P.count; i++) { const q = Math.floor((Math.atan2(P.getX(i), P.getZ(i)) / 6.283 + .5) * 6 + .01) % 2 && Math.abs(P.getY(i)) < r * .93 ? b : a; k.push(q.r, q.g, q.b); } g.setAttribute('color', new THREE.Float32BufferAttribute(k, 3)); g.setAttribute('aT', new THREE.Float32BufferAttribute(new Float32Array(P.count), 1)); const m = new THREE.Mesh(g, ballMat); m.castShadow = m.receiveShadow = true; return m; }; const ballMat = surface({ roughness: .5 });
const MAKE = {
  flower: c => { const L = []; for (const [x, z, h, s] of [[0, 0, .85, 1], [.34, .12, .56, .72], [-.26, .24, .46, .62]]) { L.push([.05, h, .05, x, h / 2, z, 0x3f9a44, TX.leaves, 0, { s: 'cyl', n: 5 }], [.34 * s, .05, .15 * s, x + .13 * s, h * .4, z, 0x4bb85a, TX.leaves, 0, { s: 'ball', n: 5, rz: .5 }], [.34 * s, .05, .15 * s, x - .13 * s, h * .28, z, 0x4bb85a, TX.leaves, 0, { s: 'ball', n: 5, rz: -.5 }], [.19 * s, .13 * s, .19 * s, x, h + .04, z + .03, 0xffc02e, TX.plain, 0, { s: 'ball', n: 8 }]); for (let i = 0; i < 5; i++) { const a = i / 5 * 6.283; L.push([.26 * s, .06 * s, .22 * s, x + Math.cos(a) * .19 * s, h + Math.sin(i * 2) * .01, z + Math.sin(a) * .19 * s, i % 2 ? c : new THREE.Color(c).lerp(new THREE.Color(0xffffff), .2).getHex(), TX.plain, 0, { s: 'ball', n: 6, ry: -a, rz: .35 }]); } } return prop(L); },
  grass: c => prop([[.12, .6, .12, 0, .3, 0, c], [.12, .46, .12, .18, .22, .1, c], [.12, .5, .12, -.17, .24, -.06, c], [.12, .4, .12, .04, .2, -.2, c]]),
  balloon: c => prop([[.03, 1.5, .03, 0, .75, 0, 0xffffff], [.78, .95, .78, 0, 1.92, 0, c, TX.plain, 0, { s: 'ball', b: .8 }], [.16, .14, .16, 0, 1.43, 0, c, TX.plain, 0, { s: 'cone', n: 8 }]]),
  drum: c => prop([[1.3, .9, 1.3, 0, .45, 0, c, TX.wood, 0, { s: 'cyl', n: 18 }], [1.4, .12, 1.4, 0, .12, 0, 0xffc933, TX.gold, 0, { s: 'cyl', n: 18 }], [1.4, .12, 1.4, 0, .82, 0, 0xffc933, TX.gold, 0, { s: 'cyl', n: 18 }], [1.2, .1, 1.2, 0, .92, 0, 0xfff6e0, TX.scales, 0, { s: 'cyl', n: 18 }], ...Array.from({ length: 12 }, (_, i) => [.04, .72, .04, Math.sin(i * .5236) * .67, .47, Math.cos(i * .5236) * .67, 0xfff6e0, TX.fabric, 0, { rz: i % 2 ? .3 : -.3, ry: i * .5236 }])]),
  jelly: c => prop([[1.9, .8, 1.9, 0, .4, 0, c], [1.4, .24, 1.4, 0, .86, 0, 0xffffff]]),
  bell: c => prop([[.16, 2.6, .16, -.9, 1.3, 0, 0x8a4b2a], [.16, 2.6, .16, .9, 1.3, 0, 0x8a4b2a], [2.1, .18, .24, 0, 2.6, 0, 0x8a4b2a], [.7, .7, .7, 0, 1.95, 0, 0xffc933], [.92, .16, .92, 0, 1.6, 0, 0xffc933], [.2, .24, .2, 0, 1.44, 0, 0xc9601a]]),
  pinata: c => prop([[1, .7, .5, 0, 1.6, 0, c], [.44, .5, .44, .56, 2.05, 0, 0xffd23f], [.2, .5, .2, -.32, 1.1, 0, 0x23c9ff], [.2, .5, .2, .32, 1.1, 0, 0x23c9ff], [1.02, .16, .52, 0, 1.7, 0, 0x4be37a], [.05, 2.2, .05, 0, 3, 0, 0xffffff]]),
  snowman: c => prop([[1.1, 1, 1.1, 0, .5, 0, 0xffffff], [.8, .72, .8, 0, 1.28, 0, 0xffffff], [.12, .12, .1, -.16, 1.4, -.38, 0x26262e], [.12, .12, .1, .16, 1.4, -.38, 0x26262e], [.13, .13, .4, 0, 1.24, -.5, 0xff8a1f], [.84, .16, .84, 0, 1, 0, c], [.6, .4, .6, 0, 1.8, 0, c]]),
  cactus: c => prop([[.6, 1.7, .6, 0, .85, 0, c], [.34, .34, .34, .46, .9, 0, c], [.32, .7, .32, .62, 1.24, 0, c], [.34, .34, .34, -.46, .6, 0, c], [.32, .6, .32, -.62, .9, 0, c], [.3, .24, .3, 0, 1.8, 0, 0xff4f87]]),
  ball: c => ballMesh(c, .54),
};
export class Toy {
  constructor(scene, kind, x, y, z, color = 0xff4f87, o = {}) { this.scene = scene; this.kind = kind; this.m = new THREE.Group(); this.in = MAKE[kind](color); this.m.add(this.in); this.m.position.set(x, y, z); if (o.rot) this.in.rotation.y = o.rot; if (kind === 'ball') this.in.position.y = .52; scene.add(this.m); this.c = color; this.a = 0; this.b = 0; this.va = 0; this.vb = 0; this.sq = 1; this.sv = 0; this.y = y; this.r = { flower: .7, grass: .7, balloon: .8, drum: 1.1, jelly: 1.2, bell: 1.3, pinata: 1, snowman: .9, cactus: .8, ball: .8 }[kind]; this.hits = 0; this.vel = new THREE.Vector3(); this.phase = Math.random() * 9; }
  // Returns bits won, if any
  update(dt, pl, world, t) {
    if (this.gone) { if (this.gone > 0 && (this.gone -= dt) <= 0) { this.gone = 0; this.hits = 0; this.m.visible = true; this.sq = .1; } return 0; }
    const p = pl.pos, q = this.m.position, dx = q.x - p.x, dz = q.z - p.z, d = Math.hypot(dx, dz) || .01, dy = p.y - q.y; let won = 0; if (d > 26) return 0;
    const near = d < this.r + .35 && dy > -1.4 && dy < 2.6, spun = pl.whirl > 0 && d < this.r + 1.15 && dy > -1.6 && dy < 2.8 && this.ws !== pl.spinCd;
    if (near && Math.hypot(pl.body.vel.x, pl.body.vel.z) > 1) { this.va += dz / d * 26 * dt; this.vb -= dx / d * 26 * dt; if (!this.tch) { this.tch = 1; if (this.kind === 'bell') sfx('bell'); if (this.kind === 'flower' || this.kind === 'grass') fx.burst(q.x, q.y + .5, q.z, this.c, 3, { v: 1.5, up: 2, s: .1 }); } } else if (!near) this.tch = 0;
    if (spun && !this.sp) { this.sp = 1; this.va += dz / d * 9; this.vb -= dx / d * 9; this.sv += 6; won = this.act(q, dx / d, dz / d); buzz(12); } if (pl.whirl <= 0) this.sp = 0;
    if ((this.kind === 'jelly' || this.kind === 'drum') && d < (this.kind === 'jelly' ? 1.15 : .95) && dy > .3 && dy < 1.25 && pl.body.vel.y < 0) { pl.body.vel.y = this.kind === 'jelly' ? 17 : 13; pl.pop = true; pl.body.grounded = false; pl.av.squash(1.4); this.sq = .45; sfx(this.kind === 'jelly' ? 'boing' : 'drum'); if (pl.hoverMax) pl.fuel = pl.hoverMax; fx.burst(q.x, q.y + 1, q.z, this.c, 10, { v: 4, up: 4 }); buzz(20); }
    if (this.kind === 'ball') { const v = this.vel; if (near && dy < 1.2) { const s = Math.max(4, Math.hypot(pl.body.vel.x, pl.body.vel.z)) * 1.25; v.x = dx / d * s; v.z = dz / d * s; if (v.y < 1) v.y = 3.2; if (!this.k) sfx('pop'); this.k = 1; } else this.k = 0; v.y -= 20 * dt; q.addScaledVector(v, dt); this.in.rotation.x += v.z * dt; this.in.rotation.z -= v.x * dt; const g = world.top(q.x, q.z); if (q.y < g && q.y > g - 2) { q.y = g; v.y = Math.abs(v.y) > 2 ? -v.y * .62 : 0; } v.x *= Math.exp(-.7 * dt); v.z *= Math.exp(-.7 * dt); if (q.y < g - 12 || q.y < -5) { q.set(this.hx ?? 0, this.y + 6, this.hz ?? 0); v.set(0, 0, 0); } }
    const K = this.kind === 'balloon' || this.kind === 'pinata' ? 26 : 90, D = this.kind === 'balloon' ? 2.2 : 5; this.va += (-this.a * K - this.va * D) * dt; this.vb += (-this.b * K - this.vb * D) * dt; this.a += this.va * dt; this.b += this.vb * dt; this.sv += (1 - this.sq) * 220 * dt - this.sv * 9 * dt; this.sq = Math.max(.2, this.sq + this.sv * dt);
    if (this.kind !== 'ball') { const s = Math.sin(t * 1.6 + this.phase) * (this.kind === 'balloon' ? .06 : .025); this.m.rotation.set(Math.max(-1, Math.min(1, this.a + s)), 0, Math.max(-1, Math.min(1, this.b + s))); } this.m.scale.set(1 / Math.sqrt(this.sq), this.sq, 1 / Math.sqrt(this.sq)); return won;
  }
  act(q, x, z) {
    const y = q.y; switch (this.kind) {
      case 'flower': this.in.rotation.y += 1; fx.burst(q.x, y + 1, q.z, this.c, 14, { v: 4, up: 4, s: .16 }); note(Math.random() * 8 | 0); return ++this.hits === 1 ? 1 : 0;
      case 'grass': fx.burst(q.x, y + .4, q.z, this.c, 12, { v: 4, up: 5, s: .13 }); sfx('swing'); return 0;
      case 'balloon': sfx('pop'); confetti(q.x, y + 1.9, q.z, 18, 4); this.m.visible = false; this.gone = 14; return 1;
      case 'drum': sfx('drum'); this.sq = .7; return 0; case 'jelly': sfx('boing'); this.sq = 1.4; return 0;
      case 'bell': sfx('bell'); return ++this.hits === 1 ? 5 : 0;
      case 'pinata': sfx('crate'); fx.burst(q.x, y + 1.6, q.z, this.c, 10, { v: 5, up: 5 }); if (++this.hits >= 3) { confetti(q.x, y + 1.8, q.z, 50); sfx('win'); this.m.visible = false; this.gone = 30; return 12; } return 0;
      case 'snowman': fx.burst(q.x, y + 1, q.z, 0xffffff, 26, { v: 6, up: 6, s: .3 }); sfx('crate'); this.m.visible = false; this.gone = -1; return 3;
      case 'cactus': fx.burst(q.x, y + 1, q.z, this.c, 14, { v: 5, up: 6, s: .22 }); sfx('crate'); this.m.visible = false; this.gone = -1; return 2;
      case 'ball': this.vel.set(x * 17, 8, z * 17); sfx('drum'); return 0;
    } return 0;
  }
}
// A small lost robot, original to Robucraft: round lamp head, one antenna, painted belly
export const BOTC = [0xff4f87, 0xffb01f, 0x23c9ff, 0x4be37a, 0xa86bff];
export function lostBot(i = 0) {
  const c = BOTC[i % 5], g = new THREE.Group(), body = prop([[.5, .46, .4, 0, .5, 0, c], [.3, .24, .06, 0, .5, .2, 0xfff6e0], [.18, .26, .22, -.14, .14, 0, 0x3b3178], [.18, .26, .22, .14, .14, 0, 0x3b3178]]), head = prop([[.74, .56, .6, 0, .28, 0, 0xfff6e0], [.6, .36, .08, 0, .28, .29, 0x2a2160], [.1, .3, .1, 0, .66, 0, 0x3b3178], [.22, .22, .22, 0, .86, 0, c], [.12, .24, .24, -.4, .28, 0, c], [.12, .24, .24, .4, .28, 0, c]]), eyes = prop([[.11, .15, .03, -.13, .3, .345, 0xffe07a], [.11, .15, .03, .13, .3, .345, 0xffe07a]], 1); head.add(eyes); head.position.y = .74; g.add(body, head);
  const arm = s => { const a = prop([[.15, .38, .16, 0, -.16, 0, c]]); a.position.set(s * .33, .68, 0); g.add(a); return a; }, L = arm(1), R = arm(-1); g.t = Math.random() * 9;
  g.update = (dt, mood = 'sos') => { g.t += dt; const t = g.t; if (mood === 'dance') { body.rotation.y = Math.sin(t * 6) * .4; head.rotation.z = Math.sin(t * 6) * .25; head.position.y = .74 + Math.abs(Math.sin(t * 6)) * .06; L.rotation.z = 1.6 + Math.sin(t * 12) * .8; R.rotation.z = -1.6 + Math.sin(t * 12) * .8; } else if (mood === 'wave') { L.rotation.z = 2.4 + Math.sin(t * 11) * .5; R.rotation.z = -.2; head.rotation.z = Math.sin(t * 3) * .12; } else { L.rotation.z = 2.7 + Math.sin(t * 13) * .4; R.rotation.z = -2.7 - Math.sin(t * 13) * .4; head.rotation.y = Math.sin(t * 2) * .5; head.position.y = .74 + Math.abs(Math.sin(t * 7)) * .05; } }; return g;
}
