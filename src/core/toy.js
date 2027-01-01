// Surfaces. Every shape in the game is textured here without needing UVs: the shader projects one of the
// 28 baked textures (colour, bumps, roughness) onto each face, so blocks, characters and props all share it.
import * as THREE from 'three';
export const TX = {}; 'plain grass dirt stone sand wood bark leaves brick snow ice metal gold paving marble fabric skin hair tiles waffle frosting asphalt crust crystal scales plaster panel rubber'.split(' ').forEach((n, i) => TX[n] = i);
TX.paint = 41; // car paint: lacquer with fine scratches and a clear coat
TX.turf = 40; // dirt with grass hanging over the top edge
//            plain grass dirt stone sand wood bark leaf brick snow ice metal gold pave marb fabr skin hair tile waff frost asph crus crys scal plas pan rubb
const SCALE = [.7, .42, .4, .3, .3, .5, .6, .5, .5, .3, .26, .5, .9, .3, .3, 1.5, 1.6, 1.5, .5, .46, .34, .5, .3, .5, .5, .4, .42, 1.2], BUMP = [.4, 1.1, 1, 1.1, .8, .9, 1.2, 1.2, 1, .7, .6, .8, .5, 1.1, .5, .6, .3, .9, 1.1, 1, .9, .8, 1.2, .9, 1, .8, .9, .8], GLOSS = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, .75, .2, .3, .08, .5, 0, 0, 0, .3, 0, 0, .05, 0, .5, 0, 0, .15, 0], SOAK = [0, 0, .25, .35, 0, .3, 0, 0, .3, 0, 0, .5, .4, .8, .9, 0, 0, 0, .7, 0, 0, 1, 0, .2, 0, 0, .6, .3], METAL = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, .75, .92, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, .1, 0, 0, .35, 0];
const arr = (n, a) => `const float ${n}[28]=float[28](${a.map(v => v.toFixed(3)).join(',')});`;
export const uni = { t: { value: 0 }, tA: { value: null }, tD: { value: null }, tH: { value: null }, pom: { value: 1 }, frz: { value: 0 }, wind: { value: 1 }, wet: { value: 0 }, snow: { value: 0 }, pour: { value: 0 }, nl: { value: null }, nk: { value: 0 }, cutK: { value: 0 } };
// City light: warm lamps worked out from the street grid (66 m), and neon baked into a map seen from above (880 m across).
export const CITY = `uniform sampler2D nl;uniform float nk;vec3 lamps(vec3 w,vec3 n){vec2 c=w.xz-floor(w.xz/66.+.5)*66.;vec3 s=vec3(0.);for(int k=0;k<4;k++){vec2 q=k<2?c:c.yx;float sd=(k&1)==0?1.:-1.;vec3 d=vec3(sd*6.6-q.x,6.9-w.y,sign(q.y+.0001)*22.-q.y);if(k>1)d=d.zyx;float r=dot(d,d);s+=max(dot(n,d)/sqrt(r),0.)*46./(r+9.);}return s*vec3(1.,.66,.3);}vec3 neon(vec3 w,vec3 n){return texture2D(nl,(w.xz+n.xz*2.4)/880.+.5).rgb*exp(-max(w.y-9.,0.)*.1);}`;
// Wet ground. Hard surfaces only darken and shine a little: their own bumps break the reflection up. Water stands in the joints
// first and then in shallow hollows, and only that standing water is smooth enough to mirror anything.
// Displacement: each ground texture has a height map, and the eye's ray is walked down through it, so joints sink and stones
// stand up and hide what lies behind them. Near the camera only. DEEP is the relief in metres.
const DEEP = [0, 0, .05, .085, 0, .02, 0, 0, .045, 0, 0, 0, 0, .065, 0, 0, 0, 0, .05, 0, 0, .014, .09, 0, 0, 0, .02, 0];
// Permafrost: frozen ground splits into many-sided plates. Returns the distance to the nearest crack.
const WET = `const float DP[28]=float[28](${DEEP.map(v => v.toFixed(3)).join()});uniform sampler2DArray tH; uniform float pom, frz; float gH;
      vec2 sink(vec2 p,float sc,float L,float dep,vec3 tv,float dist){gH=1.;dep*=smoothstep(17.,7.,dist)*pom*(1.-snow*.75);if(dep<.002)return p;vec2 gx=dFdx(p)*sc,gy=dFdy(p)*sc,st=-tv.xy/max(tv.z,.3)*dep/9.;float r=1.,h=0.,ph=1.;vec2 q=p;for(int i=0;i<10;i++){h=textureGrad(tH,vec3(q*sc,L),gx,gy).r;if(h>=r)break;ph=h;q+=st;r-=1./9.;}float a=h-r,b=r+1./9.-ph;q-=st*clamp(a/max(a+b,1e-3),0.,1.);gH=h;return q;}
      vec2 plates(vec2 p){vec2 n=floor(p),f=fract(p);float a=9.,b=9.;float id=0.;for(int j=-1;j<2;j++)for(int i=-1;i<2;i++){vec2 g=vec2(i,j),o=fract(sin(vec2(dot(n+g,vec2(127.1,311.7)),dot(n+g,vec2(269.5,183.3))))*43758.5)*.8+.1;float d=length(g+o-f);if(d<a){b=a;a=d;id=o.x;}else b=min(b,d);}return vec2(b-a,id);}
      float hollow(vec2 p){return textureLod(tA,vec3(p*.021+.13,9.),2.).r*.75+textureLod(tA,vec3(p*.007,9.),3.).r*.55;}
      void soak(vec2 p,float h,float flatK,float sk){float l=smoothstep(.55,.78,hollow(p)+(wet-.75)*.3)*wet;gWet=flatK*smoothstep(.3,.8,sk)*smoothstep(-.02,.13,l*1.04-h*.66-.04);gFilm=wet*flatK*sk;}
      vec2 grit(vec2 p,float d){return d>18.?vec2(0.):(texture(tD,vec3(p*1.9,21.)).xy*2.-1.)*.34*smoothstep(18.,7.,d);}`;
const blank = v => { const t = new THREE.DataArrayTexture(new Uint8Array(28 * 4).fill(v), 1, 1, 28); t.needsUpdate = true; return t; }; uni.tA.value = blank(128); uni.tD.value = blank(128); uni.tH.value = blank(255);
async function strip(url, srgb, max) {
  const im = new Image(); im.src = url; await im.decode(); const N = im.width, n = im.height / N, cv = document.createElement('canvas'); cv.width = N; cv.height = N; const x = cv.getContext('2d', { willReadFrequently: true }), d = new Uint8Array(N * N * 4 * n);
  for (let i = 0; i < n; i++) { x.drawImage(im, 0, i * N, N, N, 0, 0, N, N); d.set(x.getImageData(0, 0, N, N).data, i * N * N * 4); }
  const t = new THREE.DataArrayTexture(d, N, N, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = max; t.colorSpace = THREE.NoColorSpace; t.needsUpdate = true; return t;
}
export async function loadTextures(base, aniso = 4) { try { const [a, d, hm] = await Promise.all([strip(new URL('assets/tex/color.jpg', base), 0, aniso), strip(new URL('assets/tex/detail.jpg', base), 0, aniso), strip(new URL('assets/tex/height.jpg', base), 0, 1)]); uni.tH.value = hm; uni.tA.value = a; uni.tD.value = d; } catch (e) { console.warn('Textures did not load, using flat colours', e); } }

export function surface(o = {}, kind = 'prop', road = null) { // kind: 'prop' (object space) or 'voxel' (world space with block edges)
  const vox = kind === 'voxel', ter = kind === 'terrain', dig = kind === 'dig', m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0, envMapIntensity: 1, ...(dig ? { side: THREE.DoubleSide, shadowSide: THREE.FrontSide } : {}), ...o });
  const [rl, rt] = road || [13, [.66, .52, .36]];
  m.onBeforeCompile = s => {
    s.uniforms.tA = uni.tA; s.uniforms.tD = uni.tD; s.uniforms.tH = uni.tH; s.uniforms.pom = uni.pom; s.uniforms.frz = uni.frz; s.uniforms.wet = uni.wet; s.uniforms.snow = uni.snow; s.uniforms.pour = uni.pour; s.uniforms.wt = uni.t; s.uniforms.nl = uni.nl; s.uniforms.nk = uni.nk; if (dig) { s.uniforms.who = uni.who; s.uniforms.cutK = uni.cutK; }
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aT; attribute vec4 aW; varying vec4 vW; flat varying float vT; varying vec3 vP,vN0,vX,vY,vZ;').replace('#include <begin_vertex>', `#include <begin_vertex>
      vT = aT; vW = aW; vP = position; vN0 = normal; mat3 mm = mat3(1.);
      #ifdef USE_INSTANCING
      mm = mat3(instanceMatrix); 
      #ifndef HERD
      vP *= length(mm[0]); vP += instanceMatrix[3].xyz * .37;
      #endif
      mm[0]=normalize(mm[0]); mm[1]=normalize(mm[1]); mm[2]=normalize(mm[2]);
      #endif
      #ifdef USE_SKINNING
      mm = mat3(bindMatrixInverse) * mat3(skinWeight.x * boneMatX + skinWeight.y * boneMatY) * mat3(bindMatrix);
      #endif
      vX = normalMatrix * (mm * vec3(1.,0.,0.)); vY = normalMatrix * (mm * vec3(0.,1.,0.)); vZ = normalMatrix * (mm * vec3(0.,0.,1.));`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      precision highp sampler2DArray; ${CITY} uniform sampler2DArray tA,tD; varying vec4 vW; flat varying float vT; varying vec3 vP,vN0,vX,vY,vZ; ${arr('SC', SCALE)}${arr('BM', BUMP)}${arr('MT', METAL)}${arr('GL', GLOSS)}${arr('SK', SOAK)}${ter ? `const int RL=${rl};const vec3 RT=vec3(${rt.map(v => v.toFixed(3)).join()});` : ''}uniform float wet, snow, pour, wt; float gG, gWet, gCoat, gFilm; vec2 gGrit;
      ${WET}
      vec3 gD; vec3 gT, gB; float gM; float gBump; float upF; ${dig ? 'uniform vec3 who; uniform float cutK;' : ''}`)
      .replace('#include <clipping_planes_fragment>', dig ? `#include <clipping_planes_fragment>
      // cut a window through rock that stands between the camera and the player
      if (!gl_FrontFacing && cutK <= 0.) discard; if (cutK > 0.) { vec3 cf = -(vec4(vViewPosition, 0.) * viewMatrix).xyz, cp = who + vec3(0., .95, 0.) - cameraPosition; float cl = length(cp), ct = dot(cf, cp / cl), cr = length(cf - cp / cl * ct); if (ct < cl - .75 && cameraPosition.y + cf.y > who.y + .35 && cr < (gl_FrontFacing ? mix(1., 2.3, clamp(ct / cl, 0., 1.)) : mix(1.2, 3.1, clamp(ct / cl, 0., 1.))) * cutK + (fract(52.98 * fract(dot(gl_FragCoord.xy, vec2(.0671, .00584)))) - .5) * .5) discard; if (!gl_FrontFacing) { float hz = clamp((length(cf) - 6.) / 26., 0., 1.); gl_FragColor = vec4(mix(vec3(.05, .026, .034), vec3(.022, .014, .03), hz), 1.); return; } }` : '#include <clipping_planes_fragment>')
      .replace('#include <color_fragment>', ter ? `#include <color_fragment>
      { gT = vX; gB = vZ; gM = 0.; gBump = 1.; vec2 uv = vP.xz; vec4 w = vW; float eD = length(vViewPosition); vec3 eV = normalize(vViewPosition); gH = 1.; { float dk = max(w.w * DP[RL], w.z * DP[3] * step(.8, vN0.y)); uv = sink(uv, w.w >= w.z ? SC[RL] : SC[3], float(w.w >= w.z ? RL : 3), dk, vec3(dot(eV, gT), dot(eV, gB), dot(eV, normalize(vNormal))), eD); } vec3 col = vec3(0.); gD = vec3(0.); float sum = 0.; vec2 st = abs(vN0.x) > abs(vN0.z) ? vec2(vP.z, -vP.y) : vec2(vP.x, -vP.y);
        float brk = textureLod(tA, vec3(uv * .11, 2.), 1.).g * 2. - .9; w = clamp((w - .5) * 2.2 + .5 + (w * (1. - w)) * brk * 6., 0., 1.);
        #define LAY(k, L, U, T) if (w[k] > .02) { vec3 q = vec3((U) * SC[L], float(L)); col += w[k] * texture(tA, q).rgb * 2. * T; vec3 d = texture(tD, q).rgb; d.xy = mix(vec2(.5), d.xy, BM[L]); gD += w[k] * d; sum += w[k]; }
        LAY(0, 1, uv, vec3(.2,.5,.11)) LAY(1, 4, uv, vec3(.86,.68,.36)) LAY(2, 3, (vN0.y < .75 ? st : uv), vec3(.42,.38,.4)) LAY(3, RL, uv, RT)
        col /= max(sum, .01); gD /= max(sum, .01); float mac = textureLod(tA, vec3(uv * .017, 9.), 2.).r * 2. - .95; float mc2 = textureLod(tA, vec3(uv * .006 + .3, 2.), 1.).g * 2. - .9; col = mix(col, col * vec3(1.35,1.12,.6), clamp(w.x * mc2 * 1.5, 0., .7)); diffuseColor.rgb = diffuseColor.r * col * (1. + mac * 1.2); gG = 0.; gCoat = 0.; gWet = gFilm = 0.; gGrit = vec2(0.); if (w.w > .3) { float fk = smoothstep(.3, .9, w.w) * smoothstep(.93, .985, vN0.y); gGrit = grit(uv, length(vViewPosition)) * fk; if (wet > 0.) soak(uv, texture(tH, vec3(uv * SC[RL], float(RL))).r, fk, SK[RL]); } if (wet > 0.) gFilm = max(gFilm, wet * .3 * (1. - w.w)); diffuseColor.rgb *= 1. - max(gFilm * .36, gWet * .55); }` : `#include <color_fragment>
      { vec3 an = abs(vN0); int L = int(vT + .5); ${dig ? 'float on = texture(tA, vec3(vP.xz * .31 + vP.y * .23, 2.)).g + texture(tA, vec3(vP.xy * .27 + vP.z * .19, 9.)).r; int pk = L; L = pk % 64; float ob = (on - 1.) * .5; if (vW.w + ob * .7 > .5) L = pk / 4096; else if (vW.z + ob > .5) L = (pk / 64) % 64; if (vW.y + ob * .4 > .5) { L = 12; diffuseColor.rgb = vec3(.1, .13, .2); } else if (vW.x + ob * 1.5 > .62) { L = 13; diffuseColor.rgb = vec3(1., .6, .1); }' : ''} vec3 dx = dFdx(vP), dy = dFdy(vP); vec2 uv, ux, uy; ${dig ? 'an += (textureLod(tA, vec3(vP.xz * .13 + vP.y * .09, 9.), 1.).rgb - .5) * .5;' : ''}
        if (an.y > max(an.x, an.z)) { uv = vP.xz; ux = dx.xz; uy = dy.xz; gT = vX; gB = vZ; } else if (an.x > an.z) { uv = vec2(vP.z, -vP.y); ux = vec2(dx.z, -dx.y); uy = vec2(dy.z, -dy.y); gT = vZ; gB = -vY; } else { uv = vec2(vP.x, -vP.y); ux = vec2(dx.x, -dx.y); uy = vec2(dy.x, -dy.y); gT = vX; gB = -vY; }
        gCoat = 0.; if (L == 41) { L = 0; gCoat = 1.; }
        if (L == 40) { L = 2; float fr = fract(vP.y); float lip = .62 + .2 * sin(uv.x * 9.) * sin(uv.x * 4.3 + vP.x + vP.z) + .1 * sin(uv.x * 23.); if (fr > lip) { L = 1; diffuseColor.rgb = vec3(.155,.6,.1) * (.75 + fr * .3) * (dot(diffuseColor.rgb, vec3(.33)) / .19); } else diffuseColor.rgb *= smoothstep(-.02, .16, lip - fr) * .45 + .55; }
        float sc = SC[L]; gBump = BM[L];
        #ifdef FIGURE
        sc *= 2.3; 
        #endif
        gH = 1.;
        #if !defined(FIGURE)
        if (DP[L] > 0.) { vec3 eV = normalize(vViewPosition); uv = sink(uv, sc, float(L), DP[L], vec3(dot(eV, gT), dot(eV, gB), dot(eV, normalize(vNormal))), length(vViewPosition)); }
        #endif
        vec3 q = vec3(uv * sc, float(L)); vec3 a = textureGrad(tA, q, ux * sc, uy * sc).rgb * 2.; gD = textureGrad(tD, q, ux * sc, uy * sc).rgb; gM = MT[L]; gG = GL[L]; gWet = gFilm = 0.; gGrit = vec2(0.);
        if (an.y > .7 && (L == 3 || L == 8 || L == 13 || L == 21)) gGrit = grit(uv, length(vViewPosition)); if (wet > 0. && an.y > .7) soak(uv, texture(tH, q).r, smoothstep(.7, .95, an.y), SK[L]);
        #ifdef FIGURE
        gBump *= .6;
        #endif
        
        float mac = textureLod(tA, vec3(uv * .031, 9.), 2.).r * 2. - .95; diffuseColor.rgb *= a * (1. + mac * .9) * (1. - max(gFilm * .36, gWet * .55));
        if (gCoat > .5) { vec2 su = mat2(.94, -.34, .34, .94) * uv * vec2(1.1, 26.); vec2 si = floor(su); float sh = fract(sin(dot(si, vec2(41.3, 289.1))) * 43758.5); vec2 sf = fract(su); float sl = step(.955, sh) * smoothstep(.0, .3, sf.x) * smoothstep(1., .5, sf.x) * smoothstep(.5, .1, abs(sf.y - .5)); sl *= 1. - smoothstep(9., 22., length(vViewPosition)); diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * .45 + .12, sl * .8); gCoat = 1. - sl * .7; }
        ${vox ? `vec3 bf = abs(fract(vP) - .5) * (1. - an); float be = max(bf.x, max(bf.y, bf.z)); float far = 1. - smoothstep(16., 44., length(vViewPosition)); if (L > 2 && L != 4 && L != 9 && L != 7) diffuseColor.rgb *= 1. - smoothstep(.465, .5, be) * .3 * far;` : ''} }`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = roughness * clamp(gD.b, .06, 1.); if (gCoat > 0.) roughnessFactor = mix(.5, .13, gCoat); roughnessFactor = mix(roughnessFactor, clamp(roughnessFactor * .52, .3, .5), gFilm); roughnessFactor = mix(roughnessFactor, .05, gWet);').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = max(metalness, gM);')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      { vec2 nn = (gD.xy * 2. - 1.) * gBump + gGrit * (1. - gFilm * .35); nn *= 1. - max(gWet, gCoat * .9) * .92; normal = normalize(normal + gT * nn.x + gB * nn.y);
        if (snow > .004 || pour > .01 || frz > .01) { vec3 up = normalize((viewMatrix * vec4(0., 1., 0., 0.)).xyz), wp = cameraPosition - (vec4(vViewPosition, 0.) * viewMatrix).xyz;
          if (frz > .01) { float fl2 = smoothstep(.6, .9, dot(normalize(vNormal), up)), dd = length(vViewPosition), rn = textureLod(tA, vec3(wp.xz * .31, 9.), 0.).r; vec2 pc = vec2(1.); if (dd < 45. && fl2 > 0.) pc = plates(wp.xz * .42 + (rn - .5) * .22);
            float ck = smoothstep(.075, .012, pc.x) * smoothstep(45., 18., dd), rime = frz * fl2 * smoothstep(.95, .35, rn + (1. - frz) * .5 - pc.y * .3); ck *= frz * fl2;
            #ifdef FIGURE
            ck = 0.; rime *= .25;
            #endif
            diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.62, .74, .86) * (.85 + rn * .3), rime * .5); roughnessFactor = mix(roughnessFactor, .38, rime * .5); ${ter ? 'diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.1, .15, .22), ck * .6);' : ''}
            float pud = gWet * frz; diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(.34, .45, .54), vec3(.85, .92, 1.), smoothstep(.45, .7, rn)), pud * .6); roughnessFactor = mix(roughnessFactor, .07 + rn * .14, pud); normal = normalize(normal + (viewMatrix * vec4(rn - .5, 0., textureLod(tA, vec3(wp.zx * .27, 9.), 0.).r - .5, 0.)).xyz * .12 * pud); }
          if (snow > .004) { float ns = textureLod(tA, vec3(wp.xz * .09, 9.), 1.).r * 1.1 + textureLod(tA, vec3(wp.xz * .5, 9.), 0.).g * .35; float fl = dot(normalize(vNormal), up); float sn = smoothstep(1.02, .78, ns * .55 + 1.1 - snow * 1.15) * smoothstep(.35, .72, fl + (ns - .7) * .25);
            #ifdef FIGURE
            sn *= .55;
            #endif
            diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.8, .86, .95) * (.9 + ns * .12), sn); roughnessFactor = mix(roughnessFactor, .82, sn); metalnessFactor *= 1. - sn; { vec2 sp = floor(wp.xz * 42.); float gl = step(.986, fract(sin(dot(sp, vec2(41.3, 289.1)) + floor(dot(normalize(vViewPosition), vec3(9., 7., 5.)) * 3.)) * 43758.5)); diffuseColor.rgb += gl * sn * .5 * smoothstep(14., 4., length(vViewPosition)); } gWet *= 1. - sn; gFilm *= 1. - sn; gG *= 1. - sn; gCoat *= 1. - sn; normal = normalize(mix(normal, normalize(vNormal), sn * .55)); }
          if (pour > .01 && gWet > .05 && frz < .5) { vec2 rr = vec2(0.); for (int k = 0; k < 2; k++) { vec2 g = wp.xz * (1.5 + float(k) * .9) + float(k) * 7.3, id = floor(g); float h = fract(sin(dot(id, vec2(12.9, 78.2))) * 43758.5), ph = fract(wt * 1.1 + h); vec2 d = fract(g) - .5 - (vec2(h, fract(h * 17.3)) - .5) * .4; float l = length(d), w = sin((l - ph * .5) * 46.) * smoothstep(.09, .0, abs(l - ph * .5)) * (1. - ph); rr += d / (l + .01) * w * step(h, pour); } normal = normalize(normal + (viewMatrix * vec4(rr.x, 0., rr.y, 0.)).xyz * .5 * gWet); } } }`)
      .replace('#include <opaque_fragment>', `{ float rf = pow(1. - saturate(dot(normal, normalize(vViewPosition))), 3.); outgoingLight += diffuseColor.rgb * rf * .55; }
      if (nk > 0.) { vec3 wq = cameraPosition - (vec4(vViewPosition, 0.) * viewMatrix).xyz, wn = normalize((vec4(normal, 0.) * viewMatrix).xyz); outgoingLight += diffuseColor.rgb * (lamps(wq, wn) * .5 + neon(wq, wn) * 1.15 * nk) + (.015 + .07 * pow(1. - saturate(dot(normal, normalize(vViewPosition))), 3.)) * neon(wq, wn) * (gCoat > .5 ? 3. : 1.); }
      #if defined(USE_ENVMAP) && defined(STANDARD)
      if (gCoat > .5) { vec3 V = normalize(vViewPosition); float ff = pow(1. - saturate(dot(normal, V)), 4.); outgoingLight += getIBLRadiance(V, normal, .06) * (.07 + ff * .75) * gCoat; }
      #endif
      #include <opaque_fragment>`)
      .replace('#include <dithering_fragment>', `#include <dithering_fragment>
      #ifdef OPAQUE
      { vec3 V = normalize(vViewPosition), U = normalize((viewMatrix * vec4(0., 1., 0., 0.)).xyz); float ff = pow(1. - saturate(dot(U, V)), 3.), rk = max(max(gG * smoothstep(.55, .1, roughnessFactor * .8), gWet * .95), gFilm * .2 * pow(max(dot(normal, U), 0.), 40.)) * smoothstep(.96, .995, dot(normalize(vNormal), U)) * (.1 + .9 * ff) * mix(1., pow(max(dot(normal, U), 0.), 6.), max(gWet, gFilm));
      #ifdef USE_FOG
      rk *= 1. - smoothstep(fogNear, fogFar, vFogDepth);
      #endif
      gl_FragColor.a = 1. - min(rk, .92); }
      #endif`);
  };
  m.customProgramCacheKey = () => 'surf-' + kind + (road ? rl : ''); return m;
}
const T = new THREE.BoxGeometry(1, 1, 1, 3, 3, 3), TP = T.attributes.position.array, TI = T.index.array, PLAIN = new THREE.BoxGeometry(1, 1, 1), PP = PLAIN.attributes.position.array, PN = PLAIN.attributes.normal.array, PI_ = PLAIN.index.array;
// Picks a believable surface from the paint colour when a shape does not name one
const memo = new Map(), GOLD = new Set([0xffc933, 0xffc02e, 0xffb01f, 0xffd860, 0xc98a12]); export function guess(hex) {
  if (memo.has(hex)) return memo.get(hex); const r = (hex >> 16) / 255, g = (hex >> 8 & 255) / 255, b = (hex & 255) / 255, M = Math.max(r, g, b), m = Math.min(r, g, b), l = (M + m) / 2, d = M - m, s = d ? d / (1 - Math.abs(2 * l - 1) || 1) : 0; let h = d ? (M === r ? ((g - b) / d + 6) % 6 : M === g ? (b - r) / d + 2 : (r - g) / d + 4) * 60 : 0;
  let k = TX.plain; if (GOLD.has(hex)) k = TX.gold; else if (d < .13) k = l > .9 ? TX.plaster : l < .24 ? TX.rubber : l > .6 && b > r ? TX.metal : TX.stone; else if (h > 12 && h < 42 && l < .6 && s < .72) k = l < .36 ? TX.bark : TX.wood; else if (h > 78 && h < 165 && l < .66) k = TX.leaves; else if (l > .84) k = TX.plaster; memo.set(hex, k); return k;
}
export function pushBox(o, w, h, d, x, y, z, c, tex = 0, round = true) {
  const m = Math.min(w, h, d), b = o.p.length / 3, H = [w / 2, h / 2, d / 2], O = [x, y, z], put = () => { o.k.push(c.r, c.g, c.b); o.t.push(tex); };
  if (!round || m < .23) { for (let i = 0; i < PP.length; i += 3) { for (let a = 0; a < 3; a++) { o.p.push(O[a] + PP[i + a] * 2 * H[a]); o.n.push(PN[i + a]); } put(); } for (const i of PI_) o.ix.push(i + b); return; }
  const r = Math.min(m * (typeof round === 'number' ? round : .27), .5), q = [0, 0, 0], e = [0, 0, 0];
  for (let i = 0; i < TP.length; i += 3) { for (let a = 0; a < 3; a++) { const v = TP[i + a], s = Math.sign(v); q[a] = s * (H[a] - r); e[a] = Math.abs(v) > .4 ? s : 0; } const l = Math.hypot(...e); for (let a = 0; a < 3; a++) { o.p.push(O[a] + q[a] + e[a] / l * r); o.n.push(e[a] / l); } put(); }
  for (const i of TI) o.ix.push(i + b);
}
export const tagTex = (g, t) => { g.setAttribute('aT', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count).fill(t), 1)); return g; };
