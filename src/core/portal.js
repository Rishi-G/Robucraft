// Portals. A ring of cut stones with a neon tube set into it; inside, a turning funnel of scattered, bump-mapped texture
// lit by its own core; in front, a shaft of light with drifting dust, and a glow on the ground.
import * as THREE from 'three';
import { uni, TX } from './toy.js';
import { prop } from './avatar.js';
const disc = new THREE.CircleGeometry(1, 48), tube = new THREE.TorusGeometry(1.03, .035, 8, 56), cone = new THREE.CylinderGeometry(1.02, 1.55, 1, 32, 6, true).rotateX(-Math.PI / 2).translate(0, 0, .5), pool = new THREE.CircleGeometry(1, 32).rotateX(-Math.PI / 2);
// Scatter: each spot of the surface mixes three randomly shifted and turned copies of the picture, so no tile ever repeats
const SCATTER = `precision highp sampler2DArray;uniform sampler2DArray tA,tD;vec2 h2(vec2 p){return fract(sin(vec2(dot(p,vec2(127.1,311.7)),dot(p,vec2(269.5,183.3))))*43758.5);}
void scat(vec2 uv,float L,out vec3 col,out vec3 det){vec2 s=mat2(1.,0.,-.57735,1.1547)*uv*1.6,b=floor(s);vec3 t=vec3(fract(s),0.);t.z=1.-t.x-t.y;vec2 v1,v2,v3;vec3 w;if(t.z>0.){w=vec3(t.z,t.y,t.x);v1=b;v2=b+vec2(0.,1.);v3=b+vec2(1.,0.);}else{w=vec3(-t.z,1.-t.y,1.-t.x);v1=b+1.;v2=b+vec2(1.,0.);v3=b+vec2(0.,1.);}w=pow(w,vec3(5.));w/=w.x+w.y+w.z;col=det=vec3(0.);vec2 dx=dFdx(uv),dy=dFdy(uv);for(int i=0;i<3;i++){vec2 id=i==0?v1:i==1?v2:v3;float k=i==0?w.x:i==1?w.y:w.z;vec2 r=h2(id);float a=r.x*6.283,c=cos(a),n=sin(a);mat2 R=mat2(c,n,-n,c);vec3 q=vec3(R*uv+r*7.,L);col+=textureGrad(tA,q,R*dx,R*dy).rgb*k;vec3 d=textureGrad(tD,q,R*dx,R*dy).rgb;d.xy=(d.xy*2.-1.)*R;det+=d*k;}}`;
const VX = `varying vec2 p;varying vec3 eye;void main(){p=position.xy;eye=(inverse(modelMatrix)*vec4(cameraPosition,1.)).xyz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;
const FX = `varying vec2 p;varying vec3 eye;uniform float t,w,L;uniform vec3 a,b,rock;${SCATTER}
void main(){float r=length(p);vec3 V=normalize(eye-vec3(p,0.));vec2 sh=-V.xy/max(abs(V.z),.35);
 vec2 c0=sh*.42*(1.-r*r);vec2 q=p-c0;float R=length(q)+.001,A=atan(q.y,q.x);float dep=.55/(R+.12);
 float sw=A+dep*1.5-t*(.35+w*.5);vec2 uv=vec2(sw/6.2832*4.,dep*.9-t*(.16+w*.3));vec3 col,det;scat(vec2(uv.x*.8,uv.y),L,col,det);col*=2.;
 float se=abs(abs(atan(q.y,q.x))-3.1416);vec2 er=q/R,et=vec2(-er.y,er.x);vec3 N=normalize(vec3(er*.75+et*det.x*1.5+er*det.y*1.5,.55+R*.4));
 vec3 P=vec3(q,0.)+vec3(0.,0.,-dep);vec3 l0=normalize(vec3(-q,.18)),l1=normalize(vec3(cos(t*1.3),sin(t*1.3),.8)-vec3(q,0.)*.6);
 float core=exp(-R*3.1);float d0=max(dot(N,vec3(-er,.35)),0.),d1=max(dot(N,l1),0.);vec3 H=normalize(l1+V);float sp=pow(max(dot(N,H),1e-4),38.);
 float h=dot(col,vec3(.33)),crack=smoothstep(.95,.5,h+.12*sin(sw*3.+dep*4.-t));
 float band=smoothstep(.35,1.,sin(sw*3.+dep*5.)*.5+.5);vec3 glow=mix(a,b,band);
 vec3 c=rock*col*(d0*b*(1.1+core*5.)+d1*a*1.1+.1)+glow*(sp*1.1)+glow*crack*(.35+core*1.6+w*.45);
 float st=pow(max(0.,sin(sw*5.-dep*9.-t*2.6)),14.)*smoothstep(.1,.5,R);c+=mix(a,vec3(1.),.45)*st*(.5+w*.6);
 c=mix(c,mix(vec3(1.,.98,.92),b,.18)*(1.35+w*.7),smoothstep(.27+w*.1,.02,R));c*=smoothstep(1.02,.8,r)*.75+.25;c+=a*smoothstep(.86,1.,r)*.7;gl_FragColor=vec4(clamp(c,0.,6.),1.);
 #include <colorspace_fragment>
}`;
const shaftM = (U) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: U, vertexShader: 'varying vec3 o,v,n;void main(){o=position;vec4 m=modelViewMatrix*vec4(position,1.);v=-m.xyz;n=normalMatrix*normal;gl_Position=projectionMatrix*m;}', fragmentShader: `varying vec3 o,v,n;uniform float t,w;uniform vec3 a,b;float h(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(fract(sin(dot(i,vec2(12.9,78.2)))*437.),fract(sin(dot(i+vec2(1.,0.),vec2(12.9,78.2)))*437.),f.x),mix(fract(sin(dot(i+vec2(0.,1.),vec2(12.9,78.2)))*437.),fract(sin(dot(i+1.,vec2(12.9,78.2)))*437.),f.x),f.y);}
  void main(){float e=abs(dot(normalize(n+1e-5),normalize(v)));float A=atan(o.y,o.x);float s=h(vec2(A*3.+t*.2,o.z*1.3-t*.7))*.6+h(vec2(A*9.-t*.3,o.z*4.-t*1.3))*.4;float ray=.35+.65*smoothstep(.3,.8,h(vec2(A*5.+t*.15,t*.2)));float f=pow(max(1.-o.z,0.),1.7)*pow(max(e,0.),1.6)*ray*(.45+s);float mo=smoothstep(.955,1.,h(vec2(A*26.,o.z*22.-t*3.)))*max(1.-o.z,0.)*e;gl_FragColor=vec4(mix(a,b,o.z)*(f*(.34+w*.4)+mo*1.3),1.);
  #include <colorspace_fragment>
  }` });
const poolM = U => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -3, uniforms: U, vertexShader: 'varying vec2 p;void main(){p=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `varying vec2 p;uniform float t,w;uniform vec3 a,b;void main(){float r=length(p);float c=.8+.2*sin(atan(p.y,p.x)*6.+t*1.4)*sin(r*9.-t*2.);gl_FragColor=vec4(mix(b,a,r)*pow(max(0.,1.-r),1.8)*c*(.42+w*.35),1.);
  #include <colorspace_fragment>
  }` });
const LAYER = { race: TX.asphalt, era: TX.marble, dig: TX.crust, warp: TX.stone, story: TX.crust, sky: TX.ice, city: TX.metal };
// o.stone: which texture the ring is cut from, o.rock: colour of the stones, o.kind: picks the funnel
export function portal(a, b, frame, R = 2.4, o = {}) {
  const g = new THREE.Group(), ca = new THREE.Color(a), cb = new THREE.Color(b), rock = new THREE.Color(frame).lerp(new THREE.Color(1, 1, 1), .25), U = { t: { value: Math.random() * 20 }, w: { value: 0 }, a: { value: ca }, b: { value: cb }, rock: { value: rock }, L: { value: o.in ?? LAYER[o.kind] ?? TX.stone }, tA: uni.tA, tD: uni.tD };
  const spin = new THREE.Group(); spin.position.y = R * 1.18; spin.scale.setScalar(R); g.add(spin); const vortex = new THREE.Mesh(disc, new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: U, vertexShader: VX, fragmentShader: FX })); spin.add(vortex);
  const nm = new THREE.MeshBasicMaterial({ color: ca.clone().multiplyScalar(2.3) }), nb = new THREE.Mesh(tube, nm); nb.position.z = .19; const nc = new THREE.Mesh(tube, nm); nc.position.z = -.19; spin.add(nb, nc);
  const st = o.stone ?? TX.stone, L = [], n = 15, c2 = new THREE.Color(frame).multiplyScalar(.62).getHex(); for (let i = 0; i < n; i++) { const q = i / n * 6.283 + .1, key = i % 5 === 0, s = key ? .36 : .29, rr = R * (1.2 + (key ? .03 : (i * 7 % 3) * .008)); L.push([R * .46, R * s, R * (key ? .5 : .38 + (i % 3) * .03), Math.cos(q) * rr, R * 1.18 + Math.sin(q) * rr, 0, i % 2 ? frame : c2, st, .16, { rz: q + Math.PI / 2 }]); if (key) L.push([R * .2, R * .12, R * .56, Math.cos(q) * R * 1.36, R * 1.18 + Math.sin(q) * R * 1.36, 0, 0xffc933, TX.gold, .3, { rz: q + Math.PI / 2 }]); }
  L.push([R * 2.5, .34, 2.4, 0, .1, 0, frame, st, .2], [R * 1.9, .3, 1.7, 0, .36, 0, c2, st, .2], [R * 1.3, .34, 2.9, 0, .02, .2, c2, st, .2]); for (const s of [-1, 1]) L.push([.5, R * .7, .8, s * R * 1.12, R * .36, 0, frame, st, .2, { rz: s * .2 }]); g.add(prop(L));
  const runes = []; for (let i = 0; i < n; i++) if (i % 5) { const q = i / n * 6.283 + .1, k = i * 7 % 3; for (const z of [1, -1]) { runes.push([R * .15, R * .025, .03, Math.cos(q) * R * 1.21, R * 1.18 + Math.sin(q) * R * 1.21, z * R * .215, i % 2 ? a : b, undefined, 0, { rz: q + (k ? .6 : -.3) }], [R * .025, R * .13, .03, Math.cos(q + .03) * R * 1.21, R * 1.18 + Math.sin(q + .03) * R * 1.21, z * R * .215, i % 2 ? a : b, undefined, 0, { rz: q + k * .5 }]); } } const rune = prop(runes, 1); g.add(rune);
  const shaft = new THREE.Mesh(cone, shaftM(U)); shaft.position.set(0, R * 1.18, .1); shaft.scale.set(R * .96, R * .96, R * 2.3); shaft.renderOrder = 4; const glow = new THREE.Mesh(pool, poolM(U)); glow.position.set(0, .1, R * .7); glow.scale.set(R * 1.9, 1, R * 1.9); glow.renderOrder = 3; g.add(shaft, glow);
  let wake = 0; g.wake = 0; g.R = R; g.light = ca.clone().lerp(cb, .4);
  g.update = (dt, near, far) => { wake += ((near ? 1 : 0) - wake) * (1 - Math.exp(-5 * dt)); g.wake = wake; U.t.value += dt * (.8 + wake * 1.2); U.w.value = wake; shaft.visible = glow.visible = !(far > 62); rune.visible = !(far > 80); nm.color.copy(ca).multiplyScalar(1.5 + wake * 1.1 + Math.sin(U.t.value * 2.7) * .2); const p = 1 + wake * .05; vortex.scale.set(p, p, 1); };
  g.update(.01, false); return g;
}
