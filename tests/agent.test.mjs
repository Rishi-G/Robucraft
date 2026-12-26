import './hooks.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
const { localPlan, parseReply } = await import('../src/ai/agent.js');
const { STRUCT, KINDS, compile, blockId } = await import('../src/ai/structures.js');
const { VoxelWorld, BLOCKS, Body, B } = await import('../src/core/voxel.js');
const kinds = t => localPlan(t).actions.map(a => a.op === 'build' ? a.what : a.op === 'spawn' ? a.kind : a.value ?? a.op);
const flat = () => { const w = new VoxelWorld(96, 60, 96); w.fill(0, 0, 0, 95, 14, 95, B.grass); return w; };

test('understands English, Hinglish and Hindi', () => {
  assert.deepEqual(kinds('Build a big castle and 3 houses'), ['castle', 'house', 'house', 'house']);
  assert.deepEqual(kinds('ek bada mandir aur do ghar banao'), ['mandir', 'house', 'house']);
  assert.deepEqual(kinds('एक मंदिर और फव्वारा बनाओ'), ['mandir', 'fountain']);
  assert.deepEqual(kinds('एक बड़ा पहाड़ और तीन पेड़ बनाओ'), ['mountain', 'tree', 'tree', 'tree']);
  assert.equal(localPlan('Build a big castle').actions[0].size, 4);
  assert.equal(localPlan('gold tower').actions[0].material, 'gold');
  assert.deepEqual(kinds('Snow village at night'), ['night', 'village']);
  assert.deepEqual(kinds('Drop 10 sheep and 20 coins'), ['sheep', 'coins']);
  assert.equal(localPlan('hello there').actions.length, 0);
});
test('every structure builds at every size with real blocks', () => {
  for (const k of KINDS) for (let s = 1; s <= 5; s++) { const w = flat(), out = compile({ op: 'build', what: k, size: s, turn: s & 3 }, w, 48, 48); assert.ok(out.length > 5, k + s); for (const [x, y, z, id] of out) { assert.ok(w.inside(x, y, z) && y > 0, k); assert.ok(id === 0 || BLOCKS[id], `${k} block ${id}`); } }
});
test('hostile or broken model output cannot break the world', () => {
  const r = parseReply('Sure! {"say":"ok","actions":[{"op":"box","w":1e9,"h":-4,"d":"x","material":"nope"},null,5,{"op":"build","what":"constructor"},{"op":"line","x2":99999}]} done');
  assert.equal(r.actions.length, 3); const w = flat(); for (const a of r.actions) assert.ok(compile(a, w, 20, 20).length <= 64 * 64 * 64);
  assert.throws(() => parseReply('{"say": broken}')); assert.equal(blockId('gold'), B.gold);
});
test('bodies stand on blocks and step up one, not two', () => {
  const w = flat(); w.fill(50, 15, 0, 60, 15, 95, B.stone); w.fill(55, 16, 0, 60, 18, 95, B.stone); const b = new Body(46, 15, 48); for (let i = 0; i < 200; i++) { b.vel.x = 5; b.vel.y -= .4; b.move(w, 1 / 60); }
  assert.ok(b.pos.y >= 15.99 && b.pos.y < 16.05, String(b.pos.y)); assert.ok(b.pos.x < 55);
});
