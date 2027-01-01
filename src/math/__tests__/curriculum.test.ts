import { describe, expect, it } from 'vitest';
import {
  CURRICULUM_SPELLS,
  generateWordProblem,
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
import { computeSpellPower, ExpectedAnswer, IntensityLevel, resolveExpr } from '../types';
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
  it('contains 66 unique spells organized cleanly across Grades 1–7 and all 5 branches', () => {
    expect(CURRICULUM_SPELLS.length).toBe(66);
    expect(GRADE1_SPELLS.length).toBe(7);
    expect(GRADE2_SPELLS.length).toBe(8);
    expect(GRADE3_SPELLS.length).toBe(8);
    expect(GRADE4_SPELLS.length).toBe(8);
    expect(GRADE5_SPELLS.length).toBe(13);
    expect(GRADE6_SPELLS.length).toBe(12);
    expect(GRADE7_SPELLS.length).toBe(10);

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
          const exprDe = resolveExpr(riddle.expression, 'de');
          const exprEn = resolveExpr(riddle.expression, 'en');
          expect(exprDe).not.toContain('NaN');
          expect(exprDe).not.toContain('undefined');
          expect(exprEn).not.toContain('NaN');
          expect(exprEn).not.toContain('undefined');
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
            `${spell.id} intensity=${intensity} expr="${exprEn}"`,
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

  it('guards all 7 curriculum audit bug fixes and prevents German leaks in English expressions across all 66 spells', () => {
    const byId = new Map(CURRICULUM_SPELLS.map((s) => [s.id, s]));

    // 1. g4-divisibility (+1 and +2) & its word problems: EVERY valid digit in 0..9 is accepted (including 0 AND 9 for 36_ ÷ 9!)
    const g4Div = byId.get('g4-divisibility')!;
    let sawDiv9ZeroAndNine = false;
    let sawDiv3WithZero = false;
    for (const [lvl, div] of [
      [1, 3],
      [2, 9],
    ] as const) {
      for (let i = 0; i < 60; i++) {
        const r = g4Div.generate(lvl);
        const exprEn = resolveExpr(r.expression, 'en');
        const match = exprEn.match(/^(\d+)_/);
        expect(match, `Expected missing-digit expression, got "${exprEn}"`).not.toBeNull();
        const prefix = Number(match![1]);
        const expectedValid = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].filter(
          (d) => (prefix * 10 + d) % div === 0,
        );
        expect(r.expected.acceptedNumbers).toEqual(expectedValid);
        if (div === 9 && expectedValid.includes(0) && expectedValid.includes(9)) {
          sawDiv9ZeroAndNine = true;
        }
        if (div === 3 && expectedValid.includes(0)) {
          sawDiv3WithZero = true;
        }
        for (let d = 0; d <= 9; d++) {
          expect(validateAnswer(r.expected, { text: String(d) }).correct).toBe(
            expectedValid.includes(d),
          );
        }
      }
    }
    expect(sawDiv9ZeroAndNine).toBe(true);
    expect(sawDiv3WithZero).toBe(true);

    // Same invariant for g4-divisibility word problems (intensities 0, +1, +2)
    let sawWpDiv9ZeroAndNine = false;
    for (const [lvl, div] of [
      [0, 3],
      [1, 9],
      [2, 9],
    ] as const) {
      for (let i = 0; i < 60; i++) {
        const r = generateWordProblem('g4-divisibility', lvl)!;
        const match = r.prompt.en.match(/“(\d+)_”/);
        expect(match, `Expected missing-digit code in "${r.prompt.en}"`).not.toBeNull();
        const prefix = Number(match![1]);
        const expectedValid = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].filter(
          (d) => (prefix * 10 + d) % div === 0,
        );
        expect(r.expected.acceptedNumbers).toEqual(expectedValid);
        if (div === 9 && expectedValid.includes(0) && expectedValid.includes(9)) {
          sawWpDiv9ZeroAndNine = true;
        }
        for (let d = 0; d <= 9; d++) {
          expect(validateAnswer(r.expected, { text: String(d) }).correct).toBe(
            expectedValid.includes(d),
          );
        }
      }
    }
    expect(sawWpDiv9ZeroAndNine).toBe(true);

    // 2. g7-expand-factor (+1): prompt matches inner bracket (?) expected answer
    const g7Exp = byId.get('g7-expand-factor')!;
    for (let i = 0; i < 15; i++) {
      const r = g7Exp.generate(1);
      expect(r.prompt.de).not.toContain('schreibe als');
      expect(r.prompt.en.toLowerCase()).toContain('bracket');
      expect(validateAnswer(r.expected, { text: r.expected.termExpr! }).correct).toBe(true);
    }

    // 3. g7-angles (+2): angle-triangle diagram must NOT spoil the answer base°!
    const g7Ang = byId.get('g7-angles')!;
    for (let i = 0; i < 15; i++) {
      const r = g7Ang.generate(2);
      expect(r.diagram?.kind).toBe('angle-triangle');
      if (r.diagram?.kind === 'angle-triangle') {
        expect(r.diagram.aLabel).toBe('α = ?');
        expect(r.diagram.bLabel).toBe('β = α');
        expect(r.diagram.aLabel).not.toContain(String(r.expected.numberValue));
      }
    }

    // 4. g7-congruence-thales (0..+2): draws true Thales semicircle with C (90°) and β = ? (never spoiling beta!)
    const g7Th = byId.get('g7-congruence-thales')!;
    for (const lvl of [0, 1, 2] as const) {
      const r = g7Th.generate(lvl);
      expect(r.diagram?.kind).toBe('thales-semicircle');
      if (r.diagram?.kind === 'thales-semicircle') {
        expect(r.diagram.askLabel).toBe('β = ?');
        expect(r.diagram.askLabel).not.toContain(String(r.expected.numberValue));
      }
    }

    // 5. g5-coords-geom & g5-surface-area: strictly positive distance & pure German DE hint
    const g5Geo = byId.get('g5-coords-geom')!;
    const g5Surf = byId.get('g5-surface-area')!;
    for (let i = 0; i < 20; i++) {
      const r1 = g5Geo.generate(-1);
      expect(r1.expected.numberValue).toBeGreaterThanOrEqual(2);
      const r2 = g5Geo.generate(2);
      expect(r2.expected.numberValue).toBeGreaterThanOrEqual(2);
      const r3 = g5Surf.generate(2);
      expect(r3.hint.de).not.toContain('Add the');
    }

    // 6. g5-area-units lumiaMistake: DE & EN both discuss 4 m²
    const g5Area = byId.get('g5-area-units')!;
    expect(g5Area.lumiaMistake?.wrongAttempt.de).toContain('4 m²');
    expect(g5Area.lumiaMistake?.wrongAttempt.en).toContain('4 m²');

    // 7. g2-time (0): same-hour spans never hint jumping past the end hour
    const g2Time = byId.get('g2-time')!;
    for (let i = 0; i < 30; i++) {
      const r = g2Time.generate(0);
      const exprEn = resolveExpr(r.expression, 'en');
      const m = exprEn.match(/^(\d+):(\d+)\s*→\s*(\d+):(\d+)$/);
      if (m && m[1] === m[3]) {
        const nextHour = `${Number(m[1]) + 1}:00`;
        expect(r.hint.en).not.toContain(nextHour);
        expect(r.hint.de).not.toContain(nextHour);
      }
    }

    // 7b. g5-int-mult-div mixes BOTH positive and negative results across ALL intensities (never stuck on − · −!)
    const g5Int = byId.get('g5-int-mult-div')!;
    for (const lvl of [-1, 0, 1, 2] as const) {
      let sawPos = false;
      let sawNeg = false;
      for (let i = 0; i < 50; i++) {
        const val = g5Int.generate(lvl).expected.numberValue!;
        if (val > 0) sawPos = true;
        if (val < 0) sawNeg = true;
      }
      expect(sawPos, `g5-int-mult-div intensity ${lvl} should produce positive results`).toBe(true);
      expect(sawNeg, `g5-int-mult-div intensity ${lvl} should produce negative results`).toBe(true);
    }

    // 8. Zero German words leaked into ANY English riddle expression across all 66 spells × 4 intensities!
    const germanLeakRe =
      /\b(von|Fliesen|Quersumme|Spiegel|Würfel|Quader|Dreieck|Scheitelwinkel|Z-Winkel|Daten|Spannweite|Modalwert|Sortiert|Differenz|Gesamt|für|Hälfte|ist durch|teilbar)\b/;
    for (const spell of CURRICULUM_SPELLS) {
      for (const lvl of [-1, 0, 1, 2] as const) {
        for (let seed = 0; seed < 8; seed++) {
          const r = spell.generate(lvl);
          const exprEn = resolveExpr(r.expression, 'en');
          expect(
            germanLeakRe.test(exprEn),
            `German leak in EN expression of ${spell.id} (${lvl}): "${exprEn}"`,
          ).toBe(false);
        }
      }
    }
  });
});
