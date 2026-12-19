const STORAGE_KEY = 'mathninja_state_v2';

const DEFAULT_STATE = {
  mode: 'classic',
  difficulty: 'normal',
  muted: false,
  highQuality: true,
  records: {
    bestScore: 0,
    bestCombo: 0,
    bestWave: 1,
    totalHits: 0,
    totalForged: 0,
    classicCleared: 0,
    classicBestTimeMs: 0,
  },
};

export function loadStore() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return structuredClone(DEFAULT_STATE);
    const parsed = JSON.parse(raw);
    return {
      mode: parsed.mode && ['classic', 'endless', 'zen'].includes(parsed.mode) ? parsed.mode : DEFAULT_STATE.mode,
      difficulty:
        parsed.difficulty && ['easy', 'normal', 'master'].includes(parsed.difficulty)
          ? parsed.difficulty
          : DEFAULT_STATE.difficulty,
      muted: Boolean(parsed.muted),
      highQuality: parsed.highQuality !== false,
      records: {
        ...DEFAULT_STATE.records,
        ...(parsed.records && typeof parsed.records === 'object' ? parsed.records : {}),
      },
    };
  } catch {
    return structuredClone(DEFAULT_STATE);
  }
}

export function saveStore(state) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore quota / private mode errors
  }
}
