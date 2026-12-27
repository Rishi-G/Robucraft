// Sky Obby: a floating obstacle course with ten checkpoints.
import * as THREE from 'three';
import { VoxelWorld } from '../core/voxel.js';
import { prop } from '../core/avatar.js';
import { Player } from '../core/player.js';
import { G, makeScene, fx, go, register } from '../core/engine.js';
import { input, layout } from '../core/input.js';
import { ui, h } from '../core/ui.js';
import { sfx, music } from '../core/audio.js';
import { save, earn, best } from '../core/save.js';
import { stat, gain } from '../core/progress.js';
const C = [0xff5a52, 0xff9331, 0xffd84a, 0x3dbb5e, 0x1fc7b6, 0x3f6fe0, 0x8d5be0, 0xff8fc0];
class Obby {
  enter() {
    this.scene = makeScene('candy', 170); this.world = new VoxelWorld(1, 1, 1); this.world.buildAll(); this.parts = []; this.kills = []; this.spins = []; this.cps = []; this.z = 0; this.y = 10; this.k = 0; this.build(); music('hub'); this.cp = 0; this.falls = 0; this.time = 0; this.done = false;
    const c = this.cps[0]; this.pl = new Player(this.scene, this.world, save.look, c.x, c.y + .1, c.z); this.pl.yaw = Math.PI; this.pl.dist = 7.5; layout([['jump', 'Jump', 'main']]); input.wantLock = true; ui.banner('Sky Obby', 'Ten checkpoints. Don\'t look down.');
  }
  box(x, y, z, w, hh, d, col, o = {}) { const m = prop([[w, hh, d, 0, 0, 0, col], [w * .98, .05, d * .98, 0, hh / 2, 0, col]]); m.position.set(x, y - hh / 2, z); this.scene.add(m); const b = { x, y, z, w, hh, d, m, x0: x - w / 2, x1: x + w / 2, y0: y - hh, y1: y, z0: z - d / 2, z1: z + d / 2, ...o }; this.world.boxes.push(b); if (o.move || o.fade || o.blink) this.parts.push(b); return b; }
  lava(x, y, z, w, hh, d, o = {}) { const m = prop([[w, hh, d, 0, 0, 0, 0xff3b30]], 1); m.position.set(x, y, z); this.scene.add(m); this.kills.push({ x, y, z, w, hh, d, m, ...o }); }
  check() { const y = this.y, z = this.z + 4, i = this.cps.length; this.box(0, y, z, 7, 1, 6, 0xfff3dc); const f = prop([[.16, 3.4, .16, -2.8, 1.7, 0, 0x171336], [1.3, .8, .1, -2.1, 3, 0, C[i % 8]]]); f.position.set(0, y, z); this.scene.add(f); this.cps.push({ x: 0, y, z, f }); this.z += 7; }
  build() {
    const col = () => C[this.k++ % 8], stages = [
      () => { for (let i = 0; i < 5; i++) { this.box((i % 2 ? 1.8 : -1.8), this.y, this.z + 4, 3, .8, 3, col()); this.z += 5; } },
      () => { for (let i = 0; i < 6; i++) { this.y += 1.3; this.box(Math.sin(i) * 3, this.y, this.z + 3.4, 2.4, .7, 2.4, col()); this.z += 4.2; } },
      () => { this.box(0, this.y, this.z + 12, 4.4, .8, 23, 0x40387c); for (let i = 0; i < 5; i++) this.lava((i % 2 ? 1.1 : -1.1), this.y + .35, this.z + 4 + i * 4.4, 2.4, .7, .8); this.z += 24; },
      () => { for (let i = 0; i < 4; i++) { this.box(0, this.y, this.z + 4.5, 3, .7, 3, col(), { move: 'x', amp: 4, sp: .9 + i * .16, ph: i }); this.z += 5.6; } },
      () => { for (let i = 0; i < 7; i++) { this.box(Math.sin(i * 1.4) * 2.4, this.y, this.z + 3, 2.1, .5, 2.1, 0xffd84a, { fade: 1 }); this.z += 3.7; } },
      () => { this.box(0, this.y, this.z + 9, 9, .8, 17, 0x40387c); for (const [z, s] of [[5, 1.5], [13, -1.8]]) { const m = prop([[8.4, .5, .5, 0, 0, 0, 0xff3b30]], 1); m.position.set(0, this.y + .55, this.z + z); this.scene.add(m); const post = prop([[.8, 1.2, .8, 0, 0, 0, 0x171336]]); post.position.set(0, this.y + .6, this.z + z); this.scene.add(post); this.spins.push({ m, s, r: 4.2 }); } this.z += 18; },
      () => { for (let i = 0; i < 3; i++) { this.box(0, this.y + 2, this.z + 4.4, 3, .7, 3, col(), { move: 'y', amp: 2, sp: 1.1, ph: i * 2 }); this.z += 5; this.box(0, this.y + 2, this.z + 4, 2, .7, 2, col()); this.z += 4.6; } this.y += 2; },
      () => { for (let i = 0; i < 8; i++) { this.box(i % 2 ? 1.4 : -1.4, this.y, this.z + 3, 2.4, .6, 2.6, i % 2 ? 0x1fc7b6 : 0xff8fc0, { blink: i % 2 }); this.z += 3.3; } this.z += .5; },
      () => { for (let i = 0; i < 9; i++) { this.y += 1.15; const a = i * .82; this.box(Math.sin(a) * 5, this.y, this.z + 6.6 - Math.cos(a) * 4.8, 2.4, .6, 2.4, col()); } this.lava(0, this.y - 6, this.z + 6.6, 1.6, 13, 1.6); this.z += 6; },
      () => { this.box(0, this.y, this.z + 7, 1.1, .7, 12, 0xfff3dc); for (let i = 0; i < 3; i++) this.lava(0, this.y + .9, this.z + 4 + i * 3.4, 1.1, 1.1, 1.1, { swing: 3.6, sp: 1.5 + i * .25, ph: i * 1.6 }); this.z += 13; },
    ];
    this.z = -7; this.check(); for (const s of stages) { s(); this.check(); }
    const e = this.cps.at(-1); const t = prop([[1.4, .5, 1.4, 0, .25, 0, 0x171336], [.4, 1, .4, 0, 1, 0, 0xffc933], [1.5, 1, 1, 0, 2, 0, 0xffc933]], 1); t.position.set(0, e.y, e.z + 1.6); this.scene.add(t);
    for (let i = 0; i < 46; i++) { const s = 4 + Math.random() * 9, m = prop([[s, s * .3, s * .7, 0, 0, 0, 0xffffff], [s * .6, s * .3, s * .5, s * .1, s * .2, 0, 0xffffff]]); m.position.set((Math.random() < .5 ? -1 : 1) * (22 + Math.random() * 60), Math.random() * 40 - 8, Math.random() * this.z); this.scene.add(m); }
  }
  die() { const p = this.pl.pos; fx.burst(p.x, p.y + 1, p.z, 0xff5a52, 24, { v: 6, up: 7 }); this.falls++; sfx('hurt'); const c = this.cps[this.cp]; this.pl.tp(c.x, c.y + .2, c.z); this.pl.yaw = Math.PI; for (const b of this.parts) if (b.fade) { b.ft = 0; b.off = false; } }
  update(dt) {
    if (!this.done) this.time += dt; const t = this.time, w = this.pl.pos;
    for (const b of this.parts) {
      if (b.move) { const a = b.move, o = Math.sin(t * b.sp + b.ph) * b.amp, v = Math.cos(t * b.sp + b.ph) * b.amp * b.sp; if (a === 'x') { b.x0 = b.x + o - b.w / 2; b.x1 = b.x0 + b.w; b.vx = v; b.m.position.x = b.x + o; } else { b.y1 = b.y + o; b.y0 = b.y1 - b.hh; b.vy = v || .001; b.m.position.y = b.y1 - b.hh / 2; } }
      if (b.fade) { if (this.pl.body.on === b && !b.ft) b.ft = .001; if (b.ft) { b.ft += dt; b.m.position.x = b.x + (b.ft < .7 ? Math.sin(b.ft * 60) * .06 : 0); b.off = b.ft > .7; if (b.ft > 3.2) { b.ft = 0; b.off = false; } } b.m.visible = !b.off; }
      if (b.blink != null) { const q = (t + b.blink * 1.6) % 3.2; b.off = q > 1.9; b.m.visible = !b.off || (q > 2.9 && Math.sin(t * 40) > 0); b.m.scale.setScalar(q > 1.5 && q < 1.9 ? .94 + Math.sin(t * 40) * .03 : 1); }
    }
    this.pl.update(dt); let dead = w.y < this.cps[this.cp].y - 14;
    for (const k of this.kills) { let x = k.x; if (k.swing) { x += Math.sin(t * k.sp + k.ph) * k.swing; k.m.position.x = x; k.m.rotation.z = -t * 2; } if (Math.abs(w.x - x) < k.w / 2 + .26 && Math.abs(w.z - k.z) < k.d / 2 + .26 && w.y < k.y + k.hh / 2 - .04 && w.y + 1.7 > k.y - k.hh / 2) dead = true; }
    for (const s of this.spins) { s.m.rotation.y += s.s * dt; const a = s.m.rotation.y, dx = w.x - s.m.position.x, dz = w.z - s.m.position.z, u = dx * Math.cos(a) - dz * Math.sin(a), v = dx * Math.sin(a) + dz * Math.cos(a); if (Math.abs(u) < s.r + .2 && Math.abs(v) < .5 && w.y < s.m.position.y + .2 && w.y > s.m.position.y - 2) dead = true; }
    if (dead && !this.done) this.die();
    this.cps.forEach((c, i) => { if (i > this.cp && Math.abs(w.z - c.z) < 3.2 && Math.abs(w.x) < 3.8 && Math.abs(w.y - c.y) < 1.5) { this.cp = i; sfx('coin'); fx.burst(c.x - 2.4, c.y + 3, c.z, 0xffd84a, 22, { up: 6 }); if (i === this.cps.length - 1) this.win(); else ui.toast(`Checkpoint ${i} of 10`); } });
    ui.hud({ left: `Checkpoint ${this.cp}/10\nFalls ${this.falls}`, right: `${this.time.toFixed(1)}s` });
  }
  win() { this.done = true; const rec = best('obby', +this.time.toFixed(1), true), prize = 100 + (this.falls ? 0 : 100); earn(prize); gain(90); stat('clears'); sfx('win'); this.pl.av.play('cheer', 2.5); this.pl.canMove = false; setTimeout(() => G.mode === this && ui.panel('Course complete!', [h('p', { textContent: `${this.time.toFixed(1)}s with ${this.falls} ${this.falls === 1 ? 'fall' : 'falls'}${rec ? ', your best time' : ''}. You earned ${prize} bits.` })], [['Run it again', () => { go('obby'); }, 'go'], ['Hub', () => { go('hub'); }]], { close: false }), 2000); }
}
register('obby', () => new Obby());
