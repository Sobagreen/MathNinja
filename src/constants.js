export const PALETTE = {
  bgInk: '#070a10',
  bgDeep: '#0c121b',
  bgMid: '#152030',
  horizonWarm: '#2a1d24',

  ivory: '#f4ecde',
  ivorySoft: '#d5cbb9',
  ivoryMuted: '#948c80',
  slate: '#687688',

  vermilion: '#e8434a',
  vermilionBright: '#ff666c',
  vermilionDark: '#7a1c22',

  gold: '#e5b95c',
  goldBright: '#fce094',
  goldDark: '#6f521c',

  jade: '#42c9a3',
  jadeBright: '#76f0cc',
  jadeDark: '#1b5d4b',

  ice: '#72c8ff',
  iceBright: '#b8e4ff',
  iceDark: '#1f5378',

  steel: '#adc0d4',
  steelBright: '#e8f1fa',
  steelDark: '#2c3948',
  lacquer: '#141b25',
};

export const MODES = {
  classic: {
    id: 'classic',
    title: 'Путь Клинка',
    badge: '12 целей',
    desc: 'Три волны, артефакты и Сёгун',
    goal: 12,
    maxLives: 3,
    hasBossAt: 10,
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

// morphAfterMs — через сколько мс нерешённый враг меняет пример на новый.
export const DIFFICULTIES = {
  easy: {
    id: 'easy',
    title: 'Ученик',
    speedMult: 0.72,
    spawnInterval: 2350,
    maxActiveCap: 3,
    swiftChance: 0.14,
    eliteStart: 6,
    eliteCap: 0.32,
    scoreMult: 0.85,
    morphAfterMs: 9500,
  },
  normal: {
    id: 'normal',
    title: 'Самурай',
    speedMult: 0.94,
    spawnInterval: 1850,
    maxActiveCap: 4,
    swiftChance: 0.24,
    eliteStart: 4,
    eliteCap: 0.52,
    scoreMult: 1.0,
    morphAfterMs: 7200,
  },
  // Мастер смягчён на 5%: скорость врагов ×0.95, интервал появления ÷0.95
  master: {
    id: 'master',
    title: 'Мастер',
    speedMult: 1.12,
    spawnInterval: 1560,
    maxActiveCap: 5,
    swiftChance: 0.34,
    eliteStart: 3,
    eliteCap: 0.7,
    scoreMult: 1.35,
    morphAfterMs: 5800,
  },
};

export const GAME_CONFIG = {
  trayCapacity: 8,
  trayBaselineMin: 2,
  trayBaselineMax: 5,
  trayAddProb: 0.56,
  softlockGuardMs: 1800,
  shurikenMax: 150, // предельное по модулю значение сюрикена

  shurikenSpeed: 1320, // px/sec — молниеносный бросок!
  shurikenRotSpeed: 15.0, // rad/sec
  defenseOffsetBase: 112,
  ninjaOffsetBase: 94,

  focusDurationMs: 2800,
  focusTimeScale: 0.3,
  focusChargeNeeded: 3,

  freezeDurationMs: 3600,
  quickDrawMs: 4000,
  artifactChance: 0.22,
  artifactMinIntervalMs: 11000,

  clarityDurationMs: 8000, // бонус «Ясность»: все примеры становятся простыми
  morphWarnMs: 1300, // за это время до перемены примера враг показывает предупреждение
  kappaHp: 2,

  maxDtMs: 42,
  hitstopBasicMs: 24,
  hitstopEliteMs: 48,
  hitstopBossMs: 75,
};

// Артефакты — не враги: на них не теряются жизни, при пропуске ничего не случается
export const ARTIFACT_TIERS = new Set(['lotus', 'frost', 'slash', 'sage']);
export const isArtifactTier = (tier) => ARTIFACT_TIERS.has(tier);

export const TIER_META = {
  basic: { label: 'КАБУТО', baseR: 38, speed: 23, drift: 14, points: 100, color: PALETTE.vermilionBright },
  swift: { label: 'КУНАЙ', baseR: 32, speed: 34, drift: 22, points: 145, color: PALETTE.steelBright },
  elite: { label: 'ОНИ', baseR: 43, speed: 18.5, drift: 12, points: 230, color: PALETTE.goldBright },
  boss: { label: 'СЁГУН', baseR: 58, speed: 12.5, drift: 8, points: 520, color: PALETTE.goldBright },
  yurei: { label: 'ЮРЭЙ', baseR: 34, speed: 24, drift: 30, points: 190, color: PALETTE.iceBright },
  tengu: { label: 'ТЭНГУ', baseR: 30, speed: 37, drift: 30, points: 170, color: PALETTE.steelBright },
  kappa: { label: 'КАППА', baseR: 45, speed: 15, drift: 9, points: 280, color: PALETTE.jadeBright },
  lotus: { label: 'ЛОТОС +1', baseR: 31, speed: 26, drift: 18, points: 260, color: PALETTE.jadeBright },
  frost: { label: 'ЛЁД', baseR: 31, speed: 27, drift: 18, points: 180, color: PALETTE.iceBright },
  slash: { label: 'КАТАНА', baseR: 31, speed: 28, drift: 16, points: 200, color: PALETTE.vermilionBright },
  sage: { label: 'ЯСНОСТЬ', baseR: 31, speed: 25, drift: 14, points: 160, color: PALETTE.goldBright },
};
