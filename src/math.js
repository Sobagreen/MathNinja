export const rand = (a, b) => Math.random() * (b - a) + a;
export const randi = (a, b) => Math.floor(rand(a, b + 1));
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

const fmtMinus = (v) => (v < 0 ? `− ${Math.abs(v)}` : `+ ${v}`);

/**
 * Генерирует чистую, приятную задачу для устного счёта без повторов.
 * На easy/normal все ответы гарантированно укладываются в [-9..99],
 * на master — до 125.
 */
// Новые виды врагов решают задачи тех же сложностей, что и базовые
const PROBLEM_KIND = { yurei: 'basic', tengu: 'swift', kappa: 'elite', sage: 'lotus' };

export function generateProblem({ tier, wave, difficulty, recentExprs }) {
  const maxAns = difficulty === 'master' ? 125 : difficulty === 'easy' ? 48 : 89;
  const kind = PROBLEM_KIND[tier] || tier;
  for (let attempt = 0; attempt < 24; attempt++) {
    const p = buildRawProblem(kind, wave, difficulty);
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

/**
 * Простые задачи бонуса «Ясность»: однозначные слагаемые (1 + 1, 3 + 2 …).
 * Ответы всегда от 2 до 10, поэтому их можно устно решить за долю секунды.
 */
export function generateClarityProblem(recentExprs = []) {
  for (let attempt = 0; attempt < 16; attempt++) {
    const a = randi(1, 5);
    const b = randi(1, 5);
    const expr = `${a} + ${b}`;
    if (!recentExprs.includes(expr)) return { expr, sub: '', answer: a + b, tag: 'ЯСНО' };
  }
  return { expr: '1 + 1', sub: '', answer: 2, tag: 'ЯСНО' };
}

function buildRawProblem(tier, wave, difficulty) {
  const isEasy = difficulty === 'easy';
  const isMaster = difficulty === 'master';

  // Артефакты (Лотос / Лёд / Катана / Ясность) — быстрые, яркие задачи
  if (tier === 'lotus' || tier === 'frost' || tier === 'slash' || tier === 'sage') {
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
