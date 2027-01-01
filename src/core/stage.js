// The dressing room: your character on a neon turntable, drawn live behind the menu.
import * as THREE from 'three';
import { G } from './engine.js';
import { Avatar, prop } from './avatar.js';
import { uni, TX } from './toy.js';
import { neonUp } from './neonsign.js';
export const ROOMS = { studio: ['Studio', '#2b1d6e', '#ff4f87', '#18e0ff'], aurora: ['Aurora', '#04162e', '#1fd0a0', '#7d4bd8'], sunset: ['Sunset', '#4b2f8f', '#ff8a4a', '#ffd23f'], candy: ['Candy', '#8d5be0', '#ffb8dc', '#8fe4ff'], mint: ['Mint', '#0c6b6b', '#a8f0c8', '#fff0a0'], night: ['Night city', '#05060f', '#24306e', '#ff2f7a'] };
let S, cam, av, el, yaw = .45, want = .45, tex, t = 0, drag = null, box = null, room;
function paint(k) { room = k; const R = ROOMS[k] || ROOMS.studio, c = document.createElement('canvas'); c.width = 512; c.height = 512; const x = c.getContext('2d'); let g = x.createLinearGradient(0, 0, 0, 512); g.addColorStop(0, R[1]); g.addColorStop(1, '#0d0b1a'); x.fillStyle = g; x.fillRect(0, 0, 512, 512); for (const [X, Y, r, q] of [[120, 180, 260, R[2]], [400, 240, 240, R[3]], [256, 460, 200, R[2]]]) { g = x.createRadialGradient(X, Y, 0, X, Y, r); g.addColorStop(0, q + 'bb'); g.addColorStop(1, q + '00'); x.fillStyle = g; x.fillRect(0, 0, 512, 512); }
  if (k === 'night') for (let i = 0; i < 22; i++) { const w = 18 + i * 7 % 26, h = 90 + i * 53 % 170; x.fillStyle = '#0a0c1c'; x.fillRect(i * 24, 430 - h, w, h); for (let a = 4; a < w - 4; a += 7) for (let b = 8; b < h - 6; b += 11) if ((i * 7 + a * 3 + b) % 5 < 2) { x.fillStyle = ['#ffd98a', '#18e0ff', '#ff6a9a'][(a + b) % 3]; x.fillRect(i * 24 + a, 430 - h + b, 3, 5); } } tex?.dispose(); tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; S.background = tex; }
export function stageOn(host, look, bg = 'studio') {
  el = host; if (!S) { S = new THREE.Scene(); cam = new THREE.PerspectiveCamera(28, 1, .1, 30); const k = new THREE.DirectionalLight(0xfff0e0, 2.3); k.position.set(2, 4, 5); const r = new THREE.PointLight(0xff2f7a, 30, 9); r.position.set(-2.2, 2.2, -1.6); const b = new THREE.PointLight(0x18e0ff, 30, 9); b.position.set(2.2, 1.4, -1.6); S.add(k, r, b, new THREE.AmbientLight(0xffffff, .55)); S.add(prop([[2.3, .16, 2.3, 0, -.1, 0, 0x2a2638, TX.metal, 0, { s: 'cyl', n: 48 }], [1.9, .05, 1.9, 0, -.01, 0, 0x3a3658, TX.panel, 0, { s: 'cyl', n: 48 }]]), prop([[2.16, .05, 2.16, 0, -.01, 0, 0x18e0ff, undefined, 0, { s: 'pipe', n: 56 }], [2.44, .05, 2.44, 0, -.13, 0, 0xff2f7a, undefined, 0, { s: 'pipe', n: 56 }]], 1)); }
  S.environment = G.mode?.scene?.environment || null; S.environmentIntensity = .55; paint(bg); dress(look); G.stage = draw; G.hide = false;
  host.onpointerdown = e => { drag = { x: e.clientX, y: want }; try { host.setPointerCapture(e.pointerId); } catch { } }; host.onpointermove = e => { if (drag) want = drag.y + (e.clientX - drag.x) * .011; }; host.onpointerup = host.onpointercancel = () => { drag = null; };
}
export function dress(look) { if (!S) return; const old = av; av = new Avatar(look); if (old) { S.remove(old.group); old.cloth.forEach(c => c.m.geometry.dispose()); } av.shadow.visible = false; S.add(av.group); }
export const backdrop = k => S && k !== room && paint(k);
export const act = (k, d = 1.6) => av?.play(k, d); export const mood = k => av?.feel(k, 2.6);
export function stageOff() { G.stage = null; el = null; }
function draw(r, dt) {
  if (!el?.isConnected) return stageOff(); const b = el.getBoundingClientRect(), H = innerHeight; if (b.width < 2 || b.height < 2) return; t += dt; yaw += (want + (drag ? 0 : Math.sin(t * .5) * .22) - yaw) * Math.min(1, dt * 7); av.group.rotation.y = yaw; const keep = [uni.snow.value, uni.pour.value, uni.wet.value, uni.nk.value]; uni.snow.value = uni.pour.value = uni.wet.value = uni.nk.value = 0; av.update(dt, { ground: true }); neonUp(dt);
  cam.aspect = b.width / b.height; const wide = cam.aspect > .8; cam.position.set(0, 1.45, wide ? 5.6 : 6.6); cam.lookAt(0, 1.02, 0); cam.updateProjectionMatrix(); r.setRenderTarget(null); const n = r.autoClear; r.autoClear = false; r.setScissorTest(true); r.setScissor(b.left, H - b.bottom, b.width, b.height); r.setViewport(b.left, H - b.bottom, b.width, b.height); r.clear(); r.render(S, cam); r.setScissorTest(false); r.setViewport(0, 0, innerWidth, H); r.autoClear = n; [uni.snow.value, uni.pour.value, uni.wet.value, uni.nk.value] = keep;
}
