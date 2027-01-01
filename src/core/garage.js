// Driving a car around an open world: controls, camera, boost and horn. Shared by the town and the history worlds.
import { input, layout } from './input.js';
import { ui } from './ui.js';
import { sfx, engine } from './audio.js';
import { fx } from './engine.js';
import { smoke } from './debris.js';
import { post } from './post.js';
import { angle } from './player.js';
import { Car } from './cars.js';
import { Drive, Parked } from './drive.js';
const hyp = Math.hypot;
export function motor(m, dt) {
  const o = m.ride, d = m.dr, P = m.pl, mx = input.move.x, my = input.move.y, boost = input.down('attack') && m.nitro > 0 && d.v > 2; m.nitro = boost ? m.nitro - dt * .3 : Math.min(1, m.nitro + dt * .12); d.o.max = o.boost > 0 ? 1.3 : 1; o.boost = (o.boost || 0) - dt; d.step(dt, -mx, my < -.45 ? my : Math.max(0, my, Math.abs(mx) > .25 && input.touch ? .6 : 0), input.down('jump'), boost);
    const g = o.g.position; o.yaw = d.yaw; o.v = d.v; if (o.car) engine(Math.abs(d.v) * 1.7); if (boost && Math.random() < dt * 60) for (const s of [-.5, .5]) fx.burst(g.x - Math.sin(d.yaw) * (o.hl + .1) + Math.cos(d.yaw) * s, g.y + .35, g.z - Math.cos(d.yaw) * (o.hl + .1) - Math.sin(d.yaw) * s, Math.random() < .5 ? 0xffb040 : 0x4ac8ff, 1, { v: .6, up: .6, s: .3, l: .22, g: 0 }); if (input.hit('throw')) { sfx('horn'); for (const q of m.people) if (q.near < 12) { q.poke(); } for (const c of m.cars || []) if (c.o) if (hyp(c.o.g.position.x - g.x, c.o.g.position.z - g.z) < 12) c.wait = 9; } P.av.update(dt, { ride: 1 });
    P.pos.set(g.x, g.y + .2, g.z); P.face = d.yaw; P.body.vel.set(d.vx, 0, d.vz); P.body.grounded = true; const back = d.v < -1.5; if (input.lookIdle > .5 || input.touch) P.yaw = angle(P.yaw, d.yaw + Math.PI * (back ? 0 : 1), 1 - Math.exp(-(back ? 1.2 : 3.4) * dt)); P.yaw -= input.look.x * 2.2; P.camera(dt); post.speed = Math.max(0, Math.min(.7, (Math.abs(d.v) - 15) / 9)); ui.extraNitro?.(m.nitro);
}
// The town's own cars
export const garage = {
  garageInit(list) { this.lot = []; this.ride = null; for (const [k, c, x, z, yaw] of list) { const o = new Car(k, c, this.scene).place(x, this.H(x, z), z, yaw); o.update(.01, { v: 0, turn: 0 }); this.lot.push(new Parked(o, this.world, this.H)); } },
  garageNear(p) { let b = null, bd = 1.5; for (const q of this.lot) { const g = q.c.g.position, d = hyp(g.x - p.x, g.z - p.z) - q.c.hl; if (d < bd && Math.abs(g.y - p.y) < 2.4) { bd = d; b = q; } } return b; },
  getIn(q) { document.getElementById('uprompt')?.remove(); const o = q.c, P = this.pl, g = o.g.position; q.drop(); this.lot.splice(this.lot.indexOf(q), 1); this.ride = o; this.world.solids.push(o.solid); this.dr = new Drive(o, this.world, this.H, { lim: 232, low: 2 }); this.nitro = 1; P.canMove = false; if (P.jets) P.jets.g.visible = false; P.av.group.removeFromParent(); P.av.group.position.copy(o.seat).setY(o.seat.y - .1); P.av.group.rotation.y = 0; P.av.group.scale.multiplyScalar(.74); P.av.shadow.visible = false; o.b.add(P.av.group); this.d0 = P.dist; P.dist = o.dist; layout([['jump', 'Brake', 'main'], ['attack', 'Boost', 'alt'], ['use', 'Get out'], ['throw', 'Horn']]); sfx('boost'); smoke(g.x, g.y + .3, g.z, 0xe8dcc8, 6, { s: 1.4, v: 2 }); ui.hint(input.touch ? 'Push the stick up to go. Boost, brake and horn are on the right.' : 'W to go, A and D to turn, Space to brake, J to boost, E to get out.'); this.ht = 6; },
  getOut() { const o = this.ride, P = this.pl; if (!o) return; engine(null); this.ride = null; P.av.group.removeFromParent(); P.av.group.scale.multiplyScalar(1 / .74); this.scene.add(P.av.group); P.av.shadow.visible = true; P.canMove = true; P.dist = this.d0; const g = o.g.position, y = this.dr.yaw, r = o.hw + .8; let x = g.x + Math.cos(y) * r, z = g.z - Math.sin(y) * r; if (this.world.boxes.some(b => !b.off && b.y1 > g.y + .6 && x > b.x0 - .4 && x < b.x1 + .4 && z > b.z0 - .4 && z < b.z1 + .4)) { x = g.x - Math.cos(y) * r; z = g.z + Math.sin(y) * r; } P.tp(x, this.H(x, z) + .3, z); this.dr = null; const a = this.world.solids; a.splice(a.indexOf(o.solid), 1); o.sync(); this.lot.push(new Parked(o, this.world, this.H)); post.speed = 0; layout(this.pads0 || []); },
  // Soft bodies for people, so you bump into them and they jump clear of cars
  garageUp(dt) { for (const q of this.lot) q.update(dt); for (const n of this.people) { if (!n.sol) { n.sol = { yaw: 0, hw: .3, hl: .3, vx: 0, vz: 0, soft: 1, jump: (nx, nz, v) => { if (v < 2 || n.kt > 0) return; n.kt = .8; n.kx = nx * 6 - nz * 4; n.kz = nz * 6 + nx * 4; n.poke(); sfx('boing'); } }; this.world.solids.push(n.sol); } const s = n.sol; if (n.kt > 0) { n.kt -= dt; n.p.x += n.kx * dt; n.p.z += n.kz * dt; } s.x = n.p.x; s.z = n.p.z; s.y0 = n.p.y; s.y1 = n.p.y + 1.8; s.off = n.hid || !n.av.group.visible; } },
};
