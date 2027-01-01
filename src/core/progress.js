// Levels, daily quests and badges. Everything is counted on this device only.
import { save, persist } from './save.js';
import { ui } from './ui.js';
import { sfx } from './audio.js';
export const level = (xp = save.xp || 0) => { let l = 1, need = 100; while (xp >= need) { xp -= need; l++; need = 100 + (l - 1) * 45; } return { l, xp, need }; };
export function gain(n) { const a = level().l; save.xp = (save.xp || 0) + n; const b = level().l; if (b > a) { save.bits += 25 * (b - a); setTimeout(() => { ui.banner(`Level ${b}!`, `+${25 * (b - a)} bits`); sfx('win'); }, 700); } persist(); }
const POOL = [['crates', 40, 'Smash 40 crates', 60], ['bots', 3, 'Rescue 3 lost bots', 80], ['coins', 120, 'Collect 120 coins', 50], ['foes', 25, 'Knock out 25 foes', 60], ['grind', 200, 'Grind 200 m of rail', 70], ['races', 1, 'Finish a kart race', 60], ['near', 15, 'Get 15 near misses on the bike', 60], ['asks', 3, 'Ask Bit to build 3 things', 50], ['clears', 2, 'Clear 2 worlds', 90], ['stars', 4, 'Find 4 plaza stars', 70], ['boss', 1, 'Beat a boss', 100], ['blocks', 60, 'Place 60 blocks', 50]];
const today = () => { const d = new Date(); return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate(); };
export function daily() {
  const d = today(); if (save.daily?.d !== d) { const idx = []; let s = d; while (idx.length < 3) { s = (s * 1103515245 + 12345) >>> 0; const i = (s >>> 8) % POOL.length; if (!idx.includes(i)) idx.push(i); } save.daily = { d, q: idx.map(i => ({ i, n: 0, done: false })) }; persist(); }
  return save.daily.q.map(q => { const [k, goal, text, prize] = POOL[q.i] || POOL[0]; return { ref: q, k, goal, text, prize, n: Math.min(goal, q.n), done: q.done }; });
}
export const BADGES = [['nine', 6, 'Rainmaker', 'Finish all 6 missions of Monsoon Nine'], ['eras', 11, 'Time Traveller', 'Finish all 11 stops of Bharat Yatra'], ['crates', 250, 'Crate Crusher', 'Smash 250 crates'], ['bots', 21, 'Bot\'s Best Friend', 'Rescue 21 bots'], ['boss', 4, 'Giant Tamer', 'Beat 4 bosses'], ['grind', 2000, 'Rail Royalty', 'Grind 2,000 m'], ['foes', 200, 'Heavy Hitter', 'Knock out 200 foes'], ['races', 5, 'Kart Regular', 'Finish 5 races'], ['near', 100, 'Close Shave', '100 near misses'], ['asks', 20, 'Architect', 'Ask Bit for 20 builds'], ['blocks', 500, 'Block by Block', 'Place 500 blocks'], ['stars', 24, 'Stargazer', 'Find every plaza star'], ['clears', 10, 'World Tourist', 'Clear 10 worlds'], ['coins', 2000, 'Coin Magnet', 'Collect 2,000 coins']];
export function stat(k, n = 1) {
  const S = save.stats ||= {}, was = S[k] || 0; S[k] = was + n; for (const b of BADGES) if (b[0] === k && was < b[1] && S[k] >= b[1]) { ui.toast(`Badge earned: ${b[2]}`, 3600); sfx('save'); gain(50); }
  for (const q of daily()) if (q.k === k && !q.done) { q.ref.n += n; if (q.ref.n >= q.goal) { q.ref.done = true; save.bits += q.prize; ui.toast(`Quest done: ${q.text}. +${q.prize} bits`, 3600); sfx('win'); gain(40); } }
}
