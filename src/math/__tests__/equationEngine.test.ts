import { describe, expect, it } from 'vitest';
import { CURRICULUM_SPELLS } from '../curriculum';
import {
  applyOperationToBothSides,
  clickSingleTile,
  combineTwoTiles,
  createEquationState,
  formatTile,
  getCombineChallenge,
  getEquationStepHint,
  getSingleTileChallenge,
  isEquationSolved,
  parseAndValidateUserEquation,
  undoEquationStep,
  verifyAndResolveChallenge,
} from '../equationEngine';

describe('Interactive Step-by-Step Equation Engine (DragonBox Balance Scale)', () => {
  it('solves a 1-step equation (x − 5 = 20) by adding 5 to both sides and clicking tiles to cancel & combine', () => {
    const st = createEquationState({
      left: [
        { kind: 'x', coeff: 1 },
        { kind: 'const', value: -5 },
      ],
      right: [{ kind: 'const', value: 20 }],
      targetX: 25,
    });
    expect(isEquationSolved(st)).toBe(false);

    // Apply +5 to both sides
    const addRes = applyOperationToBothSides(st, 'add', 5, false);
    expect(addRes.ok).toBe(true);
    expect(st.left.length).toBe(3); // x, -5, +5
    expect(st.right.length).toBe(2); // 20, +5

    // Cancel -5 and +5 on left side!
    const cancelRes = combineTwoTiles(st, 'left', st.left[1].id, st.left[2].id);
    expect(cancelRes.ok).toBe(true);
    expect(cancelRes.outcome).toBe('cancelled');
    expect(st.left.length).toBe(1);
    expect(formatTile(st.left[0], true)).toBe('x');

    // Combine 20 and +5 on right side!
    const combRes = combineTwoTiles(st, 'right', st.right[0].id, st.right[1].id);
    expect(combRes.ok).toBe(true);
    expect(combRes.outcome).toBe('combined');
    expect(isEquationSolved(st)).toBe(true);
  });

  it('solves a 2-step equation (2x + 3 = 11) and rejects non-divisible division early', () => {
    const st = createEquationState({
      left: [
        { kind: 'x', coeff: 2 },
        { kind: 'const', value: 3 },
      ],
      right: [{ kind: 'const', value: 11 }],
      targetX: 4,
    });

    // Reject dividing by 2 while +3 and 11 are still there!
    expect(applyOperationToBothSides(st, 'div', 2, false).ok).toBe(false);

    // Reject combining unlike terms (2x and +3)
    expect(combineTwoTiles(st, 'left', st.left[0].id, st.left[1].id).ok).toBe(false);

    // Step 1: subtract 3 from both sides
    expect(applyOperationToBothSides(st, 'sub', 3, false).ok).toBe(true);
    expect(combineTwoTiles(st, 'left', st.left[1].id, st.left[2].id).outcome).toBe('cancelled');
    expect(combineTwoTiles(st, 'right', st.right[0].id, st.right[1].id).outcome).toBe('combined');

    // Step 2: divide both sides by 2, then click division tiles to simplify!
    expect(applyOperationToBothSides(st, 'div', 2, false).ok).toBe(true);
    expect(st.left[0].kind).toBe('div');
    expect(st.right[0].kind).toBe('div');
    expect(clickSingleTile(st, 'left', st.left[0].id).outcome).toBe('simplified');
    expect(clickSingleTile(st, 'right', st.right[0].id).outcome).toBe('simplified');
    expect(isEquationSolved(st)).toBe(true);
  });

  it('solves a bracket + x-on-both-sides equation: 3(x + 2) = x + 14 (x = 4) and supports Undo', () => {
    const st = createEquationState({
      left: [{ kind: 'bracket', mult: 3, xCoeff: 1, constVal: 2 }],
      right: [
        { kind: 'x', coeff: 1 },
        { kind: 'const', value: 14 },
      ],
      targetX: 4,
    });

    // Hint should tell student to click the bracket first
    expect(getEquationStepHint(st).en.toLowerCase()).toContain('bracket');

    // Expand 3(x + 2) -> 3x, +6
    const expRes = clickSingleTile(st, 'left', st.left[0].id);
    expect(expRes.ok).toBe(true);
    expect(st.left.length).toBe(2);

    // Undo restores bracket!
    expect(undoEquationStep(st)).toBe(true);
    expect(st.left.length).toBe(1);
    expect(st.left[0].kind).toBe('bracket');

    // Re-expand and finish solving
    clickSingleTile(st, 'left', st.left[0].id);
    // Subtract x from both sides
    expect(applyOperationToBothSides(st, 'sub', 1, true).ok).toBe(true);
    // Combine 3x and -x on left
    expect(combineTwoTiles(st, 'left', st.left[0].id, st.left[2].id).outcome).toBe('combined');
    // Cancel x and -x on right
    expect(combineTwoTiles(st, 'right', st.right[0].id, st.right[2].id).outcome).toBe('cancelled');
    // Subtract 6 from both sides
    expect(applyOperationToBothSides(st, 'sub', 6, false).ok).toBe(true);
    expect(combineTwoTiles(st, 'left', st.left[1].id, st.left[2].id).outcome).toBe('cancelled');
    expect(combineTwoTiles(st, 'right', st.right[0].id, st.right[1].id).outcome).toBe('combined');
    // Divide by 2
    expect(applyOperationToBothSides(st, 'div', 2, false).ok).toBe(true);
    clickSingleTile(st, 'left', st.left[0].id);
    clickSingleTile(st, 'right', st.right[0].id);
    expect(isEquationSolved(st)).toBe(true);
  });

  it('validates student-written equations (Phase 1) and turns THEIR equation into solvable balance tiles (Phase 2)', () => {
    // Classic rectangle perimeter: 2(x + 2x) = 36 -> x = 6
    const form1 = parseAndValidateUserEquation('2(x + 2x) = 36', 6);
    expect(form1.valid).toBe(true);
    expect(form1.state).toBeDefined();
    expect(form1.state!.left[0].kind).toBe('bracket');

    // Student writes unsimplified sum form: x + 2x + x + 2x = 36
    const form2 = parseAndValidateUserEquation('x + 2x + x + 2x = 36', 6);
    expect(form2.valid).toBe(true);
    expect(form2.state!.left.length).toBe(4); // 4 clickable x tiles!

    // Swapped sides work too: 36 = 6x
    const form3 = parseAndValidateUserEquation('36 = 6x', 6);
    expect(form3.valid).toBe(true);

    // Wrong equation rejected
    expect(parseAndValidateUserEquation('2x + 2x = 36', 6).valid).toBe(false);
    // Missing x rejected
    expect(parseAndValidateUserEquation('36 = 36', 6).valid).toBe(false);
    // Missing equals rejected
    expect(parseAndValidateUserEquation('6x', 6).valid).toBe(false);

    // Phase 2 solve of student's own written equation `2(x + 2x) = 36`!
    const s = form1.state!;
    expect(clickSingleTile(s, 'left', s.left[0].id).outcome).toBe('expanded');
    expect(applyOperationToBothSides(s, 'div', 6, false).ok).toBe(true);
    clickSingleTile(s, 'left', s.left[0].id);
    clickSingleTile(s, 'right', s.right[0].id);
    expect(isEquationSolved(s)).toBe(true);
  });

  it('requires entering exact mental-math results when cancelling (0), combining (11-3=8), dividing (8:2=4), and expanding brackets (3(x+5) -> 3x+15)', () => {
    const st = createEquationState({
      left: [{ kind: 'bracket', mult: 3, xCoeff: 1, constVal: 5 }],
      right: [{ kind: 'const', value: 27 }],
      targetX: 4,
    });

    // 1. Bracket 3(x + 5) -> must enter xCoeff=3 AND constVal=15!
    const brCh = getSingleTileChallenge(st, 'left', st.left[0].id);
    expect(brCh.ok).toBe(true);
    if (!brCh.ok) throw new Error('expected bracket challenge');
    // Wrong constant (3*5 != 8) must be rejected without mutating!
    expect(verifyAndResolveChallenge(st, brCh.challenge, { xCoeff: 3, constVal: 8 }).ok).toBe(false);
    expect(st.left[0].kind).toBe('bracket');
    // Correct (3x + 15) expands cleanly!
    expect(verifyAndResolveChallenge(st, brCh.challenge, { xCoeff: 3, constVal: 15 }).outcome).toBe('expanded');
    expect(st.left.length).toBe(2);

    // 2. Subtract 15 from both sides -> +15 and -15 must enter 0 to cancel!
    expect(applyOperationToBothSides(st, 'sub', 15, false).ok).toBe(true);
    const cancelCh = getCombineChallenge(st, 'left', st.left[1].id, st.left[2].id);
    expect(cancelCh.ok && 'challenge' in cancelCh).toBe(true);
    if (!cancelCh.ok || !('challenge' in cancelCh)) throw new Error('expected combine challenge');
    expect(verifyAndResolveChallenge(st, cancelCh.challenge, { val: 30 }).ok).toBe(false);
    expect(verifyAndResolveChallenge(st, cancelCh.challenge, { val: 0 }).outcome).toBe('cancelled');

    // 3. Right side 27 - 15 -> must enter 12!
    const rhsCh = getCombineChallenge(st, 'right', st.right[0].id, st.right[1].id);
    expect(rhsCh.ok && 'challenge' in rhsCh).toBe(true);
    if (!rhsCh.ok || !('challenge' in rhsCh)) throw new Error('expected rhs combine');
    expect(verifyAndResolveChallenge(st, rhsCh.challenge, { val: 11 }).ok).toBe(false);
    expect(verifyAndResolveChallenge(st, rhsCh.challenge, { val: 12 }).outcome).toBe('combined');

    // 4. Divide both sides by 3 -> must enter 1 for 3x:3 and 4 for 12:3!
    expect(applyOperationToBothSides(st, 'div', 3, false).ok).toBe(true);
    const divL = getSingleTileChallenge(st, 'left', st.left[0].id);
    const divR = getSingleTileChallenge(st, 'right', st.right[0].id);
    expect(divL.ok && divR.ok).toBe(true);
    if (!divL.ok || !divR.ok) throw new Error('expected div challenges');
    expect(verifyAndResolveChallenge(st, divL.challenge, { val: 3 }).ok).toBe(false);
    expect(verifyAndResolveChallenge(st, divL.challenge, { val: 1 }).outcome).toBe('simplified');
    expect(verifyAndResolveChallenge(st, divR.challenge, { val: 5 }).ok).toBe(false);
    expect(verifyAndResolveChallenge(st, divR.challenge, { val: 4 }).outcome).toBe('simplified');
    expect(isEquationSolved(st)).toBe(true);
  });

  it('allows dividing BOTH sides BEFORE expanding brackets when cleanly divisible (e.g. 3(x+5) = 27 via : 3 -> x+5 = 9)', () => {
    const st = createEquationState({
      left: [{ kind: 'bracket', mult: 3, xCoeff: 1, constVal: 5 }],
      right: [{ kind: 'const', value: 27 }],
      targetX: 4,
    });

    // Divide both sides by 3 BEFORE expanding!
    const divRes = applyOperationToBothSides(st, 'div', 3, false);
    expect(divRes.ok).toBe(true);
    expect(st.left[0].kind).toBe('div-bracket');
    expect(formatTile(st.left[0], true)).toBe('3(x + 5) : 3');

    // Resolve left: 3(x + 5) : 3 = 1 · (x + 5) -> brackets drop into x and +5!
    const chL = getSingleTileChallenge(st, 'left', st.left[0].id);
    expect(chL.ok).toBe(true);
    if (!chL.ok || chL.challenge.kind !== 'div') throw new Error('expected div-bracket challenge');
    expect(chL.challenge.bracketSuffix).toBe('· (x + 5)');
    expect(verifyAndResolveChallenge(st, chL.challenge, { val: 3 }).ok).toBe(false);
    expect(verifyAndResolveChallenge(st, chL.challenge, { val: 1 }).outcome).toBe('simplified');
    expect(st.left.length).toBe(2);
    expect(formatTile(st.left[0], true)).toBe('x');
    expect(formatTile(st.left[1], false)).toBe('+ 5');

    // Resolve right: 27 : 3 = 9
    const chR = getSingleTileChallenge(st, 'right', st.right[0].id);
    expect(chR.ok).toBe(true);
    if (!chR.ok) throw new Error('expected rhs div');
    expect(verifyAndResolveChallenge(st, chR.challenge, { val: 9 }).outcome).toBe('simplified');

    // Finish: subtract 5 from both sides -> x = 4!
    expect(applyOperationToBothSides(st, 'sub', 5, false).ok).toBe(true);
    const cL = getCombineChallenge(st, 'left', st.left[1].id, st.left[2].id);
    const cR = getCombineChallenge(st, 'right', st.right[0].id, st.right[1].id);
    if (!cL.ok || !('challenge' in cL) || !cR.ok || !('challenge' in cR)) throw new Error('expected combine');
    expect(verifyAndResolveChallenge(st, cL.challenge, { val: 0 }).outcome).toBe('cancelled');
    expect(verifyAndResolveChallenge(st, cR.challenge, { val: 4 }).outcome).toBe('combined');
    expect(isEquationSolved(st)).toBe(true);

    // Also test partial division: 6(x + 2) = 18 via : 2 -> 3(x + 2) = 9
    const st2 = createEquationState({
      left: [{ kind: 'bracket', mult: 6, xCoeff: 1, constVal: 2 }],
      right: [{ kind: 'const', value: 18 }],
      targetX: 1,
    });
    expect(applyOperationToBothSides(st2, 'div', 2, false).ok).toBe(true);
    const ch2 = getSingleTileChallenge(st2, 'left', st2.left[0].id);
    if (!ch2.ok) throw new Error('expected partial div-bracket');
    expect(verifyAndResolveChallenge(st2, ch2.challenge, { val: 3 }).outcome).toBe('simplified');
    expect(formatTile(st2.left[0], true)).toBe('3(x + 2)');
  });

  it('guarantees strict monotonic difficulty scaling on g7-equations & 2-phase modeling on g7-word-equations', () => {
    const eqSpell = CURRICULUM_SPELLS.find((s) => s.id === 'g7-equations')!;
    const wordEqSpell = CURRICULUM_SPELLS.find((s) => s.id === 'g7-word-equations')!;
    expect(eqSpell).toBeDefined();
    expect(wordEqSpell).toBeDefined();

    for (let i = 0; i < 15; i++) {
      // -1: 1-step (coeff 1, no brackets, no x on right, never hijacked by word problem)
      const rMinus1 = eqSpell.generate(-1);
      expect(rMinus1.riddleStyle).not.toBe('word-problem');
      expect(rMinus1.expected.kind).toBe('equation');
      expect(rMinus1.expected.equationSpec!.left.some((t) => t.kind === 'x' && t.coeff === 1)).toBe(true);
      expect(rMinus1.expected.equationSpec!.right.some((t) => t.kind === 'x')).toBe(false);

      // 0: 2-step (coeff >= 2, no brackets, no x on right, never hijacked by word problem)
      const rZero = eqSpell.generate(0);
      expect(rZero.riddleStyle).not.toBe('word-problem');
      expect(rZero.expected.kind).toBe('equation');
      expect(rZero.expected.equationSpec!.left.some((t) => t.kind === 'x' && t.coeff >= 2)).toBe(true);
      expect(rZero.expected.equationSpec!.right.some((t) => t.kind === 'x')).toBe(false);

      // +1: x on BOTH sides, no brackets
      const rPlus1 = eqSpell.generate(1);
      expect(rPlus1.expected.kind).toBe('equation');
      expect(rPlus1.expected.equationSpec!.left.some((t) => t.kind === 'x')).toBe(true);
      expect(rPlus1.expected.equationSpec!.right.some((t) => t.kind === 'x')).toBe(true);

      // +2: brackets + x on both sides!
      const rPlus2 = eqSpell.generate(2);
      expect(rPlus2.expected.kind).toBe('equation');
      expect(rPlus2.expected.equationSpec!.left.some((t) => t.kind === 'bracket')).toBe(true);
      expect(rPlus2.expected.equationSpec!.right.some((t) => t.kind === 'x')).toBe(true);

      // g7-word-equations: ALWAYS requires writing equation first & sampleEquation validates!
      for (const lvl of [-1, 0, 1, 2] as const) {
        const wr = wordEqSpell.generate(lvl);
        expect(wr.riddleStyle).toBe('word-problem');
        expect(wr.expected.kind).toBe('equation');
        const spec = wr.expected.equationSpec!;
        expect(spec.requireWriteFirst).toBe(true);
        expect(spec.sampleEquation).toBeTruthy();
        const check = parseAndValidateUserEquation(spec.sampleEquation!, spec.targetX);
        expect(check.valid, `sampleEquation "${spec.sampleEquation}" failed for targetX=${spec.targetX}`).toBe(true);
      }
    }
  });
});
