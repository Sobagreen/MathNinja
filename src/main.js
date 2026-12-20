import { SoundEngine } from './audio.js';
import { MathNinjaGame } from './game.js';
import { loadStore, saveStore } from './storage.js';
import { GameUI } from './ui.js';

const store = loadStore();
const sound = new SoundEngine(store.muted);
const canvas = document.getElementById('gameCanvas');

/** @type {MathNinjaGame} */
let game;
/** @type {GameUI} */
let ui;

const persist = () => saveStore(store);

ui = new GameUI({
  onSelectMode: (modeId) => {
    sound.uiClick();
    game.setMode(modeId);
  },
  onSelectDiff: (diffId) => {
    sound.uiClick();
    game.setDifficulty(diffId);
  },
  onStart: () => game.startRun(),
  onRestart: () => game.startRun(),
  onToMenu: () => {
    sound.uiClick();
    game.returnToMenu();
  },
  onTogglePause: () => game.togglePause(),
  onToggleMute: () => {
    sound.unlock();
    store.muted = !store.muted;
    sound.setMuted(store.muted);
    persist();
    game._emitUI(true);
  },
  onToggleQuality: () => {
    sound.uiClick();
    game.setHighQuality(!store.highQuality);
    game._emitUI(true);
  },
  onActivateFocus: () => game.activateFocus(),
  onSelectShuriken: (id) => game.selectShurikenById(id),
  onDiscardShuriken: (id) => game.discardShurikenById(id),
  onCraftDigit: (idx) => game.craftClickDigit(idx),
  onCraftOp: (idx) => game.craftClickOp(idx),
  onUiClick: () => sound.uiClick(),
});

game = new MathNinjaGame({
  canvas,
  sound,
  store,
  onSaveStore: persist,
  onStateChange: (snapshot) => ui.update(snapshot),
  onGameOver: (data) => ui.showResult(data),
  onWaveBanner: (text) => ui.showWaveBanner(text),
});

// Адаптивный ресайз с лёгким debounce через rAF
let resizeQueued = false;
window.addEventListener('resize', () => {
  if (resizeQueued) return;
  resizeQueued = true;
  requestAnimationFrame(() => {
    resizeQueued = false;
    game.resize();
  });
});

// Авто-пауза при сворачивании вкладки
document.addEventListener('visibilitychange', () => {
  if (document.hidden) game.pauseIfPlaying();
});

// Ввод с указателя (работает на мыши и тачскринах!)
canvas.addEventListener('pointermove', (e) => {
  const rect = canvas.getBoundingClientRect();
  game.setPointer(e.clientX - rect.left, e.clientY - rect.top);
});

canvas.addEventListener('pointerdown', (e) => {
  if (e.button !== 0 && e.pointerType === 'mouse') return;
  const rect = canvas.getBoundingClientRect();
  game.throwAt(e.clientX - rect.left, e.clientY - rect.top);
});

// Колёсико мыши переключает сюрикены в трее
window.addEventListener(
  'wheel',
  (e) => {
    if (game.phase !== 'playing') return;
    if (Math.abs(e.deltaY) < 4) return;
    game.cycleShuriken(e.deltaY > 0 ? 1 : -1);
  },
  { passive: true }
);

// Клавиатура без конфликтов клавиш
window.addEventListener('keydown', (e) => {
  if (e.repeat) return;
  const k = e.key.toLowerCase();

  // Глобальное отключение звука
  if (k === 'm') {
    sound.unlock();
    store.muted = !store.muted;
    sound.setMuted(store.muted);
    persist();
    game._emitUI(true);
    return;
  }

  // Старт из меню по Enter / Space
  if (game.phase === 'menu' && (e.key === 'Enter' || e.key === ' ')) {
    e.preventDefault();
    game.startRun();
    return;
  }

  // Пауза / отмена выбора в кузнице
  if (e.key === 'Escape') {
    if (game.phase === 'playing' && game.craftCancel()) return;
    if (game.phase === 'playing' || game.phase === 'paused') game.togglePause();
    return;
  }

  if (k === 'p') {
    if (game.phase === 'playing' || game.phase === 'paused') game.togglePause();
    return;
  }

  if (k === 'r' && (game.phase === 'playing' || game.phase === 'paused' || game.phase === 'over')) {
    game.startRun();
    return;
  }

  if (game.phase !== 'playing') return;

  // Выбор сюрикена по слотам 1..8 или стрелкам
  if (e.key >= '1' && e.key <= '8') {
    game.selectShurikenByIndex(Number(e.key) - 1);
    return;
  }
  if (e.key === 'ArrowLeft') {
    game.cycleShuriken(-1);
    return;
  }
  if (e.key === 'ArrowRight') {
    game.cycleShuriken(1);
    return;
  }

  // Фокус (Slow-Mo)
  if (e.key === 'Shift') {
    game.activateFocus();
    return;
  }

  // Бросок по текущему прицелу с клавиатуры
  if (e.key === ' ' || e.key === 'Enter') {
    e.preventDefault();
    game.throwAt(game.pointerX, game.pointerY);
    return;
  }

  // Кузница: Q/W/E — цифры, A/S — операции
  if (k === 'q') game.craftClickDigit(0);
  else if (k === 'w') game.craftClickDigit(1);
  else if (k === 'e') game.craftClickDigit(2);
  else if (k === 'a') game.craftClickOp(0);
  else if (k === 's') game.craftClickOp(1);
});

// Android: аппаратная кнопка «Назад». В браузере плагина нет — блок пропускается.
// Логика: в игре — пауза, на паузе — продолжить, в итогах — в меню, в меню — выход.
const nativeApp = window.Capacitor?.Plugins?.App;
if (nativeApp) {
  nativeApp.addListener('backButton', () => {
    if (game.phase === 'playing' || game.phase === 'paused') {
      game.togglePause();
    } else if (game.phase === 'over') {
      game.returnToMenu();
    } else {
      nativeApp.exitApp();
    }
  });
}

// Отладочный доступ к состоянию только по ?debug (для автотестов)
if (new URLSearchParams(location.search).has('debug')) {
  window.__mathninja = { game, ui, store };
}

game._emitUI(true);
