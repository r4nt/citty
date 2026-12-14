import { describe, expect, it } from 'vitest';
import type { ExpectedAnswer } from '../types';
import { validateAnswer } from '../validator';

describe('Structured Math Validator', () => {
  it('validates positive, zero, and negative integers including unicode minus', () => {
    const exp: ExpectedAnswer = { kind: 'integer', numberValue: -12 };
    expect(validateAnswer(exp, { text: '-12' }).correct).toBe(true);
    expect(validateAnswer(exp, { text: '−12' }).correct).toBe(true);
    expect(validateAnswer(exp, { text: ' -12 ' }).correct).toBe(true);
    expect(validateAnswer(exp, { text: '12' }).correct).toBe(false);
    expect(validateAnswer(exp, { text: '' }).correct).toBe(false);
    expect(validateAnswer(exp, { text: 'abc' }).correct).toBe(false);
  });

  it('supports both German comma and English dot decimal separators', () => {
    const exp: ExpectedAnswer = { kind: 'decimal', numberValue: -3.75 };
    expect(validateAnswer(exp, { text: '-3,75' }).correct).toBe(true);
    expect(validateAnswer(exp, { text: '−3.75' }).correct).toBe(true);
    expect(validateAnswer(exp, { text: '-3.750' }).correct).toBe(true);
    expect(validateAnswer(exp, { text: '-3.7' }).correct).toBe(false);
  });

  it('validates quotient and remainder pairs strictly', () => {
    const exp: ExpectedAnswer = { kind: 'remainder', quotient: 3, remainder: 2 };
    expect(validateAnswer(exp, { quotientText: '3', remainderText: '2' }).correct).toBe(true);
    expect(validateAnswer(exp, { quotientText: '3', remainderText: '1' }).correct).toBe(false);
    expect(validateAnswer(exp, { quotientText: '2', remainderText: '2' }).correct).toBe(false);
    expect(validateAnswer(exp, { quotientText: '3', remainderText: '' }).correct).toBe(false);
  });

  it('validates comparison operators (<, =, >)', () => {
    expect(validateAnswer({ kind: 'compare', compareOp: '<' }, { compareOp: '<' }).correct).toBe(true);
    expect(validateAnswer({ kind: 'compare', compareOp: '<' }, { compareOp: '>' }).correct).toBe(false);
    expect(validateAnswer({ kind: 'compare', compareOp: '=' }, { compareOp: '=' }).correct).toBe(true);
  });

  it('accepts equivalent fractions and gently flags unsimplified forms', () => {
    const exp: ExpectedAnswer = { kind: 'fraction', num: 2, den: 3 };
    expect(validateAnswer(exp, { numText: '2', denText: '3' })).toEqual({ correct: true });
    expect(validateAnswer(exp, { numText: '4', denText: '6' })).toEqual({
      correct: true,
      note: 'unsimplified',
    });
    expect(validateAnswer(exp, { numText: '6', denText: '9' })).toEqual({
      correct: true,
      note: 'unsimplified',
    });
    expect(validateAnswer(exp, { numText: '2', denText: '0' }).correct).toBe(false);
    expect(validateAnswer(exp, { numText: '3', denText: '2' }).correct).toBe(false);
  });

  it('evaluates algebraic term equivalence safely across reorderings & brackets', () => {
    const exp1: ExpectedAnswer = { kind: 'term', termExpr: '2x + 6' };
    expect(validateAnswer(exp1, { text: '6 + 2x' }).correct).toBe(true);
    expect(validateAnswer(exp1, { text: '2(x + 3)' }).correct).toBe(true);
    expect(validateAnswer(exp1, { text: 'x + x + 6' }).correct).toBe(true);
    expect(validateAnswer(exp1, { text: '2x + 3' }).correct).toBe(false);

    const exp2: ExpectedAnswer = { kind: 'term', termExpr: '5x - 3' };
    expect(validateAnswer(exp2, { text: '7x - (2x + 3)' }).correct).toBe(true);
    expect(validateAnswer(exp2, { text: '-3 + 5x' }).correct).toBe(true);
    expect(validateAnswer(exp2, { text: '5x + 3' }).correct).toBe(false);

    // Rejects invalid characters / code injection safely
    expect(validateAnswer(exp1, { text: 'process.exit(1)' }).correct).toBe(false);
    expect(validateAnswer(exp1, { text: '2x + ' }).correct).toBe(false);

    // Unary plus and explicit multiplication in terms
    expect(validateAnswer(exp1, { text: '+2 * x + 6' }).correct).toBe(true);
    expect(validateAnswer(exp1, { text: '2 * (x + +3)' }).correct).toBe(true);
    expect(validateAnswer(exp1, { text: '2 *' }).correct).toBe(false);
  });

  it('validates equation, written-div, and written-mult answers via both widget tokens and text fallback', () => {
    const eqExp: ExpectedAnswer = {
      kind: 'equation',
      equationSpec: {
        left: [{ kind: 'x', coeff: 1 }, { kind: 'const', value: 2 }],
        right: [{ kind: 'const', value: 7 }],
        targetX: 5,
      },
    };
    expect(validateAnswer(eqExp, { solvedEquationX: 5 }).correct).toBe(true);
    expect(validateAnswer(eqExp, { solvedEquationX: 4 }).correct).toBe(false);
    expect(validateAnswer(eqExp, { text: '5' }).correct).toBe(true);
    expect(validateAnswer(eqExp, { text: 'abc' }).correct).toBe(false);

    const divExp: ExpectedAnswer = {
      kind: 'written-div',
      writtenDivSpec: { dividend: 744, divisor: 6, quotient: 124 },
    };
    expect(validateAnswer(divExp, { solvedWrittenResult: 124 }).correct).toBe(true);
    expect(validateAnswer(divExp, { text: '124' }).correct).toBe(true);
    expect(validateAnswer(divExp, { text: 'nope' }).correct).toBe(false);

    const multExp: ExpectedAnswer = {
      kind: 'written-mult',
      writtenMultSpec: { a: 23, b: 14, product: 322 },
    };
    expect(validateAnswer(multExp, { solvedWrittenResult: 322 }).correct).toBe(true);
    expect(validateAnswer(multExp, { text: '322' }).correct).toBe(true);
    expect(validateAnswer(multExp, { text: '' }).correct).toBe(false);
  });
});
