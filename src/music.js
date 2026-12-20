// Процедурная музыка: три дорожки по минуте играют в случайном порядке, Сёгун — отдельная тема.
// Ноты строятся кодом (без аудиофайлов). Генерация — чистые функции, их можно проверить в Node.

export const TRACKS = {
  dawn: {
    id: 'dawn',
    title: 'Утренний сад',
    bpm: 80, // 80 ударов = 60 секунд
    root: 146.83, // D3
    scale: [0, 1, 5, 7, 10], // Ин-Сэн
    prog: [0, 3, 4, 0, 2],
    lead: 'flute',
    pattern: 'soft',
    seed: 11,
  },
  night: {
    id: 'night',
    title: 'Ночной дозор',
    bpm: 96,
    root: 164.81, // E3
    scale: [0, 2, 3, 7, 8], // Хирадзоси
    prog: [0, 4, 3, 4],
    lead: 'pluck',
    pattern: 'pluck',
    seed: 23,
  },
  temple: {
    id: 'temple',
    title: 'Дождь над храмом',
    bpm: 72,
    root: 196.0, // G3
    scale: [0, 1, 5, 7, 10],
    prog: [0, 4, 3],
    lead: 'bell',
    pattern: 'bell',
    seed: 37,
  },
  boss: {
    id: 'boss',
    title: 'Сёгун',
    bpm: 120,
    root: 73.42, // D2
    scale: [0, 1, 5, 6, 10], // Ивато — мрачная тональность
    prog: [0, 1, 0, 4, 0],
    lead: 'koto',
    pattern: 'war',
    seed: 51,
    boss: true,
  },
};

export const PLAYLIST = ['dawn', 'night', 'temple'];

export function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const pick = (rng, arr) => arr[Math.floor(rng() * arr.length)];

function freqAt(tr, deg) {
  const n = tr.scale.length;
  const oct = Math.floor(deg / n);
  const idx = deg - oct * n;
  return tr.root * Math.pow(2, (tr.scale[idx] + oct * 12) / 12);
}

// Аккорд блока из 8 ударов: корневая степень прогрессии
const chordDegAt = (tr, beat) => tr.prog[Math.floor(beat / 8) % tr.prog.length];

// Ближайший тон аккорда (c, c+2, c+4) к текущей степени
function snapToChord(tr, deg, c) {
  const n = tr.scale.length;
  let best = deg;
  let bestD = Infinity;
  for (const base of [c, c + 2, c + 4]) {
    for (let k = -2; k <= 2; k++) {
      const cand = base + k * n;
      const d = Math.abs(cand - deg);
      if (d < bestD) {
        bestD = d;
        best = cand;
      }
    }
  }
  return best;
}

/**
 * Строит все события дорожки на 60 секунд. t и dur — в секундах.
 * kind: pad | bass | lead | kick | taiko | rim | hat | bell | stab | riser | drone
 */
export function buildTrackEvents(tr) {
  const rng = mulberry32(tr.seed);
  const beat = 60 / tr.bpm;
  const totalBeats = tr.bpm; // ровно минута
  const n = tr.scale.length;
  const ev = [];
  const push = (b, kind, f, durBeats, vel) => {
    ev.push({ t: b * beat, kind, f, dur: durBeats * beat, vel });
  };

  // 1. Аккорды: подушка (pad) или дрон для Сёгуна
  for (let b = 0; b < totalBeats; b += 8) {
    const c = chordDegAt(tr, b);
    if (tr.boss) {
      push(b, 'drone', freqAt(tr, c - n), 8, 0.09);
    } else {
      push(b, 'pad', freqAt(tr, c), 8, 0.075);
      push(b, 'pad', freqAt(tr, c + 4), 8, 0.05);
    }
  }

  // 2. Ритм и бас по шаблону дорожки
  if (tr.pattern === 'soft') {
    for (let b = 0; b < totalBeats; b += 2) {
      if (b % 4 === 0) push(b, 'kick', 0, 0.3, 0.16);
      else push(b, 'rim', 0, 0.05, 0.05);
    }
    for (let b = 0; b < totalBeats; b += 8) {
      const c = chordDegAt(tr, b);
      push(b, 'bass', freqAt(tr, c - n), 3.5, 0.12);
      push(b + 4, 'bass', freqAt(tr, c - n + 4), 3.5, 0.1);
    }
  } else if (tr.pattern === 'pluck') {
    for (let b = 0; b < totalBeats; b += 2) {
      push(b, 'kick', 0, 0.3, 0.2);
    }
    for (let b = 0; b < totalBeats; b += 0.5) {
      push(b, 'hat', 0, 0.04, 0.022);
    }
  } else if (tr.pattern === 'war') {
    const taikoAt = [0, 1.5, 2.5, 3.25];
    for (let bar = 0; bar < totalBeats; bar += 4) {
      for (const off of taikoAt) {
        const strong = off === 0;
        push(bar + off, 'taiko', 0, 0.35, strong ? 0.5 : 0.3);
      }
      push(bar, 'kick', 0, 0.3, 0.34);
      push(bar + 2, 'kick', 0, 0.3, 0.28);
    }
    const ostinato = [0, 0, 2, 0, 0, 4, 0, 2];
    for (let b = 0; b < totalBeats; b += 4) {
      const c = chordDegAt(tr, b);
      ostinato.forEach((step, i) => {
        push(b + i * 0.5, 'bass', freqAt(tr, c - n + step), 0.45, 0.085);
      });
      push(b + 2.5, 'stab', freqAt(tr, snapToChord(tr, c + 2, c)), 1.2, 0.12);
    }
    for (let b = 12; b < totalBeats; b += 16) {
      push(b, 'riser', 0, 4, 0.1);
    }
  } else if (tr.pattern === 'bell') {
    for (let b = 0; b < totalBeats; b += 2) {
      if (rng() < 0.12) continue;
      push(b, 'kick', 0, 0.25, 0.1);
    }
  }

  // 3. Голос: мелодия (flute / bell), арпеджио (pluck) или коту-акценты (koto)
  if (tr.lead === 'pluck') {
    const cyc = [0, 2, 4, 2];
    for (let k = 0; k * 0.5 < totalBeats; k++) {
      const b = k * 0.5;
      const c = chordDegAt(tr, b);
      if (rng() < 0.08) continue;
      const deg = c + cyc[k % 4] + (Math.floor(k / 4) % 2 ? n : 0);
      push(b, 'lead', freqAt(tr, deg), 0.45, 0.07 + rng() * 0.03);
    }
  } else if (tr.lead !== 'koto') {
    // Коту-акценты уже добавлены как 'stab' в шаблоне war
    // Мелодия с мотивами: 8 ударов = 2 такта, мотив повторяется и варьируется
    const RHY = [
      [1, 1, 1, 1],
      [0.5, 0.5, 1, 1, 1],
      [1.5, 0.5, 1, 1],
      [1, 0.5, 0.5, 1, 1],
      [2, 1, 1],
      [1, 1, 2],
    ];
    let deg = n + 2;
    let motif = null;
    for (let sec = 0; sec < totalBeats; sec += 8) {
      const reuse = motif && rng() < 0.55;
      if (!reuse) {
        const rhy = pick(rng, RHY);
        motif = rhy.map((d) => ({ step: pick(rng, [-2, -1, -1, 0, 1, 1, 2, 3]), dur: d }));
      }
      let b = sec;
      let i = 0;
      while (b < sec + 8 && b < totalBeats) {
        const note = motif[i % motif.length];
        i++;
        const step = reuse && rng() < 0.25 ? note.step + (rng() < 0.5 ? -1 : 1) : note.step;
        deg = Math.max(n - 2, Math.min(2 * n + 3, deg + step));
        const d = Math.min(note.dur, sec + 8 - b, totalBeats - b);
        if (Math.floor(b) % 2 === 0) deg = snapToChord(tr, deg, chordDegAt(tr, b));
        if (rng() > 0.1) {
          push(b, 'lead', freqAt(tr, deg), d * 0.92, 0.13 + rng() * 0.03);
        }
        b += note.dur;
      }
    }
  }

  // 4. Колокола храма (temple): редкие, но тёплые
  if (tr.lead === 'bell') {
    for (let b = 0; b < totalBeats; b += 2) {
      if (rng() < 0.45) {
        const c = chordDegAt(tr, b);
        const deg = pick(rng, [c, c + 2, c + 4]) + n;
        push(b, 'bell', freqAt(tr, deg), 6, 0.09);
      }
    }
  }

  ev.sort((a, c) => a.t - c.t);
  return { track: tr.id, lengthSec: totalBeats * beat, events: ev };
}

// ---------------------------------------------------------------------------
// Проигрыватель (Web Audio). Планировщик опережает время на ~0.4 с, поэтому
// темп не плывёт даже при подвисании кадров.
// ---------------------------------------------------------------------------
const TRACK_CACHE = new Map();
function eventsFor(id) {
  if (!TRACK_CACHE.has(id)) TRACK_CACHE.set(id, buildTrackEvents(TRACKS[id]));
  return TRACK_CACHE.get(id);
}

function shuffled(arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export class MusicPlayer {
  constructor(ctx, destination) {
    this.ctx = ctx;
    this.bus = ctx.createGain();
    this.bus.gain.value = 0.5;
    this.bus.connect(destination);
    this.noise = this._makeNoise();
    this.players = [];
    this.queue = [];
    this.lastPlaylistId = null;
    this.current = null;
    this.bossOn = false;
    this.running = false;
    this.timer = 0;
  }

  _makeNoise() {
    const sr = this.ctx.sampleRate;
    const len = Math.floor(sr * 1.0);
    const buf = this.ctx.createBuffer(1, len, sr);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    return buf;
  }

  start() {
    if (this.running || !this.ctx) return;
    this.running = true;
    const t0 = this.ctx.currentTime + 0.15;
    this.current = this._spawn(this._nextPlaylistId(), t0, 'playlist', 1.2);
    this.timer = setInterval(() => this._pump(), 50);
  }

  setDuck(on) {
    const now = this.ctx.currentTime;
    this.bus.gain.cancelScheduledValues(now);
    this.bus.gain.setTargetAtTime(on ? 0.22 : 0.5, now, 0.2);
  }

  setBoss(on) {
    if (!this.running || on === this.bossOn) return;
    this.bossOn = on;
    const now = this.ctx.currentTime;
    if (on) {
      for (const p of this.players) if (p.role === 'playlist') this._fadeOut(p, now, 1.0);
      this._spawn('boss', now + 0.1, 'boss', 1.2);
    } else {
      for (const p of this.players) if (p.role === 'boss') this._fadeOut(p, now, 1.6);
      this.current = this._spawn(this._nextPlaylistId(), now + 0.5, 'playlist', 1.6);
    }
  }

  stop() {
    if (!this.running) return;
    this.running = false;
    clearInterval(this.timer);
    const now = this.ctx.currentTime;
    for (const p of this.players) this._fadeOut(p, now, 0.6);
    this.players = [];
  }

  _nextPlaylistId() {
    if (this.queue.length === 0) {
      this.queue = shuffled(PLAYLIST);
      if (this.queue[0] === this.lastPlaylistId) this.queue.reverse();
    }
    this.lastPlaylistId = this.queue.shift();
    return this.lastPlaylistId;
  }

  _spawn(id, start, role, fadeIn) {
    const { lengthSec, events } = eventsFor(id);
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(1, start + fadeIn);
    gain.connect(this.bus);
    const p = { id, role, start, len: lengthSec, events, cursor: 0, gain, fadingOut: false };
    this.players.push(p);
    return p;
  }

  _fadeOut(p, now, sec) {
    if (p.fadingOut) return;
    p.fadingOut = true;
    p.gain.gain.cancelScheduledValues(now);
    p.gain.gain.setValueAtTime(p.gain.gain.value || 1, now);
    p.gain.gain.exponentialRampToValueAtTime(0.0001, now + sec);
    p.endAt = now + sec + 0.1;
  }

  _pump() {
    const ctx = this.ctx;
    if (!ctx) return;
    const now = ctx.currentTime;
    const horizon = now + 0.4;

    for (const p of this.players) {
      while (p.cursor < p.events.length) {
        const e = p.events[p.cursor];
        const when = p.start + e.t;
        if (when >= horizon) break;
        p.cursor++;
        if (when + e.dur < now) continue; // уже прошло, не играем
        this._voice(p.gain, Math.max(now, when), e, p.id);
      }
    }

    // Бесшовное продолжение: следующая дорожка и цикл Сёгуна ставятся заранее
    const cur = this.current;
    if (cur && !this.bossOn && cur.role === 'playlist' && !cur.queued && cur.start + cur.len < horizon + 0.3) {
      cur.queued = true;
      this.current = this._spawn(this._nextPlaylistId(), cur.start + cur.len, 'playlist', 0.05);
    }
    const boss = this.players.find((p) => p.role === 'boss' && !p.fadingOut);
    if (boss && !boss.queued && boss.start + boss.len < horizon + 0.3) {
      boss.queued = true;
      this._spawn('boss', boss.start + boss.len, 'boss', 0.05);
    }

    // Убираем отыгравшие и затухшие дорожки
    this.players = this.players.filter((p) => {
      if (p.fadingOut) {
        if (now > (p.endAt || 0)) {
          try {
            p.gain.disconnect();
          } catch {
            // уже отключено
          }
          return false;
        }
        return true;
      }
      return !(p.start + p.len + 1 < now && p.cursor >= p.events.length);
    });
  }

  // ---- синтез голосов ----
  _tone(out, when, dur, { type = 'triangle', f, peak = 0.1, attack = 0.01, fEnd = null, lp = null, detune = 0 }) {
    const ctx = this.ctx;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(f, when);
    if (fEnd) osc.frequency.exponentialRampToValueAtTime(Math.max(20, fEnd), when + dur);
    if (detune) osc.detune.value = detune;
    let node = osc;
    if (lp) {
      const flt = ctx.createBiquadFilter();
      flt.type = 'lowpass';
      flt.frequency.value = lp;
      osc.connect(flt);
      node = flt;
    }
    node.connect(g);
    g.connect(out);
    g.gain.setValueAtTime(0.0001, when);
    g.gain.linearRampToValueAtTime(peak, when + Math.min(attack, dur * 0.4));
    g.gain.exponentialRampToValueAtTime(0.0001, when + dur);
    osc.start(when);
    osc.stop(when + dur + 0.05);
  }

  _noiseVoice(out, when, dur, { filter = 'bandpass', f0 = 1200, f1 = null, q = 1.2, peak = 0.05 }) {
    const ctx = this.ctx;
    const src = ctx.createBufferSource();
    src.buffer = this.noise;
    const flt = ctx.createBiquadFilter();
    flt.type = filter;
    flt.Q.value = q;
    flt.frequency.setValueAtTime(f0, when);
    if (f1) flt.frequency.exponentialRampToValueAtTime(f1, when + dur);
    const g = ctx.createGain();
    src.connect(flt);
    flt.connect(g);
    g.connect(out);
    g.gain.setValueAtTime(0.0001, when);
    g.gain.linearRampToValueAtTime(peak, when + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, when + dur);
    src.start(when, Math.random() * 0.5);
    src.stop(when + dur + 0.05);
  }

  _voice(out, when, e, trackId) {
    const v = e.vel;
    const tr = TRACKS[trackId];
    switch (e.kind) {
      case 'pad':
        this._tone(out, when, e.dur, { type: 'triangle', f: e.f, peak: v, attack: 0.5, lp: 900 });
        this._tone(out, when, e.dur, { type: 'sine', f: e.f * 1.002, peak: v * 0.45, attack: 0.7 });
        break;
      case 'drone':
        this._tone(out, when, e.dur, { type: 'sine', f: e.f, peak: v, attack: 1.4 });
        this._tone(out, when, e.dur, { type: 'triangle', f: e.f * 2.003, peak: v * 0.2, attack: 1.4, lp: 500 });
        break;
      case 'bass':
        this._tone(out, when, e.dur, { type: 'triangle', f: e.f, peak: v, attack: 0.02, lp: 520 });
        break;
      case 'lead':
        if (tr.lead === 'flute') {
          this._tone(out, when, e.dur, { type: 'sine', f: e.f, peak: v, attack: 0.06 });
          this._tone(out, when, e.dur, { type: 'triangle', f: e.f, peak: v * 0.35, attack: 0.09, detune: 6 });
        } else if (tr.lead === 'pluck') {
          this._tone(out, when, Math.min(e.dur * 1.6, 0.9), { type: 'triangle', f: e.f, peak: v, attack: 0.004, lp: 2400 });
        } else {
          this._tone(out, when, Math.min(e.dur, 1.0), { type: 'sawtooth', f: e.f, peak: v * 0.7, attack: 0.003, lp: 1700 });
        }
        break;
      case 'bell':
        this._tone(out, when, e.dur, { type: 'sine', f: e.f, peak: v, attack: 0.004 });
        this._tone(out, when, e.dur * 0.5, { type: 'sine', f: e.f * 2.76, peak: v * 0.22, attack: 0.004 });
        break;
      case 'stab':
        this._tone(out, when, e.dur, { type: 'sawtooth', f: e.f, peak: v, attack: 0.003, lp: 1800, fEnd: e.f * 0.8 });
        break;
      case 'kick':
        this._tone(out, when, 0.3, { type: 'sine', f: 120, fEnd: 42, peak: Math.min(0.5, v * 1.4), attack: 0.002 });
        break;
      case 'taiko':
        this._tone(out, when, 0.34, { type: 'sine', f: 160, fEnd: 58, peak: Math.min(0.5, v * 1.2), attack: 0.002 });
        this._noiseVoice(out, when, 0.12, { filter: 'bandpass', f0: 900, q: 1.2, peak: v * 0.5 });
        break;
      case 'rim':
        this._noiseVoice(out, when, 0.03, { filter: 'bandpass', f0: 2400, q: 3, peak: v });
        break;
      case 'hat':
        this._noiseVoice(out, when, 0.035, { filter: 'highpass', f0: 7000, q: 0.7, peak: v });
        break;
      case 'riser':
        this._noiseVoice(out, when, e.dur, {
          filter: 'bandpass',
          f0: 300,
          f1: 3200,
          q: 1.5,
          peak: v,
        });
        break;
      default:
        break;
    }
  }
}
