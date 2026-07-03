// UI controller for Grab the Mic. All game rules live in game.js; this file
// only renders state and forwards taps to the engine.

import { GrabTheMicGame, validateSetup, PLAYER_EMOJI, MAX_PLAYERS } from './game.js';
import { CATEGORIES } from './prompts.js';
import { saveGame, loadSavedGame, clearSavedGame, loadPrefs, savePrefs } from './storage.js';
import { sfx, setSoundEnabled, isSoundEnabled } from './sound.js';

const $ = (id) => document.getElementById(id);

const screens = {
  home: $('screen-home'),
  howto: $('screen-howto'),
  setup: $('screen-setup'),
  game: $('screen-game'),
  gameover: $('screen-gameover'),
};

let game = null;
let prefs = loadPrefs();
let setupPlayers = [];
let setupCategories = new Set(['mostLikely', 'sing', 'act', 'speech', 'confess', 'wildcard']);
let setupRounds = 2;
let timerHandle = null;
let wakeLock = null;

// ── Screen management ─────────────────────────────────────────────────────

function showScreen(name) {
  for (const [key, el] of Object.entries(screens)) {
    if (key === name) el.setAttribute('data-active', 'true');
    else el.removeAttribute('data-active');
  }
  window.scrollTo(0, 0);
}

// ── Wake lock (keep the screen on mid-game) ───────────────────────────────

async function acquireWakeLock() {
  try {
    if ('wakeLock' in navigator) wakeLock = await navigator.wakeLock.request('screen');
  } catch {
    /* not critical */
  }
}

function releaseWakeLock() {
  wakeLock?.release().catch(() => {});
  wakeLock = null;
}

document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible' && game && !game.finished) acquireWakeLock();
});

// ── Home ──────────────────────────────────────────────────────────────────

function renderHome() {
  const saved = loadSavedGame();
  $('btn-resume').hidden = !(saved && !saved.finished);
  $('btn-sound').textContent = isSoundEnabled() ? '🔊' : '🔇';
  showScreen('home');
}

$('btn-new-game').addEventListener('click', () => {
  sfx.tap();
  renderSetup();
});

$('btn-resume').addEventListener('click', () => {
  sfx.tap();
  const saved = loadSavedGame();
  if (!saved) return renderHome();
  try {
    game = GrabTheMicGame.fromJSON(saved);
  } catch {
    clearSavedGame();
    return renderHome();
  }
  startGameScreen();
});

$('btn-how-to').addEventListener('click', () => {
  sfx.tap();
  showScreen('howto');
});

$('btn-howto-back').addEventListener('click', () => {
  sfx.tap();
  renderHome();
});

$('btn-howto-start').addEventListener('click', () => {
  sfx.tap();
  renderSetup();
});

$('btn-sound').addEventListener('click', () => {
  const on = !isSoundEnabled();
  setSoundEnabled(on);
  prefs.sound = on;
  savePrefs(prefs);
  $('btn-sound').textContent = on ? '🔊' : '🔇';
  sfx.tap();
});

// ── Setup ─────────────────────────────────────────────────────────────────

function renderSetup() {
  if (setupPlayers.length === 0 && prefs.lastSetup) {
    setupPlayers = prefs.lastSetup.players.map((p) => ({ ...p }));
    setupCategories = new Set(prefs.lastSetup.categories);
    setupRounds = prefs.lastSetup.rounds;
  }
  renderPlayerList();
  renderCategoryGrid();
  renderRoundChips();
  $('setup-error').hidden = true;
  showScreen('setup');
  if (setupPlayers.length === 0) $('player-name-input').focus();
}

function nextFreeEmoji() {
  const used = new Set(setupPlayers.map((p) => p.emoji));
  return PLAYER_EMOJI.find((e) => !used.has(e)) ?? PLAYER_EMOJI[setupPlayers.length % PLAYER_EMOJI.length];
}

function renderPlayerList() {
  const list = $('player-list');
  list.innerHTML = '';
  setupPlayers.forEach((p, i) => {
    const li = document.createElement('li');
    li.className = 'player-row';

    const avatar = document.createElement('button');
    avatar.type = 'button';
    avatar.className = 'avatar';
    avatar.textContent = p.emoji;
    avatar.setAttribute('aria-label', `Change ${p.name}'s emoji`);
    avatar.addEventListener('click', () => {
      const idx = PLAYER_EMOJI.indexOf(p.emoji);
      p.emoji = PLAYER_EMOJI[(idx + 1) % PLAYER_EMOJI.length];
      avatar.textContent = p.emoji;
      sfx.tap();
    });

    const name = document.createElement('span');
    name.className = 'name';
    name.textContent = p.name;

    const remove = document.createElement('button');
    remove.type = 'button';
    remove.className = 'remove';
    remove.textContent = '✕';
    remove.setAttribute('aria-label', `Remove ${p.name}`);
    remove.addEventListener('click', () => {
      setupPlayers.splice(i, 1);
      renderPlayerList();
      sfx.tap();
    });

    li.append(avatar, name, remove);
    list.appendChild(li);
  });
}

$('add-player-form').addEventListener('submit', (e) => {
  e.preventDefault();
  const input = $('player-name-input');
  const name = input.value.trim();
  if (!name) return;
  if (setupPlayers.length >= MAX_PLAYERS) {
    showSetupError(`Maximum ${MAX_PLAYERS} players.`);
    return;
  }
  if (setupPlayers.some((p) => p.name.toLowerCase() === name.toLowerCase())) {
    showSetupError('That name is already taken.');
    return;
  }
  setupPlayers.push({ name, emoji: nextFreeEmoji() });
  input.value = '';
  input.focus();
  $('setup-error').hidden = true;
  renderPlayerList();
  sfx.tap();
});

function renderCategoryGrid() {
  const grid = $('category-grid');
  grid.innerHTML = '';
  for (const cat of CATEGORIES) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'category-card';
    btn.dataset.category = cat.id;
    if (setupCategories.has(cat.id)) btn.dataset.selected = 'true';
    btn.innerHTML = `<span class="cat-emoji">${cat.emoji}</span><span class="cat-name">${cat.name}</span><span class="cat-blurb">${cat.blurb}</span>`;
    btn.addEventListener('click', () => {
      if (setupCategories.has(cat.id)) {
        setupCategories.delete(cat.id);
        delete btn.dataset.selected;
      } else {
        setupCategories.add(cat.id);
        btn.dataset.selected = 'true';
      }
      sfx.tap();
    });
    grid.appendChild(btn);
  }
}

function renderRoundChips() {
  document.querySelectorAll('.rounds-picker .chip').forEach((chip) => {
    const val = Number(chip.dataset.rounds);
    if (val === setupRounds) chip.dataset.selected = 'true';
    else delete chip.dataset.selected;
  });
}

document.querySelectorAll('.rounds-picker .chip').forEach((chip) => {
  chip.addEventListener('click', () => {
    setupRounds = Number(chip.dataset.rounds);
    renderRoundChips();
    sfx.tap();
  });
});

function showSetupError(msg) {
  const el = $('setup-error');
  el.textContent = msg;
  el.hidden = false;
}

$('btn-setup-back').addEventListener('click', () => {
  sfx.tap();
  renderHome();
});

$('btn-start-game').addEventListener('click', () => {
  // Include any name typed but not yet added — people forget to tap "Add".
  const pending = $('player-name-input').value.trim();
  if (
    pending &&
    setupPlayers.length < MAX_PLAYERS &&
    !setupPlayers.some((p) => p.name.toLowerCase() === pending.toLowerCase())
  ) {
    setupPlayers.push({ name: pending, emoji: nextFreeEmoji() });
    $('player-name-input').value = '';
    renderPlayerList();
  }

  const setup = { players: setupPlayers, categories: [...setupCategories], rounds: setupRounds };
  const errors = validateSetup(setup);
  if (errors.length) {
    showSetupError(errors[0]);
    sfx.fail();
    return;
  }

  prefs.lastSetup = { players: setupPlayers.map((p) => ({ ...p })), categories: [...setupCategories], rounds: setupRounds };
  savePrefs(prefs);

  game = new GrabTheMicGame(setup);
  saveGame(game);
  sfx.award();
  startGameScreen();
});

// ── Game ──────────────────────────────────────────────────────────────────

function startGameScreen() {
  acquireWakeLock();
  showScreen('game');
  renderTurn();
}

function renderTurn() {
  stopTimer();
  if (!game || game.finished) return renderGameOver();

  const prompt = game.currentPrompt;
  const holder = game.holder;
  const cat = CATEGORIES.find((c) => c.id === prompt.category);

  $('game-progress').textContent = `Round ${game.round}/${game.rounds} · Turn ${game.turnInRound}/${game.players.length}`;
  $('holder-emoji').textContent = holder.emoji;
  $('holder-name').textContent = holder.name;
  $('prompt-category').textContent = `${cat.emoji} ${cat.name}`;
  $('prompt-text').textContent = prompt.text;
  $('btn-undo').disabled = game.history.length === 0;

  // Replay the deal-in animation for each new prompt.
  const card = $('prompt-card');
  card.classList.remove('dealing');
  void card.offsetWidth;
  card.classList.add('dealing');

  if (prompt.type === 'pass') {
    $('prompt-points').textContent = prompt.points > 1 ? `⭐ Worth ${prompt.points} points!` : 'Worth 1 point';
    $('pass-controls').hidden = false;
    $('challenge-controls').hidden = true;
    renderAwardGrid();
  } else {
    $('prompt-points').textContent = `🏅 Nail it for ${prompt.points} points`;
    $('pass-controls').hidden = true;
    $('challenge-controls').hidden = false;
    $('timer').hidden = true;
    $('btn-start-timer').hidden = !prompt.seconds;
    if (prompt.seconds) $('btn-start-timer').textContent = `Start the ${prompt.seconds}s timer ⏱️`;
  }
}

function renderAwardGrid() {
  const grid = $('award-grid');
  grid.innerHTML = '';
  for (const p of game.players) {
    if (p.id === game.holder.id) continue; // no self-votes
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'award-btn';
    btn.dataset.playerId = p.id;
    const avatar = document.createElement('span');
    avatar.className = 'avatar';
    avatar.textContent = p.emoji;
    const name = document.createElement('span');
    name.className = 'name';
    name.textContent = p.name;
    btn.append(avatar, name);
    btn.addEventListener('click', () => {
      if (!game || game.finished) return;
      const { player, points } = game.awardTo(p.id);
      saveGame(game);
      sfx.award();
      showToast(`+${points} · ${player.emoji} ${player.name} grabs the mic!`);
      afterTurn();
    });
    grid.appendChild(btn);
  }
}

$('btn-nailed').addEventListener('click', () => {
  if (!game || game.finished) return;
  const { player, points } = game.resolveChallenge(true);
  saveGame(game);
  sfx.award();
  showToast(`+${points} · ${player.emoji} ${player.name} nailed it!`);
  afterTurn();
});

$('btn-flopped').addEventListener('click', () => {
  if (!game || game.finished) return;
  const { player } = game.resolveChallenge(false);
  saveGame(game);
  sfx.fail();
  showToast(`🐔 ${player.name} chickened out — 0 points`);
  afterTurn();
});

function afterTurn() {
  if (game.finished) {
    clearSavedGame();
    setTimeout(renderGameOver, 900);
  } else {
    renderTurn();
  }
}

$('btn-skip').addEventListener('click', () => {
  if (!game || game.finished) return;
  game.skipPrompt();
  saveGame(game);
  sfx.tap();
  renderTurn();
});

$('btn-undo').addEventListener('click', () => {
  if (!game || game.finished) return;
  if (game.undo()) {
    saveGame(game);
    sfx.tap();
    renderTurn();
  }
});

// ── Timer ─────────────────────────────────────────────────────────────────

const RING_CIRCUMFERENCE = 2 * Math.PI * 44;

$('btn-start-timer').addEventListener('click', () => {
  if (!game || game.finished || !game.currentPrompt) return;
  const total = game.currentPrompt.seconds;
  if (!total) return;
  $('btn-start-timer').hidden = true;
  $('timer').hidden = false;
  sfx.tick();
  runTimer(total);
});

function runTimer(total) {
  let remaining = total;
  updateTimerDisplay(remaining, total);
  timerHandle = setInterval(() => {
    remaining -= 1;
    updateTimerDisplay(remaining, total);
    if (remaining <= 0) {
      stopTimer();
      sfx.timesUp();
      $('timer-value').textContent = '🎬';
    } else if (remaining <= 5) {
      sfx.tick();
    }
  }, 1000);
}

function updateTimerDisplay(remaining, total) {
  $('timer-value').textContent = String(Math.max(0, remaining));
  const frac = Math.max(0, remaining / total);
  $('timer-ring-fg').style.strokeDashoffset = String(RING_CIRCUMFERENCE * (1 - frac));
  $('timer').classList.toggle('urgent', remaining <= 5);
}

function stopTimer() {
  if (timerHandle) {
    clearInterval(timerHandle);
    timerHandle = null;
  }
  $('timer').classList.remove('urgent');
  $('timer-ring-fg').style.strokeDashoffset = '0';
}

// ── Toast ─────────────────────────────────────────────────────────────────

let toastHandle = null;

function showToast(text) {
  const toast = $('award-toast');
  toast.textContent = text;
  toast.hidden = false;
  // Restart the pop animation if a toast is already showing.
  toast.style.animation = 'none';
  void toast.offsetWidth;
  toast.style.animation = '';
  clearTimeout(toastHandle);
  toastHandle = setTimeout(() => {
    toast.hidden = true;
  }, 1400);
}

// ── Scoreboard & quit ─────────────────────────────────────────────────────

$('btn-scores').addEventListener('click', () => {
  sfx.tap();
  renderStandingsInto($('standings-list'));
  $('scoreboard').showModal();
});

$('btn-close-scores').addEventListener('click', () => {
  sfx.tap();
  $('scoreboard').close();
});

$('btn-quit').addEventListener('click', () => {
  sfx.tap();
  $('quit-confirm').showModal();
});

$('btn-quit-no').addEventListener('click', () => {
  sfx.tap();
  $('quit-confirm').close();
});

$('btn-quit-yes').addEventListener('click', () => {
  sfx.tap();
  $('quit-confirm').close();
  stopTimer();
  releaseWakeLock();
  game = null;
  renderHome();
});

function renderStandingsInto(listEl, { highlightTop = false } = {}) {
  listEl.innerHTML = '';
  for (const p of game.standings()) {
    const li = document.createElement('li');
    li.className = 'standing-row' + (highlightTop && p.rank === 1 ? ' top' : '');
    const rank = document.createElement('span');
    rank.className = 'rank';
    rank.textContent = p.rank === 1 ? '🥇' : p.rank === 2 ? '🥈' : p.rank === 3 ? '🥉' : `${p.rank}.`;
    const avatar = document.createElement('span');
    avatar.className = 'avatar';
    avatar.textContent = p.emoji;
    const name = document.createElement('span');
    name.className = 'name';
    name.textContent = p.name;
    const score = document.createElement('span');
    score.className = 'score';
    score.textContent = String(p.score);
    li.append(rank, avatar, name, score);
    listEl.appendChild(li);
  }
}

// ── Game over ─────────────────────────────────────────────────────────────

function renderGameOver() {
  stopTimer();
  releaseWakeLock();
  const winners = game.winners();
  $('winner-title').textContent = winners.length > 1 ? 'Mic Masters' : 'Mic Master';
  $('winner-names').textContent = winners.map((w) => `${w.emoji} ${w.name}`).join('  ·  ');
  renderStandingsInto($('final-standings'), { highlightTop: true });
  showScreen('gameover');
  sfx.fanfare();
  launchConfetti();
}

$('btn-rematch').addEventListener('click', () => {
  sfx.tap();
  game = new GrabTheMicGame({
    players: game.players.map((p) => ({ name: p.name, emoji: p.emoji })),
    categories: game.categories,
    rounds: game.rounds,
  });
  saveGame(game);
  startGameScreen();
});

$('btn-new-crew').addEventListener('click', () => {
  sfx.tap();
  game = null;
  renderSetup();
});

// ── Confetti ──────────────────────────────────────────────────────────────

function launchConfetti() {
  const canvas = $('confetti');
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const dpr = window.devicePixelRatio || 1;
  canvas.width = canvas.clientWidth * dpr;
  canvas.height = canvas.clientHeight * dpr;
  ctx.scale(dpr, dpr);

  const colors = ['#ff3d8b', '#ffb84d', '#8a5cf6', '#34d399', '#60a5fa', '#f6efff'];
  const w = canvas.clientWidth;
  const h = canvas.clientHeight;
  const pieces = Array.from({ length: 140 }, () => ({
    x: Math.random() * w,
    y: -20 - Math.random() * h * 0.5,
    size: 5 + Math.random() * 7,
    color: colors[Math.floor(Math.random() * colors.length)],
    vy: 2 + Math.random() * 3,
    vx: -1.2 + Math.random() * 2.4,
    rot: Math.random() * Math.PI,
    vr: -0.12 + Math.random() * 0.24,
  }));

  const start = performance.now();
  function frame(now) {
    const elapsed = now - start;
    ctx.clearRect(0, 0, w, h);
    for (const p of pieces) {
      p.x += p.vx;
      p.y += p.vy;
      p.rot += p.vr;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = p.color;
      ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.6);
      ctx.restore();
    }
    if (elapsed < 4500 && pieces.some((p) => p.y < h + 20)) {
      requestAnimationFrame(frame);
    } else {
      ctx.clearRect(0, 0, w, h);
    }
  }
  requestAnimationFrame(frame);
}

// ── Boot ──────────────────────────────────────────────────────────────────

setSoundEnabled(prefs.sound);
renderHome();

if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}
