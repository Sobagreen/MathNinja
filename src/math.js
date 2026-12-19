import { GAME_CONFIG } from './constants.js';

export const rand = (a, b) => Math.random() * (b - a) + a;
export const randi = (a, b) => Math.floor(rand(a, b + 1));
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

const fmtMinus = (v) => (v < 0 ? `− ${Math.abs(v)}` : `+ ${v}`);

/**
 * Генерирует чистую, приятную задачу для устного счёта без повторов.
 * На easy/normal все ответы гарантированно укладываются в [-9..99],
 * на master — до 125 (всегда строго меньше forgeCap).
 */
export function generateProblem({ tier, wave, difficulty, recentExprs }) {
  const maxAns = difficulty === 'master' ? 125 : difficulty === 'easy' ? 48 : 89;
  for (let attempt = 0; attempt < 24; attempt++) {
    const p = buildRawProblem(tier, wave, difficulty);
    if (
      Number.isInteger(p.answer) &&
      p.answer >= -9 &&
      p.answer <= maxAns &&
      !recentExprs.includes(p.expr)
    ) {
      return p;
    }
  }
  const fallbackA = randi(2, difficulty === 'easy' ? 12 : 20);
  const fallbackB = randi(2, difficulty === 'easy' ? 9 : 16);
  return { expr: `${fallbackA} + ${fallbackB}`, sub: '', answer: fallbackA + fallbackB, tag: 'СУММА' };
}

function buildRawProblem(tier, wave, difficulty) {
  const isEasy = difficulty === 'easy';
  const isMaster = difficulty === 'master';

  // Артефакты (Лотос / Лёд / Катана) — быстрые, яркие задачи
  if (tier === 'lotus' || tier === 'frost' || tier === 'slash') {
    const roll = Math.random();
    if (roll < 0.45) {
      const a = randi(3, isEasy ? 12 : 22);
      const b = randi(2, isEasy ? 10 : 18);
      return { expr: `${a} + ${b}`, sub: '', answer: a + b, tag: 'ДАР' };
    }
    if (roll < 0.8) {
      const a = randi(2, isEasy ? 6 : 9);
      const b = randi(2, isEasy ? 6 : 9);
      return { expr: `${a} × ${b}`, sub: '', answer: a * b, tag: 'ДАР' };
    }
    const d = randi(2, 8);
    const q = randi(2, 9);
    return { expr: `${d * q} ÷ ${d}`, sub: '', answer: q, tag: 'ДАР' };
  }

  if (tier === 'swift') {
    const roll = Math.random();
    if (roll < 0.42) {
      const max = isEasy ? 15 : isMaster ? 30 : 22;
      const a = randi(3, max);
      const b = randi(2, isEasy ? 11 : 17);
      return { expr: `${a} + ${b}`, sub: '', answer: a + b, tag: 'СУММА' };
    }
    if (roll < 0.78) {
      const a = randi(8, isEasy ? 24 : 38);
      const b = randi(2, Math.min(a - 1, isEasy ? 14 : 20));
      return { expr: `${a} − ${b}`, sub: '', answer: a - b, tag: 'РАЗН' };
    }
    const d = randi(2, isEasy ? 6 : 9);
    const q = randi(2, isEasy ? 7 : 9);
    return { expr: `${d * q} ÷ ${d}`, sub: '', answer: q, tag: 'ДЕЛ' };
  }

  if (tier === 'basic') {
    const roll = Math.random();
    if (roll < 0.38) {
      const max = isEasy ? 16 : isMaster ? 32 + Math.min(16, wave * 3) : 22 + Math.min(14, wave * 3);
      const a = randi(2, max);
      const b = randi(2, Math.min(20, isEasy ? 14 : 20));
      return { expr: `${a} + ${b}`, sub: '', answer: a + b, tag: 'СУММА' };
    }
    if (roll < 0.7) {
      const max = isEasy ? 22 : isMaster ? 40 + Math.min(18, wave * 3) : 30 + Math.min(14, wave * 2);
      const a = randi(6, max);
      const b = randi(1, a - 1);
      return { expr: `${a} − ${b}`, sub: '', answer: a - b, tag: 'РАЗН' };
    }
    if (roll < 0.9 || isEasy) {
      const a = randi(2, isEasy ? 6 : isMaster ? 9 : 8);
      const b = randi(2, isEasy ? 6 : 9);
      return { expr: `${a} × ${b}`, sub: '', answer: a * b, tag: 'УМН' };
    }
    const d = randi(2, 9);
    const q = randi(2, 9);
    return { expr: `${d * q} ÷ ${d}`, sub: '', answer: q, tag: 'ДЕЛ' };
  }

  if (tier === 'boss') {
    const roll = Math.random();
    if (roll < 0.38) {
      const a = randi(3, isEasy ? 7 : 9);
      const b = randi(3, isEasy ? 6 : 9);
      const c = randi(2, 12);
      if (Math.random() < 0.55 || a * b <= c) {
        return { expr: `${a} × ${b} + ${c}`, sub: '', answer: a * b + c, tag: 'БОСС' };
      }
      return { expr: `${a} × ${b} − ${c}`, sub: '', answer: a * b - c, tag: 'БОСС' };
    }
    if (roll < 0.68) {
      const k = randi(2, isEasy ? 4 : 6);
      const x = randi(3, isEasy ? 6 : 9);
      const m = randi(-5, 9);
      return {
        expr: `${k}x ${fmtMinus(m)}`,
        sub: `x = ${x}`,
        answer: k * x + m,
        tag: 'АЛГЕБРА',
      };
    }
    if (roll < 0.88) {
      const x = randi(3, isEasy ? 6 : 9);
      const b = randi(-6, 8);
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
  if (roll < 0.46) {
    if (Math.random() < 0.5) {
      const a = randi(3, isEasy ? 7 : 9);
      const b = randi(3, isEasy ? 7 : 9);
      return { expr: `${a} × ${b}`, sub: '', answer: a * b, tag: 'УМН' };
    }
    const a = randi(2, isEasy ? 6 : 8);
    const b = randi(2, isEasy ? 6 : 8);
    const c = randi(1, isEasy ? 10 : 14);
    return { expr: `${a} × ${b} + ${c}`, sub: '', answer: a * b + c, tag: 'КОМБО' };
  }
  if (roll < 0.7 && !isEasy) {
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
  if (roll < 0.86 && !isEasy) {
    const x = randi(2, isMaster ? 9 : 8);
    const b = randi(-4, 8);
    return {
      expr: `x² ${fmtMinus(b)}`,
      sub: `x = ${x}`,
      answer: x * x + b,
      tag: 'КВАДРАТ',
    };
  }
  if (roll < 0.92 && isEasy) {
    const d = randi(3, 8);
    const q = randi(3, 9);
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

export function rollForgeOffer(targetAnswers = []) {
  const opsPool = GAME_CONFIG.forgeOps;
  const digits = [randi(0, 9), randi(0, 9), randi(0, 9)];
  const ops = [opsPool[randi(0, opsPool.length - 1)], opsPool[randi(0, opsPool.length - 1)]];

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
        ops[1 - opIdx] = opsPool[(opsPool.indexOf(op) + 1 + randi(0, 1)) % opsPool.length];
        return { digits, ops, solvableFor: ans };
      }
    }
  }

  if (ops[0] === ops[1]) {
    ops[1] = opsPool[(opsPool.indexOf(ops[0]) + 1 + randi(0, 1)) % opsPool.length];
  }
  return { digits, ops, solvableFor: null };
}
