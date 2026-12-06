
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createBattle, nextTurn, queueBonusTurn, takeTurn} from './engine.mjs';
const unit = (id, speed, tm = 0) => ({id, speed, tm, abilities: [{id:'basic',kind:'basic',cooldown:0},{id:'s1',kind:'special',cooldown:2},{id:'s2',kind:'special',cooldown:3}]});
test('speed, accumulated meter and overflow choose the next turn', () => {
  const b = createBattle([[unit('a', 100, 90)], [unit('b', 200, 90)]]);
  assert.equal(nextTurn(b).unit.id, 'b'); assert.equal(b.units[0].tm, 95);
  b.units[1].tm = 150; assert.equal(nextTurn(b).unit.tm, 50);
});
test('ties are reproducible and explicitly unsupported', () => {
  const b = createBattle([[unit('z', 100)], [unit('a',100)]]);
  assert.equal(nextTurn(b).unit.id, 'a'); assert.equal(b.reliable, false); assert.ok(b.unsupported.includes('game tie-breaking'));
});
test('bonus turn takes priority without consuming meter', () => {
  const b = createBattle([[unit('a',100, 20)], [unit('b',200, 90)]]);
  queueBonusTurn(b,'a'); assert.equal(nextTurn(b).bonus,true); assert.equal(b.units[0].tm,20);
  assert.equal(nextTurn(b).unit.id,'b');
});
test('default special priority, cooldown tick and independent policies', () => {
  const b = createBattle([[unit('a',100,100)], [unit('b',100,100)]]);
  const policies = [{abilities:{a:['basic']},target:'b'}, {abilities:{b:['s1','basic']},target:'a'}];
  assert.deepEqual([takeTurn(b,policies).ability,takeTurn(b,policies).ability],['basic','s1']);
  b.units[0].tm=100; assert.equal(takeTurn(b).ability,'s2');
  b.units[1].tm=100; assert.equal(takeTurn(b).ability,'s2');
  b.units[1].tm=100; assert.equal(takeTurn(b).ability,'s1');
});
test('reject invalid input and impossible target', () => {
  assert.throws(() => createBattle([[unit('a',0)], [unit('b',1)]]));
  assert.throws(() => createBattle([[unit('a',1)], [unit('a',1)]]));
  const b = createBattle([[unit('a',1,100)], [unit('b',1)]]);
  assert.throws(() => takeTurn(b,[{target:'missing'},{}]));
});

