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
let tk = 0; const actN = new WeakMap();
function mine() {
  const m = G.mode, P = m?.pl; if (!P?.av || m.name === 'league') return null; const p = P.pos, b = P.body, a = P.av, act = a.act; if (act && act !== a.sentAct) { a.sentAct = act; actN.set(a, ((actN.get(a) || 0) + 1) % 1000); } const R = m.ride, f = (b.grounded ? 1 : 0) | (P.hov ? 2 : 0) | (P.climbing ? 4 : 0) | (P.fly ? 8 : 0) | (P.sitting ? 16 : 0) | (P.board ? 32 : 0) | (P.carry ? 64 : 0) | (R ? 128 : 0), r = v => Math.round(v * 100) / 100;
  return { t: 's', x: r(p.x), y: r(p.y), z: r(p.z), a: r(P.face), v: r(Math.hypot(b.vel.x, b.vel.z)), w: r(b.vel.y), f, n: actN.get(a) || 0, k: act ? ACTS.indexOf(act.name) : -1, e: a.emo ? EM.indexOf(a.emo.k) : -1, ...(R ? { r: R.kind } : {}) };
}
net.on('m:s', (p, m) => { if (p.place !== net.place) return; const q = { at: performance.now(), x: num(m.x, -900, 900), y: num(m.y, -200, 400), z: num(m.z, -200, 900), a: num(m.a, -99, 99), v: num(m.v, 0, 60), w: num(m.w, -40, 40), f: num(m.f, 0, 255) | 0, r: typeof m.r === 'string' ? m.r.slice(0, 12) : null }; p.buf.push(q); if (p.buf.length > 12) p.buf.shift(); if (p.body && m.n !== p.an) { if (p.an != null && ACTS[m.k]) { p.body.play(ACTS[m.k], { cheer: 1.6, dance: 3, roll: .42, whirl: .36 }[ACTS[m.k]] || .5); if (ACTS[m.k] === 'whirl' && p.near) sfx('whirl'); } p.an = m.n; } if (p.body && m.e !== p.em) { p.em = m.e; if (EM[m.e]) p.body.feel(EM[m.e], 2.6); } });
net.on('m:say', (p, m) => { const t = SAY[m.i | 0]; if (!t) return; ui.toast(`${p.name}: ${t}`, 4200); sfx('pop'); p.body?.play('talk', 1); });
net.on('join', p => { ui.toast(`${p.name} joined`); sfx('win'); draw(); }); net.on('left', p => { ui.toast(`${p.name} left`); draw(); }); net.on('peer', p => { if (p.body && lookOf(p) !== p.bl) wipe(p); draw(); }); net.on('gone', p => wipe(p)); net.on('status', () => { if (net.status === 'blocked') ui.toast('Could not reach the other players. Check your internet connection.'); draw(); });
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

// ---------- panel ----------
let box = null; const draw = () => { if (box?.isConnected) fill(); const b = document.getElementById('netchip'); if (b) { b.hidden = !net.room; b.textContent = net.status === 'on' ? `${net.list().length + 1} online` : net.status === 'blocked' ? 'Offline' : 'Connecting'; } };
export const jump = {}; // place prefix -> function that takes you to a friend
function visit(p) { const [a, b] = p.place.split(':'); if (p.place === net.place) { const q = p.buf.at(-1), P = G.mode.pl; if (q && P && !G.mode.ride) P.tp(q.x + 1.2, q.y + .4, q.z + .6); return; } (hooks.visit || (() => ui.toast('Your friend is moving. Try again in a moment.')))(a, b, p); }
const copy = async (t, el) => { try { await navigator.clipboard.writeText(t); ui.toast('Link copied. Send it to your friend.'); } catch { el.focus(); el.select(); ui.toast('Press and hold to copy the link'); } };
function fill() {
  const L = net.list(), name = h('input', { value: net.name, maxLength: 14, onchange: () => { net.name = name.value; name.value = net.name; } }), kids = [h('label', {}, 'Your name', name)];
  if (!net.room) kids.push(h('p', { textContent: `Make a room and send the link. Up to ${MAX} players can walk around, race and build together.` }), h('button', { className: 'btn go wide', textContent: 'Make a room', onclick: () => { start(net.code()); } }), (() => { const i = h('input', { placeholder: 'Paste a link or room code', maxLength: 200 }), f = () => { const c = (i.value.match(/room=([\w-]+)/) || [0, i.value.trim()])[1].toUpperCase(); if (!net.valid(c)) { ui.toast('That is not a room code. Ask your friend for the link.'); return; } start(c); }; i.onkeydown = e => { if (e.key === 'Enter') f(); }; return h('label', {}, 'Got a link from a friend?', h('div', { className: 'row', style: 'flex-wrap:nowrap' }, i, h('button', { className: 'btn teal', style: 'flex:0 0 96px', textContent: 'Join', onclick: f }))); })());
  else { const link = h('input', { value: net.link, readOnly: true, onclick: () => link.select() }); if (!net.able) kids.push(h('p', { textContent: 'This preview can\'t connect players. Open this link in Safari or Chrome, and send the same link to your friend.' })); kids.push(h('label', {}, 'Send this link to a friend', link), h('div', { className: 'row' }, navigator.share ? h('button', { className: 'btn go', textContent: 'Share', onclick: () => navigator.share({ title: 'Robucraft', text: `Play Robucraft with me: room ${net.room}`, url: net.link }).catch(() => { }) }) : null, h('button', { className: 'btn teal', textContent: 'Copy link', onclick: () => copy(net.link, link) })));
    if (net.able) kids.push(h('div', { className: 'mates' }, h('div', {}, h('i', { style: 'background:#ff8a1f' }), h('b', { textContent: net.name + ' (you)' }), h('small', { textContent: PLACE(net.place || 'hub') })), ...L.map(p => h('div', {}, h('i', { style: 'background:' + tint(p) }), h('b', { textContent: p.name }), h('small', { textContent: PLACE(p.place) + (p.relay ? ', slow link' : '') }), h('button', { className: 'btn', textContent: p.place === net.place ? 'Go to' : 'Join', onclick: () => { ui.modal?.shut?.(); hooks.leave?.(); visit(p); } })))), L.length ? h('div', { className: 'says' }, ...SAY.map((t, i) => h('button', { textContent: t, onclick: () => { net.send({ t: 'say', i }); sfx('pop'); ui.toast(`You: ${t}`); } }))) : h('p', { className: 'small', textContent: net.status === 'on' ? 'Waiting for friends to open the link.' : net.status === 'blocked' ? 'The connection is blocked on this network. Try mobile data or another Wi-Fi.' : 'Connecting…' })); kids.push(h('button', { className: 'btn', textContent: 'Leave room', onclick: () => { net.leave(); history.replaceState(null, '', location.pathname + location.search); fill(); } })); }
  box.replaceChildren(...kids);
}
export function start(code) { if (net.able) net.join(code); else { net.room = code; } if (net.able) history.replaceState(null, '', location.pathname + location.search + '#room=' + code); if (box?.isConnected) fill(); draw(); }
export function friendsBox() { box = h('div', { className: 'friends' }); queueMicrotask(fill); return box; }
export function friendsPanel() { box = h('div', { className: 'friends' }); fill(); ui.panel('Play with friends', [box], [], { wide: true }); }
export function invited(code) { const name = h('input', { value: net.name, maxLength: 14 }); start(code); ui.panel('Your friend is waiting', [h('p', { textContent: 'You are about to join a room in Robucraft Town. Other players see your name and character. There is no open text chat.' }), h('label', {}, 'Your name', name), h('p', { className: 'small', textContent: 'Players connect directly to each other, so only join rooms from people you know.' })], [['Join', () => { net.name = clean(name.value) || net.name; persist(); hooks.leave?.(); }, 'go']], { close: false }); }
export const nets = { save };
