// Draws the other players, shares where you are and what you do, and holds the "Play with friends" panel.
import * as THREE from 'three';
import { Avatar, LOOKS } from './avatar.js';
import { angle } from './player.js';
import { MOODS } from './faces.js';
import { G, go, hooks, fx, confetti } from './engine.js';
import { net, clean, MAX } from './net.js';
import { unpackLook } from './custom.js';
import { ui, h } from './ui.js';
import { sfx } from './audio.js';
import { save, persist } from './save.js';
const ACTS = ['whirl', 'throw', 'roll', 'cheer', 'dance', 'hurt', 'point', 'dig', 'slash1', 'slash2', 'flip', 'tumble', 'mantle', 'talk'], EM = Object.keys(MOODS), num = (v, a, b) => typeof v === 'number' && isFinite(v) ? Math.max(a, Math.min(b, v)) : 0;
export const lookOf = p => unpackLook(p.look) || (p.look !== 'me' && Object.hasOwn(LOOKS, p.look) && !LOOKS[p.look].foe ? p.look : 'rookie');
export const TINT = ['#ff4f87', '#23b8d8', '#3dbb5e', '#ff8a1f', '#8d5be0', '#e04848', '#c99a12'], tint = p => TINT[[...p.id].reduce((a, c) => a + c.charCodeAt(0), 0) % 7];
export function tag(text, col = '#2a1a6b') { const c = document.createElement('canvas'), x = c.getContext('2d'); c.width = 384; c.height = 72; x.font = '40px Lilita, sans-serif'; const w = Math.min(372, x.measureText(text).width + 40); x.fillStyle = col; x.beginPath(); x.roundRect(192 - w / 2, 6, w, 58, 26); x.fill(); x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(text, 192, 37, 340); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthWrite: false, fog: false, toneMapped: false })); s.scale.set(2.3, .43, 1); return s; }
const PLACE = p => { const [a, b] = p.split(':'); return a === 'hub' ? 'Robucraft Town' : hooks.placeName?.(a, b) || 'Somewhere'; };
const SAY = ['Come here!', 'Follow me', 'Race?', 'Let\'s build', 'Nice one!', 'Wait for me', 'Help!', 'Bye!'];

// ---------- sending ----------
const riding = m => m.ride && typeof m.ride === 'object' ? m.ride : null; // in town, ride is a function
let tk = 0; const actN = new WeakMap();
function mine() {
  const m = G.mode, P = m?.pl; if (!P?.av || m.name === 'league') return null; const p = P.pos, b = P.body, a = P.av, act = a.act; if (act && act !== a.sentAct) { a.sentAct = act; actN.set(a, ((actN.get(a) || 0) + 1) % 1000); } const R = riding(m), f = (b.grounded ? 1 : 0) | (P.hov ? 2 : 0) | (P.climbing ? 4 : 0) | (P.fly ? 8 : 0) | (P.sitting ? 16 : 0) | (P.board ? 32 : 0) | (P.carry ? 64 : 0) | (R ? 128 : 0), r = v => Math.round(v * 100) / 100;
  return { t: 's', x: r(p.x), y: r(p.y), z: r(p.z), a: r(P.face), v: r(Math.hypot(b.vel.x, b.vel.z)), w: r(b.vel.y), f, n: actN.get(a) || 0, k: act ? ACTS.indexOf(act.name) : -1, e: a.emo ? EM.indexOf(a.emo.k) : -1, ...(R ? { r: R.kind } : {}) };
}
net.on('m:s', (p, m) => { if (p.place !== net.place) return; const q = { at: performance.now(), x: num(m.x, -900, 900), y: num(m.y, -200, 400), z: num(m.z, -200, 900), a: num(m.a, -99, 99), v: num(m.v, 0, 60), w: num(m.w, -40, 40), f: num(m.f, 0, 255) | 0, r: typeof m.r === 'string' ? m.r.slice(0, 12) : null }; p.buf.push(q); if (p.buf.length > 12) p.buf.shift(); if (p.body && m.n !== p.an) { if (p.an != null && ACTS[m.k]) { p.body.play(ACTS[m.k], { cheer: 1.6, dance: 3, roll: .42, whirl: .36 }[ACTS[m.k]] || .5); if (ACTS[m.k] === 'whirl' && p.near) sfx('whirl'); } p.an = m.n; } if (p.body && m.e !== p.em) { p.em = m.e; if (EM[m.e]) p.body.feel(EM[m.e], 2.6); } });
net.on('m:say', (p, m) => { const t = SAY[m.i | 0]; if (!t) return; ui.toast(`${p.name}: ${t}`, 4200); sfx('pop'); p.body?.play('talk', 1); });
net.on('join', p => { remember(p); if (!chase) ui.toast(`${p.name} joined`); sfx('win'); draw(); }); net.on('left', p => { ui.toast(`${p.name} left`); draw(); }); net.on('peer', p => { if (p.body && lookOf(p) !== p.bl) wipe(p); if (p.ready) remember(p); draw(); }); net.on('gone', p => wipe(p)); net.on('status', () => { if (net.status === 'blocked') ui.toast('Could not reach the other players. Check your internet connection.'); draw(); });
function wipe(p) { p.body?.group.removeFromParent(); p.mnt?.g.removeFromParent(); p.body = p.mnt = null; }

// ---------- drawing ----------
export function friendsUp(dt) {
  if (!net.room || !G.mode) return; const now = performance.now(); if ((tk += dt) > .08) { tk = 0; const s = mine(); if (s && net.here().length) net.fast(s); } if (G.mode.name === 'league') { for (const p of net.peers.values()) if (p.body) wipe(p); return; }
  for (const p of net.peers.values()) {
    const B = p.buf; if (p.place !== net.place || !B.length || !p.ready || !G.mode.pl) { if (p.body) wipe(p); continue; } const S = G.mode.scene; if (p.body && p.body.group.parent !== S && !p.mnt) wipe(p); if (!p.body) { p.bl = lookOf(p); p.body = new Avatar(p.bl); p.tag = tag(p.name, tint(p)); p.tag.position.y = 2.75; p.body.group.add(p.tag); S.add(p.body.group); p.an = null; const q = B.at(-1); p.body.group.position.set(q.x, q.y, q.z); confetti(q.x, q.y + 1, q.z, 24, 5); }
    const lag = p.relay ? 420 : 130, t = now - lag; let i = B.length - 1; while (i > 0 && B[i].at > t) i--; const a = B[i], b = B[Math.min(i + 1, B.length - 1)], k = b === a ? 0 : Math.max(0, Math.min(1, (t - a.at) / (b.at - a.at || 1))), ex = b === a ? Math.min(.25, Math.max(0, (t - a.at) / 1000)) : 0, g = p.body.group, far = Math.hypot(b.x - g.position.x, b.z - g.position.z) > 14, x = a.x + (b.x - a.x) * k + Math.sin(a.a) * a.v * ex, y = a.y + (b.y - a.y) * k, z = a.z + (b.z - a.z) * k + Math.cos(a.a) * a.v * ex, e = far ? 1 : 1 - Math.exp(-18 * dt), f = b.f, me = G.mode.pl.pos; p.near = Math.hypot(me.x - x, me.z - z) < 30;
    if (f & 128 && b.r && hooks.mount) { if (!p.mnt || p.mk !== b.r) { if (p.mnt) p.mnt.g.removeFromParent(); p.mnt = hooks.mount(b.r); p.mk = b.r; if (p.mnt) S.add(p.mnt.g); } } else if (p.mnt) { p.mnt.g.removeFromParent(); p.mnt = null; S.add(g); }
    const T = p.mnt ? p.mnt.g : g; if (p.mnt && g.parent !== p.mnt.b) { p.mnt.b.add(g); T.position.set(x, y, z); g.position.copy(p.mnt.seat); g.rotation.y = 0; } T.position.x += (x - T.position.x) * e; T.position.y += (y - T.position.y) * e; T.position.z += (z - T.position.z) * e; T.rotation.y = angle(T.rotation.y, b.a, e);
    if (p.mnt) { p.mnt.update(dt, { v: b.v, turn: 0, h: 0, vh: 0 }); p.body.update(dt, { ride: 1 }); } else p.body.update(dt, { speed: b.v, ground: !!(f & 1), air: !(f & 5) && !(f & 8) && Math.abs(b.w) > 1.5, vy: b.w, hover: !!(f & 2), climb: !!(f & 4), fly: !!(f & 8), sit: !!(f & 16), grind: !!(f & 32), carry: !!(f & 64) }); if (f & 2 && Math.random() < dt * 30) fx.burst(x, y + .1, z, 0x23e0ff, 1, { v: .4, up: -7, s: .16, l: .25, g: 0 });
  }
}
hooks.tick = friendsUp;
// A player who has a menu open stands still, but friends must still see them
setInterval(() => { if (net.room && G.paused && net.here().length) { const s = mine(); if (s) net.fast({ ...s, v: 0, w: 0, f: s.f | 1 }); } }, 600);

// ---------- people you have played with ----------
function remember(p) { if (!p.fid || p.fid === save.fid) return; const L = save.friends ||= [], o = net.knows(p.fid); if (o && o.n === p.name && o.up) { o.up = Date.now(); return; } save.friends = [{ f: p.fid, n: p.name, up: Date.now() }, ...L.filter(q => q.f !== p.fid)].slice(0, 30); persist(); net.inbox(); }
for (const q of save.friends || []) delete q.up; if (save.friends?.length) setTimeout(() => net.inbox(), 1500);
const awake = q => Date.now() - (q.up || 0) < 40000, ping = () => { for (const q of save.friends || []) net.tell(q.f, { t: 'ping' }); };

// ---------- going to where a friend is ----------
// Towns, history levels, platform worlds and building worlds are shared, so you land next to them. In the rest you start the same game.
const SHARED = /^(hub|yatra|warp|create)(:|$)/; let chase = null;
export function follow(fid = null, wait = 30000) { chase = { fid, end: Date.now() + wait }; }
setInterval(() => {
  const c = chase, now = Date.now(); if (!c) return; if (!net.room) { chase = null; return; } const L = net.list();
  if (G.mode?.busy) c.end = Math.max(c.end, now + 15000); if (now > c.end) { chase = null; if (!L.length) ui.toast('Nobody is in this room right now. Ask your friend to keep the game open.', 5200); return; } if (!L.length || !G.mode) return; c.first ||= now;
  const p = L.find(q => c.fid && q.fid === c.fid) || (now - c.first > (c.fid ? 6000 : 1200) && [...L].sort((a, b) => (a.since || 0) - (b.since || 0))[0]); if (!p || !p.place) return;
  if (p.place === net.place) {
    if (!SHARED.test(p.place)) { chase = null; ui.toast(G.mode.pl ? `You are in the same game as ${p.name}. Each of you plays your own run.` : `You are in the same game as ${p.name}`, 5000); return; }
    const q = p.buf.at(-1), P = G.mode.pl; if (!q || !P || !(q.f & 1) || riding(G.mode) || G.mode.busy) return; chase = null; P.tp(q.x + Math.cos(q.a) * 1.5, q.y + .4, q.z - Math.sin(q.a) * 1.5); ui.toast(`You are with ${p.name}`); sfx('win'); return;
  }
  if (c.went === p.place && now - c.t < 9000) return; c.went = p.place; c.t = now; c.end = Math.max(c.end, now + 25000); ui.modal?.shut?.(); hooks.leave?.(); visit(p);
}, 350);

// ---------- invitations ----------
const sent = new Map(), shown = new Map();
function card(title, text, yes, no) { ui.card(title, text, [[yes[0], yes[1], 'go'], ['Not now', no || (() => { })]]); sfx('win'); try { navigator.vibrate?.([60, 50, 60]); } catch { } }
net.on('m:inv', p => { if (Date.now() - (p.asked || 0) < 4000) return; p.asked = Date.now(); card(`${p.name} invites you`, PLACE(p.place), ['Join', () => { ui.modal?.shut?.(); hooks.leave?.(); follow(p.fid); }]); });
net.on('in:inv', (q, o) => {
  if (!net.valid(o.r)) return; if (net.room === o.r) { net.tell(q.f, { t: 'seen' }); return; } net.tell(q.f, { t: 'seen' }); if (Date.now() - (shown.get(q.f + o.r) || 0) < 240000) return; shown.set(q.f + o.r, Date.now());
  card(`${q.n} invites you`, PLACE(String(o.p || 'hub').slice(0, 60)), ['Join', () => enter(o.r, q.f)], () => net.tell(q.f, { t: 'no' }));
});
const mark = (f, v) => { const s = sent.get(f); if (s && s.v !== v) { s.v = v; if (v !== 'Sending') clearInterval(s.t); draw(); } };
net.on('in:seen', q => mark(q.f, 'Invited')); net.on('in:no', q => { mark(q.f, 'Not now'); ui.toast(`${q.n} can't play right now`); }); net.on('in:pong', () => draw());
function invite(q) {
  const p = net.list().find(a => a.fid === q.f); if (p) { net.send({ t: 'inv' }, p); ui.toast(`Invited ${p.name}`); return; }
  if (!net.room) start(net.code()); const old = sent.get(q.f); if (old) clearInterval(old.t); const room = net.room, end = Date.now() + 180000, go_ = () => { if (net.room !== room || Date.now() > end) { mark(q.f, 'No answer'); return; } net.tell(q.f, { t: 'inv', r: room, p: net.place || 'hub' }); };
  sent.set(q.f, { v: 'Sending', t: setInterval(go_, 10000) }); go_(); draw();
}

// ---------- panel ----------
let box = null;
// A slim line at the top: who is playing, numbered in the order they came. Anyone in another game is dimmed.
let whoKey = ''; function who() {
  const e = document.getElementById('who'); if (!e) return; const k = JSON.stringify([net.room, net.status, net.name, net.place, innerWidth < 620, net.list().map(p => [p.id, p.name, p.place, p.since])]); if (k === whoKey) return; whoKey = k; if (!net.room) { e.replaceChildren(h('button', { className: 'inv', textContent: 'Invite friends' })); return; }
  const L = [{ name: net.name, me: 1, since: net.since }, ...net.list()].sort((a, b) => (a.since || 0) - (b.since || 0)), N = innerWidth < 620 ? 3 : 4, pill = (p, i) => h('button', { className: p.me || p.place === net.place ? '' : 'off', title: p.me ? 'You' : PLACE(p.place) }, h('i', { textContent: i + 1, style: 'background:' + (p.me ? '#ff8a1f' : tint(p)) }), h('span', { textContent: p.me ? 'You' : p.name }));
  e.replaceChildren(...L.slice(0, N).map(pill), ...L.length > N ? [h('button', { textContent: '+' + (L.length - N) })] : [], h('button', { className: 'inv', ariaLabel: 'Invite friends', textContent: net.status === 'blocked' ? 'Offline' : net.status === 'joining' ? 'Connecting' : '+ Invite' }));
}
// Redrawn only when something changed, so a button is never swapped out under a finger
let boxKey = ''; const draw = () => { const k = JSON.stringify([net.room, net.status, net.place, net.list().map(p => [p.id, p.name, p.place, p.relay, p.fid]), (save.friends || []).map(q => [q.f, q.n, awake(q), sent.get(q.f)?.v])]); if (k !== boxKey && box?.isConnected && !box.contains(document.activeElement?.closest?.('input'))) { boxKey = k; fill(); } who(); };
addEventListener('resize', () => who()); queueMicrotask(() => who()); document.getElementById('who')?.addEventListener('click', () => { if (!ui.modal) friendsPanel(); });
export const jump = {}; // place prefix -> function that takes you to a friend
function visit(p) { const [a, b] = p.place.split(':'); if (p.place === net.place) { follow(p.fid, 8000); return; } (hooks.visit || (() => ui.toast('Your friend is moving. Try again in a moment.')))(a, b, p); }
const copy = async t => { if (globalThis.RCApp?.copy) { RCApp.copy(t); ui.toast('Code copied'); return; } try { await navigator.clipboard.writeText(t); ui.toast('Code copied'); } catch { ui.toast('Press and hold the code to copy it'); } };
export const APK = 'https://rishi-g.github.io/Robucraft/apk/robucraft.apk';
function fill() {
  const L = net.list(), F = (save.friends || []).filter(q => !L.some(p => p.fid === q.f)), name = h('input', { value: net.name, maxLength: 14, onchange: () => { net.name = name.value; name.value = net.name; } }), kids = [];
  if (net.room) {
    if (!net.able) kids.push(h('p', { textContent: 'This preview can\'t connect players. Play on rishi-g.github.io/Robucraft or in the Android app.' }));
    kids.push(h('div', { className: 'code' }, h('small', { textContent: 'Room code' }), h('b', { textContent: net.room }), h('div', { className: 'row' }, h('button', { className: 'btn teal', textContent: 'Copy code', onclick: () => copy(net.room) }), navigator.share ? h('button', { className: 'btn go', textContent: 'Share', onclick: () => navigator.share({ title: 'Robucraft', text: `Play Robucraft with me! Room code: ${net.room}\nOpen or download the game:`, url: net.link }).catch(() => { }) }) : null)));
    if (net.able) kids.push(h('div', { className: 'mates' }, h('div', {}, h('i', { style: 'background:#ff8a1f' }), h('b', { textContent: net.name + ' (you)' }), h('small', { textContent: PLACE(net.place || 'hub') })), ...L.map(p => h('div', {}, h('i', { style: 'background:' + tint(p) }), h('b', { textContent: p.name }), h('small', { textContent: PLACE(p.place) + (p.relay ? ', slow link' : '') }), h('span', { className: 'two' }, p.place === net.place ? null : h('button', { className: 'btn teal', textContent: 'Call here', onclick: () => invite({ f: p.fid }) }), h('button', { className: 'btn', textContent: 'Go to', onclick: () => { ui.modal?.shut?.(); hooks.leave?.(); follow(p.fid); } }))))), L.length ? h('div', { className: 'says' }, ...SAY.map((t, i) => h('button', { textContent: t, onclick: () => { net.send({ t: 'say', i }); sfx('pop'); ui.toast(`You: ${t}`); } }))) : h('p', { className: 'small', textContent: net.status === 'on' ? 'Waiting for friends. Send them the code, and keep the game open.' : net.status === 'blocked' ? 'The connection is blocked on this network. Try mobile data or another Wi-Fi.' : 'Connecting…' }));
  } else {
    const i = h('input', { placeholder: 'ABCD-EFGH-JKMN', maxLength: 400, autocomplete: 'off', oninput: () => { const c = net.find(i.value); if (c) { i.blur(); enter(c); } } }), f = () => { const c = net.find(i.value); if (c) enter(c); else ui.toast('That is not a room code. It has 12 letters and numbers.'); }; i.onkeydown = e => { if (e.key === 'Enter') f(); };
    kids.push(h('label', {}, 'Got a code from a friend?', h('div', { className: 'row', style: 'flex-wrap:nowrap' }, i, h('button', { className: 'btn go', style: 'flex:0 0 96px', textContent: 'Join', onclick: f }))), h('button', { className: 'btn teal wide', textContent: 'Make a room', onclick: () => start(net.code()) }), h('p', { className: 'small', textContent: `Up to ${MAX} players can walk around, race and build together.` }));
  }
  if (F.length && net.able) kids.push(h('h3', { textContent: 'Invite friends' }), h('div', { className: 'mates' }, ...F.sort((a, b) => awake(b) - awake(a)).map(q => { const s = sent.get(q.f)?.v; return h('div', {}, h('i', { style: 'background:' + (awake(q) ? '#1f9d5b' : '#b9b2d8') }), h('b', { textContent: q.n }), h('small', { textContent: awake(q) ? 'Playing now' : 'Not in the game' }), h('span', { className: 'two' }, h('button', { className: 'btn go', textContent: s || 'Invite', onclick: () => invite(q) }), h('button', { className: 'btn', ariaLabel: 'Remove ' + q.n, textContent: '✕', onclick: () => { save.friends = save.friends.filter(o => o.f !== q.f); persist(); fill(); } }))); })), h('p', { className: 'small', textContent: 'An invitation appears on their screen if Robucraft is open. If it is closed, send them the code.' }));
  kids.push(h('label', {}, 'Your name', name)); if (/Android/.test(navigator.userAgent) && !globalThis.RCApp) kids.push(h('a', { className: 'btn', href: APK, textContent: 'Download the Android app' }));
  if (net.room) kids.push(h('button', { className: 'btn', textContent: 'Leave room', onclick: () => { chase = null; net.leave(); history.replaceState(null, '', location.pathname + location.search); fill(); who(); } }));
  box.replaceChildren(...kids.filter(Boolean));
}
export function start(code) { if (net.able) { net.join(code); net.inbox(); } else net.room = code; if (net.able) history.replaceState(null, '', location.pathname + location.search + '#room=' + code); if (box?.isConnected) fill(); who(); }
const opened = () => { if (net.able && save.friends?.length) { net.inbox(); ping(); setTimeout(ping, 2500); } };
export function friendsBox() { box = h('div', { className: 'friends' }); queueMicrotask(fill); opened(); return box; }
export function friendsPanel() { box = h('div', { className: 'friends' }); fill(); ui.panel('Invite friends', [box], [], { wide: true }); opened(); }
// Takes a code from a link, a message or an invitation straight into the room. Only the very first time is there a question, because players can see each other's network address.
export function enter(code, fid) { const f = () => { save.met = 1; persist(); ui.modal?.shut?.(); hooks.leave?.(); start(code); follow(fid); ui.toast('Joining your friend'); }; if (save.met || !net.able) f(); else invited(code, f); }
function invited(code, then) { const name = h('input', { value: net.name, maxLength: 14 }); ui.panel('Your friend is waiting', [h('p', { textContent: 'Other players see your name and character. There is no open text chat.' }), h('label', {}, 'Your name', name), h('p', { className: 'small', textContent: 'Players connect directly to each other, so only join rooms from people you know.' })], [['Join', () => { net.name = clean(name.value) || net.name; then(); }, 'go']], { close: false }); }
export const nets = { save };
