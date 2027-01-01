// Boot jets: a short soft flame under each foot, with a hot core, for double jumps and for flying suits.
import * as THREE from 'three';
import { uni } from './toy.js';
import { smoke } from './debris.js';
const geo = (() => { const p = [], n = [], ix = [], R = 10, S = 14; for (let j = 0; j <= R; j++) for (let i = 0; i <= S; i++) { const a = i / S * 6.2832, u = j / R, r = .5 * Math.pow(Math.sin(Math.PI * Math.min(1, .28 + u * .72)), .8); p.push(Math.sin(a) * r, -u, Math.cos(a) * r); n.push(Math.sin(a), .1, Math.cos(a)); if (j < R && i < S) { const q = j * (S + 1) + i; ix.push(q, q + S + 1, q + 1, q + 1, q + S + 1, q + S + 2); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setIndex(ix); return g; })();
const mat = (hot, cool) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { t: uni.t, k: { value: 0 }, hot: { value: new THREE.Color(hot) }, cool: { value: new THREE.Color(cool) } },
  vertexShader: 'varying float u;varying vec3 nn,vv;uniform float t,k;void main(){u=-position.y;vec3 q=position;float w=u*u;q.x+=(sin(t*41.+u*9.)*.10+sin(t*67.+u*17.)*.05)*w;q.z+=(cos(t*37.+u*11.)*.10)*w;q.y*=.82+.18*sin(t*53.)*k;vec4 m=modelViewMatrix*vec4(q,1.);nn=normalize(normalMatrix*normal);vv=normalize(-m.xyz);gl_Position=projectionMatrix*m;}',
  fragmentShader: 'varying float u;varying vec3 nn,vv;uniform float t,k;uniform vec3 hot,cool;void main(){float f=pow(abs(dot(normalize(nn),normalize(vv))),1.5);float fl=.85+.15*sin(u*26.-t*60.);float tail=smoothstep(1.,.12,u);vec3 c=mix(cool,hot,f*smoothstep(.75,.0,u));c=mix(c,vec3(1.),smoothstep(.55,1.,f)*smoothstep(.45,.0,u)*.8);gl_FragColor=vec4(c*fl*1.5,f*tail*k*.9);}' });
const V = new THREE.Vector3();
export class Jets {
  constructor(hot = 0xffe2a0, cool = 0xff6a1e, size = .34) { this.m = mat(hot, cool); this.size = size; this.g = new THREE.Group(); this.f = [0, 1].map(() => { const q = new THREE.Mesh(geo, this.m); q.frustumCulled = false; q.renderOrder = 7; q.userData.keep = true; this.g.add(q); return q; }); this.k = 0; this.g.visible = false; this.sm = 0; }
  color(hot, cool) { this.m.uniforms.hot.value.setHex(hot); this.m.uniforms.cool.value.setHex(cool); }
  // at: two world points, power 0..1, dir: which way the flame points
  update(dt, at, power, len = 1, dir, puff = 1) {
    this.k += (power - this.k) * (1 - Math.exp(-(power > this.k ? 30 : 12) * dt)); const on = this.k > .03; this.g.visible = on; if (!on) return; this.m.uniforms.k.value = Math.min(1, this.k);
    this.f.forEach((q, i) => { q.position.copy(at[i]); q.scale.set(this.size * (.7 + this.k * .3), len * this.k, this.size * (.7 + this.k * .3)); if (dir) q.quaternion.setFromUnitVectors(V.set(0, -1, 0), dir); else q.quaternion.identity(); });
    if (puff && (this.sm -= dt) < 0 && power > .2) { this.sm = .035; const p = at[Math.random() * 2 | 0], d = dir || V.set(0, -1, 0), l = len * .8; smoke(p.x + d.x * l, p.y + d.y * l, p.z + d.z * l, 0xe9e6e4, 1, { s: .55 * puff, v: .5, up: .5, l: .75, spread: .07, a: .34, dx: d.x * 2, dz: d.z * 2 }); }
  }
}
