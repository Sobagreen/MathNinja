const STORAGE_KEY = 'mathninja_state_v2';

const MODE_IDS = ['classic', 'endless', 'zen'];
const DIFF_IDS = ['easy', 'normal', 'master'];

const DEFAULT_STATE = {
  mode: 'classic',
  difficulty: 'normal',
  muted: false,
  highQuality: true,
  records: {
    bestScore: 0, // общий максимум (для совместимости)
    bestByMode: { classic: 0, endless: 0, zen: 0 }, // рекорд каждого режима отдельно
    bestCombo: 0,
    bestWave: 1,
    totalHits: 0,
    totalForged: 0,
    classicCleared: 0,
    classicBestTimeMs: 0,
  },
};

function sanitizeRecords(raw) {
  const src = raw && typeof raw === 'object' ? raw : {};
  const base = structuredClone(DEFAULT_STATE.records);
  const out = { ...base };
  for (const key of Object.keys(base)) {
    if (key === 'bestByMode') continue;
    const v = src[key];
    if (typeof v === 'number' && Number.isFinite(v) && v >= 0) out[key] = v;
  }
  const byMode = src.bestByMode && typeof src.bestByMode === 'object' ? src.bestByMode : {};
  for (const id of MODE_IDS) {
    const v = byMode[id];
    out.bestByMode[id] = typeof v === 'number' && Number.isFinite(v) && v >= 0 ? v : 0;
  }
  return out;
}

export function loadStore() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return structuredClone(DEFAULT_STATE);
    const parsed = JSON.parse(raw);
    return {
      mode: MODE_IDS.includes(parsed.mode) ? parsed.mode : DEFAULT_STATE.mode,
      difficulty: DIFF_IDS.includes(parsed.difficulty) ? parsed.difficulty : DEFAULT_STATE.difficulty,
      muted: Boolean(parsed.muted),
      highQuality: parsed.highQuality !== false,
      records: sanitizeRecords(parsed.records),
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
