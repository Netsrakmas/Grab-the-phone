// localStorage wrappers. Every call is guarded: private browsing modes and
// full disks throw, and losing a save must never crash the game.

const SAVE_KEY = 'gtm.save.v1';
const PREFS_KEY = 'gtm.prefs.v1';

export function saveGame(game) {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(game.toJSON()));
  } catch {
    /* storage unavailable — play on without persistence */
  }
}

export function loadSavedGame() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function clearSavedGame() {
  try {
    localStorage.removeItem(SAVE_KEY);
  } catch {
    /* ignore */
  }
}

export function loadPrefs() {
  try {
    const raw = localStorage.getItem(PREFS_KEY);
    const prefs = raw ? JSON.parse(raw) : {};
    return { sound: true, lastSetup: null, ...prefs };
  } catch {
    return { sound: true, lastSetup: null };
  }
}

export function savePrefs(prefs) {
  try {
    localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
  } catch {
    /* ignore */
  }
}
