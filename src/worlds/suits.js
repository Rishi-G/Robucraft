// The twelve rescue suits of Varsha Bay. Each is shaped after an animal, and flies and fights its own way.
import * as THREE from 'three';
import { Avatar, prop } from '../core/avatar.js';
import { Jets } from '../core/jet.js';
import { TX } from '../core/toy.js';
const P = TX.paint, M = TX.metal, cyl = { s: 'cyl' }, H2 = Math.PI / 2, two = [-1, 1];
// a shell, b second colour, c trim, g glow. sp speed, hp armour, rate shots a second, dmg, gun and power kinds
export const SUITS = [
  { id: 'kingfisher', n: 'Kingfisher', a: 0x0f7f8f, b: 0xf2ead8, c: 0xe88a3a, g: 0x9ff4ff, sp: 34, hp: 8, rate: 6, dmg: 1, gun: 'dart', pow: 'dive', line: 'Fast and light. Power: a diving dash that cuts through anything.' },
  { id: 'rhino', n: 'Rhino', a: 0x6a7488, b: 0xd8d2c4, c: 0x3a4254, g: 0xffe0a0, sp: 24, hp: 16, rate: 1.8, dmg: 4, gun: 'shell', pow: 'ram', line: 'Slow and stubborn. Power: a charge nothing can stop.' },
  { id: 'firefly', n: 'Firefly', a: 0x24402c, b: 0xc8e85a, c: 0x10201a, g: 0xd8ff5a, sp: 30, hp: 8, rate: 4, dmg: 1, gun: 'seek', pow: 'swarm', line: 'Sparks that find their own way. Power: a swarm of thirty.' },
  { id: 'pangolin', n: 'Pangolin', a: 0x8a6444, b: 0xc8a078, c: 0x4a3424, g: 0xffc890, sp: 26, hp: 14, rate: 2.4, dmg: 1, gun: 'spread', pow: 'shield', line: 'Plates over plates. Power: a shield that throws shots back.' },
  { id: 'hornbill', n: 'Hornbill', a: 0x23242c, b: 0xf0c030, c: 0xf4f0e4, g: 0xffe070, sp: 29, hp: 10, rate: 1.6, dmg: 3, gun: 'sonic', pow: 'boom', line: 'A voice you can feel. Power: a boom that stops machines cold.' },
  { id: 'peacock', n: 'Peacock', a: 0x2048b0, b: 0x1f9a78, c: 0xc8a050, g: 0x7affd0, sp: 30, hp: 10, rate: 3, dmg: 1, gun: 'fan', pow: 'nova', line: 'Five feathers at a time. Power: the whole fan at once.' },
  { id: 'gharial', n: 'Gharial', a: 0x5f6a38, b: 0xd8cc98, c: 0x343a20, g: 0xf0ffb0, sp: 27, hp: 12, rate: 11, dmg: .7, gun: 'rapid', pow: 'ram', line: 'Snaps very, very quickly. Power: a long, low lunge.' },
  { id: 'cobra', n: 'Cobra', a: 0x5a3488, b: 0xe8d8f4, c: 0x2c1848, g: 0xf0a0ff, sp: 31, hp: 9, rate: 2.6, dmg: 1.4, gun: 'arc', pow: 'boom', line: 'Its strike jumps from one target to the next.' },
  { id: 'cloud', n: 'Stormcloud', a: 0x8fa4b8, b: 0xf4f8fc, c: 0x46586c, g: 0xa0dcff, sp: 32, hp: 11, rate: 2, dmg: 3, gun: 'bolt', pow: 'thunder', line: 'The ninth suit. Lightning falls where you look.' },
  { id: 'heron', n: 'Night Heron', a: 0x1a2440, b: 0xb8c4d8, c: 0x0c1224, g: 0xc8d8ff, sp: 40, hp: 14, rate: 7, dmg: 1.6, gun: 'dart', pow: 'dive', last: 1, line: 'Made for the longest night. Nothing in the sky is faster.' },
  { id: 'banyan', n: 'Banyan', a: 0x54402c, b: 0x2f8a54, c: 0xa88a58, g: 0xa8ffb0, sp: 28, hp: 24, rate: 3, dmg: 2, gun: 'seek', pow: 'heal', last: 1, line: 'Old, wide, and hard to move. Power: mends you and your friends.' },
  { id: 'daybreak', n: 'Daybreak', a: 0xf6f0e6, b: 0xe88aa0, c: 0x6ab0e0, g: 0xfff0c0, sp: 38, hp: 20, rate: 5, dmg: 2.4, gun: 'fan', pow: 'thunder', last: 1, line: 'Built from a piece of every suit that came before.' },
];
// what sits on the helmet, and how the four back vanes are cut
const CREST = {
  kingfisher: s => [[.16, .62, .16, 0, .36, .56, s.c, P, 0, { s: 'cone', rx: H2 + .12, n: 10 }], ...[0, 1, 2].map(i => [.07, .36 - i * .05, .12, 0, .74 - i * .06, -.14 - i * .13, s.a, P, .4, { rx: -.7 - i * .35 }])],
  rhino: s => [[.24, .5, .24, 0, .56, .46, s.b, P, 0, { s: 'cone', rx: .7, n: 12 }], [.15, .24, .15, 0, .74, .26, s.b, P, 0, { s: 'cone', rx: .4, n: 10 }], ...two.map(e => [.1, .22, .16, e * .34, .68, -.08, s.a, P, .5, { rz: -e * .5 }])],
  firefly: s => two.flatMap(e => [[.035, .5, .035, e * .2, .86, .16, s.c, M, 0, { ...cyl, rz: -e * .5, rx: .5 }], [.13, .13, .13, e * .32, 1.06, .3, s.b, P, 0, { s: 'ball' }]]),
  pangolin: s => Array.from({ length: 9 }, (_, i) => [.3 - (i / 3 | 0) * .03, .26, .08, (i % 3 - 1) * .2, .68 - (i / 3 | 0) * .17, .05 - (i / 3 | 0) * .2, i % 2 ? s.a : s.b, P, .4, { rx: -.5 - (i / 3 | 0) * .5 }]),
  hornbill: s => [[.18, .72, .2, 0, .34, .58, s.b, P, 0, { s: 'cone', rx: H2 + .35, n: 10 }], [.2, .22, .52, 0, .7, .2, s.b, P, .5, { n: 3, rx: -.1 }], [.1, .06, .5, 0, .8, .2, s.c, P, .4]],
  peacock: s => [-2, -1, 0, 1, 2].flatMap(i => [[.03, .4, .03, i * .1, .86, -.06, s.c, M, 0, { ...cyl, rz: -i * .22 }], [.12, .15, .05, i * .19, 1.08 - Math.abs(i) * .04, -.06, i % 2 ? s.a : s.b, P, 0, { s: 'ball' }]]),
  gharial: s => [[.24, .16, .7, 0, .18, .52, s.a, P, .5, { n: 3 }], [.2, .18, .2, 0, .24, .84, s.b, P, 0, { s: 'ball' }], ...[0, 1, 2, 3].map(i => [.07, .16, .12, 0, .72 - i * .08, .1 - i * .14, s.c, P, .3, { rx: -.4 }])],
  cobra: s => two.flatMap(e => [[.44, .86, .09, e * .34, .26, -.16, s.a, P, .5, { n: 3, rz: e * .2, ry: -e * .5 }], [.16, .5, .05, e * .4, .28, -.08, s.b, P, .5, { rz: e * .2, ry: -e * .5 }]]),
  cloud: s => [[.5, .34, .5, 0, .72, -.05, s.b, P, 0, { s: 'ball' }], [.4, .3, .4, .28, .62, -.06, s.a, P, 0, { s: 'ball' }], [.4, .3, .4, -.28, .62, -.06, s.a, P, 0, { s: 'ball' }]],
  heron: s => [[.12, .8, .12, 0, .34, .66, s.b, P, 0, { s: 'cone', rx: H2 + .05, n: 10 }], ...two.map(e => [.06, .9, .05, e * .07, .74, -.5, s.b, P, .5, { rx: -1.15, rz: e * .1 }])],
  banyan: s => [[.9, .2, .8, 0, .7, -.03, s.b, TX.leaves, 0, { s: 'ball' }], ...[0, 1, 2, 3, 4, 5].map(i => [.05, .5, .05, Math.sin(i * 1.05) * .4, .42, Math.cos(i * 1.05) * .34 - .1, s.a, TX.bark, 0, cyl])],
  daybreak: s => Array.from({ length: 7 }, (_, i) => { const a = (i - 3) * .36; return [.08, .5 - Math.abs(i - 3) * .05, .06, Math.sin(a) * .5, .5 + Math.cos(a) * .46, -.14, [s.b, s.c, 0xffd070][i % 3], P, .4, { rz: -a }]; }),
};
const VANE = { kingfisher: [1.15, .2], rhino: [.55, .44], firefly: [1, .3], pangolin: [.7, .42], hornbill: [1.05, .34], peacock: [1.3, .3], gharial: [.8, .24], cobra: [.9, .3], cloud: [1, .4], heron: [1.7, .2], banyan: [.9, .5], daybreak: [1.5, .28] };
const gem = (c, L) => prop(L.map(q => [...q.slice(0, 6), c, ...q.slice(7)]), 1);
export function suitUp(s, scale = 1) {
  const skin = { skin: s.b, shirt: s.a, pants: s.c, hair: s.a, hs: 'short', tx: { skin: M, shirt: P, pants: M }, eye: s.g, accent: s.b, trim: s.b, glove: s.a, belt: s.b }, av = new Avatar(skin, scale), q = av.parts, heavy = s.id === 'rhino' || s.id === 'banyan' ? 1.25 : 1;
  // helmet: a smooth hood with one wide band of light across the eyes
  q.head.add(prop([[.84, .8, .86, 0, .35, -.05, s.a, P, 0, { s: 'ball', n: 22 }], [.5, .24, .26, 0, .1, .24, s.b, P, .5, { n: 3, rx: .2 }], ...two.flatMap(e => [[.16, .4, .46, e * .36, .26, .04, s.b, P, .5, { n: 3, rz: -e * .16 }], [.1, .1, .1, e * .44, .32, .02, s.c, M, 0, { ...cyl, rz: H2 }]]), [.1, .05, .7, 0, .74, -.06, s.b, P, .5, { n: 2 }], ...CREST[s.id](s)]), gem(s.g, [[.34, .11, .07, 0, .37, .385, 0, undefined, .5, { n: 2 }], ...two.map(e => [.26, .1, .07, e * .24, .385, .31, 0, undefined, .5, { n: 2, ry: e * .62, rz: e * .1 }])]));
  // body: a deep keel like a bird's, shoulder caps, hip plates
  q.torso.add(prop([[.66 * heavy, .5, .5, 0, 1.06, 0, s.a, P, .5, { n: 4 }], [.3, .56, .26, 0, 1, .2, s.b, P, .5, { n: 4, rx: .1 }], [.6, .13, .44, 0, .76, 0, s.c, M, .4, { n: 2 }], [.44, .5, .2, 0, 1.06, -.29, s.c, M, .4, { n: 3 }], ...two.map(e => [.36 * heavy, .3, .4 * heavy, e * .44, 1.24, 0, s.b, P, 0, { s: 'dome', rz: -e * .5 }])]), gem(s.g, two.map(e => [.035, .3, .05, e * .2, 1.04, .22, 0, undefined, .4, { rz: e * .25 }])));
  // four vanes on the back: they fan out with speed and carry the thrusters
  const [len, wd] = VANE[s.id], vanes = []; for (const e of two) for (const [k, up] of [[0, .5], [1, -.55]]) { const g = new THREE.Group(); g.position.set(e * .2, 1.14 - k * .2, -.36); g.add(prop([[wd, len, .06, 0, len * .5, 0, k ? s.b : s.a, P, .45, { n: 3, t: .45 }], [wd * .4, len * .8, .08, 0, len * .44, -.01, s.c, M, .4, { t: .4 }]]), gem(s.g, [[wd * .16, len * .5, .09, 0, len * .42, 0, 0, undefined, .4]])); g.userData = { e, up }; av.parts.torso.add(g); vanes.push(g); }
  for (const e of ['L', 'R']) { const a = q['arm' + e + '2'] || q['arm' + e], l = q['leg' + e + '2'] || q['leg' + e]; a?.add(prop([[.26 * heavy, .3, .28 * heavy, 0, -.16, 0, s.a, P, .45, { n: 3 }], [.28 * heavy, .07, .3 * heavy, 0, -.04, 0, s.b, P, .5]])); l?.add(prop([[.3 * heavy, .32, .34 * heavy, 0, -.18, .01, s.a, P, .45, { n: 3 }], [.16, .2, .12, 0, -.02, .17, s.b, P, .5, { n: 2 }]])); }
  const jets = new Jets(0xffffff, s.g, .26); av.jets = jets; av.suit = s; const A = [new THREE.Vector3(), new THREE.Vector3()], D = new THREE.Vector3(), Q = new THREE.Quaternion();
  av.vanes = (dt, k) => { for (const g of vanes) { const { e, up } = g.userData, z = -e * (up > 0 ? .95 - k * .35 : 1.75 + k * .25), x = -.25 - k * .5; g.rotation.z += (z - g.rotation.z) * Math.min(1, dt * 6); g.rotation.x += (x - g.rotation.x) * Math.min(1, dt * 6); } };
  av.thrust = (dt, k) => { av.group.updateWorldMatrix(true, true); [vanes[1], vanes[3]].forEach((g, i) => { A[i].set(0, .1, -.06).applyMatrix4(g.matrixWorld); }); av.body.getWorldQuaternion(Q); D.set(0, -1, -.25).applyQuaternion(Q).normalize(); jets.update(dt, A, .35 + k * .65, .6 + k * 1.5, D, k > .5 ? .7 : 0); };
  return av;
}
