// Процедурный звуковой движок (Web Audio API): японская пентатоника Ин-Сэн, тайко, бамбук, колокола.
// Все звуки синтезируются кодом — никаких аудиофайлов. Музыка — в music.js.
import { MusicPlayer } from './music.js';

const IN_SEN_HZ = [293.66, 311.13, 392.0, 440.0, 523.25, 587.33, 622.25, 783.99, 880.0];
// Ступени комбо: на них звучит особый «колокольчик» с нарастающей высотой
const COMBO_STEPS = new Set([3, 5, 8, 12, 16, 20]);

// Небольшой случайный разброс высоты: одинаковые удары не звучат механически
const jit = () => 0.985 + Math.random() * 0.03;

export class SoundEngine {
  constructor(initialMuted = false) {
    this.muted = initialMuted;
    /** @type {AudioContext|null} */
    this.ctx = null;
    /** @type {GainNode|null} */
    this.master = null;
    /** @type {AudioBuffer|null} */
    this.noiseBuf = null;
    /** @type {MusicPlayer|null} */
    this.music = null;
  }

  unlock() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      try {
        this.ctx = new AC();
        const comp = this.ctx.createDynamicsCompressor();
        comp.threshold.value = -16;
        comp.knee.value = 18;
        comp.ratio.value = 4;
        comp.attack.value = 0.005;
        comp.release.value = 0.14;

        this.master = this.ctx.createGain();
        this.master.gain.value = this.muted ? 0 : 0.65;
        this.master.connect(comp);
        comp.connect(this.ctx.destination);

        // Предгенерируем 0.6s белого шума для свиста / тайко / брызг
        const sr = this.ctx.sampleRate;
        const len = Math.floor(sr * 0.6);
        this.noiseBuf = this.ctx.createBuffer(1, len, sr);
        const data = this.noiseBuf.getChannelData(0);
        for (let i = 0; i < len; i++) {
          data[i] = Math.random() * 2 - 1;
        }

        this.music = new MusicPlayer(this.ctx, this.master);
        this.music.start();
      } catch {
        this.ctx = null;
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  setMuted(muted) {
    this.muted = Boolean(muted);
    if (this.master && this.ctx) {
      const t = this.ctx.currentTime;
      this.master.gain.cancelScheduledValues(t);
      this.master.gain.setTargetAtTime(this.muted ? 0 : 0.65, t, 0.02);
    }
  }

  // ---- управление музыкой ----
  musicBoss(on) {
    if (this.music) this.music.setBoss(Boolean(on));
  }

  musicDuck(on) {
    if (this.music) this.music.setDuck(Boolean(on));
  }

  _ready() {
    if (this.muted || !this.ctx || !this.master || this.ctx.state !== 'running') return false;
    return true;
  }

  _tone(freq, dur, type = 'triangle', gain = 0.16, delay = 0, endFreq = null) {
    if (!this._ready()) return;
    const t = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (endFreq !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), t + dur);
    }
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(gain, t + Math.min(0.012, dur * 0.25));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g);
    g.connect(this.master);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  _noise(dur, filterType, freqStart, freqEnd, q = 1.6, gain = 0.18, delay = 0) {
    if (!this._ready() || !this.noiseBuf) return;
    const t = this.ctx.currentTime + delay;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    const flt = this.ctx.createBiquadFilter();
    flt.type = filterType;
    flt.frequency.setValueAtTime(freqStart, t);
    flt.frequency.exponentialRampToValueAtTime(Math.max(60, freqEnd), t + dur);
    flt.Q.value = q;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(gain, t + Math.min(0.015, dur * 0.25));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(flt);
    flt.connect(g);
    g.connect(this.master);
    src.start(t);
    src.stop(t + dur + 0.02);
  }

  // ---- интерфейс ----
  uiClick() {
    this.unlock();
    this._tone(520 * jit(), 0.055, 'triangle', 0.075, 0, 320);
  }

  bambooKnock() {
    this.unlock();
    this._noise(0.05, 'bandpass', 1400, 900, 6, 0.12);
    this._tone(900 * jit(), 0.09, 'sine', 0.09, 0.005, 600);
  }

  modeSwitch() {
    this.unlock();
    this._tone(587.33 * jit(), 0.14, 'triangle', 0.08, 0, 660);
    this._tone(880 * jit(), 0.2, 'sine', 0.035, 0.03);
  }

  pauseIn() {
    if (!this._ready()) return;
    this._noise(0.2, 'lowpass', 900, 300, 1.0, 0.1);
    this._tone(330 * jit(), 0.22, 'sine', 0.08, 0, 220);
  }

  resumeIn() {
    if (!this._ready()) return;
    this._tone(260 * jit(), 0.16, 'sine', 0.08, 0, 392);
  }

  selectShuriken() {
    this.unlock();
    this._tone(980 * jit(), 0.06, 'sine', 0.07, 0, 1280);
    this._noise(0.035, 'highpass', 3200, 4800, 1.0, 0.05);
  }

  discard() {
    this.unlock();
    this._tone(240 * jit(), 0.09, 'triangle', 0.08, 0, 110);
  }

  throwShuriken() {
    this.unlock();
    // Свист с лёгким разбросом, чтобы серия бросков не звучала одинаково
    const f = 1900 * jit();
    this._noise(0.14, 'bandpass', f, 520 * jit(), 2.2, 0.15);
  }

  // ---- бой ----
  hit(tier = 'basic', combo = 1) {
    if (!this._ready()) return;
    const note = IN_SEN_HZ[Math.min(IN_SEN_HZ.length - 1, Math.max(0, combo - 1))] * jit();
    const drum = tier === 'elite' ? 0.24 : 0.18;
    // Мягкий барабан тайко
    this._tone(128 * jit(), 0.16, 'sine', drum, 0, 46);
    this._noise(0.07, 'lowpass', 900, 220, 0.8, 0.12);
    // Нота пентатоники
    this._tone(note, tier === 'elite' ? 0.38 : 0.26, 'triangle', 0.15, 0);
    this._tone(note * 2, 0.18, 'sine', 0.055, 0.01);
    if (tier === 'elite') {
      this._tone(note * 1.5, 0.42, 'sine', 0.09, 0.045);
    }
    if (tier === 'swift') {
      this._noise(0.05, 'highpass', 5200, 3800, 1.2, 0.06, 0.01);
    }
  }

  // Комбо: на ступенях (3, 5, 8, 12…) поднимается «колокольчик», между ними — тихий тик
  combo(level) {
    if (!this._ready()) return;
    const idx = Math.min(IN_SEN_HZ.length - 1, Math.max(0, Math.floor(level / 2) + 2));
    const f = IN_SEN_HZ[idx] * jit();
    if (COMBO_STEPS.has(level)) {
      this._tone(f, 0.5, 'sine', 0.1, 0);
      this._tone(f * 1.5, 0.4, 'sine', 0.05, 0.05);
      this._tone(f * 2.01, 0.26, 'triangle', 0.05, 0.1);
      this._noise(0.08, 'highpass', 6000, 4500, 1.0, 0.05, 0.02);
    } else {
      this._tone(f * 0.5, 0.08, 'triangle', 0.06, 0, f * 0.52);
    }
  }

  comboBreak() {
    if (!this._ready()) return;
    this._tone(420 * jit(), 0.3, 'triangle', 0.09, 0, 170);
    this._noise(0.22, 'lowpass', 1200, 240, 0.9, 0.09);
  }

  retry() {
    if (!this._ready()) return;
    this._tone(523.25 * jit(), 0.12, 'sine', 0.075, 0);
    this._tone(783.99 * jit(), 0.2, 'sine', 0.075, 0.06);
  }

  // Перемена примера: кисть «шуршит» по бумаге и тихо меняет тон
  morph() {
    if (!this._ready()) return;
    this._noise(0.2, 'bandpass', 1800, 600, 1.4, 0.1);
    this._tone(330 * jit(), 0.16, 'sine', 0.07, 0.04, 262);
  }

  kappaCrack() {
    if (!this._ready()) return;
    this._noise(0.05, 'highpass', 4000, 2500, 1.2, 0.15);
    this._tone(220 * jit(), 0.22, 'sine', 0.18, 0, 90);
    this._tone(500 * jit(), 0.09, 'sine', 0.06, 0.04, 900);
    this._tone(700 * jit(), 0.07, 'sine', 0.04, 0.09, 1200);
  }

  tenguCaw() {
    if (!this._ready()) return;
    this._noise(0.2, 'bandpass', 900, 500, 3.5, 0.13);
    this._tone(620 * jit(), 0.18, 'sawtooth', 0.04, 0, 380);
    this._noise(0.22, 'bandpass', 760, 340, 3.5, 0.11, 0.22);
    this._tone(540 * jit(), 0.22, 'sawtooth', 0.035, 0.22, 300);
  }

  yureiWhisper() {
    if (!this._ready()) return;
    this._noise(0.9, 'bandpass', 900, 2600, 2.5, 0.05);
    this._tone(330 * jit(), 0.9, 'sine', 0.03, 0.05, 294);
  }

  // Ясность: звон и восходящий перелив
  sageChime() {
    if (!this._ready()) return;
    const seq = [587.33, 880.0, 1174.66];
    seq.forEach((f, i) => this._tone(f * jit(), 0.6, 'sine', 0.085, i * 0.08));
    this._noise(0.25, 'highpass', 3000, 7000, 1.0, 0.03, 0.02);
  }

  clarityOff() {
    if (!this._ready()) return;
    this._tone(880 * jit(), 0.4, 'sine', 0.05, 0, 440);
  }

  bossCrack() {
    if (!this._ready()) return;
    this._tone(110 * jit(), 0.32, 'sine', 0.28, 0, 38);
    this._noise(0.18, 'bandpass', 1800, 360, 1.8, 0.22);
    this._tone(440 * jit(), 0.3, 'sawtooth', 0.06, 0.02, 293);
    this._tone(622.25 * jit(), 0.36, 'triangle', 0.11, 0.06);
  }

  bossKill() {
    if (!this._ready()) return;
    this._tone(96, 0.65, 'sine', 0.3, 0, 34);
    this._noise(0.28, 'lowpass', 1600, 180, 0.9, 0.2);
    this._tone(293.66, 0.7, 'triangle', 0.14, 0.03);
    this._tone(440.0, 0.75, 'sine', 0.12, 0.08);
    this._tone(587.33, 0.9, 'sine', 0.11, 0.14);
    this._tone(880.0, 0.85, 'sine', 0.08, 0.2);
  }

  wrong() {
    if (!this._ready()) return;
    this._tone(155, 0.22, 'sawtooth', 0.09, 0, 92);
    this._tone(142, 0.25, 'triangle', 0.14, 0.02, 74);
    this._noise(0.09, 'lowpass', 600, 180, 1.0, 0.12);
  }

  miss() {
    if (!this._ready()) return;
    this._noise(0.1, 'bandpass', 620 * jit(), 260, 1.6, 0.06);
  }

  focusStart() {
    if (!this._ready()) return;
    this._tone(180, 0.45, 'sine', 0.16, 0, 68);
    this._tone(587.33, 0.4, 'sine', 0.07, 0.03, 440);
  }

  focusEnd() {
    if (!this._ready()) return;
    this._tone(220, 0.22, 'sine', 0.06, 0, 392);
  }

  waveUp() {
    if (!this._ready()) return;
    this._tone(392.0 * jit(), 0.24, 'triangle', 0.1, 0);
    this._tone(587.33 * jit(), 0.36, 'sine', 0.1, 0.1);
  }

  victory() {
    if (!this._ready()) return;
    const seq = [293.66, 392.0, 440.0, 587.33, 783.99];
    seq.forEach((f, i) => {
      this._tone(f, 0.52, i === seq.length - 1 ? 'sine' : 'triangle', 0.11, i * 0.085);
    });
    this._tone(146.83, 0.9, 'sine', 0.18, 0.32, 140);
  }

  defeat() {
    if (!this._ready()) return;
    this._tone(196, 0.85, 'sine', 0.2, 0, 92);
    this._tone(293.66, 0.75, 'triangle', 0.09, 0.05, 220);
    this._noise(0.28, 'lowpass', 520, 110, 1.0, 0.12, 0.02);
  }
}
