import * as THREE from 'three';
import { G, hooks, textures, initEngine, go, tick, render, setQuality, setSky, fx, shake } from './core/engine.js';
import { post } from './core/post.js';
import { ui, h } from './core/ui.js';
import { input } from './core/input.js';
import { save, persist } from './core/save.js';
import { sfx, music, engine } from './core/audio.js';
import { Avatar, LOOKS, loadBodies } from './core/avatar.js';
import { openGame } from './worlds/hub.js';
import * as dash from './dash.js';
import { WORLDS } from './worlds/warp.js';
import { relic } from './worlds/relics.js';
import { CHAPTERS } from './worlds/story.js';
import './worlds/racing.js'; import { ERAS } from './worlds/eras.js'; import { rideFor } from './worlds/yatra.js'; import { RACES } from './worlds/grandprix.js'; import { net } from './core/net.js'; import { friendsPanel, invited } from './core/friends.js'; import './worlds/bike.js'; import './worlds/neon.js'; import './worlds/obby.js'; import './worlds/temple.js';
import { TERRAINS, SIZES, newSpec, fromCode, toCode } from './worlds/creator.js';
import { localPlan } from './ai/agent.js';

const thumb = n => h('img', { className: 'pthumb', src: `assets/thumb/${n}.jpg`, alt: '' }), ART = { warp: () => thumb('w0'), story: () => thumb('s' + Math.min(2, save.chapter)), race: () => thumb('r0'), bike: () => thumb('bike'), neon: () => thumb('neon'), temple: () => thumb('temple'), obby: () => thumb('obby') };
const INFO = {
  warp: ['Warp Run', 'Five colour worlds. Smash crates, hover, spin, and bring the lost bots home.'],
  story: ['Rudra and the Broken Sun', 'A guardian, a firefly and a trident that always comes back. Three realms, three giants.'],
  create: ['Create new world', 'Build by hand, or tell Bit the AI agent what you want.'],
  race: ['Turbo Circuit', 'Drift, boost and shove through three laps against five rivals.'], neon: ['Neon Monsoon', 'A night courier in a rain-soaked city. Ten jobs: deliver, light the gates, and chase down Kabaad\'s scrap van.'], bike: ['Highway Rider', 'Weave through traffic, hit the ramps, chain near misses.'],
  temple: ['The Lost Temple', 'Climb, solve and outrun the boulder to reach the Sun Idol.'], obby: ['Sky Obby', 'Ten checkpoints of moving, vanishing, spinning trouble.'],
};
const small = t => h('p', { className: 'small', textContent: t });
function open(id) {
  if (/^y\d/.test(id)) { const i = +id.slice(1), E = ERAS[i], T = save.yatra?.[i]; return ui.panel(E.name, [thumb(id), h('p', { className: 'hin', textContent: E.hi }), h('p', { textContent: E.intro }), small(T?.done ? `Finished. Best time ${Math.floor(T.best / 60)} min ${T.best % 60} s. Postcards ${T.cards.length}/${E.cards.length}.` : T?.step ? `Continue from task ${T.step + 1} of ${E.q.length}.` : `${E.q.length} tasks and ${E.cards.length} postcards. Play alone or with friends in the same room.`)], [[T?.step ? 'Continue' : 'Travel there', () => { go('yatra', { era: i, title: E.year }); }, 'go']]); }
  if (id.startsWith('gp')) { const i = +id.slice(2), R = RACES[i], v = save.best[id], w = save.gp?.[id]; return ui.panel(R.name, [thumb(id), h('p', { textContent: R.line + '. Seven rivals, items to throw, and a track that changes every lap.' }), small(v ? `Best place ${w}. Best time ${Math.floor(v / 60)}:${(v % 60).toFixed(1).padStart(4, '0')}` : 'A full race takes about six minutes.')], [['Race', () => { go('league', { race: i, title: R.name }); }, 'go']]); }
  if (id === 'create') return createPanel(); if (id === 'warp') return ui.panel('Warp Run', [ART.warp(), h('p', { textContent: INFO.warp[1] })], WORLDS.map((w, i) => { const r = (save.warp || {})[i] || {}; return [w.name + (r.done ? (r.gem ? ' (gem)' : ' (cleared)') : ''), () => { go('warp', { world: i, title: w.name }); }, r.done ? '' : 'go']; })); const [t, d] = INFO[id], b = save.best;
  if (id === 'story') { const n = Math.min(save.chapter, 2); return ui.panel(t, [ART.story(), h('p', { textContent: d }), small(save.chapter > 2 ? 'Story finished. Replay any chapter.' : 'Finish a chapter to unlock the next one.')], CHAPTERS.map((c, i) => [`${i + 1}. ${c.name}`, () => { if (i > save.chapter) { ui.toast('Finish the chapter before it first'); return false; } go('story', { chapter: i, title: c.name }); }, i === n ? 'go' : ''])); }
  if (id === 'race') return ui.panel(t, [ART.race(), h('p', { textContent: d }), small([['Sunset Bay', b.race0], ['Frost Ring', b.race1]].map(([n, v]) => `${n}: ${v ? 'best ' + v + 's' : 'no time yet'}`).join('. '))], [['Sunset Bay', () => { go('race', { track: 0, title: 'Sunset Bay' }); }, 'go'], ['Frost Ring', () => { go('race', { track: 1, title: 'Frost Ring' }); }, 'teal']]);
  const v = b[id]; ui.panel(t, [ART[id](), h('p', { textContent: d }), small(v == null ? 'No record yet.' : id === 'bike' || id === 'neon' ? `Best ${id === 'neon' ? 'fare' : 'score'} ${v}` : `Best time ${v}s`)], [['Play', () => { go(id, { title: t }); }, 'go']]);
}
openGame.fn = open;
const DEP = { friends: () => friendsPanel(), create: () => createPanel(), wardrobe: () => wardrobe(true), settings: () => settings(true), pic: k => pic(k) };
const games = (t = 'home') => dash.open(DEP, t);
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
  if (pics[k]) return pics[k]; const R = k[0] === '#' ? relic(+k.slice(1)) : null; const n = 160, rt = new THREE.WebGLRenderTarget(n, n, { samples: 4 }), s = new THREE.Scene(), a = R ? { group: R, shadow: {}, update() { } } : new Avatar(k), cam = new THREE.PerspectiveCamera(28, 1, .1, 20), l = new THREE.DirectionalLight(0xffffff, 1.7); l.position.set(1, 2, 3); s.add(a.group, l, new THREE.AmbientLight(0xffffff, 1.1)); s.environment = G.mode?.scene?.environment || null; s.environmentIntensity = .5; a.shadow.visible = false; a.group.rotation.y = .5; cam.position.set(0, 1.5, 5); cam.lookAt(0, 1.05, 0); if (R) { cam.position.set(0, 1.5, 3.4); cam.lookAt(0, .56, 0); } a.update(.01, { wave: k === 'rookie' });
  const r = G.renderer, buf = new Uint8Array(n * n * 4), ca = r.getClearAlpha(); r.setClearAlpha(0); r.setRenderTarget(rt); r.clear(); r.render(s, cam); r.readRenderTargetPixels(rt, 0, 0, n, n, buf); r.setRenderTarget(null); r.setClearAlpha(ca); rt.dispose(); const c = h('canvas', { width: n, height: n }), x = c.getContext('2d'), d = x.createImageData(n, n); for (let y = 0; y < n; y++) for (let i = 0; i < n; i++) { const p = ((n - 1 - y) * n + i) * 4, q = (y * n + i) * 4; for (let j = 0; j < 3; j++) d.data[q + j] = 255 * (buf[p + j] / 255) ** (1 / 2.2); d.data[q + 3] = buf[p + 3]; } x.putImageData(d, 0, 0); return pics[k] = c.toDataURL();
}
const PRICE = { rookie: 0, rudra: 0, explorer: 150, racer: 150, ninja: 250, robot: 300, astronaut: 400, dino: 500, royal: 900, captain: 1200 }, NAME = { rookie: 'Rookie', rudra: 'Rudra', explorer: 'Explorer', racer: 'Racer', ninja: 'Ninja', robot: 'Robot', astronaut: 'Astronaut', dino: 'Dino', royal: 'Royal', captain: 'Captain' };
function wardrobe(bare) {
  const grid = h('div', { className: 'looks' }), draw = () => grid.replaceChildren(...Object.keys(PRICE).map(k => { const own = save.owned.includes(k), b = h('button', { onclick: () => { if (!own) { if (save.bits < PRICE[k]) { ui.toast(`You need ${PRICE[k] - save.bits} more bits`); return; } save.bits -= PRICE[k]; save.owned.push(k); sfx('win'); } save.look = k; persist(); sfx('click'); const p = G.mode?.pl; if (G.mode?.name === 'hub' && p) { G.mode.scene.remove(p.av.group); p.av = new Avatar(k); G.mode.scene.add(p.av.group); p.steps(); if (G.mode.cut) p.av.group.visible = false; } const pf = document.querySelector('.prof img'); if (pf) pf.src = pic(k); draw(); bits.textContent = `You have ${save.bits} bits. Every game pays out more.`; } }, h('img', { src: pic(k), alt: '' }), h('span', { textContent: `${NAME[k]}${own ? '' : ` ${PRICE[k]} bits`}` })); b.setAttribute('aria-pressed', save.look === k); return b; })), bits = small(`You have ${save.bits} bits. Every game pays out more.`); draw(); if (bare) return h('div', {}, bits, grid); ui.panel('Wardrobe', [bits, grid], [], { wide: true });
}
function settings(bare) {
  const kids = [h('div', {}, 'Graphics', seg({ auto: 'Auto', low: 'Low', medium: 'Medium', high: 'High' }, save.quality, v => { save.quality = v; setQuality(); persist(); })), h('div', {}, 'Light effects', h('div', { className: 'seg fxs' }, ...[['r', 'Reflections'], ['v', 'Light rays'], ['b', 'Bloom'], ['g', 'Colour grade']].map(([k, n]) => { const b = h('button', { textContent: n, onclick: () => { post.sw[k] = post.sw[k] ? 0 : 1; save.fxsw = { ...post.sw }; persist(); b.setAttribute('aria-pressed', !!post.sw[k]); sfx('click'); } }); b.setAttribute('aria-pressed', !!post.sw[k]); return b; }))), h('div', { className: 'two' }, h('div', {}, 'Sound', seg({ 1: 'On', 0: 'Off' }, +save.sound, v => { save.sound = v === '1'; if (!save.sound) engine(null); persist(); })), h('div', {}, 'Music', seg({ 1: 'On', 0: 'Off' }, +save.music, v => { save.music = v === '1'; persist(); }))), h('label', {}, 'Look speed', h('input', { type: 'range', min: .4, max: 2, step: .1, value: save.sens, oninput: e => { save.sens = +e.target.value; persist(); } })),
    small('Keyboard: WASD move, Space jump, Shift dodge, J strike or spin, K heavy, Q throw, R rage, F fly, C camera, Enter chat, P or Esc menu. Gamepads work too.'), small('Robucraft is an independent fan-made project. It is not affiliated with, endorsed by or connected to Roblox Corporation, Mojang or Microsoft.')]; if (bare) return kids; ui.panel('Settings', kids);
}
ui.pause = () => {
  if (ui.modal || !G.mode) return; if (dash.isOpen()) return; G.paused = true; engine(null); const extra = ui.onPause?.() || [], n = G.mode.name, dlg = document.getElementById('dialog'); if (!dlg.hidden) { G.paused = false; return; }
  ui.panel('Paused', [], [['Keep playing', () => { }, 'go'], ['Play with friends', () => { setTimeout(friendsPanel, 0); }, 'teal'], ...extra, ...(n !== 'hub' ? [['Back to town', () => { go('hub', { from: n === 'warp' ? 'w' + G.mode.n : n === 'league' ? 'gp' + G.mode.n : n === 'yatra' ? 'y' + G.mode.n : n }); }]] : []), ['Dashboard', () => { setTimeout(() => games(), 0); }, 'teal'], ['Avatar', () => { setTimeout(() => wardrobe(), 0); }], ['Settings', () => { setTimeout(() => settings(), 0); }]]);
};
ui.unpause = () => { if (dash.isOpen()) { input.enabled = false; return; } G.paused = false; };
document.getElementById('netchip').onclick = () => { if (!ui.modal) friendsPanel(); };
document.getElementById('pausebtn').onclick = e => { e.currentTarget.blur(); sfx('click'); if (ui.modal) ui.modal.shut?.(); else ui.pause(); };
document.addEventListener('visibilitychange', () => { if (document.hidden) { persist(); if (G.mode && !net.list().length && !['hub', 'create'].includes(G.mode.name) && !ui.modal) ui.pause(); } });

// Where each player is, and how to follow a friend there
hooks.placed = (n, q, m) => net.setPlace({ hub: 'hub', yatra: 'yatra:' + m.n, league: 'league:' + m.n, warp: 'warp:' + m.n, create: 'create:' + m.sid }[n] || 'solo:' + n);
hooks.placeName = (a, b) => a === 'yatra' ? ERAS[b]?.name : a === 'league' ? RACES[b]?.name : a === 'warp' ? WORLDS[b]?.name : a === 'create' ? 'Building a world' : INFO[b]?.[0] || 'Another game'; hooks.mount = k => rideFor(k);
hooks.visit = (a, b, p) => { const q = p.buf.at(-1); if (a === 'hub') go('hub', { at: q }); else if (a === 'yatra' && ERAS[b]) go('yatra', { era: +b, at: q, step: p.ye === +b ? p.ys : null, title: ERAS[b].name }); else if (a === 'league' && RACES[b]) go('league', { race: +b, title: RACES[b].name }); else if (a === 'warp' && WORLDS[b]) go('warp', { world: +b, title: WORLDS[b].name }); else if (a === 'create') { ui.toast(`Loading ${p.name}'s world`); p.code = []; net.send({ t: 'want' }, p); } else ui.toast(`${p.name} is in a one-player game. Say hello from here.`); };
net.on('m:want', async p => { const m = G.mode; if (m?.name !== 'create') return; m.store(true); try { const c = await toCode({ ...m.spec, sid: m.sid }), n = Math.ceil(c.length / 15000); if (n > 60) return; for (let i = 0; i < n; i++) net.send({ t: 'world', i, n, c: c.slice(i * 15000, i * 15000 + 15000), sid: m.sid }, p); } catch (e) { console.error(e); } });
net.on('m:world', async (p, m) => { const n = m.n | 0, i = m.i | 0; if (!p.code || n < 1 || n > 60 || i < 0 || i >= n || typeof m.c !== 'string' || typeof m.sid !== 'string') return; p.code[i] = m.c.slice(0, 15000); if (p.code.filter(Boolean).length < n) return; const c = p.code.join(''); p.code = null; try { const s = await fromCode(c); s.sid = m.sid.slice(0, 12); await go('create', { spec: s, title: s.name, at: p.buf.at(-1) }); } catch { ui.toast('That world did not arrive in one piece. Try Join again.'); } });
net.on('m:b', (p, m) => { if (G.mode?.name === 'create' && p.place === net.place) G.mode.apply(m.a); });
const roomOf = () => { const c = (location.hash.match(/^#room=([\w-]+)/) || [])[1]?.toUpperCase(); return c && net.valid(c) ? c : null; };
addEventListener('hashchange', () => { const c = roomOf(); if (c && c !== net.room) invited(c); });

async function boot() {
  if (input.touch) document.body.classList.add('touch');
  try { initEngine(); } catch (e) { console.error(e); document.getElementById('fadetitle').textContent = 'Robucraft'; document.querySelector('#fade span').textContent = 'This device or browser has WebGL turned off, so the 3D game can\'t start.'; return; }
  await Promise.all([textures(), loadBodies('assets/bodies.bin')]);
  const m = location.hash.match(/^#w=(.+)/s); if (m) { try { const s = await fromCode(m[1]); history.replaceState(null, '', location.pathname + location.search); await go('create', { spec: s, title: s.name }); return; } catch { history.replaceState(null, '', location.pathname + location.search); setTimeout(() => ui.toast('That world link is incomplete, so here is the hub.'), 900); } }
  const rc = roomOf(); await go('hub'); if (rc) invited(rc); else games();
}
// Small handle used by the automated tests
globalThis.RC = { net, G, go, tick, render, ui, input, save, open, games, createPanel, wardrobe, dash };
hooks.leave = () => dash.close();
boot();
