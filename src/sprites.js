import { PALETTE, TIER_META } from './constants.js';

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
      vermilion: this._buildGlow('rgba(224, 66, 72, 0.42)', 'rgba(224, 66, 72, 0)'),
      gold: this._buildGlow('rgba(221, 177, 86, 0.44)', 'rgba(221, 177, 86, 0)'),
      jade: this._buildGlow('rgba(60, 185, 150, 0.40)', 'rgba(60, 185, 150, 0)'),
      steel: this._buildGlow('rgba(157, 176, 196, 0.32)', 'rgba(157, 176, 196, 0)'),
      moon: this._buildGlow('rgba(242, 234, 220, 0.24)', 'rgba(242, 234, 220, 0)'),
      lantern: this._buildGlow('rgba(240, 160, 74, 0.35)', 'rgba(240, 160, 74, 0)'),
    };
    this.bgCanvas = null;
    this.bgKey = '';
  }

  _buildPaperTexture() {
    const s = 180;
    const c = makeCanvas(s, s);
    const ctx = c.getContext('2d');
    const img = ctx.createImageData(s, s);
    const d = img.data;
    // Мягкий монохромный шум для текстуры туши/бумаги васи
    for (let i = 0; i < d.length; i += 4) {
      const v = 180 + Math.floor((Math.random() - 0.5) * 90);
      d[i] = v;
      d[i + 1] = v - 4;
      d[i + 2] = v - 10;
      d[i + 3] = Math.floor(Math.random() * 11);
    }
    ctx.putImageData(img, 0, 0);
    // Несколько тонких волокон васи
    ctx.strokeStyle = 'rgba(242,234,220,0.03)';
    ctx.lineWidth = 0.7;
    for (let i = 0; i < 24; i++) {
      const x = Math.random() * s;
      const y = Math.random() * s;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + (Math.random() - 0.5) * 26, y + (Math.random() - 0.5) * 8);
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
    g.addColorStop(0.55, inner.replace(/0\.\d+\)/, '0.12)'));
    g.addColorStop(1, outer);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, s, s);
    return c;
  }

  ensureBackground(w, h, dpr, defenseY, highQuality) {
    const key = `${w}x${h}@${dpr}:${Math.round(defenseY)}:${highQuality ? 1 : 0}`;
    if (this.bgCanvas && this.bgKey === key) return this.bgCanvas;
    this.bgKey = key;

    const c = makeCanvas(Math.max(1, Math.round(w * dpr)), Math.max(1, Math.round(h * dpr)));
    const ctx = c.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // 1. Ночное небо в тонах глубокой туши
    const sky = ctx.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, '#070a0f');
    sky.addColorStop(0.42, '#0f1620');
    sky.addColorStop(0.76, '#18212c');
    sky.addColorStop(1, '#0b0f14');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);

    // 2. Тончайшее облачное сияние в верхней части
    const aura = ctx.createRadialGradient(w * 0.5, h * 0.28, 10, w * 0.5, h * 0.28, Math.max(w, h) * 0.6);
    aura.addColorStop(0, 'rgba(224, 66, 72, 0.06)');
    aura.addColorStop(0.5, 'rgba(242, 234, 220, 0.03)');
    aura.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = aura;
    ctx.fillRect(0, 0, w, h);

    // 3. Едва заметные вертикальные линейки (архитектурный ритм сёдзи)
    ctx.strokeStyle = 'rgba(242, 234, 220, 0.025)';
    ctx.lineWidth = 1;
    const cols = Math.max(6, Math.round(w / 160));
    for (let i = 1; i < cols; i++) {
      const x = Math.round((w / cols) * i) + 0.5;
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, defenseY);
      ctx.stroke();
    }

    // 4. Большая стилизованная луна (в духе укиё-э)
    const moonR = Math.max(54, Math.min(118, Math.min(w, h) * 0.145));
    const moonX = w * 0.5;
    const moonY = Math.max(moonR + 48, h * 0.26);
    ctx.drawImage(this.glows.moon, moonX - moonR * 2.5, moonY - moonR * 2.5, moonR * 5, moonR * 5);

    ctx.save();
    const moonGrad = ctx.createLinearGradient(moonX, moonY - moonR, moonX, moonY + moonR);
    moonGrad.addColorStop(0, 'rgba(242, 234, 220, 0.18)');
    moonGrad.addColorStop(0.55, 'rgba(232, 219, 198, 0.11)');
    moonGrad.addColorStop(1, 'rgba(224, 66, 72, 0.06)');
    ctx.fillStyle = moonGrad;
    ctx.beginPath();
    ctx.arc(moonX, moonY, moonR, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(242, 234, 220, 0.12)';
    ctx.lineWidth = 1;
    ctx.stroke();

    // Тонкий обод-камон вокруг луны
    ctx.strokeStyle = 'rgba(221, 177, 86, 0.09)';
    ctx.setLineDash([4, 10]);
    ctx.beginPath();
    ctx.arc(moonX, moonY, moonR * 1.24, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();

    // 5. Многослойный горный силуэт (дальние и ближние хребты)
    this._drawMountainLayer(ctx, w, h, h * 0.68, 52, '#131a23', 0.55, 1.3);
    this._drawMountainLayer(ctx, w, h, h * 0.75, 42, '#0f151d', 0.78, 2.7);
    this._drawFogBand(ctx, w, h * 0.72, h * 0.16, 'rgba(242, 234, 220, 0.032)');

    // 6. Силуэт пагоды на левом склоне (атмосферный якорь)
    const pagodaX = Math.max(76, w * 0.13);
    const pagodaBaseY = h * 0.79;
    this._drawPagoda(ctx, pagodaX, pagodaBaseY, Math.max(0.65, Math.min(1.05, Math.min(w, h) / 760)));

    // 7. Силуэт сосновой / сакурной ветки справа сверху
    this._drawBranchSilhouette(ctx, w, h);

    // 8. Ближний хребет + балюстрада обороны
    this._drawMountainLayer(ctx, w, h, defenseY - 12, 22, '#0b0f15', 0.96, 4.1);

    // Земля / терраса обороны
    const floorGrad = ctx.createLinearGradient(0, defenseY, 0, h);
    floorGrad.addColorStop(0, '#10151c');
    floorGrad.addColorStop(0.35, '#0b0f14');
    floorGrad.addColorStop(1, '#07090d');
    ctx.fillStyle = floorGrad;
    ctx.fillRect(0, defenseY, w, h - defenseY);

    // Линия обороны — лакированная планка с золотым кантом
    ctx.fillStyle = 'rgba(224, 66, 72, 0.35)';
    ctx.fillRect(0, defenseY - 1, w, 2);
    ctx.fillStyle = 'rgba(221, 177, 86, 0.22)';
    ctx.fillRect(0, defenseY + 2, w, 1);

    // Перила / стойки
    ctx.fillStyle = 'rgba(242, 234, 220, 0.045)';
    const posts = Math.max(8, Math.round(w / 92));
    for (let i = 0; i <= posts; i++) {
      const px = Math.round((w / posts) * i);
      ctx.fillRect(px - 2, defenseY + 2, 4, 18);
    }

    // Два каменных фонаря торо по бокам
    if (w > 480) {
      const lx1 = Math.max(46, w * 0.12);
      const lx2 = w - lx1;
      this._drawLantern(ctx, lx1, defenseY);
      this._drawLantern(ctx, lx2, defenseY);
    }

    // 9. Тонкая фактура бумаги васи
    if (highQuality) {
      const pat = ctx.createPattern(this.paperPatternCanvas, 'repeat');
      if (pat) {
        ctx.fillStyle = pat;
        ctx.fillRect(0, 0, w, h);
      }
    }

    // 10. Лёгкая кинематографичная виньетка по краям
    const vig = ctx.createRadialGradient(w * 0.5, h * 0.45, Math.min(w, h) * 0.28, w * 0.5, h * 0.5, Math.max(w, h) * 0.72);
    vig.addColorStop(0, 'rgba(0,0,0,0)');
    vig.addColorStop(1, 'rgba(4,6,9,0.58)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, w, h);

    this.bgCanvas = c;
    return c;
  }

  _drawMountainLayer(ctx, w, h, baseY, amp, color, alpha, seed) {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, h);
    const steps = 42;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const x = t * w;
      const ridge =
        Math.sin(t * Math.PI * 2.2 + seed) * amp * 0.55 +
        Math.sin(t * Math.PI * 5.6 + seed * 1.8) * amp * 0.28 +
        Math.sin(t * Math.PI * 11.4 + seed * 0.7) * amp * 0.14;
      // лёгкое понижение в центре для композиции под луной
      const bowl = Math.sin(t * Math.PI) * amp * 0.35;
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

  _drawPagoda(ctx, x, baseY, s) {
    ctx.save();
    ctx.translate(x, baseY);
    ctx.scale(s, s);
    ctx.fillStyle = '#090c11';

    // 4 яруса крыш
    const tiers = [
      { y: -12, w: 64, h: 20 },
      { y: -38, w: 54, h: 18 },
      { y: -62, w: 44, h: 16 },
      { y: -84, w: 34, h: 14 },
    ];
    for (const t of tiers) {
      // корпус
      ctx.fillRect(-t.w * 0.34, t.y - t.h, t.w * 0.68, t.h + 4);
      // изогнутая крыша
      ctx.beginPath();
      ctx.moveTo(-t.w * 0.68, t.y - t.h + 4);
      ctx.quadraticCurveTo(-t.w * 0.35, t.y - t.h - 2, 0, t.y - t.h - 10);
      ctx.quadraticCurveTo(t.w * 0.35, t.y - t.h - 2, t.w * 0.68, t.y - t.h + 4);
      ctx.quadraticCurveTo(t.w * 0.56, t.y - t.h + 8, t.w * 0.48, t.y - t.h + 6);
      ctx.lineTo(-t.w * 0.48, t.y - t.h + 6);
      ctx.quadraticCurveTo(-t.w * 0.56, t.y - t.h + 8, -t.w * 0.68, t.y - t.h + 4);
      ctx.closePath();
      ctx.fill();
    }
    // шпиль
    ctx.fillRect(-1.5, -124, 3, 24);
    ctx.fillStyle = 'rgba(240, 160, 74, 0.55)';
    ctx.fillRect(-3, -24, 6, 5);
    ctx.fillRect(-2.5, -49, 5, 4);
    ctx.restore();
  }

  _drawBranchSilhouette(ctx, w, h) {
    ctx.save();
    ctx.strokeStyle = 'rgba(7, 10, 14, 0.92)';
    ctx.lineCap = 'round';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(w + 10, h * 0.11);
    ctx.quadraticCurveTo(w - 86, h * 0.16, w - 155, h * 0.21);
    ctx.stroke();

    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(w - 72, h * 0.15);
    ctx.quadraticCurveTo(w - 110, h * 0.11, w - 138, h * 0.08);
    ctx.stroke();

    // несколько нежных силуэтных соцветий
    ctx.fillStyle = 'rgba(224, 66, 72, 0.18)';
    const pts = [
      [w - 152, h * 0.205, 5],
      [w - 135, h * 0.19, 4],
      [w - 118, h * 0.215, 4.5],
      [w - 136, h * 0.082, 4.2],
      [w - 112, h * 0.112, 3.6],
      [w - 92, h * 0.145, 3.8],
    ];
    for (const [bx, by, r] of pts) {
      ctx.beginPath();
      ctx.arc(bx, by, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  _drawLantern(ctx, x, defenseY) {
    ctx.save();
    // мягкое свечение
    ctx.drawImage(this.glows.lantern, x - 44, defenseY - 62, 88, 88);
    ctx.fillStyle = '#0c1016';
    // основание + столб + фонарь + крыша
    ctx.fillRect(x - 10, defenseY - 4, 20, 5);
    ctx.fillRect(x - 4, defenseY - 22, 8, 18);
    ctx.fillRect(x - 9, defenseY - 36, 18, 14);
    ctx.beginPath();
    ctx.moveTo(x - 15, defenseY - 36);
    ctx.quadraticCurveTo(x, defenseY - 49, x + 15, defenseY - 36);
    ctx.closePath();
    ctx.fill();
    // тёплое окошко
    ctx.fillStyle = '#f2b368';
    ctx.globalAlpha = 0.85;
    ctx.fillRect(x - 5, defenseY - 33, 10, 8);
    ctx.restore();
  }

  drawEnemy(ctx, t, simTime, uiScale, isLocked) {
    const meta = TIER_META[t.tier];
    const r = t.r;
    const hitFlash = t.hitFlash > 0 ? Math.min(1, t.hitFlash / 0.16) : 0;
    const danger = t.dangerPulse || 0;

    ctx.save();
    ctx.translate(t.x, t.y);

    // Ореол без shadowBlur (offscreen radial gradient)
    const glowKey =
      t.tier === 'elite' || t.tier === 'boss'
        ? 'gold'
        : t.tier === 'swift'
          ? 'steel'
          : 'vermilion';
    const glowSize = r * (t.tier === 'boss' ? 4.4 : 3.4);
    ctx.globalAlpha = isLocked ? 0.95 : 0.65 + danger * 0.25;
    ctx.drawImage(this.glows[glowKey], -glowSize / 2, -glowSize / 2, glowSize, glowSize);
    ctx.globalAlpha = 1;

    // Если прицел наведён на этого врага — угловые тактические скобки
    if (isLocked) {
      this._drawTargetLock(ctx, r + 10 * uiScale, t.tier === 'elite' || t.tier === 'boss' ? PALETTE.goldBright : PALETTE.jadeBright, simTime);
    }

    if (t.tier === 'boss') {
      this._drawBossBody(ctx, r, t, simTime, uiScale);
    } else if (t.tier === 'elite') {
      this._drawEliteBody(ctx, r, simTime, uiScale);
    } else if (t.tier === 'swift') {
      this._drawSwiftBody(ctx, r, simTime, uiScale);
    } else {
      this._drawBasicBody(ctx, r, simTime, uiScale);
    }

    // Короткая белая вспышка при попадании в броню босса
    if (hitFlash > 0) {
      ctx.globalAlpha = hitFlash * 0.65;
      ctx.fillStyle = PALETTE.ivory;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.94, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }

    // Надпись-бейдж сверху (ВРАГ / КЛИНОК / ЭЛИТА / СЁГУН)
    const labelY = -r - (t.tier === 'boss' ? 18 : 11) * uiScale;
    ctx.font = `700 ${Math.max(9, Math.round(9.5 * uiScale))}px "Inter", "Segoe UI", system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const lblText = t.tier === 'boss' ? `СЁГУН · ${t.hp}/${t.maxHp}` : meta.label;
    ctx.fillStyle = hitFlash > 0.3 ? PALETTE.ivory : meta.color;
    ctx.fillText(lblText, 0, labelY);

    // Читаемая формула задачи в центре (tabular-nums)
    const expr = t.expr;
    const baseFs = t.tier === 'boss' ? 17 : t.tier === 'elite' ? 16 : t.tier === 'swift' ? 14 : 15;
    const shrink = expr.length >= 11 ? 0.8 : expr.length >= 8 ? 0.9 : 1;
    const fs = Math.max(11, Math.round(baseFs * uiScale * shrink));

    ctx.font = `700 ${fs}px "JetBrains Mono", "SF Mono", "Cascadia Mono", "DejaVu Sans Mono", ui-monospace, monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    // Подложка-пилюля для идеальной контрастности на любом фоне
    const textW = ctx.measureText(expr).width;
    const pillW = Math.max(r * 1.18, textW + 16 * uiScale);
    const pillH = (t.sub ? fs * 2.15 : fs * 1.55);
    ctx.fillStyle = 'rgba(10, 14, 20, 0.88)';
    this._roundRect(ctx, -pillW / 2, -pillH / 2, pillW, pillH, Math.min(8, pillH * 0.35));
    ctx.fill();
    ctx.lineWidth = 1;
    ctx.strokeStyle =
      t.tier === 'boss' || t.tier === 'elite'
        ? 'rgba(221, 177, 86, 0.45)'
        : t.tier === 'swift'
          ? 'rgba(157, 176, 196, 0.38)'
          : 'rgba(224, 66, 72, 0.42)';
    ctx.stroke();

    ctx.fillStyle = PALETTE.ivory;
    if (t.sub) {
      ctx.fillText(expr, 0, -fs * 0.38);
      ctx.font = `600 ${Math.max(9, Math.round(fs * 0.72))}px "JetBrains Mono", "DejaVu Sans Mono", monospace`;
      ctx.fillStyle = PALETTE.goldBright;
      ctx.fillText(t.sub, 0, fs * 0.56);
    } else {
      ctx.fillText(expr, 0, 0.5);
    }

    ctx.restore();
  }

  _drawTargetLock(ctx, r, color, simTime) {
    ctx.save();
    ctx.rotate(Math.sin(simTime * 0.004) * 0.08);
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    const seg = Math.PI * 0.22;
    for (let i = 0; i < 4; i++) {
      const a = i * (Math.PI / 2) - Math.PI / 4;
      ctx.beginPath();
      ctx.arc(0, 0, r, a - seg * 0.5, a + seg * 0.5);
      ctx.stroke();
    }
    ctx.restore();
  }

  _drawBasicBody(ctx, r, simTime, uiScale) {
    // Октагональный лаковый панцирь Кабуто-дрон
    ctx.save();
    ctx.rotate(simTime * 0.00045);
    this._polygon(ctx, 8, r);
    ctx.fillStyle = '#141922';
    ctx.fill();
    ctx.lineWidth = 2 * uiScale;
    ctx.strokeStyle = PALETTE.vermilion;
    ctx.stroke();

    // Внутренний стальной обод
    this._polygon(ctx, 8, r * 0.8);
    ctx.lineWidth = 1;
    ctx.strokeStyle = 'rgba(242, 234, 220, 0.22)';
    ctx.stroke();

    // 4 риски-засечки камон
    ctx.strokeStyle = 'rgba(224, 66, 72, 0.55)';
    ctx.lineWidth = 1.6;
    for (let i = 0; i < 4; i++) {
      const a = (Math.PI / 2) * i;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * r * 0.72, Math.sin(a) * r * 0.72);
      ctx.lineTo(Math.cos(a) * r * 0.98, Math.sin(a) * r * 0.98);
      ctx.stroke();
    }
    ctx.restore();

    // Верхний киноварный ромб-печать
    ctx.fillStyle = PALETTE.vermilion;
    ctx.beginPath();
    ctx.moveTo(0, -r - 2 * uiScale);
    ctx.lineTo(4 * uiScale, -r + 4 * uiScale);
    ctx.lineTo(0, -r + 9 * uiScale);
    ctx.lineTo(-4 * uiScale, -r + 4 * uiScale);
    ctx.closePath();
    ctx.fill();
  }

  _drawSwiftBody(ctx, r, simTime, uiScale) {
    const tilt = Math.sin(simTime * 0.004) * 0.08;
    ctx.save();
    ctx.rotate(tilt);

    // Боковые крылья-лезвия
    ctx.fillStyle = '#1c2430';
    ctx.strokeStyle = PALETTE.steel;
    ctx.lineWidth = 1.6 * uiScale;
    ctx.beginPath();
    ctx.moveTo(0, -r * 1.18);
    ctx.lineTo(r * 1.12, -r * 0.06);
    ctx.lineTo(r * 0.48, r * 0.26);
    ctx.lineTo(0, r * 1.16);
    ctx.lineTo(-r * 0.48, r * 0.26);
    ctx.lineTo(-r * 1.12, -r * 0.06);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Яркий гребень-указатель падения
    ctx.strokeStyle = PALETTE.vermilionBright;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(0, -r * 1.04);
    ctx.lineTo(0, r * 1.0);
    ctx.stroke();

    // Светящийся хвост-след сверху
    const tail = ctx.createLinearGradient(0, -r * 1.9, 0, -r * 1.0);
    tail.addColorStop(0, 'rgba(157, 176, 196, 0)');
    tail.addColorStop(1, 'rgba(220, 231, 242, 0.35)');
    ctx.strokeStyle = tail;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, -r * 1.9);
    ctx.lineTo(0, -r * 1.05);
    ctx.stroke();

    ctx.restore();
  }

  _drawEliteBody(ctx, r, simTime, uiScale) {
    // Вращающиеся орбитальные клинки
    ctx.save();
    ctx.rotate(simTime * 0.0014);
    for (let i = 0; i < 4; i++) {
      const a = (Math.PI / 2) * i;
      ctx.save();
      ctx.rotate(a);
      ctx.fillStyle = PALETTE.gold;
      ctx.beginPath();
      ctx.moveTo(r * 1.24, 0);
      ctx.lineTo(r * 0.96, -5 * uiScale);
      ctx.lineTo(r * 0.96, 5 * uiScale);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();

    // Двойной латунный панцирь
    this._polygon(ctx, 6, r);
    ctx.fillStyle = '#181410';
    ctx.fill();
    ctx.lineWidth = 2.4 * uiScale;
    ctx.strokeStyle = PALETTE.gold;
    ctx.stroke();

    this._polygon(ctx, 6, r * 0.84);
    ctx.lineWidth = 1;
    ctx.strokeStyle = 'rgba(245, 210, 130, 0.38)';
    ctx.stroke();

    // Корона-кувагата сверху
    ctx.strokeStyle = PALETTE.goldBright;
    ctx.lineWidth = 2.4 * uiScale;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-6 * uiScale, -r + 2 * uiScale);
    ctx.quadraticCurveTo(-18 * uiScale, -r - 12 * uiScale, -22 * uiScale, -r - 6 * uiScale);
    ctx.moveTo(6 * uiScale, -r + 2 * uiScale);
    ctx.quadraticCurveTo(18 * uiScale, -r - 12 * uiScale, 22 * uiScale, -r - 6 * uiScale);
    ctx.stroke();
  }

  _drawBossBody(ctx, r, t, simTime, uiScale) {
    // Внешнее контр-вращающееся кольцо с рунами
    ctx.save();
    ctx.rotate(-simTime * 0.00075);
    ctx.strokeStyle = 'rgba(221, 177, 86, 0.32)';
    ctx.lineWidth = 2 * uiScale;
    ctx.setLineDash([7 * uiScale, 6 * uiScale]);
    ctx.beginPath();
    ctx.arc(0, 0, r * 1.24, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();

    // 8 шипов сёгуна
    ctx.save();
    ctx.rotate(simTime * 0.0009);
    for (let i = 0; i < 8; i++) {
      const a = (Math.PI / 4) * i;
      ctx.save();
      ctx.rotate(a);
      ctx.fillStyle = i % 2 === 0 ? PALETTE.goldBright : PALETTE.vermilion;
      ctx.beginPath();
      ctx.moveTo(r * 1.18, 0);
      ctx.lineTo(r * 0.94, -5.5 * uiScale);
      ctx.lineTo(r * 0.94, 5.5 * uiScale);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();

    // Корпус-медальон
    this._polygon(ctx, 12, r);
    const bodyGrad = ctx.createRadialGradient(0, -r * 0.25, r * 0.1, 0, 0, r);
    bodyGrad.addColorStop(0, '#2a1f16');
    bodyGrad.addColorStop(1, '#120f0d');
    ctx.fillStyle = bodyGrad;
    ctx.fill();
    ctx.lineWidth = 2.8 * uiScale;
    ctx.strokeStyle = PALETTE.goldBright;
    ctx.stroke();

    // Сегменты брони (HP фазы прямо вокруг корпуса!)
    const segGap = 0.14;
    const total = Math.max(1, t.maxHp);
    const step = (Math.PI * 2) / total;
    for (let i = 0; i < total; i++) {
      const a0 = -Math.PI / 2 + i * step + segGap;
      const a1 = -Math.PI / 2 + (i + 1) * step - segGap;
      ctx.strokeStyle = i < t.hp ? PALETTE.vermilionBright : 'rgba(242, 234, 220, 0.14)';
      ctx.lineWidth = 4 * uiScale;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.84, a0, a1);
      ctx.stroke();
    }

    // Если повреждён — золотые линии кинцуги (трещины)
    if (t.hp < t.maxHp) {
      ctx.strokeStyle = 'rgba(245, 210, 130, 0.55)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(-r * 0.55, -r * 0.5);
      ctx.lineTo(-r * 0.12, -r * 0.1);
      ctx.lineTo(r * 0.45, -r * 0.42);
      ctx.moveTo(r * 0.12, r * 0.14);
      ctx.lineTo(r * 0.52, r * 0.52);
      ctx.stroke();
    }

    // Рога сёгуна сверху
    ctx.strokeStyle = PALETTE.goldBright;
    ctx.lineWidth = 3.2 * uiScale;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-10 * uiScale, -r + 2 * uiScale);
    ctx.quadraticCurveTo(-28 * uiScale, -r - 18 * uiScale, -34 * uiScale, -r - 8 * uiScale);
    ctx.moveTo(10 * uiScale, -r + 2 * uiScale);
    ctx.quadraticCurveTo(28 * uiScale, -r - 18 * uiScale, 34 * uiScale, -r - 8 * uiScale);
    ctx.stroke();
  }

  drawFlyingShuriken(ctx, f, uiScale) {
    // Плавный шлейф движения
    if (f.trail && f.trail.length > 1) {
      ctx.save();
      ctx.lineCap = 'round';
      for (let i = 1; i < f.trail.length; i++) {
        const p0 = f.trail[i - 1];
        const p1 = f.trail[i];
        const t = i / f.trail.length;
        ctx.globalAlpha = t * (f.crafted ? 0.5 : 0.32);
        ctx.strokeStyle = f.crafted ? PALETTE.goldBright : PALETTE.ivorySoft;
        ctx.lineWidth = t * f.r * 0.55;
        ctx.beginPath();
        ctx.moveTo(p0.x, p0.y);
        ctx.lineTo(p1.x, p1.y);
        ctx.stroke();
      }
      ctx.restore();
    }

    ctx.save();
    ctx.translate(f.x, f.y);

    // Мягкий ореол
    const gSize = f.r * 3.4;
    ctx.globalAlpha = f.crafted ? 0.85 : 0.45;
    ctx.drawImage(this.glows[f.crafted ? 'gold' : 'steel'], -gSize / 2, -gSize / 2, gSize, gSize);
    ctx.globalAlpha = 1;

    // Вращающиеся стальные лезвия
    ctx.save();
    ctx.rotate(f.rot);
    this._drawShurikenBlades(ctx, f.r, f.crafted);
    ctx.restore();

    // Число прямо поверх ступицы (читается чётко, не крутится!)
    const fs = Math.max(11, Math.round(13 * uiScale));
    ctx.font = `800 ${fs}px "JetBrains Mono", "DejaVu Sans Mono", monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = 'rgba(8, 11, 15, 0.9)';
    ctx.beginPath();
    ctx.arc(0, 0, f.r * 0.54, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = f.crafted ? PALETTE.goldBright : 'rgba(242, 234, 220, 0.45)';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.fillStyle = f.crafted ? PALETTE.goldBright : PALETTE.ivory;
    ctx.fillText(String(f.value), 0, 0.5);

    ctx.restore();
  }

  _drawShurikenBlades(ctx, r, crafted) {
    const spikes = crafted ? 6 : 4;
    const inner = r * 0.42;
    const step = (Math.PI * 2) / spikes;
    for (let i = 0; i < spikes; i++) {
      const a = i * step;
      const tipX = Math.cos(a) * r;
      const tipY = Math.sin(a) * r;
      const leftX = Math.cos(a - step * 0.34) * inner;
      const leftY = Math.sin(a - step * 0.34) * inner;
      const rightX = Math.cos(a + step * 0.34) * inner;
      const rightY = Math.sin(a + step * 0.34) * inner;

      // Светлая грань
      ctx.fillStyle = crafted ? PALETTE.goldBright : PALETTE.steelBright;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(tipX, tipY);
      ctx.lineTo(leftX, leftY);
      ctx.closePath();
      ctx.fill();

      // Тёмная грань (создаёт эффект настоящей кованой стали!)
      ctx.fillStyle = crafted ? PALETTE.goldDark : '#485666';
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(tipX, tipY);
      ctx.lineTo(rightX, rightY);
      ctx.closePath();
      ctx.fill();
    }
  }

  drawNinja(ctx, x, y, aimAngle, recoil, scarfPts, combo, focusActive, simTime, uiScale) {
    const s = uiScale;

    // 1. Аура при комбо или в режиме Фокуса
    if (focusActive || combo >= 3) {
      const glow = focusActive ? this.glows.jade : this.glows.vermilion;
      const pulse = 1 + Math.sin(simTime * 0.009) * 0.08;
      const gs = 112 * s * pulse;
      ctx.save();
      ctx.globalAlpha = focusActive ? 0.85 : Math.min(0.65, 0.25 + combo * 0.06);
      ctx.drawImage(glow, x - gs / 2, y - gs * 0.62, gs, gs);
      ctx.restore();
    }

    // 2. Динамический алый шарф (лента из узлов)
    if (scarfPts && scarfPts.length > 1) {
      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      for (let i = 1; i < scarfPts.length; i++) {
        const p0 = scarfPts[i - 1];
        const p1 = scarfPts[i];
        const k = 1 - i / scarfPts.length;
        ctx.strokeStyle = i % 2 === 0 ? PALETTE.vermilion : PALETTE.vermilionBright;
        ctx.globalAlpha = 0.35 + k * 0.62;
        ctx.lineWidth = (3 + k * 6.5) * s;
        ctx.beginPath();
        ctx.moveTo(p0.x, p0.y);
        ctx.lineTo(p1.x, p1.y);
        ctx.stroke();
      }
      ctx.restore();
    }

    // 3. Силуэт Ниндзя-Хранителя
    ctx.save();
    ctx.translate(x, y + recoil * 5 * s);
    // лёгкий наклон за линией прицеливания
    const lean = Math.max(-0.22, Math.min(0.22, Math.cos(aimAngle) * 0.24));
    ctx.rotate(lean);

    // Плечи / плащ
    ctx.fillStyle = '#0c1016';
    ctx.strokeStyle = focusActive ? PALETTE.jade : 'rgba(242, 234, 220, 0.22)';
    ctx.lineWidth = 1.4 * s;
    ctx.beginPath();
    ctx.moveTo(-20 * s, 20 * s);
    ctx.quadraticCurveTo(-18 * s, -4 * s, -10 * s, -10 * s);
    ctx.lineTo(10 * s, -10 * s);
    ctx.quadraticCurveTo(18 * s, -4 * s, 20 * s, 20 * s);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Воротник шарфа
    ctx.fillStyle = PALETTE.vermilion;
    this._roundRect(ctx, -10 * s, -13 * s, 20 * s, 6.5 * s, 3 * s);
    ctx.fill();

    // Голова и светящаяся прорезь глаз
    ctx.fillStyle = '#11161e';
    ctx.beginPath();
    ctx.arc(0, -18 * s, 8.5 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = focusActive ? PALETTE.jadeBright : PALETTE.ivory;
    ctx.fillRect(-4.5 * s, -19.5 * s, 3.2 * s, 1.8 * s);
    ctx.fillRect(1.3 * s, -19.5 * s, 3.2 * s, 1.8 * s);

    // Коническая шляпа-каса с латунным ободком
    ctx.fillStyle = '#0a0d12';
    ctx.beginPath();
    ctx.moveTo(-28 * s, -22 * s);
    ctx.quadraticCurveTo(0, -37 * s, 28 * s, -22 * s);
    ctx.quadraticCurveTo(0, -19 * s, -28 * s, -22 * s);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = focusActive ? PALETTE.jadeBright : PALETTE.gold;
    ctx.lineWidth = 1.6 * s;
    ctx.beginPath();
    ctx.moveTo(-28 * s, -22 * s);
    ctx.quadraticCurveTo(0, -19.5 * s, 28 * s, -22 * s);
    ctx.stroke();

    // Вспышка при броске
    if (recoil > 0.25) {
      ctx.globalAlpha = recoil * 0.7;
      ctx.strokeStyle = PALETTE.ivory;
      ctx.lineWidth = 2.4 * s;
      ctx.beginPath();
      ctx.arc(0, -14 * s, 34 * s, aimAngle - 0.55, aimAngle + 0.55);
      ctx.stroke();
    }

    ctx.restore();
  }

  drawAimGuide(ctx, startX, startY, targetX, targetY, hasSelection, lockedEnemy, crafted, focusActive, simTime, uiScale) {
    if (!hasSelection) return;
    const endX = lockedEnemy ? lockedEnemy.x : targetX;
    const endY = lockedEnemy ? lockedEnemy.y : targetY;
    const dx = endX - startX;
    const dy = endY - startY;
    const dist = Math.hypot(dx, dy);
    if (dist < 24) return;

    const color = focusActive
      ? PALETTE.jadeBright
      : lockedEnemy
        ? PALETTE.vermilionBright
        : crafted
          ? PALETTE.goldBright
          : PALETTE.ivorySoft;

    ctx.save();
    ctx.globalAlpha = lockedEnemy ? 0.58 : 0.28;
    ctx.strokeStyle = color;
    ctx.lineWidth = lockedEnemy ? 1.8 : 1.2;
    ctx.setLineDash([6 * uiScale, 8 * uiScale]);
    ctx.lineDashOffset = -(simTime * 0.06) % (14 * uiScale);
    ctx.beginPath();
    ctx.moveTo(startX, startY);
    ctx.lineTo(endX, endY);
    ctx.stroke();
    ctx.setLineDash([]);

    // Тонкий прицел в точке курсора
    if (!lockedEnemy) {
      const cr = 9 * uiScale;
      ctx.globalAlpha = 0.48;
      ctx.beginPath();
      ctx.arc(endX, endY, cr, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(endX, endY, 2 * uiScale, 0, Math.PI * 2);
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
