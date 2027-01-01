import * as THREE from 'three';
import { save } from './save.js';
import { input, initInput, pollInput, endInput, layout } from './input.js';
import { ui } from './ui.js';
import { voxelMats } from './voxel.js';
import { engine as hum } from './audio.js';
import { uni, loadTextures } from './toy.js';
import { post, LOOKS } from './post.js';
import { debris } from './debris.js';
import { herd } from './herd.js';
import { planar } from './mirror.js';

export const G = { mode: null, time: 0, paused: false, camera: new THREE.PerspectiveCamera(62, 1, .1, 420), stop: 0, shake: 0 };
let renderer, last = 0, avg = 16, ratio = 1, busy = false;
const sun = new THREE.DirectionalLight(0xffffff, 2), amb = new THREE.HemisphereLight(0xffffff, 0x888888, 1.6);

export function initEngine() {
  const cv = document.getElementById('game');
  renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: false, powerPreference: 'high-performance' });
  G.renderer = renderer; post.sun = sun; Object.assign(post.sw, save.fxsw); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; sun.shadow.mapSize.set(2048, 2048); sun.shadow.radius = 2.2; Object.assign(sun.shadow.camera, { left: -24, right: 24, top: 24, bottom: -24, near: 1, far: 110 }); sun.shadow.bias = -.0012; sun.shadow.normalBias = .05; setQuality(); resize(); addEventListener('resize', resize); initInput(cv); requestAnimationFrame(loop);
}
export function setQuality() { const m = { low: .7, medium: 1, high: 2, auto: input.touch ? (save.autoR || 1) : 1.5 }[save.quality] || 1.5; const tl = input.touch && save.quality === 'auto'; ratio = Math.min(devicePixelRatio, m); renderer.setPixelRatio(ratio); const lo = save.quality === 'low'; post.ao = !lo && save.quality !== 'medium' && !(tl && !save.autoAO); sun.castShadow = !lo; post.on = !lo; uni.pom.value = lo || tl && save.autoFx === 0 ? 0 : 1; const full = !tl || save.autoFx !== 0; post.fx.r = post.fx.v = lo || !full ? 0 : 1; post.fx.p = lo || save.quality === 'medium' || tl && !save.autoP ? 0 : 1; post.user = save.grade || null; post.samples = save.quality === 'high' ? 4 : devicePixelRatio > 1.4 ? 2 : 4; if (input.touch && save.quality !== 'high' && sun.shadow.mapSize.x > 1024) { sun.shadow.mapSize.set(1024, 1024); sun.shadow.map?.dispose(); sun.shadow.map = null; } resize(); }
function resize() { const w = innerWidth, h = innerHeight; renderer.setSize(w, h, false); G.camera.aspect = w / h; G.camera.fov = w < h ? 74 : 62; G.camera.updateProjectionMatrix(); }

// Gradient sky drawn on one big sphere, with fog tinted to match the horizon.
const sunDir = new THREE.Vector3(0, 1, 0);
const skyMat = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { env: { value: 0 }, gnd: { value: new THREE.Color() }, top: { value: new THREE.Color() }, bot: { value: new THREE.Color() }, sunC: { value: new THREE.Color() }, dir: { value: new THREE.Vector3(.4, .5, .6) }, stars: { value: 0 }, clouds: { value: 0 }, ov: { value: 0 }, bow: { value: 0 }, fl: { value: 0 }, t: uni.t },
  vertexShader: 'varying vec3 v;void main(){v=position;vec4 p=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position=p.xyww;}',
  fragmentShader: `varying vec3 v;uniform vec3 top,bot,sunC,dir;uniform float stars,clouds,t,env,ov,bow,fl;uniform vec3 gnd;float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);vec3 k=vec3(0.,1.,7.);return mix(mix(fract(sin(dot(i,vec2(12.9,78.2)))*437.5),fract(sin(dot(i+k.yx,vec2(12.9,78.2)))*437.5),f.x),mix(fract(sin(dot(i+k.xy,vec2(12.9,78.2)))*437.5),fract(sin(dot(i+k.yy,vec2(12.9,78.2)))*437.5),f.x),f.y);}float cl(vec2 p){float a=.5,v=0.;for(int i=0;i<5;i++){v+=a*n2(p);p=mat2(1.6,1.2,-1.2,1.6)*p+3.1;a*=.5;}return v;}float cl3(vec2 p){return n2(p)*.5+n2(mat2(1.6,1.2,-1.2,1.6)*p+3.1)*.25+.125;}float h(vec3 p){return fract(sin(dot(p,vec3(12.9,78.2,37.7)))*43758.5);}
  void main(){vec3 n=normalize(v),sd=normalize(dir);float k0=smoothstep(-.02,.55,n.y);vec3 c=mix(bot,top,k0);float s=max(dot(n,sd),0.);
  c*=1.+.1*(1.-stars)*pow(1.-abs(n.y),5.);c+=sunC*(pow(s,9.)*.2+pow(s,90.)*.3+pow(1.-clamp(n.y,0.,1.),7.)*pow(s,2.)*.16);vec3 disc=sunC*(smoothstep(.99935,.9997,s)*7.*(1.-stars)+pow(s,900.)*1.6);if(env>.5){if(n.y<0.)c=mix(bot,gnd,min(1.,-n.y*4.));disc=sunC*pow(s,160.)*26.*(1.-ov*.9);}
  if(stars>0.){vec3 g=floor(n*110.);float r=h(g);c+=step(.9975,r)*stars*smoothstep(.0,.35,n.y)*(.5+.9*h(g+3.));vec2 mq=vec2(dot(n,normalize(cross(sd,vec3(0.,1.,0.)))),n.y-sd.y)*30.;float md=smoothstep(.99915,.9993,s);disc=mix(disc*(1.-stars),vec3(1.5,1.55,1.7)*(.62+.5*cl(mq*3.)),md*stars)+vec3(.5,.6,.9)*pow(s,220.)*.5*stars;}
  float thin=1.;if(n.y>.01){vec2 hq=n.xz/(n.y+.12);if(clouds>0.){float ci=cl(vec2(hq.x*.9+hq.y*.5,hq.y*.22-hq.x*.1)*1.1+t*.003);float ca=smoothstep(.5,.85,ci)*.42*smoothstep(.04,.3,n.y)*(1.-ov);c=mix(c,mix(bot,vec3(1.05),.7)+sunC*.12,ca);thin-=ca*.5;
   vec2 q=n.xz/(n.y+.2)*1.35+vec2(t*.008,t*.003);q+=(vec2(n2(q*1.7+t*.01),n2(q*1.7+9.))-.5)*.36;float d=cl(q);vec2 L=normalize(dir.xz+.0001)*.1;float lo=.47-ov*.42,hi=.68-ov*.3,k=smoothstep(lo,hi,d)*smoothstep(.01,.14,n.y)*min(1.,clouds*1.2);
   if(k>.003){float sh=0.;for(int i=1;i<4;i++)sh+=max(0.,cl3(q+L*float(i)*.8)-lo);float lit=exp(-sh*3.1)*(.55+.45*smoothstep(lo,hi+.12,d)),dens=smoothstep(lo,hi+.25,d);vec3 shade=mix(bot,top,.45)*(.95-dens*.3),sunny=mix(vec3(1.06,1.03,.99),vec3(1.),stars)*(1.-stars*.72)+sunC*.16;vec3 cc=mix(shade,sunny,clamp(lit*1.25,0.,1.));cc+=sunC*pow(s,8.)*(1.-dens)*1.1;vec3 gr=mix(bot,top,.5)*(.5+(d-.4)*1.5+lit*.5);cc=mix(cc,gr,ov*.88);cc+=fl*vec3(.5,.56,.8)*smoothstep(.75,.35,d);c=mix(c,cc,k*.96);thin*=1.-k*.97;}}}
  c+=disc*thin;if(bow>.01&&n.y>0.){float q=degrees(acos(clamp(dot(n,-normalize(vec3(dir.x,dir.y*.35,dir.z))),-1.,1.)));float x=(q-39.)/5.;if(x>0.&&x<1.){vec3 rb=clamp(abs(fract(vec3(.78-x*.78)+vec3(0.,2./3.,1./3.))*6.-3.)-1.,0.,1.);c+=rb*sin(x*3.14)*.34*bow*smoothstep(0.,.12,n.y);}c+=step(q,39.)*.035*bow;}gl_FragColor=vec4(c,1.);
  #include <colorspace_fragment>
  }` });
const skyBall = new THREE.Mesh(new THREE.SphereGeometry(300, 24, 16), skyMat); skyBall.frustumCulled = false; skyBall.renderOrder = -10;
export const SKIES = {
  day: { top: 0x1f7bf2, bot: 0xb5ecff, sun: 0xfff2cc, si: 2.3, amb: 0xe6f2ff, gnd: 0xd8c7a8, ai: 2, dir: [.45, .75, .35] },
  sunset: { top: 0x4b3f8f, bot: 0xffb27a, sun: 0xffc27d, si: 2.2, amb: 0xffd9c2, gnd: 0xb88aa8, ai: 1.9, dir: [-.6, .28, -.7], wet: .45, air: 1.15 },
  night: { top: 0x0b1033, bot: 0x2b3a78, sun: 0xa9bcff, si: 1.1, amb: 0x8fa0e8, gnd: 0x5560a8, ai: 2, dir: [.4, .6, -.5], stars: 1, wet: .8, bloom: .7 },
  frost: { top: 0x5a86b8, bot: 0xdcebf5, sun: 0xeaf6ff, si: 1.9, amb: 0xd4e6ff, gnd: 0xb4c6e0, ai: 1.9, dir: [.5, .5, .5], wet: .4 },
  ember: { top: 0x2b1326, bot: 0xd9552b, sun: 0xffa060, si: 2, amb: 0xffa98a, gnd: 0xa04a48, ai: 2, dir: [-.4, .45, .6], air: 1.1, bloom: .6 },
  void: { top: 0x120a2b, bot: 0x5a3a9c, sun: 0xd2b0ff, si: 1.6, amb: 0xb59cf0, gnd: 0x7558c0, ai: 2.1, dir: [.3, .7, .5], stars: 1, wet: .5, bloom: .65 },
  jungle: { top: 0x3f9db0, bot: 0xf4ecc0, sun: 0xffeeb0, si: 2.4, amb: 0xe4f2cc, gnd: 0xa8b078, ai: 1.9, dir: [.5, .7, .2], wet: .3, air: 1.3 },
  candy: { top: 0x4d8dff, bot: 0xffc9ea, sun: 0xfff4dc, si: 2.1, amb: 0xfff0fa, gnd: 0xf0b8dc, ai: 2, dir: [.45, .8, -.4] },
  town: { top: 0x2a86f0, bot: 0xffe6c8, sun: 0xffe2b0, si: 2.7, amb: 0xfff2e0, gnd: 0xc8b890, ai: 1.9, dir: [.55, .62, -.5], wet: .12 },
  coast: { top: 0x0f8ff0, bot: 0xaef6ff, sun: 0xfff3c8, si: 2.4, amb: 0xe8fbff, gnd: 0xffd9b8, ai: 2, dir: [.5, .8, -.45] },
  bazaar: { top: 0xff6a8a, bot: 0xffe08a, sun: 0xffe2a0, si: 2.4, amb: 0xfff0d8, gnd: 0xffa890, ai: 1.9, dir: [-.6, .6, -.5], air: 1.1 },
  jurassic: { top: 0x12a9b8, bot: 0xd9ff9c, sun: 0xfff6b8, si: 2.3, amb: 0xf0ffe0, gnd: 0xb8d078, ai: 1.9, dir: [.5, .8, .4], wet: .25, air: 1.1 },
  orbit: { top: 0x1a0f5c, bot: 0xb03ad8, sun: 0xffd0ff, si: 1.9, amb: 0xd8c8ff, gnd: 0x8a5af0, ai: 2.1, dir: [.4, .8, -.5], stars: 1, clouds: .16, wet: .7, bloom: .65 },
  neon: { top: 0x0a0f1c, bot: 0x6e5c44, sun: 0x9fb4e0, si: .6, amb: 0x8a9cc8, gnd: 0x5a4a38, ai: 1.7, dir: [.35, .8, -.45], clouds: 0, near: .06, wet: 1, air: .48, bloom: .8, env: .8 },
  carnival: { top: 0x3a5cf0, bot: 0xd8f0ff, sun: 0xffffff, si: 2, amb: 0xf0f6ff, gnd: 0xc0d0ff, ai: 2, dir: [-.4, .8, -.5], wet: .3 },
};
// Reflections: each sky is baked once into a small environment map, so gold, ice and water mirror it.
const envs = {}, envScene = new THREE.Scene(); let pm; function envFor(name, s) {
  if (envs[name]) return envs[name]; pm ||= new THREE.PMREMGenerator(renderer); envScene.clear(); const u = skyMat.uniforms, m = new THREE.Mesh(new THREE.SphereGeometry(20, 32, 20), skyMat); m.frustumCulled = false; envScene.add(m); u.env.value = 1; u.gnd.value.setHex(s.gnd); const rt = pm.fromScene(envScene, .012, .1, 60); u.env.value = 0; m.geometry.dispose(); envScene.clear(); return envs[name] = rt.texture;
}
// The sky as it is right now, caught in high dynamic range (the sun is some 26 times brighter than white) and used to light
// and mirror everything. Caught again when the clouds, the hour or the weather have moved enough to notice.
let hdr = null, hdrAt = 0, hdrKey = ''; function live(k) {
  const now = performance.now(); if (hdr && (k === hdrKey || now - hdrAt < 1400)) return hdr.texture; hdrKey = k; hdrAt = now; pm ||= new THREE.PMREMGenerator(renderer); envScene.clear(); const u = skyMat.uniforms, m = new THREE.Mesh(new THREE.SphereGeometry(20, 32, 20), skyMat), f = u.fl.value; m.frustumCulled = false; envScene.add(m); u.env.value = 1; u.fl.value = 0; u.gnd.value.copy(amb.groundColor).multiplyScalar(.35 + .65 * sky.bright); const old = hdr; hdr = pm.fromScene(envScene, .008, .1, 60); u.env.value = 0; u.fl.value = f; m.geometry.dispose(); envScene.clear(); old?.dispose(); return hdr.texture;
}
// Everything that changes the daylight meets here: the sky of the world, the clock, the clouds and the story beats.
export const sky = { name: 'day', far: 150, cloud: 0, fog: 0, dust: 0, flash: 0, dark: 0, cold: 0, bow: 0, hour: null, sunK: 1, az: 0, live: false, wet: 0, bright: 1, sunUp: 1 };
SKIES.dawn = { top: 0x3a5aa8, bot: 0xffc7a8, sun: 0xffd0a8, si: 1.9, amb: 0xffe4dc, gnd: 0xb89ab0, ai: 1.9, dir: [.8, .26, -.35], air: 1.2 }; SKIES.dusk = { ...SKIES.sunset, dir: [-.75, .25, -.45] }; SKIES.dark = { ...SKIES.night, si: 1, ai: 1.75, bloom: .85, air: .7 };
const C1 = new THREE.Color(), C2 = new THREE.Color(), GR = new THREE.Color(), D1 = new THREE.Vector3(), lerpC = (o, a, b, k) => o.setHex(a).lerp(C2.setHex(b), k), mixN = (a, b, k) => a + (b - a) * k; let lk = 1, lg = 0, envKey = '', look = '';
const DAYS = (s, n) => [[0, SKIES.dark, 'night'], [5, SKIES.dark, 'night'], [6.5, SKIES.dawn, 'sunset'], [8.6, s, n], [16, s, n], [18, SKIES.dusk, 'sunset'], [19.6, SKIES.dark, 'night'], [24, SKIES.dark, 'night']];
// Dims the day for storms and story beats. k scales the light, g (0..1) tints the sky.
export function light(k, g = 0) { lk = k; lg = g; }
export function relight() {
  const sc = G.mode?.scene || relight.sc, s0 = SKIES[sky.name] || SKIES.day; let A = s0, B = s0, f = 0, name = sky.name; if (sky.hour != null) { const K = DAYS(s0, sky.name); let i = 0; while (i < K.length - 2 && K[i + 1][0] <= sky.hour) i++; A = K[i][1]; B = K[i + 1][1]; f = Math.max(0, Math.min(1, (sky.hour - K[i][0]) / (K[i + 1][0] - K[i][0]))); f = f * f * (3 - 2 * f); name = f > .5 ? K[i + 1][2] : K[i][2]; }
  const c = sky.cloud, cv = Math.max(0, c - .25) / .75, u = skyMat.uniforms, n = (k, d = 0) => mixN(A[k] ?? d, B[k] ?? d, f); lerpC(u.top.value, A.top, B.top, f); lerpC(u.bot.value, A.bot, B.bot, f);
  const lum = u.bot.value.r * .3 + u.bot.value.g * .6 + u.bot.value.b * .1; sky.bright = Math.min(1, lum * 1.3); GR.setRGB(.42, .47, .54).multiplyScalar(lum * 1.1 + .03); u.top.value.lerp(GR, cv * .82); GR.multiplyScalar(1.45); u.bot.value.lerp(GR, cv * .7); if (sky.fog > .01) { u.top.value.lerp(u.bot.value, sky.fog * .8); } if (sky.dust > .01) { GR.setRGB(.72, .44, .2).multiplyScalar(lum * 1.1); u.bot.value.lerp(GR, sky.dust * .85); u.top.value.lerp(GR.multiplyScalar(.75), sky.dust * .7); }
  if (sky.cold > .01) { GR.setRGB(.6, .74, .92).multiplyScalar(.1 + lum * .95); u.bot.value.lerp(GR, sky.cold * .78); GR.multiplyScalar(.72); u.top.value.lerp(GR, sky.cold * .35); }
  if (sky.dark > .01) { GR.setRGB(.1, .125, .17).multiplyScalar(.25 + lum); u.top.value.lerp(GR, sky.dark * .72); GR.setRGB(.25, .3, .36).multiplyScalar(.25 + lum); u.bot.value.lerp(GR, sky.dark * .66); }
  if (lg > 0) { u.top.value.lerp(C1.setHex(0x2a2350), lg * .8); u.bot.value.lerp(C1.setHex(0xb0688a), lg * .72); } if (sky.flash > 0) { C1.setRGB(.75, .8, 1); u.top.value.lerp(C1, sky.flash * .6); u.bot.value.lerp(C1, sky.flash * .5); }
  lerpC(u.sunC.value, A.sun, B.sun, f).multiplyScalar((1 - cv * .9) * sky.sunK); D1.fromArray(A.dir).lerp(C1v.fromArray(B.dir), f); let dip = 1;
  if (sky.hour != null) { // the sun's own path, and the moon's after it. The light fades for a moment as they change over.
    const h = sky.hour, ngt = h < 5.6 || h > 19, a = (ngt ? ((h + 5) % 24) / 10.6 : (h - 5.6) / 13.4) * Math.PI, z = sky.az * Math.PI / 180, x0 = Math.cos(a), y0 = Math.max(.2, Math.sin(a) * .92), z0 = -.5; D1.set(x0 * Math.cos(z) - z0 * Math.sin(z), y0, x0 * Math.sin(z) + z0 * Math.cos(z)); const d = Math.min(Math.abs(h - 5.6), Math.abs(h - 19)); dip = Math.min(1, d / .4); dip *= dip * (3 - 2 * dip); } u.fl.value = sky.flash; u.dir.value.copy(D1); sunDir.copy(D1).normalize(); post.sunDir.copy(sunDir); u.stars.value = n('stars') * (1 - cv); const cl0 = s0.clouds ?? (s0.stars ? 0 : 1); u.clouds.value = Math.max(sky.hour != null ? 1 : cl0, c > .3 ? 1 : 0); u.ov.value = cv; u.bow.value = sky.bow; sky.sunUp = 1 - n('stars');
  lerpC(sun.color, A.sun, B.sun, f); if (sky.cold > 0) sun.color.lerp(C1.setRGB(.82, .9, 1), sky.cold * .7 * sky.sunUp); sun.intensity = n('si') * .98 * lk * dip * sky.sunK * (1 - cv * .78) * (1 - sky.dust * .5) * (1 - sky.dark * .6) + sky.flash * 2.4; lerpC(amb.color, A.amb, B.amb, f); lerpC(amb.groundColor, A.gnd, B.gnd, f); if (sky.cold > 0) { amb.color.lerp(C1.setRGB(.72, .84, 1), sky.cold * .8 * sky.sunUp); amb.groundColor.lerp(C1.setRGB(.5, .62, .8), sky.cold * .8 * sky.sunUp); } amb.intensity = n('ai') * .3 * (.72 + .28 * sky.sunK) * (1 - lg * .1) * (1 + cv * .35) * (1 - sky.dark * .3) + sky.flash * .8;
  if (sc && sky.live && post.on && post.fx.v) { const q = (v, n) => Math.round(v * n); sc.environment = live([sky.name, sky.hour == null ? 'x' : q(sky.hour, 3), q(c, 7), q(sky.dark, 4), q(sky.cold, 4), q(sky.fog, 4), q(sky.dust, 4), q(lg, 4), q(sky.sunK, 5), q(sky.az, .07)].join()); envKey = envKey.split('|')[0] + '|'; }
  const e = name + (sky.live && post.on && post.fx.v ? '|' : ''); if (sc && e === name && e !== envKey || sc && e !== name && look !== name) { look = name; if (e === name) { envKey = e; sc.environment = envFor(name === 'sunset' && sky.hour != null ? 'dusk' : name, SKIES[name]); } post.look = LOOKS[name] || LOOKS.base; } if (sc) { sc.environmentIntensity = n('env', .5) * (1 - cv * .25) * (1 - sky.dark * .4); const F = sc.fog, near = mixN(s0.near ?? .35, .02, Math.min(1, sky.fog * 1.1)), far = sky.far * (1 - Math.min(.86, sky.fog * .8 + sky.dust * .35)); if (F) { F.near = far * near; F.far = far; F.color.copy(u.bot.value); } }
  post.air = n('air', .8) * (1 - cv * .55) + sky.fog * .25; post.bloom = n('bloom', .5); sky.wet = n('wet');
}
const C1v = new THREE.Vector3();
export const textures = () => loadTextures(document.baseURI, Math.min(8, renderer.capabilities.getMaxAnisotropy()));
export function setSky(scene, name = 'day', far = 150) {
  const s = SKIES[name] || SKIES.day; sky.name = name; sky.far = far; sky.hour = null; lk = 1; lg = 0; envKey = look = ''; hdrKey = ''; hdrAt = 0; sky.live = false; sky.sunK = 1; sky.az = 0; sky.dark = sky.cold = 0; sky.cloud = sky.fog = sky.dust = 0; uni.frz.value = 0; scene.fog = new THREE.Fog(s.bot, far * (s.near ?? .35), far); scene.add(skyBall, sun, sun.target, amb); uni.wet.value = s.wet || 0; relight.sc = scene; const m = G.mode; G.mode = null; relight(); G.mode = m; sun.position.copy(sunDir).multiplyScalar(52); sun.target.position.set(0, 0, 0);
}

// Soft round sparks for every hit, splash and sparkle, in a single draw call. They stretch along their flight.
const sparkMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, vertexShader: 'varying vec2 q;varying vec3 c;void main(){q=uv-.5;c=instanceColor;vec4 m=modelViewMatrix*instanceMatrix*vec4(0.,0.,0.,1.);vec3 d=mat3(modelViewMatrix)*vec3(instanceMatrix[1]);float l=length(d.xy),s=length(instanceMatrix[0].xyz);vec2 a=l>1e-4?d.xy/l:vec2(0.,1.);m.xy+=(vec2(a.y,-a.x)*position.x*s+a*position.y*(s+min(l,s*2.5)))*1.9;gl_Position=projectionMatrix*m;}', fragmentShader: `varying vec2 q;varying vec3 c;void main(){float d=length(q)*2.;if(d>1.)discard;float k=smoothstep(1.,.15,d),h=smoothstep(.55,.0,d);gl_FragColor=vec4(c*(1.+h*.5)+h*.28,k*.92);
  #include <colorspace_fragment>
  }` });
const PN = 560; export const fx = {
  mesh: null, list: Array.from({ length: PN }, () => ({ l: 0 })), i: 0, m: new THREE.Matrix4(), c: new THREE.Color(),
  init(scene) { if (!this.mesh) { this.mesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), sparkMat, PN); this.mesh.renderOrder = 6; this.mesh.frustumCulled = false; for (let i = 0; i < PN; i++) this.mesh.setColorAt(i, this.c.setHex(0xffffff)); } for (const p of this.list) p.l = 0; scene.add(this.mesh); debris.init(scene); this.update(0); },
  burst(x, y, z, color, n = 10, { v = 5, up = 3, s = .14, l = .6, g = 14 } = {}) { for (let k = 0; k < n; k++) { const i = this.i = (this.i + 1) % PN, p = this.list[i]; Object.assign(p, { x, y, z, vx: (Math.random() - .5) * v * 2, vy: Math.random() * up + up * .3, vz: (Math.random() - .5) * v * 2, l: l * (.6 + Math.random() * .6), m: l, s: s * (.6 + Math.random() * .8), g }); this.mesh.setColorAt(i, this.c.setHex(color)); } this.mesh.instanceColor.needsUpdate = true; },
  update(dt) { this.list.forEach((p, i) => { if (p.l > 0) { p.l -= dt; p.vy -= p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; const s = p.s * Math.min(1, Math.max(0, p.l / p.m) * 2); const e = this.m.makeScale(s, s, s).setPosition(p.x, p.y, p.z).elements; e[4] = p.vx * .05; e[5] = p.vy * .05; e[6] = p.vz * .05; } else this.m.makeScale(0, 0, 0); this.mesh.setMatrixAt(i, this.m); }); this.mesh.instanceMatrix.needsUpdate = true; },
};
export const PARTY = [0xff4f87, 0xffd23f, 0x23c9ff, 0x4be37a, 0xa86bff, 0xff8a1f];
export const confetti = (x, y, z, n = 40, v = 6) => { for (let i = 0; i < n; i++) fx.burst(x, y, z, PARTY[i % 6], 1, { v, up: 9, s: .2, l: 1.3, g: 11 }); };
export const buzz = ms => { try { navigator.vibrate?.(ms); } catch { } };
export const shake = n => G.shake = Math.min(1.2, Math.max(G.shake, n));
export const makeScene = (skyName, far) => { const s = new THREE.Scene(); setSky(s, skyName, far); fx.init(s); return s; };

export const hooks = {};
const modes = {}; export const register = (n, f) => modes[n] = f;
export async function go(name, params = {}) {
  if (busy) return; busy = true; hooks.leave?.(); hum(null); ui.closeAll(); await ui.fade(true, params.title); 
  try {
    G.mode?.exit?.(); if (post.mirror) { post.mirror.dispose?.(); post.mirror = null; } herd.clear(); hooks.fresh?.(); G.mode?.world?.dispose(); G.mode?.scene?.traverse(o => { if (o.isSprite || o.isMesh) o.material?.map?.dispose?.(); if (o.isMesh && o.geometry && !o.isInstancedMesh && o !== skyBall && !o.userData.keep) o.geometry.dispose(); });
    ui.reset(); input.clear(); input.enabled = true; input.wantLock = false; layout([]); G.paused = false; G.stop = 0; G.shake = 0; document.exitPointerLock?.();
    const m = modes[name](); m.name = name; await m.enter(params); G.mode = m; document.body.dataset.mode = name; hooks.placed?.(name, params, m); seaMirror(m); m.update(1 / 60);
  } catch (e) { console.error(e); busy = false; ui.toast('That world failed to load. Going back to the hub.'); if (name !== 'hub') { await ui.fade(false); return go('hub'); } }
  busy = false; ui.fade(false);
}
// Water gets a real mirror when some of it is in view and the device can afford a second drawing of the scene
function seaMirror(m) {
  let w = null; m.scene?.traverse(o => { if (o.userData.sea) w = o; }); if (!w || post.mirror) return; const y = w.position.y, H = m.H && ((x, z) => m.H(x, z)), d = new THREE.Vector3(); let n = 0, see = false;
  post.mirror = planar({ y, u: w.userData.sea, hide: () => [w], size: () => input.touch ? .4 : .5, when: c => { if (!post.fx.p || c.position.y - y > 70) return false; if (!H) return true; if (n++ % 12 === 0) { see = false; c.getWorldDirection(d); const a0 = Math.atan2(d.x, d.z); for (let a = -2; a < 3 && !see; a++) for (const r of [4, 9, 16, 26, 40, 60, 85]) { const h = H(c.position.x + Math.sin(a0 + a * .3) * r, c.position.z + Math.cos(a0 + a * .3) * r); if (h < y) { see = true; break; } if (h > c.position.y + r * .25) break; } } return see; } });
}
export function tick(dt) {
  if (!G.mode || busy) return; pollInput(dt);
  if (input.hit('pause') && !ui.modal) ui.pause();
  if (!G.paused) { let d = dt; if (G.stop > 0) { G.stop -= dt; d = dt * .06; } G.time += d; uni.t.value = G.time; post.time = G.time % 600; const wp = G.mode.pl?.pos; if (wp) { uni.who.value.copy(wp); post.ground += (wp.y - post.ground) * Math.min(1, d * 2); } G.mode.update(d); hooks.tick?.(d); hooks.weather?.(d); relight(); if (sun.castShadow) { const f = G.mode.focus?.() || G.mode.pl?.pos || G.camera.position; sun.target.position.set(Math.round(f.x), Math.round(f.y), Math.round(f.z)); sun.position.copy(sunDir).multiplyScalar(52).add(sun.target.position); } fx.update(d); debris.update(d, G.mode.world); G.mode.world?.flush(2);
    skyBall.position.copy(G.camera.position); if (G.shake > 0) { G.shake = Math.max(0, G.shake - dt * 2.4); const s = G.shake * .35; G.camera.position.x += (Math.random() - .5) * s; G.camera.position.y += (Math.random() - .5) * s; } voxelMats[1].color.setScalar(1.35 + Math.sin(G.time * 2.5) * .07); }
  else if (G.live) { G.time += dt; uni.t.value = G.time; post.time = G.time % 600; hooks.weather?.(dt * 3.2); relight(); }
  endInput();
}
export const render = () => G.stage ? G.stage(renderer, 1 / 60) : G.mode && (herd.prepare(G.mode.scene), 1) && post.render(renderer, G.mode.scene, G.camera);
function loop(t) {
  requestAnimationFrame(loop); const raw = t - last; last = t; if (G.manual) return; if (raw > 0 && raw < 200) avg += (raw - avg) * .02;
  // Auto quality: lower the resolution when frames run long, raise it again when there is room.
  if (save.quality === 'auto' && G.mode && !busy && t - (loop.q || 0) > 1100) {
    loop.q = t; const max = Math.min(devicePixelRatio, input.touch ? 1.35 : 1.5), slow = avg > 21, room = avg < 17.2; loop.ok = room ? (loop.ok || 0) + 1 : 0; let r = ratio;
    if (slow) { loop.fail = (loop.fail || 0) + 1; if (post.fx.p && G.mode.name !== 'neon') { post.fx.p = 0; save.autoP = 0; } else if (post.fx.r || post.fx.v) { if (post.ao && input.touch) { post.ao = false; save.autoAO = 0; } else if (post.fx.r) post.fx.r = 0; else { post.fx.v = 0; save.autoFx = 0; } } else if (post.ao) { post.ao = false; save.autoAO = 0; } else if (ratio > .82) r = Math.max(.8, ratio - .18); else if (post.samples > 0) post.samples = 0; else if (ratio > .62) r = Math.max(.6, ratio - .1); else if (avg > 28 && sun.castShadow) sun.castShadow = false; else if (avg > 32) post.on = false; }
    else if (loop.ok > 5 && (loop.fail || 0) < 6) { loop.ok = 0; if (ratio < max - .02) r = Math.min(max, ratio + .1); else if (post.on && !post.fx.v) { post.fx.v = 1; save.autoFx = 1; } else if (post.on && !post.fx.r) post.fx.r = 1; else if (!post.ao && post.on && post.samples) { post.ao = true; save.autoAO = 1; } else if (post.ao && !post.fx.p) { post.fx.p = 1; save.autoP = 1; } }
    if (Math.abs(r - ratio) > .01) { ratio = r; save.autoR = +r.toFixed(2); renderer.setPixelRatio(r); resize(); }
  }
  { const f = Math.min(raw / 1000, .05) || .016, e = loop.e = (loop.e ?? f) + (f - (loop.e ?? f)) * .3; loop.debt = (loop.debt || 0) + f - e; const d = Math.max(.004, Math.min(.05, e + loop.debt * .1)); loop.debt -= d - e; tick(d); } if (!G.hide) render();
}
