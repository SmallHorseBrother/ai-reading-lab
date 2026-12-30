const test = require('node:test');
const assert = require('node:assert/strict');
const { initial, restore, card, verify, evidence } = require('../practice/engine.js');

test('the session stores a marker, never the volatile card', () => {
  const state = initial();
  const inMemory = card('  夜读  ', ' 雨声 ', 'one');
  assert.equal(inMemory.book, '夜读');
  state.last = { kind: 'memory', ticket: inMemory.ticket };
  state.pending = true;
  const serialized = JSON.stringify(state);
  assert.doesNotMatch(serialized, /夜读|雨声/);
  const after = restore(JSON.parse(serialized));
  assert.equal(verify(after, card('旧书','旧页','old')), 'lost');
  assert.equal(verify(after, null), null);
  assert.deepEqual(after.trials, ['lost']);
});

test('invalid input or a stale card cannot count as a successful restore', () => {
  assert.throws(() => card('  ', '雨声', 'one'));
  assert.throws(() => card('书', 'x'.repeat(201), 'one'));
  for (const saved of [null, {}, card('夜读','雨声','old')]) {
    const state = initial();
    state.last = {kind:'local',ticket:'new'};
    state.pending = true;
    assert.equal(verify(state,saved),'miss');
    assert.equal(state.kept, false);
  }
});

test('four pieces of evidence require two real trials and two correct choices', () => {
  const state = initial();
  const flags = () => evidence(state).map(([,done]) => done);
  state.quiz.push(0); state.transfer.push(1);
  assert.deepEqual(flags(), [false,false,false,false]);
  state.last = {kind:'local',ticket:'new'};
  state.pending = true;
  verify(state,card('新书','新页','new'));
  assert.deepEqual(flags(), [false,false,true,false]);
  state.last = {kind:'memory',ticket:'again'};
  state.pending = true;
  verify(state,null);
  state.quiz.push(1); state.transfer.push(2);
  assert.deepEqual(flags(), [true,true,true,true]);
});

test('ignore unavailable or malformed browser progress', () => {
  for (const state of [null, {profile:'constructor'}, {...initial(),trials:['invalid']}]) {
    assert.deepEqual(restore(state), initial());
  }
});
