// A true planar mirror for level water and flat streets: draw the scene once more from below the surface, at reduced size,
// and hand the picture to the surface's shader. Uniforms: mr (picture), mm (world to picture), mo (on or off).
import * as THREE from 'three';
import { post } from './post.js';
const cam = new THREE.PerspectiveCamera(), dir = new THREE.Vector3(), tgt = new THREE.Vector3(), up = new THREE.Vector3(), sz = new THREE.Vector2(), pl = new THREE.Plane(), cp = new THREE.Vector4(), q = new THREE.Vector4(), bias = new THREE.Matrix4().set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1);
export const mirrorUniforms = () => ({ mr: { value: null }, mm: { value: new THREE.Matrix4() }, mo: { value: 0 } });
// o: y (level), u (uniforms), hide() (meshes to leave out), size (share of the screen), when() (skip if false), only (no other reflections needed)
export function planar({ y = 0, u, hide = () => [], size = () => .5, when = () => true, only = false }) {
  const rt = new THREE.WebGLRenderTarget(64, 64, { type: THREE.HalfFloatType }); u.mr.value = rt.texture;
  return { only, on: false, dispose() { rt.dispose(); u.mo.value = 0; }, draw(r, s, c) {
    const on = this.on = !!(post.sw.r && post.fx.r && c.position.y > y + .05 && when(c)); u.mo.value = on ? 1 : 0; if (!on) return;
    r.getDrawingBufferSize(sz); const k = size(), w = Math.max(64, sz.x * k | 0), h = Math.max(64, sz.y * k | 0); if (rt.width !== w || rt.height !== h) rt.setSize(w, h);
    c.updateMatrixWorld(); c.getWorldDirection(dir); const p = c.position; cam.position.set(p.x, 2 * y - p.y, p.z); up.set(0, 1, 0).applyQuaternion(c.quaternion); cam.up.set(-up.x, up.y, -up.z); tgt.set(p.x + dir.x, cam.position.y - dir.y, p.z + dir.z); cam.lookAt(tgt); cam.near = c.near; cam.far = c.far; cam.projectionMatrix.copy(c.projectionMatrix); cam.updateMatrixWorld();
    u.mm.value.multiplyMatrices(bias, cam.projectionMatrix).multiply(cam.matrixWorldInverse);
    // slanted near plane, so nothing under the surface shows up in the picture
    pl.normal.set(0, 1, 0); pl.constant = -(y - .04); pl.applyMatrix4(cam.matrixWorldInverse); cp.set(pl.normal.x, pl.normal.y, pl.normal.z, pl.constant); const e = cam.projectionMatrix.elements; q.set((Math.sign(cp.x) + e[8]) / e[0], (Math.sign(cp.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]); cp.multiplyScalar(2 / cp.dot(q)); e[2] = cp.x; e[6] = cp.y; e[10] = cp.z + 1; e[14] = cp.w; cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
    const L = hide(), was = L.map(o => o.visible); L.forEach(o => o.visible = false); r.setRenderTarget(rt); r.render(s, cam); r.shadowMap.autoUpdate = false; L.forEach((o, i) => o.visible = was[i]);
  } };
}
