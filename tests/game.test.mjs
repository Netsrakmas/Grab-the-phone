import { test } from 'node:test';
import assert from 'node:assert/strict';
import { GrabTheMicGame, validateSetup, shuffled, MIN_PLAYERS, MAX_PLAYERS } from '../js/game.js';
import { PROMPTS, promptsForCategories } from '../js/prompts.js';

// Deterministic rng for reproducible tests.
function seededRng(seed = 42) {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

const PLAYERS = [{ name: 'Alex' }, { name: 'Sam' }, { name: 'Jo' }];
const ALL_CATEGORIES = ['mostLikely', 'sing', 'act', 'speech', 'confess', 'wildcard'];

function makeGame(overrides = {}) {
  return new GrabTheMicGame({
    players: PLAYERS,
    categories: ALL_CATEGORIES,
    rounds: 2,
    rng: seededRng(),
    ...overrides,
  });
}

/** Resolve the current prompt in the group's favor, whatever its type. */
function playTurn(game) {
  const prompt = game.currentPrompt;
  if (prompt.type === 'pass') {
    const target = game.players.find((p) => p.id !== game.holder.id);
    return game.awardTo(target.id);
  }
  return game.resolveChallenge(true);
}

// ── validateSetup ──────────────────────────────────────────────────────────

test('validateSetup accepts a sane setup', () => {
  assert.deepEqual(validateSetup({ players: PLAYERS, categories: ALL_CATEGORIES, rounds: 2 }), []);
});

test('validateSetup enforces player count', () => {
  assert.ok(validateSetup({ players: [{ name: 'Solo' }], categories: ALL_CATEGORIES, rounds: 2 }).length > 0);
  const tooMany = Array.from({ length: MAX_PLAYERS + 1 }, (_, i) => ({ name: `P${i}` }));
  assert.ok(validateSetup({ players: tooMany, categories: ALL_CATEGORIES, rounds: 2 }).length > 0);
});

test('validateSetup rejects blank, overlong and duplicate names', () => {
  assert.ok(validateSetup({ players: [{ name: '  ' }, { name: 'Sam' }], categories: ALL_CATEGORIES, rounds: 2 }).length > 0);
  assert.ok(validateSetup({ players: [{ name: 'x'.repeat(21) }, { name: 'Sam' }], categories: ALL_CATEGORIES, rounds: 2 }).length > 0);
  assert.ok(validateSetup({ players: [{ name: 'Sam' }, { name: 'sam' }], categories: ALL_CATEGORIES, rounds: 2 }).length > 0);
});

test('validateSetup requires at least one real category', () => {
  assert.ok(validateSetup({ players: PLAYERS, categories: [], rounds: 2 }).length > 0);
  assert.ok(validateSetup({ players: PLAYERS, categories: ['fake'], rounds: 2 }).length > 0);
});

test('validateSetup bounds rounds', () => {
  assert.ok(validateSetup({ players: PLAYERS, categories: ALL_CATEGORIES, rounds: 0 }).length > 0);
  assert.ok(validateSetup({ players: PLAYERS, categories: ALL_CATEGORIES, rounds: 11 }).length > 0);
  assert.ok(validateSetup({ players: PLAYERS, categories: ALL_CATEGORIES, rounds: 2.5 }).length > 0);
});

test('constructor throws on invalid setup', () => {
  assert.throws(() => new GrabTheMicGame({ players: [], categories: ALL_CATEGORIES, rounds: 2 }));
});

// ── Game flow ──────────────────────────────────────────────────────────────

test('a new game deals a prompt and starts unfinished', () => {
  const game = makeGame();
  assert.equal(game.finished, false);
  assert.ok(game.currentPrompt);
  assert.equal(game.turnsPlayed, 0);
  assert.equal(game.totalTurns, 6);
  assert.equal(game.round, 1);
});

test('players get trimmed names, ids and emoji', () => {
  const game = makeGame({ players: [{ name: '  Alex ' }, { name: 'Sam', emoji: '🐙' }] });
  assert.equal(game.players[0].name, 'Alex');
  assert.ok(game.players[0].emoji);
  assert.equal(game.players[1].emoji, '🐙');
  assert.deepEqual(game.players.map((p) => p.id), ['p1', 'p2']);
});

test('the mic rotates through every player each round', () => {
  const game = makeGame();
  const holders = [];
  while (!game.finished) {
    holders.push(game.holder.id);
    playTurn(game);
  }
  assert.equal(holders.length, 6);
  // Each of the 3 players holds the mic exactly twice over 2 rounds.
  for (const p of game.players) {
    assert.equal(holders.filter((h) => h === p.id).length, 2, `${p.id} holder count`);
  }
});

test('pass prompts award the chosen player and reject self-award', () => {
  const game = makeGame({ categories: ['mostLikely'] });
  const holder = game.holder;
  const other = game.players.find((p) => p.id !== holder.id);
  const points = game.currentPrompt.points;

  assert.throws(() => game.awardTo(holder.id), /cannot pick themselves/);
  assert.throws(() => game.awardTo('p99'), /Unknown player/);
  assert.throws(() => game.resolveChallenge(true), /pass prompt/);

  const result = game.awardTo(other.id);
  assert.equal(result.player.id, other.id);
  assert.equal(other.score, points);
  assert.equal(game.turnsPlayed, 1);
});

test('challenges score the holder on success and nothing on failure', () => {
  const game = makeGame({ categories: ['sing'] });

  const holder1 = game.holder;
  const points = game.currentPrompt.points;
  assert.throws(() => game.awardTo(game.players[0].id), /challenge/);
  game.resolveChallenge(true);
  assert.equal(holder1.score, points);

  const holder2 = game.holder;
  game.resolveChallenge(false);
  assert.equal(holder2.score, 0);
});

test('the game finishes after rounds × players turns', () => {
  const game = makeGame({ rounds: 1 });
  playTurn(game);
  playTurn(game);
  assert.equal(game.finished, false);
  playTurn(game);
  assert.equal(game.finished, true);
  assert.equal(game.currentPrompt, null);
  assert.throws(() => game.resolveChallenge(true), /finished/);
  assert.throws(() => game.awardTo(game.players[0].id), /finished/);
  assert.throws(() => game.skipPrompt(), /finished/);
});

// ── Deck behaviour ─────────────────────────────────────────────────────────

test('deck contains exactly the selected categories, shuffled', () => {
  const game = makeGame({ categories: ['sing', 'act'] });
  const expected = new Set(promptsForCategories(['sing', 'act']).map((p) => p.id));
  assert.equal(game.deck.length, expected.size);
  assert.ok(game.deck.every((id) => expected.has(id)));
});

test('no prompt repeats until the deck is exhausted', () => {
  const game = makeGame({ players: PLAYERS, categories: ['speech'], rounds: 5 });
  const deckSize = promptsForCategories(['speech']).length;
  const seen = [];
  // 15 turns (3 players × 5 rounds) < 18 speech prompts → all must be unique.
  assert.ok(game.totalTurns <= deckSize);
  while (!game.finished) {
    seen.push(game.currentPrompt.id);
    playTurn(game);
  }
  assert.equal(new Set(seen).size, seen.length);
});

test('an exhausted deck reshuffles without back-to-back repeats', () => {
  const game = makeGame({ categories: ['sing'], rounds: 10, players: PLAYERS.concat([{ name: 'Kim' }]) });
  // 4 players × 10 rounds = 40 turns > 18 sing prompts → forces reshuffles.
  let prev = null;
  while (!game.finished) {
    const id = game.currentPrompt.id;
    assert.notEqual(id, prev, 'same prompt served twice in a row');
    prev = id;
    playTurn(game);
  }
});

test('skipPrompt deals a different prompt and survives deck exhaustion', () => {
  const game = makeGame({ categories: ['confess'] });
  const deckSize = promptsForCategories(['confess']).length;
  let prev = game.currentPrompt.id;
  for (let i = 0; i < deckSize * 2; i++) {
    const next = game.skipPrompt();
    assert.ok(next, 'skip must always deal a prompt');
    assert.notEqual(next.id, prev, 'skip dealt the same prompt back');
    prev = next.id;
  }
  assert.equal(game.turnsPlayed, 0, 'skipping must not consume turns');
});

// ── Undo ───────────────────────────────────────────────────────────────────

test('undo restores scores, holder, prompt and turn counter', () => {
  const game = makeGame();
  const before = {
    holderId: game.holder.id,
    promptId: game.currentPrompt.id,
    deckPos: game.deckPos,
    scores: game.players.map((p) => p.score),
  };
  playTurn(game);
  assert.equal(game.undo(), true);
  assert.equal(game.holder.id, before.holderId);
  assert.equal(game.currentPrompt.id, before.promptId);
  assert.equal(game.deckPos, before.deckPos);
  assert.deepEqual(game.players.map((p) => p.score), before.scores);
  assert.equal(game.turnsPlayed, 0);
});

test('undo works on the final turn and un-finishes the game', () => {
  const game = makeGame({ rounds: 1 });
  while (!game.finished) playTurn(game);
  assert.equal(game.undo(), true);
  assert.equal(game.finished, false);
  assert.ok(game.currentPrompt);
  playTurn(game);
  assert.equal(game.finished, true);
});

test('undo on a fresh game is a no-op', () => {
  const game = makeGame();
  assert.equal(game.undo(), false);
});

test('undo after a failed challenge does not corrupt scores', () => {
  const game = makeGame({ categories: ['sing'] });
  const holder = game.holder;
  game.resolveChallenge(false);
  assert.equal(game.undo(), true);
  assert.equal(holder.score, 0);
  assert.equal(game.holder.id, holder.id);
});

// ── Standings ──────────────────────────────────────────────────────────────

test('standings sort by score and share ranks on ties', () => {
  const game = makeGame();
  game.players[0].score = 5;
  game.players[1].score = 5;
  game.players[2].score = 2;
  const standings = game.standings();
  assert.deepEqual(standings.map((p) => p.rank), [1, 1, 3]);
  assert.deepEqual(game.winners().map((p) => p.score), [5, 5]);
});

test('standings do not mutate player order', () => {
  const game = makeGame();
  game.players[2].score = 99;
  const idsBefore = game.players.map((p) => p.id);
  game.standings();
  assert.deepEqual(game.players.map((p) => p.id), idsBefore);
});

// ── Serialization ──────────────────────────────────────────────────────────

test('toJSON → fromJSON round-trips mid-game state', () => {
  const game = makeGame();
  playTurn(game);
  playTurn(game);
  game.skipPrompt();

  const restored = GrabTheMicGame.fromJSON(JSON.parse(JSON.stringify(game.toJSON())), seededRng(7));
  assert.equal(restored.holder.id, game.holder.id);
  assert.equal(restored.currentPrompt.id, game.currentPrompt.id);
  assert.equal(restored.turnsPlayed, game.turnsPlayed);
  assert.deepEqual(restored.players, game.players);
  assert.deepEqual(restored.deck, game.deck);
  assert.equal(restored.finished, game.finished);

  // The restored game must be fully playable to the end.
  while (!restored.finished) playTurn(restored);
  assert.equal(restored.turnsPlayed, restored.totalTurns);
});

test('fromJSON rejects corrupt or foreign saves', () => {
  assert.throws(() => GrabTheMicGame.fromJSON(null));
  assert.throws(() => GrabTheMicGame.fromJSON({ version: 999 }));
  assert.throws(() => GrabTheMicGame.fromJSON({ version: 1, players: 'nope', deck: [] }));
  const good = makeGame().toJSON();
  assert.throws(() => GrabTheMicGame.fromJSON({ ...good, currentPromptId: 'deleted-prompt' }));
});

test('fromJSON drops prompt ids that no longer exist in the deck data', () => {
  const data = makeGame().toJSON();
  data.deck = ['ghost-1', ...data.deck];
  const restored = GrabTheMicGame.fromJSON(data, seededRng());
  assert.ok(restored.deck.every((id) => PROMPTS.some((p) => p.id === id)));
});

// ── shuffled ───────────────────────────────────────────────────────────────

test('shuffled returns a permutation and leaves the input untouched', () => {
  const input = [1, 2, 3, 4, 5, 6, 7, 8];
  const out = shuffled(input, seededRng());
  assert.deepEqual(input, [1, 2, 3, 4, 5, 6, 7, 8]);
  assert.deepEqual(out.slice().sort((a, b) => a - b), input);
});

test('shuffled is deterministic for a fixed seed', () => {
  const a = shuffled([1, 2, 3, 4, 5], seededRng(1));
  const b = shuffled([1, 2, 3, 4, 5], seededRng(1));
  assert.deepEqual(a, b);
});

// ── Sanity on limits ───────────────────────────────────────────────────────

test('a max-size marathon game plays to completion', () => {
  const players = Array.from({ length: MAX_PLAYERS }, (_, i) => ({ name: `Player ${i + 1}` }));
  const game = new GrabTheMicGame({ players, categories: ALL_CATEGORIES, rounds: 5, rng: seededRng(3) });
  while (!game.finished) playTurn(game);
  assert.equal(game.turnsPlayed, MAX_PLAYERS * 5);
  const total = game.players.reduce((sum, p) => sum + p.score, 0);
  assert.ok(total > 0);
});

test(`minimum game: ${MIN_PLAYERS} players, 1 round`, () => {
  const game = new GrabTheMicGame({
    players: [{ name: 'A' }, { name: 'B' }],
    categories: ['mostLikely'],
    rounds: 1,
    rng: seededRng(9),
  });
  while (!game.finished) playTurn(game);
  assert.equal(game.turnsPlayed, 2);
});
