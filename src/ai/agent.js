// The builder agent. It turns a sentence into a list of actions.
// Without a key it uses the parser below (English, Hinglish and Hindi). With a key it asks a real LLM.
import { STRUCT, KINDS, blockId } from './structures.js';
import { BLOCKS } from '../core/voxel.js';
import { ANIMALS } from '../core/avatar.js';

const WORDS = {
  house: 'house home hut cottage cabin ghar makan makaan jhopdi घर मकान झोपड़ी हाउस', castle: 'castle fort palace kila qila mahal kingdom किला क़िला महल राजमहल कैसल', tower: 'tower minar minaar lighthouse टावर मीनार', tree: 'tree ped pedh पेड़ ट्री', forest: 'forest jungle woods जंगल', village: 'village town gaon gaav gaanv गांव गाँव विलेज', city: 'city shahar shehar शहर सिटी', skyscraper: 'skyscraper building buildings imarat बिल्डिंग इमारत', pyramid: 'pyramid पिरामिड', bridge: 'bridge pul पुल ब्रिज', road: 'road street sadak rasta सड़क रास्ता रोड', lake: 'lake pond jheel talab talaab झील तालाब', pool: 'pool swimming पूल', mountain: 'mountain hill pahad pahaad pahadi पहाड़ पहाड़ी', volcano: 'volcano jwalamukhi ज्वालामुखी', wall: 'wall deewar diwar दीवार', fountain: 'fountain fawwara fuhara फव्वारा', temple: 'temple parthenon', mandir: 'mandir shiva shiv मंदिर मन्दिर', garden: 'garden flowers bagicha bageecha phool बगीचा फूल', stairs: 'stairs staircase seedhi सीढ़ी सीढ़ियाँ', statue: 'statue murti मूर्ति', portal: 'portal gate darwaza दरवाज़ा दरवाजा पोर्टल', arena: 'arena stadium colosseum maidan स्टेडियम मैदान', maze: 'maze labyrinth bhulbhulaiya भूलभुलैया', rocket: 'rocket spaceship रॉकेट', ship: 'ship boat jahaz naav जहाज जहाज़ नाव', rainbow: 'rainbow indradhanush इंद्रधनुष', car: 'car gaadi gadi गाड़ी कार',
};
const MATS = { red: 'red laal lal लाल', blue: 'blue neela neela neeli नीला नीली', yellow: 'yellow peela peeli पीला पीली', green: 'green hara hari हरा हरी', pink: 'pink gulabi गुलाबी', purple: 'purple violet baingani बैंगनी', orange: 'orange narangi bhagwa नारंगी भगवा', white: 'white safed सफेद सफ़ेद', black: 'black kala kaala काला काली', gold: 'gold golden sona sone सोने सोना', ice: 'ice', snow: 'snow snowy barf बर्फ बर्फ़', glass: 'glass sheesha kaanch शीशा कांच', brick: 'brick eent ईंट', marble: 'marble sangmarmar संगमरमर', planks: 'wood wooden lakdi लकड़ी', stone: 'stone patthar पत्थर', obsidian: 'obsidian', crystal: 'crystal diamond heera हीरा हीरे', lava: 'lava लावा', sand: 'sand ret रेत' };
const NUM = { a: 1, an: 1, one: 1, ek: 1, 'एक': 1, two: 2, do: 2, 'दो': 2, three: 3, teen: 3, 'तीन': 3, four: 4, char: 4, chaar: 4, 'चार': 4, five: 5, paanch: 5, panch: 5, 'पांच': 5, 'पाँच': 5, six: 6, chhe: 6, 'छह': 6, ten: 10, das: 10, 'दस': 10 };
const BIG = 'big large tall bada badaa badi bade great बड़ा बड़ी बड़े ऊंचा', HUGE = 'huge giant massive enormous mega vishal बहुत विशाल', SMALL = 'small tiny little mini chota chhota choti छोटा छोटी';
const ANI = { sheep: 'sheep bhed भेड़', cow: 'cow cows gaay gai गाय', dog: 'dog dogs kutta kutte puppy कुत्ता कुत्ते', pig: 'pig suar', chicken: 'chicken hen murgi मुर्गी', fox: 'fox lomdi लोमड़ी' };
const has = (t, list) => { const w = list.split(' '); return t.find(x => w.some(k => x === k || x === k + 's' || x === k + 'es')); };
const pick = (t, dict) => Object.keys(dict).find(k => has(t, dict[k]));
export const IDEAS = ['Build a big castle and 3 houses', 'एक मंदिर और फव्वारा बनाओ', 'Snow village at night', 'ek volcano aur jungle banao', 'Drop 10 sheep and 20 coins', 'Make a rocket, low gravity'];

export function localPlan(text) {
  const actions = [], said = [], all = text.toLowerCase().normalize('NFC'), tk = s => s.split(/[^\p{L}\p{M}\p{N}]+/u).filter(Boolean), T = tk(all);
  if (/\bundo\b|वापस|wapas/.test(all)) return { say: 'Undone.', actions: [{ op: 'undo' }] };
  if (has(T, 'night raat midnight रात')) { actions.push({ op: 'sky', value: 'night' }); said.push('night sky'); } else if (has(T, 'sunset shaam evening शाम')) { actions.push({ op: 'sky', value: 'sunset' }); said.push('sunset'); } else if (has(T, 'daytime morning subah sunny सुबह दिन')) { actions.push({ op: 'sky', value: 'day' }); said.push('daylight'); }
  if (has(T, 'rain rainy barish baarish बारिश')) { actions.push({ op: 'weather', value: 'rain' }); said.push('rain'); } else if (has(T, 'snowfall snowing barfbari बर्फबारी')) { actions.push({ op: 'weather', value: 'snow' }); said.push('snowfall'); } else if (/clear (sky|weather)|stop (rain|snow)/.test(all)) { actions.push({ op: 'weather', value: 'clear' }); said.push('clear weather'); }
  if (/low gravity|moon gravity|कम gravity|kam gravity|zero gravity/.test(all)) { actions.push({ op: 'gravity', value: .35 }); said.push('low gravity'); } else if (/normal gravity/.test(all)) { actions.push({ op: 'gravity', value: 1 }); said.push('normal gravity'); }
  for (const cl of all.split(/,|;|\n|\+|।|\.\s|\b(?:and|aur|or|phir|then|with|plus)\b|(?<!\p{L})(?:और|फिर|साथ)(?!\p{L})/u)) {
    const t = tk(cl); if (!t.length) continue; const mat = pick(t, MATS), size = has(t, HUGE) ? 5 : has(t, BIG) ? 4 : has(t, SMALL) ? 1 : 2;
    const kinds = t.map(x => pick([x], WORDS)).filter(Boolean), ani = t.map(x => pick([x], ANI)).filter(Boolean), digit = cl.match(/\d+/), before = i => NUM[t[i - 1]] || NUM[t[i - 2]];
    const dir = has(t, 'behind peeche पीछे') ? 'back' : has(t, 'left baayen bayen बाएं बाएँ') ? 'left' : has(t, 'right daayen dayen दाएं दाएँ') ? 'right' : undefined;
    for (const k of new Set(kinds)) { const i = t.findIndex(x => pick([x], WORDS) === k), n = Math.min(12, digit ? +digit[0] : before(i) || 1); for (let q = 0; q < n; q++) actions.push({ op: 'build', what: k, size, material: k === 'temple' && !mat ? undefined : mat, dir }); said.push(n > 1 ? `${n} x ${k}` : `${size > 3 ? 'big ' : ''}${mat ? mat + ' ' : ''}${k}`); }
    for (const k of new Set(ani)) { const n = Math.min(30, digit ? +digit[0] : 4); actions.push({ op: 'spawn', kind: k, count: n }); said.push(`${n} ${k}`); }
    if (has(t, 'animals janwar जानवर')) { for (const k of ANIMALS) actions.push({ op: 'spawn', kind: k, count: 2 }); said.push('some animals'); }
    if (has(t, 'coin coins sikka sikke सिक्के सिक्का')) { const n = Math.min(60, digit ? +digit[0] : 15); actions.push({ op: 'coins', count: n }); said.push(`${n} coins to collect`); }
  }
  if (!actions.length) return { say: 'I didn\'t catch anything I can build there. Try naming things, like "castle", "village", "मंदिर" or "pahad". For free-form ideas, connect an AI model with the "Model" button.', actions: [] };
  return { say: 'On it: ' + said.join(', ') + '.', actions };
}

const SYSTEM = ctx => `You are Bit, the building agent inside a voxel sandbox game. The player asks for things and you answer ONLY with one JSON object:
{"say":"one short friendly sentence in the player's language","actions":[...]}
Actions:
{"op":"build","what":one of ${KINDS.join('|')},"x":int,"z":int,"size":1-5,"material":block?,"roof":block?,"turn":0-3}
{"op":"box","x","y","z","w","h","d","material","hollow":bool}  {"op":"sphere","x","y","z","r","material","hollow"}  {"op":"cylinder","x","y","z","r","h","material","hollow","cone":bool}  {"op":"line","x","y","z","x2","y2","z2","material"}
{"op":"sky","value":day|sunset|night|frost|ember|void|jungle|candy} {"op":"weather","value":clear|rain|snow} {"op":"gravity","value":0.2-2}
{"op":"spawn","kind":${ANIMALS.join('|')},"count":1-30} {"op":"coins","count":1-60} {"op":"undo"}
x and z are offsets in blocks from the player: +z is straight ahead, +x is to the player's right. y is height above the ground (0 = on the ground). Shapes are centred on x,z and rise from y. Material "air" removes blocks.
Blocks: ${BLOCKS.filter(Boolean).map(b => b.name.toLowerCase()).join(', ')}.
Room: keep x and z between -${ctx.reach} and ${ctx.reach}, z at least 8, heights under ${ctx.height}. Player is ${1.8} blocks tall. At most 60 actions.
If the thing is not in the "what" list, design it yourself from shapes with several colours so it is clearly recognisable. Space separate things out. If the player only chats, reply with an empty actions list.`;

export const PROVIDERS = {
  local: { name: 'Built-in (no key)' },
  claude: { name: 'Claude', model: 'claude-sonnet-5-6', hint: 'Key from platform.claude.com', async call(key, model, sys, msgs) { const r = await post('https://api.anthropic.com/v1/messages', { 'x-api-key': key, 'anthropic-version': '2023-06-01', 'anthropic-dangerous-direct-browser-access': 'true' }, { model, max_tokens: 6000, system: sys, messages: msgs }); return r.content.map(c => c.text || '').join(''); } },
  gemini: { name: 'Gemini', model: 'gemini-flash-latest', hint: 'Key from aistudio.google.com', async call(key, model, sys, msgs) { const r = await post(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`, { 'x-goog-api-key': key }, { systemInstruction: { parts: [{ text: sys }] }, contents: msgs.map(m => ({ role: m.role === 'user' ? 'user' : 'model', parts: [{ text: m.content }] })), generationConfig: { responseMimeType: 'application/json' } }); return r.candidates?.[0]?.content?.parts?.map(p => p.text || '').join('') || ''; } },
  openai: { name: 'OpenAI', model: '', hint: 'Key from platform.openai.com. Type the model name you use.', call: (k, m, s, q) => chat('https://api.openai.com/v1/chat/completions', k, m, s, q) },
  openrouter: { name: 'OpenRouter', model: 'openrouter/auto', hint: 'One key for many models, from openrouter.ai', call: (k, m, s, q) => chat('https://openrouter.ai/api/v1/chat/completions', k, m, s, q) },
};
async function chat(url, key, model, sys, msgs) { const r = await post(url, { Authorization: 'Bearer ' + key }, { model, messages: [{ role: 'system', content: sys }, ...msgs] }); return r.choices?.[0]?.message?.content || ''; }
async function post(url, headers, body) {
  const c = new AbortController(), t = setTimeout(() => c.abort(), 90000);
  try { const r = await fetch(url, { method: 'POST', signal: c.signal, headers: { 'content-type': 'application/json', ...headers }, body: JSON.stringify(body) }); if (!r.ok) { const e = await r.json().catch(() => ({})); throw new Error(r.status === 401 || r.status === 403 ? 'The key was not accepted.' : r.status === 429 ? 'The model is rate limited right now.' : r.status === 404 ? 'That model name was not found.' : String(e.error?.message || 'Error ' + r.status).slice(0, 160)); } return await r.json(); } finally { clearTimeout(t); }
}
// The key stays in this tab's memory. It is never written to storage, saved worlds or share links.
export const llm = { provider: 'local', key: '', model: '' };
let host; // When the page is hosted as a Claude artifact, the viewer's own Claude can answer without a key.
export async function hostModel() { if (host === undefined) { try { host = await globalThis.claude?.use?.('sample') || null; } catch { host = null; } } return host; }

export function parseReply(txt) {
  const a = txt.indexOf('{'), b = txt.lastIndexOf('}'); if (a < 0 || b <= a) return { say: txt.trim().slice(0, 400) || 'I got an empty answer.', actions: [] };
  let o; try { o = JSON.parse(txt.slice(a, b + 1)); } catch { throw new Error('The model\'s answer wasn\'t readable.'); }
  return { say: String(o.say || 'Done.').slice(0, 400), actions: (Array.isArray(o.actions) ? o.actions : []).filter(q => q && typeof q === 'object' && typeof q.op === 'string').slice(0, 60) };
}
export async function plan(text, ctx, history = []) {
  const sys = SYSTEM(ctx), msgs = [...history.slice(-6), { role: 'user', content: text }];
  try {
    if (llm.provider === 'host') { const s = await hostModel(); if (!s) throw new Error('Claude is not available here.'); const r = await s([{ role: 'user', content: sys + '\n\nConversation so far:\n' + msgs.map(m => m.role + ': ' + m.content).join('\n') + '\n\nReply with the JSON object only.' }], { cache: false }); return { ...parseReply(r.text), llm: true }; }
    const p = PROVIDERS[llm.provider]; if (p?.call && llm.key) return { ...parseReply(await p.call(llm.key, llm.model || p.model, sys, msgs)), llm: true };
  } catch (e) { const l = localPlan(text), why = e?.name === 'AbortError' ? 'The model took too long.' : e instanceof TypeError ? 'I couldn\'t reach the model.' : e?.message || 'The model failed.'; return { ...l, say: `${why} ${l.actions.length ? 'I used the built-in builder instead. ' : ''}${l.say}` }; }
  return localPlan(text);
}
export const spacing = a => a.op === 'build' && STRUCT[a.what] ? STRUCT[a.what].r(Math.max(1, Math.min(5, a.size || 2))) : a.r || Math.ceil(Math.max(a.w || 4, a.d || 4) / 2);
export { blockId };
