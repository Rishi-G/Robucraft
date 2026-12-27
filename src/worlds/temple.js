// Lost Temple: climb, solve, run from the boulder, grab the idol, get out alive.
import * as THREE from 'three';
import { VoxelWorld, B, fbm, hash, rng } from '../core/voxel.js';
import { prop } from '../core/avatar.js';
import { Player } from '../core/player.js';
import { G, makeScene, fx, shake, go, register } from '../core/engine.js';
import { input, layout } from '../core/input.js';
import { ui, h } from '../core/ui.js';
import { sfx, music } from '../core/audio.js';
import { save, earn, best } from '../core/save.js';
import { stat, gain } from '../core/progress.js';
const W = 46, LEN = 236, X = 23, LOW = 12, HI = 21;
const COLS = [['red', B.red], ['blue', B.blue], ['yellow', B.yellow]];
class Temple {
  enter() {
    this.scene = makeScene('jungle', 130); music('temple'); const w = this.world = new VoxelWorld(W, 50, LEN), R = rng(5); this.build(w, R); w.buildAll(); this.scene.add(w.group);
    this.pl = new Player(this.scene, w, save.look === 'rookie' ? 'explorer' : save.look, X, LOW + 1, 8); this.pl.yaw = Math.PI; this.cps = [[X, LOW, 8], [X, LOW, 49], [X, HI, 60], [X, HI, 95], [X, HI, 128], [X, HI, 184]]; this.cp = 0; this.time = 0; this.relics = 0; this.items = []; this.lives = 0; this.done = false; this.seq = [];
    for (const [x, y, z] of [[X + 3, LOW + 3, 24], [X - 3, LOW + 3, 36], [X, HI - 4, 54.4], [X - 7, HI + 1, 64], [X + 7, HI + 1, 88], [X, HI + 2, 109], [X + 2, HI + 1, 140], [X - 2, HI + 1, 163], [X - 6, HI + 1, 200], [X + 2, HI + 4, 216]]) { const m = prop([[.34, .5, .34, 0, 0, 0, 0x5df0e0], [.2, .7, .2, 0, 0, 0, 0xc8fff8]], 1); m.position.set(x, y, z); this.scene.add(m); this.items.push(m); }
    this.tiles = []; for (let z = 97; z < 124; z += 3) for (let i = 0; i < 2; i++) { const x = X - 1.5 + i * 3 + Math.sin(z) * 1.4; if (hash(z, i) > .84) continue; const m = prop([[2.7, .6, 2.7, 0, 0, 0, i ? 0xc7ba98 : 0xb9a884], [2.2, .1, 2.2, 0, .3, 0, 0xd8ccaa]]); m.position.set(x, HI - .3, z + 1.5); this.scene.add(m); const b = { m, x0: x - 1.35, x1: x + 1.35, y0: HI - .6, y1: HI, z0: z + .15, z1: z + 2.85, t: 0 }; w.boxes.push(b); this.tiles.push(b); }
    this.ball = prop([[4.2, 4.2, 4.2, 0, 0, 0, 0x8f8672], [4.8, 3, 3, 0, 0, 0, 0x7d7462], [3, 4.8, 3, 0, 0, 0, 0x857c69], [3, 3, 4.8, 0, 0, 0, 0x968d78]]); this.ball.position.set(X, HI + 2.4, 124); this.ball.visible = false; this.scene.add(this.ball);
    this.idol = new THREE.Group(); this.idol.add(prop([[.8, .3, .8, 0, .15, 0, 0xc98a12], [.5, .7, .4, 0, .65, 0, 0xffc933], [.6, .5, .5, 0, 1.2, 0, 0xffd860], [.9, .16, .3, 0, 1.5, 0, 0xffc933], [.12, .12, .04, -.13, 1.24, .27, 0xe04848], [.12, .12, .04, .13, 1.24, .27, 0xe04848]], 1)); this.idol.position.set(X, HI + 2, 194); this.scene.add(this.idol);
    this.plates = COLS.map(([n, id], i) => ({ n, id, x: X - 6 + i * 6, z: 72 + (i % 2) * 7, on: false })); layout([['jump', 'Jump', 'main'], ['dodge', 'Sprint', 'alt']]); input.wantLock = true; ui.banner('The Lost Temple', 'Find the Sun Idol'); this.say('Hop across the pillars. Hold forward against vines to climb.', 9);
  }
  say(t, n = 6) { ui.hint(t); this.ht = n; }
  build(w, R) {
    const order = this.order = [0, 1, 2].sort(() => Math.random() - .5);
    for (let z = 0; z < LEN; z++) for (let x = 0; x < W; x++) {
      const hall = z >= 58 && z <= 94, hw = hall ? 10 : z > 124 && z < 182 ? 4 : z >= 182 && z < 206 ? 10 : 8, d = Math.abs(x + .5 - X) - hw, f = z < 56 ? LOW : HI, chasm = (z > 15 && z < 46) || (z > 95 && z < 125) || z > 205;
      if (d < 0) { if (chasm) { w.fill(x, 0, z, x, 1, z, B.stone); w.fill(x, 2, z, x, 3, z, B.water); } else { w.fill(x, 0, z, x, f - 2, z, B.stone); w.set(x, f - 1, z, z < 56 ? (hash(x, z) > .8 ? B.path : B.grass) : hash(x, z) > .75 ? B.stone : B.marble); } }
      else { const hh = Math.min(46, Math.floor(f + 4 + d * .9 + fbm(x * .14, z * .14, 4) * 10)); w.fill(x, 0, z, x, hh - 1, z, z > 56 && d < 1 ? B.marble : B.stone); w.set(x, hh, z, B.grass); if (d < 1) for (let y = f; y < hh; y++) if (hash(x > X ? 1 : 0, z >> 1, 8) > .7 && hash(y >> 2, z) > .3) w.set(x, y, z, B.leaves); if (d > 2 && hash(x, z, 3) > .955) { const t = 4 + Math.floor(R() * 4); for (let i = 1; i <= t; i++) w.set(x, hh + i, z, B.log); for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) for (let c = 0; c < 2; c++) if (Math.abs(a) + Math.abs(b) < 4 - c) w.set(x + a, hh + t + c, z + b, B.leaves); } }
    }
    [[0, 18], [2, 22], [3, 26], [0, 29], [-3, 32], [-3, 36], [0, 39], [2, 43]].forEach(([dx, z], i) => { const y = LOW - 1 + (i % 3); w.fill(X + dx - 1, 0, z - 1, X + dx + 1, y - 1, z + 1, B.stone); w.fill(X + dx - 1, y, z - 1, X + dx + 1, y, z + 1, i % 2 ? B.marble : B.grass); });
    w.fill(X - 8, LOW, 56, X + 7, HI - 2, 56, B.marble); w.fill(X - 2, LOW, 56, X + 1, HI - 1, 56, B.vines); for (const x of [X - 5, X + 4]) w.fill(x, LOW, 54, x, LOW + 5, 54, B.gold);
    // Hall with columns, coloured plates and the mural above the sealed door
    for (let z = 62; z < 92; z += 6) for (const x of [X - 9, X + 8]) { w.fill(x, HI, z, x, HI + 7, z, B.marble); w.set(x, HI + 8, z, B.gold); w.set(x, HI + 3, z, B.lamp); }
    w.fill(X - 10, HI, 93, X + 9, HI + 9, 94, B.marble); w.fill(X - 2, HI, 93, X + 1, HI + 4, 94, B.rune); order.forEach((c, i) => w.fill(X - 4 + i * 3, HI + 6, 92, X - 3 + i * 3, HI + 7, 92, COLS[c][1]));
    [[X - 6, 72], [X, 79], [X + 6, 72]].forEach(([x, z], i) => w.fill(x - 1, HI - 1, z - 1, x + 1, HI - 1, z + 1, COLS[i][1]));
    // Boulder run: two gaps and four blocks to weave round
    for (const z of [146, 166]) w.fill(X - 4, 4, z, X + 3, HI - 1, z + 2, 0); for (const [z, s] of [[138, 0], [154, 1], [160, 0], [174, 1]]) w.fill(s ? X : X - 4, HI, z, s ? X + 3 : X - 1, HI + 2, z, B.brick); for (let z = 128; z < 182; z += 9) for (const x of [X - 5, X + 4]) w.set(x, HI + 3, z, B.lamp);
    for (let i = 0; i < 3; i++) w.fill(X - 2 + i, HI, 192 + i, X + 1 - i, HI + 1, 195 - i, B.gold); for (let a = 0; a < 8; a++) { const x = Math.round(X + Math.cos(a * .785) * 7), z = Math.round(194 + Math.sin(a * .785) * 7); if (Math.abs(x - X) < 3) continue; w.fill(x, HI, z, x, HI + 6, z, B.marble); w.set(x, HI + 7, z, B.crystal); }
    [[0, 208], [-3, 211], [-1, 215], [2, 218], [3, 222]].forEach(([dx, z], i) => w.fill(X + dx - 1, 0, z - 1, X + dx + 1, HI - 1 + Math.min(i, 3), z + 1, i % 2 ? B.marble : B.stone)); w.fill(X - 5, 0, 226, X + 4, HI + 2, 234, B.stone); w.fill(X - 5, HI + 2, 226, X + 4, HI + 2, 234, B.grass); w.fill(X - 3, HI + 3, 231, X + 2, HI + 8, 231, B.gold); w.fill(X - 2, HI + 3, 231, X + 1, HI + 7, 231, B.crystal);
  }
  respawn(msg) { const c = this.cps[this.cp]; this.lives++; sfx('hurt'); shake(.5); this.pl.tp(c[0], c[1] + .1, c[2]); this.pl.yaw = Math.PI; if (msg) ui.toast(msg); for (const b of this.tiles) { b.t = 0; b.off = false; b.m.visible = true; b.m.position.y = HI - .3; } this.roll = 0; this.ball.visible = false; this.ball.position.z = 124; }
  update(dt) {
    if (!this.done) this.time += dt; const p = this.pl, q = p.pos, w = this.world; if (this.ht > 0 && (this.ht -= dt) <= 0) ui.hint(''); p.speed = input.down('dodge') ? 9 : 7.2; p.update(dt);
    this.items = this.items.filter(m => { m.rotation.y += dt * 2; if (m.position.distanceTo(q) < 1.7) { this.scene.remove(m); this.relics++; save.bits += 5; sfx('coin'); fx.burst(m.position.x, m.position.y, m.position.z, 0x5df0e0, 14); ui.toast(`Relic ${this.relics} of 10`); return false; } return true; });
    this.cps.forEach((c, i) => { if (i > this.cp && q.z > c[2] && q.y > c[1] - 1.5) { this.cp = i; ui.toast('Checkpoint'); if (i === 2) this.say('Three plates, one mural. Step on the colours in the order shown above the door.', 9); if (i === 3) this.say('These tiles won\'t hold you for long. Keep moving.'); if (i === 4) this.say('Do you hear that?'); } });
    if (q.y < 6) this.respawn('That was a long way down');
    // Plate puzzle
    if (!this.open) for (const c of this.plates) { const on = Math.abs(q.x - c.x - .5) < 1.7 && Math.abs(q.z - c.z - .5) < 1.7 && q.y < HI + .3; if (on && !c.on) { const i = this.plates.indexOf(c); if (this.seq.at(-1) !== i) { if (this.order[this.seq.length] === i) { this.seq.push(i); sfx('coin'); fx.burst(c.x + .5, HI + .3, c.z + .5, 0xffd84a, 16, { up: 6 }); if (this.seq.length === 3) { this.open = true; w.fill(X - 2, HI, 93, X + 1, HI + 4, 94, 0); sfx('gate'); shake(.6); ui.toast('The door grinds open'); } else ui.toast(`${this.seq.length} of 3`); } else if (this.seq.length) { this.seq = []; sfx('lose'); ui.toast('Wrong order. The plates reset.'); } else { sfx('lose'); ui.toast('Not that one first. Check the mural.'); } } } c.on = on; }
    for (const b of this.tiles) { if (p.body.on === b && !b.t) { b.t = .001; sfx('break'); } if (b.t) { b.t += dt; if (b.t < .75) b.m.position.y = HI - .3 + Math.sin(b.t * 70) * .05; else { b.off = true; b.m.position.y -= dt * 16; b.m.visible = b.t < 2; } } }
    // Boulder
    if (!this.roll && q.z > 134 && q.z < 180 && this.cp === 4) { this.roll = 1; this.ball.visible = true; this.ball.position.z = 125; sfx('roar'); shake(1); ui.banner('Run!', '', 1200); }
    if (this.roll === 1) { const b = this.ball.position; b.z += (6.1 + Math.min(1.6, Math.max(0, (q.z - b.z - 14) * .2))) * dt; this.ball.rotation.x += dt * 2.9; if (Math.random() < dt * 8) { shake(.14); fx.burst(b.x + (Math.random() - .5) * 5, HI + .3, b.z, 0xb9a884, 3); } if (q.z < b.z + 2.7 && q.z > b.z - 3) this.respawn('Flattened. Try sprinting.'); if (b.z > 181) { this.roll = 2; sfx('crash'); shake(1); fx.burst(b.x, b.y, b.z, 0x8f8672, 50, { v: 10, up: 10, s: .5 }); this.ball.visible = false; } }
    // The idol and the escape
    if (!this.got) { this.idol.rotation.y += dt; if (q.distanceTo(this.idol.position) < 2.1) { this.got = true; this.scene.remove(this.idol); this.esc = 32; sfx('win'); shake(1); music('boss'); ui.banner('It\'s all coming down!', 'Get to the golden arch'); } } else if (!this.done) { this.esc -= dt; if (Math.random() < dt * 2) { shake(.35); sfx('crash'); } if (Math.random() < dt * 9) fx.burst(q.x + (Math.random() - .5) * 14, q.y + 9, q.z + Math.random() * 10, 0x8f8672, 3, { v: 1, up: 0, s: .45, l: 1.2 }); if (this.esc <= 0) { this.esc = 32; this.respawn('Buried. Again, faster.'); } }
    if (this.got && !this.done && q.z > 228.5 && q.y > HI + 2) this.win();
    ui.hud({ left: `Relics ${this.relics}/10`, right: `${this.time.toFixed(0)}s`, center: this.got && !this.done ? `${Math.ceil(this.esc)}` : '' });
  }
  win() { this.done = true; const rec = best('temple', +this.time.toFixed(1), true), prize = 120 + this.relics * 10; earn(prize); gain(100); stat('clears'); this.pl.canMove = false; this.pl.av.play('cheer', 3); music('hub'); sfx('win'); if (!save.owned.includes('explorer')) { save.owned.push('explorer'); } setTimeout(() => G.mode === this && ui.panel('You got out!', [h('p', { textContent: `${this.time.toFixed(0)}s, ${this.relics} of 10 relics, ${this.lives} ${this.lives === 1 ? 'retry' : 'retries'}${rec ? ' and a new best time' : ''}. You earned ${prize} bits and the Explorer outfit.` })], [['Raid it again', () => { go('temple'); }, 'go'], ['Hub', () => { go('hub'); }]], { close: false }), 2200); }
}
register('temple', () => new Temple());
