// Create New World: a block sandbox where the AI agent "Bit" builds next to you.
import * as THREE from 'three';
import { VoxelWorld, BLOCKS, B, fbm, noise2, hash } from '../core/voxel.js';
import { Avatar, Animal, prop } from '../core/avatar.js';
import { Player, angle } from '../core/player.js';
import { G, makeScene, setSky, SKIES, fx, go, register } from '../core/engine.js';
import { input, layout } from '../core/input.js';
import { ui, h } from '../core/ui.js';
import { sfx, music } from '../core/audio.js';
import { save, persist } from '../core/save.js';
import { debris } from '../core/debris.js';
import { guess } from '../core/toy.js';
import { stat, gain } from '../core/progress.js';
import { net } from '../core/net.js';
import { compile, siteLevel } from '../ai/structures.js';
import { plan, llm, PROVIDERS, IDEAS, hostModel, spacing } from '../ai/agent.js';

const H = 60, W0 = 14;
export const TERRAINS = { hills: 'Green hills', flat: 'Flat plain', island: 'Island', desert: 'Desert', snow: 'Snow peaks', volcanic: 'Volcanic', sky: 'Sky islands' };
export const SIZES = { 64: 'Small', 96: 'Medium', 128: 'Large' };

export function terrain(w, type, seed) {
  const S = w.sx, tree = (x, y, z, s) => { const t = 3 + (hash(x, z, 2) * 3 | 0); if (y + t + 3 >= H) return; for (let i = 0; i < t; i++) w.set(x, y + i, z, B.log); for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) for (let c = 0; c < 3; c++) if (Math.abs(a) + Math.abs(b) < 4 - c && !(c === 0 && !a && !b)) if (!w.get(x + a, y + t - 1 + c, z + b)) w.set(x + a, y + t - 1 + c, z + b, s); };
  for (let z = 0; z < S; z++) for (let x = 0; x < S; x++) {
    const n = fbm(x * .035, z * .035, seed), m = noise2(x * .018, z * .018, seed + 50), e = Math.hypot(x - S / 2, z - S / 2) / (S / 2); let y = W0, top = B.grass, sub = B.dirt;
    if (type === 'flat') y = W0; if (type === 'hills') y = 10 + n * 10 + m * 7; if (type === 'island') { y = 19 + n * 7 - e * e * 17; } if (type === 'desert') { y = 13 + n * 5 + Math.abs(Math.sin(x * .1 + n * 5)) * 2; top = sub = B.sand; } if (type === 'snow') { y = 10 + n * 9 + m ** 2 * 30; top = B.snow; sub = B.stone; } if (type === 'volcanic') { y = 9 + n * 13; top = hash(x, z, 8) > .8 ? B.obsidian : B.darkstone; sub = B.obsidian; }
    if (type === 'sky') { const v = fbm(x * .06, z * .06, seed) - .47 - Math.max(0, e - .75), c = Math.hypot(x - S / 2, z - S / 2) < 9; if (v > 0 || c) { const t = Math.floor(20 + m * 6), d = Math.floor(2 + (c ? Math.max(v, .12) : v) * 38); for (let k = t - d; k <= t; k++) if (k > 0) w.set(x, k, z, k === t ? B.grass : k > t - 3 ? B.dirt : B.stone); if (!c && hash(x, z, seed) > .986) tree(x, t + 1, z, B.leaves); } continue; }
    y = Math.max(1, Math.min(H - 14, Math.floor(y))); if (type === 'snow' && y > 14) top = B.snow; if (type !== 'desert' && type !== 'snow' && type !== 'volcanic' && y <= W0 - 1 && type !== 'flat') top = sub = B.sand;
    w.fill(x, 0, z, x, y - 3, z, B.stone); w.fill(x, Math.max(0, y - 2), z, x, y - 1, z, sub); w.set(x, y, z, top); const liq = type === 'volcanic' ? B.lava : type === 'snow' ? B.ice : B.water; if (type !== 'flat' && type !== 'desert') for (let k = y + 1; k < W0; k++) w.set(x, k, z, liq);
    const r = hash(x, z, seed); if (y >= W0 && Math.hypot(x - S / 2, z - S / 2) > 7) { if (type === 'desert') { if (r > .993) for (let i = 1; i < 4; i++) w.set(x, y + i, z, B.green); } else if (type === 'flat') { if (r > .996) tree(x, y + 1, z, B.leaves); } else if (type === 'volcanic') { if (r > .99) for (let i = 1; i < 3 + r * 3; i++) w.set(x, y + i, z, B.obsidian); } else if (r > (type === 'hills' ? .984 : .988)) tree(x, y + 1, z, type === 'snow' ? B.snow : r > .997 ? B.blossom : B.leaves); }
  }
}
// ---- Saving: only the blocks that differ from the generated terrain are stored ----
const b64 = u => { let s = ''; for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode(...u.subarray(i, i + 8192)); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
const un64 = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
export function diff(data, base) { const o = [], v = n => { while (n > 127) { o.push(n & 127 | 128); n >>>= 7; } o.push(n); }; let last = 0; for (let i = 0; i < data.length;) { if (data[i] === base[i]) { i++; continue; } const id = data[i]; let j = i; while (j < data.length && data[j] === id && data[j] !== base[j]) j++; v(i - last); v(j - i); o.push(id); last = i = j; } return b64(Uint8Array.from(o)); }
export function patch(data, str) { const u = un64(str); let p = 0, i = 0; const v = () => { let n = 0, s = 0, b; do { b = u[p++]; n |= (b & 127) << s; s += 7; } while (b > 127 && p < u.length && s < 28); return n; }; while (p < u.length) { i += v(); const n = v(), id = u[p++]; if (!(id < BLOCKS.length) || i + n > data.length) throw new Error('bad world'); data.fill(id, i, i + n); i += n; } }
const pipe = async (u, s, max = 4e6) => { const r = new Blob([u]).stream().pipeThrough(s).getReader(), c = []; let n = 0; for (; ;) { const { done, value } = await r.read(); if (done) break; n += value.length; if (n > max) throw new Error('too big'); c.push(value); } return new Uint8Array(await new Blob(c).arrayBuffer()); };
export async function toCode(spec) { const { id, ...s } = spec; return b64(await pipe(new TextEncoder().encode(JSON.stringify(s)), new CompressionStream('deflate-raw'))); }
export async function fromCode(code) { const c = code.trim().replace(/^.*#w=/s, '').replace(/\s/g, ''); return clean(JSON.parse(new TextDecoder().decode(await pipe(un64(c), new DecompressionStream('deflate-raw'))))); }
const clean = s => ({ v: 1, id: crypto.randomUUID?.() || String(Math.random()).slice(2), name: String(s.name || 'Shared world').slice(0, 40), terrain: Object.hasOwn(TERRAINS, s.terrain) ? s.terrain : 'hills', size: Object.hasOwn(SIZES, s.size) ? +s.size : 96, seed: (+s.seed | 0) || 1, sky: Object.hasOwn(SKIES, s.sky) ? s.sky : 'day', weather: ['rain', 'snow'].includes(s.weather) ? s.weather : 'clear', gravity: Math.min(2, Math.max(.2, +s.gravity || 1)), edits: typeof s.edits === 'string' ? s.edits : '', pets: (Array.isArray(s.pets) ? s.pets : []).filter(p => typeof p === 'string').slice(0, 60), coins: (Array.isArray(s.coins) ? s.coins : []).filter(c => Array.isArray(c) && c.length === 3 && c.every(Number.isFinite)).slice(0, 120) });
export const newSpec = o => clean({ seed: Math.random() * 1e9 | 0, ...o });
const HOT = [B.grass, B.stone, B.planks, B.brick, B.glass, B.lamp, B.water, B.gold];

class Creator {
  sync(dt) { if (!this.out.length || (this.st = (this.st || 0) - dt) > 0) return; this.st = .12; const a = this.out.splice(0, 6000); if (net.here().length) for (const p of net.here()) net.send({ t: 'b', a }, p); }
  apply(a) { const w = this.world, S = w.sx; if (!Array.isArray(a) || a.length > 8000 || a.length % 4) return; this.rx = 1; for (let i = 0; i < a.length; i += 4) { const [x, y, z, id] = [a[i], a[i + 1], a[i + 2], a[i + 3]]; if ([x, y, z, id].every(Number.isInteger) && x >= 0 && x < S && z >= 0 && z < S && y > 0 && y < H && id >= 0 && (id === 0 || BLOCKS[id])) w.set(x, y, z, id); } this.rx = 0; this.dirty = true; }
  async enter({ spec, prompt }) {
    spec ||= newSpec({ name: 'My world' }); this.spec = spec; this.scene = makeScene(spec.sky, spec.size * 1.5); const w = this.world = new VoxelWorld(spec.size, H, spec.size); terrain(w, spec.terrain, spec.seed); this.base = w.data.slice(); if (spec.edits) try { patch(w.data, spec.edits); } catch { ui.toast('Some of this world could not be read.'); } w.buildAll(); this.scene.add(w.group);
    // Building together: every change goes out in small batches, and changes from friends are applied without echo
    this.sid = spec.sid ||= Math.random().toString(36).slice(2, 10); this.out = []; const set0 = w.set.bind(w); w.set = (x, y, z, id) => { const r = set0(x, y, z, id); if (r && net.room && !this.rx) this.out.push(x, y, z, id); return r; };
    const c = spec.size >> 1, p = this.pl = new Player(this.scene, w, save.look, c + .5, w.top(c, c) + .5, c + .5); p.first = !input.touch; p.yaw = Math.PI; p.pitch = .2; p.g = 27 * spec.gravity; this.hot = [...HOT]; this.sel = 0; this.mode = 'build'; this.queue = []; this.undo = []; this.sites = []; this.history = []; this.pets = []; this.coins = []; this.got = 0; this.busy = false; this.dirty = false; this.cool = 0;
    this.box = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(1.01, 1.01, 1.01)), new THREE.LineBasicMaterial({ color: 0xffffff })); this.box.visible = false; this.scene.add(this.box);
    this.bit = new Avatar('robot', .55); this.bit.shadow.visible = false; this.scene.add(this.bit.group); this.bit.group.position.set(c + 2, p.pos.y + 3, c + 3); this.bp = this.bit.group.position;
    spec.pets.forEach(k => this.pet(k)); spec.coins.forEach(k => this.coin(...k)); this.setMode('build'); input.wantLock = true; music('build'); this.hotbar(); this.chat(); ui.onPause = () => this.menu();
    ui.banner(spec.name, TERRAINS[spec.terrain]); if (prompt) setTimeout(() => G.mode === this && this.ask(prompt), 900); else this.log('Hi, I\'m Bit. Tell me what to build and I\'ll make it in front of you. English, हिंदी or Hinglish all work.');
  }
  setMode(m) { this.mode = m; layout([['jump', 'Jump', 'alt'], ['mode', m === 'build' ? 'Build' : 'Break', 'main'], ['fly', 'Fly'], ['down', 'Down'], ['cam', 'View'], ['chat', 'Ask Bit', 'alt']]); }
  hotbar() {
    const bar = this.bar || h('div', { id: 'hot' }); this.bar = bar; const css = id => '#' + (BLOCKS[id].top ?? BLOCKS[id].color).toString(16).padStart(6, '0');
    bar.replaceChildren(...this.hot.map((id, i) => { const b = h('button', { title: BLOCKS[id].name, ariaLabel: BLOCKS[id].name, onclick: () => { this.sel = i; this.setMode('build'); this.hotbar(); sfx('click'); } }); b.setAttribute('aria-pressed', i === this.sel); b.style.background = css(id); return b; }), h('button', { className: 'more', textContent: 'More', onclick: () => this.palette() })); this.css = css;
    if (!bar.isConnected) { this.cross = h('div', { id: 'cross' }); document.getElementById('extra').append(bar, this.cross); }
  }
  palette() { ui.panel('Pick a block', [h('div', { className: 'swatches' }, ...BLOCKS.map((b, i) => { if (!b) return null; const s = h('i'); s.style.background = this.css(i); return h('button', { onclick: () => { this.hot[this.sel] = i; this.setMode('build'); this.hotbar(); ui.modal?.shut(); } }, s, b.name); }))], [], { wide: true }); }
  // ---- Chat with the agent ----
  chat() {
    const log = this.logEl = h('div', { id: 'log' }), inp = this.inp = h('input', { placeholder: 'Ask Bit to build…', maxLength: 600, autocomplete: 'off', enterKeyHint: 'send' }); inp.setAttribute('aria-label', 'Message to Bit'); this.mb = h('button', { textContent: 'Model', onclick: () => this.models() }); const f = h('form', { id: 'say', onsubmit: e => { e.preventDefault(); const t = inp.value.trim(); if (t && !this.busy) { inp.value = ''; this.ask(t); } } }, inp, h('button', { textContent: 'Go' }));
    this.chatEl = h('div', { id: 'chat' }, h('header', {}, h('b', { textContent: 'Bit' }), this.mb, h('button', { textContent: 'Hide', onclick: () => this.toggle(false) })), log, h('div', { id: 'ideas' }, ...IDEAS.map(t => h('button', { textContent: t, onclick: () => !this.busy && this.ask(t) }))), f); document.getElementById('extra').append(this.chatEl); this.chatEl.hidden = innerWidth < 900 && innerHeight < 700; inp.addEventListener('keydown', e => { if (e.key === 'Escape') { inp.blur(); this.toggle(false); } });
    hostModel().then(m => { if (m && llm.provider === 'local' && G.mode === this) { llm.provider = 'host'; this.mb.textContent = 'Claude'; } }); this.mb.textContent = llm.provider === 'host' ? 'Claude' : PROVIDERS[llm.provider].name.split(' ')[0];
  }
  toggle(on = this.chatEl.hidden) { this.chatEl.hidden = !on; if (on) { document.exitPointerLock?.(); input.clear(); if (!input.touch) setTimeout(() => this.inp.focus(), 30); } else this.inp.blur(); }
  log(t, me) { const p = h('p', { textContent: t, className: me ? 'me' : '' }); this.logEl.append(p); this.logEl.scrollTop = 1e9; return p; }
  models() {
    const sel = h('select', {}, ...Object.entries(PROVIDERS).map(([k, p]) => h('option', { value: k, textContent: p.name, selected: k === llm.provider }))), key = h('input', { type: 'password', placeholder: 'API key', value: llm.key, autocomplete: 'off' }), mod = h('input', { placeholder: 'Model name', value: llm.model }), note = h('p', { className: 'small' }), wrap = h('div', { className: 'body', style: 'padding:0' }, h('label', {}, 'API key', key), h('label', {}, 'Model', mod));
    if (llm.provider === 'host') sel.prepend(h('option', { value: 'host', textContent: 'Claude (your account)', selected: true }));
    const sync = () => { const p = PROVIDERS[sel.value]; wrap.hidden = !p?.call; if (p?.call && sel.value !== llm.provider) { mod.value = p.model; key.value = ''; } note.textContent = !p?.call ? 'Bit understands common requests in English, Hindi and Hinglish. An AI model lets it design anything you can describe.' : `${p.hint} The key stays in this tab only and goes straight to ${p.name}. It is never saved or shared, and closing the tab forgets it.`; }; sel.onchange = sync; sync();
    ui.panel('Bit\'s brain', [h('label', {}, 'AI model', sel), wrap, note], [['Use this', () => { const p = PROVIDERS[sel.value]; if (p?.call && (!key.value.trim() || !mod.value.trim())) { ui.toast('Add a key and a model name first'); return false; } llm.provider = sel.value; llm.key = key.value.trim(); llm.model = mod.value.trim(); this.mb.textContent = sel.value === 'host' ? 'Claude' : p.name.split(' ')[0]; }, 'go']]);
  }
  async ask(text) {
    if (this.busy) return; this.busy = true; this.log(text, true); if (llm.provider !== 'local') this.wait = this.log('Thinking…'); let r; try { r = await plan(text, { reach: Math.floor(this.spec.size * .42), height: 40 }, this.history); } catch { r = { say: 'Something went wrong. Try again.', actions: [] }; }
    this.wait?.remove(); this.wait = null; if (G.mode !== this) return; this.log(r.say); this.history.push({ role: 'user', content: text }, { role: 'assistant', content: r.say }); try { this.run(r.actions, r.llm); } catch (e) { console.error(e); this.log('I got tangled up in that one. Try it another way.'); } this.busy = false;
  }
  run(actions, abs) {
    const w = this.world, p = this.pl, fx_ = -Math.sin(p.yaw), fz = -Math.cos(p.yaw), F = Math.abs(fx_) > Math.abs(fz) ? [Math.sign(fx_), 0] : [0, Math.sign(fz) || 1], R = [-F[1], F[0]], turn = F[1] < 0 ? 0 : F[0] < 0 ? 1 : F[1] > 0 ? 2 : 3, S = w.sx, px = Math.floor(p.pos.x), pz = Math.floor(p.pos.z), set = new Map(), num = (v, d) => Number.isFinite(+v) ? Math.round(+v) : d;
    const prim = actions.filter(a => ['box', 'sphere', 'cylinder', 'line'].includes(a.op)); let gy; if (prim.length) { const ax = prim.reduce((s, a) => s + num(a.x, 0), 0) / prim.length, az = prim.reduce((s, a) => s + num(a.z, 12), 0) / prim.length; gy = siteLevel(w, Math.max(3, Math.min(S - 4, Math.round(px + F[0] * az + R[0] * ax))), Math.max(3, Math.min(S - 4, Math.round(pz + F[1] * az + R[1] * ax)))); }
    for (const a of actions) {
      if (a.op === 'undo') { this.undoLast(); continue; }
      if (a.op === 'sky' && Object.hasOwn(SKIES, a.value)) { this.spec.sky = a.value; setSky(this.scene, a.value, S * 1.5); this.dirty = true; continue; }
      if (a.op === 'weather') { this.spec.weather = ['rain', 'snow'].includes(a.value) ? a.value : 'clear'; this.dirty = true; continue; }
      if (a.op === 'gravity') { this.spec.gravity = Math.min(2, Math.max(.2, +a.value || 1)); p.g = 27 * this.spec.gravity; this.dirty = true; continue; }
      if (a.op === 'spawn') { for (let i = 0; i < Math.min(30, Math.max(1, num(a.count, 3))) && this.pets.length < 60; i++) { this.pet(String(a.kind), px + F[0] * 6 + (Math.random() - .5) * 10, pz + F[1] * 6 + (Math.random() - .5) * 10); this.spec.pets.push(String(a.kind)); } this.dirty = true; continue; }
      if (a.op === 'coins') { for (let i = 0; i < Math.min(60, Math.max(1, num(a.count, 10))) && this.coins.length < 120; i++) { const x = Math.max(2, Math.min(S - 3, px + (Math.random() - .5) * 44)) | 0, z = Math.max(2, Math.min(S - 3, pz + (Math.random() - .5) * 44)) | 0, y = w.top(x, z); if (y < 1) continue; this.coin(x + .5, y + .7, z + .5); this.spec.coins.push([x + .5, y + .7, z + .5]); } this.dirty = true; continue; }
      const isB = a.op === 'build', known = isB || prim.includes(a); if (!known) continue; let x, z; const r = spacing(a);
      if (abs || prim.includes(a)) { x = px + F[0] * num(a.z, 14) + R[0] * num(a.x, 0); z = pz + F[1] * num(a.z, 14) + R[1] * num(a.x, 0); }
      else { // find free ground: straight ahead first, then fan out
        const base = { back: Math.PI, left: -Math.PI / 2, right: Math.PI / 2 }[a.dir] || 0, fa = Math.atan2(F[0], F[1]); let best = null; search: for (let d = r + 5; d < S; d += 3) for (const o of [0, .35, -.35, .7, -.7, 1.05, -1.05, 1.4, -1.4, 2, -2, 2.6, -2.6]) { const q = fa - base - o, i = Math.round(px + Math.sin(q) * d), k = Math.round(pz + Math.cos(q) * d); if (i < r + 1 || k < r + 1 || i > S - r - 2 || k > S - r - 2) continue; if (this.sites.some(s => Math.hypot(s.x - i, s.z - k) < s.r + r)) continue; if (this.spec.terrain === 'sky' && !w.top(i, k)) continue; best = [i, k]; break search; }
        [x, z] = best || [Math.max(r + 1, Math.min(S - r - 2, px + F[0] * (r + 6))), Math.max(r + 1, Math.min(S - r - 2, pz + F[1] * (r + 6)))];
      }
      x = Math.max(1, Math.min(S - 2, x)); z = Math.max(1, Math.min(S - 2, z)); if (isB) this.sites.push({ x, z, r: r * .85 }); if (this.sites.length > 80) this.sites.shift();
      const q = { ...a, turn: (turn + num(a.turn, 0)) & 3 }; if (!isB) q.worldY = gy; if (a.op === 'line') { q.z = -a.z; q.z2 = -a.z2; } for (const c of compile(q, w, x, z)) { const k = w.i(c[0], c[1], c[2]); set.delete(k); set.set(k, c); } if (set.size > 160000) break;
    }
    const list = [...set.values()].filter(c => w.get(c[0], c[1], c[2]) !== c[3]).sort((a, b) => a[1] - b[1]); if (list.length) { stat('asks'); gain(15); this.queue.push({ list, i: 0, rate: Math.max(3, Math.ceil(list.length / 330)), old: [] }); sfx('zap'); }
  }
  undoLast() { if (this.queue.length) { ui.toast('Wait for Bit to finish first'); return; } const u = this.undo.pop(); if (!u) { ui.toast('Nothing to undo'); return; } for (let i = u.length - 1; i >= 0; i--) this.world.set(...u[i]); this.dirty = true; sfx('break'); }
  edit(x, y, z, id) { const w = this.world, o = w.get(x, y, z); if (y < 1 || !w.set(x, y, z, id)) return false; this.undo.push([[x, y, z, o]]); if (this.undo.length > 60) this.undo.shift(); this.dirty = true; return true; }
  act(ray, put) {
    const hit = this.world.ray(ray.origin, ray.direction, input.touch || !input.locked ? 40 : 9, id => !BLOCKS[id].liquid || put === 'over'); if (!hit) return; const p = this.pl.pos;
    if (put) { const { px, py, pz } = hit, id = this.hot[this.sel]; if (!BLOCKS[id].liquid && px + 1 > p.x - .32 && px < p.x + .32 && pz + 1 > p.z - .32 && pz < p.z + .32 && py + 1 > p.y && py < p.y + 1.7) return; if (this.edit(px, py, pz, id)) { sfx('place'); stat('blocks'); fx.burst(px + .5, py + .5, pz + .5, BLOCKS[id].color, 4, { v: 2, up: 2, s: .1 }); } }
    else { const id = hit.id; if (this.edit(hit.x, hit.y, hit.z, 0)) { sfx('break'); debris.shatter(hit.x + .5, hit.y + .5, hit.z + .5, 1, 1, 1, BLOCKS[id].top ?? BLOCKS[id].color, guess(BLOCKS[id].color), 6, 0, 0, 3); } }
  }
  pet(k, x = this.spec.size / 2 + (Math.random() - .5) * 24, z = this.spec.size / 2 + (Math.random() - .5) * 24) { const S = this.spec.size; x = Math.max(2, Math.min(S - 3, x)); z = Math.max(2, Math.min(S - 3, z)); const a = new Animal(k), y = this.world.top(x, z); if (!y) return; a.group.position.set(x, y, z); this.scene.add(a.group); this.pets.push({ a, d: Math.random() * 6, t: 0, go: 0, f: 0 }); }
  coin(x, y, z) { const m = prop([[.5, .5, .12, 0, 0, 0, 0xffc933], [.24, .24, .14, 0, 0, 0, 0xfff0a0]], 1); m.position.set(x, y, z); this.scene.add(m); this.coins.push(m); }
  store(quiet) { const s = this.spec; s.edits = diff(this.world.data, this.base); const i = save.worlds.findIndex(q => q.id === s.id); if (i >= 0) save.worlds[i] = s; else save.worlds.unshift(s); this.dirty = false; const ok = persist(); if (!quiet || !ok) ui.toast(ok ? 'World saved in this browser' : 'This browser is not letting me save. Use Share to keep a copy.'); }
  async share() {
    this.store(true); let code; try { code = await toCode(this.spec); } catch { ui.toast('This browser can\'t make share codes.'); return; } const hosted = /claude/.test(location.hostname) || !!globalThis.claude, link = location.origin + location.pathname + '#w=' + code, useLink = !hosted && link.length < 30000, val = useLink ? link : code; const t = h('textarea', { value: val, rows: 4, readOnly: true, onclick: () => t.select() });
    const copy = async () => { try { await navigator.clipboard.writeText(val); ui.toast('Copied'); } catch { t.focus(); t.select(); ui.toast('Press and hold to copy the selected text'); } return false; }; ui.panel('Share this world', [h('p', { textContent: useLink ? 'Anyone who opens this link gets their own copy of your world.' : 'Send this code to a friend. They paste it under Create new world, then Open a world code.' }), t], [['Copy', copy, 'go'], ...(navigator.share && useLink ? [['Share…', () => { navigator.share({ title: this.spec.name, url: link }).catch(() => { }); return false; }, 'teal']] : [])]);
  }
  menu() { return [['Save world', () => this.store(), 'go'], ['Share world', () => { setTimeout(() => this.share(), 0); }, 'teal'], ['Undo last change', () => this.undoLast()]]; }
  update(dt) {
    const p = this.pl, w = this.world, cam = G.camera; this.cool -= dt; this.sync(dt);
    if (input.hit('fly')) { p.fly = !p.fly; if (p.fly) p.body.vel.y = 4; ui.toast(p.fly ? 'Flying. Jump goes up, Down goes down.' : 'Walking'); } if (input.hit('cam')) p.first = !p.first; if (input.hit('mode')) { this.setMode(this.mode === 'build' ? 'break' : 'build'); } if (input.hit('chat')) this.toggle(); if (input.hit('blocks')) { this.palette(); return; }
    if (input.slot != null && input.slot < this.hot.length) { this.sel = input.slot; this.hotbar(); } if (input.wheel) { this.sel = (this.sel + input.wheel + 80) % this.hot.length; this.hotbar(); }
    const v = p.pos, S = w.sx; p.update(dt); v.x = Math.max(.4, Math.min(S - .4, v.x)); v.z = Math.max(.4, Math.min(S - .4, v.z)); if (v.y < -12) { const c = S >> 1; p.tp(c + .5, w.top(c, c) + 1, c + .5); } if (w.at(v.x, v.y + .3, v.z) === B.lava && !p.fly) { p.body.vel.y = 13; p.pop = true; sfx('hurt'); p.av.hit(0xff4438); }
    cam.updateMatrixWorld(); this.rc ||= new THREE.Raycaster(); const aim = p.first; this.cross.hidden = !input.locked; let hit = null;
    if (input.locked) { this.rc.setFromCamera({ x: 0, y: 0 }, cam); if (!aim) this.rc.ray.origin.addScaledVector(this.rc.ray.direction, p.cd); hit = w.ray(this.rc.ray.origin, this.rc.ray.direction, 9, i => !BLOCKS[i].liquid); for (const [a, put] of [['attack', false], ['heavy', true]]) if (input.hit(a) || (input.down(a) && this.cool <= 0)) { this.act(this.rc.ray, put); this.cool = .2; } }
    for (const t of input.taps) { this.rc.setFromCamera({ x: t.x / innerWidth * 2 - 1, y: 1 - t.y / innerHeight * 2 }, cam); if (!aim) this.rc.ray.origin.addScaledVector(this.rc.ray.direction, p.cd * .8); this.act(this.rc.ray, input.touch ? this.mode === 'build' : t.b === 2); }
    this.box.visible = !!hit; if (hit) this.box.position.set(hit.x + .5, hit.y + .5, hit.z + .5);
    // Bit flies to each block as it places it
    const q = this.queue[0], tgt = this.tv ||= new THREE.Vector3(); let busy = false;
    if (q) { busy = true; let c; for (let n = 0; n < q.rate && q.i < q.list.length; n++) { c = q.list[q.i++]; q.old.push([c[0], c[1], c[2], w.get(c[0], c[1], c[2])]); w.set(...c); } if (c) { tgt.set(c[0] + .5, c[1] + 2.4, c[2] + .5); if (Math.random() < .5) fx.burst(c[0] + .5, c[1] + .6, c[2] + .5, BLOCKS[c[3]]?.color ?? 0xffffff, 3, { v: 2, up: 3, s: .16 }); if (Math.random() < dt * 14) sfx('place'); } if (p.body.hit(w, v.x, v.y, v.z)) { v.y += 1; } if (q.i >= q.list.length) { this.undo.push(q.old); this.queue.shift(); this.dirty = true; sfx('win'); this.bit.play('cheer', 1.4); if (this.dirty) this.store(true); } }
    else tgt.set(v.x + Math.cos(p.yaw) * 2.6 - Math.sin(p.yaw) * 5.5, v.y + 1.7 + Math.sin(G.time * 2) * .15, v.z - Math.sin(p.yaw) * 2.6 - Math.cos(p.yaw) * 5.5);
    const dx = tgt.x - this.bp.x, dz = tgt.z - this.bp.z; this.bp.lerp(tgt, 1 - Math.exp(-(busy ? 9 : 4) * dt)); this.bf = angle(this.bf || 0, Math.hypot(dx, dz) > .6 ? Math.atan2(dx, dz) : Math.atan2(v.x - this.bp.x, v.z - this.bp.z), 1 - Math.exp(-8 * dt)); this.bit.group.rotation.y = this.bf; this.bit.update(dt, { fly: true }); if (Math.random() < dt * 12) fx.burst(this.bp.x, this.bp.y + .1, this.bp.z, 0x5df0e0, 1, { v: .5, up: -.5, s: .09, l: .4, g: 3 });
    for (const a of this.pets) { a.t -= dt; if (a.t <= 0) { a.t = 1 + Math.random() * 4; a.go = Math.random() < .6 ? 1 : 0; a.d += (Math.random() - .5) * 3; } const g = a.a.group.position; if (a.go) { const nx = g.x + Math.sin(a.d) * dt * 1.5, nz = g.z + Math.cos(a.d) * dt * 1.5, y = w.solid(nx | 0, Math.floor(g.y), nz | 0) ? (w.solid(nx | 0, Math.floor(g.y) + 1, nz | 0) ? null : Math.floor(g.y) + 1) : g.y; if (y == null || nx < 1 || nz < 1 || nx > S - 1 || nz > S - 1 || (!w.solid(nx | 0, Math.floor(y) - 1, nz | 0) && !w.solid(nx | 0, Math.floor(y) - 2, nz | 0))) a.d += 2; else { g.x = nx; g.z = nz; g.y = y; } } if (!w.solid(g.x | 0, Math.ceil(g.y) - 1, g.z | 0) && g.y > 1) g.y = Math.max(g.y - 7 * dt, 1); else g.y = Math.ceil(g.y - .01); a.a.group.rotation.y = angle(a.a.group.rotation.y, a.d, .1); a.a.update(dt, { speed: a.go * 1.5 }); }
    for (let i = this.coins.length - 1; i >= 0; i--) { const m = this.coins[i]; m.rotation.y += dt * 3; if (Math.hypot(m.position.x - v.x, m.position.z - v.z) < 1.1 && Math.abs(m.position.y - v.y - .8) < 1.6) { this.scene.remove(m); this.coins.splice(i, 1); this.got++; save.bits++; sfx('coin'); fx.burst(m.position.x, m.position.y, m.position.z, 0xffd84a, 8); if (!this.coins.length) { ui.banner('All coins found!'); sfx('win'); } } }
    const wx = this.spec.weather; if (wx !== 'clear') for (let i = 0; i < 4; i++) fx.burst(cam.position.x + (Math.random() - .5) * 26, cam.position.y + 8, cam.position.z + (Math.random() - .5) * 26, wx === 'snow' ? 0xffffff : 0x9fd8f5, 1, wx === 'snow' ? { v: 1.2, up: -1, s: .13, l: 2.4, g: 2 } : { v: .1, up: -16, s: .09, l: .9, g: 30 });
    ui.hud({ left: this.spec.name + (this.coins.length ? `\nCoins ${this.got}/${this.got + this.coins.length}` : ''), right: q ? `Bit is building ${Math.round(q.i / q.list.length * 100)}%` : '' });
  }
  exit() { if (this.dirty) this.store(true); }
}
register('create', () => new Creator());
