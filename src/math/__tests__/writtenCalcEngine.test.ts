import { describe, expect, it } from 'vitest';
import { CURRICULUM_SPELLS } from '../curriculum';
import type { IntensityLevel } from '../types';
import {
  createWrittenDivState,
  createWrittenMultState,
  getWrittenDivPrompt,
  getWrittenMultActiveCol,
  getWrittenMultPrompt,
  isWrittenDivComplete,
  isWrittenMultComplete,
  submitWrittenDivInput,
  submitWrittenMultInput,
  triggerBringDown,
} from '../writtenCalcEngine';

describe('Interactive Written Division Engine (Schriftliches Dividieren)', () => {
  it('walks step-by-step through 744 : 6 = 124 (divide, multiply, subtract, bring down)', () => {
    const st = createWrittenDivState(744, 6);
    expect(st.initialGroupLen).toBe(1);
    expect(st.phase).toBe('divide');

    // Reject too-big (2) and too-small (0) quotient digits
    expect(submitWrittenDivInput(st, 2).ok).toBe(false);
    expect(submitWrittenDivInput(st, 0).ok).toBe(false);
    // Row 0: 7 : 6 = 1, 1*6 = 6, 7-6 = 1, bring down 4 -> 14
    expect(submitWrittenDivInput(st, 1).ok).toBe(true);
    expect(st.phase).toBe('multiply');
    expect(submitWrittenDivInput(st, 7).ok).toBe(false);
    expect(submitWrittenDivInput(st, 6).ok).toBe(true);
    expect(st.phase).toBe('subtract');
    expect(submitWrittenDivInput(st, 2).ok).toBe(false);
    expect(submitWrittenDivInput(st, 1).ok).toBe(true);
    expect(st.phase).toBe('bringdown');
    expect(triggerBringDown(st).ok).toBe(true);

    // Row 1: 14 : 6 = 2, 2*6 = 12, 14-12 = 2, bring down 4 -> 24
    expect(st.rows[1].workingValue).toBe(14);
    expect(submitWrittenDivInput(st, 2).ok).toBe(true);
    expect(submitWrittenDivInput(st, 12).ok).toBe(true);
    expect(submitWrittenDivInput(st, 2).ok).toBe(true);
    expect(triggerBringDown(st).ok).toBe(true);

    // Row 2: 24 : 6 = 4, 4*6 = 24, 24-24 = 0 -> done!
    expect(st.rows[2].workingValue).toBe(24);
    expect(submitWrittenDivInput(st, 4).ok).toBe(true);
    expect(submitWrittenDivInput(st, 24).ok).toBe(true);
    expect(submitWrittenDivInput(st, 0).ok).toBe(true);

    expect(isWrittenDivComplete(st)).toBe(true);
    expect(Number(st.quotientDigits.join(''))).toBe(124);
    expect(getWrittenDivPrompt(st).en).toContain('124');
  });

  it('handles 2-digit initial chunk (368 : 4 = 92) and tricky middle zero (816 : 4 = 204)', () => {
    // 368 : 4 -> 3 < 4 so starts with 36!
    const st1 = createWrittenDivState(368, 4);
    expect(st1.initialGroupLen).toBe(2);
    expect(st1.rows[0].workingValue).toBe(36);
    expect(submitWrittenDivInput(st1, 9).ok).toBe(true);
    expect(submitWrittenDivInput(st1, 36).ok).toBe(true);
    expect(submitWrittenDivInput(st1, 0).ok).toBe(true);
    expect(triggerBringDown(st1).ok).toBe(true);
    expect(submitWrittenDivInput(st1, 2).ok).toBe(true);
    expect(submitWrittenDivInput(st1, 8).ok).toBe(true);
    expect(submitWrittenDivInput(st1, 0).ok).toBe(true);
    expect(isWrittenDivComplete(st1)).toBe(true);
    expect(Number(st1.quotientDigits.join(''))).toBe(92);

    // 816 : 4 = 204 -> middle chunk is 1 (< 4), so quotient digit is 0!
    const st2 = createWrittenDivState(816, 4);
    expect(submitWrittenDivInput(st2, 2).ok).toBe(true);
    expect(submitWrittenDivInput(st2, 8).ok).toBe(true);
    expect(submitWrittenDivInput(st2, 0).ok).toBe(true);
    expect(triggerBringDown(st2).ok).toBe(true);
    expect(st2.rows[1].workingValue).toBe(1);
    expect(submitWrittenDivInput(st2, 1).ok).toBe(false); // 1*4 > 1
    expect(submitWrittenDivInput(st2, 0).ok).toBe(true);
    expect(submitWrittenDivInput(st2, 0).ok).toBe(true);
    expect(submitWrittenDivInput(st2, 1).ok).toBe(true);
    expect(triggerBringDown(st2).ok).toBe(true);
    expect(st2.rows[2].workingValue).toBe(16);
    expect(submitWrittenDivInput(st2, 4).ok).toBe(true);
    expect(submitWrittenDivInput(st2, 16).ok).toBe(true);
    expect(submitWrittenDivInput(st2, 0).ok).toBe(true);
    expect(isWrittenDivComplete(st2)).toBe(true);
    expect(Number(st2.quotientDigits.join(''))).toBe(204);
  });

  it('handles 3-digit divisors and non-zero remainders (1345 : 251 = 5 R 90 and 4825 : 142 = 33 R 139)', () => {
    // 1345 : 251 = 5 Rest 90
    const st1 = createWrittenDivState(1345, 251);
    expect(st1.initialGroupLen).toBe(4);
    expect(st1.expectedRemainder).toBe(90);
    expect(submitWrittenDivInput(st1, 6).ok).toBe(false); // 6*251 = 1506 > 1345
    expect(submitWrittenDivInput(st1, 5).ok).toBe(true);
    expect(submitWrittenDivInput(st1, 1255).ok).toBe(true);
    expect(submitWrittenDivInput(st1, 90).ok).toBe(true);
    expect(isWrittenDivComplete(st1)).toBe(true);
    expect(Number(st1.quotientDigits.join(''))).toBe(5);
    expect(st1.rows[st1.rows.length - 1].remainder).toBe(90);
    expect(getWrittenDivPrompt(st1).de).toContain('Rest 90');

    // 4825 : 142 = 33 Rest 139 (multi-step 3-digit divisor!)
    const st2 = createWrittenDivState(4825, 142);
    expect(st2.initialGroupLen).toBe(3); // 482 >= 142
    expect(submitWrittenDivInput(st2, 3).ok).toBe(true);
    expect(submitWrittenDivInput(st2, 426).ok).toBe(true);
    expect(submitWrittenDivInput(st2, 56).ok).toBe(true);
    expect(triggerBringDown(st2).ok).toBe(true);
    expect(st2.rows[1].workingValue).toBe(565);
    expect(submitWrittenDivInput(st2, 3).ok).toBe(true);
    expect(submitWrittenDivInput(st2, 426).ok).toBe(true);
    expect(submitWrittenDivInput(st2, 139).ok).toBe(true);
    expect(isWrittenDivComplete(st2)).toBe(true);
    expect(Number(st2.quotientDigits.join(''))).toBe(33);
    expect(st2.rows[1].remainder).toBe(139);
  });

  it('stress-tests every generated g5-written-div-multi riddle across all 4 intensities (2- & 3-digit divisors + remainders)', () => {
    const g5Div = CURRICULUM_SPELLS.find((s) => s.id === 'g5-written-div-multi')!;
    expect(g5Div).toBeDefined();
    const levels: IntensityLevel[] = [-1, 0, 1, 2];

    for (const lvl of levels) {
      for (let i = 0; i < 12; i++) {
        const dr = g5Div.generate(lvl);
        expect(dr.expected.kind).toBe('written-div');
        const spec = dr.expected.writtenDivSpec!;
        if (lvl === 2) expect(spec.divisor).toBeGreaterThanOrEqual(100);
        const st = createWrittenDivState(spec.dividend, spec.divisor);
        let guard = 0;
        while (!isWrittenDivComplete(st) && guard++ < 40) {
          const row = st.rows[st.rows.length - 1];
          if (st.phase === 'divide') {
            expect(submitWrittenDivInput(st, Math.floor(row.workingValue / st.divisor)).ok).toBe(true);
          } else if (st.phase === 'multiply') {
            expect(submitWrittenDivInput(st, (row.qDigit ?? 0) * st.divisor).ok).toBe(true);
          } else if (st.phase === 'subtract') {
            expect(submitWrittenDivInput(st, row.workingValue - (row.product ?? 0)).ok).toBe(true);
          } else if (st.phase === 'bringdown') {
            expect(triggerBringDown(st).ok).toBe(true);
          }
        }
        expect(isWrittenDivComplete(st)).toBe(true);
        expect(Number(st.quotientDigits.join(''))).toBe(spec.quotient);
        expect(st.rows[st.rows.length - 1].remainder).toBe(spec.remainder ?? 0);
      }
    }
  });
});

describe('Interactive Written Multiplication Engine (Schriftliches Multiplizieren)', () => {
  it('walks step-by-step through Bavarian 23 · 14 = 322 (tens row, ones row with carry, column addition)', () => {
    const st = createWrittenMultState(23, 14);
    expect(st.totalCols).toBe(3);
    expect(st.partialRows[0]).toEqual([null, null, 0]); // trailing shift 0 for tens!

    // Row 0 (tens digit 1): 1*3 = 3, 1*2 = 2 -> [2, 3, 0]
    expect(submitWrittenMultInput(st, 4).ok).toBe(false);
    expect(submitWrittenMultInput(st, 3).ok).toBe(true);
    expect(submitWrittenMultInput(st, 2).ok).toBe(true);
    expect(st.partialRows[0]).toEqual([2, 3, 0]);

    // Row 1 (ones digit 4): 4*3 = 12 (write 2, carry 1), 4*2 + 1 = 9 -> [null, 9, 2]
    expect(submitWrittenMultInput(st, 12).ok).toBe(true);
    expect(st.carry).toBe(1);
    expect(submitWrittenMultInput(st, 8).ok).toBe(false); // forgot carry +1!
    expect(submitWrittenMultInput(st, 9).ok).toBe(true);
    expect(st.partialRows[1]).toEqual([null, 9, 2]);
    expect(st.phase).toBe('add');

    // Addition right-to-left: 0+2 = 2, 3+9 = 12 (write 2, carry 1), 2+carry 1 = 3 -> [3, 2, 2]
    expect(submitWrittenMultInput(st, 2).ok).toBe(true);
    expect(submitWrittenMultInput(st, 12).ok).toBe(true);
    expect(st.carry).toBe(1);
    expect(submitWrittenMultInput(st, 3).ok).toBe(true);
    expect(isWrittenMultComplete(st)).toBe(true);
    expect(Number(st.sumRow.join(''))).toBe(322);
    expect(getWrittenMultPrompt(st).en).toContain('322');
  });

  it('handles carry overflow into thousands column (99 · 12 = 1188) and 3-digit × 2-digit (248 · 37 = 9176)', () => {
    const solveMult = (a: number, b: number) => {
      const st = createWrittenMultState(a, b);
      let guard = 0;
      while (!isWrittenMultComplete(st) && guard++ < 50) {
        if (st.phase === 'partial') {
          const val = st.bDigits[st.bRowIdx] * st.aDigits[st.aDigitIdx] + st.carry;
          expect(submitWrittenMultInput(st, val).ok).toBe(true);
        } else if (st.phase === 'add') {
          let sum = st.carry;
          for (const r of st.partialRows) {
            if (r[st.addCol] !== null) sum += r[st.addCol]!;
          }
          expect(submitWrittenMultInput(st, sum).ok).toBe(true);
        }
      }
      expect(isWrittenMultComplete(st)).toBe(true);
      expect(Number(st.sumRow.join(''))).toBe(a * b);
    };

    solveMult(99, 12);
    solveMult(248, 37);
    solveMult(348, 46);
  });

  it('stress-tests every generated g4-big-div & g4-written-mult riddle across all 4 intensities', () => {
    const divSpell = CURRICULUM_SPELLS.find((s) => s.id === 'g4-big-div')!;
    const multSpell = CURRICULUM_SPELLS.find((s) => s.id === 'g4-written-mult')!;
    const levels: IntensityLevel[] = [-1, 0, 1, 2];

    for (const lvl of levels) {
      for (let i = 0; i < 12; i++) {
        // Test generated division riddle end-to-end
        const dr = divSpell.generate(lvl);
        expect(dr.expected.kind).toBe('written-div');
        const dSpec = dr.expected.writtenDivSpec!;
        const dst = createWrittenDivState(dSpec.dividend, dSpec.divisor);
        let dGuard = 0;
        while (!isWrittenDivComplete(dst) && dGuard++ < 40) {
          const row = dst.rows[dst.rows.length - 1];
          if (dst.phase === 'divide') {
            expect(submitWrittenDivInput(dst, Math.floor(row.workingValue / dst.divisor)).ok).toBe(true);
          } else if (dst.phase === 'multiply') {
            expect(submitWrittenDivInput(dst, (row.qDigit ?? 0) * dst.divisor).ok).toBe(true);
          } else if (dst.phase === 'subtract') {
            expect(submitWrittenDivInput(dst, row.workingValue - (row.product ?? 0)).ok).toBe(true);
          } else if (dst.phase === 'bringdown') {
            expect(triggerBringDown(dst).ok).toBe(true);
          }
        }
        expect(isWrittenDivComplete(dst)).toBe(true);
        expect(Number(dst.quotientDigits.join(''))).toBe(dSpec.quotient);

        // Test generated multiplication riddle end-to-end
        const mr = multSpell.generate(lvl);
        expect(mr.expected.kind).toBe('written-mult');
        const mSpec = mr.expected.writtenMultSpec!;
        const mst = createWrittenMultState(mSpec.a, mSpec.b);
        let mGuard = 0;
        while (!isWrittenMultComplete(mst) && mGuard++ < 40) {
          if (mst.phase === 'partial') {
            const val = mst.bDigits[mst.bRowIdx] * mst.aDigits[mst.aDigitIdx] + mst.carry;
            expect(submitWrittenMultInput(mst, val).ok).toBe(true);
          } else if (mst.phase === 'add') {
            let sum = mst.carry;
            for (const r of mst.partialRows) {
              if (r[mst.addCol] !== null) sum += r[mst.addCol]!;
            }
            expect(submitWrittenMultInput(mst, sum).ok).toBe(true);
          }
        }
        expect(isWrittenMultComplete(mst)).toBe(true);
        expect(Number(mst.sumRow.join(''))).toBe(mSpec.product);
      }
    }
  });

  it('covers prompt generation across all phases (with/without carries) and invalid input guards for division & multiplication', () => {
    // Written Division guards & prompts
    const dSt = createWrittenDivState(744, 6);
    expect(submitWrittenDivInput(dSt, -1).ok).toBe(false);
    expect(submitWrittenDivInput(dSt, 1.5).ok).toBe(false);
    expect(submitWrittenDivInput(dSt, 12).ok).toBe(false); // > 9 quotient digit
    expect(triggerBringDown(dSt).ok).toBe(false); // wrong phase
    expect(getWrittenDivPrompt(dSt).en).toContain('6');
    submitWrittenDivInput(dSt, 1);
    expect(getWrittenDivPrompt(dSt).en).toContain('1');
    submitWrittenDivInput(dSt, 6);
    expect(getWrittenDivPrompt(dSt).en).toContain('7');
    submitWrittenDivInput(dSt, 1);
    expect(getWrittenDivPrompt(dSt).en.toLowerCase()).toContain('bring it down');
    triggerBringDown(dSt);
    // Finish fast and verify calling submit after done returns ok: false
    submitWrittenDivInput(dSt, 2);
    submitWrittenDivInput(dSt, 12);
    submitWrittenDivInput(dSt, 2);
    triggerBringDown(dSt);
    submitWrittenDivInput(dSt, 4);
    submitWrittenDivInput(dSt, 24);
    submitWrittenDivInput(dSt, 0);
    expect(submitWrittenDivInput(dSt, 0).ok).toBe(false);

    // Written Multiplication prompts (partial with carry, add without carry, add with carry) & active col
    const mSt = createWrittenMultState(23, 14);
    expect(submitWrittenMultInput(mSt, -2).ok).toBe(false);
    expect(submitWrittenMultInput(mSt, 2.5).ok).toBe(false);
    expect(getWrittenMultPrompt(mSt).en).toContain('1 × 3');
    submitWrittenMultInput(mSt, 3);
    submitWrittenMultInput(mSt, 2);
    // Now row 1: 4*3 = 12 -> sets carry = 1!
    submitWrittenMultInput(mSt, 12);
    expect(getWrittenMultPrompt(mSt).en).toContain('carry');
    submitWrittenMultInput(mSt, 9);
    // Now phase === 'add'
    expect(mSt.phase).toBe('add');
    expect(getWrittenMultActiveCol(mSt)).toBe(2);
    expect(getWrittenMultPrompt(mSt).en).toContain('Add column');
    expect(submitWrittenMultInput(mSt, 99).ok).toBe(false); // wrong sum without carry
    submitWrittenMultInput(mSt, 2);
    submitWrittenMultInput(mSt, 12); // sets carry = 1 in add phase!
    expect(getWrittenMultPrompt(mSt).en).toContain('carry 1');
    expect(submitWrittenMultInput(mSt, 2).ok).toBe(false); // forgot carry in add phase
    submitWrittenMultInput(mSt, 3);
    expect(isWrittenMultComplete(mSt)).toBe(true);
    expect(submitWrittenMultInput(mSt, 0).ok).toBe(false); // already done
  });
});
