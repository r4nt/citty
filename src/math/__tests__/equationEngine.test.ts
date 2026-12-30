import { describe, expect, it } from 'vitest';
import { CURRICULUM_SPELLS, generateWordProblem } from '../curriculum';
import {
  applyOperationToBothSides,
  applyOperationToSide,
  clickSingleTile,
  combineTwoTiles,
  computeScaleTilt,
  createEquationState,
  createTermSimplifyState,
  flipTrayCard,
  formatTile,
  formatTrayCard,
  generateBalanceTrayCards,
  getCombineChallenge,
  getEquationStepHint,
  getGuidedCoachStep,
  getSingleTileChallenge,
  getTermStepHint,
  GuidedCoachUiSnapshot,
  isEquationSolved,
  isRemovableZeroTile,
  isTermFullySimplified,
  parseAndValidateUserEquation,
  parseRatInput,
  rat,
  serializeSimplifiedTerm,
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

    // Cancel -5 and +5 on left side -> keeps explicit + 0 tile, then single-click + 0 vanishes it!
    const cancelRes = combineTwoTiles(st, 'left', st.left[1].id, st.left[2].id);
    expect(cancelRes.ok).toBe(true);
    expect(cancelRes.outcome).toBe('cancelled');
    expect(st.left.length).toBe(2); // x, + 0
    expect(formatTile(st.left[1], false)).toBe('+ 0');
    expect(isRemovableZeroTile(st.left, st.left[1])).toBe(true);
    expect(clickSingleTile(st, 'left', st.left[1].id).outcome).toBe('zero-vanished');
    expect(st.left.length).toBe(1);
    expect(formatTile(st.left[0], true)).toBe('x');

    // Combine 20 and +5 on right side!
    const combRes = combineTwoTiles(st, 'right', st.right[0].id, st.right[1].id);
    expect(combRes.ok).toBe(true);
    expect(combRes.outcome).toBe('combined');
    expect(isEquationSolved(st)).toBe(true);
  });

  it('solves a 2-step equation (2x + 3 = 11) and rejects combining unlike terms', () => {
    const st = createEquationState({
      left: [
        { kind: 'x', coeff: 2 },
        { kind: 'const', value: 3 },
      ],
      right: [{ kind: 'const', value: 11 }],
      targetX: 4,
    });

    // Reject combining unlike terms (2x and +3)
    expect(combineTwoTiles(st, 'left', st.left[0].id, st.left[1].id).ok).toBe(false);

    // Step 1: subtract 3 from both sides
    expect(applyOperationToBothSides(st, 'sub', 3, false).ok).toBe(true);
    expect(combineTwoTiles(st, 'left', st.left[1].id, st.left[2].id).outcome).toBe('cancelled');
    expect(clickSingleTile(st, 'left', st.left[1].id).outcome).toBe('zero-vanished');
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
    // Cancel x and -x on right -> leaves 0 + 14 -> tap 0 away -> 14
    expect(combineTwoTiles(st, 'right', st.right[0].id, st.right[2].id).outcome).toBe('cancelled');
    expect(clickSingleTile(st, 'right', st.right[0].id).outcome).toBe('zero-vanished');
    // Subtract 6 from both sides
    expect(applyOperationToBothSides(st, 'sub', 6, false).ok).toBe(true);
    expect(combineTwoTiles(st, 'left', st.left[1].id, st.left[2].id).outcome).toBe('cancelled');
    expect(clickSingleTile(st, 'left', st.left[1].id).outcome).toBe('zero-vanished');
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
    expect(brCh.ok && 'challenge' in brCh).toBe(true);
    if (!brCh.ok || !('challenge' in brCh)) throw new Error('expected bracket challenge');
    // Wrong constant (3*5 != 8) must be rejected without mutating!
    expect(verifyAndResolveChallenge(st, brCh.challenge, { xCoeff: 3, constVal: 8 }).ok).toBe(false);
    expect(st.left[0].kind).toBe('bracket');
    // Correct (3x + 15) expands cleanly!
    expect(verifyAndResolveChallenge(st, brCh.challenge, { xCoeff: 3, constVal: 15 }).outcome).toBe('expanded');
    expect(st.left.length).toBe(2);

    // 2. Subtract 15 from both sides -> +15 and -15 auto-cancel to + 0 (no typing 0!), then 1-click removes + 0!
    expect(applyOperationToBothSides(st, 'sub', 15, false).ok).toBe(true);
    const cancelCh = getCombineChallenge(st, 'left', st.left[1].id, st.left[2].id);
    expect(cancelCh.ok && 'autoZero' in cancelCh && cancelCh.autoZero).toBe(true);
    expect(combineTwoTiles(st, 'left', st.left[1].id, st.left[2].id).outcome).toBe('cancelled');
    expect(formatTile(st.left[1], false)).toBe('+ 0');
    const zeroCh = getSingleTileChallenge(st, 'left', st.left[1].id);
    expect(zeroCh.ok && 'autoZero' in zeroCh && zeroCh.autoZero).toBe(true);
    expect(clickSingleTile(st, 'left', st.left[1].id).outcome).toBe('zero-vanished');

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
    expect(divL.ok && 'challenge' in divL && divR.ok && 'challenge' in divR).toBe(true);
    if (!divL.ok || !('challenge' in divL) || !divR.ok || !('challenge' in divR)) {
      throw new Error('expected div challenges');
    }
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
    expect(chL.ok && 'challenge' in chL).toBe(true);
    if (!chL.ok || !('challenge' in chL) || chL.challenge.kind !== 'div') throw new Error('expected div-bracket challenge');
    expect(chL.challenge.bracketSuffix).toBe('· (x + 5)');
    expect(verifyAndResolveChallenge(st, chL.challenge, { val: 3 }).ok).toBe(false);
    expect(verifyAndResolveChallenge(st, chL.challenge, { val: 1 }).outcome).toBe('simplified');
    expect(st.left.length).toBe(2);
    expect(formatTile(st.left[0], true)).toBe('x');
    expect(formatTile(st.left[1], false)).toBe('+ 5');

    // Resolve right: 27 : 3 = 9
    const chR = getSingleTileChallenge(st, 'right', st.right[0].id);
    expect(chR.ok && 'challenge' in chR).toBe(true);
    if (!chR.ok || !('challenge' in chR)) throw new Error('expected rhs div');
    expect(verifyAndResolveChallenge(st, chR.challenge, { val: 9 }).outcome).toBe('simplified');

    // Finish: subtract 5 from both sides -> +5 and -5 auto-cancel to + 0 -> tap + 0 away -> x = 4!
    expect(applyOperationToBothSides(st, 'sub', 5, false).ok).toBe(true);
    const cL = getCombineChallenge(st, 'left', st.left[1].id, st.left[2].id);
    const cR = getCombineChallenge(st, 'right', st.right[0].id, st.right[1].id);
    expect(cL.ok && 'autoZero' in cL).toBe(true);
    if (!cR.ok || !('challenge' in cR)) throw new Error('expected rhs combine');
    expect(combineTwoTiles(st, 'left', st.left[1].id, st.left[2].id).outcome).toBe('cancelled');
    expect(clickSingleTile(st, 'left', st.left[1].id).outcome).toBe('zero-vanished');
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
    if (!ch2.ok || !('challenge' in ch2)) throw new Error('expected partial div-bracket');
    expect(verifyAndResolveChallenge(st2, ch2.challenge, { val: 3 }).outcome).toBe('simplified');
    expect(formatTile(st2.left[0], true)).toBe('3(x + 2)');
  });

  it('creates a 1/3 · (x + 14) tile when dividing 3(x + 2) = x + 14 by 3 and solves cleanly with exact fractions!', () => {
    const st = createEquationState({
      left: [{ kind: 'bracket', mult: 3, xCoeff: 1, constVal: 2 }],
      right: [
        { kind: 'x', coeff: 1 },
        { kind: 'const', value: 14 },
      ],
      targetX: 4,
    });

    // Divide BOTH sides by 3 immediately!
    expect(applyOperationToBothSides(st, 'div', 3, false).ok).toBe(true);
    expect(formatTile(st.left[0], true)).toBe('3(x + 2) : 3');
    expect(st.right.length).toBe(1);
    expect(st.right[0].kind).toBe('bracket');
    expect(formatTile(st.right[0], true)).toBe('1/3 · (x + 14)');

    // Simplify left: 3(x + 2) : 3 -> enter 1 -> x and +2
    const divL = getSingleTileChallenge(st, 'left', st.left[0].id);
    if (!divL.ok || !('challenge' in divL)) throw new Error('expected left div-bracket');
    expect(verifyAndResolveChallenge(st, divL.challenge, { val: 1 }).outcome).toBe('simplified');
    expect(formatTile(st.left[0], true)).toBe('x');
    expect(formatTile(st.left[1], false)).toBe('+ 2');

    // Expand right: 1/3 · (x + 14) -> enter 1/3 and 14/3!
    const brR = getSingleTileChallenge(st, 'right', st.right[0].id);
    if (!brR.ok || !('challenge' in brR)) throw new Error('expected fraction bracket challenge');
    const p13 = parseRatInput('1/3')!;
    const p143 = parseRatInput('14/3')!;
    expect(p13.isSimplified && p143.isSimplified).toBe(true);
    expect(
      verifyAndResolveChallenge(st, brR.challenge, {
        xCoeff: p13.rat,
        xSimplified: p13.isSimplified,
        constVal: p143.rat,
        constSimplified: p143.isSimplified,
      }).outcome,
    ).toBe('expanded');
    expect(formatTile(st.right[0], true)).toBe('(1/3)x');
    expect(formatTile(st.right[1], false)).toBe('+ 14/3');

    // Subtract (1/3)x from both sides!
    expect(applyOperationToBothSides(st, 'sub', rat(1, 3), true).ok).toBe(true);
    const combXL = getCombineChallenge(st, 'left', st.left[0].id, st.left[2].id);
    const combXR = getCombineChallenge(st, 'right', st.right[0].id, st.right[2].id);
    expect(combXR.ok && 'autoZero' in combXR).toBe(true);
    if (!combXL.ok || !('challenge' in combXL)) {
      throw new Error('expected x combine');
    }
    expect(verifyAndResolveChallenge(st, combXL.challenge, { val: rat(2, 3) }).outcome).toBe('combined');
    expect(combineTwoTiles(st, 'right', st.right[0].id, st.right[2].id).outcome).toBe('cancelled');
    expect(clickSingleTile(st, 'right', st.right[0].id).outcome).toBe('zero-vanished');

    // Subtract 2 from both sides!
    expect(applyOperationToBothSides(st, 'sub', 2, false).ok).toBe(true);
    const combCL = getCombineChallenge(st, 'left', st.left[1].id, st.left[2].id);
    const combCR = getCombineChallenge(st, 'right', st.right[0].id, st.right[1].id);
    expect(combCL.ok && 'autoZero' in combCL).toBe(true);
    if (!combCR.ok || !('challenge' in combCR)) {
      throw new Error('expected const combine');
    }
    expect(combineTwoTiles(st, 'left', st.left[1].id, st.left[2].id).outcome).toBe('cancelled');
    expect(clickSingleTile(st, 'left', st.left[1].id).outcome).toBe('zero-vanished');
    expect(verifyAndResolveChallenge(st, combCR.challenge, { val: rat(8, 3) }).outcome).toBe('combined');

    // Now we have (2/3)x = 8/3! Multiply both sides by 3 to clear denominators!
    expect(applyOperationToBothSides(st, 'mul', 3, false).ok).toBe(true);
    const mulL = getSingleTileChallenge(st, 'left', st.left[0].id);
    const mulR = getSingleTileChallenge(st, 'right', st.right[0].id);
    if (!mulL.ok || !('challenge' in mulL) || !mulR.ok || !('challenge' in mulR)) {
      throw new Error('expected mul challenges');
    }
    // Unsimplified fraction "6/3" should be gently rejected!
    const unsimp = parseRatInput('6/3')!;
    expect(unsimp.isSimplified).toBe(false);
    expect(
      verifyAndResolveChallenge(st, mulL.challenge, {
        val: unsimp.rat,
        valSimplified: unsimp.isSimplified,
      }).ok,
    ).toBe(false);
    // Simplified "2" and "8" succeed!
    expect(verifyAndResolveChallenge(st, mulL.challenge, { val: 2 }).outcome).toBe('simplified');
    expect(verifyAndResolveChallenge(st, mulR.challenge, { val: 8 }).outcome).toBe('simplified');

    // Final step: divide by 2 -> x = 4!
    expect(applyOperationToBothSides(st, 'div', 2, false).ok).toBe(true);
    const finL = getSingleTileChallenge(st, 'left', st.left[0].id);
    const finR = getSingleTileChallenge(st, 'right', st.right[0].id);
    if (!finL.ok || !('challenge' in finL) || !finR.ok || !('challenge' in finR)) {
      throw new Error('expected final div');
    }
    expect(verifyAndResolveChallenge(st, finL.challenge, { val: 1 }).outcome).toBe('simplified');
    expect(verifyAndResolveChallenge(st, finR.challenge, { val: 4 }).outcome).toBe('simplified');
    expect(isEquationSolved(st)).toBe(true);
  });

  it('tilts the scale on one-sided card drops, balances on matching 2nd drop, flips tray cards, and auto-simplifies 0 · 30 -> 0 & + 0 -> gone', () => {
    const st = createEquationState({
      left: [
        { kind: 'x', coeff: 3 },
        { kind: 'const', value: -5 },
      ],
      right: [{ kind: 'const', value: 25 }],
      targetX: 10,
    });

    // Initially level
    expect(computeScaleTilt(st)).toEqual({ angleDeg: 0, balanced: true, heavierSide: null });

    // Pre-made tray cards include +5, +25, +3x, and :3 (all flippable!)
    const cards = generateBalanceTrayCards(st);
    const fiveCard = cards.find((c) => c.family === 'addsub' && !c.isXTerm && c.val.n === 5)!;
    const div3Card = cards.find((c) => c.family === 'muldiv' && c.val.n === 3)!;
    expect(formatTrayCard(fiveCard)).toBe('+ 5');
    expect(formatTrayCard(flipTrayCard(fiveCard))).toBe('− 5');
    expect(formatTrayCard(div3Card)).toBe(': 3');
    expect(formatTrayCard(flipTrayCard(div3Card))).toBe('· 3');

    // Drop −5 on left -> left gets lighter -> left pan rises (angleDeg > 0, right heavier!)
    expect(applyOperationToSide(st, 'left', 'sub', 5, false).outcome).toBe('tilted');
    const tiltLighter = computeScaleTilt(st);
    expect(tiltLighter.balanced).toBe(false);
    expect(tiltLighter.heavierSide).toBe('right');
    expect(tiltLighter.angleDeg).toBeGreaterThan(0);

    // Undo pops off the tilted drop cleanly!
    expect(undoEquationStep(st)).toBe(true);
    expect(computeScaleTilt(st).balanced).toBe(true);

    // Drop +5 on left -> left gets heavier -> left pan sinks (angleDeg < 0, left heavier!)
    expect(applyOperationToSide(st, 'left', 'add', 5, false).outcome).toBe('tilted');
    const tiltHeavier = computeScaleTilt(st);
    expect(tiltHeavier.balanced).toBe(false);
    expect(tiltHeavier.heavierSide).toBe('left');
    expect(tiltHeavier.angleDeg).toBeLessThan(0);

    // Rejects dropping again on left, rejects wrong card on right, and blocks tile clicks while tilted!
    expect(applyOperationToSide(st, 'left', 'add', 5, false).ok).toBe(false);
    expect(applyOperationToSide(st, 'right', 'sub', 5, false).ok).toBe(false);
    expect(getCombineChallenge(st, 'left', st.left[1].id, st.left[2].id).ok).toBe(false);

    // Dropping matching +5 on right snaps the scale back to level!
    expect(applyOperationToSide(st, 'right', 'add', 5, false).outcome).toBe('applied');
    expect(computeScaleTilt(st)).toEqual({ angleDeg: 0, balanced: true, heavierSide: null });

    // Cancel −5 and +5 -> keeps `+ 0` on left (no typing 0!)
    expect(combineTwoTiles(st, 'left', st.left[1].id, st.left[2].id).outcome).toBe('cancelled');
    expect(formatTile(st.left[1], false)).toBe('+ 0');

    // Multiply BOTH sides by 30 WHILE `+ 0` is still on the left -> produces `+ 0 · 30`!
    expect(applyOperationToSide(st, 'left', 'mul', 30, false).outcome).toBe('tilted');
    expect(applyOperationToSide(st, 'right', 'mul', 30, false).outcome).toBe('applied');
    expect(formatTile(st.left[1], false)).toBe('+ 0 · 30');

    // Clicking `0 · 30` simplifies straight to `0` without typing 0!
    const zeroMulCh = getSingleTileChallenge(st, 'left', st.left[1].id);
    expect(zeroMulCh.ok && 'autoZero' in zeroMulCh && zeroMulCh.autoZero).toBe(true);
    expect(clickSingleTile(st, 'left', st.left[1].id).outcome).toBe('simplified');
    expect(formatTile(st.left[1], false)).toBe('+ 0');

    // Clicking `+ 0` makes it vanish cleanly!
    expect(clickSingleTile(st, 'left', st.left[1].id).outcome).toBe('zero-vanished');
    expect(st.left.length).toBe(1);
  });

  it('walks through the entire Teacher Demo for 3x − 5 = 25 via getGuidedCoachStep demoActions (drag-twice tray + 1-tap zero) from start to confirm-solved', () => {
    const st = createEquationState({
      left: [
        { kind: 'x', coeff: 3 },
        { kind: 'const', value: -5 },
      ],
      right: [{ kind: 'const', value: 25 }],
      targetX: 10,
    });

    const trayOverrides = new Map<string, 'add' | 'sub' | 'mul' | 'div'>();
    const getTray = () =>
      generateBalanceTrayCards(st).map((c) => {
        const ov = trayOverrides.get(c.id);
        return ov ? { ...c, op: ov } : c;
      });

    const ui: GuidedCoachUiSnapshot = {
      activeOp: null,
      opValueText: '',
      opIsX: false,
      selectedTile: null,
      pendingChallenge: null,
      resSlot1: '',
      resSlot2: '',
      resActiveSlot: 1,
      solvedReady: false,
      trayCards: getTray(),
    };

    let steps = 0;
    let confirmed = false;
    while (!confirmed && steps++ < 40) {
      ui.trayCards = getTray();
      const coach = getGuidedCoachStep(st, ui, true);
      expect(coach.instruction.de.length).toBeGreaterThan(10);
      expect(coach.instruction.en.length).toBeGreaterThan(10);
      const act = coach.demoAction;
      expect(act, `Missing demoAction at step ${steps}`).toBeDefined();
      if (!act) break;

      if (act.kind === 'flip-card') {
        const card = ui.trayCards.find((c) => c.id === act.cardId)!;
        trayOverrides.set(card.id, flipTrayCard(card).op);
      } else if (act.kind === 'drop-card') {
        const res = applyOperationToSide(st, act.side, act.op, act.val, act.isXTerm);
        expect(res.ok).toBe(true);
        if (res.outcome === 'applied') trayOverrides.clear();
        ui.selectedTile = null;
      } else if (act.kind === 'click-tile') {
        const tile = st[act.side].find((t) => t.id === act.tileId)!;
        if (
          isRemovableZeroTile(st[act.side], tile) ||
          tile.kind === 'div' ||
          tile.kind === 'bracket' ||
          tile.kind === 'div-bracket' ||
          tile.kind === 'mul' ||
          tile.kind === 'mul-bracket'
        ) {
          const ch = getSingleTileChallenge(st, act.side, act.tileId);
          expect(ch.ok).toBe(true);
          if (ch.ok && 'autoZero' in ch) {
            expect(clickSingleTile(st, act.side, act.tileId).ok).toBe(true);
          } else if (ch.ok && 'challenge' in ch) {
            ui.pendingChallenge = ch.challenge;
            ui.resSlot1 = '';
            ui.resSlot2 = '';
          }
        } else if (!ui.selectedTile || ui.selectedTile.side !== act.side) {
          ui.selectedTile = { side: act.side, id: act.tileId };
        } else {
          const comb = getCombineChallenge(st, act.side, ui.selectedTile.id, act.tileId);
          expect(comb.ok).toBe(true);
          if (comb.ok && ('autoZero' in comb || 'autoDropZero' in comb)) {
            expect(combineTwoTiles(st, act.side, ui.selectedTile.id, act.tileId).ok).toBe(true);
            ui.selectedTile = null;
          } else if (comb.ok && 'challenge' in comb) {
            ui.pendingChallenge = comb.challenge;
            ui.selectedTile = null;
            ui.resSlot1 = '';
            ui.resSlot2 = '';
          }
        }
      } else if (act.kind === 'fill-resolve') {
        ui.resSlot1 = act.slot1;
        if (act.slot2 !== undefined) ui.resSlot2 = act.slot2;
      } else if (act.kind === 'submit-resolve') {
        const ch = ui.pendingChallenge!;
        const p1 = parseRatInput(ui.resSlot1)!;
        expect(
          verifyAndResolveChallenge(st, ch, {
            val: p1.rat,
            valSimplified: p1.isSimplified,
          }).ok,
        ).toBe(true);
        ui.pendingChallenge = null;
        ui.resSlot1 = '';
        ui.resSlot2 = '';
        if (isEquationSolved(st)) ui.solvedReady = true;
      } else if (act.kind === 'confirm-solved') {
        expect(isEquationSolved(st)).toBe(true);
        confirmed = true;
      }
    }

    expect(confirmed).toBe(true);
    expect(steps).toBeGreaterThanOrEqual(10);

    // Also verify Grade 3 Mystery Number Scale intro spell & Teacher Demo cards exist!
    const g3Intro = CURRICULUM_SPELLS.find((s) => s.id === 'g3-balance-intro')!;
    expect(g3Intro).toBeDefined();
    expect(g3Intro.explanationCards.some((c) => c.equationDemo !== undefined)).toBe(true);
    const calmRiddle = g3Intro.generate(-1);
    expect(calmRiddle.expected.kind).toBe('equation');
    expect(calmRiddle.expected.equationSpec?.autoGuided).toBe(true);
  });

  it('guarantees strict monotonic difficulty scaling on g7-equations & unified 2-phase Write-First Story Mode on both g3-balance-intro and g7-equations', () => {
    const eqSpell = CURRICULUM_SPELLS.find((s) => s.id === 'g7-equations')!;
    expect(eqSpell).toBeDefined();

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

      // BOTH g3-balance-intro AND g7-equations Story Mode ALWAYS require writing the equation first!
      for (const storyId of ['g3-balance-intro', 'g7-equations'] as const) {
        for (const lvl of [-1, 0, 1, 2] as const) {
          const wr = generateWordProblem(storyId, lvl)!;
          expect(wr).not.toBeNull();
          expect(wr.riddleStyle).toBe('word-problem');
          expect(wr.expected.kind).toBe('equation');
          const spec = wr.expected.equationSpec!;
          expect(spec.requireWriteFirst).toBe(true);
          expect(spec.sampleEquation).toBeTruthy();
          const check = parseAndValidateUserEquation(spec.sampleEquation!, spec.targetX);
          expect(
            check.valid,
            `${storyId} (${lvl}) sampleEquation "${spec.sampleEquation}" failed for targetX=${spec.targetX}`,
          ).toBe(true);
        }
      }
    }
  });

  it('produces contextual step hints for every equation state (combine x, combine const, fractions, x both sides, isolate, divide, solved)', () => {
    // 1. Two x tiles on same side
    const sX = createEquationState({
      left: [
        { kind: 'x', coeff: 3 },
        { kind: 'x', coeff: -1 },
      ],
      right: [{ kind: 'const', value: 8 }],
      targetX: 4,
    });
    expect(getEquationStepHint(sX).en.toLowerCase()).toContain('x-tiles');

    // 2. Two const tiles on same side
    const sC = createEquationState({
      left: [
        { kind: 'x', coeff: 1 },
        { kind: 'const', value: 3 },
        { kind: 'const', value: -3 },
      ],
      right: [{ kind: 'const', value: 10 }],
      targetX: 10,
    });
    expect(getEquationStepHint(sC).en.toLowerCase()).toContain('number tiles');

    // 3. Fractional denominator remaining: 2x = 8 divided by 3 -> (2/3)x = 8/3
    const sFrac = createEquationState({
      left: [{ kind: 'x', coeff: 2 }],
      right: [{ kind: 'const', value: 8 }],
      targetX: 4,
    });
    expect(applyOperationToBothSides(sFrac, 'div', 3, false).ok).toBe(true);
    clickSingleTile(sFrac, 'left', sFrac.left[0].id);
    clickSingleTile(sFrac, 'right', sFrac.right[0].id);
    expect(getEquationStepHint(sFrac).en).toContain('3');

    // 4. x on both sides (positive and negative smaller coeff)
    const sBoth = createEquationState({
      left: [
        { kind: 'x', coeff: 5 },
        { kind: 'const', value: -2 },
      ],
      right: [
        { kind: 'x', coeff: 2 },
        { kind: 'const', value: 7 },
      ],
      targetX: 3,
    });
    expect(getEquationStepHint(sBoth).en).toContain('− 2x');

    const sBothNeg = createEquationState({
      left: [{ kind: 'x', coeff: -2 }],
      right: [
        { kind: 'x', coeff: 4 },
        { kind: 'const', value: -12 },
      ],
      targetX: 2,
    });
    expect(getEquationStepHint(sBothNeg).en).toContain('+ 2x');

    // 5. Constant next to x
    const sConst = createEquationState({
      left: [
        { kind: 'x', coeff: 2 },
        { kind: 'const', value: 5 },
      ],
      right: [{ kind: 'const', value: 13 }],
      targetX: 4,
    });
    expect(getEquationStepHint(sConst).en).toContain('− 5');

    // 6. Coefficient on x only
    const sDiv = createEquationState({
      left: [{ kind: 'x', coeff: 3 }],
      right: [{ kind: 'const', value: 15 }],
      targetX: 5,
    });
    expect(getEquationStepHint(sDiv).en).toContain(': 3');

    // 7. Already solved fallback
    const sSolved = createEquationState({
      left: [{ kind: 'x', coeff: 1 }],
      right: [{ kind: 'const', value: 5 }],
      targetX: 5,
    });
    expect(getEquationStepHint(sSolved).en.toLowerCase()).toContain('scale');
  });

  it('coaches brackets, x-on-both-sides, two-slot expansion, and non-reveal practice mode via getGuidedCoachStep', () => {
    const st = createEquationState({
      left: [{ kind: 'bracket', mult: 3, xCoeff: 1, constVal: 2 }],
      right: [
        { kind: 'x', coeff: 1 },
        { kind: 'const', value: 14 },
      ],
      targetX: 4,
    });

    const ui: GuidedCoachUiSnapshot = {
      activeOp: null,
      opValueText: '',
      opIsX: false,
      selectedTile: null,
      pendingChallenge: null,
      resSlot1: '',
      resSlot2: '',
      resActiveSlot: 1,
      solvedReady: false,
    };

    // Step 1: should point to bracket tile
    const s1 = getGuidedCoachStep(st, ui, true);
    expect(s1.demoAction?.kind).toBe('click-tile');
    const brCh = getSingleTileChallenge(st, 'left', st.left[0].id);
    if (!brCh.ok || !('challenge' in brCh)) throw new Error('expected bracket challenge');
    ui.pendingChallenge = brCh.challenge;

    // Non-reveal mode for bracket challenge
    const sBracketNoReveal = getGuidedCoachStep(st, ui, false);
    expect(sBracketNoReveal.instruction.en.toLowerCase()).toContain('expand');

    // Reveal mode: fill slots, then submit-resolve
    const sBracketFill = getGuidedCoachStep(st, ui, true);
    expect(sBracketFill.demoAction).toEqual({ kind: 'fill-resolve', slot1: '3', slot2: '6' });
    ui.resSlot1 = '3';
    ui.resSlot2 = '6';
    const sBracketSubmit = getGuidedCoachStep(st, ui, true);
    expect(sBracketSubmit.demoAction?.kind).toBe('submit-resolve');
    expect(verifyAndResolveChallenge(st, brCh.challenge, { xCoeff: 3, constVal: 6 }).ok).toBe(true);
    ui.pendingChallenge = null;
    ui.resSlot1 = '';
    ui.resSlot2 = '';

    // Now 3x + 6 = x + 14 -> x on both sides!
    const sOp = getGuidedCoachStep(st, ui, true);
    expect(sOp.demoAction).toEqual({ kind: 'set-op', op: 'sub' });
    ui.activeOp = 'sub';

    // Needs x toggle!
    const sToggleX = getGuidedCoachStep(st, ui, true);
    expect(sToggleX.demoAction).toEqual({ kind: 'toggle-x', on: true });
    ui.opIsX = true;

    // Non-reveal mode when entering op value
    ui.opValueText = '99';
    const sNoRevealVal = getGuidedCoachStep(st, ui, false);
    expect(sNoRevealVal.instruction.en).toContain('x');

    // Apply -x to both sides
    ui.opValueText = '1';
    expect(getGuidedCoachStep(st, ui, true).demoAction?.kind).toBe('apply-op');
    expect(applyOperationToBothSides(st, 'sub', 1, true).ok).toBe(true);
    ui.activeOp = null;
    ui.opValueText = '';
    ui.opIsX = false;

    // Select second matching tile (tB) first -> coach should highlight tA
    ui.selectedTile = { side: 'left', id: st.left[2].id };
    const sSecondTile = getGuidedCoachStep(st, ui, true);
    expect(sSecondTile.highlightTileIds).toEqual([st.left[0].id]);

    // Non-reveal mode for combine challenge
    const comb = getCombineChallenge(st, 'left', st.left[0].id, st.left[2].id);
    if (!comb.ok || !('challenge' in comb)) throw new Error('expected combine');
    ui.selectedTile = null;
    ui.pendingChallenge = comb.challenge;
    expect(getGuidedCoachStep(st, ui, false).instruction.en).toContain('Resolve');
  });

  it('handles parser edge cases (unary +/-, explicit *, decimals, invalid/non-linear), auto-drop zero tiles, and invalid operation guards', () => {
    // Explicit * and unary signs
    expect(parseAndValidateUserEquation('3 * (x + 2) = +18', 4).valid).toBe(true);
    expect(parseAndValidateUserEquation('-2x + 10 = 4', 3).valid).toBe(true);
    expect(parseAndValidateUserEquation('0.5x = 2', 4).valid).toBe(true);
    expect(parseAndValidateUserEquation('x = 5', 5).valid).toBe(true);
    // Reject non-linear (quadratic), malformed, empty, and multiple equals
    expect(parseAndValidateUserEquation('x * x = 9', 3).valid).toBe(false);
    expect(parseAndValidateUserEquation('2x + = 4', 2).valid).toBe(false);
    expect(parseAndValidateUserEquation('a = b = c', 1).valid).toBe(false);
    expect(parseAndValidateUserEquation('2 * (x + 1 = 6', 2).valid).toBe(false);

    // Invalid operations on both sides (div/mul/add/sub by 0, huge factor)
    const st = createEquationState({
      left: [
        { kind: 'x', coeff: 2 },
        { kind: 'const', value: 0 },
        { kind: 'const', value: 4 },
      ],
      right: [{ kind: 'const', value: 12 }],
      targetX: 4,
    });
    expect(applyOperationToBothSides(st, 'div', 0, false).ok).toBe(false);
    expect(applyOperationToBothSides(st, 'mul', 0, false).ok).toBe(false);
    expect(applyOperationToBothSides(st, 'add', 0, false).ok).toBe(false);
    expect(applyOperationToBothSides(st, 'sub', 0, true).ok).toBe(false);
    expect(applyOperationToBothSides(st, 'div', 2, true).ok).toBe(false);

    // Zero tile auto-drop with x tile in both getCombineChallenge and combineTwoTiles
    const autoDrop = getCombineChallenge(st, 'left', st.left[1].id, st.left[0].id);
    expect(autoDrop.ok && 'autoDropZero' in autoDrop && autoDrop.autoDropZero).toBe(true);
    expect(combineTwoTiles(st, 'left', st.left[1].id, st.left[0].id).outcome).toBe('cancelled');
    // Unlike terms (x + non-zero const) rejected by getCombineChallenge
    expect(getCombineChallenge(st, 'left', st.left[0].id, st.left[1].id).ok).toBe(false);

    // Zero tile as second operand (x + 0) in combineTwoTiles
    const stZeroB = createEquationState({
      left: [
        { kind: 'x', coeff: 1 },
        { kind: 'const', value: 0 },
      ],
      right: [{ kind: 'const', value: 4 }],
      targetX: 4,
    });
    expect(combineTwoTiles(stZeroB, 'left', stZeroB.left[0].id, stZeroB.left[1].id).outcome).toBe('cancelled');

    // Single tile click on plain const/x tile returns ok: false
    expect(getSingleTileChallenge(st, 'right', st.right[0].id).ok).toBe(false);
    expect(clickSingleTile(st, 'right', st.right[0].id).ok).toBe(false);

    // Negative fractional bracket formatting via multiplying bracket by negative factor
    const stNeg = createEquationState({
      left: [{ kind: 'bracket', mult: 3, xCoeff: 1, constVal: 2 }],
      right: [{ kind: 'const', value: 12 }],
      targetX: 2,
    });
    expect(applyOperationToBothSides(stNeg, 'div', -3, false).ok).toBe(true);
    expect(formatTile(stNeg.left[0], true)).toContain('3(x + 2)');
    // Pending op tile rejects another mul/div until resolved
    expect(applyOperationToBothSides(stNeg, 'mul', -2, false).ok).toBe(false);
    // Multiplying a clean bracket by -2 creates a negative-factor mul-bracket tile!
    const stNeg2 = createEquationState({
      left: [{ kind: 'bracket', mult: 3, xCoeff: 1, constVal: 2 }],
      right: [{ kind: 'const', value: 12 }],
      targetX: 2,
    });
    expect(applyOperationToBothSides(stNeg2, 'mul', -2, false).ok).toBe(true);
    expect(formatTile(stNeg2.left[0], true)).toContain('(−2)');

    // parseRatInput edge cases
    expect(parseRatInput('')).toBeNull();
    expect(parseRatInput('1/0')).toBeNull();
    expect(parseRatInput('-4/6')?.isSimplified).toBe(false);
    expect(parseRatInput('0.25')).toEqual({ rat: rat(1, 4), isSimplified: true });
    expect(parseRatInput('-1,5')).toEqual({ rat: rat(-3, 2), isSimplified: true });
    expect(parseRatInput(',5')).toEqual({ rat: rat(1, 2), isSimplified: true });
    expect(parseRatInput('1.2.3')).toBeNull();
    expect(parseRatInput('1/4')?.rat).toEqual(rat(1, 4));
  });

  it('supports step-by-step algebraic term simplification (g7-terms & g7-expand-factor) with clean minus-bracket formatting and 1-tap zero cleanup', () => {
    // 7x − (2x + 5) -> expand minus-bracket -> 7x − 2x − 5 -> combine -> 5x − 5
    const st = createTermSimplifyState([
      { kind: 'x', coeff: 7 },
      { kind: 'bracket', mult: -1, xCoeff: 2, constVal: 5 },
    ]);
    expect(formatTile(st.left[1], false)).toBe('− (2x + 5)');
    expect(isTermFullySimplified(st)).toBe(false);
    expect(getTermStepHint(st).en.toLowerCase()).toContain('minus');

    const brCh = getSingleTileChallenge(st, 'left', st.left[1].id);
    expect(brCh.ok && 'challenge' in brCh).toBe(true);
    if (!brCh.ok || !('challenge' in brCh)) throw new Error('expected bracket challenge');
    expect(verifyAndResolveChallenge(st, brCh.challenge, { xCoeff: -2, constVal: -5 }).outcome).toBe('expanded');
    expect(st.left.length).toBe(3);
    expect(isTermFullySimplified(st)).toBe(false);

    const xCh = getCombineChallenge(st, 'left', st.left[0].id, st.left[1].id);
    expect(xCh.ok && 'challenge' in xCh).toBe(true);
    if (!xCh.ok || !('challenge' in xCh)) throw new Error('expected x combine');
    expect(verifyAndResolveChallenge(st, xCh.challenge, { val: 5 }).outcome).toBe('combined');
    expect(isTermFullySimplified(st)).toBe(true);
    expect(serializeSimplifiedTerm(st.left)).toBe('5x - 5');

    // Cancelling constants leaves `+ 0`, so not simplified until `+ 0` is tapped away!
    const stZero = createTermSimplifyState([
      { kind: 'x', coeff: 5 },
      { kind: 'const', value: 4 },
      { kind: 'x', coeff: -2 },
      { kind: 'const', value: -4 },
    ]);
    expect(combineTwoTiles(stZero, 'left', stZero.left[0].id, stZero.left[2].id).outcome).toBe('combined');
    expect(combineTwoTiles(stZero, 'left', stZero.left[1].id, stZero.left[2].id).outcome).toBe('cancelled');
    expect(isTermFullySimplified(stZero)).toBe(false);
    expect(clickSingleTile(stZero, 'left', stZero.left[1].id).outcome).toBe('zero-vanished');
    expect(isTermFullySimplified(stZero)).toBe(true);
    expect(serializeSimplifiedTerm(stZero.left)).toBe('3x');
  });
});
