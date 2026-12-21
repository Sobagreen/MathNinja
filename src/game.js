import { DIFFICULTIES, GAME_CONFIG, MODES, PALETTE, TIER_META, isArtifactTier } from './constants.js';
import { generateClarityProblem, generateProblem, rand, randi, clamp } from './math.js';
import { ParticleSystem } from './particles.js';
import { SpriteRenderer } from './sprites.js';

function distToSegmentSq(px, py, x1, y1, x2, y2) {
  const vx = x2 - x1;
  const vy = y2 - y1;
  const wx = px - x1;
  const wy = py - y1;
  const c1 = wx * vx + wy * vy;
  if (c1 <= 0) return (px - x1) ** 2 + (py - y1) ** 2;
  const c2 = vx * vx + vy * vy;
  if (c2 <= c1) return (px - x2) ** 2 + (py - y2) ** 2;
  const b = c1 / c2;
  const bx = x1 + b * vx;
  const by = y1 + b * vy;
  return (px - bx) ** 2 + (py - by) ** 2;
}

/**
 * Ранг итога: S — безупречно, A — уверенно, B — достойно, C — пора тренироваться.
 * Учитываем точность, ошибки и победу; без зависимости от конкретного режима.
 */
export function gradeRun({ victory, accuracy, wrong }) {
  const flawless = wrong === 0;
  if (accuracy >= 92 && flawless) return 'S';
  if (accuracy >= 80 && (wrong <= 1 || victory)) return 'A';
  if (accuracy >= 60 || victory) return 'B';
  return 'C';
}

export class MathNinjaGame {
  constructor({ canvas, sound, store, onSaveStore, onStateChange, onGameOver, onWaveBanner }) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d', { alpha: false });
    this.sound = sound;
    this.store = store;
    this.onSaveStore = onSaveStore;
    this.onStateChange = onStateChange;
    this.onGameOver = onGameOver;
    this.onWaveBanner = onWaveBanner;

    this.sprites = new SpriteRenderer();
    this.particles = new ParticleSystem();

    this.w = 0;
    this.h = 0;
    this.dpr = 1;
    this.uiScale = 1;
    this.lanes = 4;

    // Фаза игры: 'menu' | 'playing' | 'paused' | 'over'
    this.phase = 'menu';
    this.simTime = 0; // единое игровое время (замирает на паузе!)
    this.ambientTime = 0; // для живого фона в меню/паузе
    this.lastFrameTs = 0;
    this.rafId = 0;

    // Игровые сущности
    this.targets = [];
    this.flying = [];
    this.shurikens = [];
    this.selectedId = null;
    this.recentExprs = [];
    this.nextId = 1;

    // Ниндзя и прицел
    this.pointerX = 0;
    this.pointerY = 0;
    this.pointerActive = false;
    this.aimAngle = -Math.PI / 2;
    this.lockedEnemyId = null;
    this.recoil = 0;
    this.scarf = [];

    // Счёт и прогрессия
    this.modeId = store.mode;
    this.diffId = store.difficulty;
    this.score = 0;
    this.correct = 0;
    this.wrong = 0;
    this.shotsFired = 0;
    this.hits = 0;
    this.combo = 0;
    this.maxCombo = 0;
    this.wave = 1;
    this.morphs = 0;
    this.clarityRemainMs = 0;
    this.bossMusicOn = false;
    this.bossSpawnedAt = -1;
    this.classicBossSpawned = false;
    this.spawnTimer = 0;
    this.lastMatchCheck = 0;
    this.runTimeMs = 0;

    // Focus (Slow-Mo) и Заморозка от Морозного Веера
    this.focusCharge = 0;
    this.focusReady = false;
    this.focusActive = false;
    this.focusRemainMs = 0;
    this.freezeRemainMs = 0;
    this.lastArtifactAt = -10000;

    // Game feel
    this.hitstopMs = 0;
    this.shakeAmp = 0;
    this.flashAlpha = 0;
    this.flashColor = PALETTE.vermilion;
    this.slashBanner = 0;

    // throttled notification counter
    this.uiDirty = true;
    this.lastUiNotify = 0;

    this.resize();
    this._initScarf();
    this._startLoop();
  }

  get mode() {
    return MODES[this.modeId] || MODES.classic;
  }

  get diff() {
    return DIFFICULTIES[this.diffId] || DIFFICULTIES.normal;
  }

  get defenseY() {
    return Math.round(this.h - GAME_CONFIG.defenseOffsetBase * this.uiScale);
  }

  get ninjaPos() {
    return {
      x: this.w * 0.5,
      y: Math.round(this.h - GAME_CONFIG.ninjaOffsetBase * this.uiScale),
    };
  }

  resize() {
    this.w = Math.max(320, window.innerWidth);
    this.h = Math.max(420, window.innerHeight);
    this.dpr = Math.max(1, Math.min(2, window.devicePixelRatio || 1));
    this.canvas.width = Math.round(this.w * this.dpr);
    this.canvas.height = Math.round(this.h * this.dpr);
    this.canvas.style.width = `${this.w}px`;
    this.canvas.style.height = `${this.h}px`;
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);

    const minDim = Math.min(this.w, this.h);
    this.uiScale = clamp(minDim / 820, 0.68, 1.08);
    this.lanes = clamp(Math.floor(this.w / 215), 3, 5);

    this.particles.initAmbient(this.w, this.h, this.store.highQuality);
    if (!this.pointerActive) {
      this.pointerX = this.w * 0.5;
      this.pointerY = this.h * 0.35;
    }
    this._initScarf();
  }

  _initScarf() {
    const np = this.ninjaPos;
    this.scarf = [];
    for (let i = 0; i < 8; i++) {
      this.scarf.push({ x: np.x - i * 8 * this.uiScale, y: np.y - 10 * this.uiScale });
    }
  }

  setMode(modeId) {
    if (!MODES[modeId]) return;
    this.modeId = modeId;
    this.store.mode = modeId;
    this.onSaveStore();
    this.uiDirty = true;
    this._emitUI(true);
  }

  setDifficulty(diffId) {
    if (!DIFFICULTIES[diffId]) return;
    this.diffId = diffId;
    this.store.difficulty = diffId;
    this.onSaveStore();
    this.uiDirty = true;
    this._emitUI(true);
  }

  setHighQuality(enabled) {
    this.store.highQuality = Boolean(enabled);
    this.onSaveStore();
    this.sprites.bgKey = '';
    this.particles.initAmbient(this.w, this.h, this.store.highQuality);
  }

  startRun() {
    this.sound.unlock();
    this.targets = [];
    this.flying = [];
    this.shurikens = [];
    this.recentExprs = [];
    this.particles.clear();
    this.selectedId = null;

    this.score = 0;
    this.correct = 0;
    this.wrong = 0;
    this.shotsFired = 0;
    this.hits = 0;
    this.combo = 0;
    this.maxCombo = 0;
    this.wave = 1;
    this.morphs = 0;
    this.clarityRemainMs = 0;
    this.bossMusicOn = false;
    this.bossSpawnedAt = -1;
    this.classicBossSpawned = false;
    this.runTimeMs = 0;
    this.spawnTimer = 9999; // мгновенно спавним первую цель
    this.lastMatchCheck = this.simTime;

    this.focusCharge = 0;
    this.focusReady = false;
    this.focusActive = false;
    this.focusRemainMs = 0;
    this.freezeRemainMs = 0;
    this.lastArtifactAt = this.simTime;

    this.hitstopMs = 0;
    this.shakeAmp = 0;
    this.flashAlpha = 0;
    this.recoil = 0;
    this.lockedEnemyId = null;


    this.sprites.setTheme(this._themeForWave());
    this._setBossMusic(false);
    this.sound.bambooKnock();
    this.sound.musicDuck(false);
    this.phase = 'playing';
    this.lastFrameTs = performance.now();
    this._emitWaveBanner(`ВОЛНА ${this.wave}`);
    this.sound.waveUp();
    this._emitUI(true);
  }

  returnToMenu() {
    this.phase = 'menu';
    this._setBossMusic(false);
    this.sprites.setTheme('night');
    this.targets = [];
    this.flying = [];
    this.shurikens = [];
    this.selectedId = null;
    this.focusActive = false;
    this.focusRemainMs = 0;
    this.freezeRemainMs = 0;
    this.lockedEnemyId = null;
    this.particles.clear();
    this._emitUI(true);
  }

  togglePause() {
    if (this.phase === 'playing') {
      this.phase = 'paused';
      this.sound.pauseIn();
      this.sound.musicDuck(true);
      this._emitUI(true);
    } else if (this.phase === 'paused') {
      this.phase = 'playing';
      this.lastFrameTs = performance.now();
      this.sound.resumeIn();
      this.sound.musicDuck(false);
      this._emitUI(true);
    }
  }

  pauseIfPlaying() {
    if (this.phase === 'playing') {
      this.phase = 'paused';
      this.sound.musicDuck(true);
      this._emitUI(true);
    }
  }

  // ---------------- Управление прицелом и сюрикенами ----------------
  setPointer(x, y) {
    this.pointerX = x;
    this.pointerY = y;
    this.pointerActive = true;
    const np = this.ninjaPos;
    this.aimAngle = Math.atan2(y - (np.y - 12 * this.uiScale), x - np.x);
    this._updateLockedEnemy();
  }

  _updateLockedEnemy() {
    if (this.phase !== 'playing' || !this.pointerActive) {
      this.lockedEnemyId = null;
      return;
    }
    let best = null;
    let bestDist = Infinity;
    for (const t of this.targets) {
      if (!t.alive) continue;
      const d = Math.hypot(t.x - this.pointerX, t.y - this.pointerY);
      const snapR = t.r * 1.48;
      if (d <= snapR && d < bestDist) {
        best = t;
        bestDist = d;
      }
    }
    this.lockedEnemyId = best ? best.id : null;
  }

  selectShurikenById(id) {
    if (this.phase !== 'playing') return;
    const found = this.shurikens.find((s) => s.id === id);
    if (!found) return;
    this.selectedId = id;
    this.sound.selectShuriken();
    this.uiDirty = true;
    this._emitUI(true);
  }

  selectShurikenByIndex(idx) {
    if (this.phase !== 'playing') return;
    const s = this.shurikens[idx];
    if (!s) return;
    this.selectShurikenById(s.id);
  }

  cycleShuriken(dir) {
    if (this.phase !== 'playing' || this.shurikens.length === 0) return;
    const cur = this.shurikens.findIndex((s) => s.id === this.selectedId);
    const next = cur === -1 ? 0 : (cur + dir + this.shurikens.length) % this.shurikens.length;
    this.selectShurikenById(this.shurikens[next].id);
  }

  discardShurikenById(id) {
    if (this.phase !== 'playing') return;
    const idx = this.shurikens.findIndex((s) => s.id === id);
    if (idx === -1) return;
    const removed = this.shurikens[idx];

    // Единственный сюрикен, нужный живой цели, не сбрасываем: он бы сразу вернулся
    const neededByLive = this.targets.some((t) => t.alive && t.answer === removed.value);
    const copies = this.shurikens.filter((s) => s.value === removed.value).length;
    if (neededByLive && copies === 1) {
      this.sound.miss();
      this.particles.spawnFloatText(
        this.ninjaPos.x,
        this.ninjaPos.y - 60 * this.uiScale,
        'НУЖЕН В БОЮ',
        PALETTE.ivorySoft,
        0.8,
        -44
      );
      return;
    }

    this.shurikens.splice(idx, 1);
    if (this.selectedId === id) {
      this.selectedId = this.shurikens[0] ? this.shurikens[0].id : null;
    }
    this.sound.discard();
    this.uiDirty = true;
    this._emitUI(true);
  }

  throwAt(mx, my) {
    if (this.phase !== 'playing') return;
    this.setPointer(mx, my);

    if (this.selectedId === null) {
      // Если игрок кликнул прямо по врагу, а в трее есть подходящий — мягкий авто-выбор?
      // Нет, лучше выбрать первый слот если ещё не выбран, чтобы было предсказуемо
      if (this.shurikens.length === 0) return;
      this.selectedId = this.shurikens[0].id;
    }

    const idx = this.shurikens.findIndex((s) => s.id === this.selectedId);
    if (idx === -1) return;

    const s = this.shurikens[idx];
    this.shurikens.splice(idx, 1);
    // Удобное авто-выделение следующего сюрикена после броска
    this.selectedId = this.shurikens.length > 0 ? this.shurikens[Math.min(idx, this.shurikens.length - 1)].id : null;

    const np = this.ninjaPos;
    const sx = np.x;
    const sy = np.y - 16 * this.uiScale;

    // Упреждающее наведение (Lead Aiming): если курсор наведён на врага — учитываем его движение!
    const locked = this.targets.find((t) => t.alive && t.id === this.lockedEnemyId);
    const speed = GAME_CONFIG.shurikenSpeed;
    let tx = mx;
    let ty = my;
    if (locked) {
      const dist = Math.hypot(locked.x - sx, locked.y - sy);
      const flightSec = dist / speed;
      const isFrozen = this.freezeRemainMs > 0;
      const enemyScale = isFrozen ? 0 : this.focusActive ? GAME_CONFIG.focusTimeScale : 1.0;
      tx = locked.x;
      ty = clamp(locked.y + locked.vy * enemyScale * flightSec, locked.r, this.defenseY - 8);
    }

    let dx = tx - sx;
    let dy = ty - sy;
    if (dy > -20 && !locked) {
      dy = -40;
    }
    const len = Math.hypot(dx, dy) || 1;
    const vx = (dx / len) * speed;
    const vy = (dy / len) * speed;

    this.flying.push({
      id: s.id,
      value: s.value,
      x: sx,
      y: sy,
      prevX: sx,
      prevY: sy,
      vx,
      vy,
      r: Math.round(19 * this.uiScale),
      rot: 0,
      trail: [{ x: sx, y: sy }],
      alive: true,
    });

    this.shotsFired++;
    this.recoil = 1;
    this.aimAngle = Math.atan2(dy, dx);
    this.sound.throwShuriken();
    this.uiDirty = true;
    this._emitUI(true);
  }

  activateFocus() {
    if (this.phase !== 'playing' || !this.focusReady || this.focusActive) return;
    this.focusReady = false;
    this.focusCharge = 0;
    this.focusActive = true;
    this.focusRemainMs = GAME_CONFIG.focusDurationMs;
    this.sound.focusStart();
    this.particles.spawnRing(this.ninjaPos.x, this.ninjaPos.y, 170 * this.uiScale, PALETTE.jadeBright, 3, 0.45);
    this.particles.spawnFloatText(this.ninjaPos.x, this.ninjaPos.y - 44 * this.uiScale, 'ФОКУС', PALETTE.jadeBright, 1.15);
    this.uiDirty = true;
    this._emitUI(true);
  }

  // ---------------- Трей и анти-софтлок ----------------
  _addOrReplaceShuriken(value, { retryFlash = false } = {}) {
    const id = this.nextId++;
    const payload = {
      id,
      value: clamp(value, -GAME_CONFIG.shurikenMax, GAME_CONFIG.shurikenMax),
      retryFlash,
      bornAt: this.simTime,
    };

    if (this.shurikens.length >= GAME_CONFIG.trayCapacity) {
      // Стараемся не заменять выбранный или нужный для живой цели сюрикен
      const needed = new Set(this.targets.filter((t) => t.alive).map((t) => t.answer));
      let repl = this.shurikens.findIndex((s) => s.id !== this.selectedId && !needed.has(s.value));
      if (repl === -1) repl = this.shurikens.findIndex((s) => s.id !== this.selectedId && !needed.has(s.value));
      if (repl === -1) repl = this.shurikens.findIndex((s) => s.id !== this.selectedId);
      if (repl === -1) repl = 0;
      this.shurikens.splice(repl, 1, payload);
    } else {
      this.shurikens.push(payload);
    }
    if (this.selectedId === null) {
      this.selectedId = id;
    }
    this.uiDirty = true;
    return id;
  }

  _addDistractorShuriken() {
    const alive = this.targets.filter((t) => t.alive);
    const maxD = this.diffId === 'easy' ? 48 : this.diffId === 'master' ? 115 : 89;
    let val;
    if (alive.length > 0 && Math.random() < 0.7) {
      const base = alive[randi(0, alive.length - 1)].answer;
      const offset = [1, -1, 2, -2, 3, -3, 4, -4, 10, -10][randi(0, 9)];
      val = clamp(base + offset, -9, maxD);
      if (val === base) val = clamp(base + 1, -9, maxD);
    } else if (this.wave === 1) {
      val = randi(2, 32);
    } else {
      val = randi(1, Math.min(72, maxD));
    }
    if (this.shurikens.some((s) => s.value === val)) {
      val = clamp(val + randi(1, 5), -9, maxD);
    }
    if (this.shurikens.some((s) => s.value === val)) return;
    this._addOrReplaceShuriken(val);
  }

  _ensureAnswerFor(t) {
    if (this.shurikens.some((s) => s.value === t.answer)) return;
    this._addOrReplaceShuriken(t.answer);
  }

  maybeGrantRetry(value, force = false) {
    if (!force) {
      const hasTray = this.shurikens.some((s) => s.value === value);
      const hasFlight = this.flying.some((f) => f.alive && f.value === value);
      if (hasTray || hasFlight) return;
    }
    const target = this.targets.find((t) => t.alive && t.answer === value && (force || !t.retryGranted));
    if (!target) return;
    if (this.shurikens.some((s) => s.value === value)) return;

    target.retryGranted = true;
    this._addOrReplaceShuriken(value, { retryFlash: true });
    this.sound.retry();
    this.particles.spawnFloatText(target.x, target.y - target.r - 22 * this.uiScale, 'ВОЗВРАТ', PALETTE.jadeBright, 0.85, -36);
    this.uiDirty = true;
  }

  _softlockGuard() {
    const alive = this.targets.filter((t) => t.alive);
    if (alive.length === 0) {
      this.lastMatchCheck = this.simTime;
      return;
    }
    const needed = new Set(alive.map((t) => t.answer));
    const hasMatch = this.shurikens.some((s) => needed.has(s.value)) || this.flying.some((f) => f.alive && needed.has(f.value));
    if (hasMatch) {
      this.lastMatchCheck = this.simTime;
      return;
    }
    if (this.simTime - this.lastMatchCheck >= GAME_CONFIG.softlockGuardMs) {
      const pick = alive[randi(0, alive.length - 1)];
      this._addOrReplaceShuriken(pick.answer, { retryFlash: true });
      this.lastMatchCheck = this.simTime;
    }
  }

  // ---------------- Спавн врагов ----------------
  _getMaxActive() {
    const bossAlive = this.targets.some((t) => t.alive && t.tier === 'boss');
    if (bossAlive) return Math.min(2, this.diff.maxActiveCap);
    const p = this.correct + this.wrong;
    const raw = p < 3 ? 2 : p < 7 ? 3 : p < 14 ? 4 : 5;
    return Math.min(this.diff.maxActiveCap, raw);
  }

  _chooseLane(isBoss = false) {
    if (isBoss) return Math.floor(this.lanes / 2);
    const occ = Array.from({ length: this.lanes }, () => 0);
    for (const t of this.targets) {
      if (t.alive && t.lane >= 0 && t.lane < this.lanes) occ[t.lane]++;
    }
    let min = Infinity;
    for (let i = 0; i < this.lanes; i++) if (occ[i] < min) min = occ[i];
    const cands = [];
    for (let i = 0; i < this.lanes; i++) if (occ[i] === min) cands.push(i);
    return cands[randi(0, cands.length - 1)];
  }

  // Обычный враг (не элитный и не быстрый): КАБУТО, а с ростом счёта — ЮРЭЙ, ТЭНГУ, КАППА
  _pickRegularTier() {
    const r = Math.random();
    if (this.correct >= 6 && r < 0.1) return 'kappa';
    if (this.correct >= 5 && r < 0.22) return 'yurei';
    if (this.correct >= 3 && r < 0.36) return 'tengu';
    return 'basic';
  }

  // Задача для врага: во время «Ясности» все примеры простые
  _makeProblem(tier) {
    if (tier !== 'boss' && this.clarityRemainMs > 0) return generateClarityProblem(this.recentExprs);
    return generateProblem({ tier, wave: this.wave, difficulty: this.diffId, recentExprs: this.recentExprs });
  }

  // Через сколько мс нерешённый враг сменит пример (боссы и артефакты не меняются)
  _morphInterval(tier) {
    if (tier === 'boss' || isArtifactTier(tier)) return Infinity;
    const waveFactor = Math.max(0.6, 1 - (this.wave - 1) * 0.04);
    return this.diff.morphAfterMs * waveFactor;
  }

  _spawnEnemy(forceTier = null) {
    const diff = this.diff;
    let tier = forceTier;
    if (!tier) {
      const canSpawnArtifact =
        this.correct >= 2 &&
        this.simTime - this.lastArtifactAt >= GAME_CONFIG.artifactMinIntervalMs &&
        !this.targets.some((t) => t.alive && isArtifactTier(t.tier));

      if (canSpawnArtifact && Math.random() < GAME_CONFIG.artifactChance) {
        const needsHeal = this.mode.maxLives !== Infinity && this.wrong > 0;
        if (needsHeal && Math.random() < 0.48) {
          tier = 'lotus';
        } else {
          const r = Math.random();
          tier = r < 0.36 ? 'frost' : r < 0.7 ? 'slash' : 'sage';
        }
        this.lastArtifactAt = this.simTime;
      } else {
        const eliteChance =
          this.correct >= diff.eliteStart
            ? clamp(0.18 + (this.correct - diff.eliteStart) * 0.055, 0.18, diff.eliteCap)
            : 0;
        const roll = Math.random();
        if (roll < eliteChance) tier = 'elite';
        else if (roll < eliteChance + diff.swiftChance && this.correct >= 2) tier = 'swift';
        else tier = this._pickRegularTier();
      }
    }

    const meta = TIER_META[tier];
    const prob = this._makeProblem(tier);
    this.recentExprs.push(prob.expr);
    if (this.recentExprs.length > 7) this.recentExprs.shift();

    const r = Math.round(meta.baseR * this.uiScale);
    const lane = this._chooseLane(tier === 'boss');
    const padX = Math.max(36, Math.round(this.w * 0.06));
    const laneW = (this.w - padX * 2) / this.lanes;
    const laneCenter = tier === 'boss' ? this.w * 0.5 : padX + laneW * lane + laneW * 0.5;
    const x = clamp(laneCenter, r + 16, this.w - r - 16);
    const y = -r - 12;
    const waveSpeedMult = 1 + Math.min(0.45, (this.wave - 1) * 0.07);
    const speed = (meta.speed + rand(-2, 3)) * diff.speedMult * waveSpeedMult;

    const maxHp =
      tier === 'boss'
        ? this.modeId === 'classic'
          ? 2
          : Math.min(3, 2 + Math.floor(this.wave / 4))
        : tier === 'kappa'
          ? GAME_CONFIG.kappaHp
          : 1;

    const enemy = {
      id: this.nextId++,
      tier,
      expr: prob.expr,
      sub: prob.sub || '',
      answer: prob.answer,
      tag: prob.tag,
      x,
      baseX: x,
      y,
      r,
      vy: speed, // px/sec
      drift: meta.drift * this.uiScale,
      phase: rand(0, Math.PI * 2),
      lane,
      laneW,
      alive: true,
      retryGranted: false,
      hp: maxHp,
      maxHp,
      hitFlash: 0,
      dangerPulse: 0,
      spawnedAt: this.simTime,
      morphLeftMs: this._morphInterval(tier),
      morphPopAt: -1000,
    };

    this.targets.push(enemy);
    this._ensureAnswerFor(enemy);

    if (tier === 'tengu') this.sound.tenguCaw();
    else if (tier === 'yurei') this.sound.yureiWhisper();

    if (tier === 'boss') {
      this._emitWaveBanner('СЁГУН ПРИБЛИЖАЕТСЯ');
      this.sound.bossCrack();
      this.shakeAmp = Math.max(this.shakeAmp, 6);
    }

    this.uiDirty = true;
  }

  _updateWave() {
    const newWave = 1 + Math.floor(this.correct / 4);
    if (newWave > this.wave) {
      this.wave = newWave;
      this.sound.waveUp();
      this.sprites.setTheme(this._themeForWave());
      if (this.modeId !== 'classic' || this.correct < this.mode.hasBossAt) {
        this._emitWaveBanner(`ВОЛНА ${this.wave}`);
      }
      this.uiDirty = true;
    }
  }

  // Время суток меняется по волнам: закат → ночь → рассвет → ночь (фон плавно перетекает)
  _themeForWave() {
    const cycle = ['dusk', 'night', 'dawn', 'night'];
    return cycle[(this.wave - 1) % cycle.length];
  }

  _setBossMusic(on) {
    if (this.bossMusicOn === on) return;
    this.bossMusicOn = on;
    this.sound.musicBoss(on);
  }

  _syncBossMusic() {
    this._setBossMusic(this.targets.some((t) => t.alive && t.tier === 'boss'));
  }

  _emitWaveBanner(text) {
    if (this.onWaveBanner) this.onWaveBanner(text);
  }

  // ---------------- Игровой цикл ----------------
  _startLoop() {
    this.lastFrameTs = performance.now();
    const step = (ts) => {
      const rawDt = Math.max(0, Math.min(GAME_CONFIG.maxDtMs, ts - this.lastFrameTs));
      this.lastFrameTs = ts;
      this._tick(rawDt);
      this._render();
      this.rafId = requestAnimationFrame(step);
    };
    this.rafId = requestAnimationFrame(step);
  }

  _tick(rawDtMs) {
    const rawSec = rawDtMs / 1000;
    this.ambientTime += rawDtMs;
    this.sprites.stepFade(rawSec);

    // Обновляем живой шарф ниндзя и лёгкий эмбиент всегда (кроме паузы)
    if (this.phase !== 'paused') {
      this._updateScarf(rawSec);
    }

    if (this.phase === 'menu' || this.phase === 'over') {
      this.particles.update(rawSec, this.w, this.h, this.ambientTime / 1000, 1);
      return;
    }

    if (this.phase === 'paused') return;

    // Hitstop (микро-пауза при мощном ударе)
    if (this.hitstopMs > 0) {
      this.hitstopMs = Math.max(0, this.hitstopMs - rawDtMs);
      this.shakeAmp *= Math.pow(0.84, rawSec * 60);
      return;
    }

    this.simTime += rawDtMs;
    this.runTimeMs += rawDtMs;

    // Focus timer
    if (this.focusActive) {
      this.focusRemainMs = Math.max(0, this.focusRemainMs - rawDtMs);
      if (this.focusRemainMs <= 0) {
        this.focusActive = false;
        this.sound.focusEnd();
        this.uiDirty = true;
      }
    }

    // Freeze timer (Морозный Веер)
    if (this.freezeRemainMs > 0) {
      this.freezeRemainMs = Math.max(0, this.freezeRemainMs - rawDtMs);
    }

    // Таймер бонуса «Ясность»
    if (this.clarityRemainMs > 0) {
      this.clarityRemainMs = Math.max(0, this.clarityRemainMs - rawDtMs);
      if (this.clarityRemainMs === 0) this.sound.clarityOff();
    }

    const isFrozen = this.freezeRemainMs > 0;
    const enemyScale = isFrozen ? 0 : this.focusActive ? GAME_CONFIG.focusTimeScale : 1.0;
    const enemyDtSec = rawSec * enemyScale;

    this.recoil = Math.max(0, this.recoil - rawSec * 5.2);
    this.shakeAmp = this.shakeAmp > 0.15 ? this.shakeAmp * Math.pow(0.82, rawSec * 60) : 0;
    this.flashAlpha = Math.max(0, this.flashAlpha - rawSec * 2.6);
    this.slashBanner = Math.max(0, this.slashBanner - rawSec * 3.4);

    // Спавн босса или обычных врагов
    const bossAlive = this.targets.some((t) => t.alive && t.tier === 'boss');
    if (
      this.modeId === 'classic' &&
      !this.classicBossSpawned &&
      !bossAlive &&
      this.correct >= this.mode.hasBossAt
    ) {
      this.classicBossSpawned = true;
      this._spawnEnemy('boss');
    } else if (
      this.modeId === 'endless' &&
      this.mode.bossInterval > 0 &&
      !bossAlive &&
      this.correct > 0 &&
      this.correct % this.mode.bossInterval === 0 &&
      this.bossSpawnedAt !== this.correct
    ) {
      this.bossSpawnedAt = this.correct;
      this._spawnEnemy('boss');
    } else {
      this.spawnTimer += rawDtMs * (this.focusActive ? 0.55 : 1);
      const interval = Math.max(980, this.diff.spawnInterval - (this.wave - 1) * 90);
      const activeCount = this.targets.filter((t) => t.alive).length;
      if (this.spawnTimer >= interval && activeCount < this._getMaxActive()) {
        // Не спавним обычных врагов поверх финального босса в Классике
        if (!(this.modeId === 'classic' && this.classicBossSpawned)) {
          this.spawnTimer = 0;
          this._spawnEnemy();
          if (this.shurikens.length < GAME_CONFIG.trayBaselineMin) {
            this._addDistractorShuriken();
          } else if (
            this.shurikens.length < GAME_CONFIG.trayBaselineMax &&
            Math.random() < GAME_CONFIG.trayAddProb
          ) {
            this._addDistractorShuriken();
          }
        }
      }
    }

    this._syncBossMusic();

    // Анти-софтлок
    this._softlockGuard();

    // Движение врагов
    const killY = this.defenseY - 12 * this.uiScale;
    for (const t of this.targets) {
      if (!t.alive) continue;
      t.y += t.vy * enemyDtSec;
      const sway = Math.sin(this.simTime * 0.0014 * enemyScale + t.phase) * t.drift;
      const minX = t.r + 16;
      const maxX = this.w - t.r - 16;
      t.x = clamp(t.baseX + sway, minX, maxX);
      t.hitFlash = Math.max(0, t.hitFlash - rawSec);

      // Перемена примера: враг, которого долго не решают, получает новую задачу
      if (t.morphLeftMs < Infinity) {
        t.morphLeftMs -= enemyDtSec * 1000;
        const inFlight = this.flying.some((f) => f.alive && f.value === t.answer);
        if (t.morphLeftMs <= 0 && !inFlight) this._morphEnemy(t);
      }

      const distRatio = clamp((t.y - killY * 0.55) / (killY * 0.45), 0, 1);
      t.dangerPulse = distRatio;

      if (t.y + t.r * 0.65 >= killY) {
        t.alive = false;
        this._handleEnemyBreach(t);
        if (this.phase === 'over') return;
      }
    }

    // Движение летящих сюрикенов
    for (const f of this.flying) {
      if (!f.alive) continue;
      f.prevX = f.x;
      f.prevY = f.y;
      f.x += f.vx * rawSec;
      f.y += f.vy * rawSec;
      f.rot += GAME_CONFIG.shurikenRotSpeed * rawSec;

      f.trail.push({ x: f.x, y: f.y });
      if (f.trail.length > 9) f.trail.shift();

      if (f.x < -70 || f.x > this.w + 70 || f.y < -90 || f.y > this.h + 90) {
        f.alive = false;
        this.sound.miss();
        this.maybeGrantRetry(f.value);
      }
    }

    // Swept segment-circle коллизии (никакого туннелирования!)
    for (const f of this.flying) {
      if (!f.alive) continue;
      for (const t of this.targets) {
        if (!t.alive) continue;
        const R = t.r + f.r * 0.92;
        const d2 = distToSegmentSq(t.x, t.y, f.prevX, f.prevY, f.x, f.y);
        if (d2 <= R * R) {
          f.alive = false;
          this._handleCollision(f, t);
          if (this.phase === 'over') return;
          break;
        }
      }
    }

    // Очистка
    if (this.targets.some((t) => !t.alive)) {
      this.targets = this.targets.filter((t) => t.alive);
    }
    if (this.flying.some((f) => !f.alive)) {
      this.flying = this.flying.filter((f) => f.alive);
    }

    this._updateLockedEnemy();
    this.particles.update(rawSec, this.w, this.h, this.simTime / 1000, enemyScale);

    // Ограничиваем частоту уведомлений DOM до ~15 Гц при обновлении таймеров
    if (this.uiDirty || this.simTime - this.lastUiNotify >= 65) {
      this._emitUI(false);
    }
  }

  _handleCollision(f, t) {
    const isArtifact = isArtifactTier(t.tier);

    if (f.value === t.answer) {
      // АРТЕФАКТ (не увеличивает счётчик победы над боссом, даёт бонус и комбо!)
      if (isArtifact) {
        t.alive = false;
        this.hits++;
        this.combo++;
        if (this.combo > this.maxCombo) this.maxCombo = this.combo;
        const meta = TIER_META[t.tier];
        const pts = Math.round(meta.points * this.diff.scoreMult);
        this.score += pts;

        if (t.tier === 'lotus') {
          if (this.mode.maxLives !== Infinity && this.wrong > 0) {
            this.wrong--;
            this.particles.spawnFloatText(t.x, t.y, `+1 ЖИЗНЬ · +${pts}`, PALETTE.jadeBright, 1.18);
          } else {
            this.score += 180;
            this.particles.spawnFloatText(t.x, t.y, `ДАР ЛОТОСА +${pts + 180}`, PALETTE.jadeBright, 1.15);
          }
          this.particles.spawnPetals(t.x, t.y, 16, PALETTE.jadeBright);
          this.particles.spawnRing(t.x, t.y, t.r * 3.0, PALETTE.jadeBright, 3, 0.45);
          this.sound.retry();
        } else if (t.tier === 'frost') {
          this.freezeRemainMs = GAME_CONFIG.freezeDurationMs;
          this.flashColor = PALETTE.ice;
          this.flashAlpha = 0.2;
          this.particles.spawnBurst(t.x, t.y, { count: 24, color: PALETTE.iceBright, accent: PALETTE.ivory, speed: 260, ink: false });
          this.particles.spawnRing(t.x, t.y, t.r * 4.2, PALETTE.iceBright, 3.2, 0.52);
          this.particles.spawnFloatText(t.x, t.y, `ЗАМОРОЗКА 3.6с`, PALETTE.iceBright, 1.18);
          this.sound.focusStart();
        } else if (t.tier === 'sage') {
          this._activateClarity(t);
        } else {
          // Печать Катаны: рассекает ближайшего к земле обычного врага!
          this.sound.bossCrack();
          this.particles.spawnBurst(t.x, t.y, { count: 22, color: PALETTE.vermilionBright, accent: PALETTE.ivory, speed: 280 });
          this.particles.spawnSlash(t.x, t.y, -0.45, 220 * this.uiScale, PALETTE.ivory, 6);
          const victim = this.targets
            .filter((e) => e.alive && e.id !== t.id && e.tier !== 'boss' && !isArtifactTier(e.tier))
            .sort((a, b) => b.y - a.y)[0];
          if (victim) {
            victim.alive = false;
            this.correct++;
            this.score += Math.round(TIER_META[victim.tier].points * this.diff.scoreMult);
            this.particles.spawnSlash(victim.x, victim.y, 0.3, victim.r * 4.2, PALETTE.vermilionBright, 7);
            this.particles.spawnBurst(victim.x, victim.y, { count: 20, color: PALETTE.vermilionBright, accent: PALETTE.goldBright, speed: 260 });
            this.particles.spawnFloatText(victim.x, victim.y, `СРЕЗ КАТАНЫ!`, PALETTE.goldBright, 1.12);
          } else {
            this.particles.spawnFloatText(t.x, t.y, `КАТАНА +${pts}`, PALETTE.vermilionBright, 1.1);
          }
          this.shakeAmp = 8;
        }
        this.lastMatchCheck = this.simTime;
        this._updateWave();
        if (this.mode.goal !== Infinity && this.correct >= this.mode.goal) {
          this._finishRun(true);
          return;
        }
        this.uiDirty = true;
        return;
      }

      // ВЕРНОЕ ПОПАДАНИЕ ПО ВРАГУ
      this.hits++;
      this.correct++;
      this.combo++;
      if (this.combo > this.maxCombo) this.maxCombo = this.combo;
      this.sound.combo(this.combo);

      // Заряд Фокуса
      if (!this.focusActive && !this.focusReady) {
        this.focusCharge++;
        if (this.focusCharge >= GAME_CONFIG.focusChargeNeeded) {
          this.focusReady = true;
          this.particles.spawnFloatText(this.ninjaPos.x, this.ninjaPos.y - 68 * this.uiScale, 'ФОКУС ГОТОВ [SHIFT]', PALETTE.jadeBright, 0.9, -42);
        }
      }

      const meta = TIER_META[t.tier];
      const comboMult = 1 + Math.min(2.0, (this.combo - 1) * 0.25);
      const quickDraw = this.simTime - t.spawnedAt <= GAME_CONFIG.quickDrawMs;
      const quickBonus = quickDraw ? 50 : 0;
      const pts = Math.round(meta.points * this.diff.scoreMult * comboMult) + quickBonus;
      this.score += pts;

      // Многофазный босс
      if ((t.tier === 'boss' || t.tier === 'kappa') && t.hp > 1) {
        t.hp--;
        t.hitFlash = 0.22;
        const nextProb = this._makeProblem(t.tier);
        this.recentExprs.push(nextProb.expr);
        t.expr = nextProb.expr;
        t.sub = nextProb.sub || '';
        t.answer = nextProb.answer;
        t.retryGranted = false;
        this._ensureAnswerFor(t);

        if (t.tier === 'boss') this.sound.bossCrack();
        else this.sound.kappaCrack();
        this.hitstopMs = GAME_CONFIG.hitstopBossMs;
        this.shakeAmp = 10;
        this.slashBanner = 0.8;
        this.particles.spawnBurst(t.x, t.y, { count: 26, color: PALETTE.goldBright, accent: PALETTE.vermilionBright, speed: 300 });
        this.particles.spawnRing(t.x, t.y, t.r * 2.5, PALETTE.goldBright, 3.5, 0.45);
        this.particles.spawnSlash(t.x, t.y, rand(-0.7, 0.7), t.r * 3.8, PALETTE.goldBright, 7);
        this.particles.spawnFloatText(
          t.x,
          t.y - t.r * 0.4,
          `${t.tier === 'boss' ? 'БРОНЯ СБИТА' : 'ПАНЦИРЬ СБИТ'}! +${pts}`,
          PALETTE.goldBright,
          1.15
        );
      } else {
        // Уничтожение врага
        t.alive = false;
        if (t.tier === 'boss') {
          this.sound.bossKill();
          this.hitstopMs = GAME_CONFIG.hitstopBossMs + 20;
          this.shakeAmp = 14;
          this.slashBanner = 1.0;
          this.flashColor = PALETTE.gold;
          this.flashAlpha = 0.22;
          this.particles.spawnBurst(t.x, t.y, { count: 44, color: PALETTE.goldBright, accent: PALETTE.vermilionBright, speed: 360 });
          this.particles.spawnPetals(t.x, t.y, 18, PALETTE.goldBright);
          this.particles.spawnRing(t.x, t.y, t.r * 3.3, PALETTE.goldBright, 4, 0.55);
          this.particles.spawnSlash(t.x, t.y, -0.35, t.r * 5.0, PALETTE.ivory, 8);
          this.particles.spawnSlash(t.x, t.y, 0.55, t.r * 4.2, PALETTE.goldBright, 6);
          this.particles.spawnFloatText(t.x, t.y, `СЁГУН ПОВЕРЖЕН +${pts}`, PALETTE.goldBright, 1.32);
        } else if (t.tier === 'elite') {
          this.sound.hit('elite', this.combo);
          this.hitstopMs = GAME_CONFIG.hitstopEliteMs;
          this.shakeAmp = 8;
          this.slashBanner = 0.55;
          this.particles.spawnBurst(t.x, t.y, { count: 28, color: PALETTE.gold, accent: PALETTE.ivory, speed: 290 });
          this.particles.spawnPetals(t.x, t.y, 10, PALETTE.goldBright);
          this.particles.spawnRing(t.x, t.y, t.r * 2.4, PALETTE.gold, 3, 0.42);
          this.particles.spawnSlash(t.x, t.y, Math.atan2(f.vy, f.vx), t.r * 3.4, PALETTE.goldBright, 6);
          this.particles.spawnFloatText(t.x, t.y, `+${pts}`, PALETTE.goldBright, 1.15);
        } else {
          this.sound.hit('basic', this.combo);
          this.hitstopMs = this.combo >= 4 ? GAME_CONFIG.hitstopBasicMs + 10 : GAME_CONFIG.hitstopBasicMs;
          this.shakeAmp = Math.max(this.shakeAmp, this.combo >= 4 ? 5.5 : 3.6);
          this.particles.spawnBurst(t.x, t.y, {
            count: 20,
            color: t.tier === 'swift' ? PALETTE.steelBright : PALETTE.vermilion,
            accent: PALETTE.ivory,
            speed: 240,
          });
          this.particles.spawnPetals(t.x, t.y, 7, PALETTE.vermilionBright);
          this.particles.spawnRing(t.x, t.y, t.r * 2.0, PALETTE.ivory, 2.2, 0.34);
          this.particles.spawnSlash(t.x, t.y, Math.atan2(f.vy, f.vx) + 0.12, t.r * 2.9, PALETTE.ivory, 4.5);
          this.particles.spawnFloatText(t.x, t.y, `+${pts}`, PALETTE.jadeBright, 1.0);
        }

        if (quickDraw) {
          this.particles.spawnFloatText(t.x, t.y - 46 * this.uiScale, 'БЫСТРО +50', PALETTE.ivory, 0.78, -68);
        }
        if (this.combo >= 3) {
          this.particles.spawnFloatText(t.x, t.y - 26 * this.uiScale, `КОМБО ×${this.combo}`, PALETTE.goldBright, 0.88, -72);
        }

        // Небольшой шанс бонусной отвлекающей фишки, чтобы трей оставался живым
        if (this.shurikens.length < GAME_CONFIG.trayBaselineMin) {
          this._addDistractorShuriken();
        }
      }

      this.lastMatchCheck = this.simTime;
      this._updateWave();

      // Победа в Классическом режиме
      if (this.mode.goal !== Infinity && this.correct >= this.mode.goal) {
        this._finishRun(true);
        return;
      }
      this.uiDirty = true;
    } else {
      // НЕВЕРНОЕ ПОПАДАНИЕ
      if (this.combo >= 3) this.sound.comboBreak();
      this.sound.wrong();
      this.shakeAmp = 9;
      this.flashColor = PALETTE.vermilion;
      this.flashAlpha = 0.25;
      this.combo = 0;
      this.focusCharge = 0;

      this.particles.spawnBurst(f.x, f.y, { count: 14, color: PALETTE.vermilionBright, accent: '#3a1418', speed: 180 });
      this.particles.spawnSlash(f.x, f.y, 0.78, 42 * this.uiScale, PALETTE.vermilionBright, 4);
      this.particles.spawnSlash(f.x, f.y, -0.78, 42 * this.uiScale, PALETTE.vermilionBright, 4);
      this.particles.spawnFloatText(t.x, t.y - t.r * 0.2, `${f.value} ≠ ${t.answer}`, PALETTE.vermilionBright, 1.05);

      // Возвращаем правильный ответ для живой цели И для той цели, чей сюрикен случайно потратили
      this.maybeGrantRetry(t.answer);
      if (f.value !== t.answer) {
        this.maybeGrantRetry(f.value);
      }

      if (this.mode.maxLives !== Infinity && !isArtifact) {
        this.wrong++;
        if (this.wrong >= this.mode.maxLives) {
          this._finishRun(false);
          return;
        }
      }
      this.uiDirty = true;
    }
  }

  // Смена примера у врага. Старый сюрикен в трее остаётся, новый добавится автоматически.
  _morphEnemy(t) {
    const old = t.answer;
    const oldExpr = t.expr;
    let prob = this._makeProblem(t.tier);
    for (let i = 0; i < 6 && (prob.answer === old || prob.expr === oldExpr); i++) {
      prob = this._makeProblem(t.tier);
    }
    this.recentExprs.push(prob.expr);
    if (this.recentExprs.length > 7) this.recentExprs.shift();
    t.expr = prob.expr;
    t.sub = prob.sub || '';
    t.answer = prob.answer;
    t.tag = prob.tag;
    t.retryGranted = false;
    t.morphLeftMs = this._morphInterval(t.tier);
    t.morphPopAt = this.simTime;
    this.morphs++;
    this._ensureAnswerFor(t);
    this.sound.morph();
    this.particles.spawnBurst(t.x, t.y, { count: 10, color: PALETTE.ivoryMuted, accent: PALETTE.ivory, speed: 140 });
    this.particles.spawnFloatText(t.x, t.y - t.r - 20 * this.uiScale, 'ПЕРЕМЕНА', PALETTE.ivorySoft, 0.82, -40);
    this.uiDirty = true;
  }

  // Бонус «Ясность»: все живые примеры становятся простыми на несколько секунд
  _activateClarity(t) {
    this.clarityRemainMs = GAME_CONFIG.clarityDurationMs;
    this.sound.sageChime();
    this.flashColor = PALETTE.goldBright;
    this.flashAlpha = 0.14;
    this.particles.spawnRing(t.x, t.y, t.r * 3.2, PALETTE.goldBright, 3, 0.5);
    this.particles.spawnBurst(t.x, t.y, { count: 18, color: PALETTE.goldBright, accent: PALETTE.ivory, speed: 230, ink: false });
    this.particles.spawnFloatText(t.x, t.y, 'ЯСНОСТЬ · 8 с', PALETTE.goldBright, 1.15);
    for (const e of this.targets) {
      if (!e.alive || e.id === t.id || e.tier === 'boss') continue;
      const prob = generateClarityProblem(this.recentExprs);
      this.recentExprs.push(prob.expr);
      if (this.recentExprs.length > 7) this.recentExprs.shift();
      e.expr = prob.expr;
      e.sub = '';
      e.answer = prob.answer;
      e.tag = prob.tag;
      e.retryGranted = false;
      e.morphLeftMs = this._morphInterval(e.tier);
      this._ensureAnswerFor(e);
    }
    this.uiDirty = true;
  }

  // Кольцо сокращается за секунду до перемены: игрок видит, что пример скоро сменится
  _drawMorphWarning(ctx, t) {
    if (!(t.morphLeftMs <= GAME_CONFIG.morphWarnMs)) return;
    const k = Math.max(0, t.morphLeftMs / GAME_CONFIG.morphWarnMs);
    const r = t.r * (1.18 + 0.5 * k);
    ctx.save();
    ctx.globalAlpha = 0.3 + 0.55 * (1 - k);
    ctx.strokeStyle = PALETTE.goldBright;
    ctx.lineWidth = 1.6 * this.uiScale;
    ctx.setLineDash([3 * this.uiScale, 6 * this.uiScale]);
    ctx.lineDashOffset = -this.simTime * 0.05;
    ctx.beginPath();
    ctx.arc(t.x, t.y, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  _handleEnemyBreach(t) {
    const isArtifact = isArtifactTier(t.tier);
    if (isArtifact) {
      this.particles.spawnPetals(t.x, this.defenseY - 8, 8, TIER_META[t.tier].color);
      return;
    }

    this.particles.spawnBurst(t.x, this.defenseY - 8, { count: 18, color: PALETTE.vermilion, accent: PALETTE.ivoryMuted, speed: 180 });
    this.particles.spawnRing(t.x, this.defenseY - 8, 64 * this.uiScale, PALETTE.vermilion, 2.5, 0.36);

    // Если в Классике Сёгун прорвал оборону, не софтлочим матч — он вернётся!
    if (this.modeId === 'classic' && t.tier === 'boss') {
      this.classicBossSpawned = false;
    }

    if (this.mode.maxLives === Infinity) {
      // В режиме Дзэн просто мягко растворяем
      this.particles.spawnFloatText(t.x, this.defenseY - 34, `ОТВЕТ: ${t.answer}`, PALETTE.ivorySoft, 0.92);
      this.uiDirty = true;
      return;
    }

    this.sound.wrong();
    this.shakeAmp = 11;
    this.flashColor = PALETTE.vermilion;
    this.flashAlpha = 0.28;
    this.combo = 0;
    this.focusCharge = 0;
    this.wrong++;
    this.particles.spawnFloatText(t.x, this.defenseY - 36, `ПРОРЫВ · ${t.answer}`, PALETTE.vermilionBright, 1.05);

    if (this.wrong >= this.mode.maxLives) {
      this._finishRun(false);
      return;
    }
    this.uiDirty = true;
  }

  _finishRun(victory) {
    this.phase = 'over';
    this._setBossMusic(false);
    this.focusActive = false;
    this.focusRemainMs = 0;

    const rec = this.store.records;
    const prevModeBest = rec.bestByMode[this.modeId] || 0;
    const isNewBestScore = this.score > prevModeBest && this.score > 0;
    if (isNewBestScore) rec.bestByMode[this.modeId] = this.score;
    if (this.score > rec.bestScore) rec.bestScore = this.score;
    if (this.maxCombo > rec.bestCombo) rec.bestCombo = this.maxCombo;
    if (this.wave > rec.bestWave) rec.bestWave = this.wave;
    rec.totalHits += this.hits;
    if (victory && this.modeId === 'classic') {
      rec.classicCleared++;
      if (!rec.classicBestTimeMs || this.runTimeMs < rec.classicBestTimeMs) {
        rec.classicBestTimeMs = Math.round(this.runTimeMs);
      }
    }
    this.onSaveStore();

    if (victory) this.sound.victory();
    else this.sound.defeat();

    const accuracy = this.shotsFired > 0 ? Math.min(100, Math.round((this.hits / this.shotsFired) * 100)) : 0;
    const grade = gradeRun({ victory, accuracy, wrong: this.wrong });
    this._emitUI(true);
    if (this.onGameOver) {
      this.onGameOver({
        victory,
        grade,
        modeTitle: this.mode.title,
        diffTitle: this.diff.title,
        score: this.score,
        isNewBestScore,
        correct: this.correct,
        wrong: this.wrong,
        maxCombo: this.maxCombo,
        wave: this.wave,
        morphs: this.morphs,
        accuracy,
        timeMs: this.runTimeMs,
        bestScore: rec.bestByMode[this.modeId] || 0,
      });
    }
  }

  // Дуга оставшегося окна «быстрого ответа» (+50): тает по часовой стрелке
  _drawQuickDrawRing(ctx, t) {
    if (t.tier === 'boss' || isArtifactTier(t.tier)) return;
    const left = 1 - (this.simTime - t.spawnedAt) / GAME_CONFIG.quickDrawMs;
    if (left <= 0) return;
    const r = t.r + 7 * this.uiScale;
    const start = -Math.PI / 2;
    ctx.save();
    ctx.globalAlpha = 0.5 + 0.3 * Math.min(1, left * 4);
    ctx.strokeStyle = PALETTE.jadeBright;
    ctx.lineWidth = 2 * this.uiScale;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(t.x, t.y, r, start, start + Math.PI * 2 * left);
    ctx.stroke();
    ctx.restore();
  }

  // ---------------- Динамический шарф ниндзя ----------------
  _updateScarf(dtSec) {
    const np = this.ninjaPos;
    const anchorX = np.x - 4 * this.uiScale;
    const anchorY = np.y - 10 * this.uiScale + this.recoil * 4 * this.uiScale;
    if (this.scarf.length === 0) return;

    this.scarf[0].x = anchorX;
    this.scarf[0].y = anchorY;

    const segLen = 7.5 * this.uiScale;
    const t = this.ambientTime * 0.004;
    const windX = -48 * this.uiScale - (this.focusActive ? 26 * this.uiScale : 0);
    for (let i = 1; i < this.scarf.length; i++) {
      const prev = this.scarf[i - 1];
      const cur = this.scarf[i];
      const flutter = Math.sin(t + i * 0.8) * 18 * this.uiScale;
      cur.x += (prev.x + windX * 0.18 - cur.x) * Math.min(1, dtSec * 11);
      cur.y += (prev.y + flutter * 0.18 - cur.y) * Math.min(1, dtSec * 11);
      // Ограничение длины звена
      const dx = cur.x - prev.x;
      const dy = cur.y - prev.y;
      const d = Math.hypot(dx, dy) || 1;
      if (d !== segLen) {
        cur.x = prev.x + (dx / d) * segLen;
        cur.y = prev.y + (dy / d) * segLen;
      }
    }
  }

  // ---------------- Рендер ----------------
  _render() {
    const ctx = this.ctx;
    const bg = this.sprites.ensureBackground(this.w, this.h, this.dpr, this.defenseY, this.store.highQuality);

    ctx.save();
    if (this.shakeAmp > 0.15) {
      const sx = (Math.random() - 0.5) * this.shakeAmp * 1.6;
      const sy = (Math.random() - 0.5) * this.shakeAmp * 1.6;
      ctx.translate(sx, sy);
    }

    // 1. Кэшированный фон + живые звёзды, плывущие облака и фонари торо
    ctx.drawImage(bg, 0, 0, this.w, this.h);
    this.sprites.drawFade(ctx, this.w, this.h);
    this.sprites.drawDynamicBackdrop(ctx, this.w, this.h, this.defenseY, this.ambientTime / 1000);

    // 2. Атмосферные лепестки и угольки
    this.particles.drawAmbient(ctx);

    // 3. Нефритовая дымка при Фокусе (Slow-Mo) или ледяная при Заморозке
    if (this.focusActive || this.freezeRemainMs > 0) {
      const vig = ctx.createRadialGradient(
        this.w * 0.5,
        this.h * 0.5,
        Math.min(this.w, this.h) * 0.25,
        this.w * 0.5,
        this.h * 0.5,
        Math.max(this.w, this.h) * 0.72
      );
      vig.addColorStop(0, 'rgba(0, 0, 0, 0)');
      vig.addColorStop(1, this.freezeRemainMs > 0 ? 'rgba(38, 108, 160, 0.36)' : 'rgba(20, 72, 58, 0.34)');
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, this.w, this.h);
    }

    // 3b. Золотистая дымка во время «Ясности»
    if (this.clarityRemainMs > 0) {
      const fadeK = Math.min(1, this.clarityRemainMs / 900);
      const cv = ctx.createRadialGradient(this.w * 0.5, this.h * 0.5, Math.min(this.w, this.h) * 0.3, this.w * 0.5, this.h * 0.5, Math.max(this.w, this.h) * 0.8);
      cv.addColorStop(0, 'rgba(0, 0, 0, 0)');
      cv.addColorStop(1, `rgba(229, 185, 92, ${(0.2 * fadeK).toFixed(3)})`);
      ctx.fillStyle = cv;
      ctx.fillRect(0, 0, this.w, this.h);
    }

    // 4. Лёгкий росчерк-вспышка при крите/боссе
    if (this.slashBanner > 0.02) {
      ctx.save();
      ctx.globalAlpha = this.slashBanner * 0.12;
      ctx.fillStyle = PALETTE.goldBright;
      ctx.translate(this.w * 0.5, this.h * 0.45);
      ctx.rotate(-0.18);
      ctx.fillRect(-this.w, -18 * this.uiScale, this.w * 2, 36 * this.uiScale);
      ctx.restore();
    }

    // 5. Линия прицеливания
    const np = this.ninjaPos;
    if (this.phase === 'playing' && this.pointerActive) {
      const sel = this.shurikens.find((s) => s.id === this.selectedId);
      const locked = this.targets.find((t) => t.alive && t.id === this.lockedEnemyId);
      this.sprites.drawAimGuide(
        ctx,
        np.x,
        np.y - 16 * this.uiScale,
        this.pointerX,
        this.pointerY,
        Boolean(sel),
        locked,
        this.focusActive,
        this.simTime,
        this.uiScale
      );
    }

    // 6. Враги + тонкий индикатор угрозы на линии обороны
    const defY = this.defenseY;
    for (const t of this.targets) {
      if (!t.alive) continue;
      if (t.dangerPulse > 0.55) {
        const threat = (t.dangerPulse - 0.55) / 0.45;
        const pulse = 0.72 + Math.sin(this.simTime * 0.015 + t.phase) * 0.28;
        ctx.save();
        ctx.globalAlpha = threat * pulse * 0.65;
        const gw = t.r * 2.8;
        const grad = ctx.createRadialGradient(t.x, defY, 2, t.x, defY, gw * 0.5);
        grad.addColorStop(0, PALETTE.vermilionBright);
        grad.addColorStop(1, 'rgba(224, 66, 72, 0)');
        ctx.fillStyle = grad;
        ctx.fillRect(t.x - gw * 0.5, defY - 12, gw, 24);
        ctx.restore();
      }
      this.sprites.drawEnemy(ctx, t, this.simTime, this.uiScale, t.id === this.lockedEnemyId, this.freezeRemainMs > 0);
      this._drawQuickDrawRing(ctx, t);
      this._drawMorphWarning(ctx, t);
    }

    // 7. Летящие сюрикены
    for (const f of this.flying) {
      if (!f.alive) continue;
      this.sprites.drawFlyingShuriken(ctx, f, this.uiScale);
    }

    // 8. Ниндзя-Хранитель на линии обороны (с заряженным сюрикеном в руке!)
    const armed = this.phase === 'playing' ? this.shurikens.find((s) => s.id === this.selectedId) : null;
    this.sprites.drawNinja(
      ctx,
      np.x,
      np.y,
      this.aimAngle,
      this.recoil,
      this.scarf,
      this.combo,
      this.focusActive,
      this.ambientTime,
      this.uiScale,
      armed
    );

    // 9. Эффекты (кольца, разрезы, частицы, всплывающий текст)
    this.particles.drawEffects(ctx, this.uiScale);

    // 10. Короткая вспышка экрана при ошибке/боссе
    if (this.flashAlpha > 0.01) {
      ctx.fillStyle = this.flashColor;
      ctx.globalAlpha = this.flashAlpha;
      ctx.fillRect(-20, -20, this.w + 40, this.h + 40);
      ctx.globalAlpha = 1;
    }

    ctx.restore();
  }

  _emitUI(force) {
    if (!this.onStateChange) return;
    this.uiDirty = false;
    this.lastUiNotify = this.simTime;

    this.onStateChange({
      phase: this.phase,
      modeId: this.modeId,
      diffId: this.diffId,
      mode: this.mode,
      diff: this.diff,
      score: this.score,
      correct: this.correct,
      wrong: this.wrong,
      maxLives: this.mode.maxLives,
      goal: this.mode.goal,
      combo: this.combo,
      wave: this.wave,
      focusCharge: this.focusCharge,
      focusNeeded: GAME_CONFIG.focusChargeNeeded,
      focusReady: this.focusReady,
      clarityMs: this.clarityRemainMs,
      focusActive: this.focusActive,
      focusPct: this.focusActive
        ? this.focusRemainMs / GAME_CONFIG.focusDurationMs
        : this.focusCharge / GAME_CONFIG.focusChargeNeeded,
      shurikens: this.shurikens.map((s) => ({
        id: s.id,
        value: s.value,
        retryFlash: Boolean(s.retryFlash && this.simTime - s.bornAt < 650),
        selected: s.id === this.selectedId,
      })),
      records: this.store.records,
      muted: this.store.muted,
      highQuality: this.store.highQuality,
      force,
    });
  }
}
