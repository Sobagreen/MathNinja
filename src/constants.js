export const PALETTE = {
  bgInk: '#080b0f',
  bgDeep: '#0d1218',
  bgMid: '#131a23',
  horizonMist: '#1f2834',

  ivory: '#f2eadc',
  ivorySoft: '#cfc6b5',
  ivoryMuted: '#8f897e',
  slate: '#5c6674',

  vermilion: '#e04248',
  vermilionBright: '#ff6468',
  vermilionDark: '#7d1e24',

  gold: '#ddb156',
  goldBright: '#f5d282',
  goldDark: '#6e521e',

  jade: '#3cb996',
  jadeBright: '#6ae0be',
  jadeDark: '#1b5747',

  steel: '#9db0c4',
  steelBright: '#dce7f2',
  steelDark: '#262f3b',
  lacquer: '#141921',
};

export const MODES = {
  classic: {
    id: 'classic',
    title: 'Путь Клинка',
    badge: '12 целей',
    desc: 'Три волны и финальный Сёгун',
    goal: 12,
    maxLives: 3,
    hasBossAt: 10, // на 10-м убийстве выходит 2-фазный Сёгун (11 и 12)
  },
  endless: {
    id: 'endless',
    title: 'Ночной Дозор',
    badge: 'Рекорд',
    desc: 'Бесконечные волны и боссы',
    goal: Infinity,
    maxLives: 3,
    bossInterval: 10,
  },
  zen: {
    id: 'zen',
    title: 'Дзэн',
    badge: 'Без потерь',
    desc: 'Спокойный ритм и тренировка',
    goal: Infinity,
    maxLives: Infinity,
    bossInterval: 0,
  },
};

export const DIFFICULTIES = {
  easy: {
    id: 'easy',
    title: 'Ученик',
    speedMult: 0.78,
    spawnInterval: 2300,
    maxActiveCap: 3,
    swiftChance: 0.14,
    eliteStart: 6,
    eliteCap: 0.35,
    scoreMult: 0.85,
  },
  normal: {
    id: 'normal',
    title: 'Самурай',
    speedMult: 1.0,
    spawnInterval: 1850,
    maxActiveCap: 4,
    swiftChance: 0.24,
    eliteStart: 4,
    eliteCap: 0.55,
    scoreMult: 1.0,
  },
  master: {
    id: 'master',
    title: 'Мастер',
    speedMult: 1.24,
    spawnInterval: 1500,
    maxActiveCap: 5,
    swiftChance: 0.34,
    eliteStart: 3,
    eliteCap: 0.72,
    scoreMult: 1.35,
  },
};

export const GAME_CONFIG = {
  trayCapacity: 8,
  trayBaselineMin: 2,
  trayBaselineMax: 5,
  trayAddProb: 0.58,
  softlockGuardMs: 2400,

  shurikenSpeed: 1220, // px/sec
  shurikenRotSpeed: 13.5, // rad/sec
  defenseOffsetBase: 108, // px от нижнего края на базовом масштабе
  ninjaOffsetBase: 92,

  forgeCooldownMs: 4600,
  forgeBuildMs: 5600,
  forgeCap: 120,
  forgeOps: ['+', '−', '×'],
  forgeSmartProb: 0.72,

  focusDurationMs: 2600,
  focusTimeScale: 0.32,
  focusChargeNeeded: 3, // серия из 3 попаданий для заряда

  maxDtMs: 42,
  hitstopBasicMs: 22,
  hitstopEliteMs: 44,
  hitstopBossMs: 70,
};

export const TIER_META = {
  basic: { label: 'ВРАГ', baseR: 35, speed: 24, drift: 16, points: 100, color: PALETTE.vermilion },
  swift: { label: 'КЛИНОК', baseR: 29, speed: 37, drift: 26, points: 140, color: PALETTE.steelBright },
  elite: { label: 'ЭЛИТА', baseR: 40, speed: 19, drift: 12, points: 220, color: PALETTE.gold },
  boss: { label: 'СЁГУН', baseR: 54, speed: 13.5, drift: 8, points: 500, color: PALETTE.goldBright },
};
