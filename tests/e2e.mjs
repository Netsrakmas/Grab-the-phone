// End-to-end smoke test: boots the real app in headless Chromium and plays a
// full game through the UI — setup, every prompt type, skip, undo, scoreboard,
// resume-from-save, and the winner screen.
//
// Usage: node tests/e2e.mjs

import { chromium } from 'playwright-core';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const PORT = 4199;
const BASE = `http://localhost:${PORT}`;
const EXEC = process.env.GTM_CHROMIUM ?? '/opt/pw-browsers/chromium';

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.webmanifest': 'application/manifest+json',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
};

const server = createServer(async (req, res) => {
  try {
    let path = decodeURIComponent(new URL(req.url, BASE).pathname);
    if (path.endsWith('/')) path += 'index.html';
    const file = normalize(join(ROOT, path));
    if (!file.startsWith(ROOT)) return res.writeHead(403).end();
    res.writeHead(200, { 'Content-Type': MIME[extname(file)] ?? 'application/octet-stream' });
    res.end(await readFile(file));
  } catch {
    res.writeHead(404).end('Not found');
  }
});
await new Promise((resolve) => server.listen(PORT, resolve));

let passed = 0;
function check(name, condition) {
  if (!condition) throw new Error(`FAILED: ${name}`);
  passed += 1;
  console.log(`  ✓ ${name}`);
}

const browser = await chromium
  .launch({ executablePath: EXEC })
  .catch(() => chromium.launch());

try {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  const pageErrors = [];
  page.on('pageerror', (err) => pageErrors.push(err.message));
  page.on('console', (msg) => {
    if (msg.type() === 'error') pageErrors.push(msg.text());
  });

  // ── Home ────────────────────────────────────────────────────────────────
  console.log('Home screen');
  await page.goto(BASE);
  check('title is set', (await page.title()).includes('Grab the Mic'));
  check('home screen visible', await page.locator('#screen-home[data-active="true"]').isVisible());
  check('resume hidden with no save', await page.locator('#btn-resume').isHidden());

  // ── How to play ─────────────────────────────────────────────────────────
  console.log('How to play');
  await page.click('#btn-how-to');
  check('howto visible', await page.locator('#screen-howto[data-active="true"]').isVisible());
  await page.click('#btn-howto-start');

  // ── Setup ───────────────────────────────────────────────────────────────
  console.log('Setup');
  check('setup visible', await page.locator('#screen-setup[data-active="true"]').isVisible());

  // Starting with < 2 players must show a validation error, not start.
  await page.click('#btn-start-game');
  check('validation error shown for empty roster', await page.locator('#setup-error').isVisible());

  for (const name of ['Alex', 'Sam', 'Jo']) {
    await page.fill('#player-name-input', name);
    await page.click('#btn-add-player');
  }
  check('three players listed', (await page.locator('.player-row').count()) === 3);

  // Duplicate names must be rejected.
  await page.fill('#player-name-input', 'alex');
  await page.click('#btn-add-player');
  check('duplicate name rejected', (await page.locator('.player-row').count()) === 3);
  check('duplicate name error shown', await page.locator('#setup-error').isVisible());
  await page.fill('#player-name-input', '');

  // Remove a player, then re-add.
  await page.locator('.player-row .remove').last().click();
  check('player removed', (await page.locator('.player-row').count()) === 2);
  await page.fill('#player-name-input', 'Jo');
  await page.click('#btn-add-player');

  check('all six categories selected by default', (await page.locator('.category-card[data-selected="true"]').count()) === 6);
  await page.click('.chip[data-rounds="1"]'); // quick game: 3 turns

  await page.click('#btn-start-game');
  check('game screen visible', await page.locator('#screen-game[data-active="true"]').isVisible());
  check('progress shows round 1', (await page.textContent('#game-progress')).includes('Round 1/1'));

  // ── Play all 3 turns ────────────────────────────────────────────────────
  console.log('Gameplay');

  async function currentType() {
    return (await page.locator('#pass-controls').isVisible()) ? 'pass' : 'challenge';
  }

  // Exercise skip on the first turn.
  const promptBefore = await page.textContent('#prompt-text');
  await page.click('#btn-skip');
  const promptAfter = await page.textContent('#prompt-text');
  check('skip deals a different prompt', promptBefore !== promptAfter);

  // Exercise undo: play one turn, then take it back.
  check('undo disabled before any turn', await page.locator('#btn-undo').isDisabled());
  if ((await currentType()) === 'pass') await page.locator('.award-btn').first().click();
  else await page.click('#btn-nailed');
  check('undo enabled after a turn', await page.locator('#btn-undo').isEnabled());
  const progressAfterTurn = await page.textContent('#game-progress');
  await page.click('#btn-undo');
  check('undo rewinds the turn counter', (await page.textContent('#game-progress')) !== progressAfterTurn || progressAfterTurn.includes('Turn 1'));
  check('undo disabled again at turn zero', await page.locator('#btn-undo').isDisabled());

  // Scoreboard opens and closes.
  await page.click('#btn-scores');
  check('scoreboard lists 3 players', (await page.locator('#standings-list .standing-row').count()) === 3);
  await page.click('#btn-close-scores');

  // Play until we find a timed challenge or run out of skips — verify timer UI once if possible.
  let timerChecked = false;
  for (let i = 0; i < 30 && !timerChecked; i++) {
    if ((await currentType()) === 'challenge' && (await page.locator('#btn-start-timer').isVisible())) {
      await page.click('#btn-start-timer');
      check('timer appears when started', await page.locator('#timer').isVisible());
      const v1 = Number(await page.textContent('#timer-value'));
      await page.waitForTimeout(1600);
      const v2 = Number(await page.textContent('#timer-value'));
      check('timer counts down', v2 < v1);
      timerChecked = true;
    } else {
      await page.click('#btn-skip');
    }
  }
  check('found and tested a timed challenge', timerChecked);

  // Now play the 3 turns to the end.
  for (let turn = 0; turn < 3; turn++) {
    if ((await currentType()) === 'pass') {
      await page.locator('.award-btn').first().click();
    } else {
      // Alternate success/failure to cover both paths.
      await page.click(turn % 2 === 0 ? '#btn-nailed' : '#btn-flopped');
    }
    if (turn < 2) {
      await page.waitForSelector('#screen-game[data-active="true"]');
    }
  }

  // ── Game over ───────────────────────────────────────────────────────────
  console.log('Game over');
  await page.waitForSelector('#screen-gameover[data-active="true"]', { timeout: 5000 });
  check('winner name shown', ((await page.textContent('#winner-names')) ?? '').trim().length > 0);
  check('final standings list 3 players', (await page.locator('#final-standings .standing-row').count()) === 3);

  // ── Rematch ─────────────────────────────────────────────────────────────
  console.log('Rematch');
  await page.click('#btn-rematch');
  check('rematch starts a fresh game', (await page.textContent('#game-progress')).includes('Turn 1/3'));

  // ── Save / resume ───────────────────────────────────────────────────────
  console.log('Save & resume');
  const midPrompt = await page.textContent('#prompt-text');
  await page.reload();
  check('home shows resume after reload mid-game', await page.locator('#btn-resume').isVisible());
  await page.click('#btn-resume');
  check('resume restores the exact prompt', (await page.textContent('#prompt-text')) === midPrompt);

  // ── Quit flow ───────────────────────────────────────────────────────────
  console.log('Quit');
  await page.click('#btn-quit');
  await page.click('#btn-quit-no');
  check('still in game after cancelling quit', await page.locator('#screen-game[data-active="true"]').isVisible());
  await page.click('#btn-quit');
  await page.click('#btn-quit-yes');
  check('back on home after quitting', await page.locator('#screen-home[data-active="true"]').isVisible());
  check('quit game can still be resumed', await page.locator('#btn-resume').isVisible());

  // ── Setup prefill from last game ────────────────────────────────────────
  await page.click('#btn-new-game');
  check('setup remembers the last crew', (await page.locator('.player-row').count()) === 3);

  // ── Console hygiene ─────────────────────────────────────────────────────
  const realErrors = pageErrors.filter((e) => !e.includes('favicon'));
  check('no page errors during the whole run', realErrors.length === 0);
  if (realErrors.length) console.error(realErrors);

  console.log(`\nE2E PASSED — ${passed} checks`);
} finally {
  await browser.close();
  server.close();
}
