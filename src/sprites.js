import { PALETTE, TIER_META, isArtifactTier } from './constants.js';

// Палитры времени суток: неба, луны и горных хребтов. Смена плавная (кросс-фейд).
const THEMES = {
  night: {
    sky: ['#070b14', '#101a2a', '#1e2433', '#31212a'],
    moonGlow: 'moon',
    moonA: 'rgba(255, 246, 224, 0.34)',
    moonB: 'rgba(244, 214, 178, 0.20)',
    far: '#1a2030',
    near: '#131824',
    ridge: '#0c1018',
    floor: ['#1a1416', '#121015', '#07090d'],
    starAlpha: 1,
  },
  dusk: {
    sky: ['#170d20', '#3a1d30', '#74303a', '#b9584a'],
    moonGlow: 'lantern',
    moonA: 'rgba(255, 210, 170, 0.46)',
    moonB: 'rgba(244, 160, 120, 0.22)',
    far: '#2a1a2c',
    near: '#1f1426',
    ridge: '#150d18',
    floor: ['#22141a', '#170f14', '#0a070a'],
    starAlpha: 0.3,
  },
  dawn: {
    sky: ['#102330', '#27434e', '#6f8f86', '#d8c397'],
    moonGlow: 'moon',
    moonA: 'rgba(236, 246, 240, 0.36)',
    moonB: 'rgba(190, 230, 214, 0.2)',
    far: '#1b2e36',
    near: '#152529',
    ridge: '#0d1a1e',
    floor: ['#1a1f1d', '#131816', '#080b0a'],
    starAlpha: 0.45,
  },
};

const easeOutBack = (x) => {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * (x - 1) ** 3 + c1 * (x - 1) ** 2;
};

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

export class SpriteRenderer {
  constructor() {
    this.paperPatternCanvas = this._buildPaperTexture();
    this.glows = {
      vermilion: this._buildGlow('rgba(232, 67, 74, 0.52)', 'rgba(232, 67, 74, 0)'),
      gold: this._buildGlow('rgba(229, 185, 92, 0.56)', 'rgba(229, 185, 92, 0)'),
      jade: this._buildGlow('rgba(66, 201, 163, 0.52)', 'rgba(66, 201, 163, 0)'),
      ice: this._buildGlow('rgba(114, 200, 255, 0.52)', 'rgba(114, 200, 255, 0)'),
      steel: this._buildGlow('rgba(173, 192, 212, 0.42)', 'rgba(173, 192, 212, 0)'),
      moon: this._buildGlow('rgba(244, 224, 194, 0.32)', 'rgba(244, 224, 194, 0)'),
      lantern: this._buildGlow('rgba(246, 174, 84, 0.52)', 'rgba(246, 174, 84, 0)'),
    };
    this.bgCanvas = null;
    this.bgKey = '';
    this.theme = 'night';
    this.prevBg = null;
    this.fadeT = 1;
    this.stars = this._genStars(54);
    this.clouds = [
      { x: 0.14, y: 0.22, w: 210, h: 24, speed: 6 },
      { x: 0.62, y: 0.17, w: 260, h: 28, speed: 4.5 },
      { x: 0.36, y: 0.33, w: 190, h: 20, speed: 8 },
      { x: 0.85, y: 0.29, w: 170, h: 18, speed: 5.2 },
    ];
  }

  // Смена времени суток: старый фон остаётся и растворяется над новым (~2.2 с)
  setTheme(name) {
    if (!THEMES[name] || name === this.theme) return;
    this.prevBg = this.bgCanvas;
    this.fadeT = 0;
    this.theme = name;
  }

  stepFade(dtSec) {
    if (this.fadeT >= 1) return;
    this.fadeT = Math.min(1, this.fadeT + dtSec / 2.2);
    if (this.fadeT >= 1) this.prevBg = null;
  }

  drawFade(ctx, w, h) {
    if (!this.prevBg || this.fadeT >= 1) return;
    const k = this.fadeT * this.fadeT * (3 - 2 * this.fadeT);
    ctx.save();
    ctx.globalAlpha = 1 - k;
    ctx.drawImage(this.prevBg, 0, 0, w, h);
    ctx.restore();
  }

  _genStars(count) {
    const out = [];
    for (let i = 0; i < count; i++) {
      out.push({
        u: Math.random(),
        v: Math.random() * 0.58,
        r: 0.7 + Math.random() * 1.4,
        phase: Math.random() * Math.PI * 2,
      });
    }
    return out;
  }

  _buildPaperTexture() {
    const s = 180;
    const c = makeCanvas(s, s);
    const ctx = c.getContext('2d');
    const img = ctx.createImageData(s, s);
    const d = img.data;
    for (let i = 0; i < d.length; i += 4) {
      const v = 190 + Math.floor((Math.random() - 0.5) * 80);
      d[i] = v;
      d[i + 1] = v - 3;
      d[i + 2] = v - 8;
      d[i + 3] = Math.floor(Math.random() * 9);
    }
    ctx.putImageData(img, 0, 0);
    ctx.strokeStyle = 'rgba(244,236,222,0.032)';
    ctx.lineWidth = 0.7;
    for (let i = 0; i < 20; i++) {
      const x = Math.random() * s;
      const y = Math.random() * s;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + (Math.random() - 0.5) * 24, y + (Math.random() - 0.5) * 8);
      ctx.stroke();
    }
    return c;
  }

  _buildGlow(inner, outer) {
    const s = 128;
    const c = makeCanvas(s, s);
    const ctx = c.getContext('2d');
    const g = ctx.createRadialGradient(s / 2, s / 2, 2, s / 2, s / 2, s / 2);
    g.addColorStop(0, inner);
    g.addColorStop(0.5, inner.replace(/0\.\d+\)/, '0.16)'));
    g.addColorStop(1, outer);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, s, s);
    return c;
  }

  ensureBackground(w, h, dpr, defenseY, highQuality) {
    const key = `${w}x${h}@${dpr}:${Math.round(defenseY)}:${highQuality ? 1 : 0}:${this.theme}`;
    if (this.bgCanvas && this.bgKey === key) return this.bgCanvas;
    this.bgKey = key;

    const c = makeCanvas(Math.max(1, Math.round(w * dpr)), Math.max(1, Math.round(h * dpr)));
    const ctx = c.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const th = THEMES[this.theme] || THEMES.night;

    // 1. Богатый ночной градиент с тёплым рубиновым горизонтом
    const sky = ctx.createLinearGradient(0, 0, 0, defenseY);
    sky.addColorStop(0, th.sky[0]);
    sky.addColorStop(0.38, th.sky[1]);
    sky.addColorStop(0.72, th.sky[2]);
    sky.addColorStop(1, th.sky[3]);
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);

    // 2. Огромная сияющая полная луна
    const moonR = Math.max(66, Math.min(138, Math.min(w, h) * 0.165));
    const moonX = w * 0.5;
    const moonY = Math.max(moonR + 40, h * 0.28);
    ctx.drawImage(this.glows[th.moonGlow], moonX - moonR * 2.8, moonY - moonR * 2.8, moonR * 5.6, moonR * 5.6);

    ctx.save();
    const moonGrad = ctx.createRadialGradient(
      moonX - moonR * 0.2,
      moonY - moonR * 0.25,
      moonR * 0.1,
      moonX,
      moonY,
      moonR
    );
    moonGrad.addColorStop(0, th.moonA);
    moonGrad.addColorStop(0.55, th.moonB);
    moonGrad.addColorStop(1, 'rgba(232, 92, 92, 0.09)');
    ctx.fillStyle = moonGrad;
    ctx.beginPath();
    ctx.arc(moonX, moonY, moonR, 0, Math.PI * 2);
    ctx.fill();

    // Тонкая укиё-э фактура луны (лёгкие тени морей)
    ctx.save();
    ctx.beginPath();
    ctx.arc(moonX, moonY, moonR, 0, Math.PI * 2);
    ctx.clip();
    ctx.fillStyle = 'rgba(30, 22, 26, 0.12)';
    ctx.beginPath();
    ctx.ellipse(moonX - moonR * 0.26, moonY + moonR * 0.14, moonR * 0.36, moonR * 0.24, -0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(moonX + moonR * 0.22, moonY - moonR * 0.22, moonR * 0.28, moonR * 0.18, 0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.strokeStyle = 'rgba(252, 232, 198, 0.22)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(moonX, moonY, moonR, 0, Math.PI * 2);
    ctx.stroke();

    // Декоративное кольцо-камон
    ctx.strokeStyle = 'rgba(229, 185, 92, 0.14)';
    ctx.setLineDash([5, 11]);
    ctx.beginPath();
    ctx.arc(moonX, moonY, moonR * 1.22, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();

    // 3. Многослойные горные хребты
    this._drawMountainLayer(ctx, w, h, h * 0.64, 58, th.far, 0.62, 1.1);
    this._drawFogBand(ctx, w, h * 0.61, h * 0.16, 'rgba(244, 222, 200, 0.06)');
    this._drawMountainLayer(ctx, w, h, h * 0.72, 46, th.near, 0.85, 2.7);

    // 4. Ворота Тории на среднем плане (узнаваемый японский силуэт!)
    const toriiX = Math.min(w - 78, w * 0.82);
    const toriiScale = Math.max(0.65, Math.min(1.05, Math.min(w, h) / 720));
    this._drawTorii(ctx, toriiX, h * 0.79, toriiScale);

    // 5. Многоярусный замок-пагода на левом склоне
    const pagodaX = Math.max(82, w * 0.14);
    const pagodaScale = Math.max(0.72, Math.min(1.12, Math.min(w, h) / 720));
    this._drawPagoda(ctx, pagodaX, h * 0.80, pagodaScale);

    // 6. Ближний туман и хребет
    this._drawFogBand(ctx, w, h * 0.71, h * 0.15, 'rgba(244, 236, 222, 0.05)');
    this._drawMountainLayer(ctx, w, h, defenseY - 10, 20, th.ridge, 0.96, 4.3);

    // 8. Деревянная терраса додзё с перспективными досками
    const floorGrad = ctx.createLinearGradient(0, defenseY, 0, h);
    floorGrad.addColorStop(0, th.floor[0]);
    floorGrad.addColorStop(0.28, th.floor[1]);
    floorGrad.addColorStop(1, th.floor[2]);
    ctx.fillStyle = floorGrad;
    ctx.fillRect(0, defenseY, w, h - defenseY);

    // Доски веранды в лёгкой перспективе
    ctx.strokeStyle = 'rgba(244, 236, 222, 0.045)';
    ctx.lineWidth = 1;
    for (let i = 1; i <= 4; i++) {
      const py = defenseY + i * ((h - defenseY) / 4.5);
      ctx.beginPath();
      ctx.moveTo(0, py);
      ctx.lineTo(w, py);
      ctx.stroke();
    }
    const planks = 14;
    for (let i = 0; i <= planks; i++) {
      const t = i / planks;
      const topX = w * 0.5 + (t - 0.5) * w * 0.9;
      const botX = w * 0.5 + (t - 0.5) * w * 1.45;
      ctx.beginPath();
      ctx.moveTo(topX, defenseY);
      ctx.lineTo(botX, h);
      ctx.stroke();
    }

    // Лакированная красная кромка обороны с золотым кантом
    ctx.fillStyle = 'rgba(232, 67, 74, 0.55)';
    ctx.fillRect(0, defenseY - 1, w, 2.5);
    ctx.fillStyle = 'rgba(229, 185, 92, 0.35)';
    ctx.fillRect(0, defenseY + 2, w, 1.2);

    // Стойки перил
    ctx.fillStyle = '#0e1117';
    const posts = Math.max(8, Math.round(w / 96));
    for (let i = 0; i <= posts; i++) {
      const px = Math.round((w / posts) * i);
      ctx.fillRect(px - 3, defenseY + 3, 6, 18);
    }

    // Каменные фонари торо по бокам (корпус кэширован, свет — живой)
    if (w > 460) {
      const lx1 = Math.max(54, w * 0.13);
      const lx2 = w - lx1;
      this._drawLanternBase(ctx, lx1, defenseY);
      this._drawLanternBase(ctx, lx2, defenseY);
    }

    // Текстура бумаги васи
    if (highQuality) {
      const pat = ctx.createPattern(this.paperPatternCanvas, 'repeat');
      if (pat) {
        ctx.fillStyle = pat;
        ctx.fillRect(0, 0, w, h);
      }
    }

    // Мягкая виньетка (не забивает центр!)
    const vig = ctx.createRadialGradient(
      w * 0.5,
      h * 0.44,
      Math.min(w, h) * 0.32,
      w * 0.5,
      h * 0.5,
      Math.max(w, h) * 0.78
    );
    vig.addColorStop(0, 'rgba(0,0,0,0)');
    vig.addColorStop(1, 'rgba(4,6,10,0.52)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, w, h);

    this.bgCanvas = c;
    return c;
  }

  /**
   * Живые фоновые детали поверх кэша (звёзды, облака, мерцающие фонари)
   */
  drawDynamicBackdrop(ctx, w, h, defenseY, timeSec) {
    // Мерцающие звёзды
    ctx.save();
    for (let i = 0; i < this.stars.length; i++) {
      const st = this.stars[i];
      const twinkle = 0.25 + 0.55 * (0.5 + 0.5 * Math.sin(timeSec * 1.4 + st.phase));
      ctx.globalAlpha = twinkle * (THEMES[this.theme] || THEMES.night).starAlpha;
      ctx.fillStyle = PALETTE.ivory;
      ctx.beginPath();
      ctx.arc(st.u * w, st.v * h, st.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // Плывущие перистые облака
    ctx.save();
    for (let i = 0; i < this.clouds.length; i++) {
      const cl = this.clouds[i];
      const span = w + cl.w * 2;
      const x = ((cl.x * w + timeSec * cl.speed) % span) - cl.w;
      const y = cl.y * h;
      const g = ctx.createLinearGradient(x, y, x + cl.w, y);
      g.addColorStop(0, 'rgba(244, 236, 222, 0)');
      g.addColorStop(0.5, 'rgba(244, 226, 206, 0.08)');
      g.addColorStop(1, 'rgba(244, 236, 222, 0)');
      ctx.fillStyle = g;
      this._roundRect(ctx, x, y, cl.w, cl.h, cl.h * 0.5);
      ctx.fill();
    }
    ctx.restore();

    // Живое мерцание пламени в каменных фонарях торо
    if (w > 460) {
      const lx1 = Math.max(54, w * 0.13);
      const lx2 = w - lx1;
      for (let i = 0; i < 2; i++) {
        const lx = i === 0 ? lx1 : lx2;
        const flick = 0.8 + Math.sin(timeSec * 7.2 + i * 2.1) * 0.12 + Math.cos(timeSec * 13.5 + i) * 0.06;
        ctx.save();
        ctx.globalAlpha = 0.72 * flick;
        const gs = 104 * flick;
        ctx.drawImage(this.glows.lantern, lx - gs / 2, defenseY - 29 - gs / 2, gs, gs);
        ctx.fillStyle = '#ffd285';
        ctx.fillRect(lx - 5, defenseY - 33, 10, 8);
        ctx.restore();
      }
    }
  }

  _drawMountainLayer(ctx, w, h, baseY, amp, color, alpha, seed) {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, h);
    const steps = 44;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const x = t * w;
      const ridge =
        Math.sin(t * Math.PI * 2.3 + seed) * amp * 0.55 +
        Math.sin(t * Math.PI * 5.8 + seed * 1.6) * amp * 0.28 +
        Math.sin(t * Math.PI * 12 + seed * 0.9) * amp * 0.12;
      const bowl = Math.sin(t * Math.PI) * amp * 0.38;
      ctx.lineTo(x, baseY + bowl - ridge);
    }
    ctx.lineTo(w, h);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  _drawFogBand(ctx, w, y, height, color) {
    const g = ctx.createLinearGradient(0, y, 0, y + height);
    g.addColorStop(0, 'rgba(0,0,0,0)');
    g.addColorStop(0.5, color);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, y, w, height);
  }

  _drawTorii(ctx, x, baseY, s) {
    ctx.save();
    ctx.translate(x, baseY);
    ctx.scale(s, s);
    // Алые столбы в ночной тени
    ctx.fillStyle = '#4e1920';
    ctx.fillRect(-30, -78, 8, 78);
    ctx.fillRect(22, -78, 8, 78);
    // Нижняя перекладина (нуки)
    ctx.fillStyle = '#5e1e26';
    ctx.fillRect(-44, -64, 88, 7);
    // Верхняя изогнутая перекладина (касаги)
    ctx.fillStyle = '#6c222a';
    ctx.beginPath();
    ctx.moveTo(-54, -84);
    ctx.quadraticCurveTo(0, -76, 54, -84);
    ctx.lineTo(50, -74);
    ctx.quadraticCurveTo(0, -68, -50, -74);
    ctx.closePath();
    ctx.fill();
    // Тёмная крыша-козырёк
    ctx.fillStyle = '#0d0f15';
    ctx.beginPath();
    ctx.moveTo(-56, -86);
    ctx.quadraticCurveTo(0, -78, 56, -86);
    ctx.lineTo(54, -82);
    ctx.quadraticCurveTo(0, -75, -54, -82);
    ctx.closePath();
    ctx.fill();
    // Центральная табличка
    ctx.fillStyle = '#191418';
    ctx.fillRect(-5, -75, 10, 14);
    ctx.fillStyle = 'rgba(229, 185, 92, 0.5)';
    ctx.fillRect(-2, -71, 4, 6);
    ctx.restore();
  }

  _drawPagoda(ctx, x, baseY, s) {
    ctx.save();
    ctx.translate(x, baseY);
    ctx.scale(s, s);

    const tiers = [
      { y: -12, w: 68, h: 20 },
      { y: -38, w: 56, h: 18 },
      { y: -62, w: 46, h: 16 },
      { y: -84, w: 36, h: 14 },
    ];
    for (const t of tiers) {
      ctx.fillStyle = '#12151d';
      ctx.fillRect(-t.w * 0.34, t.y - t.h, t.w * 0.68, t.h + 4);
      ctx.fillStyle = '#0a0d13';
      ctx.beginPath();
      ctx.moveTo(-t.w * 0.72, t.y - t.h + 5);
      ctx.quadraticCurveTo(-t.w * 0.34, t.y - t.h - 2, 0, t.y - t.h - 11);
      ctx.quadraticCurveTo(t.w * 0.34, t.y - t.h - 2, t.w * 0.72, t.y - t.h + 5);
      ctx.quadraticCurveTo(t.w * 0.56, t.y - t.h + 9, t.w * 0.48, t.y - t.h + 7);
      ctx.lineTo(-t.w * 0.48, t.y - t.h + 7);
      ctx.quadraticCurveTo(-t.w * 0.56, t.y - t.h + 9, -t.w * 0.72, t.y - t.h + 5);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillStyle = '#0b0e14';
    ctx.fillRect(-1.6, -126, 3.2, 26);
    // Тёплые светящиеся окна
    ctx.fillStyle = 'rgba(246, 174, 84, 0.78)';
    ctx.fillRect(-4, -24, 8, 5);
    ctx.fillRect(-3.5, -49, 7, 4.5);
    ctx.fillRect(-2.5, -72, 5, 4);
    ctx.restore();
  }

  _drawLanternBase(ctx, x, defenseY) {
    ctx.save();
    ctx.fillStyle = '#0c1016';
    ctx.fillRect(x - 11, defenseY - 4, 22, 5);
    ctx.fillRect(x - 4.5, defenseY - 22, 9, 18);
    ctx.fillRect(x - 10, defenseY - 37, 20, 15);
    ctx.beginPath();
    ctx.moveTo(x - 17, defenseY - 37);
    ctx.quadraticCurveTo(x, defenseY - 52, x + 17, defenseY - 37);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  drawEnemy(ctx, t, simTime, uiScale, isLocked, frozen) {
    const meta = TIER_META[t.tier];
    const r = t.r;
    const hitFlash = t.hitFlash > 0 ? Math.min(1, t.hitFlash / 0.16) : 0;
    const isArtifact = isArtifactTier(t.tier);

    ctx.save();
    ctx.translate(t.x, t.y);

    // Появление (выпрыгивает с лёгким перехлёстом), дыхание и пульс при смене примера
    const age = (simTime - t.spawnedAt) / 1000;
    const intro = age >= 0 && age < 0.42 ? easeOutBack(age / 0.42) : 1;
    const popAge = (simTime - (t.morphPopAt ?? -1e9)) / 1000;
    const pop = popAge >= 0 && popAge < 0.4 ? 1 + 0.14 * Math.sin((popAge / 0.4) * Math.PI) : 1;
    const breath = isArtifact ? 1 : 1 + Math.sin(simTime * 0.0042 + t.phase) * 0.025;
    const sc = Math.max(0.001, intro) * pop * breath;
    ctx.scale(sc, sc);

    // Мягкий ореол под моделью
    const GLOW_BY_TIER = {
      lotus: 'jade',
      frost: 'ice',
      slash: 'vermilion',
      sage: 'gold',
      elite: 'gold',
      boss: 'gold',
      swift: 'steel',
      tengu: 'steel',
      yurei: 'ice',
      kappa: 'jade',
    };
    const glowKey = frozen ? 'ice' : GLOW_BY_TIER[t.tier] || 'vermilion';
    const glowSize = r * (t.tier === 'boss' ? 4.4 : 3.4);
    ctx.globalAlpha = isLocked ? 0.96 : 0.72 + (t.dangerPulse || 0) * 0.24;
    ctx.drawImage(this.glows[glowKey], -glowSize / 2, -glowSize / 2, glowSize, glowSize);
    ctx.globalAlpha = 1;

    // Угловой захват цели при наведении
    if (isLocked) {
      this._drawTargetLock(
        ctx,
        r + 12 * uiScale,
        isArtifact ? PALETTE.jadeBright : t.tier === 'boss' || t.tier === 'elite' ? PALETTE.goldBright : PALETTE.vermilionBright,
        simTime
      );
    }

    // Отрисовка уникальной модели (призрак Юрэй мерцает полупрозрачностью)
    ctx.save();
    if (t.tier === 'yurei') ctx.globalAlpha = 0.5 + 0.5 * (0.5 + 0.5 * Math.sin(simTime * 0.0045 + t.phase));
    if (t.tier === 'boss') {
      this._drawShogunModel(ctx, r, t, simTime, uiScale);
    } else if (t.tier === 'yurei') {
      this._drawYureiModel(ctx, r, simTime, uiScale);
    } else if (t.tier === 'tengu') {
      this._drawTenguModel(ctx, r, simTime, uiScale);
    } else if (t.tier === 'kappa') {
      this._drawKappaModel(ctx, r, t, simTime, uiScale);
    } else if (t.tier === 'sage') {
      this._drawSageModel(ctx, r, simTime, uiScale);
    } else if (t.tier === 'elite') {
      this._drawOniModel(ctx, r, simTime, uiScale);
    } else if (t.tier === 'swift') {
      this._drawKunaiModel(ctx, r, simTime, uiScale);
    } else if (t.tier === 'lotus') {
      this._drawLotusModel(ctx, r, simTime, uiScale);
    } else if (t.tier === 'frost') {
      this._drawFrostFanModel(ctx, r, simTime, uiScale);
    } else if (t.tier === 'slash') {
      this._drawSlashSealModel(ctx, r, simTime, uiScale);
    } else {
      this._drawKabutoModel(ctx, r, simTime, uiScale);
    }
    ctx.restore();

    // Ледяная аура при заморозке
    if (frozen && !isArtifact) {
      ctx.save();
      ctx.strokeStyle = PALETTE.iceBright;
      ctx.fillStyle = 'rgba(114, 200, 255, 0.16)';
      ctx.lineWidth = 1.8 * uiScale;
      this._polygon(ctx, 6, r * 1.12);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // Вспышка при пробитии брони босса
    if (hitFlash > 0) {
      ctx.globalAlpha = hitFlash * 0.7;
      ctx.fillStyle = PALETTE.ivory;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.96, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }

    // Бейдж типа над головой
    const labelY = -r - (t.tier === 'boss' ? 26 : t.tier === 'elite' ? 20 : 14) * uiScale;
    ctx.font = `800 ${Math.max(9, Math.round(10 * uiScale))}px "Inter", "Segoe UI", system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const lblText =
      t.tier === 'boss'
        ? `СЁГУН · ${t.hp}/${t.maxHp}`
        : t.tier === 'kappa' && t.maxHp > 1
          ? `КАППА · ${t.hp}/${t.maxHp}`
          : meta.label;
    ctx.lineWidth = 3;
    ctx.strokeStyle = 'rgba(7, 10, 16, 0.9)';
    ctx.strokeText(lblText, 0, labelY);
    ctx.fillStyle = meta.color;
    ctx.fillText(lblText, 0, labelY);

    // Чёткая плашка с формулой по центру нижней трети (не закрывает рога и глаза!)
    const expr = t.expr;
    const baseFs = t.tier === 'boss' ? 18 : t.tier === 'elite' ? 16 : t.tier === 'swift' ? 15 : 16;
    const shrink = expr.length >= 11 ? 0.78 : expr.length >= 8 ? 0.88 : 1;
    const fs = Math.max(12, Math.round(baseFs * uiScale * shrink));

    ctx.font = `800 ${fs}px "JetBrains Mono", "SF Mono", "Cascadia Mono", "DejaVu Sans Mono", ui-monospace, monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    const textW = ctx.measureText(expr).width;
    const pillW = Math.max(r * 1.38, textW + 18 * uiScale);
    const pillH = t.sub ? fs * 2.2 : fs * 1.6;
    const py = t.tier === 'boss' ? r * 0.28 : isArtifact ? 0 : r * 0.22;

    ctx.fillStyle = 'rgba(8, 12, 18, 0.92)';
    this._roundRect(ctx, -pillW / 2, py - pillH / 2, pillW, pillH, 7 * uiScale);
    ctx.fill();
    ctx.lineWidth = 1.4;
    ctx.strokeStyle = isArtifact
      ? meta.color
      : t.tier === 'boss' || t.tier === 'elite'
        ? 'rgba(229, 185, 92, 0.7)'
        : t.tier === 'swift'
          ? 'rgba(173, 192, 212, 0.6)'
          : 'rgba(232, 67, 74, 0.72)';
    ctx.stroke();

    ctx.fillStyle = PALETTE.ivory;
    if (t.sub) {
      ctx.fillText(expr, 0, py - fs * 0.4);
      ctx.font = `700 ${Math.max(10, Math.round(fs * 0.72))}px "JetBrains Mono", "DejaVu Sans Mono", monospace`;
      ctx.fillStyle = PALETTE.goldBright;
      ctx.fillText(t.sub, 0, py + fs * 0.56);
    } else {
      ctx.fillText(expr, 0, py + 0.5);
    }

    ctx.restore();
  }

  _drawTargetLock(ctx, r, color, simTime) {
    ctx.save();
    ctx.rotate(Math.sin(simTime * 0.0045) * 0.1);
    ctx.strokeStyle = color;
    ctx.lineWidth = 2.4;
    const seg = Math.PI * 0.24;
    for (let i = 0; i < 4; i++) {
      const a = i * (Math.PI / 2) - Math.PI / 4;
      ctx.beginPath();
      ctx.arc(0, 0, r, a - seg * 0.5, a + seg * 0.5);
      ctx.stroke();
    }
    ctx.restore();
  }

  // ------- 1. КАБУТО (объёмный самурайский шлем!) -------
  _drawKabutoModel(ctx, r, simTime, uiScale) {
    const s = r / 38;
    const sway = Math.sin(simTime * 0.003 + r) * 0.04;
    ctx.save();
    ctx.rotate(sway);

    // Боковые защитные пластины сикоро (3 яруса!)
    for (let layer = 2; layer >= 0; layer--) {
      const lw = (36 + layer * 4.5) * s;
      const ly = (-8 + layer * 8.5) * s;
      ctx.fillStyle = layer === 0 ? '#2b1a1f' : layer === 1 ? '#211419' : '#170f13';
      ctx.strokeStyle = layer === 0 ? PALETTE.vermilion : 'rgba(232, 67, 74, 0.55)';
      ctx.lineWidth = 1.4 * uiScale;
      ctx.beginPath();
      ctx.moveTo(-lw, ly);
      ctx.lineTo(lw, ly);
      ctx.lineTo(lw * 1.07, ly + 11 * s);
      ctx.lineTo(-lw * 1.07, ly + 11 * s);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    // Купол шлема с металлическим градиентом
    const domeGrad = ctx.createRadialGradient(-8 * s, -22 * s, 3 * s, 0, -8 * s, 30 * s);
    domeGrad.addColorStop(0, '#445063');
    domeGrad.addColorStop(0.55, '#1d2430');
    domeGrad.addColorStop(1, '#0d1118');
    ctx.fillStyle = domeGrad;
    ctx.strokeStyle = PALETTE.steel;
    ctx.lineWidth = 1.6 * uiScale;
    ctx.beginPath();
    ctx.arc(0, -10 * s, 26 * s, Math.PI, 0, false);
    ctx.lineTo(29 * s, 2 * s);
    ctx.quadraticCurveTo(0, -3 * s, -29 * s, 2 * s);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Зеркальные рёбра на куполе
    ctx.strokeStyle = 'rgba(244, 236, 222, 0.22)';
    ctx.lineWidth = 1.2 * uiScale;
    ctx.beginPath();
    ctx.moveTo(0, -36 * s);
    ctx.lineTo(0, -6 * s);
    ctx.moveTo(-12 * s, -32 * s);
    ctx.quadraticCurveTo(-15 * s, -16 * s, -14 * s, -5 * s);
    ctx.moveTo(12 * s, -32 * s);
    ctx.quadraticCurveTo(15 * s, -16 * s, 14 * s, -5 * s);
    ctx.stroke();

    // Золотой полумесяц-гребень маэдатэ
    ctx.strokeStyle = PALETTE.goldBright;
    ctx.lineWidth = 3.2 * uiScale;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-5 * s, -22 * s);
    ctx.quadraticCurveTo(-24 * s, -44 * s, -28 * s, -28 * s);
    ctx.moveTo(5 * s, -22 * s);
    ctx.quadraticCurveTo(24 * s, -44 * s, 28 * s, -28 * s);
    ctx.stroke();

    // Центральный медальон-солнце
    ctx.fillStyle = PALETTE.vermilion;
    ctx.beginPath();
    ctx.arc(0, -21 * s, 5.5 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = PALETTE.goldBright;
    ctx.lineWidth = 1.4;
    ctx.stroke();

    // Светящиеся глаза под забралом
    ctx.fillStyle = PALETTE.vermilionBright;
    ctx.beginPath();
    ctx.moveTo(-15 * s, -7 * s);
    ctx.lineTo(-5 * s, -4 * s);
    ctx.lineTo(-14 * s, -1.5 * s);
    ctx.closePath();
    ctx.moveTo(15 * s, -7 * s);
    ctx.lineTo(5 * s, -4 * s);
    ctx.lineTo(14 * s, -1.5 * s);
    ctx.closePath();
    ctx.fill();

    ctx.restore();
  }

  // ------- 2. КУНАЙ ТЭНГУ (крылатый стальной клинок!) -------
  _drawKunaiModel(ctx, r, simTime, uiScale) {
    const s = r / 32;
    const flap = Math.sin(simTime * 0.014 + r) * 0.28;
    ctx.save();

    // Анимированные парные крылья
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.scale(side, 1);
      ctx.rotate(-0.18 + flap);
      const wg = ctx.createLinearGradient(0, -10 * s, 44 * s, 6 * s);
      wg.addColorStop(0, '#3a4a5e');
      wg.addColorStop(1, '#dce7f2');
      ctx.fillStyle = wg;
      ctx.strokeStyle = PALETTE.steelBright;
      ctx.lineWidth = 1.2 * uiScale;
      ctx.beginPath();
      ctx.moveTo(8 * s, -8 * s);
      ctx.lineTo(44 * s, -18 * s);
      ctx.lineTo(30 * s, -2 * s);
      ctx.lineTo(38 * s, 6 * s);
      ctx.lineTo(10 * s, 10 * s);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // Кольцо рукояти и алая кисть сверху
    ctx.strokeStyle = PALETTE.goldBright;
    ctx.lineWidth = 2.6 * uiScale;
    ctx.beginPath();
    ctx.arc(0, -32 * s, 6.5 * s, 0, Math.PI * 2);
    ctx.stroke();

    // Тело клинка (две контрастные стальные грани!)
    ctx.fillStyle = PALETTE.steelBright;
    ctx.beginPath();
    ctx.moveTo(0, -24 * s);
    ctx.lineTo(-16 * s, -4 * s);
    ctx.lineTo(0, 34 * s);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#485a6f';
    ctx.beginPath();
    ctx.moveTo(0, -24 * s);
    ctx.lineTo(16 * s, -4 * s);
    ctx.lineTo(0, 34 * s);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = PALETTE.ivory;
    ctx.lineWidth = 1.3 * uiScale;
    ctx.beginPath();
    ctx.moveTo(0, -24 * s);
    ctx.lineTo(16 * s, -4 * s);
    ctx.lineTo(0, 34 * s);
    ctx.lineTo(-16 * s, -4 * s);
    ctx.closePath();
    ctx.stroke();

    // Алое «око» в центре лезвия
    ctx.fillStyle = PALETTE.vermilionBright;
    ctx.beginPath();
    ctx.moveTo(0, -14 * s);
    ctx.lineTo(4.5 * s, -5 * s);
    ctx.lineTo(0, 4 * s);
    ctx.lineTo(-4.5 * s, -5 * s);
    ctx.closePath();
    ctx.fill();

    ctx.restore();
  }

  // ------- 3. ОНИ (грозная золочёная демоническая маска + орбитальные клинки!) -------
  _drawOniModel(ctx, r, simTime, uiScale) {
    const s = r / 43;

    // 4 вращающихся клинка за спиной
    ctx.save();
    ctx.rotate(simTime * 0.0018);
    for (let i = 0; i < 4; i++) {
      ctx.save();
      ctx.rotate((Math.PI / 2) * i);
      ctx.fillStyle = PALETTE.gold;
      ctx.strokeStyle = PALETTE.goldBright;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(49 * s, 0);
      ctx.lineTo(35 * s, -8 * s);
      ctx.lineTo(38 * s, 0);
      ctx.lineTo(35 * s, 8 * s);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();

    // Костяные изогнутые рога
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.scale(side, 1);
      const hg = ctx.createLinearGradient(12 * s, -18 * s, 32 * s, -48 * s);
      hg.addColorStop(0, '#a8843e');
      hg.addColorStop(1, '#fff0c8');
      ctx.fillStyle = hg;
      ctx.beginPath();
      ctx.moveTo(10 * s, -22 * s);
      ctx.quadraticCurveTo(28 * s, -34 * s, 30 * s, -50 * s);
      ctx.quadraticCurveTo(18 * s, -40 * s, 21 * s, -20 * s);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    // Золотая оправа / ореол маски
    const fg = ctx.createRadialGradient(0, -14 * s, 4 * s, 0, 0, 38 * s);
    fg.addColorStop(0, '#5a1e24');
    fg.addColorStop(0.6, '#2a1216');
    fg.addColorStop(1, '#120a0d');
    ctx.fillStyle = fg;
    ctx.strokeStyle = PALETTE.goldBright;
    ctx.lineWidth = 2.6 * uiScale;
    ctx.beginPath();
    ctx.moveTo(0, -34 * s);
    ctx.lineTo(28 * s, -16 * s);
    ctx.lineTo(25 * s, 18 * s);
    ctx.lineTo(0, 34 * s);
    ctx.lineTo(-25 * s, 18 * s);
    ctx.lineTo(-28 * s, -16 * s);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Яростные золотые глаза
    ctx.fillStyle = PALETTE.goldBright;
    ctx.beginPath();
    ctx.moveTo(-20 * s, -14 * s);
    ctx.lineTo(-6 * s, -8 * s);
    ctx.lineTo(-18 * s, -3 * s);
    ctx.closePath();
    ctx.moveTo(20 * s, -14 * s);
    ctx.lineTo(6 * s, -8 * s);
    ctx.lineTo(18 * s, -3 * s);
    ctx.closePath();
    ctx.fill();

    // Золотой ромб на лбу
    ctx.fillStyle = PALETTE.goldBright;
    ctx.beginPath();
    ctx.moveTo(0, -29 * s);
    ctx.lineTo(5 * s, -21 * s);
    ctx.lineTo(0, -13 * s);
    ctx.lineTo(-5 * s, -21 * s);
    ctx.closePath();
    ctx.fill();
  }

  // ------- 4. СЁГУН (императорский босс-мандала с фазами брони!) -------
  _drawShogunModel(ctx, r, t, simTime, uiScale) {
    const s = r / 58;

    // Вращающееся солнечное кольцо-мандала за спиной
    ctx.save();
    ctx.rotate(-simTime * 0.0009);
    ctx.strokeStyle = 'rgba(252, 224, 148, 0.36)';
    ctx.lineWidth = 2 * uiScale;
    ctx.setLineDash([8 * s, 6 * s]);
    ctx.beginPath();
    ctx.arc(0, 0, 68 * s, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();

    // 6 вращающихся золотых клинков
    ctx.save();
    ctx.rotate(simTime * 0.0014);
    for (let i = 0; i < 6; i++) {
      ctx.save();
      ctx.rotate((Math.PI / 3) * i);
      ctx.fillStyle = i % 2 === 0 ? PALETTE.goldBright : PALETTE.vermilionBright;
      ctx.beginPath();
      ctx.moveTo(64 * s, 0);
      ctx.lineTo(48 * s, -8 * s);
      ctx.lineTo(52 * s, 0);
      ctx.lineTo(48 * s, 8 * s);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();

    // Две гигантские ветви короны кувагата
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.scale(side, 1);
      ctx.strokeStyle = PALETTE.goldBright;
      ctx.lineWidth = 5 * uiScale;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(12 * s, -36 * s);
      ctx.quadraticCurveTo(42 * s, -72 * s, 54 * s, -48 * s);
      ctx.stroke();
      ctx.strokeStyle = PALETTE.vermilionBright;
      ctx.lineWidth = 2 * uiScale;
      ctx.stroke();
      ctx.restore();
    }

    // Императорский панцирь
    const bg = ctx.createRadialGradient(0, -16 * s, 6 * s, 0, 0, 52 * s);
    bg.addColorStop(0, '#5a321e');
    bg.addColorStop(0.5, '#261412');
    bg.addColorStop(1, '#0f0a0b');
    ctx.fillStyle = bg;
    ctx.strokeStyle = PALETTE.goldBright;
    ctx.lineWidth = 3 * uiScale;
    this._polygon(ctx, 12, 50 * s);
    ctx.fill();
    ctx.stroke();

    // Сегменты брони (HP фазы!)
    const total = Math.max(1, t.maxHp);
    const step = (Math.PI * 2) / total;
    for (let i = 0; i < total; i++) {
      const a0 = -Math.PI / 2 + i * step + 0.12;
      const a1 = -Math.PI / 2 + (i + 1) * step - 0.12;
      ctx.strokeStyle = i < t.hp ? PALETTE.vermilionBright : 'rgba(244, 236, 222, 0.14)';
      ctx.lineWidth = 5 * uiScale;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(0, 0, 42 * s, a0, a1);
      ctx.stroke();
    }

    // Пылающие глаза сёгуна
    ctx.fillStyle = PALETTE.goldBright;
    ctx.beginPath();
    ctx.moveTo(-26 * s, -16 * s);
    ctx.lineTo(-8 * s, -8 * s);
    ctx.lineTo(-22 * s, -2 * s);
    ctx.closePath();
    ctx.moveTo(26 * s, -16 * s);
    ctx.lineTo(8 * s, -8 * s);
    ctx.lineTo(22 * s, -2 * s);
    ctx.closePath();
    ctx.fill();

    // Трещины кинцуги после пробития брони
    if (t.hp < t.maxHp) {
      ctx.strokeStyle = PALETTE.goldBright;
      ctx.lineWidth = 2 * uiScale;
      ctx.beginPath();
      ctx.moveTo(-30 * s, -24 * s);
      ctx.lineTo(-8 * s, -4 * s);
      ctx.lineTo(26 * s, -26 * s);
      ctx.moveTo(6 * s, 2 * s);
      ctx.lineTo(32 * s, 28 * s);
      ctx.stroke();
    }
  }

  // ------- АРТЕФАКТ 1: Лотос (лечит +1 жизнь!) -------
  _drawLotusModel(ctx, r, simTime, uiScale) {
    ctx.save();
    ctx.rotate(simTime * 0.0009);
    const petals = 8;
    for (let i = 0; i < petals; i++) {
      ctx.save();
      ctx.rotate(((Math.PI * 2) / petals) * i);
      const pg = ctx.createLinearGradient(0, 0, 0, -r * 1.15);
      pg.addColorStop(0, PALETTE.jadeDark);
      pg.addColorStop(0.65, PALETTE.jade);
      pg.addColorStop(1, PALETTE.ivory);
      ctx.fillStyle = pg;
      ctx.strokeStyle = PALETTE.jadeBright;
      ctx.lineWidth = 1.2 * uiScale;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(r * 0.44, -r * 0.56, 0, -r * 1.12);
      ctx.quadraticCurveTo(-r * 0.44, -r * 0.56, 0, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
  }

  // ------- АРТЕФАКТ 2: Морозный Веер (заморозка всех врагов!) -------
  _drawFrostFanModel(ctx, r, simTime, uiScale) {
    ctx.save();
    ctx.rotate(Math.sin(simTime * 0.004) * 0.14);
    // Сектор веера
    const g = ctx.createRadialGradient(0, r * 0.4, 2, 0, 0, r * 1.2);
    g.addColorStop(0, PALETTE.iceDark);
    g.addColorStop(0.7, PALETTE.ice);
    g.addColorStop(1, PALETTE.ivory);
    ctx.fillStyle = g;
    ctx.strokeStyle = PALETTE.iceBright;
    ctx.lineWidth = 1.6 * uiScale;
    ctx.beginPath();
    ctx.moveTo(0, r * 0.55);
    ctx.arc(0, r * 0.55, r * 1.25, -Math.PI * 0.85, -Math.PI * 0.15);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Спицы веера
    ctx.strokeStyle = 'rgba(10, 28, 44, 0.55)';
    ctx.lineWidth = 1.2;
    for (let i = 0; i <= 6; i++) {
      const a = -Math.PI * 0.85 + (i / 6) * Math.PI * 0.7;
      ctx.beginPath();
      ctx.moveTo(0, r * 0.55);
      ctx.lineTo(Math.cos(a) * r * 1.25, r * 0.55 + Math.sin(a) * r * 1.25);
      ctx.stroke();
    }
    ctx.restore();
  }

  // ------- АРТЕФАКТ 3: Печать Катаны (рассекает ближайшего врага!) -------
  _drawSlashSealModel(ctx, r, simTime, uiScale) {
    ctx.save();
    ctx.rotate(simTime * 0.0012);
    ctx.strokeStyle = PALETTE.vermilionBright;
    ctx.lineWidth = 2.4 * uiScale;
    ctx.beginPath();
    ctx.arc(0, 0, r * 1.0, 0, Math.PI * 2);
    ctx.stroke();
    // Скрещенные клинки
    for (const ang of [0.78, -0.78]) {
      ctx.save();
      ctx.rotate(ang);
      ctx.fillStyle = PALETTE.ivory;
      ctx.beginPath();
      ctx.moveTo(-r * 1.2, 0);
      ctx.lineTo(r * 1.2, -3 * uiScale);
      ctx.lineTo(r * 1.2, 3 * uiScale);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  }

  // ------- ЮРЭЙ: призрак в капюшоне, мерцает и тянет вуаль -------
  _drawYureiModel(ctx, r, simTime, uiScale) {
    const s = r / 34;
    const t = simTime * 0.004;
    // Вуаль-хвост из трёх слоёв
    for (let i = 0; i < 3; i++) {
      ctx.globalAlpha = 0.2 - i * 0.05;
      ctx.fillStyle = PALETTE.iceBright;
      const yy = r * (0.5 + i * 0.4);
      const w = r * (0.85 - i * 0.18);
      ctx.beginPath();
      ctx.moveTo(-w, r * 0.2);
      ctx.quadraticCurveTo(-w * 0.3 + Math.sin(t + i) * 5 * s, yy, 0, yy + r * 0.25);
      ctx.quadraticCurveTo(w * 0.3 + Math.cos(t + i) * 5 * s, yy, w, r * 0.2);
      ctx.closePath();
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    // Тело-капюшон с ледяным градиентом
    const g = ctx.createRadialGradient(0, -r * 0.2, r * 0.1, 0, 0, r);
    g.addColorStop(0, PALETTE.iceBright);
    g.addColorStop(0.55, 'rgba(114, 200, 255, 0.45)');
    g.addColorStop(1, 'rgba(31, 83, 120, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(-r * 0.85, r * 0.55);
    ctx.quadraticCurveTo(-r * 0.95, -r * 0.9, 0, -r * 1.0);
    ctx.quadraticCurveTo(r * 0.95, -r * 0.9, r * 0.85, r * 0.55);
    ctx.closePath();
    ctx.fill();
    // Пустое лицо с двумя светящимися точками-глазами
    ctx.fillStyle = '#0a1420';
    ctx.beginPath();
    ctx.ellipse(0, -r * 0.2, r * 0.42, r * 0.5, 0, 0, Math.PI * 2);
    ctx.fill();
    const blink = 0.55 + 0.45 * Math.sin(simTime * 0.009);
    ctx.fillStyle = `rgba(184, 228, 255, ${blink.toFixed(3)})`;
    ctx.beginPath();
    ctx.ellipse(-r * 0.16, -r * 0.24, r * 0.07, r * 0.13, -0.25, 0, Math.PI * 2);
    ctx.ellipse(r * 0.16, -r * 0.24, r * 0.07, r * 0.13, 0.25, 0, Math.PI * 2);
    ctx.fill();
  }

  // ------- ТЭНГУ: демон-ворон с длинным носом, быстро машет крыльями -------
  _drawTenguModel(ctx, r, simTime, uiScale) {
    const s = r / 30;
    const flap = Math.sin(simTime * 0.03 + r) * 0.55;
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.scale(side, 1);
      ctx.rotate(-0.2 + flap);
      ctx.fillStyle = '#17202c';
      ctx.strokeStyle = PALETTE.steel;
      ctx.lineWidth = 1 * uiScale;
      ctx.beginPath();
      ctx.moveTo(6 * s, -6 * s);
      ctx.lineTo(42 * s, -22 * s);
      ctx.lineTo(34 * s, -4 * s);
      ctx.lineTo(44 * s, 4 * s);
      ctx.lineTo(14 * s, 10 * s);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
    // Лицо: красная маска
    ctx.fillStyle = '#b8403c';
    ctx.beginPath();
    ctx.ellipse(0, 0, r * 0.52, r * 0.62, 0, 0, Math.PI * 2);
    ctx.fill();
    // Длинный нос вверх
    ctx.fillStyle = PALETTE.ivory;
    ctx.beginPath();
    ctx.moveTo(-3 * s, -r * 0.3);
    ctx.lineTo(0, -r * 1.28);
    ctx.lineTo(3 * s, -r * 0.3);
    ctx.closePath();
    ctx.fill();
    // Золотые узкие глаза
    ctx.fillStyle = PALETTE.goldBright;
    ctx.fillRect(-r * 0.36, -r * 0.14, r * 0.26, r * 0.07);
    ctx.fillRect(r * 0.1, -r * 0.14, r * 0.26, r * 0.07);
  }

  // ------- КАППА: речной панцирь, двойной удар; каждая трещина видна -------
  _drawKappaModel(ctx, r, t, simTime, uiScale) {
    const s = r / 45;
    // Волны вокруг
    for (let i = 0; i < 2; i++) {
      const k = (simTime * 0.0012 + i * 0.5) % 1;
      ctx.globalAlpha = (1 - k) * 0.45;
      ctx.strokeStyle = PALETTE.iceBright;
      ctx.lineWidth = 1.4 * uiScale;
      ctx.beginPath();
      ctx.arc(0, r * 0.25, r * (1.05 + k * 0.45), 0.15 * Math.PI, 0.85 * Math.PI);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    // Голова сбоку
    ctx.fillStyle = PALETTE.jadeDark;
    ctx.beginPath();
    ctx.ellipse(r * 0.82, -r * 0.1, r * 0.26, r * 0.22, 0.2, 0, Math.PI * 2);
    ctx.fill();
    // Панцирь: полусфера с шестиугольным узором
    const shell = ctx.createLinearGradient(0, -r * 0.8, 0, r * 0.4);
    shell.addColorStop(0, PALETTE.jadeBright);
    shell.addColorStop(1, PALETTE.jadeDark);
    ctx.fillStyle = shell;
    ctx.beginPath();
    ctx.ellipse(0, r * 0.12, r * 0.84, r * 0.7, 0, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(7, 10, 16, 0.6)';
    ctx.lineWidth = 1.2 * uiScale;
    this._polygon(ctx, 6, r * 0.28);
    ctx.stroke();
    for (let i = 0; i < 6; i++) {
      const a = (Math.PI * 2 * i) / 6 - Math.PI / 2;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(a) * r * 0.28, Math.sin(a) * r * 0.28);
      ctx.stroke();
    }
    // Очки прочности: сколько ударов осталось
    const pips = t.maxHp || 1;
    for (let i = 0; i < pips; i++) {
      ctx.fillStyle = i < t.hp ? PALETTE.goldBright : 'rgba(7, 10, 16, 0.8)';
      ctx.beginPath();
      ctx.arc((i - (pips - 1) / 2) * 9 * s, r * 0.5, 2.6 * s, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // ------- ЯСНОСТЬ: медальон-солнце, даёт простые примеры -------
  _drawSageModel(ctx, r, simTime, uiScale) {
    ctx.save();
    ctx.rotate(simTime * 0.0016);
    ctx.strokeStyle = PALETTE.goldBright;
    ctx.lineWidth = 2 * uiScale;
    for (let i = 0; i < 8; i++) {
      const a = (Math.PI * 2 * i) / 8;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * r * 0.78, Math.sin(a) * r * 0.78);
      ctx.lineTo(Math.cos(a) * r * 1.15, Math.sin(a) * r * 1.15);
      ctx.stroke();
    }
    ctx.restore();
    const g = ctx.createRadialGradient(0, 0, r * 0.1, 0, 0, r * 0.8);
    g.addColorStop(0, PALETTE.goldBright);
    g.addColorStop(1, PALETTE.gold);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.78, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.ivory;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.3, 0, Math.PI * 2);
    ctx.fill();
  }

  drawFlyingShuriken(ctx, f, uiScale) {
    if (f.trail && f.trail.length > 1) {
      ctx.save();
      ctx.lineCap = 'round';
      for (let i = 1; i < f.trail.length; i++) {
        const p0 = f.trail[i - 1];
        const p1 = f.trail[i];
        const t = i / f.trail.length;
        ctx.globalAlpha = t * 0.38;
        ctx.strokeStyle = PALETTE.ivorySoft;
        ctx.lineWidth = t * f.r * 0.58;
        ctx.beginPath();
        ctx.moveTo(p0.x, p0.y);
        ctx.lineTo(p1.x, p1.y);
        ctx.stroke();
      }
      ctx.restore();
    }

    ctx.save();
    ctx.translate(f.x, f.y);

    const gSize = f.r * 3.6;
    ctx.globalAlpha = 0.5;
    ctx.drawImage(this.glows.steel, -gSize / 2, -gSize / 2, gSize, gSize);
    ctx.globalAlpha = 1;

    ctx.save();
    ctx.rotate(f.rot);
    this._drawShurikenBlades(ctx, f.r * 1.22);
    ctx.restore();

    const fs = Math.max(11, Math.round(13.5 * uiScale));
    ctx.font = `800 ${fs}px "JetBrains Mono", "DejaVu Sans Mono", monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = 'rgba(7, 10, 16, 0.94)';
    ctx.beginPath();
    ctx.arc(0, 0, f.r * 0.58, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = PALETTE.steelBright;
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.fillStyle = PALETTE.ivory;
    ctx.fillText(String(f.value), 0, 0.5);

    ctx.restore();
  }

  _drawShurikenBlades(ctx, r) {
    const spikes = 4;
    const inner = r * 0.36;
    const step = (Math.PI * 2) / spikes;
    for (let i = 0; i < spikes; i++) {
      const a = i * step;
      const tipX = Math.cos(a) * r;
      const tipY = Math.sin(a) * r;
      const leftX = Math.cos(a - step * 0.3) * inner;
      const leftY = Math.sin(a - step * 0.3) * inner;
      const rightX = Math.cos(a + step * 0.3) * inner;
      const rightY = Math.sin(a + step * 0.3) * inner;

      ctx.fillStyle = PALETTE.steelBright;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(tipX, tipY);
      ctx.lineTo(leftX, leftY);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#3d4c5e';
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(tipX, tipY);
      ctx.lineTo(rightX, rightY);
      ctx.closePath();
      ctx.fill();
    }
  }

  // ------- ДЕТАЛИЗИРОВАННЫЙ НИНДЗЯ-ХРАНИТЕЛЬ -------
  drawNinja(ctx, x, y, aimAngle, recoil, scarfPts, combo, focusActive, simTime, uiScale, armedShuriken) {
    const s = uiScale;

    // 1. Аура комбо / Фокуса
    if (focusActive || combo >= 3) {
      const glow = focusActive ? this.glows.jade : this.glows.vermilion;
      const pulse = 1 + Math.sin(simTime * 0.008) * 0.08;
      const gs = 132 * s * pulse;
      ctx.save();
      ctx.globalAlpha = focusActive ? 0.85 : Math.min(0.7, 0.28 + combo * 0.06);
      ctx.drawImage(glow, x - gs / 2, y - gs * 0.62, gs, gs);
      ctx.restore();
    }

    // 2. Двухслойный алый шарф
    if (scarfPts && scarfPts.length > 1) {
      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      // Тёмный подбой
      for (let i = 1; i < scarfPts.length; i++) {
        const p0 = scarfPts[i - 1];
        const p1 = scarfPts[i];
        const k = 1 - i / scarfPts.length;
        ctx.strokeStyle = PALETTE.vermilionDark;
        ctx.lineWidth = (5 + k * 8) * s;
        ctx.beginPath();
        ctx.moveTo(p0.x, p0.y + 1.5 * s);
        ctx.lineTo(p1.x, p1.y + 1.5 * s);
        ctx.stroke();
      }
      // Яркая лицевая сторона
      for (let i = 1; i < scarfPts.length; i++) {
        const p0 = scarfPts[i - 1];
        const p1 = scarfPts[i];
        const k = 1 - i / scarfPts.length;
        ctx.strokeStyle = i % 2 === 0 ? PALETTE.vermilion : PALETTE.vermilionBright;
        ctx.globalAlpha = 0.45 + k * 0.55;
        ctx.lineWidth = (3 + k * 6) * s;
        ctx.beginPath();
        ctx.moveTo(p0.x, p0.y);
        ctx.lineTo(p1.x, p1.y);
        ctx.stroke();
      }
      ctx.restore();
    }

    ctx.save();
    // Лёгкое дыхание: фигура чуть покачивается, пока ждёт броска
    const bob = Math.sin(simTime * 0.0028) * 1.1 * s;
    ctx.translate(x, y + recoil * 5 * s + bob);
    const lean = Math.max(-0.24, Math.min(0.24, Math.cos(aimAngle) * 0.25));
    ctx.rotate(lean);

    // 3. Катана за спиной (ножны + золотая гарда цуба + обмотка рукояти)
    ctx.save();
    ctx.rotate(-0.62);
    ctx.fillStyle = '#191e28';
    ctx.strokeStyle = PALETTE.gold;
    ctx.lineWidth = 1.2 * s;
    ctx.fillRect(-3 * s, -44 * s, 6 * s, 48 * s);
    ctx.strokeRect(-3 * s, -44 * s, 6 * s, 48 * s);
    // гарда
    ctx.fillStyle = PALETTE.goldBright;
    ctx.fillRect(-8 * s, -30 * s, 16 * s, 3 * s);
    // алая рукоять
    ctx.fillStyle = PALETTE.vermilion;
    ctx.fillRect(-2.5 * s, -46 * s, 5 * s, 16 * s);
    ctx.restore();

    // 4. Кимоно / плащ с объёмом
    const bodyGrad = ctx.createLinearGradient(-22 * s, -12 * s, 22 * s, 20 * s);
    bodyGrad.addColorStop(0, '#222c3c');
    bodyGrad.addColorStop(0.5, '#11161f');
    bodyGrad.addColorStop(1, '#080b10');
    ctx.fillStyle = bodyGrad;
    ctx.strokeStyle = focusActive ? PALETTE.jadeBright : 'rgba(244, 236, 222, 0.28)';
    ctx.lineWidth = 1.5 * s;
    ctx.beginPath();
    ctx.moveTo(-24 * s, 22 * s);
    ctx.quadraticCurveTo(-22 * s, -5 * s, -12 * s, -12 * s);
    ctx.lineTo(12 * s, -12 * s);
    ctx.quadraticCurveTo(22 * s, -5 * s, 24 * s, 22 * s);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Перекрёстный золотой ремень и пояс оби
    ctx.strokeStyle = PALETTE.gold;
    ctx.lineWidth = 1.8 * s;
    ctx.beginPath();
    ctx.moveTo(-10 * s, -11 * s);
    ctx.lineTo(12 * s, 14 * s);
    ctx.moveTo(10 * s, -11 * s);
    ctx.lineTo(-12 * s, 14 * s);
    ctx.stroke();

    ctx.fillStyle = PALETTE.vermilion;
    ctx.fillRect(-19 * s, 10 * s, 38 * s, 6 * s);
    // Концы пояса колышутся на ветру
    for (const side of [-1, 1]) {
      const wave = Math.sin(simTime * 0.006 + side) * 2;
      ctx.beginPath();
      ctx.moveTo(side * 6 * s, 16 * s);
      ctx.quadraticCurveTo(side * (10 + wave) * s, 24 * s, side * 8 * s, 30 * s);
      ctx.lineTo(side * 4 * s, 29 * s);
      ctx.quadraticCurveTo(side * 5 * s, 22 * s, side * 2 * s, 16 * s);
      ctx.closePath();
      ctx.fillStyle = PALETTE.vermilionDark;
      ctx.fill();
    }

    // Воротник шарфа
    ctx.fillStyle = PALETTE.vermilion;
    this._roundRect(ctx, -12 * s, -15 * s, 24 * s, 8 * s, 3.5 * s);
    ctx.fill();

    // Наплечники с золотой шнуровкой
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.translate(side * 17 * s, -9 * s);
      ctx.rotate(side * 0.25);
      ctx.fillStyle = '#1b2331';
      ctx.strokeStyle = 'rgba(229, 185, 92, 0.7)';
      ctx.lineWidth = 1 * s;
      ctx.beginPath();
      ctx.ellipse(0, 0, 7 * s, 5.2 * s, 0, Math.PI, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-5 * s, 0);
      ctx.lineTo(5 * s, 0);
      ctx.moveTo(-4 * s, 2.6 * s);
      ctx.lineTo(4 * s, 2.6 * s);
      ctx.stroke();
      ctx.restore();
    }

    // 5. Голова и выразительные светящиеся глаза
    ctx.fillStyle = '#0f141c';
    ctx.beginPath();
    ctx.arc(0, -21 * s, 9.5 * s, 0, Math.PI * 2);
    ctx.fill();
    const eyeShift = Math.max(-2.5, Math.min(2.5, Math.cos(aimAngle) * 3)) * s;
    ctx.fillStyle = focusActive ? PALETTE.jadeBright : PALETTE.ivory;
    ctx.fillRect(-5 * s + eyeShift, -22.5 * s, 3.8 * s, 2.2 * s);
    ctx.fillRect(1.5 * s + eyeShift, -22.5 * s, 3.8 * s, 2.2 * s);
    // Глаза разгораются при серии верных ответов и во время фокуса
    if (focusActive || combo >= 5) {
      ctx.globalAlpha = 0.32 + 0.18 * Math.sin(simTime * 0.01);
      ctx.fillStyle = focusActive ? PALETTE.jadeBright : PALETTE.goldBright;
      ctx.beginPath();
      ctx.arc(-3.1 * s + eyeShift, -21.4 * s, 4.4 * s, 0, Math.PI * 2);
      ctx.arc(3.4 * s + eyeShift, -21.4 * s, 4.4 * s, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }

    // 6. Широкая коническая шляпа-каса с градиентом и плетением
    const hatGrad = ctx.createLinearGradient(0, -44 * s, 0, -22 * s);
    hatGrad.addColorStop(0, '#2a221c');
    hatGrad.addColorStop(0.6, '#141316');
    hatGrad.addColorStop(1, '#08090c');
    ctx.fillStyle = hatGrad;
    ctx.beginPath();
    ctx.moveTo(-34 * s, -24 * s);
    ctx.quadraticCurveTo(0, -46 * s, 34 * s, -24 * s);
    ctx.quadraticCurveTo(0, -20 * s, -34 * s, -24 * s);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = focusActive ? PALETTE.jadeBright : PALETTE.goldBright;
    ctx.lineWidth = 2 * s;
    ctx.beginPath();
    ctx.moveTo(-34 * s, -24 * s);
    ctx.quadraticCurveTo(0, -20.5 * s, 34 * s, -24 * s);
    ctx.stroke();

    // Вспышка при броске
    if (recoil > 0.2) {
      ctx.globalAlpha = recoil * 0.8;
      ctx.strokeStyle = PALETTE.ivory;
      ctx.lineWidth = 2.8 * s;
      ctx.beginPath();
      ctx.arc(0, -14 * s, 38 * s, aimAngle - 0.65, aimAngle + 0.65);
      ctx.stroke();
    }

    ctx.restore();

    // 7. Заряженный сюрикен прямо в руке ниндзя + мини-бейдж с числом!
    if (armedShuriken) {
      const handDist = (32 - recoil * 10) * s;
      const hx = x + Math.cos(aimAngle) * handDist;
      const hy = y - 12 * s + Math.sin(aimAngle) * handDist * 0.55;
      ctx.save();
      ctx.translate(hx, hy);
      ctx.save();
      ctx.rotate(simTime * 0.005);
      this._drawShurikenBlades(ctx, 11 * s);
      ctx.restore();

      const bfs = Math.max(10, Math.round(11.5 * s));
      ctx.font = `800 ${bfs}px "JetBrains Mono", "DejaVu Sans Mono", monospace`;
      const bw = Math.max(24 * s, ctx.measureText(String(armedShuriken.value)).width + 10 * s);
      const bh = 18 * s;
      ctx.fillStyle = 'rgba(7, 10, 16, 0.92)';
      this._roundRect(ctx, -bw / 2, -26 * s - bh / 2, bw, bh, 4 * s);
      ctx.fill();
      ctx.strokeStyle = PALETTE.vermilionBright;
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = PALETTE.ivory;
      ctx.fillText(String(armedShuriken.value), 0, -26 * s + 0.5);
      ctx.restore();
    }
  }

  drawAimGuide(ctx, startX, startY, targetX, targetY, hasSelection, lockedEnemy, focusActive, simTime, uiScale) {
    if (!hasSelection) return;
    const endX = lockedEnemy ? lockedEnemy.x : targetX;
    const endY = lockedEnemy ? lockedEnemy.y : targetY;
    const dx = endX - startX;
    const dy = endY - startY;
    if (Math.hypot(dx, dy) < 26) return;

    const color = focusActive ? PALETTE.jadeBright : lockedEnemy ? PALETTE.vermilionBright : PALETTE.ivorySoft;

    ctx.save();
    ctx.globalAlpha = lockedEnemy ? 0.72 : 0.34;
    ctx.strokeStyle = color;
    ctx.lineWidth = lockedEnemy ? 2 : 1.3;
    ctx.setLineDash([7 * uiScale, 8 * uiScale]);
    ctx.lineDashOffset = -(simTime * 0.08) % (15 * uiScale);
    ctx.beginPath();
    ctx.moveTo(startX, startY);
    ctx.lineTo(endX, endY);
    ctx.stroke();
    ctx.setLineDash([]);

    if (!lockedEnemy) {
      const cr = 10 * uiScale;
      ctx.globalAlpha = 0.55;
      ctx.beginPath();
      ctx.arc(endX, endY, cr, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(endX, endY, 2.2 * uiScale, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  _polygon(ctx, sides, r) {
    ctx.beginPath();
    for (let i = 0; i < sides; i++) {
      const a = (Math.PI * 2 * i) / sides - Math.PI / 2;
      const x = Math.cos(a) * r;
      const y = Math.sin(a) * r;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
  }

  _roundRect(ctx, x, y, w, h, r) {
    const rr = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rr, y);
    ctx.arcTo(x + w, y, x + w, y + h, rr);
    ctx.arcTo(x + w, y + h, x, y + h, rr);
    ctx.arcTo(x, y + h, x, y, rr);
    ctx.arcTo(x, y, x + w, y, rr);
    ctx.closePath();
  }
}
