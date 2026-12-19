import { GAME_CONFIG } from './constants.js';

export const rand = (a, b) => Math.random() * (b - a) + a;
export const randi = (a, b) => Math.floor(rand(a, b + 1));
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

const fmtMinus = (v) => (v < 0 ? `− ${Math.abs(v)}` : `+ ${v}`);

/**
 * Генерирует математическое выражение без повторов последних задач.
 * Возвращает { expr, sub?, answer, tag }
 */
export function generateProblem({ tier, wave, difficulty, recentExprs }) {
  for (let attempt = 0; attempt < 18; attempt++) {
    const p = buildRawProblem(tier, wave, difficulty);
    if (!recentExprs.includes(p.expr)) {
      return p;
    }
  }
  return buildRawProblem(tier, wave, difficulty);
}

function buildRawProblem(tier, wave, difficulty) {
  const isEasy = difficulty === 'easy';
  const isMaster = difficulty === 'master';

  if (tier === 'swift') {
    const roll = Math.random();
    if (roll < 0.42) {
      const max = isEasy ? 16 : isMaster ? 32 : 24;
      const a = randi(3, max);
      const b = randi(2, isEasy ? 12 : 18);
      return { expr: `${a} + ${b}`, sub: '', answer: a + b, tag: 'СУММА' };
    }
    if (roll < 0.78) {
      const a = randi(8, isEasy ? 24 : 38);
      const b = randi(2, Math.min(a - 1, isEasy ? 14 : 22));
      return { expr: `${a} − ${b}`, sub: '', answer: a - b, tag: 'РАЗН' };
    }
    const d = randi(2, isEasy ? 6 : 9);
    const q = randi(2, isEasy ? 7 : 10);
    return { expr: `${d * q} ÷ ${d}`, sub: '', answer: q, tag: 'ДЕЛ' };
  }

  if (tier === 'basic') {
    const roll = Math.random();
    if (roll < 0.36) {
      const max = isEasy ? 18 : isMaster ? 36 + wave * 4 : 24 + wave * 3;
      const a = randi(2, max);
      const b = randi(2, Math.min(max, isEasy ? 15 : 24));
      return { expr: `${a} + ${b}`, sub: '', answer: a + b, tag: 'СУММА' };
    }
    if (roll < 0.68) {
      const max = isEasy ? 22 : isMaster ? 42 + wave * 4 : 30 + wave * 3;
      const a = randi(6, max);
      const b = randi(1, a - 1);
      return { expr: `${a} − ${b}`, sub: '', answer: a - b, tag: 'РАЗН' };
    }
    if (roll < 0.88 || isEasy) {
      const a = randi(2, isEasy ? 7 : isMaster ? 12 : 9);
      const b = randi(2, isEasy ? 7 : 9);
      return { expr: `${a} × ${b}`, sub: '', answer: a * b, tag: 'УМН' };
    }
    const d = randi(2, 9);
    const q = randi(2, 11);
    return { expr: `${d * q} ÷ ${d}`, sub: '', answer: q, tag: 'ДЕЛ' };
  }

  if (tier === 'boss') {
    const roll = Math.random();
    if (roll < 0.35) {
      const a = randi(4, isEasy ? 8 : 11);
      const b = randi(3, isEasy ? 7 : 9);
      const c = randi(2, 18);
      if (Math.random() < 0.6 || a * b <= c) {
        return { expr: `${a} × ${b} + ${c}`, sub: '', answer: a * b + c, tag: 'БОСС' };
      }
      return { expr: `${a} × ${b} − ${c}`, sub: '', answer: a * b - c, tag: 'БОСС' };
    }
    if (roll < 0.65) {
      const k = randi(2, isEasy ? 4 : 6);
      const x = randi(3, isEasy ? 7 : 9);
      const m = randi(-6, 9);
      return {
        expr: `${k}x ${fmtMinus(m)}`,
        sub: `x = ${x}`,
        answer: k * x + m,
        tag: 'АЛГЕБРА',
      };
    }
    if (roll < 0.88) {
      const x = randi(3, isEasy ? 7 : 9);
      const b = randi(-7, 12);
      return {
        expr: `x² ${fmtMinus(b)}`,
        sub: `x = ${x}`,
        answer: x * x + b,
        tag: 'КВАДРАТ',
      };
    }
    const trig = [
      { expr: '4·sin(π/2) + 3', answer: 7 },
      { expr: '6·cos(0) − 2', answer: 4 },
      { expr: '5·cos(π) + 8', answer: 3 },
      { expr: '9·sin(π/2) − 4', answer: 5 },
      { expr: '3·cos(0) + 7', answer: 10 },
      { expr: '2·sin(0) + 12', answer: 12 },
    ];
    const pick = trig[randi(0, trig.length - 1)];
    return { expr: pick.expr, sub: 'тригонометрия', answer: pick.answer, tag: 'ТРИГ' };
  }

  // tier === 'elite'
  const roll = Math.random();
  if (roll < 0.44) {
    if (Math.random() < 0.48) {
      const a = randi(3, isEasy ? 8 : isMaster ? 12 : 10);
      const b = randi(3, isEasy ? 8 : 9);
      return { expr: `${a} × ${b}`, sub: '', answer: a * b, tag: 'УМН' };
    }
    const a = randi(2, isEasy ? 7 : 9);
    const b = randi(2, isEasy ? 7 : 9);
    const c = randi(1, isEasy ? 12 : 18);
    return { expr: `${a} × ${b} + ${c}`, sub: '', answer: a * b + c, tag: 'КОМБО' };
  }
  if (roll < 0.68 && !isEasy) {
    const k = randi(2, isMaster ? 6 : 5);
    const m = randi(-5, 7);
    const x = randi(2, 9);
    return {
      expr: `${k}x ${fmtMinus(m)}`,
      sub: `x = ${x}`,
      answer: k * x + m,
      tag: 'АЛГЕБРА',
    };
  }
  if (roll < 0.85 && !isEasy) {
    const x = randi(2, isMaster ? 9 : 8);
    const b = randi(-5, 8);
    return {
      expr: `x² ${fmtMinus(b)}`,
      sub: `x = ${x}`,
      answer: x * x + b,
      tag: 'КВАДРАТ',
    };
  }
  if (roll < 0.92 && isEasy) {
    const d = randi(3, 9);
    const q = randi(3, 12);
    return { expr: `${d * q} ÷ ${d}`, sub: '', answer: q, tag: 'ДЕЛ' };
  }
  const trig = [
    { expr: 'sin(0)', answer: 0 },
    { expr: 'sin(π)', answer: 0 },
    { expr: 'sin(π/2)', answer: 1 },
    { expr: 'cos(0)', answer: 1 },
    { expr: 'cos(π)', answer: -1 },
    { expr: '2·cos(0)', answer: 2 },
    { expr: '3·sin(π/2)', answer: 3 },
    { expr: '5·cos(0)', answer: 5 },
    { expr: '4·sin(π/2)', answer: 4 },
  ];
  const pick = trig[randi(0, trig.length - 1)];
  return { expr: pick.expr, sub: '', answer: pick.answer, tag: 'ТРИГ' };
}

export function evalCraftOp(a, op, b) {
  if (op === '+') return a + b;
  if (op === '−' || op === '-') return a - b;
  return a * b;
}

/**
 * Ищет пару однозначных цифр (0..9) и операцию, дающую target.
 */
function findPairFor(target) {
  const candidates = [];
  for (let a = 0; a <= 9; a++) {
    for (let b = 0; b <= 9; b++) {
      if (a + b === target) candidates.push([a, '+', b]);
      if (a - b === target) candidates.push([a, '−', b]);
      if (a * b === target) candidates.push([a, '×', b]);
    }
  }
  if (!candidates.length) return null;
  return candidates[randi(0, candidates.length - 1)];
}

/**
 * Генерирует 3 цифры (0..9) и 2 операции (+, −, ×) для Кузницы.
 * С вероятностью forgeSmartProb подбирает реально собираемую комбинацию для живого врага.
 */
export function rollForgeOffer(targetAnswers = []) {
  const opsPool = GAME_CONFIG.forgeOps;
  let digits = [randi(0, 9), randi(0, 9), randi(0, 9)];
  let ops = [opsPool[randi(0, opsPool.length - 1)], opsPool[randi(0, opsPool.length - 1)]];

  if (targetAnswers.length > 0 && Math.random() < GAME_CONFIG.forgeSmartProb) {
    const shuffled = [...targetAnswers].sort(() => Math.random() - 0.5);
    for (const ans of shuffled) {
      const pair = findPairFor(ans);
      if (pair) {
        const [a, op, b] = pair;
        const slots = [0, 1, 2];
        const i1 = slots.splice(randi(0, slots.length - 1), 1)[0];
        const i2 = slots.splice(randi(0, slots.length - 1), 1)[0];
        const i3 = slots[0];
        digits[i1] = a;
        digits[i2] = b;
        digits[i3] = randi(0, 9);
        const opIdx = randi(0, 1);
        ops[opIdx] = op;
        const otherOp = opsPool[randi(0, opsPool.length - 1)];
        ops[1 - opIdx] = otherOp;
        return { digits, ops, solvableFor: ans };
      }
    }
  }

  // Избегаем двух одинаковых знаков, чтобы выбор был интереснее
  if (ops[0] === ops[1]) {
    ops[1] = opsPool[(opsPool.indexOf(ops[0]) + 1 + randi(0, 1)) % opsPool.length];
  }
  return { digits, ops, solvableFor: null };
}
