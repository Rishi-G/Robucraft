// What wheels and feet throw up, and the marks they leave. Powder hangs and drifts with the wind, lumps fly and fall back,
// water goes up in sheets. Everything is one draw call, plus one for the tracks.
import * as THREE from 'three';
import { input } from './input.js';
import { uni } from './toy.js';
const N = input.touch ? 420 : 900, TN = input.touch ? 360 : 640, R = Math.random, D = new THREE.Object3D(), A = new Float32Array(N * 4), B = new Float32Array(N * 4), list = Array.from({ length: N }, () => ({ l: 0 })), marks = Array.from({ length: TN }, () => ({ l: 0 }));
let puffs, tracks, at = 0, mk = 0, live = false, seen = false; const env = { bright: 1, wind: 0, cover: 0, damp: 0, ice: 0, on: false, H: null }; export const ground = env;
function build() {
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); for (const [n, d] of [['a', A], ['b', B]]) { const q = new THREE.InstancedBufferAttribute(d, 4); q.setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, q); } g.instanceCount = N;
  // a: place and size. b: opacity, kind (0 powder, 1 lump, 2 water), seed, turn
  puffs = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { lit: { value: 1 }, tA: uni.tA }, vertexShader: 'attribute vec4 a,b;varying vec2 q;varying vec4 k;void main(){q=position.xy;k=b;float c=cos(b.w),s=sin(b.w);vec4 m=modelViewMatrix*vec4(a.xyz,1.);m.xy+=vec2(position.x*c-position.y*s,position.x*s+position.y*c)*a.w;k.x*=smoothstep(1.,3.6,-m.z);m.z+=a.w*.3;gl_Position=b.x<.01?vec4(2.,2.,2.,1.):projectionMatrix*m;}',
    fragmentShader: `precision highp sampler2DArray;uniform sampler2DArray tA;uniform float lit;varying vec2 q;varying vec4 k;void main(){float d=length(q);if(d>1.)discard;float n=texture(tA,vec3(q*.16+k.z,9.)).r*.6+texture(tA,vec3(q*.34+k.z*3.,2.)).g*.4,al,sh=.9+.2*q.y+(n-.5)*.5;vec3 c=vec3(1.02,1.05,1.1);
      if(k.y<.5)al=smoothstep(1.,.1,d+(n-.5)*1.5)*.8;else if(k.y<1.5){al=smoothstep(1.,.72,d+(n-.5)*.6);sh=.78+.26*q.y;}else{al=smoothstep(1.,.2,d+(n-.5)*1.1)*.6;c=vec3(.74,.84,.93);}
      gl_FragColor=vec4(c*sh*lit,al*k.x);
      #include <colorspace_fragment>
      }` })); puffs.frustumCulled = false; puffs.renderOrder = 7;
  tracks = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, uniforms: { lit: { value: 1 } }, vertexShader: 'varying vec2 u;varying vec3 k;void main(){u=uv-.5;k=instanceColor;gl_Position=projectionMatrix*viewMatrix*modelMatrix*instanceMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec2 u;varying vec3 k;uniform float lit;void main(){float e,a;vec3 c;if(k.r>.5){e=length(u)*2.;a=smoothstep(1.,.75,e);c=mix(vec3(.42,.5,.66),vec3(.9,.94,1.),smoothstep(.55,.85,e));}else{e=abs(u.x)*2.;float tr=step(.5,fract(u.y*5.+e*.6));a=smoothstep(1.,.85,e);c=mix(vec3(.4,.48,.64)+tr*.13,vec3(.93,.96,1.),smoothstep(.6,.8,e));}gl_FragColor=vec4(c*lit,a*k.g*.72);
    #include <colorspace_fragment>
    }` }), TN); tracks.setColorAt(0, new THREE.Color(0, 0, 0)); tracks.frustumCulled = false; tracks.renderOrder = 1; for (const o of [puffs, tracks]) o.userData.keep = 1;
}
export function attach(scene) { if (!puffs) build(); scene.add(puffs, tracks); for (const p of list) p.l = 0; for (const p of marks) p.l = 0; live = seen = true; }
function put(k, x, y, z, vx, vy, vz, s, l, o) { const p = list[at = (at + 1) % N]; Object.assign(p, { k, x, y, z, vx, vy, vz, s, l, m: l, o, q: R(), w: R() * 6.28, r: (R() - .5) * 2, y0: y }); live = true; }
export const mote = (...a) => { if (puffs) put(...a); };
export function mark(x, y, z, yaw, w, len, foot = 0, o = 1) { const p = marks[mk = (mk + 1) % TN]; Object.assign(p, { x, y, z, yaw, w, len, foot, l: o, px: 0, rz: 0 }); const H = env.H; if (H && Math.abs(H(x, z) - y) < .6) { const S = Math.sin(yaw), C = Math.cos(yaw), e = len * .5; p.y = H(x, z); p.px = -Math.atan2(H(x + S * e, z + C * e) - H(x - S * e, z - C * e), len); p.rz = Math.atan2(H(x + C * .3, z - S * .3) - H(x - C * .3, z + S * .3), .6); } seen = true; }
// One vehicle, once a frame. c keeps its own odometer. cold: a world that is always snowy.
export function wake(c, x, y, z, yaw, v, slip, dt, { hw = .9, hl = 1.8, cold = false, marks: M = true } = {}) {
  const snow = cold ? 1 : env.on ? Math.max(0, (env.cover - .22) / .78) : 0, wet = !cold && env.on && snow < .1 ? Math.max(0, (env.damp - .4) / .6) : 0; if (snow + wet <= 0) return false; const sp = Math.abs(v), sl = Math.abs(slip), e = Math.min(1, sp / 20) + Math.min(1, sl / 5) * .7; if (sp < 1.2) return true;
  const S = Math.sin(yaw), C = Math.cos(yaw), g = Math.sign(v) || 1, bx = x - S * hl * .72 * g, bz = z - C * hl * .72 * g, vx = S * v + C * slip, vz = C * v - S * slip, q = input.touch ? .6 : 1;
  for (const s of [-1, 1]) { const wx = bx + C * hw * .82 * s, wz = bz - S * hw * .82 * s, n = k => { const f = k * e * dt * q; return Math.floor(f) + (R() < f % 1 ? 1 : 0); }, out = (.6 + sl * .25) * s, side = -Math.sign(slip) * Math.min(4, sl * .5);
    if (snow) { // rooster tail: lumps thrown up and back, a plume of powder behind them, and a skirt along the sills
      for (let i = n(62 * snow); i--;) put(1, wx, y + .12, wz, vx * .35 + C * (out + side) + (R() - .5) * 2, 2.4 + R() * (2.4 + e * 4.2), vz * .35 - S * (out + side) + (R() - .5) * 2, .035 + R() * .075, .7 + R() * .5, 1);
      for (let i = n(58 * snow); i--;) put(0, wx - S * R() * .6, y + .2, wz - C * R() * .6, vx * (.32 + R() * .2) + C * out * 1.4 + (R() - .5), 1.4 + R() * (1.2 + e * 2.6), vz * (.32 + R() * .2) - S * out * 1.4 + (R() - .5), .3 + R() * .34, .9 + R() * 1, .85);
      if (sp > 7) for (let i = n(16 * snow); i--;) { const f = (R() - .2) * hl; put(0, x + S * f + C * hw * s, y + .12, z + C * f - S * hw * s, vx * .5 + C * s * 1.8, .5 + R() * .6, vz * .5 - S * s * 1.8, .16 + R() * .16, .5 + R() * .4, .42); } }
    else if (sp > 4) { for (let i = n(30 * wet); i--;) put(2, wx, y + .1, wz, vx * .45 + C * (out * 1.6 + side) + (R() - .5), 1 + R() * (1.4 + e * 2.2), vz * .45 - S * (out * 1.6 + side) + (R() - .5), .05 + R() * .1, .35 + R() * .3, .75); for (let i = n(13 * wet); i--;) put(0, wx, y + .25, wz, vx * .55, .6 + R(), vz * .55, .3 + R() * .3, .5 + R() * .4, .2); } }
  if (snow && M) { c.odo = (c.odo || 0) + sp * dt; if (c.odo > .5) { const L = Math.min(c.odo, 1.6) + .08; c.odo = 0; for (const s of [-1, 1]) mark(bx + C * hw * .78 * s, y, bz - S * hw * .78 * s, yaw, .34, L, 0, Math.min(1, snow * 1.3)); } } return true;
}
export function kick(x, y, z, vx, vz, snow) { for (let i = 0; i < 5; i++) put(snow ? i < 3 ? 1 : 0 : 2, x, y + .06, z, vx * .2 + (R() - .5) * 1.6, 1 + R() * 1.4, vz * .2 + (R() - .5) * 1.6, snow && i > 2 ? .14 : .03 + R() * .03, .4 + R() * .2, snow ? .7 : .8); }
export function step(dt) {
  if (!puffs) return; const lit = .2 + env.bright * .8; puffs.material.uniforms.lit.value = lit; tracks.material.uniforms.lit.value = lit; puffs.visible = live; tracks.visible = seen;
  if (live) { live = false; for (let i = 0; i < N; i++) { const p = list[i], j = i * 4; if (p.l <= 0) { B[j] = 0; continue; } live = true; p.l -= dt; const u = Math.max(0, 1 - p.l / p.m), dr = p.k === 0 ? 2.1 : .35, f = Math.exp(-dr * dt), W = env.wind * (p.k === 0 ? 5 : 1); p.vx = (p.vx - W) * f + W; p.vz = (p.vz - W * .5) * f + W * .5; p.vy = p.k === 0 ? p.vy * f - .5 * dt : p.vy - 11 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; if (p.k && p.vy < 0 && p.y < p.y0 - .1) p.l = Math.min(p.l, .05); p.w += p.r * dt; A[j] = p.x; A[j + 1] = p.y; A[j + 2] = p.z; A[j + 3] = p.k === 0 ? p.s * (1 + u * 3.4) : p.s; B[j] = p.o * (p.k === 0 ? Math.min(1, u * 9) * (1 - u) * (1 - u * .3) : Math.min(1, (1 - u) * 4)); B[j + 1] = p.k; B[j + 2] = p.q; B[j + 3] = p.w; } const g = puffs.geometry.attributes; g.a.needsUpdate = g.b.needsUpdate = true; }
  if (seen) { seen = false; const melt = dt * (.006 + env.fall * .03 + (env.cold || env.cover > .2 ? 0 : .5)), K = tracks.instanceColor; for (let i = 0; i < TN; i++) { const p = marks[i]; if (p.l > 0) { seen = true; p.l -= melt; D.position.set(p.x, p.y + .035, p.z); D.rotation.set(p.px, p.yaw, p.rz, 'YXZ'); D.scale.set(p.w, 1, p.len); } else D.scale.set(0, 0, 0); D.updateMatrix(); tracks.setMatrixAt(i, D.matrix); K.setXYZ(i, p.foot, Math.max(0, Math.min(1, p.l * 3)), 0); } tracks.instanceMatrix.needsUpdate = K.needsUpdate = true; }
}
env.fall = 0;
