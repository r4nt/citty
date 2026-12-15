import type { ExpectedAnswer } from './types';

export interface StructuredUserAnswer {
  text?: string;
  numText?: string;
  denText?: string;
  quotientText?: string;
  remainderText?: string;
  compareOp?: '<' | '=' | '>';
  solvedEquationX?: number;
  /** Which algebra solving mode was used ('steps' = full balance scale, 'direct' = mental-math shortcut). */
  equationSolveMode?: 'steps' | 'direct';
  solvedWrittenResult?: number;
  solvedWrittenRemainder?: number;
}

export interface ValidationResult {
  correct: boolean;
  note?: 'unsimplified';
}

function parseLocaleNumber(raw: string | undefined): number | null {
  if (!raw) return null;
  const cleaned = raw.trim().replace(/\s+/g, '').replace('−', '-').replace(',', '.');
  if (!/^-?\d+(\.\d+)?$/.test(cleaned)) return null;
  const val = Number(cleaned);
  return Number.isFinite(val) ? val : null;
}

function gcd(a: number, b: number): number {
  let x = Math.abs(Math.trunc(a));
  let y = Math.abs(Math.trunc(b));
  while (y !== 0) {
    const t = x % y;
    x = y;
    y = t;
  }
  return x || 1;
}

/**
 * Safe recursive-descent evaluator for linear/polynomial algebraic terms
 * supporting digits, +, -, *, parentheses, and variables x, a, b (e.g. "3x + 8", "-6x + 10", "2a + 3b").
 */
function evalAlgebraicTerm(raw: string, vars: Record<string, number>): number | null {
  const s = raw
    .trim()
    .toLowerCase()
    .replace(/−/g, '-')
    .replace(/·/g, '*')
    .replace(/\s+/g, '');
  if (!s || /[^0-9xab+\-*().,]/.test(s)) return null;
  const normalized = s.replace(/,/g, '.');

  let i = 0;

  const parseExpr = (): number | null => {
    let left = parseTerm();
    if (left === null) return null;
    while (i < normalized.length && (normalized[i] === '+' || normalized[i] === '-')) {
      const op = normalized[i++];
      const right = parseTerm();
      if (right === null) return null;
      left = op === '+' ? left + right : left - right;
    }
    return left;
  };

  const parseTerm = (): number | null => {
    let left = parseUnary();
    if (left === null) return null;
    while (i < normalized.length) {
      const ch = normalized[i];
      if (ch === '*') {
        i++;
        const right = parseUnary();
        if (right === null) return null;
        left *= right;
      } else if (ch === '(' || ch === 'x' || ch === 'a' || ch === 'b') {
        // Implicit multiplication: 3x, 2(x+1), xy
        const right = parseUnary();
        if (right === null) return null;
        left *= right;
      } else {
        break;
      }
    }
    return left;
  };

  const parseUnary = (): number | null => {
    if (normalized[i] === '+') {
      i++;
      return parseUnary();
    }
    if (normalized[i] === '-') {
      i++;
      const v = parseUnary();
      return v === null ? null : -v;
    }
    return parseAtom();
  };

  const parseAtom = (): number | null => {
    if (i >= normalized.length) return null;
    const ch = normalized[i];
    if (ch === '(') {
      i++;
      const v = parseExpr();
      if (v === null || normalized[i] !== ')') return null;
      i++;
      return v;
    }
    if (ch === 'x' || ch === 'a' || ch === 'b') {
      i++;
      return vars[ch] ?? 0;
    }
    const start = i;
    while (i < normalized.length && /[0-9.]/.test(normalized[i])) i++;
    if (i === start) return null;
    const n = Number(normalized.slice(start, i));
    return Number.isFinite(n) ? n : null;
  };

  const result = parseExpr();
  if (result === null || i !== normalized.length) return null;
  return result;
}

export function validateAnswer(
  expected: ExpectedAnswer,
  user: StructuredUserAnswer,
): ValidationResult {
  if (expected.kind === 'integer') {
    const val = parseLocaleNumber(user.text);
    if (val === null) return { correct: false };
    if (expected.acceptedNumbers && expected.acceptedNumbers.length > 0) {
      return { correct: expected.acceptedNumbers.some((n) => Math.abs(val - n) < 1e-6) };
    }
    if (expected.numberValue === undefined) return { correct: false };
    return { correct: Math.abs(val - expected.numberValue) < 1e-6 };
  }

  if (expected.kind === 'decimal') {
    const val = parseLocaleNumber(user.text);
    if (val === null || expected.numberValue === undefined) return { correct: false };
    return { correct: Math.abs(val - expected.numberValue) < 1e-4 };
  }

  if (expected.kind === 'compare') {
    return { correct: Boolean(user.compareOp && user.compareOp === expected.compareOp) };
  }

  if (expected.kind === 'remainder') {
    const q = parseLocaleNumber(user.quotientText);
    const r = parseLocaleNumber(user.remainderText ?? '0');
    if (q === null || r === null) return { correct: false };
    return {
      correct: q === expected.quotient && r === (expected.remainder ?? 0),
    };
  }

  if (expected.kind === 'fraction') {
    const n = parseLocaleNumber(user.numText);
    const d = parseLocaleNumber(user.denText);
    if (
      n === null ||
      d === null ||
      d === 0 ||
      !Number.isInteger(n) ||
      !Number.isInteger(d) ||
      expected.num === undefined ||
      expected.den === undefined
    ) {
      return { correct: false };
    }
    const equiv = n * expected.den === expected.num * d;
    if (!equiv) return { correct: false };
    const simplified = gcd(n, d) === 1 && d > 0;
    return simplified ? { correct: true } : { correct: true, note: 'unsimplified' };
  }

  if (expected.kind === 'term') {
    if (!user.text || !expected.termExpr) return { correct: false };
    const samples: Record<string, number>[] = [
      { x: 2, a: 3, b: 5 },
      { x: -3, a: 7, b: -2 },
      { x: 5.5, a: -4, b: 1.5 },
      { x: 0, a: 0, b: 0 },
    ];
    for (const vars of samples) {
      const uVal = evalAlgebraicTerm(user.text, vars);
      const eVal = evalAlgebraicTerm(expected.termExpr, vars);
      if (uVal === null || eVal === null || Math.abs(uVal - eVal) > 1e-4) {
        return { correct: false };
      }
    }
    return { correct: true };
  }

  if (expected.kind === 'equation') {
    const spec = expected.equationSpec;
    if (!spec) return { correct: false };
    if (typeof user.solvedEquationX === 'number') {
      return { correct: Math.abs(user.solvedEquationX - spec.targetX) < 1e-6 };
    }
    const val = parseLocaleNumber(user.text);
    if (val === null) return { correct: false };
    return { correct: Math.abs(val - spec.targetX) < 1e-6 };
  }

  if (expected.kind === 'written-div') {
    const spec = expected.writtenDivSpec;
    if (!spec) return { correct: false };
    const expRem = spec.remainder ?? 0;
    if (typeof user.solvedWrittenResult === 'number') {
      const remOk =
        user.solvedWrittenRemainder === undefined || user.solvedWrittenRemainder === expRem;
      return { correct: user.solvedWrittenResult === spec.quotient && remOk };
    }
    const val = parseLocaleNumber(user.text);
    if (val === null) return { correct: false };
    return { correct: Math.abs(val - spec.quotient) < 1e-6 && expRem === 0 };
  }

  if (expected.kind === 'written-mult') {
    const spec = expected.writtenMultSpec;
    if (!spec) return { correct: false };
    if (typeof user.solvedWrittenResult === 'number') {
      return { correct: user.solvedWrittenResult === spec.product };
    }
    const val = parseLocaleNumber(user.text);
    if (val === null) return { correct: false };
    return { correct: Math.abs(val - spec.product) < 1e-6 };
  }

  return { correct: false };
}
