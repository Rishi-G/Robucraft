// Swirling round portals. They idle quietly, then wake up as the player gets close.
import * as THREE from 'three';
import { uni, surface, tagTex, TX } from './toy.js';
import { prop, glowMat, boxes } from './avatar.js';
const disc = new THREE.CircleGeometry(1, 40), torus = tagTex(new THREE.TorusGeometry(1.12, .17, 12, 48), TX.metal);
export function portal(a, b, frame, R = 2.4) {
  const g = new THREE.Group(), U = { t: { value: 0 }, w: { value: 0 }, a: { value: new THREE.Color(a) }, b: { value: new THREE.Color(b) } };
  const m = new THREE.Mesh(disc, new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: U, vertexShader: 'varying vec2 p;void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec2 p;uniform float t,w;uniform vec3 a,b;void main(){float r=length(p),q=atan(p.y,p.x);float s=sin(q*3.+7./(r+.22)-t*(2.6+w*1.2));float s2=sin(q*5.-4.5/(r+.3)+t*3.4);
    vec3 c=mix(a,b,smoothstep(-.25,.25,s));c=mix(c,vec3(1.),smoothstep(.55,.95,s2)*.5);c=mix(vec3(1.,.98,.9),c,smoothstep(.02,.34+w*.12,r));c*=.86+.3*smoothstep(1.,.35,r);c=mix(c,vec3(1.),smoothstep(.93,.985,r)*.7);gl_FragColor=vec4(c*(1.15+w*.35),1.);
    #include <colorspace_fragment>
    }` }));
  const fm = surface({ vertexColors: false, color: frame }), ring = new THREE.Mesh(torus, fm); ring.castShadow = true; const spin = new THREE.Group(); spin.add(m, ring); spin.position.y = R * 1.18; spin.scale.setScalar(R); g.add(spin);
  const studs = Array.from({ length: 8 }, (_, i) => { const s = new THREE.Mesh(boxes([[.24, .24, .24, 0, 0, 0, i % 2 ? a : b]]), glowMat); g.add(s); return s; });
  const base = prop([[R * 2.5, .34, 2.2, 0, .1, 0, frame], [R * 1.9, .3, 1.6, 0, .34, 0, 0xfff6e0]]); g.add(base);
  let wake = 0; g.wake = 0; g.R = R;
  g.update = (dt, near) => { wake += ((near ? 1 : 0) - wake) * (1 - Math.exp(-5 * dt)); g.wake = wake; U.t.value += dt * (.7 + wake * 1.6); U.w.value = wake; const p = 1 + wake * .1 + Math.sin(uni.t.value * 2) * .012; spin.scale.set(R * p, R * p, R); ring.rotation.z += dt * (.2 + wake * 2);
    studs.forEach((s, i) => { const q = i / 8 * Math.PI * 2 + U.t.value * .5, rr = R * (1.42 + wake * .16 + Math.sin(uni.t.value * 3 + i) * .04); s.position.set(Math.cos(q) * rr, R * 1.18 + Math.sin(q) * rr, 0); s.rotation.set(q, q * 2, 0); s.scale.setScalar(1 + wake * .6); }); };
  g.update(.01, false); return g;
}
