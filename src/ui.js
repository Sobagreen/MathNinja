import { GAME_CONFIG } from './constants.js';
import { evalCraftOp } from './math.js';

const nf = (n) => Math.round(n).toLocaleString('ru-RU');

function formatTime(ms) {
  const sec = Math.max(0, Math.floor(ms / 1000));
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

export class GameUI {
  constructor(handlers) {
    this.h = handlers;

    // Основные контейнеры
    this.hud = document.getElementById('hud');
    this.menuOverlay = document.getElementById('menuOverlay');
    this.pauseOverlay = document.getElementById('pauseOverlay');
    this.resultOverlay = document.getElementById('resultOverlay');
    this.waveBanner = document.getElementById('waveBanner');

    // HUD
    this.scoreVal = document.getElementById('scoreVal');
    this.progressLabel = document.getElementById('progressLabel');
    this.progressVal = document.getElementById('progressVal');
    this.progressFill = document.getElementById('progressFill');
    this.waveVal = document.getElementById('waveVal');
    this.comboChip = document.getElementById('comboChip');
    this.comboVal = document.getElementById('comboVal');
    this.livesBox = document.getElementById('livesBox');
    this.focusBtn = document.getElementById('focusBtn');
    this.focusFill = document.getElementById('focusFill');
    this.focusText = document.getElementById('focusText');

    this.btnMute = document.getElementById('btnMute');
    this.btnPause = document.getElementById('btnPause');
    this.btnRestart = document.getElementById('btnRestart');

    // Трей сюрикенов (пул из 8 переиспользуемых DOM-узлов)
    this.trayEl = document.getElementById('tray');
    this.traySlots = [];
    this._initTrayPool();

    // Кузница
    this.craftPanel = document.getElementById('craftPanel');
    this.craftDigits = [
      document.getElementById('craftD0'),
      document.getElementById('craftD1'),
      document.getElementById('craftD2'),
    ];
    this.craftOps = [document.getElementById('craftOp0'), document.getElementById('craftOp1')];
    this.craftBar = document.getElementById('craftBar');
    this.craftHint = document.getElementById('craftHint');
    this.craftPreview = document.getElementById('craftPreview');

    // Меню
    this.modeBtns = Array.from(document.querySelectorAll('[data-mode]'));
    this.diffBtns = Array.from(document.querySelectorAll('[data-diff]'));
    this.segs = Array.from(document.querySelectorAll('.seg'));
    this.btnStart = document.getElementById('btnStart');
    this.btnHelpToggle = document.getElementById('btnHelpToggle');
    this.helpDrawer = document.getElementById('helpDrawer');
    this.recScore = document.getElementById('recScore');
    this.recCombo = document.getElementById('recCombo');
    this.recCleared = document.getElementById('recCleared');

    // Пауза
    this.btnResume = document.getElementById('btnResume');
    this.btnPauseRestart = document.getElementById('btnPauseRestart');
    this.btnPauseMenu = document.getElementById('btnPauseMenu');
    this.btnToggleQuality = document.getElementById('btnToggleQuality');
    this.btnPauseMute = document.getElementById('btnPauseMute');

    // Итоги
    this.resultSeal = document.getElementById('resultSeal');
    this.resultTitle = document.getElementById('resultTitle');
    this.resultSub = document.getElementById('resultSub');
    this.resultBadge = document.getElementById('resultBadge');
    this.resScore = document.getElementById('resScore');
    this.resAcc = document.getElementById('resAcc');
    this.resCombo = document.getElementById('resCombo');
    this.resTime = document.getElementById('resTime');
    this.resForged = document.getElementById('resForged');
    this.resBest = document.getElementById('resBest');
    this.btnPlayAgain = document.getElementById('btnPlayAgain');
    this.btnResultMenu = document.getElementById('btnResultMenu');

    this.cache = {
      phase: '',
      wave: -1,
      combo: -1,
      progressKey: '',
      livesKey: '',
      focusKey: '',
      muted: null,
      hq: null,
      modeId: '',
      diffId: '',
      recKey: '',
      craftKey: '',
      craftBarPct: -1,
      craftHintText: '',
    };

    // Счёт плавно «догоняет» значение
    this.scoreShown = 0;
    this.scoreTarget = 0;
    this.scoreRaf = 0;
    this.bannerTimer = 0;
    this.bannerHideTimer = 0;

    this._bindEvents();
    this._armSegments();
  }

  _initTrayPool() {
    this.trayEl.innerHTML = '';
    for (let i = 0; i < GAME_CONFIG.trayCapacity; i++) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'shuriken-slot is-empty';
      btn.setAttribute('role', 'option');
      btn.setAttribute('aria-selected', 'false');
      btn.innerHTML =
        `<svg class="shuriken-svg" viewBox="0 0 64 64" aria-hidden="true">` +
        `<path class="blade-light" d="M32 3 L38 25 L61 32 L38 39 L32 61 L26 39 L3 32 L26 25 Z"/>` +
        `<path class="blade-shade" d="M32 3 L32 32 L38 25 Z M61 32 L32 32 L38 39 Z M32 61 L32 32 L26 39 Z M3 32 L32 32 L26 25 Z"/>` +
        `<circle class="hub" cx="32" cy="32" r="13"/>` +
        `</svg>` +
        `<span class="shuriken-val"></span>` +
        `<kbd class="shuriken-key" aria-hidden="true">${i + 1}</kbd>`;
      btn.dataset.slotIndex = String(i);
      btn.addEventListener('click', () => {
        const id = Number(btn.dataset.sid || 0);
        if (id) this.h.onSelectShuriken(id);
      });
      btn.addEventListener('contextmenu', (e) => {
        e.preventDefault();
        const id = Number(btn.dataset.sid || 0);
        if (id) this.h.onDiscardShuriken(id);
      });
      this.trayEl.appendChild(btn);
      this.traySlots.push({
        el: btn,
        valEl: btn.querySelector('.shuriken-val'),
        lastKey: '',
        lastId: 0,
        enterTimer: 0,
      });
    }
  }

  _bindEvents() {
    this.modeBtns.forEach((btn) => {
      btn.addEventListener('click', () => this.h.onSelectMode(btn.dataset.mode));
    });
    this.diffBtns.forEach((btn) => {
      btn.addEventListener('click', () => this.h.onSelectDiff(btn.dataset.diff));
    });
    this.btnStart.addEventListener('click', () => this.h.onStart());
    this.btnHelpToggle.addEventListener('click', () => {
      const open = this.helpDrawer.classList.toggle('is-open');
      this.btnHelpToggle.setAttribute('aria-expanded', String(open));
      this.h.onUiClick();
    });

    this.btnMute.addEventListener('click', () => this.h.onToggleMute());
    this.btnPauseMute.addEventListener('click', () => this.h.onToggleMute());
    this.btnPause.addEventListener('click', () => this.h.onTogglePause());
    this.btnRestart.addEventListener('click', () => this.h.onRestart());
    this.focusBtn.addEventListener('click', () => this.h.onActivateFocus());

    this.btnResume.addEventListener('click', () => this.h.onTogglePause());
    this.btnPauseRestart.addEventListener('click', () => this.h.onRestart());
    this.btnPauseMenu.addEventListener('click', () => this.h.onToMenu());
    this.btnToggleQuality.addEventListener('click', () => this.h.onToggleQuality());

    this.btnPlayAgain.addEventListener('click', () => this.h.onRestart());
    this.btnResultMenu.addEventListener('click', () => this.h.onToMenu());

    this.craftDigits.forEach((el, idx) => {
      el.addEventListener('click', () => this.h.onCraftDigit(idx));
    });
    this.craftOps.forEach((el, idx) => {
      el.addEventListener('click', () => this.h.onCraftOp(idx));
    });

    // Мышиный клик не должен оставлять фокус на кнопке: иначе пробел
    // одновременно жмёт кнопку и бросает сюрикен. Клавиатурный фокус сохраняем.
    document.querySelectorAll('button').forEach((b) => {
      b.addEventListener('click', (e) => {
        if (e.detail > 0) b.blur();
      });
    });
  }

  // Сдвигающийся индикатор выбора в сегментах и режимах
  _armSegments() {
    const place = (seg, instant) => {
      const thumb = seg.querySelector('.seg-thumb');
      const active = seg.querySelector('.is-active');
      if (!thumb || !active) return;
      if (instant) thumb.style.transition = 'none';
      thumb.style.width = `${active.offsetWidth}px`;
      thumb.style.height = `${active.offsetHeight}px`;
      thumb.style.transform = `translate(${active.offsetLeft}px, ${active.offsetTop}px)`;
      if (instant) {
        void thumb.offsetWidth;
        thumb.style.transition = '';
      }
    };
    this._placeSegs = (instant = false) => this.segs.forEach((s) => place(s, instant));
    const first = () => {
      this._placeSegs(true);
      this.segs.forEach((s) => s.classList.add('is-ready'));
    };
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(first);
    requestAnimationFrame(first);
    window.addEventListener('resize', () => this._placeSegs(true));
  }

  showWaveBanner(text) {
    if (!this.waveBanner) return;
    this.waveBanner.textContent = text;
    this.waveBanner.classList.remove('is-visible');
    void this.waveBanner.offsetWidth; // перезапуск анимации
    this.waveBanner.classList.add('is-visible');
    clearTimeout(this.bannerTimer);
    this.bannerTimer = setTimeout(() => {
      this.waveBanner.classList.remove('is-visible');
    }, 1800);
  }

  showResult(data) {
    this.resultOverlay.classList.toggle('is-victory', data.victory);
    this.resultSeal.textContent = data.grade;
    this.resultSeal.dataset.grade = data.grade;
    this.resultTitle.textContent = data.victory ? 'Клинок свободен' : 'Оборона прорвана';
    this.resultSub.textContent = `${data.modeTitle} · ${data.diffTitle}`;
    this.resultBadge.hidden = !data.isNewBestScore;
    this.resScore.textContent = nf(data.score);
    this.resAcc.textContent = `${data.accuracy}%`;
    this.resCombo.textContent = `×${Math.max(1, data.maxCombo)}`;
    this.resTime.textContent = formatTime(data.timeMs);
    this.resForged.textContent = String(data.forged);
    this.resBest.textContent = nf(data.bestScore);
    this.resultOverlay.classList.add('is-open');
  }

  _setScore(value, instant = false) {
    this.scoreTarget = value;
    if (instant || value < this.scoreShown) {
      this.scoreShown = value;
      this.scoreVal.textContent = nf(value);
      return;
    }
    if (!this.scoreRaf) this.scoreRaf = requestAnimationFrame(() => this._scoreStep());
  }

  _scoreStep() {
    this.scoreRaf = 0;
    const d = this.scoreTarget - this.scoreShown;
    this.scoreShown = Math.abs(d) < 0.5 ? this.scoreTarget : this.scoreShown + d * 0.22;
    this.scoreVal.textContent = nf(this.scoreShown);
    if (this.scoreShown !== this.scoreTarget) {
      this.scoreRaf = requestAnimationFrame(() => this._scoreStep());
    }
  }

  _renderLives(s) {
    const key = `${s.wrong}|${s.maxLives}`;
    if (this.cache.livesKey === key) return;
    const prevWrong = Number(this.cache.livesKey.split('|')[0]) || 0;
    this.cache.livesKey = key;

    if (s.maxLives === Infinity) {
      this.livesBox.innerHTML = '<span class="zen-mark" aria-label="без жизней">∞</span>';
      return;
    }
    if (this.livesBox.children.length !== s.maxLives) {
      let html = '';
      for (let i = 0; i < s.maxLives; i++) html += '<span class="life"></span>';
      this.livesBox.innerHTML = html;
    }
    const left = Math.max(0, s.maxLives - s.wrong);
    const dots = this.livesBox.children;
    for (let i = 0; i < dots.length; i++) {
      const alive = i < left;
      dots[i].classList.toggle('is-alive', alive);
    }
    if (s.wrong > prevWrong && left >= 0 && dots[left]) {
      const lost = dots[left];
      lost.classList.remove('is-hit');
      void lost.offsetWidth;
      lost.classList.add('is-hit');
    }
  }

  _paintShuriken(slot, item, i) {
    const key = `${item.id}|${item.value}|${item.selected ? 1 : 0}|${item.crafted ? 1 : 0}|${item.retryFlash ? 1 : 0}`;
    if (slot.lastKey === key) return;
    const isNew = slot.lastId !== item.id;
    slot.lastKey = key;
    slot.lastId = item.id;
    slot.el.dataset.sid = String(item.id);
    slot.el.disabled = false;
    slot.el.className =
      'shuriken-slot' +
      (item.selected ? ' is-selected' : '') +
      (item.crafted ? ' is-crafted' : '') +
      (item.retryFlash ? ' is-retry' : '');
    if (isNew) {
      slot.el.classList.add('is-enter');
      clearTimeout(slot.enterTimer);
      slot.enterTimer = setTimeout(() => slot.el.classList.remove('is-enter'), 520);
    }
    slot.el.setAttribute('aria-selected', String(item.selected));
    slot.el.setAttribute('aria-label', `Сюрикен ${item.value}${item.crafted ? ' (кованый)' : ''}`);
    slot.valEl.textContent = String(item.value);
  }

  update(s) {
    const c = this.cache;

    // Фаза и видимость экранов
    if (c.phase !== s.phase) {
      c.phase = s.phase;
      document.body.dataset.phase = s.phase;
      this.menuOverlay.classList.toggle('is-open', s.phase === 'menu');
      this.pauseOverlay.classList.toggle('is-open', s.phase === 'paused');
      if (s.phase !== 'over') this.resultOverlay.classList.remove('is-open');
      this.hud.classList.toggle('is-hidden', s.phase === 'menu');
      this.btnPause.setAttribute('aria-pressed', String(s.phase === 'paused'));
      if (s.phase === 'menu') requestAnimationFrame(() => this._placeSegs());
    }

    // Меню: выбранные режим/сложность и рекорды
    if (c.modeId !== s.modeId) {
      c.modeId = s.modeId;
      this.modeBtns.forEach((b) => {
        const active = b.dataset.mode === s.modeId;
        b.classList.toggle('is-active', active);
        b.setAttribute('aria-pressed', String(active));
      });
      this._placeSegs();
    }
    if (c.diffId !== s.diffId) {
      c.diffId = s.diffId;
      this.diffBtns.forEach((b) => {
        const active = b.dataset.diff === s.diffId;
        b.classList.toggle('is-active', active);
        b.setAttribute('aria-pressed', String(active));
      });
      this._placeSegs();
    }
    const modeBest = s.records.bestByMode[s.modeId] || 0;
    const recKey = `${s.modeId}|${modeBest}|${s.records.bestCombo}|${s.records.classicCleared}`;
    if (c.recKey !== recKey) {
      c.recKey = recKey;
      this.recScore.textContent = nf(modeBest);
      this.recCombo.textContent = `×${Math.max(1, s.records.bestCombo)}`;
      this.recCleared.textContent = String(s.records.classicCleared);
    }

    // Звук и качество
    if (c.muted !== s.muted) {
      c.muted = s.muted;
      const label = s.muted ? 'Звук выкл' : 'Звук вкл';
      this.btnMute.classList.toggle('is-muted', s.muted);
      this.btnMute.setAttribute('aria-label', label);
      this.btnMute.setAttribute('title', `${label} (M)`);
      this.btnPauseMute.textContent = s.muted ? 'Звук: выкл' : 'Звук: вкл';
    }
    if (c.hq !== s.highQuality) {
      c.hq = s.highQuality;
      this.btnToggleQuality.textContent = s.highQuality ? 'Графика: высокая' : 'Графика: лёгкая';
    }

    // Счёт
    this._setScore(s.score, s.phase === 'menu' || s.score === 0);

    // Прогресс
    const progressKey = `${s.correct}|${s.goal}`;
    if (c.progressKey !== progressKey) {
      c.progressKey = progressKey;
      if (s.goal === Infinity) {
        this.progressLabel.textContent = 'Сражено';
        this.progressVal.textContent = String(s.correct);
        this.progressFill.style.width = `${Math.min(100, (s.correct % 10) * 10)}%`;
      } else {
        this.progressLabel.textContent = 'Цель';
        this.progressVal.textContent = `${s.correct}/${s.goal}`;
        this.progressFill.style.width = `${Math.min(100, Math.round((s.correct / s.goal) * 100))}%`;
      }
    }

    // Волна
    if (c.wave !== s.wave) {
      c.wave = s.wave;
      this.waveVal.textContent = String(s.wave);
    }

    // Комбо
    if (c.combo !== s.combo) {
      c.combo = s.combo;
      this.comboChip.classList.toggle('is-visible', s.combo >= 2);
      this.comboChip.classList.toggle('is-hot', s.combo >= 5);
      this.comboVal.textContent = `×${s.combo}`;
      if (s.combo >= 2) {
        this.comboChip.classList.remove('pop');
        void this.comboChip.offsetWidth;
        this.comboChip.classList.add('pop');
      }
    }

    // Жизни
    this._renderLives(s);

    // Фокус
    const focusKey = `${s.focusActive ? 2 : s.focusReady ? 1 : 0}|${Math.round(s.focusPct * 100)}|${s.focusCharge}`;
    if (c.focusKey !== focusKey) {
      c.focusKey = focusKey;
      this.focusBtn.classList.toggle('is-ready', s.focusReady);
      this.focusBtn.classList.toggle('is-active', s.focusActive);
      this.focusBtn.disabled = !s.focusReady && !s.focusActive;
      this.focusFill.style.transform = `scaleX(${Math.max(0, Math.min(1, s.focusPct)).toFixed(3)})`;
      this.focusText.textContent = s.focusActive
        ? 'Фокус…'
        : s.focusReady
          ? 'Фокус · Shift'
          : `Фокус ${s.focusCharge}/${s.focusNeeded}`;
    }

    // Трей сюрикенов
    for (let i = 0; i < this.traySlots.length; i++) {
      const slot = this.traySlots[i];
      const item = s.shurikens[i];
      if (!item) {
        if (slot.lastKey !== 'empty') {
          slot.lastKey = 'empty';
          slot.lastId = 0;
          slot.el.dataset.sid = '';
          slot.el.className = 'shuriken-slot is-empty';
          slot.el.setAttribute('aria-selected', 'false');
          slot.el.disabled = true;
          slot.valEl.textContent = '';
        }
        continue;
      }
      this._paintShuriken(slot, item, i);
    }

    // Кузница
    const cr = s.craft;
    const craftKey = `${cr.state}|${cr.digits.join(',')}|${cr.ops.join(',')}|${cr.selFirst}|${cr.selOp}|${cr.resetPulse ? 1 : 0}`;
    if (c.craftKey !== craftKey) {
      c.craftKey = craftKey;
      this.craftPanel.classList.toggle('is-ready', cr.state === 'offer');
      this.craftPanel.classList.toggle('is-building', cr.state === 'building');
      this.craftPanel.classList.toggle('is-cooldown', cr.state === 'cooldown');
      this.craftPanel.classList.toggle('is-reset', cr.resetPulse);

      const keys = ['Q', 'W', 'E'];
      this.craftDigits.forEach((el, i) => {
        const valEl = el.querySelector('.chip-val');
        valEl.textContent = cr.state === 'cooldown' ? '·' : String(cr.digits[i]);
        el.disabled = cr.state === 'cooldown';
        el.classList.toggle('is-selected', cr.state === 'building' && cr.selFirst === i);

        const prevEl = el.querySelector('.chip-res');
        if (cr.state === 'building' && cr.selFirst === i) {
          prevEl.textContent = 'отмена';
          el.classList.remove('is-target');
        } else if (cr.state === 'building' && cr.selFirst !== -1 && cr.selOp !== -1 && i !== cr.selFirst) {
          const r = evalCraftOp(cr.digits[cr.selFirst], cr.ops[cr.selOp], cr.digits[i]);
          const clamped = Math.max(-GAME_CONFIG.forgeCap, Math.min(GAME_CONFIG.forgeCap, r));
          prevEl.textContent = `= ${clamped}`;
          el.classList.add('is-target');
        } else {
          prevEl.textContent = keys[i];
          el.classList.remove('is-target');
        }
      });

      this.craftOps.forEach((el, i) => {
        const valEl = el.querySelector('.chip-val');
        valEl.textContent = cr.state === 'cooldown' ? (i === 0 ? '+' : '×') : cr.ops[i];
        el.disabled = !(cr.state === 'building' && cr.selFirst !== -1);
        el.classList.toggle('is-selected', cr.state === 'building' && cr.selOp === i);
      });

      if (cr.state === 'building' && cr.selFirst !== -1) {
        const a = cr.digits[cr.selFirst];
        const op = cr.selOp !== -1 ? cr.ops[cr.selOp] : '?';
        this.craftPreview.textContent = `${a} ${op} ?`;
        this.craftPreview.classList.add('is-active');
      } else if (cr.state === 'offer') {
        this.craftPreview.textContent = 'цифра → знак → цифра';
        this.craftPreview.classList.remove('is-active');
      } else {
        this.craftPreview.textContent = 'перековка…';
        this.craftPreview.classList.remove('is-active');
      }
    }

    if (c.craftBarPct !== cr.pct) {
      c.craftBarPct = cr.pct;
      this.craftBar.style.transform = `scaleX(${Math.max(0, Math.min(100, cr.pct)) / 100})`;
    }

    const hintText =
      cr.state === 'cooldown'
        ? `Новая партия · ${cr.remainSec} с`
        : cr.state === 'offer'
          ? 'Готово · выбери цифру (Q / W / E)'
          : cr.selOp === -1
            ? `Знак (A / S) · ${cr.remainSec} с`
            : `Вторая цифра · ${cr.remainSec} с`;
    if (c.craftHintText !== hintText) {
      c.craftHintText = hintText;
      this.craftHint.textContent = hintText;
    }
  }
}
