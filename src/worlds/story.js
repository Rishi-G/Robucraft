// Story mode: "Rudra and the Broken Sun". Three chapters, waves, bosses and a trident that comes back.
import * as THREE from 'three';
import { VoxelWorld, Body, B, fbm, hash, rng } from '../core/voxel.js';
import { Avatar, trident, prop, blob } from '../core/avatar.js';
import { Player, angle } from '../core/player.js';
import { G, makeScene, fx, shake, go, register } from '../core/engine.js';
import { input, layout } from '../core/input.js';
import { ui } from '../core/ui.js';
import { sfx, music } from '../core/audio.js';
import { save, persist, earn } from '../core/save.js';
import { debris, smoke } from '../core/debris.js';
import { TX } from '../core/toy.js';
import { stat, gain } from '../core/progress.js';

export const CHAPTERS = [
  { name: 'The Frost Vale', sky: 'frost', ground: B.snow, under: B.stone, cliff: B.stone, accent: B.ice, pit: B.water, foe: 'frost', hue: 0x9ff4ff, turn: .8,
    boss: { name: 'Himvaan, the Frozen Giant', hp: 800, look: { skin: 0x7fa8c4, shirt: 0x3d5a78, pants: 0x2a3f58, eye: 0x9ff4ff, horns: 0xeaf8ff, belt: 0x9fd8f5 } },
    intro: [['', 'The Sun Seal is broken. Its three shards have fallen into three dead realms.'], ['Rudra', 'I guarded that seal for a thousand winters. I slept one night.'], ['Jugnu', 'Then we wake the sun up again. I\'ll light the way. You do the hitting.'], ['Rudra', 'Stay close, little spark.']],
    pre: [['Himvaan', 'Guardian. You smell of failure.'], ['Rudra', 'And you are standing on my shard.']], post: [['Himvaan', 'The cold... was only ever... holding the fire back...'], ['Jugnu', 'Did he say fire?'], ['Rudra', 'My trident drinks the frost. Now its throw will slow whatever it cuts.']] },
  { name: 'The Ember Forge', sky: 'ember', ground: B.darkstone, under: B.obsidian, cliff: B.obsidian, accent: B.brick, pit: B.lava, foe: 'ember', hue: 0xff8a30, turn: 2.2,
    boss: { name: 'Agnaar, Smith of Chains', hp: 1100, look: { skin: 0x6b2a22, shirt: 0x2f1a1e, pants: 0x1f1216, eye: 0xffd040, horns: 0xff6a1a, belt: 0xffc933 } },
    intro: [['Jugnu', 'I take it back. I miss the snow.'], ['Rudra', 'This forge made the chains that broke the seal.'], ['Jugnu', 'Lava, by the way. Please jump over it.']],
    pre: [['Agnaar', 'I only made the chains, Guardian. Ask who paid for them.'], ['Rudra', 'I will ask. After.']], post: [['Agnaar', 'He wears... your face...'], ['Rudra', 'The forge-fire is mine now. My heavy strike will burn.']] },
  { name: 'The Shadow Citadel', sky: 'void', ground: B.marble, under: B.darkstone, cliff: B.darkstone, accent: B.purple, pit: B.water, foe: 'shade', hue: 0xb77bff, turn: 4.4,
    boss: { name: 'Kaalrudra, Your Own Shadow', hp: 1450, look: { skin: 0x6a52a8, shirt: 0x6a52a8, pants: 0x3a2c6b, eye: 0xf0b0ff, hair: 0xc9a0ff, beard: 1, topknot: 1, band: 0xb77bff, sash: 0x8d5be0, belt: 0xb77bff } },
    intro: [['Jugnu', 'Rudra. That night you slept... did you dream?'], ['Rudra', 'I dreamed I put the seal down. Only for a moment.'], ['Jugnu', 'I think part of you never picked it up again.']],
    pre: [['Kaalrudra', 'A thousand winters of duty. I am the one night of rest you hated.'], ['Rudra', 'I don\'t hate you. But the sun is not yours to keep.']], post: [['Rudra', 'Come home. You are tired, and so am I.'], ['', 'The shadow kneels, and steps back into its owner. Three shards rise as one.'], ['Jugnu', 'Look. Morning.'], ['Rudra', 'Then let us sit a while and watch it.']] },
];
const L = 214, W = 62, ARENAS = [[46, 11], [88, 12], [132, 12.5], [186, 17]], PITS = [[64, 67], [108, 111], [152, 155], [160, 163]];
const P0 = new THREE.Vector3(), P1 = new THREE.Vector3();

export function buildChapter(n) {
  const c = CHAPTERS[n], w = new VoxelWorld(W, 44, L), R = rng(77 + n * 31), cx = z => 31 + Math.sin(z * .045 + c.turn) * 8 * Math.min(1, z / 30), fl = z => 8 + Math.floor(z / 38);
  const inside = (x, z) => { let d = Math.abs(x + .5 - cx(z)) - 4.6; for (const [az, r] of ARENAS) d = Math.min(d, Math.hypot(x + .5 - cx(az), z - az) - r); if (z < 6) d = Math.max(d, 6 - z); if (z > L - 9) d = Math.max(d, z - L + 9); return d; };
  for (let z = 0; z < L; z++) for (let x = 0; x < W; x++) {
    const d = inside(x, z), f = fl(z), pit = PITS.find(p => z >= p[0] && z <= p[1]);
    if (d <= 0) {
      if (pit) { w.fill(x, 0, z, x, f - 6, z, c.under); w.fill(x, f - 5, z, x, f - 4, z, c.pit); continue; }
      w.fill(x, 0, z, x, f - 2, z, c.under); w.set(x, f - 1, z, hash(x, z, 5) > .93 ? c.accent : hash(x, z, 9) > .84 ? c.under : c.ground);
    } else {
      const h = Math.min(41, Math.floor(f + 3 + d * 1.15 + fbm(x * .13, z * .13, n) * 9 * Math.min(1, d / 4)));
      w.fill(x, 0, z, x, h - 1, z, c.cliff); w.set(x, h, z, n === 0 ? B.snow : hash(x, z) > .8 ? c.accent : c.cliff);
      if (n === 1 && hash(x, z, 3) > .965) for (let y = f; y < h; y++) if (hash(x, y, z) > .4) w.set(x, y, z, B.lava);
      if (d > 3 && hash(x, z, 17) > .982 && h < 34) { // scenery on the cliffs
        if (n === 0) { for (let i = 1; i < 4; i++) w.set(x, h + i, z, B.log); for (let i = 0; i < 5; i++) { const r = [2, 2, 1, 1, 0][i]; for (let a = -r; a <= r; a++) for (let b = -r; b <= r; b++) if (Math.abs(a) + Math.abs(b) <= r + (i % 2 ? 0 : 1) - (r ? 0 : 1) || r === 0) w.set(x + a, h + 3 + i, z + b, i % 2 ? B.snow : B.leaves); } }
        else { const t = 3 + Math.floor(R() * 5); for (let i = 1; i <= t; i++) w.set(x, h + i, z, n === 1 ? (i === t ? B.lava : B.obsidian) : (i === t ? B.rune : B.marble)); }
      }
    }
  }
  ARENAS.forEach(([az, r], k) => { // ring of pillars with lamps
    const X = Math.round(cx(az)), f = fl(az), m = k === 3 ? 10 : 6;
    for (let i = 0; i < m; i++) { const a = i / m * Math.PI * 2 + .5, x = Math.round(X + Math.cos(a) * (r - 2)), z = Math.round(az + Math.sin(a) * (r - 2)); if (Math.abs(x - cx(z)) < 4) continue; const y0 = fl(z), h = 4 + Math.floor(R() * 4); w.fill(x, y0, z, x + 1, y0 + h, z + 1, n === 2 ? B.marble : B.darkstone); w.fill(x, y0 + h + 1, z, x + 1, y0 + h + 1, z + 1, i % 2 ? c.accent : [B.crystal, B.lava, B.rune][n]); }
    for (let a = 0; a < 40; a++) { const q = a / 40 * Math.PI * 2, x = Math.round(X + Math.cos(q) * (r - 4.5)), z = Math.round(az + Math.sin(q) * (r - 4.5)); w.set(x, fl(z) - 1, z, c.accent); }
  });
  for (let z = 14; z < L - 30; z += 12) { const s = z % 24 < 12 ? 1 : -1, x = Math.round(cx(z) + s * 5), y = fl(z); if (inside(x, z) > -2 && !PITS.some(p => z >= p[0] - 1 && z <= p[1] + 1)) { w.fill(x, y, z, x, y + 2, z, n === 0 ? B.log : B.darkstone); w.set(x, y + 3, z, B.lamp); } }
  return { w, cx, fl, c };
}
const ringGeo = new THREE.RingGeometry(.86, 1, 40).rotateX(-Math.PI / 2), discGeo = new THREE.CircleGeometry(1, 40).rotateX(-Math.PI / 2);
const warnMat = new THREE.MeshBasicMaterial({ color: 0xff4438, transparent: true, opacity: .35, depthWrite: false }), waveMat = new THREE.MeshBasicMaterial({ color: 0xfff3dc, transparent: true, opacity: .8, depthWrite: false });

class Foe {
  constructor(m, kind, x, y, z, boss) {
    this.m = m; this.kind = kind; this.boss = boss; const s = boss ? 2.5 : kind === 'brute' ? 1.6 : kind === 'caster' ? 1 : .98; this.s = s;
    this.av = new Avatar(boss ? boss.look : m.c.foe, s); this.body = new Body(x, y, z, .32 * s, 1.7 * s); this.maxhp = this.hp = boss ? boss.hp : { grunt: 38, caster: 28, brute: 120 }[kind] * (1 + m.n * .22);
    this.speed = boss ? 3.9 : { grunt: 4.3, caster: 3.1, brute: 2.7 }[kind]; this.cd = 1 + Math.random() * 1.4; this.st = 'chase'; this.t = 0; this.stun = 0; this.slow = 0; this.burn = 0; this.face = Math.PI;
    if (kind === 'brute' || (boss && m.n === 1)) this.av.hold(club(boss ? 1 : 0)); else if (boss && m.n === 2) this.av.hold(trident()); else if (kind === 'grunt') this.av.hold(blade(m.c.hue));
    m.scene.add(this.av.group); fx.burst(x, y + 1, z, m.c.hue, 14, { v: 4, up: 5 });
  }
  get pos() { return this.body.pos; }
  hurt(d, from, o = {}) {
    if (this.hp <= 0) return; this.hp -= d; this.av.hit(); const p = this.pos; fx.burst(p.x, p.y + this.s, p.z, this.m.c.hue, 8); ui.float(P0.set(p.x, p.y + 1.9 * this.s, p.z), G.camera, Math.round(d), o.big ? 'big' : ''); sfx(o.big ? 'heavy' : 'hit');
    if (o.slow) this.slow = 2.5; if (o.burn) this.burn = 3;
    const k = this.boss ? .12 : this.kind === 'brute' ? .35 : 1; if (from) { P1.subVectors(p, from).setY(0).normalize(); this.body.vel.x += P1.x * 9 * k * (o.kb || 1); this.body.vel.z += P1.z * 9 * k * (o.kb || 1); }
    if (!this.boss && (this.kind !== 'brute' || o.big) && this.hp > 0) { this.stun = o.big ? .8 : .35; this.st = 'chase'; this.cd = Math.max(this.cd, .5); this.warn(false); this.av.play('hurt', .3); }
    if (this.hp <= 0) { this.warn(false); this.dead = .9; this.av.play('die', .5); this.m.kill(this); if (this.boss) { G.stop = .5; shake(1); } }
  }
  warn(r, at) { if (this.ring) { this.m.scene.remove(this.ring); this.ring = null; } if (r) { this.ring = new THREE.Mesh(discGeo, warnMat); this.ring.scale.setScalar(r); this.ring.position.copy(at || this.pos); this.ring.position.y = this.m.ground(this.ring.position) + .06; this.ring.renderOrder = 2; this.m.scene.add(this.ring); } }
  update(dt) {
    const m = this.m, p = this.pos, pl = m.pl.pos, b = this.body;
    if (this.dead != null) { this.dead -= dt; this.av.update(dt); if (this.dead <= 0) { m.scene.remove(this.av.group); this.gone = true; fx.burst(p.x, p.y + .5, p.z, m.c.hue, 16, { up: 6 }); debris.shatter(p.x, p.y + .5, p.z, this.s, this.s, this.s, this.av.look.shirt, TX.stone, this.boss ? 22 : 7, 0, 0, 6); } return; }
    if (this.burn > 0) { this.burn -= dt; this.hp -= dt * 9; if (Math.random() < dt * 14) fx.burst(p.x, p.y + this.s, p.z, 0xff8a30, 1, { v: 1, up: 4 }); if (this.hp <= 0) { this.hp = .1; this.hurt(1); return; } }
    this.slow -= dt; this.stun -= dt; this.cd -= dt; this.t -= dt; const sl = this.slow > 0 ? .45 : 1, dx = pl.x - p.x, dz = pl.z - p.z, d = Math.hypot(dx, dz) || 1, to = Math.atan2(dx, dz); let vx = 0, vz = 0;
    if (this.stun <= 0) this.boss ? this.brain(dt, d, dx, dz, to) : this.ai(dt, d, dx, dz, to);
    if (this.stun <= 0 && this.st === 'chase' && m.pl.hp > 0) { const want = this.kind === 'caster' ? 9 : this.boss ? 2.6 : 1.5 * this.s + .3, k = d > want + .4 ? 1 : d < want - 2 ? -.7 : 0; vx = dx / d * this.speed * k * sl; vz = dz / d * this.speed * k * sl; this.face = angle(this.face, to, 1 - Math.exp(-9 * dt)); if (this.kind !== 'caster' && k === 0) { vx = -dz / d * this.speed * .3; vz = dx / d * this.speed * .3; } }
    for (const o of m.foes) if (o !== this && o.dead == null) { const ax = p.x - o.pos.x, az = p.z - o.pos.z, q = Math.hypot(ax, az), r = (this.s + o.s) * .55; if (q < r && q > .01) { vx += ax / q * 3; vz += az / q * 3; } }
    if (this.st === 'dash') { vx = this.dx * 15; vz = this.dz * 15; }
    const k = 1 - Math.exp(-(this.st === 'dash' ? 30 : 7) * dt); b.vel.x += (vx - b.vel.x) * k; b.vel.z += (vz - b.vel.z) * k; b.vel.y -= 26 * dt; b.move(m.world, dt);
    if (p.y < m.fl(p.z) - 3) { if (this.boss) { p.set(m.cx(186), m.fl(186) + 2, 186); b.vel.set(0, 0, 0); } else this.hurt(999); }
    const g = this.av.group; g.position.set(p.x, p.y + b.lift, p.z); g.rotation.y = this.face; this.av.update(dt * (this.slow > 0 ? .6 : 1), { speed: Math.hypot(b.vel.x, b.vel.z) * 1.1 / this.s });
  }
  ai(dt, d, dx, dz, to) {
    const m = this.m;
    if (this.st === 'chase' && this.cd <= 0 && m.pl.hp > 0) {
      if (this.kind === 'caster') { if (d < 17) { this.st = 'wind'; this.t = .7; this.av.play('wind', .7); this.av.hit(0xff5040, .7); } }
      else if (d < 1.9 * this.s + .5 && m.foes.filter(f => f.st === 'wind' && f.kind !== 'caster').length < 2) { this.st = 'wind'; this.t = this.kind === 'brute' ? .85 : .5; this.av.play('wind', this.t); this.av.hit(0xff5040, this.t); if (this.kind === 'brute') this.warn(3.4); }
    } else if (this.st === 'wind') {
      this.face = angle(this.face, to, this.t > .2 ? .12 : 0);
      if (this.t <= 0) { this.st = 'rec'; this.t = .5; this.cd = 1.4 + Math.random() * 1.4;
        if (this.kind === 'caster') { this.av.play('cast', .4); m.shoot(this.pos, dx, dz, d, 1.2); } else if (this.kind === 'brute') { this.av.play('slam', .3); this.warn(false); shake(.5); sfx('heavy'); fx.burst(this.pos.x, this.pos.y + .2, this.pos.z, 0xcfc4b0, 18, { v: 8, up: 4 }); smoke(this.pos.x, this.pos.y + .3, this.pos.z, 0xd8cbb4, 8, { s: 2, v: 4 }); if (d < 3.6) m.damage(20, this.pos); }
        else { this.av.play('slash1', .28); sfx('swing'); if (d < 2.5) m.damage(9 + m.n * 2, this.pos); } }
    } else if (this.st === 'rec' && this.t <= 0) this.st = 'chase';
  }
  brain(dt, d, dx, dz, to) { // bosses telegraph everything and get new moves as their health drops
    const m = this.m, f = this.hp / this.maxhp, p = this.pos, ph = f < .33 ? 2 : f < .66 ? 1 : 0;
    if (ph > (this.ph || 0)) { this.ph = ph; this.warn(false); this.st = 'summon'; this.t = 1.1; this.av.play('wind', 1.1); sfx('roar'); shake(.8); ui.toast(ph === 1 ? 'The ground answers him. Jump the shockwaves!' : 'He is desperate. Finish it!'); return; }
    if (this.st === 'chase' && this.cd <= 0 && m.pl.hp > 0) {
      const r = Math.random(); this.combo = 0;
      if (d > 8 ? r < .5 : r < .22) { this.st = 'aim'; this.t = .75; this.av.play('wind', .75); this.av.hit(0xff5040, .75); }
      else if (r < .5 || (d > 6 && r < .8)) { this.st = 'volley'; this.t = .8; this.av.play('wind', .8); this.shots = 2 + ph; }
      else { this.st = 'wind'; this.t = .95 - ph * .12; this.av.play('wind', this.t); this.warn(6, p); }
    } else if (this.st === 'wind' && this.t <= 0) { this.warn(false); this.av.play('slam', .35); shake(1); sfx('heavy'); fx.burst(p.x, p.y + .3, p.z, m.c.hue, 30, { v: 11, up: 6 }); smoke(p.x, p.y + .4, p.z, 0xe8dcc8, 14, { s: 3, v: 7, l: 1.4 }); for (let i = 0; i < 10; i++) debris.spawn(p.x + (Math.random() - .5) * 5, p.y + .3, p.z + (Math.random() - .5) * 5, .5, .4, .5, 0x8f95a3, TX.stone, (Math.random() - .5) * 9, 5 + Math.random() * 5, (Math.random() - .5) * 9); if (d < 6.2 && m.pl.body.grounded || d < 3.5) m.damage(24, p); if (ph) m.wave(p); this.st = 'rec'; this.t = .8; this.cd = 1.5 - ph * .35; }
    else if (this.st === 'aim') { this.face = angle(this.face, to, .2); if (this.t <= 0) { this.st = 'dash'; this.t = .62; this.dx = dx / d; this.dz = dz / d; this.hitDash = 0; sfx('boost'); } }
    else if (this.st === 'dash') { fx.burst(p.x, p.y + .4, p.z, m.c.hue, 2); if (d < 2.6 && !this.hitDash) { this.hitDash = 1; m.damage(20, p); } if (this.t <= 0 || this.body.wall) { if (this.body.wall) shake(.5); this.st = 'rec'; this.t = .7; this.cd = 1.2; } }
    else if (this.st === 'volley') { this.face = angle(this.face, to, .15); if (this.t <= 0) { this.av.play('cast', .35); const n = 3 + ph * 2; for (let i = 0; i < n; i++) { const a = to + (i - (n - 1) / 2) * .24; m.shoot(p, Math.sin(a), Math.cos(a), 1, 2.4, d); } if (--this.shots > 0) this.t = .55; else { this.st = 'rec'; this.t = .6; this.cd = 1.4; } } }
    else if (this.st === 'summon' && this.t <= 0) { for (let i = 0; i < 3; i++) { const a = i * 2.1 + 1, x = m.cx(186) + Math.cos(a) * 9, z = 186 + Math.sin(a) * 9; m.spawn(i === 1 ? 'caster' : 'grunt', x, z); } m.wave(p); this.st = 'chase'; this.cd = 1; }
    else if (this.st === 'rec' && this.t <= 0) this.st = 'chase';
  }
}
const blade = h => { const g = prop([[.08, .3, .08, 0, 0, 0, 0x3a3140], [.26, .06, .1, 0, .16, 0, 0x8f95a3], [.12, .8, .05, 0, .58, 0, h]]); g.rotation.x = Math.PI / 2; return g; };
const club = () => { const g = prop([[.12, .9, .12, 0, .2, 0, 0x5a3a26], [.4, .5, .4, 0, .85, 0, 0x4d5164], [.48, .1, .48, 0, .85, 0, 0xffc933]]); g.rotation.x = Math.PI / 2; return g; };

class Story {
  enter({ chapter = 0, at = 0 }) {
    const n = this.n = chapter, b = buildChapter(n); this.c = b.c; this.world = b.w; this.cx = b.cx; this.fl = b.fl; this.scene = makeScene(b.c.sky, 120); this.world.buildAll(); this.scene.add(this.world.group);
    const pl = this.pl = new Player(this.scene, this.world, 'rudra', b.cx(12), b.fl(12) + 1, 12); pl.yaw = Math.PI; pl.face = 0; pl.maxhp = 100 + n * 20 + (save.hearts || 0) * 10; pl.hp = pl.maxhp; pl.rage = 0; pl.inv = 0; this.tri = trident(); pl.av.hold(this.tri);
    this.foes = []; this.shots = []; this.waves = []; this.items = []; this.k = -1; this.stage = at; this.combo = 0; this.ct = 0; this.atk = 0; this.kills = 0; this.over = false; this.raging = 0; this.gates = [];
    ARENAS.slice(0, 3).forEach(([az, r], i) => { const z = Math.round(az + r + 2), g = { z, cells: [] }; for (let x = 0; x < W; x++) for (let y = this.fl(z); y < this.fl(z) + 6; y++) if (!this.world.get(x, y, z)) { if (i >= at) { this.world.set(x, y, z, (x + y) % 2 ? B.rune : B.purple); } g.cells.push([x, y, z]); } this.gates.push(g); });
    // Jugnu, the firefly guide
    this.jug = new THREE.Group(); this.jug.add(prop([[.26, .26, .26, 0, 0, 0, 0xffe07a]], 1), prop([[.05, .3, .2, .2, .12, -.05, 0xfff3dc], [.05, .3, .2, -.2, .12, -.05, 0xfff3dc]], 1)); this.scene.add(this.jug);
    for (const z of [32, 74, 120, 170]) { const x = this.cx(z) + (z % 4 ? 3.4 : -3.4); this.chest(x, z, z === 74 || z === 170); }
    for (let z = 18; z < 168; z += 3) if (!PITS.some(p => z >= p[0] - 1 && z <= p[1] + 1) && !ARENAS.some(a => Math.abs(z - a[0]) < a[1])) this.item('coin', this.cx(z) + Math.sin(z) * 2, this.fl(z) + .7, z);
    if (at) { const z = at === 3 ? 165 : ARENAS[at - 1][0] + ARENAS[at - 1][1] - 1; pl.tp(this.cx(z), this.fl(z) + 1, z); }
    layout([['attack', 'Strike', 'main'], ['jump', 'Jump', 'alt'], ['dodge', 'Dodge'], ['heavy', 'Heavy'], ['throw', 'Throw'], ['rage', 'Rage', 'alt']]); input.wantLock = true; music('story'); this.hud();
    ui.banner(this.c.name, `Chapter ${n + 1} of 3`); if (!at) setTimeout(() => G.mode === this && ui.dialog(this.c.intro).then(() => ui.hint(input.touch ? 'Left thumb moves. Drag on the right to look around.' : 'WASD move, mouse look, click strike, right-click heavy, Q throw, Shift dodge, R rage')), 1500); this.hintT = 14;
  }
  ground(p) { let y = Math.floor(p.y + 1); while (y > 0 && !this.world.solid(Math.floor(p.x), y - 1, Math.floor(p.z))) y--; return y; }
  hud() { ui.hud({ hp: this.pl.hp / this.pl.maxhp, rage: this.pl.rage / 100, right: `${save.bits} bits`, left: this.k >= 0 && this.stage < 3 ? `Foes left: ${this.foes.filter(f => f.dead == null).length + (this.queue?.flat().length || 0)}` : this.stage >= 3 ? 'Take back the shard' : 'Follow Jugnu' }); }
  item(t, x, y, z) { const m = t === 'coin' ? prop([[.4, .4, .1, 0, 0, 0, 0xffc933], [.2, .2, .12, 0, 0, 0, 0xfff0a0]], 1) : prop([[.4, .14, .14, 0, 0, 0, 0x4bd06a], [.14, .4, .14, 0, 0, 0, 0x4bd06a]], 1); m.position.set(x, y, z); this.scene.add(m); this.items.push({ t, m }); }
  chest(x, z, heart) { const g = prop([[1, .55, .7, 0, .28, 0, 0x8a5a35], [1.04, .3, .74, 0, .68, 0, 0x6b3f22], [.16, .3, .06, 0, .55, .37, 0xffc933], [1.06, .06, .76, 0, .54, 0, 0xffc933]]); const y = this.fl(z); g.position.set(x, y, z); g.rotation.y = x > this.cx(z) ? -Math.PI / 2 : Math.PI / 2; this.scene.add(g); this.items.push({ t: 'chest', m: g, heart }); }
  spawn(kind, x, z) { const y = this.world.top(x, z), f = this.fl(z); this.foes.push(new Foe(this, kind, x, Math.min(y, f + 1) + .1, z)); }
  shoot(p, dx, dz, d, h, dist = d) { const m = prop([[.42, .42, .42, 0, 0, 0, this.c.hue]], 1), y = this.pl.pos.y + 1 - (p.y + h), t = Math.max(dist, 3) / 11; m.position.set(p.x + dx / d, p.y + h, p.z + dz / d); this.scene.add(m); this.shots.push({ m, vx: dx / d * 11, vz: dz / d * 11, vy: y / t, l: 3 }); sfx('zap'); }
  wave(p) { const m = new THREE.Mesh(ringGeo, waveMat); m.position.set(p.x, this.ground(p) + .15, p.z); this.scene.add(m); this.waves.push({ m, r: 1 }); }
  damage(n, from) {
    const p = this.pl; if (p.inv > 0 || p.hp <= 0 || this.over) return; p.hp -= n * (this.raging > 0 ? .5 : 1); p.inv = .55; p.av.hit(0xff4438); p.av.play('hurt', .25); shake(.45); sfx('hurt'); ui.float(P0.copy(p.pos).setY(p.pos.y + 2), G.camera, n, 'bad'); if (from) { P1.subVectors(p.pos, from).setY(0).normalize(); p.body.vel.x = P1.x * 9; p.body.vel.z = P1.z * 9; }
    if (p.hp <= 0) this.die();
  }
  die() { const p = this.pl; p.hp = 0; p.canMove = false; p.av.play('die', .6); sfx('lose'); this.over = true; ui.banner('You fell', 'But guardians get up'); setTimeout(() => G.mode === this && go('story', { chapter: this.n, at: this.stage, title: this.c.name }), 2000); }
  kill(f) { this.kills++; stat('foes'); this.pl.rage = Math.min(100, this.pl.rage + (f.kind === 'brute' ? 26 : 13)); const p = f.pos; for (let i = 0; i < (f.boss ? 14 : 2); i++) this.item('coin', p.x + (Math.random() - .5) * 3, p.y + .7, p.z + (Math.random() - .5) * 3); if (!f.boss && Math.random() < .3) this.item('hp', p.x, p.y + .7, p.z); if (f.boss) this.win(); }
  win() {
    this.over = true; ui.boss('', null); music(null); sfx('win'); this.foes.forEach(f => !f.boss && f.dead == null && f.hurt(9999)); const n = this.n; save.chapter = Math.max(save.chapter, n + 1); earn(150); stat('boss'); gain(150); this.pl.av.play('cheer', 2);
    setTimeout(() => G.mode === this && ui.dialog(this.c.post).then(() => { if (G.mode !== this) return; if (n < 2) go('story', { chapter: n + 1, title: CHAPTERS[n + 1].name }); else { if (!save.owned.includes('royal')) save.owned.push('royal'); persist(); ui.panel('The sun is whole again', [Object.assign(document.createElement('p'), { textContent: 'You finished Rudra and the Broken Sun. The Royal outfit is now in your wardrobe.' })], [['Back to the hub', () => { go('hub'); }, 'go'], ['Play again', () => { go('story', { chapter: 0 }); }]], { close: false }); } }), 2600);
  }
  strike(d, arc, range, o = {}) { const p = this.pl; let n = 0, mul = this.raging > 0 ? 1.9 : 1; for (const f of this.foes) { if (f.dead != null) continue; const dx = f.pos.x - p.pos.x, dz = f.pos.z - p.pos.z, q = Math.hypot(dx, dz) - f.s * .4; if (q > range || Math.abs(f.pos.y - p.pos.y) > 2.6) continue; let a = Math.atan2(dx, dz) - p.face; a = Math.atan2(Math.sin(a), Math.cos(a)); if (Math.abs(a) < arc || q < .5) { f.hurt(d * mul * (.9 + Math.random() * .2), p.pos, o); n++; } } if (n) { G.stop = o.big ? .09 : .045; shake(o.big ? .5 : .18); p.rage = Math.min(100, p.rage + 3 * n); } }
  near(r) { let b = null, bd = r; for (const f of this.foes) if (f.dead == null) { const d = f.pos.distanceTo(this.pl.pos) - f.s * .5; if (d < bd) { bd = d; b = f; } } return b; }
  update(dt) {
    const p = this.pl, w = this.world, pos = p.pos; p.inv -= dt; this.atk -= dt; this.ct -= dt; if (this.hintT > 0 && (this.hintT -= dt) <= 0) ui.hint('');
    if (this.raging > 0) { this.raging -= dt; p.hp = Math.min(p.maxhp, p.hp + dt * 4); p.rage = Math.max(0, this.raging / 8 * 100); if (Math.random() < dt * 30) fx.burst(pos.x, pos.y + 1, pos.z, 0xff9331, 1, { v: 1.5, up: 5 }); }
    const act = !this.over && p.canMove, out = this.fly3;
    if (act) {
      const aim = () => { const f = this.near(5.5); if (f) p.face = Math.atan2(f.pos.x - pos.x, f.pos.z - pos.z); else if (Math.hypot(input.move.x, input.move.y) < .1 && !input.touch) p.face = p.yaw + Math.PI; const far = f ? f.pos.distanceTo(pos) - f.s * .5 : 9; return far; };
      if (input.hit('attack')) this.buf = .22; this.buf -= dt;
      if (this.buf > 0 && this.atk <= 0 && !(p.dash > 0)) { this.buf = 0; const far = aim(); if (this.ct <= 0) this.combo = 0; const i = this.combo % 3; this.combo++; this.ct = .8; this.atk = [.27, .27, .42][i]; p.av.play(['slash1', 'slash2', 'spin'][i], [.27, .27, .36][i]); sfx('swing'); const l = far > 1.3 && far < 5 ? 9 : 2.5; p.dash = .1; p.dashV = { x: Math.sin(p.face) * l, z: Math.cos(p.face) * l }; this.pend = { t: .1, d: out ? 8 : [13, 14, 23][i], arc: i === 2 ? 3.2 : 1.25, r: 2.7, o: { kb: i === 2 ? 1.4 : .5, big: i === 2 } }; }
      else if (input.hit('heavy') && this.atk <= 0 && !(p.dash > 0)) { aim(); this.atk = .75; this.combo = 0; p.av.play('slam', .55); this.pend = { t: .3, d: 36, arc: 3.2, r: 3.7, o: { big: 1, kb: 1.6, burn: save.chapter > 1 || this.n > 1 }, slam: 1 }; p.slow = .25; }
      else if (input.hit('throw')) { if (!out) { const f = this.near(18); if (f) p.face = Math.atan2(f.pos.x - pos.x, f.pos.z - pos.z); else p.face = p.yaw + Math.PI; const m = trident(); m.position.set(pos.x, pos.y + 1.2, pos.z); this.scene.add(m); const T = f ? Math.max(3, f.pos.distanceTo(pos)) : 12, dy = f ? (f.pos.y + f.s - pos.y - 1.2) / T : 0; this.fly3 = { m, x: Math.sin(p.face), z: Math.cos(p.face), dy, t: 0, back: 0, hit: new Set() }; p.av.play('throw', .3); this.tri.visible = false; sfx('swing'); } else if (!out.back) { out.back = 1; out.hit.clear(); } }
      if (input.hit('dodge') && !(p.dash > 0) && this.atk < .3) { const m = Math.hypot(input.move.x, input.move.y), s = Math.sin(p.yaw), c = Math.cos(p.yaw); if (m > .1) p.face = Math.atan2(input.move.x * c - input.move.y * s, -input.move.x * s - input.move.y * c); p.dash = .36; p.dashV = { x: Math.sin(p.face) * 13.5, z: Math.cos(p.face) * 13.5 }; p.inv = Math.max(p.inv, .42); p.av.play('roll', .38); this.pend = null; this.atk = 0; p.slow = 1; sfx('roll'); }
      if (input.hit('rage') && p.rage >= 100 && this.raging <= 0) { this.raging = 8; shake(1); sfx('roar'); fx.burst(pos.x, pos.y + 1, pos.z, 0xff9331, 40, { v: 9, up: 8 }); this.foes.forEach(f => f.dead == null && f.pos.distanceTo(pos) < 6 && f.hurt(18, pos, { kb: 1.5 })); ui.toast('Rage: double damage and healing'); }
    }
    if (this.pend && (this.pend.t -= dt) <= 0) { const q = this.pend; this.pend = null; this.strike(q.d, q.arc, q.r, q.o); if (q.slam) { p.slow = 1; shake(.5); sfx('heavy'); fx.burst(pos.x + Math.sin(p.face), pos.y + .2, pos.z + Math.cos(p.face), q.o.burn ? 0xff8a30 : 0xfff3dc, 20, { v: 7, up: 5 }); } }
    p.lockFace = this.atk > 0; p.update(dt);
    if (this.fly3) { const o = this.fly3, m = o.m; o.t += dt; m.rotation.y += dt * 24; if (!o.back) { m.position.x += o.x * 24 * dt; m.position.z += o.z * 24 * dt; m.position.y += o.dy * 24 * dt; if (o.t > .65 || w.solid(Math.floor(m.position.x), Math.floor(m.position.y), Math.floor(m.position.z))) { o.back = 1; o.hit.clear(); } } else { P0.copy(pos).setY(pos.y + 1.2).sub(m.position); const l = P0.length(); m.position.addScaledVector(P0, Math.min(1, 30 * dt / l)); if (l < 1.1) { this.scene.remove(m); this.fly3 = null; this.tri.visible = true; sfx('place'); } } for (const f of this.foes) if (f.dead == null && !o.hit.has(f) && Math.hypot(f.pos.x - m.position.x, f.pos.z - m.position.z) < .9 * f.s + .5 && Math.abs(f.pos.y + f.s - m.position.y) < 1.6 * f.s) { o.hit.add(f); f.hurt(17 * (this.raging > 0 ? 1.9 : 1), pos, { kb: .4, slow: this.n > 0 || save.chapter > 0 }); } }
    this.foes = this.foes.filter(f => { f.update(dt); return !f.gone; });
    this.shots = this.shots.filter(s => { s.l -= dt; const q = s.m.position; q.x += s.vx * dt; q.y += s.vy * dt; q.z += s.vz * dt; s.m.rotation.x += dt * 8; if (Math.hypot(q.x - pos.x, q.z - pos.z) < .7 && Math.abs(q.y - pos.y - 1) < 1.1 && p.inv <= 0) { this.damage(11 + this.n * 2, q); s.l = 0; } if (s.l <= 0 || w.solid(Math.floor(q.x), Math.floor(q.y), Math.floor(q.z))) { fx.burst(q.x, q.y, q.z, this.c.hue, 6); this.scene.remove(s.m); return false; } return true; });
    this.waves = this.waves.filter(s => { s.r += dt * 9; s.m.scale.set(s.r, 1, s.r); const d = Math.hypot(pos.x - s.m.position.x, pos.z - s.m.position.z); if (Math.abs(d - s.r) < .6 && p.body.grounded) this.damage(14, s.m.position); if (s.r > 17) { this.scene.remove(s.m); return false; } return true; });
    this.items = this.items.filter(i => { const q = i.m.position, d = Math.hypot(q.x - pos.x, q.z - pos.z), dy = Math.abs(q.y - pos.y - .6); if (i.t !== 'chest') i.m.rotation.y += dt * 3; if (i.t === 'coin' && d < 3.4 && dy < 2) { q.lerp(P0.copy(pos).setY(pos.y + .9), 1 - Math.exp(-9 * dt)); } if (d < (i.t === 'chest' ? 1.7 : .9) && dy < 1.8) { this.scene.remove(i.m); if (i.t === 'coin') { save.bits++; sfx('coin'); } else if (i.t === 'hp') { p.hp = Math.min(p.maxhp, p.hp + 20); sfx('coin'); } else { earn(25); p.hp = p.maxhp; if (i.heart && !(save.gotHearts ||= []).includes(this.n + ':' + q.z)) { save.gotHearts.push(this.n + ':' + q.z); save.hearts = (save.hearts || 0) + 1; p.maxhp += 10; p.hp = p.maxhp; persist(); ui.toast('Heart relic: maximum health up, and fully healed'); } else ui.toast('Chest: 25 bits and full health'); sfx('win'); fx.burst(q.x, q.y + 1, q.z, 0xffc933, 24, { up: 7 }); } return false; } return true; });
    // Falling into a pit costs health and puts you back on the last safe ground
    if (pos.y < this.fl(pos.z) - 2.6 && !this.over) { const sz = p.safe.z; p.inv = 0; fx.burst(pos.x, pos.y + 1, pos.z, this.n === 1 ? 0xff6a1a : 0x9fd8f5, 24, { up: 9 }); this.damage(15); if (!this.over) { const q = PITS.find(e => pos.z >= e[0] - 1.5 && pos.z <= e[1] + 1.5), z = q ? q[0] - 2.5 : sz; p.tp(this.cx(z), this.fl(z) + .1, z); p.inv = 1.2; } }
    // Encounters
    const [az, ar] = ARENAS[Math.min(this.stage, 3)], cur = this.stage;
    if (this.k < 0 && cur < 4 && !this.over && Math.hypot(pos.x - this.cx(az), pos.z - az) < ar - 2.5) {
      this.k = cur;
      if (cur < 3) { const n = this.n; this.queue = [[['grunt', 'grunt', 'grunt'], ['grunt', 'caster', 'grunt', 'grunt']], [['grunt', 'caster', 'grunt'], ['brute', 'grunt', 'grunt']], [['caster', 'grunt', 'grunt', 'caster'], ['brute', 'caster', 'grunt', 'grunt'], ...(n ? [['brute', 'brute', 'caster']] : [])]][cur].map(a => n > 1 ? [...a, 'grunt'] : a); this.gap = 0; ui.banner(['Hold the circle', 'Heavier steps', 'No way back'][cur], input.touch ? 'Strike, dodge, throw' : 'Click to strike, Shift to dodge, Q to throw'); }
      else { this.over = true; ui.dialog(this.c.pre).then(() => { if (G.mode !== this) return; this.over = false; const b = this.c.boss, f = this.bossF = new Foe(this, 'boss', this.cx(az), this.fl(az) + .2, az + 8, b); this.foes.push(f); music('boss'); sfx('roar'); shake(1); ui.banner(b.name.split(',')[0], b.name.split(', ')[1]); }); }
    }
    if (this.k >= 0 && this.k < 3 && !this.foes.some(f => f.dead == null) && (this.gap -= dt) <= 0) {
      const q = this.queue.shift();
      if (q) { this.gap = .6; q.forEach((k, i) => { const a = i / q.length * 6.28 + .8, z = az + Math.sin(a) * (ar - 4); this.spawn(k, this.cx(az) + Math.cos(a) * (ar - 4), z); }); sfx('gate'); }
      else { for (const c of this.gates[this.k].cells) { w.set(...c, 0); if (Math.random() < .3) fx.burst(...c, 0xb77bff, 2); } this.k = -1; this.stage++; sfx('gate'); p.hp = Math.min(p.maxhp, p.hp + 30); persist(); ui.banner('Gate open', 'Checkpoint saved'); }
    }
    if (this.bossF && this.bossF.dead == null) ui.boss(this.c.boss.name, this.bossF.hp / this.bossF.maxhp);
    const gz = this.k >= 0 ? pos.z : Math.min(pos.z + 6, 186), t = G.time; this.jug.position.lerp(P0.set(this.k >= 0 ? pos.x + 1 : this.cx(gz), pos.y + 2.4 + Math.sin(t * 3) * .25, gz + .5), 1 - Math.exp(-3 * dt)); this.jug.rotation.y = t; if (Math.random() < dt * 10) fx.burst(this.jug.position.x, this.jug.position.y, this.jug.position.z, 0xffe07a, 1, { v: .4, up: .2, s: .08, g: 1 });
    this.hud();
  }
  exit() { persist(); }
}
register('story', () => new Story());
