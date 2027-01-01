// Surfaces. Every shape in the game is textured here without needing UVs: the shader projects one of the
// 28 baked textures (colour, bumps, roughness) onto each face, so blocks, characters and props all share it.
import * as THREE from 'three';
export const TX = {}; 'plain grass dirt stone sand wood bark leaves brick snow ice metal gold paving marble fabric skin hair tiles waffle frosting asphalt crust crystal scales plaster panel rubber'.split(' ').forEach((n, i) => TX[n] = i);
TX.paint = 41; // car paint: lacquer with fine scratches and a clear coat
TX.turf = 40; // dirt with grass hanging over the top edge
//            plain grass dirt stone sand wood bark leaf brick snow ice metal gold pave marb fabr skin hair tile waff frost asph crus crys scal plas pan rubb
const SCALE = [.7, .42, .4, .3, .3, .5, .6, .5, .5, .3, .26, .5, .9, .3, .3, 1.5, 1.6, 1.5, .5, .46, .34, .5, .3, .5, .5, .4, .42, 1.2], BUMP = [.4, 1.1, 1, 1.1, .8, .9, 1.2, 1.2, 1, .7, .6, .8, .5, 1.1, .5, .6, .3, .9, 1.1, 1, .9, .8, 1.2, .9, 1, .8, .9, .8], GLOSS = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, .75, .2, .3, .08, .5, 0, 0, 0, .3, 0, 0, .05, 0, .5, 0, 0, .15, 0], SOAK = [0, 0, .25, .35, 0, .3, 0, 0, .3, 0, 0, .5, .4, .8, .9, 0, 0, 0, .7, 0, 0, 1, 0, .2, 0, 0, .6, .3], METAL = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, .75, .92, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, .1, 0, 0, .35, 0];
const arr = (n, a) => `const float ${n}[28]=float[28](${a.map(v => v.toFixed(3)).join(',')});`;
export const uni = { t: { value: 0 }, tA: { value: null }, tD: { value: null }, wind: { value: 1 }, wet: { value: 0 }, snow: { value: 0 }, pour: { value: 0 }, nl: { value: null }, nk: { value: 0 }, cutK: { value: 0 } };
// City light: warm lamps worked out from the street grid (66 m), and neon baked into a map seen from above (880 m across).
export const CITY = `uniform sampler2D nl;uniform float nk;vec3 lamps(vec3 w,vec3 n){vec2 c=w.xz-floor(w.xz/66.+.5)*66.;vec3 s=vec3(0.);for(int k=0;k<4;k++){vec2 q=k<2?c:c.yx;float sd=(k&1)==0?1.:-1.;vec3 d=vec3(sd*6.6-q.x,6.9-w.y,sign(q.y+.0001)*22.-q.y);if(k>1)d=d.zyx;float r=dot(d,d);s+=max(dot(n,d)/sqrt(r),0.)*46./(r+9.);}return s*vec3(1.,.66,.3);}vec3 neon(vec3 w,vec3 n){return texture2D(nl,(w.xz+n.xz*2.4)/880.+.5).rgb*exp(-max(w.y-9.,0.)*.1);}`;
const blank = v => { const t = new THREE.DataArrayTexture(new Uint8Array(28 * 4).fill(v), 1, 1, 28); t.needsUpdate = true; return t; }; uni.tA.value = blank(128); uni.tD.value = blank(128);
async function strip(url, srgb, max) {
  const im = new Image(); im.src = url; await im.decode(); const N = im.width, n = im.height / N, cv = document.createElement('canvas'); cv.width = N; cv.height = N; const x = cv.getContext('2d', { willReadFrequently: true }), d = new Uint8Array(N * N * 4 * n);
  for (let i = 0; i < n; i++) { x.drawImage(im, 0, i * N, N, N, 0, 0, N, N); d.set(x.getImageData(0, 0, N, N).data, i * N * N * 4); }
  const t = new THREE.DataArrayTexture(d, N, N, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = max; t.colorSpace = THREE.NoColorSpace; t.needsUpdate = true; return t;
}
export async function loadTextures(base, aniso = 4) { try { const [a, d] = await Promise.all([strip(new URL('assets/tex/color.jpg', base), 0, aniso), strip(new URL('assets/tex/detail.jpg', base), 0, aniso)]); uni.tA.value = a; uni.tD.value = d; } catch (e) { console.warn('Textures did not load, using flat colours', e); } }

export function surface(o = {}, kind = 'prop') { // kind: 'prop' (object space) or 'voxel' (world space with block edges)
  const vox = kind === 'voxel', ter = kind === 'terrain', dig = kind === 'dig', m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0, envMapIntensity: 1, ...(dig ? { side: THREE.DoubleSide, shadowSide: THREE.FrontSide } : {}), ...o });
  m.onBeforeCompile = s => {
    s.uniforms.tA = uni.tA; s.uniforms.tD = uni.tD; s.uniforms.wet = uni.wet; s.uniforms.snow = uni.snow; s.uniforms.pour = uni.pour; s.uniforms.wt = uni.t; s.uniforms.nl = uni.nl; s.uniforms.nk = uni.nk; if (dig) { s.uniforms.who = uni.who; s.uniforms.cutK = uni.cutK; }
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
      precision highp sampler2DArray; ${CITY} uniform sampler2DArray tA,tD; varying vec4 vW; flat varying float vT; varying vec3 vP,vN0,vX,vY,vZ; ${arr('SC', SCALE)}${arr('BM', BUMP)}${arr('MT', METAL)}${arr('GL', GLOSS)}${arr('SK', SOAK)}uniform float wet, snow, pour, wt; float gG, gWet, gCoat;
      vec3 gD; vec3 gT, gB; float gM; float gBump; float upF; ${dig ? 'uniform vec3 who; uniform float cutK;' : ''}`)
      .replace('#include <clipping_planes_fragment>', dig ? `#include <clipping_planes_fragment>
      // cut a window through rock that stands between the camera and the player
      if (!gl_FrontFacing && cutK <= 0.) discard; if (cutK > 0.) { vec3 cf = -(vec4(vViewPosition, 0.) * viewMatrix).xyz, cp = who + vec3(0., .95, 0.) - cameraPosition; float cl = length(cp), ct = dot(cf, cp / cl), cr = length(cf - cp / cl * ct); if (ct < cl - .75 && cameraPosition.y + cf.y > who.y + .35 && cr < (gl_FrontFacing ? mix(1., 2.3, clamp(ct / cl, 0., 1.)) : mix(1.2, 3.1, clamp(ct / cl, 0., 1.))) * cutK + (fract(52.98 * fract(dot(gl_FragCoord.xy, vec2(.0671, .00584)))) - .5) * .5) discard; if (!gl_FrontFacing) { float hz = clamp((length(cf) - 6.) / 26., 0., 1.); gl_FragColor = vec4(mix(vec3(.05, .026, .034), vec3(.022, .014, .03), hz), 1.); return; } }` : '#include <clipping_planes_fragment>')
      .replace('#include <color_fragment>', ter ? `#include <color_fragment>
      { gT = vX; gB = vZ; gM = 0.; gBump = 1.; vec2 uv = vP.xz; vec4 w = vW; vec3 col = vec3(0.); gD = vec3(0.); float sum = 0.; vec2 st = abs(vN0.x) > abs(vN0.z) ? vec2(vP.z, -vP.y) : vec2(vP.x, -vP.y);
        float brk = textureLod(tA, vec3(uv * .11, 2.), 1.).g * 2. - .9; w = clamp((w - .5) * 2.2 + .5 + (w * (1. - w)) * brk * 6., 0., 1.);
        #define LAY(k, L, U, T) if (w[k] > .02) { vec3 q = vec3((U) * SC[L], float(L)); col += w[k] * texture(tA, q).rgb * 2. * T; vec3 d = texture(tD, q).rgb; d.xy = mix(vec2(.5), d.xy, BM[L]); gD += w[k] * d; sum += w[k]; }
        LAY(0, 1, uv, vec3(.2,.5,.11)) LAY(1, 4, uv, vec3(.86,.68,.36)) LAY(2, 3, (vN0.y < .75 ? st : uv), vec3(.42,.38,.4)) LAY(3, 13, uv, vec3(.66,.52,.36))
        col /= max(sum, .01); gD /= max(sum, .01); float mac = textureLod(tA, vec3(uv * .017, 9.), 2.).r * 2. - .95; float mc2 = textureLod(tA, vec3(uv * .006 + .3, 2.), 1.).g * 2. - .9; col = mix(col, col * vec3(1.35,1.12,.6), clamp(w.x * mc2 * 1.5, 0., .7)); diffuseColor.rgb = diffuseColor.r * col * (1. + mac * 1.2); gG = 0.; gCoat = 0.; float pn = textureLod(tA, vec3(uv * .021 + .13, 9.), 2.).r * .75 + textureLod(tA, vec3(uv * .007, 9.), 3.).r * .55; gWet = wet * w.w * smoothstep(.95, .99, vN0.y) * smoothstep(.34, .6, pn + (wet - .7) * .35); diffuseColor.rgb *= 1. - gWet * .45; }` : `#include <color_fragment>
      { vec3 an = abs(vN0); int L = int(vT + .5); ${dig ? 'float on = texture(tA, vec3(vP.xz * .31 + vP.y * .23, 2.)).g + texture(tA, vec3(vP.xy * .27 + vP.z * .19, 9.)).r; int pk = L; L = pk % 64; float ob = (on - 1.) * .5; if (vW.w + ob * .7 > .5) L = pk / 4096; else if (vW.z + ob > .5) L = (pk / 64) % 64; if (vW.y + ob * .4 > .5) { L = 12; diffuseColor.rgb = vec3(.1, .13, .2); } else if (vW.x + ob * 1.5 > .62) { L = 13; diffuseColor.rgb = vec3(1., .6, .1); }' : ''} vec3 dx = dFdx(vP), dy = dFdy(vP); vec2 uv, ux, uy; ${dig ? 'an += (textureLod(tA, vec3(vP.xz * .13 + vP.y * .09, 9.), 1.).rgb - .5) * .5;' : ''}
        if (an.y > max(an.x, an.z)) { uv = vP.xz; ux = dx.xz; uy = dy.xz; gT = vX; gB = vZ; } else if (an.x > an.z) { uv = vec2(vP.z, -vP.y); ux = vec2(dx.z, -dx.y); uy = vec2(dy.z, -dy.y); gT = vZ; gB = -vY; } else { uv = vec2(vP.x, -vP.y); ux = vec2(dx.x, -dx.y); uy = vec2(dy.x, -dy.y); gT = vX; gB = -vY; }
        gCoat = 0.; if (L == 41) { L = 0; gCoat = 1.; }
        if (L == 40) { L = 2; float fr = fract(vP.y); float lip = .62 + .2 * sin(uv.x * 9.) * sin(uv.x * 4.3 + vP.x + vP.z) + .1 * sin(uv.x * 23.); if (fr > lip) { L = 1; diffuseColor.rgb = vec3(.155,.6,.1) * (.75 + fr * .3) * (dot(diffuseColor.rgb, vec3(.33)) / .19); } else diffuseColor.rgb *= smoothstep(-.02, .16, lip - fr) * .45 + .55; }
        float sc = SC[L]; gBump = BM[L];
        #ifdef FIGURE
        sc *= 2.3; 
        #endif
        vec3 q = vec3(uv * sc, float(L)); vec3 a = textureGrad(tA, q, ux * sc, uy * sc).rgb * 2.; gD = textureGrad(tD, q, ux * sc, uy * sc).rgb; gM = MT[L]; gG = GL[L]; gWet = 0.;
        if (wet > 0. && an.y > .7) { float pn = textureLod(tA, vec3(uv * .021 + .13, 9.), 2.).r * .75 + textureLod(tA, vec3(uv * .007, 9.), 3.).r * .55; gWet = wet * SK[L] * smoothstep(.34, .6, pn + (wet - .7) * .35); }
        #ifdef FIGURE
        gBump *= .6;
        #endif
        
        float mac = textureLod(tA, vec3(uv * .031, 9.), 2.).r * 2. - .95; diffuseColor.rgb *= a * (1. + mac * .9) * (1. - gWet * .5);
        if (gCoat > .5) { vec2 su = mat2(.94, -.34, .34, .94) * uv * vec2(1.1, 26.); vec2 si = floor(su); float sh = fract(sin(dot(si, vec2(41.3, 289.1))) * 43758.5); vec2 sf = fract(su); float sl = step(.955, sh) * smoothstep(.0, .3, sf.x) * smoothstep(1., .5, sf.x) * smoothstep(.5, .1, abs(sf.y - .5)); sl *= 1. - smoothstep(9., 22., length(vViewPosition)); diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * .45 + .12, sl * .8); gCoat = 1. - sl * .7; }
        ${vox ? `vec3 bf = abs(fract(vP) - .5) * (1. - an); float be = max(bf.x, max(bf.y, bf.z)); float far = 1. - smoothstep(16., 44., length(vViewPosition)); if (L > 2 && L != 4 && L != 9 && L != 7) diffuseColor.rgb *= 1. - smoothstep(.465, .5, be) * .3 * far;` : ''} }`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = roughness * clamp(gD.b, .06, 1.); if (gCoat > 0.) roughnessFactor = mix(.5, .13, gCoat); roughnessFactor = mix(roughnessFactor, .05, gWet);').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = max(metalness, gM);')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      { vec2 nn = (gD.xy * 2. - 1.) * gBump; nn *= 1. - max(gWet, gCoat * .9) * .92; normal = normalize(normal + gT * nn.x + gB * nn.y);
        if (snow > .004 || pour > .01) { vec3 up = normalize((viewMatrix * vec4(0., 1., 0., 0.)).xyz), wp = cameraPosition - (vec4(vViewPosition, 0.) * viewMatrix).xyz;
          if (snow > .004) { float ns = textureLod(tA, vec3(wp.xz * .09, 9.), 1.).r * 1.1 + textureLod(tA, vec3(wp.xz * .5, 9.), 0.).g * .35; float fl = dot(normalize(vNormal), up); float sn = smoothstep(1.02, .78, ns * .55 + 1.1 - snow * 1.15) * smoothstep(.35, .72, fl + (ns - .7) * .25);
            #ifdef FIGURE
            sn *= .55;
            #endif
            diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.8, .86, .95) * (.9 + ns * .12), sn); roughnessFactor = mix(roughnessFactor, .82, sn); metalnessFactor *= 1. - sn; gWet *= 1. - sn; gG *= 1. - sn; gCoat *= 1. - sn; normal = normalize(mix(normal, normalize(vNormal), sn * .55)); }
          if (pour > .01 && gWet > .05) { vec2 rr = vec2(0.); for (int k = 0; k < 2; k++) { vec2 g = wp.xz * (1.5 + float(k) * .9) + float(k) * 7.3, id = floor(g); float h = fract(sin(dot(id, vec2(12.9, 78.2))) * 43758.5), ph = fract(wt * 1.1 + h); vec2 d = fract(g) - .5 - (vec2(h, fract(h * 17.3)) - .5) * .4; float l = length(d), w = sin((l - ph * .5) * 46.) * smoothstep(.09, .0, abs(l - ph * .5)) * (1. - ph); rr += d / (l + .01) * w * step(h, pour); } normal = normalize(normal + (viewMatrix * vec4(rr.x, 0., rr.y, 0.)).xyz * .5 * gWet); } } }`)
      .replace('#include <opaque_fragment>', `{ float rf = pow(1. - saturate(dot(normal, normalize(vViewPosition))), 3.); outgoingLight += diffuseColor.rgb * rf * .55; }
      if (nk > 0.) { vec3 wq = cameraPosition - (vec4(vViewPosition, 0.) * viewMatrix).xyz, wn = normalize((vec4(normal, 0.) * viewMatrix).xyz); outgoingLight += diffuseColor.rgb * (lamps(wq, wn) * .5 + neon(wq, wn) * 1.15 * nk) + (.015 + .07 * pow(1. - saturate(dot(normal, normalize(vViewPosition))), 3.)) * neon(wq, wn) * (gCoat > .5 ? 3. : 1.); }
      #if defined(USE_ENVMAP) && defined(STANDARD)
      if (gCoat > .5) { vec3 V = normalize(vViewPosition); float ff = pow(1. - saturate(dot(normal, V)), 4.); outgoingLight += getIBLRadiance(V, normal, .06) * (.07 + ff * .75) * gCoat; }
      #endif
      #include <opaque_fragment>`)
      .replace('#include <dithering_fragment>', `#include <dithering_fragment>
      #ifdef OPAQUE
      { vec3 V = normalize(vViewPosition), U = normalize((viewMatrix * vec4(0., 1., 0., 0.)).xyz); float ff = pow(1. - saturate(dot(U, V)), 3.), rk = max(gG * smoothstep(.55, .1, roughnessFactor * .8), gWet) * smoothstep(.96, .995, dot(normalize(vNormal), U)) * (.12 + .88 * ff);
      #ifdef USE_FOG
      rk *= 1. - smoothstep(fogNear, fogFar, vFogDepth);
      #endif
      gl_FragColor.a = 1. - min(rk, .92); }
      #endif`);
  };
  m.customProgramCacheKey = () => 'surf-' + kind; return m;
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
