import { save, persist } from './save.js';
import { sfx, unlock } from './audio.js';
import { input } from './input.js';
const $ = id => document.getElementById(id);
export const h = (tag, props = {}, ...kids) => { const e = document.createElement(tag); for (const [k, v] of Object.entries(props)) k in e && k !== 'list' ? e[k] = v : e.setAttribute(k, v); e.append(...kids.filter(k => k != null)); return e; };
const wait = ms => new Promise(r => setTimeout(r, ms));
export const ui = {
  modal: null, onPause: null,
  hud(o) { for (const [k, v] of Object.entries(o)) { const e = $('h-' + k); if (!e) continue; if (k === 'hp' || k === 'rage') { e.hidden = v == null; if (v != null) e.firstElementChild.style.width = Math.max(0, v * 100) + '%'; } else { const s = v == null ? '' : String(v); if (e.textContent !== s) e.textContent = s; e.hidden = !s; } } },
  boss(name, f, stun) { const b = $('boss'); b.hidden = f == null; if (f != null) { $('bossname').textContent = name; b.querySelector('i').style.width = Math.max(0, f * 100) + '%'; } },
  toast(t, ms = 2600) { for (const o of [...$('toasts').children]) if (o.textContent === t) o.remove(); $('banner').classList.remove('go'); const e = h('div', { className: 'toast', textContent: t }); $('toasts').append(e); while ($('toasts').children.length > 3) $('toasts').firstChild.remove(); setTimeout(() => e.remove(), ms); },
  // A small card that waits for an answer without stopping the game
  card(title, text, buttons, ms = 45000) { document.querySelector('.ncard')?.remove(); const e = h('div', { className: 'ncard', role: 'alertdialog' }, h('span', {}, h('b', { textContent: title }), h('small', { textContent: text })), ...buttons.map(([t, f, c = '']) => h('button', { className: 'btn ' + c, textContent: t, onclick: () => { e.remove(); sfx('click'); unlock(); f(); } }))); document.body.append(e); setTimeout(() => e.remove(), ms); return e; },
  banner(t, sub = '', ms = 2400) { const b = $('banner'); b.replaceChildren(h('b', { textContent: t }), h('span', { textContent: sub })); b.classList.remove('go'); void b.offsetWidth; b.classList.add('go'); clearTimeout(this.bt); this.bt = setTimeout(() => b.classList.remove('go'), ms); },
  count(t) { this.banner(t, '', 800); },
  hint(t) { const e = $('hint'); if (e.textContent !== (t || '')) e.textContent = t || ''; e.hidden = !t; },
  float(v, cam, text, cls = '') { const p = v.clone().project(cam); if (p.z > 1 || Math.abs(p.x) > 1) return; const e = h('div', { className: 'dmg ' + cls, textContent: text }); e.style.left = (p.x + 1) * 50 + '%'; e.style.top = (1 - p.y) * 50 + '%'; $('floats').append(e); setTimeout(() => e.remove(), 700); },
  async fade(on, title) { const f = $('fade'); if (on) { $('fadetitle').textContent = title || 'Robucraft'; f.classList.add('on'); await wait(this.fast ? 0 : 320); } else { await wait(this.fast ? 0 : 120); f.classList.remove('on'); } },
  reset() { document.body.classList.remove('titled'); this.hud({ hp: null, rage: null, left: '', right: '', center: '' }); this.boss('', null); this.hint(''); $('toasts').replaceChildren(); $('extra').replaceChildren(); $('banner').classList.remove('go'); this.onPause = null; },
  closeAll() { this.modal?.remove(); this.modal = null; this.skip = null; $('dialog').hidden = true; this.dlg = 0; },
  // Story conversation. Tap, click, Space or Enter moves it on.
  dialog(lines) {
    if (this.auto) return Promise.resolve();
    return new Promise(done => {
      const d = $('dialog'), id = this.dlg = (this.dlg || 0) + 1 + Math.random(); let i = -1, n = 0, txt = '', tm; input.enabled = false; d.hidden = false; document.exitPointerLock?.();
      const show = () => { const [who, t] = lines[i]; $('dwho').textContent = who; $('dwho').hidden = !who; txt = t; n = 0; clearInterval(tm); tm = setInterval(() => { if (this.dlg !== id) { clearInterval(tm); off(); return; } n += 2; $('dtext').textContent = txt.slice(0, n); if (n >= txt.length) clearInterval(tm); }, 24); };
      const nxt = e => { if (e?.type === 'keydown' && !/Space|Enter|KeyE/.test(e.code)) return; e?.preventDefault?.(); if (n < txt.length && i >= 0) { n = txt.length; $('dtext').textContent = txt; clearInterval(tm); return; } sfx('click'); if (++i >= lines.length) { off(); d.hidden = true; input.clear(); input.enabled = true; done(); } else show(); };
      const off = () => { clearInterval(tm); d.removeEventListener('click', nxt); removeEventListener('keydown', nxt, true); }; d.addEventListener('click', nxt); addEventListener('keydown', nxt, true); nxt();
    });
  },
  // A centred panel. Buttons are [label, function, class].
  panel(title, body = [], buttons = [], { wide = false, close = true } = {}) {
    this.closeAll(); input.clear(); input.enabled = false; document.exitPointerLock?.(); const m = h('div', { className: 'modal', role: 'dialog' }), box = h('div', { className: 'panel' + (wide ? ' wide' : '') });
    const shut = () => { if (this.modal !== m) return; m.remove(); this.modal = null; input.clear(); input.enabled = true; this.unpause?.(); };
    const head = h('header', {}, h('h2', { textContent: title })); if (close) head.append(h('button', { className: 'x', textContent: '✕', ariaLabel: 'Close', onclick: shut }));
    box.append(head, h('div', { className: 'body' }, ...[].concat(body))); if (buttons.length) box.append(h('footer', {}, ...buttons.map(([t, f, c = '']) => h('button', { className: 'btn ' + c, textContent: t, onclick: () => { sfx('click'); unlock(); if (f?.() !== false) shut(); } }))));
    m.append(box); if (close) m.addEventListener('pointerdown', e => { if (e.target === m) shut(); }); document.body.append(m); this.modal = m; m.shut = shut; return m;
  },
  extra(...n) { $('extra').replaceChildren(...n); return $('extra'); },
};
