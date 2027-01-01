// All sound is synthesised, so there are no audio files to download.
import { save } from './save.js';
let ac, master, musicBus, noiseBuf, timer, song, step = 0, next = 0;
export function unlock() {
  if (!ac) { try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch { return; }
    master = ac.createGain(); master.gain.value = .5; master.connect(ac.destination); musicBus = ac.createGain(); musicBus.gain.value = .32; musicBus.connect(master);
    noiseBuf = ac.createBuffer(1, ac.sampleRate * .6, ac.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
  if (ac.state === 'suspended') ac.resume().catch(() => { });
}
function tone(f, dur, type = 'square', vol = .2, to = f, bus = master, at = ac.currentTime) { const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, at); o.frequency.exponentialRampToValueAtTime(Math.max(20, to), at + dur); g.gain.setValueAtTime(vol, at); g.gain.exponentialRampToValueAtTime(.001, at + dur); o.connect(g).connect(bus); o.start(at); o.stop(at + dur); }
function hiss(dur, vol, freq, type = 'lowpass', bus = master, at = ac.currentTime) { const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noiseBuf; f.type = type; f.frequency.value = freq; g.gain.setValueAtTime(vol, at); g.gain.exponentialRampToValueAtTime(.001, at + dur); s.connect(f).connect(g).connect(bus); s.start(at); s.stop(at + dur); }
const FX = {
  jump: () => tone(260, .16, 'square', .1, 520), land: () => hiss(.1, .2, 400), swing: () => hiss(.14, .22, 1800, 'bandpass'), hit: () => { hiss(.12, .5, 900); tone(170, .12, 'square', .2, 60); },
  heavy: () => { hiss(.35, .7, 320); tone(90, .35, 'sine', .6, 34); }, hurt: () => tone(210, .22, 'sawtooth', .2, 80), coin: () => { tone(880, .07, 'square', .1); tone(1320, .16, 'square', .1, 1320, master, ac.currentTime + .07); },
  place: () => tone(420, .07, 'triangle', .3, 300), break: () => hiss(.13, .4, 1300), click: () => tone(620, .05, 'triangle', .2, 760), zap: () => tone(1200, .22, 'sawtooth', .1, 200), roll: () => hiss(.22, .2, 700),
  boost: () => { hiss(.5, .3, 2400, 'bandpass'); tone(160, .5, 'sawtooth', .13, 620); }, win: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, .3, 'square', .12, f, master, ac.currentTime + i * .12)), lose: () => [392, 330, 262].forEach((f, i) => tone(f, .34, 'triangle', .22, f, master, ac.currentTime + i * .18)),
  crash: () => { hiss(.4, .7, 600); tone(120, .3, 'square', .2, 40); }, gate: () => { tone(110, .9, 'sine', .4, 330); hiss(.8, .25, 500); }, grind: () => { hiss(.35, .32, 4200, 'bandpass'); tone(720, .3, 'sawtooth', .06, 1100); }, whirl: () => { hiss(.26, .28, 2600, 'bandpass'); tone(300, .25, 'triangle', .16, 780); }, hover: () => tone(240, .7, 'sawtooth', .07, 520), boing: () => tone(190, .32, 'sine', .5, 760), pop: () => { tone(900, .08, 'square', .16, 200); hiss(.06, .3, 3000, 'highpass'); }, crate: () => { hiss(.16, .5, 1500); tone(320, .1, 'square', .14, 120); }, bell: () => { tone(1046, .7, 'sine', .28, 1040); tone(1568, .5, 'sine', .14, 1560); }, drum: () => { tone(160, .28, 'sine', .7, 60); hiss(.05, .3, 1200); }, save: () => [659, 880, 1175, 1568].forEach((f, i) => tone(f, .22, 'triangle', .22, f, master, ac.currentTime + i * .08)),
  skid: () => hiss(.16, .22, 2600, 'bandpass'), step: () => hiss(.045, .1, 520 + Math.random() * 260), splash: () => { hiss(.4, .4, 1400); tone(420, .2, 'sine', .1, 160); }, horn: () => { tone(370, .3, 'square', .1); tone(466, .3, 'square', .08); }, paw: () => { tone(105, .07, 'sine', .3, 60); hiss(.04, .1, 420); }, item: () => [784, 988, 1318].forEach((f, i) => tone(f, .1, 'square', .1, f, master, ac.currentTime + i * .05)),
  thunder: () => { hiss(.6, .8, 900); [0, .22, .5, .9].forEach((d, i) => hiss(1.1, .6 - i * .1, 210 - i * 30, 'lowpass', master, ac.currentTime + d)); tone(62, 1.7, 'sine', .5, 28); },
  crack: () => { hiss(.16, 1, 3200, 'highpass'); hiss(.5, 1, 1500); [0, .12, .4, .8].forEach((d, i) => hiss(1.3, .7 - i * .1, 240 - i * 35, 'lowpass', master, ac.currentTime + d)); tone(54, 2, 'sine', .6, 24); },
  tick: () => tone(900, .05, 'square', .08), roar: () => { tone(95, 1, 'sawtooth', .32, 42); hiss(.9, .35, 260); },
};
// Notes that climb as you chain pickups, and the musical floor in the hub
const PENTA = [0, 2, 4, 7, 9]; export const note = (i, vol = .16, type = 'triangle') => { if (ac && save.sound && ac.state === 'running') tone(523 * 2 ** ((PENTA[i % 5] + 12 * Math.floor(i / 5)) / 12), .3, type, vol); };
export const sfx = n => { if (ac && save.sound && ac.state === 'running') FX[n]?.(); };
// Rain and wind: two loops of filtered noise whose loudness follows the weather
let amb; export function ambience(rain, wind) { if (!ac || ac.state !== 'running') return; if (!save.sound) rain = wind = 0; if (!amb) { if (rain + wind < .01) return; const mk = (type, f) => { const s = ac.createBufferSource(), q = ac.createBiquadFilter(), g = ac.createGain(); const n = ac.sampleRate * 3, b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; for (let i = 0; i < 2000; i++) d[i] = d[i] * i / 2000 + d[n - 2000 + i] * (1 - i / 2000); s.buffer = b; s.loop = true; s.loopEnd = (n - 2000) / ac.sampleRate; q.type = type; q.frequency.value = f; g.gain.value = 0; s.connect(q).connect(g).connect(master); s.start(); return { q, g }; }; amb = { r: mk('highpass', 2200), l: mk('lowpass', 420), w: mk('bandpass', 360) }; } const t = ac.currentTime; amb.r.g.gain.setTargetAtTime(rain * .11, t, .5); amb.l.g.gain.setTargetAtTime(rain * .16, t, .5); amb.w.g.gain.setTargetAtTime(Math.min(1, wind) * .3, t, .6); amb.w.q.frequency.setTargetAtTime(300 + Math.sin(t * .7) * 120 + Math.sin(t * 1.9) * 60, t, .4); }
// Engine hum for the vehicles
let eng; export function engine(speed) { if (!ac) return; if (speed == null || !save.sound) { if (eng) { eng.g.gain.value = 0; eng.o.stop(); eng = null; } return; } if (!eng) { const o = ac.createOscillator(), g = ac.createGain(), f = ac.createBiquadFilter(); o.type = 'sawtooth'; f.type = 'lowpass'; f.frequency.value = 500; g.gain.value = .05; o.connect(f).connect(g).connect(master); o.start(); eng = { o, g, f }; } eng.o.frequency.value = 45 + speed * 2.6; eng.f.frequency.value = 300 + speed * 16; }
// Songs: scale degrees per step. The story uses a flat second and raised seventh over a drone.
const S = { major: [0, 2, 4, 7, 9], epic: [0, 1, 4, 5, 7, 8, 11], minor: [0, 3, 5, 7, 10] };
const SONGS = {
  hub: { bpm: 104, root: 57, sc: 'major', lead: '0.2.4.2.3.1.2.0.', bass: '0...0...3...2...', drum: 'k.h.s.h.k.h.s.hh' },
  story: { bpm: 84, root: 50, sc: 'epic', lead: '0...1.0.4...3.2.', bass: '0.......0...4...', drum: 'k..k..k.s..k..k.', drone: 1 },
  boss: { bpm: 142, root: 50, sc: 'epic', lead: '0.0.1.4.5.4.1.0.', bass: '0.0.0.0.1.1.4.4.', drum: 'k.k.s.k.k.k.s.ss', drone: 1 },
  race: { bpm: 150, root: 52, sc: 'minor', lead: '0.2.3.4.3.2.4.0.', bass: '0.0.0.0.2.2.3.3.', drum: 'k.h.s.h.k.k.s.h.' },
  temple: { bpm: 96, root: 53, sc: 'minor', lead: '0..2..3...4.2...', bass: '0.....0...3.....', drum: 'k..h..k.h.s..h..' },
  coast: { bpm: 124, root: 60, sc: 'major', lead: '0.2.4.3.2.4.5.4.', bass: '0..0..0.3..3..2.', drum: 'k.hhs.h.k.hhs.hs' },
  bazaar: { bpm: 116, root: 57, sc: 'epic', lead: '0.1.2.4.3.2.1.0.', bass: '0..0..4.0..0..3.', drum: 'k.ks.kk.k.ks.kss', drone: 1 },
  dino: { bpm: 152, root: 50, sc: 'minor', lead: '0.0.3.2.4.3.2.0.', bass: '0.0.0.0.3.3.2.2.', drum: 'k.k.s.k.k.k.s.ss' },
  orbit: { bpm: 128, root: 54, sc: 'minor', lead: '0.4.2.4.3.4.2.5.', bass: '0.0.3.3.0.0.2.2.', drum: 'k.h.k.hsk.h.k.hs' },
  carnival: { bpm: 132, root: 62, sc: 'major', lead: '4.3.2.0.2.3.4.4.', bass: '0...3...0...2...', drum: 'k.hhs.hhk.hhs.hh' },
  build: { bpm: 80, root: 60, sc: 'major', lead: '0...3...2...4...', bass: '0.......3.......', drum: '................' },
};
export function music(name) {
  song = SONGS[name] || null; step = 0; if (ac) next = ac.currentTime + .1;
  if (!timer) timer = setInterval(() => {
    if (!ac || ac.state !== 'running' || !song || !save.music || document.hidden) { if (ac) next = ac.currentTime + .1; return; }
    while (next < ac.currentTime + .2) {
      const i = step % 16, bar = Math.floor(step / 16), sc = S[song.sc], note = (d, oct) => 440 * 2 ** ((song.root + sc[d % sc.length] + 12 * (oct + Math.floor(d / sc.length)) - 69) / 12), l = song.lead[i], b = song.bass[i], k = song.drum[i], len = 60 / song.bpm / 2;
      if (l !== '.' && bar % 4 !== 3) tone(note(+l + (bar % 2), 1), len * 1.8, 'triangle', .3, note(+l + (bar % 2), 1), musicBus, next);
      if (b !== '.') tone(note(+b, -1), len * 2.6, 'sawtooth', .16, note(+b, -1), musicBus, next);
      if (k === 'k') tone(130, .16, 'sine', .8, 42, musicBus, next); if (k === 's') hiss(.13, .34, 1700, 'highpass', musicBus, next); if (k === 'h') hiss(.04, .16, 6500, 'highpass', musicBus, next);
      if (song.drone && i === 0) { tone(note(0, -1), len * 16, 'triangle', .22, note(0, -1), musicBus, next); tone(note(4, -1), len * 16, 'triangle', .1, note(4, -1), musicBus, next); }
      step++; next += len;
    }
  }, 60);
}
