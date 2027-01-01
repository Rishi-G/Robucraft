// Neon signs. Lettering and icons are drawn as glass tubes on a dark plate that is lit like any other surface.
import * as THREE from 'three';
import { prop } from './avatar.js';
import { TX } from './toy.js';
import { ICON } from './icons.js';
const css = c => '#' + c.toString(16).padStart(6, '0'), all = new Set();
function tube(x, draw, c, w) { x.lineJoin = x.lineCap = 'round'; x.strokeStyle = css(c); x.shadowColor = css(c); x.globalAlpha = .5; x.lineWidth = w * 2.4; x.shadowBlur = w * 7; draw(); x.globalAlpha = 1; x.lineWidth = w * 1.25; x.shadowBlur = w * 3; draw(); x.shadowBlur = 0; x.strokeStyle = css(new THREE.Color(c).lerp(new THREE.Color(1, 1, 1), .78).getHex()); x.lineWidth = w * .7; draw(); }
function art(text, { c = 0xff2f7a, c2 = 0x18e0ff, icon, sub }) {
  const k = document.createElement('canvas'), H = 128, x = k.getContext('2d'); x.font = '64px Lilita, sans-serif'; const tw = Math.min(400, x.measureText(text).width), iw = icon ? 104 : 0, W = Math.ceil((tw + iw + 64) / 4) * 4; k.width = W; k.height = H; x.font = '64px Lilita, sans-serif'; x.fillStyle = '#000'; x.fillRect(0, 0, W, H); x.textBaseline = 'middle'; x.textAlign = 'left';
  tube(x, () => { x.beginPath(); x.roundRect(9, 9, W - 18, H - 18, 22); x.stroke(); }, c2, 3); if (icon) { const P = new Path2D(ICON[icon]); x.save(); x.translate(30, 24); x.scale(3.34, 3.34); tube(x, () => x.stroke(P), c2, 1.25); x.restore(); } tube(x, () => x.strokeText(text, 32 + iw, sub ? 52 : 67, 400), c, 3.4); x.fillStyle = css(new THREE.Color(c).multiplyScalar(.8).getHex()); x.globalAlpha = .7; x.fillText(text, 32 + iw, sub ? 52 : 67, 400); x.globalAlpha = 1; if (sub) { x.font = '24px Nunito, sans-serif'; x.fillStyle = css(c2); x.shadowColor = css(c2); x.shadowBlur = 8; x.fillText(sub, 34 + iw, 98, 400); }
  const t = new THREE.CanvasTexture(k); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return [t, W / H];
}
// h: height of the board in metres. post: leg length. Returns a group whose front faces +z; both faces read correctly.
export function neonSign(text, o = {}) {
  const g = new THREE.Group(), [map, asp] = art(text, o), h = o.h || 1, w = Math.min(o.max || 99, h * asp), H = w / asp, m = new THREE.MeshStandardMaterial({ color: 0x0b0a14, roughness: .35, metalness: .4, emissive: 0xffffff, emissiveMap: map, map, emissiveIntensity: 2.1 }), q = new THREE.PlaneGeometry(w * .97, H * .94);
  for (const s of [1, -1]) { const f = new THREE.Mesh(q, m); f.position.z = s * .125; f.rotation.y = s > 0 ? 0 : Math.PI; g.add(f); } const L = [[w + .16, H + .16, .2, 0, 0, 0, 0x2a2638, TX.metal, .4]]; if (o.post) for (const s of [-1, 1]) L.push([.16, o.post + H, .16, s * w * .36, -o.post / 2, -.02, 0x3a3648, TX.metal, 0, { s: 'cyl' }], [.5, .16, .5, s * w * .36, -o.post - H / 2 + .08, -.02, 0x3a3648, TX.metal, 0, { s: 'cyl' }]); g.add(prop(L));
  g.userData.w = w; const e = { g, m, t: Math.random() * 9, bad: o.bad || Math.random() < .12 }; all.add(e); map.addEventListener('dispose', () => all.delete(e)); return g;
}
// Tubes hum along, and now and then one stutters
export function neonUp(dt, night = 0) { for (const e of all) { e.t += dt; let k = 1 + Math.sin(e.t * 2.3) * .05; if (e.bad) { const u = e.t % 7; if (u < .5 && Math.sin(u * 46) > .1) k = .25; } e.m.emissiveIntensity = (1.12 + night * .2) * k; } }
