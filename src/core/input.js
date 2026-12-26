// Keyboard + mouse, touch and gamepad all feed the same few actions.
import { save } from './save.js';
import { unlock } from './audio.js';
const KEYS = { Space: 'jump', KeyJ: 'attack', KeyK: 'heavy', KeyL: 'throw', KeyQ: 'throw', ShiftLeft: 'dodge', ShiftRight: 'dodge', KeyR: 'rage', KeyE: 'use', KeyF: 'fly', KeyC: 'cam', KeyB: 'blocks', KeyG: 'mode', Enter: 'chat', KeyX: 'down', Escape: 'pause', KeyP: 'pause' };
const PAD = ['jump', 'dodge', 'attack', 'heavy', 'throw', 'rage', 'heavy', 'throw', 'cam', 'pause', '', 'use'];
export const input = { move: { x: 0, y: 0 }, look: { x: 0, y: 0 }, touch: matchMedia('(pointer: coarse)').matches, taps: [], lookIdle: 9, locked: false, wantLock: false, enabled: true, wheel: 0 };
const keys = new Set(), held = new Set(), edge = new Set(); let stick = null, looker = null, pad = {}, el, stickEl, btns;
input.down = a => input.enabled && held.has(a); input.hit = a => input.enabled && edge.has(a);
const press = a => { if (!held.has(a)) edge.add(a); held.add(a); }, release = a => held.delete(a);
input.press = press; input.release = release;
input.clear = () => { keys.clear(); held.clear(); edge.clear(); stick = looker = null; input.taps.length = 0; stickEl?.classList.remove('on'); };
const typing = e => /INPUT|TEXTAREA|SELECT/.test(e.target.tagName);

export function initInput(canvas) {
  el = canvas; stickEl = document.getElementById('stick'); btns = document.getElementById('buttons');
  addEventListener('keydown', e => { if (typing(e)) return; unlock(); if (/^(Arrow|Space|Tab)/.test(e.code) && input.enabled) e.preventDefault(); if (e.repeat) return; keys.add(e.code); const a = KEYS[e.code]; if (a) press(a); if (/^Digit[1-9]$/.test(e.code)) input.slot = +e.code[5] - 1; });
  addEventListener('keyup', e => { keys.delete(e.code); const a = KEYS[e.code]; if (a) release(a); });
  addEventListener('blur', input.clear);
  document.addEventListener('pointerlockchange', () => input.locked = document.pointerLockElement === el);
  document.addEventListener('contextmenu', e => { if (!typing(e)) e.preventDefault(); });
  document.addEventListener('gesturestart', e => e.preventDefault());
  addEventListener('wheel', e => { if (input.enabled) input.wheel += Math.sign(e.deltaY); }, { passive: true });
  el.addEventListener('pointerdown', e => {
    unlock(); document.activeElement?.blur?.();
    if (e.pointerType === 'mouse') { if (input.locked) press(e.button === 2 ? 'heavy' : 'attack'); else { looker = { id: e.pointerId, x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, t: performance.now(), b: e.button }; if (input.wantLock) { try { el.requestPointerLock?.()?.catch?.(() => { }); } catch { } } } return; }
    if (!input.touch) { input.touch = true; document.body.classList.add('touch'); }
    try { el.setPointerCapture(e.pointerId); } catch { }
    if (!stick && e.clientX < innerWidth * .42 && e.clientY > innerHeight * .3) { stick = { id: e.pointerId, x: e.clientX, y: e.clientY, dx: 0, dy: 0, t: performance.now() }; stickEl.style.cssText = `left:${e.clientX}px;top:${e.clientY}px`; stickEl.classList.add('on'); }
    else if (!looker) looker = { id: e.pointerId, x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, t: performance.now() };
  });
  addEventListener('pointermove', e => {
    if (input.locked) { look(e.movementX * .0024, e.movementY * .0024); return; }
    if (stick?.id === e.pointerId) { let dx = e.clientX - stick.x, dy = e.clientY - stick.y; const l = Math.hypot(dx, dy), m = 52; if (l > m) { dx *= m / l; dy *= m / l; } stick.dx = dx / m; stick.dy = dy / m; stickEl.firstElementChild.style.transform = `translate(${dx}px,${dy}px)`; }
    else if (looker?.id === e.pointerId) { const k = e.pointerType === 'mouse' ? .005 : .0065; look((e.clientX - looker.x) * k, (e.clientY - looker.y) * k); looker.x = e.clientX; looker.y = e.clientY; }
  });
  const up = e => {
    if (e.pointerType === 'mouse' && input.locked) { release(e.button === 2 ? 'heavy' : 'attack'); return; }
    const q = looker?.id === e.pointerId ? looker : null;
    if (stick?.id === e.pointerId) { if (performance.now() - stick.t < 220 && Math.hypot(stick.dx, stick.dy) < .15) input.taps.push({ x: stick.x, y: stick.y, b: 0 }); stick = null; stickEl.classList.remove('on'); stickEl.firstElementChild.style.transform = ''; }
    if (q) { if (e.type === 'pointerup' && performance.now() - q.t < 300 && Math.hypot(e.clientX - q.sx, e.clientY - q.sy) < 12) input.taps.push({ x: q.sx, y: q.sy, b: q.b || 0 }); looker = null; }
  };
  addEventListener('pointerup', up); addEventListener('pointercancel', up);
}
function look(x, y) { if (!input.enabled) return; input.look.x += x * save.sens; input.look.y += y * save.sens; input.lookIdle = 0; }
// Each world lists the touch buttons it needs: [action, label, size]
export function layout(list) {
  btns.replaceChildren(...list.map(([a, label, cls = '']) => { const b = document.createElement('button'); b.className = 'tb ' + cls; b.textContent = label; b.setAttribute('aria-label', label); b.dataset.a = a;
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); unlock(); press(a); b.classList.add('on'); try { b.setPointerCapture(e.pointerId); } catch { } });
    for (const t of ['pointerup', 'pointercancel']) b.addEventListener(t, () => { release(a); b.classList.remove('on'); }); return b; }));
}
const k = (...c) => c.some(x => keys.has(x));
export function pollInput(dt) {
  let x = (k('KeyD', 'ArrowRight') ? 1 : 0) - (k('KeyA', 'ArrowLeft') ? 1 : 0), y = (k('KeyW', 'ArrowUp') ? 1 : 0) - (k('KeyS', 'ArrowDown') ? 1 : 0);
  if (stick) { x += stick.dx; y -= stick.dy; }
  const g = navigator.getGamepads?.().find?.(q => q?.connected);
  if (g) { const dz = v => Math.abs(v) < .18 ? 0 : v; x += dz(g.axes[0]); y -= dz(g.axes[1]); const lx = dz(g.axes[2] || 0), ly = dz(g.axes[3] || 0); if (lx || ly) look(lx * dt * 2.8, ly * dt * 2); g.buttons.forEach((b, i) => { const a = PAD[i]; if (!a) return; if (b.pressed && !pad[i]) press(a); if (!b.pressed && pad[i]) release(a); pad[i] = b.pressed; }); }
  const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; }
  input.move.x = input.enabled ? x : 0; input.move.y = input.enabled ? y : 0; input.lookIdle += dt;
}
export function endInput() { edge.clear(); input.look.x = input.look.y = 0; input.taps.length = 0; input.wheel = 0; input.slot = null; }
