// The player's own character: which parts can change, and a checker for outfits that arrive from other players.
import { LOOKS, ACC } from './avatar.js';
import { save, persist } from './save.js';
export const SKINS = [0xf7d9b8, 0xf2c79b, 0xd9a27a, 0xc98d62, 0xa8704a, 0x7a4a30, 0x55321f, 0x8fc8ff, 0x9be08a, 0xd8a0ff];
export const PAINTS = [0xff3b5c, 0xff8a1f, 0xffc933, 0x4be37a, 0x14a89c, 0x18b8ff, 0x3f6fe0, 0x7d4bd8, 0xff4f87, 0xf4f1e8, 0x8a90a8, 0x35426e, 0x26262e, 0x6b3f22];
export const HAIRC = [0x1d1720, 0x3b2616, 0x6a3a1e, 0xb5651d, 0xe8b04a, 0xf0ece0, 0xc83a2a, 0xff4f87, 0x3a86ff, 0x2fae6a, 0x8d5be0];
export const HAIRS = { spike: 'Spikes', short: 'Short', long: 'Long', bun: 'Bun', tail: 'Ponytail', knot: 'Topknot', bald: 'Shaved' };
export const HATS = { none: 'None', cap: 'Cap', hat: 'Sun hat', turban: 'Turban', helmet: 'Helmet', crown: 'Crown' }, HATP = { cap: 60, hat: 60, turban: 90, helmet: 120, crown: 500 };
export const EXTRA = { lash: 'Lashes', beard: 'Beard', glasses: 'Glasses', goggles: 'Goggles' }, TOPS = { plain: 'Hoodie', short: 'T-shirt', stripe: 'Jacket', coat: 'Long coat', sash: 'Sash' }, DRAPE = { none: 'None', scarf: 'Scarf', cape: 'Cape' };
export const MINE = { skin: 0xc98d62, hs: 'spike', hair: 0x1d1720, shirt: 0xff8a1f, top: 'plain', trim: 0xf4f1e8, pants: 0x35426e, shoe: 0x26262e, head: 'none', headc: 0x3f6fe0, ex: [], drape: 'scarf', drapec: 0x18b8ff, acc: [] };
const col = (v, d) => Number.isInteger(v) && v >= 0 && v <= 0xffffff ? v : d, one = (v, o, d) => Object.hasOwn(o, v) ? v : d, list = (v, o) => Array.isArray(v) ? [...new Set(v.filter(k => typeof k === 'string' && Object.hasOwn(o, k)))].slice(0, 5) : [];
export function tidy(c) { c = c && typeof c === 'object' ? c : {}; const M = MINE; return { skin: col(c.skin, M.skin), hs: one(c.hs, HAIRS, M.hs), hair: col(c.hair, M.hair), shirt: col(c.shirt, M.shirt), top: one(c.top, TOPS, M.top), trim: col(c.trim, M.trim), pants: col(c.pants, M.pants), shoe: col(c.shoe, M.shoe), head: one(c.head, HATS, 'none'), headc: col(c.headc, M.headc), ex: list(c.ex, EXTRA), drape: one(c.drape, DRAPE, 'none'), drapec: col(c.drapec, M.drapec), acc: list(c.acc, ACC) }; }
export function toLook(c) {
  c = tidy(c); const L = { skin: c.skin, shirt: c.shirt, pants: c.pants, shoe: c.shoe, trim: c.trim }; if (c.hs === 'bald') { L.hs = 'bald'; L.hair = c.hair; } else { L.hair = c.hair; L.hs = c.hs; }
  const acc = c.acc.filter(k => !(ACC[k].hat && c.head !== 'none')); if (c.head !== 'none') { L[c.head] = c.head === 'crown' ? 0xffc933 : c.headc; if (c.head === 'helmet') { L.visor = 0x26262e; delete L.hair; delete L.hs; } if (c.head === 'turban') L.trim = 0xffc933; if (c.head === 'hat') L.strap = 0x6b3f22; } else if (acc.includes('beanie') && c.hs !== 'bald') L.under = 1; else if (acc.includes('party') && ['spike', 'knot'].includes(c.hs)) L.hs = 'short';
  for (const k of c.ex) if (k === 'lash' || k === 'beard') L[k] = 1; else if (!(k === 'goggles' && c.head !== 'none')) L[k] = 0x3a3140; if (c.top === 'short') L.short = 1; if (c.top === 'stripe') L.stripe = c.trim; if (c.top === 'coat') L.coat = c.shirt; if (c.top === 'sash') L.sash = c.trim; if (c.drape !== 'none') L[c.drape] = c.drapec; if (acc.length) L.acc = acc; return L;
}
Object.defineProperty(LOOKS, 'me', { get: () => toLook(save.me || MINE), enumerable: false });
// Outfits travel between players as short text. Anything unexpected in them is dropped.
export const pack = () => save.look === 'me' ? JSON.stringify(tidy(save.me)) : save.look;
const seen = new Map(); export function unpackLook(k) { if (typeof k !== 'string' || k[0] !== '{') return null; if (!seen.has(k)) { if (seen.size > 40) seen.clear(); try { seen.set(k, toLook(JSON.parse(k))); } catch { seen.set(k, LOOKS.rookie); } } return seen.get(k); }
export const wearing = c => { save.me = tidy(c); save.look = 'me'; persist(); };
