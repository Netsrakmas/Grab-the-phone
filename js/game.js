// Pure game engine for Grab the Mic. No DOM, no timers, no storage —
// everything here is deterministic given an injected rng, which is what
// makes it unit-testable.

import { promptsForCategories, getPrompt, CATEGORIES } from './prompts.js';

export const SAVE_VERSION = 1;
export const MIN_PLAYERS = 2;
export const MAX_PLAYERS = 12;
export const MIN_ROUNDS = 1;
export const MAX_ROUNDS = 10;

export const PLAYER_EMOJI = ['🎤', '🌟', '🔥', '🦄', '🐸', '🍕', '🚀', '🎩', '🐙', '🍩', '⚡', '🎸'];

const VALID_CATEGORY_IDS = new Set(CATEGORIES.map((c) => c.id));

function defaultRng() {
  return Math.random();
}

export function shuffled(items, rng = defaultRng) {
  const arr = items.slice();
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function validateSetup({ players, categories, rounds }) {
  const errors = [];

  const names = (players ?? []).map((p) => (p.name ?? '').trim());
  if (names.length < MIN_PLAYERS) errors.push(`You need at least ${MIN_PLAYERS} players.`);
  if (names.length > MAX_PLAYERS) errors.push(`Maximum ${MAX_PLAYERS} players.`);
  if (names.some((n) => n.length === 0)) errors.push('Every player needs a name.');
  if (names.some((n) => n.length > 20)) errors.push('Names must be 20 characters or fewer.');
  const lower = names.map((n) => n.toLowerCase());
  if (new Set(lower).size !== lower.length) errors.push('Player names must be unique.');

  const cats = (categories ?? []).filter((c) => VALID_CATEGORY_IDS.has(c));
  if (cats.length === 0) errors.push('Pick at least one category.');

  if (!Number.isInteger(rounds) || rounds < MIN_ROUNDS || rounds > MAX_ROUNDS) {
    errors.push(`Rounds must be between ${MIN_ROUNDS} and ${MAX_ROUNDS}.`);
  }

  return errors;
}

export class GrabTheMicGame {
  /**
   * @param {object} opts
   * @param {{name: string, emoji?: string}[]} opts.players
   * @param {string[]} opts.categories
   * @param {number} opts.rounds  full rounds; every player holds the mic once per round
   * @param {() => number} [opts.rng]
   */
  constructor({ players, categories, rounds, rng } = {}) {
    this.rng = rng ?? defaultRng;
    if (players === undefined && categories === undefined) return; // fromJSON path

    const errors = validateSetup({ players, categories, rounds });
    if (errors.length) {
      const err = new Error(errors.join(' '));
      err.validationErrors = errors;
      throw err;
    }

    this.players = players.map((p, i) => ({
      id: `p${i + 1}`,
      name: p.name.trim(),
      emoji: p.emoji || PLAYER_EMOJI[i % PLAYER_EMOJI.length],
      score: 0,
    }));
    this.categories = categories.filter((c) => VALID_CATEGORY_IDS.has(c));
    this.rounds = rounds;
    this.totalTurns = rounds * this.players.length;
    this.turnsPlayed = 0;
    this.holderIndex = Math.floor(this.rng() * this.players.length);
    this.deck = shuffled(promptsForCategories(this.categories).map((p) => p.id), this.rng);
    this.deckPos = 0;
    this.currentPromptId = null;
    this.history = [];
    this.finished = false;
    this._draw();
  }

  get holder() {
    return this.players[this.holderIndex];
  }

  get currentPrompt() {
    return this.currentPromptId ? getPrompt(this.currentPromptId) : null;
  }

  get round() {
    return Math.min(this.rounds, Math.floor(this.turnsPlayed / this.players.length) + 1);
  }

  get turnInRound() {
    return (this.turnsPlayed % this.players.length) + 1;
  }

  _draw() {
    if (this.deckPos >= this.deck.length) {
      // Deck exhausted: reshuffle, but never serve the same prompt twice in a row.
      const last = this.currentPromptId;
      let next = shuffled(this.deck, this.rng);
      if (next.length > 1 && next[0] === last) {
        [next[0], next[next.length - 1]] = [next[next.length - 1], next[0]];
      }
      this.deck = next;
      this.deckPos = 0;
    }
    this.currentPromptId = this.deck[this.deckPos];
    this.deckPos += 1;
  }

  /** Swap the current prompt for the next one in the deck. */
  skipPrompt() {
    this._assertActive();
    this._draw();
    return this.currentPrompt;
  }

  /** Resolve a 'pass' prompt: the chosen player scores. */
  awardTo(playerId) {
    this._assertActive();
    const prompt = this.currentPrompt;
    if (prompt.type !== 'pass') throw new Error('Current prompt is a challenge — use resolveChallenge().');
    const player = this.players.find((p) => p.id === playerId);
    if (!player) throw new Error(`Unknown player: ${playerId}`);
    if (player.id === this.holder.id) throw new Error('The mic holder cannot pick themselves.');

    const points = prompt.points ?? 1;
    player.score += points;
    this._commitTurn({ promptId: prompt.id, holderId: this.holder.id, scorerId: player.id, points });
    return { player, points };
  }

  /** Resolve a 'challenge' prompt: the holder scores on success. */
  resolveChallenge(success) {
    this._assertActive();
    const prompt = this.currentPrompt;
    if (prompt.type !== 'challenge') throw new Error('Current prompt is a pass prompt — use awardTo().');

    const holder = this.holder;
    const points = success ? (prompt.points ?? 2) : 0;
    holder.score += points;
    this._commitTurn({ promptId: prompt.id, holderId: holder.id, scorerId: success ? holder.id : null, points });
    return { player: holder, points };
  }

  /** Undo the most recently resolved turn. Returns true if something was undone. */
  undo() {
    const last = this.history.pop();
    if (!last) return false;
    if (last.scorerId) {
      const scorer = this.players.find((p) => p.id === last.scorerId);
      scorer.score -= last.points;
    }
    this.turnsPlayed -= 1;
    this.holderIndex = this.players.findIndex((p) => p.id === last.holderId);
    this.currentPromptId = last.promptId;
    this.deckPos = last.deckPos;
    this.finished = false;
    return true;
  }

  _commitTurn(entry) {
    // deckPos is stored so undo can restore the exact deck position.
    this.history.push({ ...entry, deckPos: this.deckPos });
    this.turnsPlayed += 1;
    if (this.turnsPlayed >= this.totalTurns) {
      this.finished = true;
      this.currentPromptId = null;
    } else {
      this.holderIndex = (this.holderIndex + 1) % this.players.length;
      this._draw();
    }
  }

  _assertActive() {
    if (this.finished) throw new Error('Game is finished.');
  }

  /** Players sorted by score; ties share a rank. */
  standings() {
    const sorted = this.players.slice().sort((a, b) => b.score - a.score);
    let rank = 0;
    let prevScore = null;
    return sorted.map((p, i) => {
      if (p.score !== prevScore) {
        rank = i + 1;
        prevScore = p.score;
      }
      return { ...p, rank };
    });
  }

  winners() {
    const standings = this.standings();
    return standings.filter((p) => p.rank === 1);
  }

  toJSON() {
    return {
      version: SAVE_VERSION,
      players: this.players,
      categories: this.categories,
      rounds: this.rounds,
      totalTurns: this.totalTurns,
      turnsPlayed: this.turnsPlayed,
      holderIndex: this.holderIndex,
      deck: this.deck,
      deckPos: this.deckPos,
      currentPromptId: this.currentPromptId,
      history: this.history,
      finished: this.finished,
    };
  }

  static fromJSON(data, rng) {
    if (!data || data.version !== SAVE_VERSION) throw new Error('Unsupported save version.');
    if (!Array.isArray(data.players) || !Array.isArray(data.deck)) throw new Error('Corrupt save.');
    if (data.currentPromptId && !getPrompt(data.currentPromptId)) throw new Error('Corrupt save: unknown prompt.');

    const game = new GrabTheMicGame({ rng });
    game.players = data.players.map((p) => ({ ...p }));
    game.categories = data.categories.slice();
    game.rounds = data.rounds;
    game.totalTurns = data.totalTurns;
    game.turnsPlayed = data.turnsPlayed;
    game.holderIndex = data.holderIndex;
    game.deck = data.deck.filter((id) => getPrompt(id)); // drop prompts removed in newer builds
    game.deckPos = Math.min(data.deckPos, game.deck.length);
    game.currentPromptId = data.currentPromptId;
    game.history = data.history.map((h) => ({ ...h }));
    game.finished = data.finished;
    return game;
  }
}
