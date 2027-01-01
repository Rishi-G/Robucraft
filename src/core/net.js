// Rooms without a server of our own. Public MQTT relays are used only to introduce players to each other (two of them on port 443, for strict networks); every
// message through them is encrypted with a key made from the room code. After that the game talks browser to browser
// over WebRTC. If a network blocks that, the same encrypted relays carry a slower version of the game.
import { pack } from './custom.js';
import { save, persist } from './save.js';
const RELAYS = ['wss://broker.emqx.io:8084/mqtt', 'wss://broker.hivemq.com:8884/mqtt', 'wss://public.cloud.shiftr.io', 'wss://mqtt.eclipseprojects.io/mqtt'], ICE = [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun.cloudflare.com:3478'] }], AB = '23456789ABCDEFGHJKMNPQRSTVWXYZ', enc = new TextEncoder(), dec = new TextDecoder();
const local = /^(localhost|127\.0\.0\.1)$/.test(location.hostname), test = local && new URLSearchParams(location.search).get('broker');
const rnd = n => Array.from(crypto.getRandomValues(new Uint8Array(n)), b => AB[b % 30]).join('');
export const MAX = 8, clean = s => String(s ?? '').replace(/[^\p{L}\p{M}\p{N} _.-]/gu, '').trim().slice(0, 14);
const A = ['Bold', 'Swift', 'Lucky', 'Sunny', 'Brave', 'Turbo', 'Mighty', 'Happy'], Z = ['Tiger', 'Peacock', 'Rocket', 'Mango', 'Cobra', 'Hathi', 'Kite', 'Comet'];
// ---------- a very small MQTT 3.1.1 client: connect, subscribe, publish, ping ----------
class Relay {
  constructor(url, topic, onmsg, onup) { Object.assign(this, { url, topic, onmsg, onup, up: false, n: 0 }); this.open(); }
  open() {
    if (this.dead) return; let ws; try { ws = this.ws = new WebSocket(this.url, 'mqtt'); } catch { return; } ws.binaryType = 'arraybuffer'; let buf = new Uint8Array(0);
    ws.onopen = () => { const id = 'rc' + rnd(14), open = /shiftr/.test(this.url); this.pkt(0x10, [...str('MQTT'), 4, open ? 0xc2 : 2, 0, 40, ...str(id), ...open ? [...str('public'), ...str('public')] : []]); };
    ws.onmessage = e => { const a = new Uint8Array(e.data), b = new Uint8Array(buf.length + a.length); b.set(buf); b.set(a, buf.length); buf = b; for (;;) { let l = 0, m = 1, i = 1, c; if (buf.length < 2) return; do { if (i >= buf.length) return; c = buf[i++]; l += (c & 127) * m; m *= 128; } while (c & 128 && i < 5); if (l > 300000) { ws.close(); return; } if (buf.length < i + l) return; const t = buf[0] >> 4, p = buf.subarray(i, i + l); if (t === 2 && p[1] === 0) { this.pkt(0x82, [0, 1, ...str(this.topic), 0]); this.up = true; this.n = 0; this.ping = setInterval(() => this.pkt(0xc0, []), 25000); this.onup(); } else if (t === 3) this.onmsg(p.slice(2 + (p[0] << 8 | p[1]))); buf = buf.slice(i + l); } };
    ws.onclose = e => { this.why = e.code; clearInterval(this.ping); this.up = false; if (!this.dead) setTimeout(() => this.open(), Math.min(20000, 1500 * 2 ** this.n++)); }; ws.onerror = () => { };
  }
  pkt(h, body) { const w = this.ws; if (w?.readyState !== 1) return; const L = []; let n = body.length; do { let b = n % 128; n = n / 128 | 0; if (n) b |= 128; L.push(b); } while (n); const o = new Uint8Array(1 + L.length + body.length); o[0] = h; o.set(L, 1); o.set(body, 1 + L.length); w.send(o); }
  pub(data, topic = this.topic) { if (!this.up || this.ws.bufferedAmount > 200000) return; const t = str(topic), b = new Uint8Array(t.length + data.length); b.set(t); b.set(data, t.length); this.pkt(0x30, b); }
  close() { this.dead = true; clearInterval(this.ping); try { this.ws?.close(); } catch { } }
}
// A code becomes two things: a key that encrypts, and a topic name that gives nothing away about the code
const sha = s => crypto.subtle.digest('SHA-256', enc.encode(s)), hex = b => [...new Uint8Array(b)].slice(0, 14).map(v => v.toString(16).padStart(2, '0')).join('');
const lock = async (kind, code) => ({ key: await crypto.subtle.importKey('raw', await sha(`robucraft ${kind} ${code}`), 'AES-GCM', false, ['encrypt', 'decrypt']), topic: 'robucraft/2/' + hex(await sha(`robucraft ${kind} topic ${code}`)) });
const seal = async (key, o) => { const iv = crypto.getRandomValues(new Uint8Array(12)), c = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, enc.encode(JSON.stringify(o)))), d = new Uint8Array(12 + c.length); d.set(iv); d.set(c, 12); return d; };
const unseal = async (key, d) => { try { return JSON.parse(dec.decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: d.slice(0, 12) }, key, d.slice(12)))); } catch { return null; } };
const str = s => { const b = enc.encode(s); return [b.length >> 8, b.length & 255, ...b]; };

export const net = {
  room: null, id: rnd(10), peers: new Map(), subs: {}, status: 'off', place: '', seq: 0,
  get name() { return save.name ||= `${A[Math.random() * 8 | 0]} ${Z[Math.random() * 8 | 0]}`; }, set name(v) { save.name = clean(v) || save.name; persist(); this.hello(); },
  // Claude's preview blocks outside connections, so friends play on the public page
  get able() { return !!(globalThis.crypto?.subtle && globalThis.RTCPeerConnection && globalThis.WebSocket) && !(/claude/.test(location.hostname) || globalThis.claude); },
  code() { return `${rnd(4)}-${rnd(4)}-${rnd(4)}`; }, valid: c => /^[2-9A-Z]{4}-[2-9A-Z]{4}-[2-9A-Z]{4}$/.test(c),
  // Finds a room code in whatever was pasted: the code alone, with or without dashes, a link, or the whole message
  find(t) { const s = String(t).toUpperCase(), m = s.match(/(?<![2-9A-Z])[2-9A-Z]{4}-[2-9A-Z]{4}-[2-9A-Z]{4}(?![2-9A-Z])/); if (m) return m[0]; const q = s.replace(/[\s-]/g, ''); return /^[2-9A-Z]{12}$/.test(q) ? q.replace(/(.{4})(.{4})/, '$1-$2-') : null; },
  get link() { return (this.able ? location.origin + location.pathname : 'https://rishi-g.github.io/Robucraft/') + '#room=' + this.room; },
  on(k, f) { (this.subs[k] ||= []).push(f); }, emit(k, ...a) { for (const f of this.subs[k] || []) try { f(...a); } catch (e) { console.error(e); } },
  list() { return [...this.peers.values()].filter(p => p.ready); }, here(place = this.place) { return this.list().filter(p => p.place === place); },
  async join(code) {
    if (this.room === code) return; this.leave(); this.room = code; this.status = 'joining'; this.since = Date.now(); this.seen = new Set(); const raw = await crypto.subtle.digest('SHA-256', enc.encode('robucraft room ' + code)), tp = await crypto.subtle.digest('SHA-256', enc.encode('robucraft topic ' + code)); this.key = await crypto.subtle.importKey('raw', raw, 'AES-GCM', false, ['encrypt', 'decrypt']); if (this.room !== code) return;
    const topic = 'robucraft/2/' + [...new Uint8Array(tp)].slice(0, 14).map(b => b.toString(16).padStart(2, '0')).join(''); this.relays = (test ? [test] : RELAYS).map(u => new Relay(u, topic, d => this.raw(d), () => { if (this.status !== 'on') { this.status = 'on'; this.emit('status'); } this.hello(1); }));
    this.lb = Date.now(); this.beat = setInterval(() => { this.hello(); const t = Date.now(), late = t - this.lb > 9000; this.lb = t; if (late) { for (const p of this.peers.values()) p.last = t; return; } for (const p of this.peers.values()) if (t - p.last > 20000) this.drop(p); }, 4000); setTimeout(() => { if (this.room === code && this.status === 'joining') { this.status = 'blocked'; this.emit('status'); } }, 12000); this.emit('status');
  },
  leave() { if (!this.room) return; this.cast({ t: 'bye' }); const r = this.relays; setTimeout(() => r?.forEach(q => q.close()), 300); clearInterval(this.beat); for (const p of [...this.peers.values()]) this.drop(p, 1); this.room = null; this.status = 'off'; this.emit('status'); },
  me(ask) { return { t: 'hi', n: this.name, k: pack(), p: this.place, a: ask ? 1 : 0, j: this.since, q: save.fid ||= this.code() }; },
  hello(ask) { if (this.room) this.cast(this.me(ask)); },
  setPlace(p) { if (p === this.place) return; this.place = p; if (this.room) { this.send({ t: 'at', p }); this.hello(); } },
  // ---------- encrypted relay ----------
  async cast(o, to) { if (!this.relays) return; const R = this.relays, iv = crypto.getRandomValues(new Uint8Array(12)), c = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, this.key, enc.encode(JSON.stringify({ ...o, f: this.id, to, i: rnd(8), ts: Date.now() })))), d = new Uint8Array(12 + c.length); d.set(iv); d.set(c, 12); for (const r of R) r.pub(d); },
  async raw(d) { if (d.length < 30 || d.length > 80000) return; let o; try { o = JSON.parse(dec.decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: d.slice(0, 12) }, this.key, d.slice(12)))); } catch { return; } if (!o || o.f === this.id || typeof o.f !== 'string' || o.f.length !== 10 || o.to && o.to !== this.id || this.seen.has(o.i)) return; this.seen.add(o.i); if (this.seen.size > 900) this.seen = new Set([...this.seen].slice(-300)); this.signal(o); },
  peer(id) { let p = this.peers.get(id); if (!p) { if (this.peers.size >= MAX - 1) return null; p = { id, name: 'Player', look: 'rookie', place: '', last: Date.now(), born: Date.now(), ready: false, relay: false, buf: [] }; this.peers.set(id, p); } return p; },
  signal(o) {
    if (o.t === 'bye') { const p = this.peers.get(o.f); if (p) this.drop(p); return; } const p = this.peer(o.f); if (!p) return; p.last = Date.now();
    if (o.t === 'hi') { this.meet(p, o); if (o.a) this.hello(); if (!p.pc && this.id < o.f && (p.tries = (p.tries || 0) + 1) < 4) this.call(p); if (!p.wait) p.wait = setTimeout(() => { if (this.peers.get(p.id) === p && !p.open) { p.relay = true; this.ready(p); } }, 9000); }
    else if (o.t === 'offer' || o.t === 'answer') this.sdp(p, o); else if (o.t === 'r' && o.m) this.recv(p, o.m);
  },
  meet(p, o) { p.name = clean(o.n) || 'Player'; if (typeof o.k === 'string') p.look = o.k[0] === '{' ? o.k.slice(0, 480) : o.k.slice(0, 12); if (typeof o.p === 'string') p.place = o.p.slice(0, 60); if (typeof o.j === 'number') p.since = o.j; if (typeof o.q === 'string' && this.valid(o.q)) p.fid = o.q; this.emit('peer', p); },
  ready(p) { if (p.ready) return; p.ready = true; this.emit('join', p); this.emit('peer', p); },
  drop(p, quiet) { this.peers.delete(p.id); clearTimeout(p.wait); try { p.pc?.close(); } catch { } if (p.ready && !quiet) this.emit('left', p); this.emit('gone', p); },
  // ---------- inbox: invitations from people you have already played with, while the game is open ----------
  knows: f => (save.friends || []).find(q => q.f === f),
  async inbox() {
    if (this.box || !this.able) return; this.box = []; const me = save.fid ||= this.code(), { key, topic } = await lock('inbox', me), seen = new Set(); persist();
    this.box = (test ? [test] : RELAYS).map(u => new Relay(u, topic, async d => { if (d.length < 30 || d.length > 4000) return; const o = await unseal(key, d), q = o && this.knows(o.f); if (!q || seen.has(o.i) || !(Math.abs(Date.now() - o.ts) < 6e5)) return; seen.add(o.i); if (seen.size > 400) seen.clear(); q.n = clean(o.n) || q.n; q.up = Date.now(); if (o.t === 'ping') this.tell(q.f, { t: 'pong' }); this.emit('in:' + o.t, q, o); }, () => this.emit('box')));
  },
  async tell(f, o) { const { key, topic } = await lock('inbox', f), d = await seal(key, { ...o, f: save.fid, n: this.name, i: rnd(8), ts: Date.now() }); for (const r of this.box || []) r.pub(d, topic); },
  // ---------- WebRTC ----------
  rtc(p) { try { p.pc?.close(); } catch { } const c = p.pc = new RTCPeerConnection({ iceServers: test ? [] : ICE }); c.onconnectionstatechange = () => { if (p.pc !== c) return; if (c.connectionState === 'failed' || c.connectionState === 'closed') { p.open = false; p.relay = true; p.pc = null; this.ready(p); } }; return c; },
  wire(p, ch) { ch.binaryType = 'arraybuffer'; p[ch.label] = ch; ch.onopen = () => { if (p.r?.readyState === 'open' && p.u?.readyState === 'open') { p.open = true; p.relay = false; p.r.send(JSON.stringify(this.me())); this.ready(p); } }; ch.onmessage = e => { p.last = Date.now(); if (typeof e.data !== 'string' || e.data.length > 70000) return; try { this.recv(p, JSON.parse(e.data)); } catch { } }; ch.onclose = () => { if (p[ch.label] !== ch) return; p.open = false; p.relay = true; p.r = p.u = null; try { p.pc?.close(); } catch { } p.pc = null; }; },
  gathered: c => new Promise(r => { if (c.iceGatheringState === 'complete') return r(); c.addEventListener('icegatheringstatechange', () => c.iceGatheringState === 'complete' && r()); setTimeout(r, 1800); }),
  async call(p) { const c = this.rtc(p); this.wire(p, c.createDataChannel('r')); this.wire(p, c.createDataChannel('u', { ordered: false, maxRetransmits: 0 })); await c.setLocalDescription(await c.createOffer()); await this.gathered(c); if (p.pc === c) this.cast({ t: 'offer', s: c.localDescription.sdp }, p.id); },
  async sdp(p, o) { if (typeof o.s !== 'string' || o.s.length > 20000) return; try { if (o.t === 'offer') { const c = this.rtc(p); c.ondatachannel = e => this.wire(p, e.channel); await c.setRemoteDescription({ type: 'offer', sdp: o.s }); await c.setLocalDescription(await c.createAnswer()); await this.gathered(c); if (p.pc === c) this.cast({ t: 'answer', s: c.localDescription.sdp }, p.id); } else if (p.pc?.signalingState === 'have-local-offer') await p.pc.setRemoteDescription({ type: 'answer', sdp: o.s }); } catch (e) { console.warn('Could not connect directly', e); } },
  // ---------- game messages ----------
  recv(p, m) { if (!m || typeof m.t !== 'string') return; if (m.t === 'hi') return this.meet(p, m); if (m.t === 'at') { p.place = String(m.p || '').slice(0, 60); p.buf.length = 0; return this.emit('peer', p); } if (p.ready) this.emit('m:' + m.t, p, m); },
  send(m, to) { for (const p of to ? [to] : this.list()) { if (p.open && p.r?.readyState === 'open') p.r.send(JSON.stringify(m)); else if (p.relay) this.cast({ t: 'r', m }, p.id); } },
  fast(m) { const s = JSON.stringify(m); let slow = false; for (const p of this.list()) if (p.place === this.place) { if (p.open && p.u?.readyState === 'open') { if (p.u.bufferedAmount < 9000) p.u.send(s); } else if (p.relay) slow = true; } if (slow && (this.sk = (this.sk || 0) + 1) % 3 === 0) this.cast({ t: 'r', m }); },
};
addEventListener('pagehide', () => net.room && net.cast({ t: 'bye' }));
