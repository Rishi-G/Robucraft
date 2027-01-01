// Weather and time of day. A small simulation: clouds, temperature, wind and damp air decide what falls from the sky,
// rain fills puddles, snow settles below freezing, and both go away again when it warms up.
import * as THREE from 'three';
import { G, sky, fx, shake, SKIES } from './engine.js';
import { uni } from './toy.js';
import { save, persist } from './save.js';
import { sfx, ambience } from './audio.js';
import { input } from './input.js';
export const PRESETS = { // temp in °C; the rest 0 to 1
  clear: { n: 'Clear', temp: 27, cloud: .08, rain: 0, wind: .15, fog: 0 }, cloudy: { n: 'Cloudy', temp: 23, cloud: .75, rain: 0, wind: .3, fog: .04 }, drizzle: { n: 'Drizzle', temp: 21, cloud: .7, rain: .35, wind: .2, fog: .1 }, monsoon: { n: 'Monsoon', temp: 25, cloud: 1, rain: 1, wind: .75, fog: .16 }, fog: { n: 'Fog', temp: 9, cloud: .45, rain: 0, wind: .03, fog: .85 }, snow: { n: 'Snow', temp: -5, cloud: .7, rain: .7, wind: .2, fog: .12 }, blizzard: { n: 'Blizzard', temp: -14, cloud: .95, rain: 1, wind: 1, fog: .5 }, aandhi: { n: 'Dust storm', temp: 41, cloud: .25, rain: 0, wind: 1, fog: .5 },
};
export const TIMES = { auto: 'Auto', dawn: 'Dawn', day: 'Day', evening: 'Evening', night: 'Night' }, HOUR = { dawn: 6.6, day: 12, evening: 18.1, night: 23 };
const NEXT = { clear: ['cloudy', 'clear', 'fog', 'aandhi'], cloudy: ['drizzle', 'monsoon', 'clear', 'snow'], drizzle: ['clear', 'monsoon', 'cloudy'], monsoon: ['drizzle', 'cloudy'], fog: ['clear', 'cloudy'], snow: ['cloudy', 'blizzard', 'clear'], blizzard: ['snow'], aandhi: ['clear', 'cloudy'] };
const KEYS = ['temp', 'cloud', 'rain', 'wind', 'fog'], LIVE = ['hub', 'yatra', 'league', 'race', 'bike', 'obby', 'warp', 'create'], AUTO = ['hub', 'yatra', 'league', 'race', 'bike'], CLOCK = ['hub', 'league', 'race', 'bike', 'obby'];
const ease = (a, b, k) => a + (b - a) * k, cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const pick = save.wx ||= { w: 'auto', t: 'auto' };
export const wx = { now: { ...PRESETS.clear }, want: { ...PRESETS.clear }, name: 'clear', hour: 15.2, damp: 0, cover: 0, on: false, next: 50, dust: 0, snowing: 0, raining: 0, calm: false };
export function setWeather(k, v) { pick.w = k; if (v) pick.v = v; if (k === 'auto') wx.next = 6; else { wx.name = k; Object.assign(wx.want, k === 'mine' ? pick.v : PRESETS[k]); } persist(); }
export function setTime(k) { pick.t = k; if (HOUR[k] != null) wx.goal = HOUR[k]; else wx.goal = null; persist(); }
if (pick.w !== 'auto') { Object.assign(wx.want, pick.w === 'mine' ? pick.v : PRESETS[pick.w] || PRESETS.clear); wx.name = pick.w; Object.assign(wx.now, wx.want); } if (HOUR[pick.t] != null) wx.hour = HOUR[pick.t];
export const describe = () => { const n = wx.now, h = Math.floor(wx.hour), m = Math.floor(wx.hour % 1 * 60 / 5) * 5; return { sky: wx.snowing > .15 ? (n.wind > .7 ? 'Blizzard' : 'Snow') : wx.raining > .15 ? (wx.raining > .7 ? 'Heavy rain' : 'Rain') : wx.dust > .25 ? 'Dust storm' : n.fog > .4 ? 'Fog' : n.cloud > .5 ? 'Cloudy' : 'Clear', temp: Math.round(n.temp), wind: Math.round(n.wind * 70), night: wx.hour > 19 || wx.hour < 6, time: `${(h + 11) % 12 + 1}:${String(m).padStart(2, '0')} ${h < 12 ? 'am' : 'pm'}` }; };

// ---------- what falls ----------
const BOX = [44, 24, 44];
function field(n, kind) {
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); const s = new Float32Array(n * 4); for (let i = 0; i < n * 4; i++) s[i] = Math.random(); g.setAttribute('s', new THREE.InstancedBufferAttribute(s, 4)); g.instanceCount = n;
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, defines: { KIND: kind }, uniforms: { off: { value: new THREE.Vector3() }, v: { value: new THREE.Vector3() }, amt: { value: 0 }, t: uni.t, col: { value: new THREE.Color(1, 1, 1) } },
    vertexShader: `attribute vec4 s;uniform vec3 off,v;uniform float amt,t;varying vec2 q;varying float a;
    void main(){vec3 B=vec3(${BOX.map(b => b.toFixed(1)).join()});vec3 p=s.xyz*B+off*(.85+s.w*.3);
    #if KIND==1
    p.xz+=vec2(sin(t*1.1+s.w*40.),cos(t*.9+s.x*40.))*.7;
    #endif
    vec3 c=mod(p-cameraPosition,B)-B*.5;vec3 w=cameraPosition+c;float d=length(c);a=step(s.w,amt)*smoothstep(B.x*.5,B.x*.32,d)*smoothstep(.5,1.6,d);q=vec2(position.x,position.y*2.-1.);
    vec3 e=normalize(-c);
    #if KIND==0
    vec3 l=normalize(v);vec3 x=normalize(cross(l,e));w+=x*position.x*(.006+d*.0011)+l*position.y*(.45+s.x*.5);
    #elif KIND==1
    vec3 x=normalize(cross(vec3(0.,1.,0.),e)),y=cross(e,x);float r=.03+s.x*.045;w+=(x*position.x+y*q.y)*r;
    #else
    vec3 x=normalize(cross(vec3(0.,1.,0.),e)),y=cross(e,x);float r=.05+s.x*1.6*step(.72,s.y)+.02;w+=(x*position.x*(1.+step(.72,s.y))+y*q.y)*r;a*=mix(.8,.13,step(.72,s.y));
    #endif
    gl_Position=a<.01?vec4(2.,2.,2.,1.):projectionMatrix*viewMatrix*vec4(w,1.);}`,
    fragmentShader: `varying vec2 q;varying float a;uniform vec3 col;void main(){float k=${kind === 0 ? '(1.-abs(q.x))*smoothstep(1.,.2,abs(q.y))*.5' : 'smoothstep(1.,.25,length(q))'};gl_FragColor=vec4(col,k*a);
    #include <colorspace_fragment>
    }` }); const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.renderOrder = 6; o.visible = false; o.userData.keep = 1; return o;
}
let rain, snow, dust, rings, ringAt = 0, bolt, boltT = 0, strike = 14, home = null;
const V = new THREE.Vector3(), M = new THREE.Matrix4(), RI = Array.from({ length: 70 }, () => ({ l: 0 }));
function build() {
  const n = input.touch ? .6 : 1; rain = field(3000 * n | 0, 0); snow = field(2600 * n | 0, 1); dust = field(900 * n | 0, 2); rain.material.uniforms.col.value.set(.78, .87, 1); dust.material.uniforms.col.value.set(.85, .58, .32);
  rings = new THREE.InstancedMesh(new THREE.RingGeometry(.72, 1, 14).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xdff0ff, transparent: true, opacity: .42, depthWrite: false }), RI.length); rings.frustumCulled = false; rings.renderOrder = 2;
  bolt = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ color: new THREE.Color(3.4, 3.8, 5), side: THREE.DoubleSide, fog: false, transparent: true, depthWrite: false })); bolt.frustumCulled = false; bolt.visible = false; for (const o of [rain, snow, dust, rings, bolt]) o.userData.keep = 1;
}
function makeBolt() { // a forked zigzag of thin strips, far out on the horizon
  const c = G.camera.position, d = G.camera.getWorldDirection(V), a = Math.atan2(d.x, d.z) + (Math.random() - .5) * 1.3, R = 120, cx = c.x + Math.sin(a) * R, cz = c.z + Math.cos(a) * R, rx = Math.cos(a), rz = -Math.sin(a), P = []; const go = (x, y, w, lo, n) => { for (let i = 0; i < n && y > lo; i++) { const X = x + (Math.random() - .5) * 9, Y = y - 5 - Math.random() * 5; for (const [u, v] of [[x - w, y], [x + w, y], [X + w, Y], [x - w, y], [X + w, Y], [X - w, Y]]) P.push(cx + rx * u, v, cz + rz * u); if (w > .3 && Math.random() < .34) go(X, Y, w * .5, lo + 12, 5); x = X; y = Y; } }; go(0, c.y + 78, .55, c.y - 12, 30); bolt.geometry.dispose(); bolt.geometry = new THREE.BufferGeometry(); bolt.geometry.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
}
const off = { r: new THREE.Vector3(), s: new THREE.Vector3(), d: new THREE.Vector3() }, still = matchMedia('(prefers-reduced-motion: reduce)');
export function weather(dt) {
  const m = G.mode, on = LIVE.includes(m.name) && !['orbit', 'void', 'ember', 'neon'].includes(sky.name) && !(m.name === 'warp' && pick.w === 'auto'), n = wx.now, w = wx.want; wx.on = on;
  if (home !== m.scene) { home = m.scene; if (!rain) build(); home.add(rain, snow, dust, rings, bolt); m.slip0 = m.pl?.slip ?? null; }
  if (!on || (pick.w === 'auto' && (!AUTO.includes(m.name) || wx.calm))) { const off_ = !on; for (const k of KEYS) n[k] = ease(n[k], PRESETS.clear[k], off_ ? 1 : cl(dt)); if (off_) { wx.damp = wx.cover = 0; } }
  else { if (pick.w === 'auto' && (wx.next -= dt) < 0) { const L = NEXT[wx.name] || NEXT.clear, k = L[Math.random() * L.length | 0]; wx.name = k; Object.assign(w, PRESETS[k]); wx.next = k === 'blizzard' || k === 'aandhi' ? 45 : 70 + Math.random() * 60; } const k = 1 - Math.exp(-dt * .5); for (const q of KEYS) n[q] = ease(n[q], w[q], k); }
  // clock: one game day takes sixteen minutes. Chosen times glide round the shorter way.
  const clock = on && CLOCK.includes(m.name) && !(pick.t === 'auto' && m.name !== 'hub'); if (wx.goal != null) { const d = ((wx.goal - wx.hour + 36) % 24) - 12; wx.hour = (wx.hour + Math.sign(d) * Math.min(Math.abs(d), dt * 3.4) + 24) % 24; if (Math.abs(d) < .05) wx.goal = null; } else if (pick.t === 'auto' && clock) wx.hour = (wx.hour + dt * (wx.hour > 20 || wx.hour < 5 ? .05 : .025)) % 24;
  // physics of the air
  const cold = cl((1.5 - n.temp) / 3), fall = n.rain * cl(n.cloud * 2.2 - .5); wx.snowing = fall * cold; wx.raining = fall * (1 - cold); wx.dust = cl((n.temp - 33) / 6) * cl(n.wind * 1.6 - .6) * (1 - n.rain);
  wx.damp = cl(wx.damp + dt * (wx.raining * .09 - (.006 + cl(n.temp / 40) * .012 + n.wind * .01) * (1 - wx.raining)) + (wx.cover > 0 && n.temp > 2 ? dt * .01 : 0)); wx.cover = cl(wx.cover + dt * (wx.snowing * .05 - cl((n.temp - 1) / 14) * .09), 0, 1);
  const bowWant = on && wx.damp > .3 && wx.raining < .3 && wx.raining + wx.damp > .5 && n.cloud < .6 && sky.sunUp > .25 ? 1 : 0; sky.bow = ease(sky.bow, bowWant, 1 - Math.exp(-dt * .4));
  sky.cloud = n.cloud; sky.fog = Math.max(n.fog * .9, fall * .25); sky.dust = wx.dust; sky.hour = clock ? wx.hour : null; uni.wind.value = .35 + n.wind * 2.6; uni.snow.value = on ? wx.cover : 0; uni.pour.value = on ? wx.raining : 0;
  uni.wet.value = Math.max(sky.wet, on ? wx.damp * .95 : 0) * (1 - wx.cover * .8);
  // moving layers
  const wd = n.wind, f = (o, k, vx, vy, vz, a) => { k.x += vx * dt; k.y += vy * dt; k.z += vz * dt; for (let i = 0; i < 3; i++) { const b = 'xyz'[i]; if (Math.abs(k[b]) > 20000) k[b] %= BOX[i] * 20; } const u = o.material.uniforms; u.off.value.copy(k); u.v.value.set(vx, vy, vz); u.amt.value = a; o.visible = a > .01; };
  f(rain, off.r, 2 + wd * 9, -24, 1 + wd * 4, on ? wx.raining : 0); f(snow, off.s, .6 + wd * 11, -1.7 - wd * 2.5, .4 + wd * 5, on ? wx.snowing : 0); f(dust, off.d, 8 + wd * 12, -.3, 3 + wd * 4, on ? wx.dust : 0); { const b = sky.bright; rain.material.uniforms.col.value.setRGB(.5 + b * .3, .6 + b * .3, .75 + b * .3); snow.material.uniforms.col.value.setRGB(.42 + b * .58, .48 + b * .52, .62 + b * .4); dust.material.uniforms.col.value.setRGB(.86 * (.3 + b * .7), .6 * (.3 + b * .7), .35 * (.3 + b * .7)); }
  // drops landing round the player
  const H = m.H ? m.H.bind(m) : m.world?.top && m.name !== 'warp' ? m.world.top.bind(m.world) : null, c = m.pl?.pos || G.camera.position; rings.visible = on && !!H && (wx.raining > .05 || RI[0].l > 0);
  if (rings.visible) { for (let k = wx.raining * dt * 130 + Math.random(); k > 1; k--) { const r = RI[ringAt = (ringAt + 1) % RI.length], a = Math.random() * 6.28, R = Math.sqrt(Math.random()) * 11; r.x = c.x + Math.sin(a) * R; r.z = c.z + Math.cos(a) * R; r.y = H(r.x, r.z) + .04; if (r.y < 0 && m.name === 'hub') r.y = .05; r.l = .3; } RI.forEach((r, i) => { r.l -= dt; const s = r.l > 0 ? (.3 - r.l) * .75 + .02 : 0; M.makeScale(s, 1, s).setPosition(r.x || 0, r.y || 0, r.z || 0); rings.setMatrixAt(i, M); }); rings.instanceMatrix.needsUpdate = true; }
  // lightning: at most one flash every seven seconds, and none if the player asked for less motion
  sky.flash = Math.max(0, sky.flash - dt * 3.2); boltT -= dt; bolt.visible = boltT > 0; if (bolt.visible) bolt.material.opacity = cl(boltT * 5); if (on && wx.raining > .7 && n.wind > .5 && (strike -= dt) < 0) { strike = 7 + Math.random() * 13; makeBolt(); boltT = .32; if (!still.matches) sky.flash = .7; const far = .5 + Math.random() * 1.9; setTimeout(() => { if (G.mode === m && !G.paused) { sfx('thunder'); shake(.22); } }, far * 1000); }
  if (on && ['hub', 'yatra', 'create'].includes(m.name) && m.pl && m.slip0 != null) m.pl.slip = m.slip0 * (1 - wx.cover * .62 - wx.damp * .12);
  ambience(on && !G.paused ? wx.raining : 0, on && !G.paused ? Math.max(0, wd - .3) * 1.2 + wx.dust * .3 : 0);
}
export const quiet = () => ambience(0, 0);
