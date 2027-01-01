import * as THREE from 'three';
import { Body } from './voxel.js';
import { Avatar } from './avatar.js';
import { input } from './input.js';
import { G, fx } from './engine.js';
import { sfx } from './audio.js';
import { smoke } from './debris.js';
import { Jets } from './jet.js';
import { Care } from './comfort.js';
const FT = [new THREE.Vector3(), new THREE.Vector3()];
const smokeAt = p => smoke(p.x, p.y + .15, p.z, 0xe8dcc8, 6, { s: 1, v: 2 });
const V = new THREE.Vector3(), T = new THREE.Vector3(), D = new THREE.Vector3();
export const angle = (a, b, k) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return a + d * k; };
export class Player {
  constructor(scene, world, look, x, y, z) { this.scene = scene; this.world = world; this.body = new Body(x, y, z); this.av = new Avatar(look); scene.add(this.av.group); this.steps(); this.yaw = 0; this.pitch = .32; this.face = 0; this.dist = 6.4; this.speed = 7.4; this.jumpV = 10.4; this.g = 27; this.coyote = 0; this.buf = 0; this.canMove = true; this.fly = false; this.first = false; this.camY = y; this.safe = this.body.pos.clone(); this.slow = 1; this.cd = this.dist; this.slip = 1; this.hoverMax = 0; this.hov = 0; this.whirl = 0; this.spinCd = 0; this.rush = 0; this.skid = 0; }
  steps() { this.av.foot = (l, run) => { const p = this.body.pos; if (this.quiet) return; sfx('step'); if (run > .7) fx.burst(p.x - Math.sin(this.face) * .3, p.y + .06, p.z - Math.cos(this.face) * .3, 0xf0e6d4, 2, { v: .9, up: .9, s: .09, l: .28 }); }; }
  get pos() { return this.body.pos; }
  forward(o = V) { return o.set(-Math.sin(this.yaw), 0, -Math.cos(this.yaw)); }
  tp(x, y, z) { this.pos.set(x, y, z); this.body.vel.set(0, 0, 0); this.camY = y; this.body.on = null; }
  update(dt) {
    const b = this.body, w = this.world; this.yaw -= input.look.x; this.pitch = Math.max(this.first ? -1.5 : -.5, Math.min(this.first ? 1.5 : 1.25, this.pitch + input.look.y));
    let mx = input.move.x, my = input.move.y; if (!this.canMove) mx = my = 0;
    // With no camera input for a moment, the camera eases round behind the player. Handy with one thumb.
    if (input.touch && !this.rail && input.lookIdle > .7 && !this.first) this.yaw -= mx * dt * 1.5;
    const s = Math.sin(this.yaw), c = Math.cos(this.yaw), dx = mx * c - my * s, dz = -mx * s - my * c, m = Math.hypot(dx, dz); this.want = { x: dx, z: dz }; const care = this.care ||= new Care(this); care.update(dt, m); const sp = this.speed * care.speed * (this.runUp ? 1 + this.rush * .3 : 1) * this.slow * (this.fly ? 1.7 : 1), spd = Math.hypot(b.vel.x, b.vel.z), rev = m > .3 && spd > 5 && !care.gear && (dx * b.vel.x + dz * b.vel.z) / m / spd < -.35, k = 1 - Math.exp(-(b.grounded || this.fly ? (m > .1 ? 24 : 17) * this.slip * care.slip : m > .1 ? 8 : 6) * dt);
    // Holding a direction builds up to a full run; a sharp turn skids
    this.rush = m > .8 && !rev && !this.carry ? Math.min(1, (this.rush || 0) + dt * 1.5) : m > .4 ? Math.max(0, (this.rush || 0) - dt * 2) : 0; if (rev && b.grounded && !(this.skid > 0)) { this.skid = .2; sfx('skid'); fx.burst(b.pos.x, b.pos.y + .1, b.pos.z, 0xf0e4d0, 8, { v: 2.6, up: 1.6, s: .16, l: .4 }); } this.skid = (this.skid || 0) - dt;
    if (this.dash > 0) { this.dash -= dt; b.vel.x = this.dashV.x; b.vel.z = this.dashV.z; } else { b.vel.x += (dx * sp - b.vel.x) * k; b.vel.z += (dz * sp - b.vel.z) * k; }
    if (m > .1 && !this.lockFace) this.face = angle(this.face, Math.atan2(dx, dz), 1 - Math.exp(-(b.grounded ? 24 : 15) * dt));
    this.whirl -= dt; this.spinCd -= dt; if (this.spins && input.hit('attack') && this.spinCd <= 0 && this.canMove) { this.whirl = .36; this.spinCd = .5; this.av.play('whirl', .36); sfx('whirl'); }
    this.climbing = false; const mid = w.at(b.pos.x, b.pos.y + .6, b.pos.z), swim = mid === 5;
    if (this.fly) { const u = (input.down('jump') ? 1 : 0) - (input.down('down') || input.down('dodge') ? 1 : 0); b.vel.y += (u * 9 - b.vel.y) * k; }
    else {
      if (input.hit('jump') && this.canMove) this.buf = .16; this.buf -= dt; this.coyote = b.grounded ? .13 : this.coyote - dt;
      if (m > .3) { const fx_ = b.pos.x + dx / m * .75, fz = b.pos.z + dz / m * .75; if (w.at(fx_, b.pos.y + .2, fz) === 30 || w.at(fx_, b.pos.y + 1, fz) === 30) { this.climbing = true; b.vel.y = 4.6; } }
      if (!this.climbing) b.vel.y -= (swim ? 9 : this.g * (Math.abs(b.vel.y) < 2.4 && !b.grounded && input.down('jump') ? .62 : b.vel.y < -1 ? 1.14 : 1)) * dt; if (swim) { b.vel.y = Math.max(b.vel.y, -3); if (input.down('jump')) b.vel.y = 4.4; }
      // Double jump: one burst from the boots, ready again on landing
      if (this.hoverMax) { if (b.grounded) { this.fuel = this.hoverMax; this.hov = 0; } else if (input.hit('jump') && this.coyote <= 0 && this.fuel > 0 && this.canMove && !this.pop2) { this.hov = .36; this.fuel = 0; this.buf = 0; b.vel.y = Math.max(b.vel.y * .25, 0) + this.jumpV * .96; this.pop = true; sfx('hover'); this.av.squash(1.2); smoke(b.pos.x, b.pos.y, b.pos.z, 0xf2efec, 7, { s: .95, v: 2.4, up: .3, l: .8, spread: .2, a: .5 }); } else if (this.hov) this.hov = Math.max(0, this.hov - dt); }
      if (this.buf > 0 && this.coyote > 0) { this.av.squash(1.28); b.vel.y = this.jumpV; this.buf = this.coyote = 0; b.grounded = false; b.on = null; sfx('jump'); fx.burst(b.pos.x, b.pos.y + .1, b.pos.z, 0xffffff, 4, { v: 2, up: 1, s: .1, l: .3 }); }
      if (b.vel.y > 4 && !input.down('jump') && !this.climbing && !swim && !this.pop) b.vel.y -= 26 * dt; if (b.vel.y < 0) this.pop = false;
    }
    // Grab a ledge that is just out of reach and pull up
    if (this.mant) { const q = this.mant; q.t += dt; const k = Math.min(1, q.t / .26); b.pos.set(q.x + (q.X - q.x) * k * k, q.y + (q.Y - q.y) * Math.min(1, k * 1.5), q.z + (q.Z - q.z) * k * k); b.vel.set(0, 0, 0); if (k >= 1) { this.mant = null; b.grounded = true; } }
    else if (!b.grounded && b.wall && m > .5 && b.vel.y < 4 && b.vel.y > -14 && !this.fly && !this.climbing && this.canMove && !this.noMantle) { const X = b.pos.x + dx / m * .75, Z = b.pos.z + dz / m * .75; for (let h = .45; h <= 1.75; h += .1) if (!b.hit(w, X, b.pos.y + h, Z)) { if (b.hit(w, X, b.pos.y + h - .14, Z) && !b.hit(w, b.pos.x, b.pos.y + h, b.pos.z)) { this.mant = { t: 0, x: b.pos.x, y: b.pos.y, z: b.pos.z, X, Y: b.pos.y + h, Z }; this.av.play('mantle', .3); sfx('land'); } break; } }
    const fall = b.vel.y; b.vel.y = Math.max(b.vel.y, -34); if (!this.mant) b.move(w, dt); if (b.grounded && !b.was && fall < -3) this.av.land(Math.min(1, -fall / 22)); if (b.grounded && !b.was && fall < -9) { sfx('land'); this.av.squash(.78); if (fall < -19 && spd > 5 && !this.av.act && !this.board) { this.av.play('roll', .42); smokeAt(b.pos); } fx.burst(b.pos.x, b.pos.y + .1, b.pos.z, 0xffffff, 6, { v: 2.5, up: 1.2, s: .1, l: .35 }); }
    if (b.grounded && !b.on) this.safe.copy(b.pos); if (this.fly && b.grounded && input.down('down')) this.fly = false;
    const g = this.av.group; g.position.set(b.pos.x, b.pos.y + b.lift, b.pos.z); g.rotation.y = this.face; g.visible = !this.first;
    this.av.update(dt, { speed: Math.hypot(b.vel.x, b.vel.z), air: !b.grounded && !this.climbing && !this.fly && Math.abs(b.vel.y) > 1.5, climb: this.climbing, carry: this.carry || (this.pushing -= dt) > 0, grind: this.board && b.grounded, tilt: this.boardTilt || 0, fly: this.fly, hover: this.hov, look: this.look, vy: b.vel.y, skid: this.skid > 0, rush: this.rush, ground: b.grounded && !this.board && !care.gear, care }); care.after(dt);
    if (this.hoverMax) { if (!this.jets) { this.jets = new Jets(); this.scene.add(this.jets.g); } const C = Math.cos(this.face) * .17, S_ = Math.sin(this.face) * .17, y = b.pos.y + b.lift + .12; FT[0].set(b.pos.x - C, y, b.pos.z + S_); FT[1].set(b.pos.x + C, y, b.pos.z - S_); this.jets.update(dt, FT, this.hov > 0 ? 1 : 0, 1.25); }
    this.av.shadow.visible = b.grounded; this.camera(dt);
  }
  camera(dt) {
    if (this.rail) return this.rail(dt, this); const b = this.body, cam = G.camera; this.camY += (b.pos.y + b.lift - this.camY) * (1 - Math.exp(-(this.first ? 40 : b.grounded ? 16 : 11) * dt));
    D.set(Math.sin(this.yaw) * Math.cos(this.pitch), Math.sin(this.pitch), Math.cos(this.yaw) * Math.cos(this.pitch));
    if (this.first) { cam.position.set(b.pos.x, this.camY + 1.58, b.pos.z); cam.lookAt(T.copy(cam.position).sub(D)); return; }
    T.set(b.pos.x, this.camY + 1.55, b.pos.z); let d = this.dist * (cam.aspect < 1 ? 1.2 : 1); const r = this.world.ray(T, D, d + .3, id => this.world.camSolid ? this.world.camSolid(id) : id !== 14 && id !== 5 && id !== 12 && id !== 17); if (r) d = Math.max(1.1, r.t - .35);
    this.cd = d < this.cd ? d : this.cd + (d - this.cd) * (1 - Math.exp(-5 * dt)); cam.position.copy(T).addScaledVector(D, this.cd); cam.lookAt(T);
  }
}
