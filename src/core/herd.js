// Automatic instancing. Crates, coins, shadows and other props that share one shape and one material are gathered
// each frame into a single instanced draw call, while the game goes on moving the original objects as if nothing happened.
import * as THREE from 'three';
const mats = new Map(), pools = new Map(); let list = [], scene = null, age = 9, root;
const twin = m => { let t = mats.get(m); if (!t) { t = m.clone(); t.onBeforeCompile = m.onBeforeCompile; t.customProgramCacheKey = m.customProgramCacheKey; t.defines = { ...t.defines, HERD: '' }; mats.set(m, t); } return t; };
const free = o => { if (o.userData.hl != null) { o.layers.mask = o.userData.hl; o.userData.hl = null; } };
export const herd = {
  saved: 0, copies: 0,
  clear() { list.forEach(g => g.o.forEach(free)); list = []; pools.forEach(p => { p.removeFromParent(); p.dispose(); }); pools.clear(); scene = null; age = 99; },
  sort(s) {
    const by = new Map(); s.traverse(o => { if (!o.isMesh || o.isInstancedMesh || o.isSkinnedMesh || !o.material.userData?.herd || o.userData.solo) return; const k = o.geometry.id + '_' + o.material.id + '_' + o.renderOrder + (o.castShadow ? 'c' : '') + (o.receiveShadow ? 'r' : ''); let g = by.get(k); if (!g) by.set(k, g = []); g.push(o); });
    list.forEach(g => { g.im.visible = false; }); const keep = new Set(), L = []; for (const [k, o] of by) { if (o.length < 3) continue; let im = pools.get(k); if (!im || im.instanceMatrix.count < o.length) { im?.removeFromParent(); im?.dispose(); const a = o[0]; im = new THREE.InstancedMesh(a.geometry, twin(a.material), Math.ceil(o.length * 1.5) + 4); im.instanceMatrix.setUsage(THREE.DynamicDrawUsage); im.castShadow = a.castShadow; im.receiveShadow = a.receiveShadow; im.renderOrder = a.renderOrder; im.frustumCulled = false; im.matrixAutoUpdate = false; im.userData.herd = 1; pools.set(k, im); } if (im.parent !== s) s.add(im); im.visible = true; L.push({ im, o }); for (const m of o) keep.add(m); }
    list.forEach(g => g.o.forEach(m => keep.has(m) || free(m))); for (const m of keep) if (m.userData.hl == null) { m.userData.hl = m.layers.mask; m.layers.mask = 0; } list = L;
  },
  prepare(s) {
    if (s !== scene) { this.clear(); scene = s; } if (++age > 20) { age = 0; this.sort(s); } s.updateMatrixWorld(); let copies = 0, calls = 0;
    for (const { im, o } of list) { let n = 0; const A = im.instanceMatrix.array; for (const m of o) { let p = m, ok = true; while (p) { if (!p.visible) { ok = false; break; } root = p; p = p.parent; } if (!ok || root !== s) continue; const e = m.matrixWorld.elements, b = n++ * 16; for (let i = 0; i < 16; i++) A[b + i] = e[i]; } im.count = n; im.visible = n > 0; im.instanceMatrix.needsUpdate = true; copies += n; calls += n > 0 ? 1 : 0; }
    this.copies = copies; this.saved = copies - calls;
  },
};
