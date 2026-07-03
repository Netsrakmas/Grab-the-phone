import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PROMPTS, CATEGORIES, promptsForCategories, getPrompt } from '../js/prompts.js';

const CATEGORY_IDS = CATEGORIES.map((c) => c.id);

test('every prompt is well-formed', () => {
  for (const p of PROMPTS) {
    assert.ok(typeof p.id === 'string' && p.id.length > 0, `prompt missing id: ${JSON.stringify(p)}`);
    assert.ok(CATEGORY_IDS.includes(p.category), `${p.id}: unknown category ${p.category}`);
    assert.ok(p.type === 'pass' || p.type === 'challenge', `${p.id}: bad type ${p.type}`);
    assert.ok(typeof p.text === 'string' && p.text.trim().length >= 10, `${p.id}: text too short`);
    assert.ok(Number.isInteger(p.points) && p.points >= 1 && p.points <= 5, `${p.id}: bad points`);
    if (p.type === 'challenge' && p.seconds != null) {
      assert.ok(Number.isInteger(p.seconds) && p.seconds >= 5 && p.seconds <= 120, `${p.id}: bad seconds`);
    }
    if (p.type === 'pass') {
      assert.ok(p.seconds == null || p.seconds === undefined, `${p.id}: pass prompts cannot be timed`);
    }
  }
});

test('prompt ids are unique', () => {
  const ids = PROMPTS.map((p) => p.id);
  assert.equal(new Set(ids).size, ids.length);
});

test('prompt texts are unique', () => {
  const texts = PROMPTS.map((p) => p.text);
  assert.equal(new Set(texts).size, texts.length);
});

test('every category has a healthy prompt supply', () => {
  for (const cat of CATEGORIES) {
    const count = PROMPTS.filter((p) => p.category === cat.id).length;
    assert.ok(count >= 15, `${cat.id} only has ${count} prompts (need ≥ 15)`);
  }
});

test('the full deck comfortably covers a max-size game', () => {
  // 12 players × 5 rounds = 60 turns; the full deck should cover it without repeats.
  assert.ok(PROMPTS.length >= 60, `deck has ${PROMPTS.length} prompts, need ≥ 60`);
});

test('promptsForCategories filters correctly', () => {
  const sing = promptsForCategories(['sing']);
  assert.ok(sing.length > 0);
  assert.ok(sing.every((p) => p.category === 'sing'));

  const both = promptsForCategories(['sing', 'act']);
  assert.equal(both.length, promptsForCategories(['sing']).length + promptsForCategories(['act']).length);

  assert.deepEqual(promptsForCategories([]), []);
  assert.deepEqual(promptsForCategories(['nope']), []);
});

test('getPrompt looks up by id', () => {
  const first = PROMPTS[0];
  assert.equal(getPrompt(first.id), first);
  assert.equal(getPrompt('missing-id'), null);
});
