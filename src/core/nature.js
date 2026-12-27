// Water with moving ripples, and swaying grass, each drawn in one call.
import * as THREE from 'three';
import { uni, TX } from './toy.js';
export function water(size, len, color, y, o = {}) {
  const deep = new THREE.Color(color).multiplyScalar(o.deep ?? .5), m = new THREE.MeshStandardMaterial({ color, roughness: o.lava ? .8 : .07, metalness: 0, transparent: !!o.alpha, opacity: o.alpha || 1, envMapIntensity: 1.25 });
  m.onBeforeCompile = s => { s.uniforms.t = uni.t; s.uniforms.tD = uni.tD; s.uniforms.tA = uni.tA; s.uniforms.deep = { value: deep };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 wP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nwP=(modelMatrix*vec4(position,1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nprecision highp sampler2DArray;uniform float t;uniform vec3 deep;uniform sampler2DArray tD,tA;varying vec3 wP;vec2 rip(){vec2 a=texture(tD,vec3(wP.xz*.045+vec2(t*.012,t*.02),9.)).xy+texture(tD,vec3(wP.zx*.08-vec2(t*.021,t*.013),9.)).xy-1.;return a;}')
      .replace('#include <color_fragment>', o.lava ? `#include <color_fragment>
      {vec2 w=rip();vec3 k=texture(tA,vec3(wP.xz*.07+w*.6+vec2(0.,t*.012),22.)).rgb;float h=smoothstep(.36,.18,k.r);diffuseColor.rgb=mix(vec3(.1,.025,.02),diffuseColor.rgb,h*.4);}` : `#include <color_fragment>
      {vec2 w=rip();float f=texture(tA,vec3(wP.xz*.06+w*.7+t*.006,10.)).b;float c=smoothstep(.62,.95,f+length(w)*.5);diffuseColor.rgb=mix(deep,diffuseColor.rgb,.55+w.x*1.3+w.y);diffuseColor.rgb+=c*vec3(.35,.42,.42);}`)
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n{vec2 w=rip();normal=normalize(normal+(viewMatrix*vec4(w.x*1.1,0.,w.y*1.1,0.)).xyz);}')
      .replace('#include <emissivemap_fragment>', o.lava ? `#include <emissivemap_fragment>
      {vec2 w=rip();vec3 k=texture(tA,vec3(wP.xz*.07+w*.6+vec2(0.,t*.012),22.)).rgb;float h=smoothstep(.4,.16,k.r);totalEmissiveRadiance+=vec3(2.6,.62,.06)*h*(1.+.25*sin(t*1.7+wP.x*.3));}` : '#include <emissivemap_fragment>'); };
  m.customProgramCacheKey = () => 'water' + (o.lava ? 1 : 0); const w = new THREE.Mesh(new THREE.PlaneGeometry(size, len).rotateX(-Math.PI / 2), m); w.position.y = y; w.receiveShadow = true; return w;
}
// spots: [x, y, z, size]
export function grassField(spots, color, tip = 0xd8ff8a) {
  const p = [], ix = []; for (let b = 0; b < 5; b++) { const a = b * 1.256 + .3, r = .13 + (b % 2) * .1, X = Math.cos(a) * r, Z = Math.sin(a) * r, h = .42 + (b * 7 % 5) * .07, w = .055, c = Math.cos(a + 1.2) * w, s = Math.sin(a + 1.2) * w, i = p.length / 3; p.push(X - c, 0, Z - s, X + c, 0, Z + s, X - c * .7 + X * .4, h * .55, Z - s * .7 + Z * .4, X + c * .7 + X * .4, h * .55, Z + s * .7 + Z * .4, X * 2, h, Z * 2); ix.push(i, i + 1, i + 3, i, i + 3, i + 2, i + 2, i + 3, i + 4); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(new Float32Array(p.length).map((_, i) => i % 3 === 1 ? 1 : 0), 3)); g.setIndex(ix);
  const m = new THREE.MeshLambertMaterial({ color, side: THREE.DoubleSide }), T = new THREE.Color(tip); m.onBeforeCompile = s => { s.uniforms.t = uni.t; s.uniforms.who = uni.who; s.uniforms.tip = { value: T }; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float t;uniform vec3 who;varying float vH;').replace('#include <begin_vertex>', `#include <begin_vertex>
      vH=position.y;vec3 ip=instanceMatrix[3].xyz;float k=position.y*position.y*2.6;transformed.x+=k*(sin(t*1.9+ip.x*.6+ip.z*.4)*.17+sin(t*4.1+ip.z)*.05);transformed.z+=k*cos(t*1.5+ip.z*.5)*.12;vec2 aw=ip.xz-who.xz;float dd=length(aw);float ps=smoothstep(1.5,.2,dd)*step(abs(ip.y-who.y),1.6);transformed.xz+=normalize(aw+.001)*ps*position.y*1.3;transformed.y*=1.-ps*.5;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vH;uniform vec3 tip;').replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb*=.5+vH*1.35;diffuseColor.rgb=mix(diffuseColor.rgb,tip,smoothstep(.3,.75,vH)*.35);'); }; m.customProgramCacheKey = () => 'grass';
  const im = new THREE.InstancedMesh(g, m, spots.length), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), U = new THREE.Vector3(0, 1, 0), P = new THREE.Vector3(), S = new THREE.Vector3(); spots.forEach(([x, y, z, s = 1], i) => { M.compose(P.set(x, y, z), Q.setFromAxisAngle(U, x * 7 + z * 3), S.set(s, s * (.8 + (i * 37 % 10) * .05), s)); im.setMatrixAt(i, M); }); im.receiveShadow = true; im.computeBoundingSphere(); return im;
}
uni.who = { value: new THREE.Vector3(0, -99, 0) };
