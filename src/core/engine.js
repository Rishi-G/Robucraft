import * as THREE from 'three';
import { save } from './save.js';
import { input, initInput, pollInput, endInput, layout } from './input.js';
import { ui } from './ui.js';
import { voxelMats } from './voxel.js';
import { engine as hum } from './audio.js';

export const G = { mode: null, time: 0, paused: false, camera: new THREE.PerspectiveCamera(62, 1, .1, 420), stop: 0, shake: 0 };
let renderer, last = 0, avg = 16, ratio = 1, busy = false;
const sun = new THREE.DirectionalLight(0xffffff, 2), amb = new THREE.HemisphereLight(0xffffff, 0x888888, 1.6);

export function initEngine() {
  const cv = document.getElementById('game');
  renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: devicePixelRatio < 2, powerPreference: 'high-performance' });
  G.renderer = renderer; setQuality(); resize(); addEventListener('resize', resize); initInput(cv); requestAnimationFrame(loop);
}
export function setQuality() { const m = { low: .7, medium: 1, high: 2, auto: 1.5 }[save.quality] || 1.5; ratio = Math.min(devicePixelRatio, m); renderer.setPixelRatio(ratio); resize(); }
function resize() { const w = innerWidth, h = innerHeight; renderer.setSize(w, h, false); G.camera.aspect = w / h; G.camera.fov = w < h ? 74 : 62; G.camera.updateProjectionMatrix(); }

// Gradient sky drawn on one big sphere, with fog tinted to match the horizon.
const skyMat = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { top: { value: new THREE.Color() }, bot: { value: new THREE.Color() }, sunC: { value: new THREE.Color() }, dir: { value: new THREE.Vector3(.4, .5, .6) }, stars: { value: 0 } },
  vertexShader: 'varying vec3 v;void main(){v=position;vec4 p=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position=p.xyww;}',
  fragmentShader: `varying vec3 v;uniform vec3 top,bot,sunC,dir;uniform float stars;float h(vec3 p){return fract(sin(dot(p,vec3(12.9,78.2,37.7)))*43758.5);}
  void main(){vec3 n=normalize(v);float t=smoothstep(-.02,.55,n.y);vec3 c=mix(bot,top,t);float s=max(dot(n,normalize(dir)),0.);c+=sunC*(pow(s,350.)*1.5+pow(s,9.)*.22);
  if(stars>0.){vec3 g=floor(n*110.);float r=h(g);c+=step(.9975,r)*stars*smoothstep(.0,.35,n.y);}gl_FragColor=vec4(c,1.);
  #include <colorspace_fragment>
  }` });
const sky = new THREE.Mesh(new THREE.SphereGeometry(300, 24, 16), skyMat); sky.frustumCulled = false; sky.renderOrder = -10;
export const SKIES = {
  day: { top: 0x3f8fe8, bot: 0xc9ecff, sun: 0xfff2cc, si: 2.3, amb: 0xdcecff, gnd: 0x9a8f78, ai: 1.7, dir: [.45, .75, .35] },
  sunset: { top: 0x4b3f8f, bot: 0xffb27a, sun: 0xffc27d, si: 2.2, amb: 0xffd9c2, gnd: 0x7a5f86, ai: 1.5, dir: [-.6, .28, -.7] },
  night: { top: 0x0b1033, bot: 0x2b3a78, sun: 0xa9bcff, si: 1.1, amb: 0x8fa0e8, gnd: 0x2a2f55, ai: 1.4, dir: [.4, .6, -.5], stars: 1 },
  frost: { top: 0x5a86b8, bot: 0xdcebf5, sun: 0xeaf6ff, si: 1.9, amb: 0xd4e6ff, gnd: 0x7f93ad, ai: 1.6, dir: [.5, .5, .5] },
  ember: { top: 0x2b1326, bot: 0xd9552b, sun: 0xffa060, si: 2, amb: 0xffa98a, gnd: 0x5a2630, ai: 1.4, dir: [-.4, .45, .6] },
  void: { top: 0x120a2b, bot: 0x5a3a9c, sun: 0xd2b0ff, si: 1.6, amb: 0xb59cf0, gnd: 0x35265e, ai: 1.5, dir: [.3, .7, .5], stars: 1 },
  jungle: { top: 0x3f9db0, bot: 0xf4ecc0, sun: 0xffeeb0, si: 2.4, amb: 0xe4f2cc, gnd: 0x5c6b42, ai: 1.6, dir: [.5, .7, .2] },
  candy: { top: 0x7a6bf0, bot: 0xffd0e6, sun: 0xffffff, si: 2, amb: 0xfff0fa, gnd: 0xb08fd0, ai: 1.8, dir: [.3, .8, .4] },
};
export function setSky(scene, name = 'day', far = 150) {
  const s = SKIES[name] || SKIES.day; skyMat.uniforms.top.value.setHex(s.top); skyMat.uniforms.bot.value.setHex(s.bot); skyMat.uniforms.sunC.value.setHex(s.sun); skyMat.uniforms.dir.value.set(...s.dir); skyMat.uniforms.stars.value = s.stars || 0;
  scene.add(sky, sun, sun.target, amb); sun.color.setHex(s.sun); sun.intensity = s.si; sun.position.set(...s.dir); amb.color.setHex(s.amb); amb.groundColor.setHex(s.gnd); amb.intensity = s.ai; scene.fog = new THREE.Fog(s.bot, far * .35, far);
}

// Little cubes for every hit, splash and sparkle, in a single draw call.
const PN = 420; export const fx = {
  mesh: null, list: Array.from({ length: PN }, () => ({ l: 0 })), i: 0, m: new THREE.Matrix4(), c: new THREE.Color(),
  init(scene) { if (!this.mesh) { this.mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial(), PN); this.mesh.frustumCulled = false; for (let i = 0; i < PN; i++) this.mesh.setColorAt(i, this.c.setHex(0xffffff)); } for (const p of this.list) p.l = 0; scene.add(this.mesh); this.update(0); },
  burst(x, y, z, color, n = 10, { v = 5, up = 3, s = .14, l = .6, g = 14 } = {}) { for (let k = 0; k < n; k++) { const i = this.i = (this.i + 1) % PN, p = this.list[i]; Object.assign(p, { x, y, z, vx: (Math.random() - .5) * v * 2, vy: Math.random() * up + up * .3, vz: (Math.random() - .5) * v * 2, l: l * (.6 + Math.random() * .6), m: l, s: s * (.6 + Math.random() * .8), g }); this.mesh.setColorAt(i, this.c.setHex(color)); } this.mesh.instanceColor.needsUpdate = true; },
  update(dt) { this.list.forEach((p, i) => { if (p.l > 0) { p.l -= dt; p.vy -= p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; const s = p.s * Math.min(1, Math.max(0, p.l / p.m) * 2); this.m.makeScale(s, s, s).setPosition(p.x, p.y, p.z); } else this.m.makeScale(0, 0, 0); this.mesh.setMatrixAt(i, this.m); }); this.mesh.instanceMatrix.needsUpdate = true; },
};
export const shake = n => G.shake = Math.min(1.2, Math.max(G.shake, n));
export const makeScene = (skyName, far) => { const s = new THREE.Scene(); setSky(s, skyName, far); fx.init(s); return s; };

const modes = {}; export const register = (n, f) => modes[n] = f;
export async function go(name, params = {}) {
  if (busy) return; busy = true; hum(null); ui.closeAll(); await ui.fade(true, params.title); 
  try {
    G.mode?.exit?.(); G.mode?.world?.dispose(); G.mode?.scene?.traverse(o => { if (o.isMesh && o.geometry && !o.isInstancedMesh && o !== sky) o.geometry.dispose(); });
    ui.reset(); input.clear(); input.enabled = true; input.wantLock = false; layout([]); G.paused = false; G.stop = 0; G.shake = 0; document.exitPointerLock?.();
    const m = modes[name](); m.name = name; await m.enter(params); G.mode = m; document.body.dataset.mode = name; m.update(1 / 60);
  } catch (e) { console.error(e); busy = false; ui.toast('That world failed to load. Going back to the hub.'); if (name !== 'hub') { await ui.fade(false); return go('hub'); } }
  busy = false; ui.fade(false);
}
export function tick(dt) {
  if (!G.mode || busy) return; pollInput(dt);
  if (input.hit('pause') && !ui.modal) ui.pause();
  if (!G.paused) { let d = dt; if (G.stop > 0) { G.stop -= dt; d = dt * .06; } G.time += d; G.mode.update(d); fx.update(d); G.mode.world?.flush(2);
    sky.position.copy(G.camera.position); if (G.shake > 0) { G.shake = Math.max(0, G.shake - dt * 2.4); const s = G.shake * .35; G.camera.position.x += (Math.random() - .5) * s; G.camera.position.y += (Math.random() - .5) * s; } voxelMats[1].color.setScalar(1 + Math.sin(G.time * 2.5) * .07); }
  endInput();
}
export const render = () => G.mode && renderer.render(G.mode.scene, G.camera);
function loop(t) {
  requestAnimationFrame(loop); const raw = t - last; last = t; if (G.manual) return; if (raw > 0 && raw < 200) avg += (raw - avg) * .02;
  // Auto quality: lower the resolution when frames run long, raise it again when there is room.
  if (save.quality === 'auto' && G.mode && t - (loop.q || 0) > 2500) { loop.q = t; const max = Math.min(devicePixelRatio, 1.5), r = avg > 24 ? Math.max(.6, ratio - .2) : avg < 17.5 ? Math.min(max, ratio + .1) : ratio; if (Math.abs(r - ratio) > .01) { ratio = r; renderer.setPixelRatio(r); } }
  tick(Math.min(raw / 1000, .05) || .016); render();
}
