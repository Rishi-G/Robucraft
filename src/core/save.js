// Progress lives in the player's own browser. If storage is blocked, it lasts until the tab closes.
const KEY = 'robuxcraft.v1'; let mem = {};
try { mem = JSON.parse(localStorage.getItem(KEY)) || {}; } catch { }
export const save = Object.assign({ bits: 0, look: 'rookie', owned: ['rookie', 'rudra'], best: {}, chapter: 0, worlds: [], sound: true, music: true, quality: 'auto', sens: 1, seenHub: false }, mem);
let warned = false;
export function persist() { try { localStorage.setItem(KEY, JSON.stringify(save)); return true; } catch { if (!warned) { warned = true; } return false; } }
export const earn = n => { save.bits += n; persist(); };
export function best(id, v, low = false) { const o = save.best[id]; if (o == null || (low ? v < o : v > o)) { save.best[id] = v; persist(); return true; } return false; }
