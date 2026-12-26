// The hub: a floating island with a portal to every game.
import * as THREE from 'three';
import { VoxelWorld, B, fbm, hash } from '../core/voxel.js';
import { Avatar, LOOKS, Animal } from '../core/avatar.js';
import { Player, angle } from '../core/player.js';
import { G, makeScene, fx, register } from '../core/engine.js';
import { input, layout } from '../core/input.js';
import { ui } from '../core/ui.js';
import { music, sfx } from '../core/audio.js';
import { save } from '../core/save.js';
import { STRUCT } from '../ai/structures.js';
export const GATES = [
  { id: 'story', name: 'Broken Sun', color: B.orange, glow: B.lamp }, { id: 'race', name: 'Turbo Circuit', color: B.red, glow: B.lava }, { id: 'temple', name: 'Lost Temple', color: B.gold, glow: B.crystal },
  { id: 'create', name: 'Create World', color: B.white, glow: B.crystal }, { id: 'bike', name: 'Highway Rider', color: B.blue, glow: B.rune }, { id: 'obby', name: 'Sky Obby', color: B.pink, glow: B.rune },
];
export let openGame = { fn: null };
const label = t => { const c = document.createElement('canvas'); c.width = 512; c.height = 96; const x = c.getContext('2d'); x.font = '62px Lilita, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineWidth = 14; x.lineJoin = 'round'; x.strokeStyle = '#171336'; x.strokeText(t, 256, 50); x.fillStyle = '#fff3dc'; x.fillText(t, 256, 50); const m = new THREE.CanvasTexture(c); m.colorSpace = THREE.SRGBColorSpace; const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: m, depthWrite: false })); s.scale.set(7, 1.3, 1); return s; };
class Hub {
  async enter({ title = false, from }) {
    const S = 76, C = 38, w = this.world = new VoxelWorld(S, 60, S); this.scene = makeScene('sunset', 190); await document.fonts?.load?.('62px Lilita').catch(() => { });
    for (let z = 0; z < S; z++) for (let x = 0; x < S; x++) { const d = Math.hypot(x + .5 - C, z + .5 - C), n = fbm(x * .09, z * .09, 3), R = 31 + n * 5; if (d > R) continue; const top = 24 + (d > 25 ? Math.floor((d - 25) * .5 * n) : 0), dep = Math.floor((R - d) * .75 + n * 6) + 2; for (let y = Math.max(1, top - dep); y <= top; y++) w.set(x, y, z, y === top ? B.grass : y > top - 3 ? B.dirt : hash(x, y, z) > .97 ? B.crystal : B.stone); if (d < 7.5) w.set(x, top, z, (x + z) % 2 ? B.path : B.marble); }
    const Y = 25, put = (dx, dz) => (x, y, z, id) => w.set(C + dx + x, Y + y, C + dz + z, id); STRUCT.fountain.f(put(0, 0), 3);
    this.gates = GATES.map((g, i) => { const a = i / 6 * Math.PI * 2 + Math.PI / 6, X = Math.round(C + Math.sin(a) * 21), Z = Math.round(C + Math.cos(a) * 21), ax = Math.abs(Math.cos(a)) > .6; for (let k = -3; k <= 3; k++) for (let y = 0; y < 8; y++) { const e = Math.abs(k) === 3 || y > 6, x = ax ? X + k : X, z = ax ? Z : Z + k; w.set(x, 24, z, B.marble); if (e) { w.set(x, Y + y, z, g.color); w.set(ax ? x : x + (Math.sin(a) > 0 ? 1 : -1), Y + y, ax ? z + (Math.cos(a) > 0 ? 1 : -1) : z, g.color); } else { w.set(ax ? x : x + (Math.sin(a) > 0 ? 1 : -1), Y + y, ax ? z + (Math.cos(a) > 0 ? 1 : -1) : z, g.glow); } } for (let r = 7; r < 21; r++) for (let k = -1; k <= 1; k++) { const x = Math.round(C + Math.sin(a) * r + Math.cos(a) * k), z = Math.round(C + Math.cos(a) * r - Math.sin(a) * k); if (w.get(x, 24, z)) w.set(x, 24, z, B.path); } const s = label(g.name); s.position.set(X + .5, Y + 9.6, Z + .5); this.scene.add(s); return { ...g, x: X + .5, z: Z + .5, a }; });
    for (let i = 0; i < 26; i++) { const a = i * 2.4, r = 13 + hash(i, 1) * 15, x = Math.round(Math.sin(a) * r), z = Math.round(Math.cos(a) * r); if (this.gates.some(g => { const d = Math.atan2(Math.sin(a - g.a), Math.cos(a - g.a)); return Math.abs(d) < .24; })) continue; const y = w.top(C + x, C + z); if (y < 25) continue; STRUCT.tree.f((X, q, Z, id) => w.set(C + x + X, y + q, C + z + Z, id), 2 + (i % 3), i % 4 === 0 ? B.blossom : B.leaves, { seed: i }); }
    for (const [x, y, z, r] of [[8, 34, 10, 5], [66, 40, 14, 6], [68, 32, 62, 5], [10, 42, 64, 4]]) for (let i = -r; i <= r; i++) for (let k = -r; k <= r; k++) for (let j = 0; j < r; j++) if (Math.hypot(i, k) < r - j * 1.1) w.set(x + i, y - j, z + k, j ? B.stone : B.grass);
    w.buildAll(); this.scene.add(w.group);
    const g = this.gates.find(q => q.id === from), sp = g ? [g.x - Math.sin(g.a) * 5, g.z - Math.cos(g.a) * 5] : [C + .5, C - 9]; const p = this.pl = new Player(this.scene, w, save.look, sp[0], Y + .2, sp[1]); p.yaw = g ? g.a : Math.PI; p.face = g ? g.a + Math.PI : 0; input.wantLock = true; music('hub'); this.cool = 1.5;
    this.npcs = ['ninja', 'robot', 'astronaut', 'dino', 'royal'].map((l, i) => { const av = new Avatar(l), a = i * 1.26 + .3; av.group.position.set(C + Math.sin(a) * 10, Y, C + Math.cos(a) * 10); this.scene.add(av.group); return { av, d: a, t: 0, s: 0 }; }); this.pets = ['fox', 'sheep', 'dog'].map((k, i) => { const av = new Animal(k); av.group.position.set(C + 12 * Math.sin(i * 2 + 1), Y, C + 12 * Math.cos(i * 2 + 1)); this.scene.add(av.group); return { av, d: i, t: 0, s: 0 }; });
    layout([['jump', 'Jump', 'main']]); this.title = title; if (title) { p.canMove = false; this.orb = .6; p.av.group.visible = false; } else this.tip();
  }
  tip() { ui.hint(input.touch ? 'Left thumb moves, right thumb looks. Walk into a portal.' : 'WASD to move, mouse to look. Walk into a portal.'); clearTimeout(this.ht); this.ht = setTimeout(() => G.mode === this && ui.hint(''), 7000); }
  start() { this.title = false; this.pl.canMove = true; this.tip(); }
  update(dt) {
    const C = 38, w = this.world, p = this.pl.pos; for (const n of [...this.npcs, ...this.pets]) { const g = n.av.group.position; n.t -= dt; if (n.t <= 0) { n.t = 1 + Math.random() * 4; n.s = Math.random() < .65 ? 2.4 : 0; n.d += (Math.random() - .5) * 2.6; } if (n.s) { const x = g.x + Math.sin(n.d) * n.s * dt, z = g.z + Math.cos(n.d) * n.s * dt, r = Math.hypot(x - C, z - C); if (r > 18 || r < 5.5 || w.solid(x | 0, 25, z | 0)) n.d += 1.9; else { g.x = x; g.z = z; } } const near = !this.title && Math.hypot(g.x - p.x, g.z - p.z) < 3.4; if (near) { n.s = 0; n.d = Math.atan2(p.x - g.x, p.z - g.z); } n.av.group.rotation.y = angle(n.av.group.rotation.y, n.d, .12); n.av.update(dt, { speed: n.s, wave: near }); }
    if (Math.random() < dt * 16) { const g = this.gates[Math.random() * 6 | 0]; fx.burst(g.x + (Math.random() - .5) * 4, 26 + Math.random() * 4, g.z + (Math.random() - .5) * 2, 0xfff3dc, 1, { v: .6, up: 3, s: .12, l: 1.1, g: -2 }); }
    if (this.title) { this.orb += dt * .07; const a = this.orb, c = G.camera, r = c.aspect < 1 ? 74 : 54; c.position.set(C + Math.sin(a) * r, 46, C + Math.cos(a) * r); c.lookAt(C, c.aspect < 1 ? 28 : 33, C); return; }
    this.pl.update(dt); this.cool -= dt; if (p.y < 6) { this.pl.tp(C + .5, 28, C - 9); sfx('lose'); } if (this.cool <= 0) for (const g of this.gates) if (Math.hypot(p.x - g.x, p.z - g.z) < 2.6) { this.cool = 1.5; p.x -= Math.sin(g.a) * 3; p.z -= Math.cos(g.a) * 3; this.pl.body.vel.set(0, 0, 0); sfx('gate'); openGame.fn?.(g.id); break; }
    ui.hud({ left: `${save.bits} bits` });
  }
}
register('hub', () => new Hub());
