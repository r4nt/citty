import { describe, expect, it } from 'vitest';
import { CURRICULUM_SPELLS } from './curriculum';
import { AdaptivePacingEngine } from './pacing';
import { computeSpellPower, ExpectedAnswer, IntensityLevel } from './types';
import { StructuredUserAnswer, validateAnswer } from './validator';

function toCorrectUserAnswer(expected: ExpectedAnswer): StructuredUserAnswer {
  switch (expected.kind) {
    case 'integer':
    case 'decimal':
      return { text: String(expected.numberValue) };
    case 'remainder':
      return {
        quotientText: String(expected.quotient),
        remainderText: String(expected.remainder),
      };
    case 'compare':
      return { compareOp: expected.compareOp };
    case 'fraction':
      return { numText: String(expected.num), denText: String(expected.den) };
    case 'term':
      return { text: expected.termExpr };
  }
}

function toWrongUserAnswer(expected: ExpectedAnswer): StructuredUserAnswer {
  switch (expected.kind) {
    case 'integer':
    case 'decimal':
      return { text: String((expected.numberValue ?? 0) + 7) };
    case 'remainder':
      return {
        quotientText: String((expected.quotient ?? 0) + 2),
        remainderText: String(expected.remainder ?? 0),
      };
    case 'compare':
      return { compareOp: expected.compareOp === '=' ? '<' : '=' };
    case 'fraction':
      return { numText: String((expected.num ?? 0) + 1), denText: String(expected.den ?? 2) };
    case 'term':
      return { text: '99x + 99' };
  }
}

describe('Bavarian Curriculum (27 Spells, Grades 1–7)', () => {
  it('contains 27 unique spells spanning Grades 1–7 and all 5 math branches', () => {
    expect(CURRICULUM_SPELLS.length).toBe(27);
    const ids = new Set(CURRICULUM_SPELLS.map((s) => s.id));
    expect(ids.size).toBe(27);

    const grades = new Set(CURRICULUM_SPELLS.map((s) => s.grade));
    expect([...grades].sort((a, b) => a - b)).toEqual([1, 2, 3, 4, 5, 6, 7]);

    const branches = new Set(CURRICULUM_SPELLS.map((s) => s.branch));
    expect(branches).toEqual(new Set(['arithmetic', 'measures', 'geometry', 'fractions', 'logic']));
  });

  it('generates valid, self-consistent riddles across all 4 intensity levels for every spell', () => {
    const levels: IntensityLevel[] = [-1, 0, 1, 2];

    for (const spell of CURRICULUM_SPELLS) {
      expect(spell.basePower).toBeGreaterThanOrEqual(3);
      expect(spell.explanationCards.length).toBeGreaterThanOrEqual(1);
      expect(spell.name.de.length).toBeGreaterThan(0);
      expect(spell.name.en.length).toBeGreaterThan(0);

      for (const intensity of levels) {
        const power = computeSpellPower(spell.basePower, intensity);
        expect(power).toBeGreaterThanOrEqual(1);

        for (let run = 0; run < 4; run++) {
          const riddle = spell.generate(intensity);
          expect(riddle.expression.length).toBeGreaterThan(0);
          expect(riddle.expectedSeconds).toBeGreaterThan(0);

          const ok = validateAnswer(riddle.expected, toCorrectUserAnswer(riddle.expected));
          expect(ok.correct, `${spell.id} intensity=${intensity} expr="${riddle.expression}"`).toBe(
            true,
          );

          const bad = validateAnswer(riddle.expected, toWrongUserAnswer(riddle.expected));
          expect(bad.correct, `${spell.id} should reject wrong answer`).toBe(false);
        }
      }

      if (spell.lumiaMistake) {
        const lm = spell.lumiaMistake;
        expect(validateAnswer(lm.expected, toCorrectUserAnswer(lm.expected)).correct).toBe(true);
        expect(validateAnswer(lm.expected, toWrongUserAnswer(lm.expected)).correct).toBe(false);
      }
    }
  });
});

describe('Structured Math Validator', () => {
  it('supports German comma & English dot decimals and negative numbers', () => {
    const exp: ExpectedAnswer = { kind: 'decimal', numberValue: -3.5 };
    expect(validateAnswer(exp, { text: '-3,5' }).correct).toBe(true);
    expect(validateAnswer(exp, { text: '−3.5' }).correct).toBe(true);
    expect(validateAnswer(exp, { text: '3.5' }).correct).toBe(false);
  });

  it('recognizes equivalent fractions and flags unsimplified ones gently', () => {
    const exp: ExpectedAnswer = { kind: 'fraction', num: 1, den: 2 };
    expect(validateAnswer(exp, { numText: '1', denText: '2' })).toEqual({ correct: true });
    expect(validateAnswer(exp, { numText: '3', denText: '6' })).toEqual({
      correct: true,
      note: 'unsimplified',
    });
    expect(validateAnswer(exp, { numText: '2', denText: '5' }).correct).toBe(false);
    expect(validateAnswer(exp, { numText: '1', denText: '0' }).correct).toBe(false);
  });

  it('validates algebraic term equivalence regardless of ordering', () => {
    const exp: ExpectedAnswer = { kind: 'term', termExpr: '2x + 6' };
    expect(validateAnswer(exp, { text: '6 + 2x' }).correct).toBe(true);
    expect(validateAnswer(exp, { text: '2(x + 3)' }).correct).toBe(true);
    expect(validateAnswer(exp, { text: '2x + 3' }).correct).toBe(false);
  });
});

describe('Adaptive Pacing Engine & 4-Card Spell Choice Picker', () => {
  it('offers 4 unlearned spells spanning gentle to high-power tiers right from the start', () => {
    const engine = new AdaptivePacingEngine(CURRICULUM_SPELLS.length);
    engine.reset();

    const choices = engine.getSpellChoices(CURRICULUM_SPELLS);
    expect(choices.length).toBe(4);

    const powers = choices.map((c) => c.spell.basePower);
    expect(powers[0]).toBeLessThanOrEqual(5);
    expect(powers[3]).toBeGreaterThanOrEqual(24);
    expect(new Set(choices.map((c) => c.spell.id)).size).toBe(4);
  });

  it('adapts targetPower rapidly when a student chooses a high-power spell and rates it easy', () => {
    const engine = new AdaptivePacingEngine(CURRICULUM_SPELLS.length);
    engine.reset();

    const negIdx = CURRICULUM_SPELLS.findIndex((s) => s.id === 'g5-integers');
    expect(negIdx).toBeGreaterThan(0);
    const negSpell = CURRICULUM_SPELLS[negIdx];

    engine.recordTrial(negIdx, {
      spellId: negSpell.id,
      branch: negSpell.branch,
      basePower: negSpell.basePower,
      rating: 0,
      solveSeconds: 5,
      expectedSeconds: 18,
      retries: 0,
    });

    expect(engine.learnedSpellIds.has(negSpell.id)).toBe(true);
    expect(engine.targetPower).toBeGreaterThanOrEqual(negSpell.basePower);

    const nextChoices = engine.getSpellChoices(CURRICULUM_SPELLS);
    expect(nextChoices.some((c) => c.spell.id === negSpell.id)).toBe(false);
    expect(nextChoices[nextChoices.length - 1].spell.basePower).toBeGreaterThan(negSpell.basePower);
  });

  it('slows down gracefully and suggests Calm (-1) when a spell is declined', () => {
    const engine = new AdaptivePacingEngine(CURRICULUM_SPELLS.length);
    engine.reset();
    engine.targetPower = 30;

    const dec = engine.recordTrial(10, {
      spellId: CURRICULUM_SPELLS[10].id,
      branch: CURRICULUM_SPELLS[10].branch,
      basePower: CURRICULUM_SPELLS[10].basePower,
      rating: 'declined',
      solveSeconds: 0,
      expectedSeconds: 10,
      retries: 0,
    });

    expect(dec.recommendedIntensity).toBe(-1);
    expect(engine.targetPower).toBeLessThan(30);
  });

  it('manages Starlight Sparks and 3D Hat Shop unlocks accurately', () => {
    const engine = new AdaptivePacingEngine(CURRICULUM_SPELLS.length);
    engine.reset();

    expect(engine.unlockHat('witch-hat', 2)).toBe(false);
    engine.addSparks(5);
    expect(engine.unlockHat('witch-hat', 2)).toBe(true);
    expect(engine.starlightSparks).toBe(3);
    expect(engine.equippedHat).toBe('witch-hat');

    engine.equipHat(null);
    expect(engine.equippedHat).toBeNull();
    expect(engine.unlockHat('witch-hat', 2)).toBe(true);
    expect(engine.starlightSparks).toBe(3);
  });
});
