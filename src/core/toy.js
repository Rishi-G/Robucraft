// The toy look: rounded shapes, a soft sheen on the edges, and a small bevel on every block.
import * as THREE from 'three';
export const uni = { rim: { value: new THREE.Color(0xffffff) }, t: { value: 0 } };
export function toyify(m, bevel = false) {
  m.onBeforeCompile = s => {
    s.uniforms.rimC = uni.rim;
    if (bevel) { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW; varying vec3 vNW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW = position; vNW = normal;'); }
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 rimC;' + (bevel ? 'varying vec3 vW; varying vec3 vNW;' : ''))
      .replace('#include <opaque_fragment>', `${bevel ? `
        vec3 bf = abs(fract(vW) - .5); vec3 an = abs(vNW); bf *= 1. - an; float be = max(bf.x, max(bf.y, bf.z)); float bw = fwidth(be) * 1.2 + .012;
        float bl = smoothstep(.5 - .05 - bw, .5 - .02, be) * (1. - smoothstep(18., 46., length(vViewPosition))); outgoingLight *= 1. - bl * .07; outgoingLight += smoothstep(.40 - bw, .44, be) * (1. - bl) * .035 * (1. - smoothstep(14., 34., length(vViewPosition)));` : `
        float rf = pow(1. - abs(dot(normalize(normal), normalize(vViewPosition))), 2.6); outgoingLight += rimC * rf * .34;
        vec3 hv = normalize(normalize(vViewPosition) + vec3(.25, .8, .35)); outgoingLight += vec3(pow(max(dot(normalize(normal), hv), 0.), 46.) * .22);`}
        #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => bevel ? 'toyb' : 'toy'; return m;
}
const T = new THREE.BoxGeometry(1, 1, 1, 3, 3, 3), TP = T.attributes.position.array, TI = T.index.array, PLAIN = new THREE.BoxGeometry(1, 1, 1), PP = PLAIN.attributes.position.array, PN = PLAIN.attributes.normal.array, PI_ = PLAIN.index.array;
// Appends one box to the arrays. Anything big enough to notice gets rounded corners.
export function pushBox(o, w, h, d, x, y, z, c, round = true) {
  const m = Math.min(w, h, d), b = o.p.length / 3, H = [w / 2, h / 2, d / 2], O = [x, y, z];
  if (!round || m < .1) { for (let i = 0; i < PP.length; i += 3) { for (let a = 0; a < 3; a++) { o.p.push(O[a] + PP[i + a] * 2 * H[a]); o.n.push(PN[i + a]); } o.k.push(c.r, c.g, c.b); } for (const i of PI_) o.ix.push(i + b); return; }
  const r = Math.min(m * .27, .32), q = [0, 0, 0], e = [0, 0, 0];
  for (let i = 0; i < TP.length; i += 3) { for (let a = 0; a < 3; a++) { const v = TP[i + a], s = Math.sign(v); q[a] = s * (H[a] - r); e[a] = Math.abs(v) > .4 ? s : 0; } const l = Math.hypot(...e); for (let a = 0; a < 3; a++) { o.p.push(O[a] + q[a] + e[a] / l * r); o.n.push(e[a] / l); } o.k.push(c.r, c.g, c.b); }
  for (const i of TI) o.ix.push(i + b);
}
