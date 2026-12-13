import { describe, expect, it } from 'vitest';
import {
  CURRICULUM_SPELLS,
  GRADE1_SPELLS,
  GRADE2_SPELLS,
  GRADE3_SPELLS,
  GRADE4_SPELLS,
  GRADE5_SPELLS,
  GRADE6_SPELLS,
  GRADE7_SPELLS,
  LEHRPLAN_BY_CODE,
  LEHRPLAN_ITEMS,
} from '../curriculum';
import { computeSpellPower, ExpectedAnswer, IntensityLevel } from '../types';
import { StructuredUserAnswer, validateAnswer } from '../validator';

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
    case 'equation':
      return { solvedEquationX: expected.equationSpec?.targetX };
    case 'written-div':
      return {
        solvedWrittenResult: expected.writtenDivSpec?.quotient,
        solvedWrittenRemainder: expected.writtenDivSpec?.remainder ?? 0,
      };
    case 'written-mult':
      return { solvedWrittenResult: expected.writtenMultSpec?.product };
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
    case 'equation':
      return { solvedEquationX: (expected.equationSpec?.targetX ?? 0) + 9 };
    case 'written-div':
      return { solvedWrittenResult: (expected.writtenDivSpec?.quotient ?? 0) + 5 };
    case 'written-mult':
      return { solvedWrittenResult: (expected.writtenMultSpec?.product ?? 0) + 11 };
  }
}

describe('Bavarian LehrplanPLUS Full Curriculum (Grades 1–7)', () => {
  it('contains 59 unique spells organized cleanly across Grades 1–7 and all 5 branches', () => {
    expect(CURRICULUM_SPELLS.length).toBe(59);
    expect(GRADE1_SPELLS.length).toBe(6);
    expect(GRADE2_SPELLS.length).toBe(7);
    expect(GRADE3_SPELLS.length).toBe(7);
    expect(GRADE4_SPELLS.length).toBe(7);
    expect(GRADE5_SPELLS.length).toBe(10);
    expect(GRADE6_SPELLS.length).toBe(11);
    expect(GRADE7_SPELLS.length).toBe(11);

    const ids = new Set(CURRICULUM_SPELLS.map((s) => s.id));
    expect(ids.size).toBe(CURRICULUM_SPELLS.length);

    const branches = new Set(CURRICULUM_SPELLS.map((s) => s.branch));
    expect(branches).toEqual(new Set(['arithmetic', 'measures', 'geometry', 'fractions', 'logic']));
  });

  it('achieves 100% coverage of every official LehrplanPLUS Bayern M1/2–M7 Lernbereich', () => {
    const coveredCodes = new Set<string>();

    for (const spell of CURRICULUM_SPELLS) {
      expect(
        LEHRPLAN_BY_CODE.has(spell.lehrplanRef),
        `Unknown primary lehrplanRef "${spell.lehrplanRef}" on spell "${spell.id}"`,
      ).toBe(true);
      coveredCodes.add(spell.lehrplanRef);

      for (const sec of spell.lehrplanSecondaryRefs ?? []) {
        expect(
          LEHRPLAN_BY_CODE.has(sec),
          `Unknown secondary lehrplanRef "${sec}" on spell "${spell.id}"`,
        ).toBe(true);
        coveredCodes.add(sec);
      }
    }

    const uncovered = LEHRPLAN_ITEMS.filter((item) => !coveredCodes.has(item.code)).map(
      (i) => i.code,
    );
    expect(uncovered, `Uncovered LehrplanPLUS items: ${uncovered.join(', ')}`).toEqual([]);
  });

  it('stress-tests every spell across all 4 intensity levels (15 seeds each = 2,820 riddles)', () => {
    const levels: IntensityLevel[] = [-1, 0, 1, 2];

    for (const spell of CURRICULUM_SPELLS) {
      expect(spell.basePower).toBeGreaterThanOrEqual(3);
      expect(spell.explanationCards.length).toBeGreaterThanOrEqual(2);
      expect(spell.name.de.trim().length).toBeGreaterThan(0);
      expect(spell.name.en.trim().length).toBeGreaterThan(0);
      expect(spell.fairyCheckNote.de.trim().length).toBeGreaterThan(0);
      expect(spell.fairyCheckNote.en.trim().length).toBeGreaterThan(0);

      for (const intensity of levels) {
        expect(computeSpellPower(spell.basePower, intensity)).toBeGreaterThanOrEqual(1);

        for (let seed = 0; seed < 15; seed++) {
          const riddle = spell.generate(intensity);
          expect(riddle.expression).not.toContain('NaN');
          expect(riddle.expression).not.toContain('undefined');
          expect(riddle.prompt.de).not.toContain('NaN');
          expect(riddle.prompt.en).not.toContain('NaN');
          expect(riddle.hint.de).not.toContain('NaN');
          expect(riddle.hint.en).not.toContain('NaN');
          expect(riddle.expectedSeconds).toBeGreaterThan(0);

          if (riddle.expected.kind === 'fraction') {
            expect(riddle.expected.den).toBeGreaterThan(0);
            expect(Number.isInteger(riddle.expected.num)).toBe(true);
            expect(Number.isInteger(riddle.expected.den)).toBe(true);
          }
          if (riddle.expected.kind === 'integer' || riddle.expected.kind === 'decimal') {
            expect(Number.isFinite(riddle.expected.numberValue)).toBe(true);
          }

          const ok = validateAnswer(riddle.expected, toCorrectUserAnswer(riddle.expected));
          expect(
            ok.correct,
            `${spell.id} intensity=${intensity} expr="${riddle.expression}"`,
          ).toBe(true);

          const bad = validateAnswer(riddle.expected, toWrongUserAnswer(riddle.expected));
          expect(bad.correct, `${spell.id} must reject wrong answer`).toBe(false);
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
