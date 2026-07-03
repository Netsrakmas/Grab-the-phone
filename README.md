# 🎤 Grab the Mic

**The pass-the-phone party game.** One phone, 2–12 friends, zero setup, works offline.

Whoever holds the phone holds the mic. Read the prompt out loud, then either
**pass** the mic to whoever the group agrees fits best (they score), or take on
a **challenge** yourself — sing, act, rant against the clock — and let the group
judge. Highest score after the final round is crowned **Mic Master**. 👑

## Features

- 🃏 **120+ prompts** across 6 categories: Most Likely To, Sing It!, Showtime, Hot Takes, Confessions, and Wildcard
- ⏱️ **Built-in challenge timer** with a countdown ring and sound cues
- 🏆 **Live scoreboard**, tie-aware final podium, and a confetti finale
- ↩️ **Undo** fat-fingered taps and **skip** prompts you don't like
- 💾 **Auto-save & resume** — a dead battery doesn't kill the game
- 📱 **Installable PWA** that works fully offline; screen stays awake mid-game
- 🔊 Synthesized sound effects (mutable) — no audio downloads
- 🚫 No accounts, no ads, no tracking, no network calls. It's just a game.

## Play it

```bash
npm start          # serves http://localhost:4173
```

Open it on a phone (or in a narrow browser window), add your crew, pick
categories and rounds, and hit **Start the show**.

No build step — it's hand-rolled HTML/CSS/JS with zero runtime dependencies.
Any static file host (GitHub Pages, Netlify, …) can serve the repo root as-is.

## How to play

1. Sit together. One phone is the mic — whoever holds it is on stage.
2. The mic holder reads the prompt out loud.
3. **Pass prompts** 🫵 — the group agrees who fits best. Tap their name; they
   grab the mic and score.
4. **Challenges** 🎭 — the holder performs. The group judges: *Nailed it* to
   score, *Chickened out* for zero.
5. When the rounds are done, the highest score is crowned **Mic Master**.

House rule: the group's word is law. Arguing with the judges costs you a point
(enforcement not included in the app).

## Development

```
index.html            app shell (all screens)
css/styles.css        stage-dark theme, mobile-first
js/game.js            pure game engine — no DOM, fully unit-tested
js/prompts.js         the prompt deck & categories
js/app.js             UI controller (render + event wiring only)
js/storage.js         localStorage save/prefs wrappers
js/sound.js           WebAudio synth for sound effects
sw.js                 offline cache service worker
scripts/serve.mjs     zero-dependency static server
scripts/make-icons.mjs renders manifest PNGs from assets/icon.svg
```

### Tests

```bash
npm test           # engine + prompt-deck unit tests (node:test, no deps)
npm run test:e2e   # full-game browser test (needs Chromium; playwright-core)
```

The e2e test boots the real app headless and plays a complete game through the
UI: setup validation, both prompt types, the timer, skip/undo, scoreboard,
save/resume across a reload, quit, and the winner screen.

If Chromium isn't at the default Playwright location, point the tests at a
binary with `GTM_CHROMIUM=/path/to/chromium`.

### Releasing

Bump `CACHE_VERSION` in `sw.js` whenever shipped assets change, so installed
PWAs pick up the new files.
