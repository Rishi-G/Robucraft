import * as THREE from 'three';
import { G, textures, initEngine, go, tick, render, setQuality, setSky, fx, shake } from './core/engine.js';
import { ui, h } from './core/ui.js';
import { input } from './core/input.js';
import { save, persist } from './core/save.js';
import { sfx, music, engine } from './core/audio.js';
import { Avatar, LOOKS } from './core/avatar.js';
import { openGame } from './worlds/hub.js';
import { WORLDS } from './worlds/warp.js';
import { CHAPTERS } from './worlds/story.js';
import './worlds/racing.js'; import './worlds/bike.js'; import './worlds/obby.js'; import './worlds/temple.js';
import { TERRAINS, SIZES, newSpec, fromCode } from './worlds/creator.js';
import { localPlan } from './ai/agent.js';

// Little scenes for the game cards, drawn as SVG
const sq = (x, y, w, hh, f) => `<rect x="${x}" y="${y}" width="${w}" height="${hh}" fill="${f}"/>`;
const svg = (bg, s, w = 220) => { const t = document.createElement('template'); t.innerHTML = `<svg viewBox="0 0 ${w} 104" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${sq(0, 0, w, 104, bg)}${s}</svg>`; return t.content.firstChild; };
const ART = {
  warp: () => svg('#1f8df5', sq(0, 0, 440, 40, '#1f8df5') + sq(0, 40, 440, 24, '#7fe0ff') + sq(0, 84, 440, 20, '#18cfe0') + [['#ff5fa8', '#ffe066', 46], ['#ff8a1f', '#ff2f7d', 128], ['#7be02e', '#7a4ff0', 220], ['#23e0ff', '#ff3df0', 312], ['#ffffff', '#3f7dff', 394]].map(([a, b, x]) => `<circle cx="${x}" cy="46" r="33" fill="#fff6e0"/><circle cx="${x}" cy="46" r="27" fill="${a}"/><path d="M${x} 46m-27 0a27 27 0 0 1 27-27 20 20 0 0 1 0 40 13 13 0 0 1 0-26 7 7 0 0 1 0 13 19 19 0 0 0-14-6 21 21 0 0 0 13 32A27 27 0 0 1 ${x - 27} 46z" fill="${b}"/>`).join('') + sq(0, 84, 440, 8, '#ffa3cf') + sq(0, 92, 440, 12, '#e59a4e') + sq(80, 68, 16, 16, '#ffa53d') + sq(80, 74, 16, 4, '#ff6f3d') + sq(346, 68, 16, 16, '#a86bff') + sq(352, 68, 4, 16, '#ffd23f') + sq(166, 60, 20, 17, '#fff6e0') + sq(169, 64, 14, 8, '#2a2160') + sq(172, 66, 3, 4, '#ffe07a') + sq(178, 66, 3, 4, '#ffe07a') + sq(169, 77, 14, 7, '#23c9ff'), 440),
  story: () => svg('#4b3f8f', sq(0, 50, 440, 54, '#d9552b') + sq(180, 22, 80, 80, '#ffd05c') + sq(192, 14, 56, 96, '#ffd05c') + sq(0, 62, 110, 42, '#262052') + sq(24, 40, 52, 30, '#262052') + sq(330, 56, 110, 48, '#262052') + sq(360, 32, 44, 30, '#262052') + sq(110, 84, 220, 20, '#171336') + sq(206, 52, 26, 22, '#ff9331') + sq(209, 36, 20, 18, '#9c6544') + sq(213, 30, 12, 7, '#1d1720') + sq(207, 74, 10, 14, '#2d2f63') + sq(221, 74, 10, 14, '#2d2f63') + sq(240, 26, 4, 60, '#c8f6ff') + sq(233, 24, 18, 4, '#ffc933') + sq(233, 14, 4, 12, '#c8f6ff') + sq(247, 14, 4, 12, '#c8f6ff') + sq(240, 8, 4, 18, '#c8f6ff'), 440),
  race: () => svg('#ffb27a', sq(0, 46, 220, 60, '#6fae68') + sq(0, 60, 220, 34, '#3b3a52') + sq(0, 56, 220, 5, '#fafafa') + [0, 2, 4, 6, 8, 10].map(i => sq(i * 20, 56, 20, 5, '#e04848')).join('') + sq(70, 62, 70, 16, '#ff9a2e') + sq(88, 50, 28, 14, '#26262e') + sq(94, 38, 16, 16, '#fafafa') + sq(66, 52, 6, 14, '#ff9a2e') + sq(76, 74, 14, 12, '#171336') + sq(120, 74, 14, 12, '#171336') + sq(20, 66, 34, 4, '#ffd05c') + sq(8, 74, 44, 4, '#ffd05c')),
  bike: () => svg('#0b1033', sq(20, 26, 26, 60, '#1d2348') + sq(60, 40, 22, 50, '#262f63') + sq(160, 20, 30, 70, '#1d2348') + [30, 42, 54].map(y => sq(24, y, 18, 3, '#ff8fc0') + sq(164, y - 4, 22, 3, '#5df0e0')).join('') + sq(0, 78, 220, 26, '#23233a') + [0, 1, 2, 3].map(i => sq(i * 60 + 8, 90, 30, 3, '#ffd84a')).join('') + sq(84, 60, 44, 10, '#ff9a2e') + sq(98, 40, 14, 20, '#e04848') + sq(98, 28, 16, 14, '#fafafa') + sq(78, 66, 18, 18, '#5df0e0') + sq(118, 66, 18, 18, '#5df0e0') + sq(40, 62, 32, 4, '#5df0e0')),
  temple: () => svg('#3f9db0', sq(0, 74, 220, 30, '#2f7d3c') + [0, 1, 2, 3].map(i => sq(50 + i * 14, 74 - i * 14, 120 - i * 28, 16, i % 2 ? '#c7ba98' : '#e4e0d8')).join('') + sq(100, 56, 20, 34, '#171336') + sq(102, 12, 16, 20, '#ffc933') + sq(16, 40, 8, 40, '#7a5236') + sq(2, 28, 36, 16, '#4fa354') + sq(192, 36, 8, 40, '#7a5236') + sq(178, 24, 36, 16, '#4fa354')),
  obby: () => svg('#a58cf5', sq(14, 78, 46, 10, '#ff5a52') + sq(74, 62, 40, 10, '#ffd84a') + sq(128, 46, 36, 10, '#1fc7b6') + sq(172, 30, 36, 10, '#ff8fc0') + sq(86, 34, 16, 16, '#19b8a8') + sq(88, 22, 12, 12, '#f2c79b') + sq(84, 50, 6, 8, '#34406b') + sq(98, 48, 6, 8, '#34406b') + sq(20, 18, 40, 10, '#fff') + sq(30, 12, 20, 8, '#fff')),
  create: () => svg('#3f8fe8', sq(0, 80, 220, 24, '#74c365') + sq(0, 88, 220, 16, '#8a6242') + sq(60, 40, 14, 42, '#8f95a3') + sq(120, 40, 14, 42, '#8f95a3') + sq(74, 54, 46, 28, '#e4e0d8') + sq(90, 66, 14, 16, '#171336') + sq(58, 32, 18, 8, '#8d5be0') + sq(118, 32, 18, 8, '#8d5be0') + sq(166, 26, 20, 14, '#c4ccd8') + sq(170, 30, 4, 5, '#1fc7b6') + sq(178, 30, 4, 5, '#1fc7b6') + sq(168, 42, 16, 14, '#8f9bb0') + sq(150, 48, 14, 5, '#ffd05c')),
};
const INFO = {
  warp: ['Warp Run', 'Five colour worlds. Smash crates, hover, spin, and bring the lost bots home.'],
  story: ['Rudra and the Broken Sun', 'A guardian, a firefly and a trident that always comes back. Three realms, three giants.'],
  create: ['Create new world', 'Build by hand, or tell Bit the AI agent what you want.'],
  race: ['Turbo Circuit', 'Drift, boost and shove through three laps against five rivals.'], bike: ['Highway Rider', 'Weave through traffic, hit the ramps, chain near misses.'],
  temple: ['The Lost Temple', 'Climb, solve and outrun the boulder to reach the Sun Idol.'], obby: ['Sky Obby', 'Ten checkpoints of moving, vanishing, spinning trouble.'],
};
const small = t => h('p', { className: 'small', textContent: t });
function open(id) {
  if (id === 'create') return createPanel(); if (id === 'warp') return ui.panel('Warp Run', [ART.warp(), h('p', { textContent: INFO.warp[1] })], WORLDS.map((w, i) => { const r = (save.warp || {})[i] || {}; return [w.name + (r.done ? (r.gem ? ' (gem)' : ' (cleared)') : ''), () => { go('warp', { world: i, title: w.name }); }, r.done ? '' : 'go']; })); const [t, d] = INFO[id], b = save.best;
  if (id === 'story') { const n = Math.min(save.chapter, 2); return ui.panel(t, [ART.story(), h('p', { textContent: d }), small(save.chapter > 2 ? 'Story finished. Replay any chapter.' : 'Finish a chapter to unlock the next one.')], CHAPTERS.map((c, i) => [`${i + 1}. ${c.name}`, () => { if (i > save.chapter) { ui.toast('Finish the chapter before it first'); return false; } go('story', { chapter: i, title: c.name }); }, i === n ? 'go' : ''])); }
  if (id === 'race') return ui.panel(t, [ART.race(), h('p', { textContent: d }), small([['Sunset Bay', b.race0], ['Frost Ring', b.race1]].map(([n, v]) => `${n}: ${v ? 'best ' + v + 's' : 'no time yet'}`).join('. '))], [['Sunset Bay', () => { go('race', { track: 0, title: 'Sunset Bay' }); }, 'go'], ['Frost Ring', () => { go('race', { track: 1, title: 'Frost Ring' }); }, 'teal']]);
  const v = b[id]; ui.panel(t, [ART[id](), h('p', { textContent: d }), small(v == null ? 'No record yet.' : id === 'bike' ? `Best score ${v}` : `Best time ${v}s`)], [['Play', () => { go(id, { title: t }); }, 'go']]);
}
openGame.fn = open;
function games() {
  const m = ui.panel('Pick a game', [h('div', { className: 'cards' }, ...Object.entries(INFO).map(([id, [t, d]]) => h('button', { className: 'card ' + id, onclick: () => { sfx('click'); open(id); } }, ART[id](), h('div', {}, h('h3', { textContent: t }), h('p', { textContent: d })))))], [], { wide: true }); return m;
}
function seg(opts, val, set) { const e = h('div', { className: 'seg' }, ...Object.entries(opts).map(([k, t]) => { const b = h('button', { textContent: t, type: 'button', onclick: () => { for (const c of e.children) c.setAttribute('aria-pressed', c === b); set(k); sfx('click'); } }); b.setAttribute('aria-pressed', String(k) === String(val)); return b; })); return e; }
function createPanel() {
  const o = { terrain: 'hills', size: 96, sky: 'day' }, name = h('input', { placeholder: 'My world', maxLength: 40 }), wish = h('textarea', { rows: 3, maxLength: 600, placeholder: 'A castle by a lake with 5 houses and sheep. या हिंदी में: एक बड़ा मंदिर और बगीचा बनाओ' });
  const kids = [h('label', {}, 'World name', name), h('div', {}, 'Land', seg(TERRAINS, o.terrain, v => o.terrain = v)), h('div', { className: 'two' }, h('div', {}, 'Size', seg(SIZES, o.size, v => o.size = +v)), h('div', {}, 'Sky', seg({ day: 'Day', sunset: 'Sunset', night: 'Night' }, o.sky, v => o.sky = v))), h('label', {}, 'What should Bit build first? (optional)', wish)];
  if (save.worlds.length) kids.push(h('div', {}, 'Your worlds', ...save.worlds.slice(0, 20).map(w => { const r = h('div', { className: 'row', style: 'margin-top:8px' }, h('label', { textContent: w.name }), h('button', { className: 'btn teal', style: 'flex:0 1 100px', textContent: 'Open', onclick: () => { go('create', { spec: w, title: w.name }); } }), h('button', { className: 'btn', style: 'flex:0 1 100px', textContent: 'Delete', onclick: e => { const b = e.target; if (b.dataset.s) { save.worlds = save.worlds.filter(q => q !== w); persist(); r.remove(); } else { b.dataset.s = 1; b.textContent = 'Sure?'; } } })); return r; })));
  ui.panel('Create new world', kids, [['Create world', () => { const sky = localPlan(wish.value).actions.find(a => a.op === 'sky')?.value || o.sky; go('create', { spec: newSpec({ ...o, sky, name: name.value.trim() || 'My world' }), prompt: wish.value.trim(), title: name.value.trim() || 'My world' }); }, 'go'], ['Open a world code', () => { setTimeout(codePanel, 0); }]], { wide: true });
}
function codePanel() { const t = h('textarea', { rows: 5, placeholder: 'Paste a share link or world code' }); ui.panel('Open a world code', [t], [['Open', () => { fromCode(t.value).then(s => { ui.closeAll(); go('create', { spec: s, title: s.name }); }).catch(() => ui.toast('That code doesn\'t look right. Copy the whole thing and try again.')); return false; }, 'go']]); }

// Outfit pictures are rendered once with the game's own renderer
const pics = {}; function pic(k) {
  if (pics[k]) return pics[k]; const n = 160, rt = new THREE.WebGLRenderTarget(n, n, { samples: 4 }), s = new THREE.Scene(), a = new Avatar(k), cam = new THREE.PerspectiveCamera(28, 1, .1, 20), l = new THREE.DirectionalLight(0xffffff, 2.4); l.position.set(1, 2, 3); s.add(a.group, l, new THREE.AmbientLight(0xffffff, 1.6)); s.environment = G.mode?.scene?.environment || null; a.shadow.visible = false; a.group.rotation.y = .5; cam.position.set(0, 1.5, 5); cam.lookAt(0, 1.05, 0); a.update(.01, { wave: k === 'rookie' });
  const r = G.renderer, buf = new Uint8Array(n * n * 4), ca = r.getClearAlpha(); r.setClearAlpha(0); r.setRenderTarget(rt); r.clear(); r.render(s, cam); r.readRenderTargetPixels(rt, 0, 0, n, n, buf); r.setRenderTarget(null); r.setClearAlpha(ca); rt.dispose(); const c = h('canvas', { width: n, height: n }), x = c.getContext('2d'), d = x.createImageData(n, n); for (let y = 0; y < n; y++) for (let i = 0; i < n; i++) { const p = ((n - 1 - y) * n + i) * 4, q = (y * n + i) * 4; for (let j = 0; j < 3; j++) d.data[q + j] = 255 * (buf[p + j] / 255) ** (1 / 2.2); d.data[q + 3] = buf[p + 3]; } x.putImageData(d, 0, 0); return pics[k] = c.toDataURL();
}
const PRICE = { rookie: 0, rudra: 0, explorer: 150, racer: 150, ninja: 250, robot: 300, astronaut: 400, dino: 500, royal: 900 }, NAME = { rookie: 'Rookie', rudra: 'Rudra', explorer: 'Explorer', racer: 'Racer', ninja: 'Ninja', robot: 'Robot', astronaut: 'Astronaut', dino: 'Dino', royal: 'Royal' };
function wardrobe() {
  const grid = h('div', { className: 'looks' }), draw = () => grid.replaceChildren(...Object.keys(PRICE).map(k => { const own = save.owned.includes(k), b = h('button', { onclick: () => { if (!own) { if (save.bits < PRICE[k]) { ui.toast(`You need ${PRICE[k] - save.bits} more bits`); return; } save.bits -= PRICE[k]; save.owned.push(k); sfx('win'); } save.look = k; persist(); sfx('click'); const p = G.mode?.pl; if (G.mode?.name === 'hub' && p) { G.mode.scene.remove(p.av.group); p.av = new Avatar(k); G.mode.scene.add(p.av.group); if (G.mode.title) p.av.group.visible = false; } draw(); bits.textContent = `You have ${save.bits} bits. Every game pays out more.`; } }, h('img', { src: pic(k), alt: '' }), h('span', { textContent: `${NAME[k]}${own ? '' : ` ${PRICE[k]} bits`}` })); b.setAttribute('aria-pressed', save.look === k); return b; })), bits = small(`You have ${save.bits} bits. Every game pays out more.`); draw(); ui.panel('Wardrobe', [bits, grid], [], { wide: true });
}
function settings() {
  ui.panel('Settings', [h('div', {}, 'Graphics', seg({ auto: 'Auto', low: 'Low', medium: 'Medium', high: 'High' }, save.quality, v => { save.quality = v; setQuality(); persist(); })), h('div', { className: 'two' }, h('div', {}, 'Sound', seg({ 1: 'On', 0: 'Off' }, +save.sound, v => { save.sound = v === '1'; if (!save.sound) engine(null); persist(); })), h('div', {}, 'Music', seg({ 1: 'On', 0: 'Off' }, +save.music, v => { save.music = v === '1'; persist(); }))), h('label', {}, 'Look speed', h('input', { type: 'range', min: .4, max: 2, step: .1, value: save.sens, oninput: e => { save.sens = +e.target.value; persist(); } })),
    small('Keyboard: WASD move, Space jump, Shift dodge, J strike or spin, K heavy, Q throw, R rage, F fly, C camera, Enter chat, P or Esc menu. Gamepads work too.'), small('Robucraft is an independent fan-made project. It is not affiliated with, endorsed by or connected to Roblox Corporation, Mojang or Microsoft.')]);
}
ui.pause = () => {
  if (ui.modal || !G.mode) return; if (G.mode.title) return; G.paused = true; engine(null); const extra = ui.onPause?.() || [], n = G.mode.name, dlg = document.getElementById('dialog'); if (!dlg.hidden) { G.paused = false; return; }
  ui.panel('Paused', [], [['Keep playing', () => { }, 'go'], ...extra, ...(n !== 'hub' ? [['Back to the hub', () => { go('hub', { from: n === 'warp' ? 'w' + G.mode.n : n }); }]] : []), ['All games', () => { setTimeout(games, 0); }], ['Wardrobe', () => { setTimeout(wardrobe, 0); }], ['Settings', () => { setTimeout(settings, 0); }]]);
};
ui.unpause = () => { G.paused = false; };
document.getElementById('pausebtn').onclick = e => { e.currentTarget.blur(); sfx('click'); if (ui.modal) ui.modal.shut?.(); else ui.pause(); };
document.addEventListener('visibilitychange', () => { if (document.hidden) { persist(); if (G.mode && !['hub', 'create'].includes(G.mode.name) && !ui.modal) ui.pause(); } });

function title() {
  const t = h('div', { id: 'title' }, h('h1', { textContent: 'Robucraft' }), h('p', { textContent: 'Eleven portals. One very bouncy universe.' }), h('div', { className: 'row' }, h('button', { className: 'btn go', textContent: 'Play', onclick: () => { t.remove(); document.body.classList.remove('titled'); music('hub'); sfx('win'); G.mode.start?.(); if (!save.seenHub) { save.seenHub = true; persist(); } } }), h('button', { className: 'btn', textContent: 'All games', onclick: () => { sfx('click'); games(); } }), h('button', { className: 'btn teal', textContent: 'Create world', onclick: () => { sfx('click'); createPanel(); } }))); document.getElementById('extra').append(t); document.body.classList.add('titled');
}
async function boot() {
  if (input.touch) document.body.classList.add('touch');
  try { initEngine(); } catch (e) { console.error(e); document.getElementById('fadetitle').textContent = 'Robucraft'; document.querySelector('#fade span').textContent = 'This device or browser has WebGL turned off, so the 3D game can\'t start.'; return; }
  await textures();
  const m = location.hash.match(/^#w=(.+)/s); if (m) { try { const s = await fromCode(m[1]); history.replaceState(null, '', location.pathname + location.search); await go('create', { spec: s, title: s.name }); return; } catch { history.replaceState(null, '', location.pathname + location.search); setTimeout(() => ui.toast('That world link is incomplete, so here is the hub.'), 900); } }
  await go('hub', { title: true }); if (G.mode?.title) title();
}
// Small handle used by the automated tests
globalThis.RC = { G, go, tick, render, ui, input, save, open, games, createPanel, wardrobe };
boot();
