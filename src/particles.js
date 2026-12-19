import { PALETTE } from './constants.js';
import { rand } from './math.js';

export class ParticleSystem {
  constructor() {
    /** @type {Array<any>} */
    this.particles = [];
    /** @type {Array<any>} */
    this.rings = [];
    /** @type {Array<any>} */
    this.slashes = [];
    /** @type {Array<any>} */
    this.texts = [];
    /** @type {Array<any>} */
    this.ambient = [];
    this.maxParticles = 240;
  }

  clear() {
    this.particles.length = 0;
    this.rings.length = 0;
    this.slashes.length = 0;
    this.texts.length = 0;
  }

  initAmbient(w, h, highQuality = true) {
    this.ambient.length = 0;
    const count = highQuality ? 28 : 14;
    for (let i = 0; i < count; i++) {
      const isPetal = Math.random() < 0.42;
      this.ambient.push({
        x: rand(0, w),
        y: rand(0, h),
        vx: isPetal ? rand(-24, -10) : rand(-8, 6),
        vy: isPetal ? rand(14, 30) : rand(-14, -4),
        size: isPetal ? rand(2.6, 5.2) : rand(1.1, 2.2),
        rot: rand(0, Math.PI * 2),
        vrot: rand(-1.8, 1.8),
        alpha: isPetal ? rand(0.18, 0.48) : rand(0.12, 0.34),
        phase: rand(0, Math.PI * 2),
        kind: isPetal ? 'petal' : 'ember',
        color: isPetal ? (Math.random() < 0.65 ? PALETTE.vermilion : PALETTE.ivorySoft) : PALETTE.gold,
      });
    }
  }

  spawnBurst(x, y, { count = 18, color = PALETTE.vermilion, accent = PALETTE.ivory, speed = 220, ink = true } = {}) {
    for (let i = 0; i < count; i++) {
      if (this.particles.length >= this.maxParticles) this.particles.shift();
      const ang = rand(0, Math.PI * 2);
      const sp = rand(speed * 0.25, speed);
      const kindRoll = Math.random();
      const kind = ink && kindRoll < 0.26 ? 'ink' : kindRoll < 0.68 ? 'spark' : 'shard';
      this.particles.push({
        x,
        y,
        vx: Math.cos(ang) * sp,
        vy: Math.sin(ang) * sp - (kind === 'ink' ? 18 : 0),
        size: kind === 'ink' ? rand(3.5, 8.5) : kind === 'shard' ? rand(2.5, 5.5) : rand(1.4, 3.0),
        rot: ang,
        vrot: rand(-9, 9),
        life: 0,
        maxLife: rand(0.32, kind === 'ink' ? 0.68 : 0.56),
        drag: kind === 'ink' ? 0.9 : 0.93,
        gravity: kind === 'ink' ? 120 : 210,
        color: Math.random() < 0.32 ? accent : color,
        kind,
      });
    }
  }

  spawnPetals(x, y, count = 10, color = PALETTE.vermilionBright) {
    for (let i = 0; i < count; i++) {
      if (this.particles.length >= this.maxParticles) this.particles.shift();
      const ang = rand(0, Math.PI * 2);
      const sp = rand(50, 180);
      this.particles.push({
        x,
        y,
        vx: Math.cos(ang) * sp,
        vy: Math.sin(ang) * sp - 35,
        size: rand(3.2, 6.2),
        rot: rand(0, Math.PI * 2),
        vrot: rand(-6, 6),
        life: 0,
        maxLife: rand(0.55, 1.05),
        drag: 0.94,
        gravity: 95,
        color,
        kind: 'petal',
      });
    }
  }

  spawnRing(x, y, endRadius = 72, color = PALETTE.gold, lineWidth = 2.5, maxLife = 0.38) {
    this.rings.push({ x, y, r: 8, endRadius, color, lineWidth, life: 0, maxLife });
  }

  spawnSlash(x, y, angle = -0.45, length = 150, color = PALETTE.ivory, width = 5) {
    this.slashes.push({ x, y, angle, length, color, width, life: 0, maxLife: 0.24 });
  }

  spawnFloatText(x, y, text, color = PALETTE.ivory, scale = 1, vy = -58) {
    this.texts.push({ x, y, text, color, scale, vy, life: 0, maxLife: 0.92 });
  }

  update(dtSec, w, h, timeSec, enemyScale = 1) {
    // Ambient (работает даже в меню)
    for (let i = 0; i < this.ambient.length; i++) {
      const a = this.ambient[i];
      const sway = Math.sin(timeSec * 0.9 + a.phase) * (a.kind === 'petal' ? 18 : 6);
      a.x += (a.vx + sway) * dtSec * (0.4 + 0.6 * enemyScale);
      a.y += a.vy * dtSec * (0.4 + 0.6 * enemyScale);
      a.rot += a.vrot * dtSec;
      if (a.x < -16) a.x = w + 16;
      else if (a.x > w + 16) a.x = -16;
      if (a.y < -16) a.y = h + 16;
      else if (a.y > h + 16) a.y = -16;
    }

    // Active particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life += dtSec;
      if (p.life >= p.maxLife) {
        this.particles.splice(i, 1);
        continue;
      }
      const damp = Math.pow(p.drag, dtSec * 60);
      p.vx *= damp;
      p.vy = p.vy * damp + p.gravity * dtSec;
      p.x += p.vx * dtSec;
      p.y += p.vy * dtSec;
      p.rot += p.vrot * dtSec;
    }

    for (let i = this.rings.length - 1; i >= 0; i--) {
      const r = this.rings[i];
      r.life += dtSec;
      if (r.life >= r.maxLife) {
        this.rings.splice(i, 1);
        continue;
      }
      const t = 1 - Math.pow(1 - r.life / r.maxLife, 3);
      r.r = 8 + (r.endRadius - 8) * t;
    }

    for (let i = this.slashes.length - 1; i >= 0; i--) {
      const s = this.slashes[i];
      s.life += dtSec;
      if (s.life >= s.maxLife) this.slashes.splice(i, 1);
    }

    for (let i = this.texts.length - 1; i >= 0; i--) {
      const tx = this.texts[i];
      tx.life += dtSec;
      if (tx.life >= tx.maxLife) {
        this.texts.splice(i, 1);
        continue;
      }
      tx.y += tx.vy * dtSec;
      tx.vy *= Math.pow(0.93, dtSec * 60);
    }
  }

  drawAmbient(ctx) {
    ctx.save();
    for (let i = 0; i < this.ambient.length; i++) {
      const a = this.ambient[i];
      ctx.globalAlpha = a.alpha;
      ctx.fillStyle = a.color;
      if (a.kind === 'petal') {
        ctx.save();
        ctx.translate(a.x, a.y);
        ctx.rotate(a.rot);
        ctx.beginPath();
        ctx.ellipse(0, 0, a.size, a.size * 0.44, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      } else {
        ctx.beginPath();
        ctx.arc(a.x, a.y, a.size, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  drawEffects(ctx, uiScale) {
    // Ударные волны
    ctx.save();
    for (let i = 0; i < this.rings.length; i++) {
      const r = this.rings[i];
      const p = r.life / r.maxLife;
      ctx.globalAlpha = (1 - p) * 0.8;
      ctx.strokeStyle = r.color;
      ctx.lineWidth = r.lineWidth * (1 - p * 0.65);
      ctx.beginPath();
      ctx.arc(r.x, r.y, r.r, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();

    // Каллиграфические разрезы катаной
    ctx.save();
    for (let i = 0; i < this.slashes.length; i++) {
      const s = this.slashes[i];
      const p = s.life / s.maxLife;
      const alpha = p < 0.18 ? p / 0.18 : 1 - (p - 0.18) / 0.82;
      const half = s.length * (0.65 + 0.55 * p) * 0.5;
      const w = s.width * (1 - p * 0.72);
      ctx.save();
      ctx.translate(s.x, s.y);
      ctx.rotate(s.angle);
      ctx.globalAlpha = alpha * 0.92;
      ctx.fillStyle = s.color;
      ctx.beginPath();
      ctx.moveTo(-half, 0);
      ctx.quadraticCurveTo(0, -w, half, 0);
      ctx.quadraticCurveTo(0, w, -half, 0);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();

    // Частицы
    ctx.save();
    for (let i = 0; i < this.particles.length; i++) {
      const pt = this.particles[i];
      const p = pt.life / pt.maxLife;
      const alpha = 1 - p * p;
      ctx.globalAlpha = alpha;
      ctx.fillStyle = pt.color;
      if (pt.kind === 'ink') {
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.size * (0.95 - p * 0.35), 0, Math.PI * 2);
        ctx.fill();
      } else if (pt.kind === 'petal') {
        ctx.save();
        ctx.translate(pt.x, pt.y);
        ctx.rotate(pt.rot);
        ctx.beginPath();
        ctx.ellipse(0, 0, pt.size, pt.size * 0.45, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      } else if (pt.kind === 'shard') {
        ctx.save();
        ctx.translate(pt.x, pt.y);
        ctx.rotate(pt.rot);
        ctx.beginPath();
        ctx.moveTo(pt.size * 1.4, 0);
        ctx.lineTo(-pt.size, pt.size * 0.55);
        ctx.lineTo(-pt.size * 0.6, -pt.size * 0.55);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      } else {
        ctx.save();
        ctx.translate(pt.x, pt.y);
        ctx.rotate(Math.atan2(pt.vy, pt.vx));
        ctx.fillRect(-pt.size * 2.1, -pt.size * 0.45, pt.size * 4.2, pt.size * 0.9);
        ctx.restore();
      }
    }
    ctx.restore();

    // Всплывающие надписи
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (let i = 0; i < this.texts.length; i++) {
      const tx = this.texts[i];
      const p = tx.life / tx.maxLife;
      const alpha = p < 0.2 ? p / 0.2 : 1 - Math.pow((p - 0.2) / 0.8, 1.5);
      const pop = p < 0.14 ? 0.72 + (p / 0.14) * 0.42 : 1.14 - Math.min(0.14, (p - 0.14) * 0.5);
      const fs = Math.round(16 * uiScale * tx.scale * pop);
      ctx.globalAlpha = Math.max(0, alpha);
      ctx.font = `800 ${fs}px "Inter", "SF Pro Display", "Segoe UI", system-ui, sans-serif`;
      ctx.lineWidth = Math.max(2, Math.round(3 * uiScale));
      ctx.strokeStyle = 'rgba(8, 11, 15, 0.85)';
      ctx.strokeText(tx.text, tx.x, tx.y);
      ctx.fillStyle = tx.color;
      ctx.fillText(tx.text, tx.x, tx.y);
    }
    ctx.restore();
  }
}
