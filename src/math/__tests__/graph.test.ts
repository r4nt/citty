import { describe, expect, it } from 'vitest';
import {
  computeSkillGraphState,
  CURRICULUM_SPELLS,
  generateWordProblem,
  getMathTopicClass,
  getWordProblemSpellIds,
  MATH_TOPIC_CLASSES,
  validateSkillGraphDAG,
} from '../curriculum';
import { AdaptivePacingEngine, getChallengeIntensity } from '../pacing';
import { type ExpectedAnswer, type IntensityLevel, resolveExpr, type SkullRating } from '../types';
import { StructuredUserAnswer, validateAnswer } from '../validator';

function toCorrectUserAnswer(expected: ExpectedAnswer): StructuredUserAnswer {
  switch (expected.kind) {
    case 'integer':
    case 'decimal':
      return { text: String(expected.numberValue) };
    case 'remainder':
      return { quotientText: String(expected.quotient), remainderText: String(expected.remainder) };
    case 'compare':
      return { compareOp: expected.compareOp };
    case 'fraction':
      return { numText: String(expected.num), denText: String(expected.den) };
    case 'term':
      return { text: expected.termExpr };
    case 'equation':
      return { solvedEquationX: expected.equationSpec?.targetX };
    case 'written-div':
      return { solvedWrittenResult: expected.writtenDivSpec?.quotient };
    case 'written-mult':
      return { solvedWrittenResult: expected.writtenMultSpec?.product };
  }
}

describe('Curriculum Skill Graph (DAG) & Implicit Training', () => {
  it('is a strict Directed Acyclic Graph (zero cycles, zero dangling references)', () => {
    const result = validateSkillGraphDAG(CURRICULUM_SPELLS);
    expect(result.missingRefs, `Dangling refs: ${result.missingRefs.join(', ')}`).toEqual([]);
    expect(result.cycles, `Cycles detected: ${JSON.stringify(result.cycles)}`).toEqual([]);
    expect(result.valid).toBe(true);
  });

  it('propagates implicit training from Big Division to mult/add/sub WITHOUT touching orthogonal fractions or decimals', () => {
    const learned = new Set<string>(['g4-big-div']);
    const ratings = new Map<string, SkullRating>([['g4-big-div', 1]]);

    const state = computeSkillGraphState(CURRICULUM_SPELLS, learned, ratings);

    // Explicitly learned
    expect(state.statusById.get('g4-big-div')).toBe('mastered');

    // Implicitly trained transitively along `trains` edges!
    expect(state.trainedImplicit.has('g2-mult')).toBe(true);
    expect(state.trainedImplicit.has('g2-div-rem')).toBe(true);
    expect(state.trainedImplicit.has('g3-add-1000')).toBe(true);
    expect(state.trainedImplicit.has('g3-written-sub')).toBe(true);
    expect(state.trainedImplicit.has('g1-add-10')).toBe(true); // transitive through g2-add-100 -> g1-bridge-10 -> g1-add-10!

    // Orthogonal clusters remain UNCOVERED so the student still gets offered them!
    expect(state.coveredIds.has('g6-fractions')).toBe(false);
    expect(state.coveredIds.has('g6-decimals')).toBe(false);
    expect(state.coveredIds.has('g5-area-units')).toBe(false);
    expect(state.coveredIds.has('g7-angles')).toBe(false);
    expect(state.coveredIds.has('g7-stats-median')).toBe(false);
  });

  it('does NOT auto-skip underlying fundamentals if the student rated the higher spell 2 Skulls (Hard)', () => {
    const learned = new Set<string>(['g4-big-div']);
    const ratings = new Map<string, SkullRating>([['g4-big-div', 2]]);

    const state = computeSkillGraphState(CURRICULUM_SPELLS, learned, ratings);
    expect(state.statusById.get('g4-big-div')).toBe('mastered');
    expect(state.trainedImplicit.size).toBe(0);
  });

  it('4-card spell picker skips implicitly trained spells and surfaces orthogonal uncovered branches', () => {
    const engine = new AdaptivePacingEngine(CURRICULUM_SPELLS.length);
    engine.reset();

    const eqIdx = CURRICULUM_SPELLS.findIndex((s) => s.id === 'g7-equations');
    const eqSpell = CURRICULUM_SPELLS[eqIdx];
    engine.recordTrial(eqIdx, {
      spellId: eqSpell.id,
      branch: eqSpell.branch,
      basePower: eqSpell.basePower,
      rating: 0,
      solveSeconds: 8,
      expectedSeconds: 18,
      retries: 0,
    });

    const offers = engine.getSpellChoices(CURRICULUM_SPELLS);
    expect(offers.length).toBe(4);

    // Should NOT offer g1-add-10, g2-mult, or g5-integers (all implicitly trained by g7-equations!)
    const offerIds = offers.map((o) => o.spell.id);
    expect(offerIds).not.toContain('g1-add-10');
    expect(offerIds).not.toContain('g2-mult');
    expect(offerIds).not.toContain('g5-integers');

    // Should diversify across multiple distinct math branches!
    const distinctBranches = new Set(offers.map((o) => o.spell.branch));
    expect(distinctBranches.size).toBeGreaterThanOrEqual(2);
  });

  it('classifies every spell into one of the 6 Math Classes with all Algebra & Equations spells grouped cleanly together', () => {
    const classIds = new Set(MATH_TOPIC_CLASSES.map((c) => c.id));
    const algebraIds: string[] = [];
    for (const s of CURRICULUM_SPELLS) {
      const cls = getMathTopicClass(s);
      expect(classIds.has(cls)).toBe(true);
      if (cls === 'algebra') algebraIds.push(s.id);
    }
    expect(algebraIds).toEqual([
      'g3-balance-intro',
      'g5-brackets',
      'g7-terms',
      'g7-expand-factor',
      'g7-equations',
    ]);
  });

  it('tracks 3-tier RPG mastery (Mastered >= 3 fast hint-free solves, Practicing active, Locked until freed up)', () => {
    const engine = new AdaptivePacingEngine(CURRICULUM_SPELLS.length);
    engine.reset();

    // Fresh game: Grade 1 root (g1-add-10) is practicing, downstream g1-bridge-10 is locked!
    let gs = computeSkillGraphState(
      CURRICULUM_SPELLS,
      engine.learnedSpellIds,
      engine.spellRatings,
      engine.spellMastery,
    );
    expect(gs.rpgTierById.get('g1-add-10')).toBe('practicing');
    expect(gs.rpgTierById.get('g1-bridge-10')).toBe('locked');

    // Slow solve, hinted solve, and retried solve do NOT earn cleanFastSolves toward mastery!
    engine.recordExerciseSolve('g1-add-10', { solveSeconds: 40, expectedSeconds: 10, retries: 0, usedHint: false });
    engine.recordExerciseSolve('g1-add-10', { solveSeconds: 5, expectedSeconds: 10, retries: 0, usedHint: true });
    engine.recordExerciseSolve('g1-add-10', { solveSeconds: 5, expectedSeconds: 10, retries: 1, usedHint: false });
    expect(engine.getSpellMastery('g1-add-10')).toEqual({ cleanFastSolves: 0, totalSolves: 3 });
    expect(engine.isSpellMastered('g1-add-10')).toBe(false);

    // 2 clean fast hint-free solves -> still practicing (2/3)!
    engine.recordExerciseSolve('g1-add-10', { solveSeconds: 6, expectedSeconds: 10, retries: 0, usedHint: false });
    engine.recordExerciseSolve('g1-add-10', { solveSeconds: 7, expectedSeconds: 10, retries: 0, usedHint: false });
    gs = computeSkillGraphState(
      CURRICULUM_SPELLS,
      engine.learnedSpellIds,
      engine.spellRatings,
      engine.spellMastery,
    );
    expect(gs.rpgTierById.get('g1-add-10')).toBe('practicing');
    expect(gs.rpgTierById.get('g1-bridge-10')).toBe('locked');

    // 3rd clean fast hint-free solve -> MASTERED! And frees up g1-bridge-10 to 'practicing'!
    engine.recordExerciseSolve('g1-add-10', { solveSeconds: 8, expectedSeconds: 10, retries: 0, usedHint: false });
    expect(engine.isSpellMastered('g1-add-10')).toBe(true);
    gs = computeSkillGraphState(
      CURRICULUM_SPELLS,
      engine.learnedSpellIds,
      engine.spellRatings,
      engine.spellMastery,
    );
    expect(gs.rpgTierById.get('g1-add-10')).toBe('mastered');
    expect(gs.rpgTierById.get('g1-bridge-10')).toBe('practicing');
  });

  it('syncs battle spells with RPG Skill Tree progression (hiding locked Fraction Prism) and reports newly unlocked spells on mastery', () => {
    const engine = new AdaptivePacingEngine(CURRICULUM_SPELLS.length);
    engine.reset();

    // Locked Grade 6 Fraction Prism (and unlearned tracks) are NOT in battle spells!
    const initialBattleTracks = engine.getBattleTrackSummaries(CURRICULUM_SPELLS).map((s) => s.track.id);
    expect(initialBattleTracks).toEqual(['add-sub']);
    expect(initialBattleTracks).not.toContain('fractions');
    expect(initialBattleTracks).not.toContain('measures');

    // Ready-to-Learn starts with root spells (and NOT g6-equiv-frac!)
    const initialReady = engine.getReadyToLearnSpells(CURRICULUM_SPELLS).map((r) => r.spell.id);
    expect(initialReady).toContain('g1-add-10');
    expect(initialReady).not.toContain('g6-equiv-frac');

    // Master g4-big-div & g5-prime-factors (3x fast hint-free each) -> g6-equiv-frac (Fraction Mirror / Fraction Prism) unlocks!
    for (let i = 0; i < 3; i++) {
      engine.recordExerciseSolve(
        'g4-big-div',
        { solveSeconds: 5, expectedSeconds: 10, retries: 0, usedHint: false },
        CURRICULUM_SPELLS,
      );
    }
    let lastOutcome = engine.recordExerciseSolve(
      'g5-prime-factors',
      { solveSeconds: 5, expectedSeconds: 10, retries: 0, usedHint: false },
      CURRICULUM_SPELLS,
    );
    expect(lastOutcome.justMastered).toBe(false);
    engine.recordExerciseSolve(
      'g5-prime-factors',
      { solveSeconds: 5, expectedSeconds: 10, retries: 0, usedHint: false },
      CURRICULUM_SPELLS,
    );
    lastOutcome = engine.recordExerciseSolve(
      'g5-prime-factors',
      { solveSeconds: 5, expectedSeconds: 10, retries: 0, usedHint: false },
      CURRICULUM_SPELLS,
    );
    expect(lastOutcome.justMastered).toBe(true);
    expect(lastOutcome.newlyUnlockedIds).toContain('g6-equiv-frac');
    expect(lastOutcome.allLearnedMastered).toBe(true);

    // Now Fraction Mirror appears in Ready-to-Learn, but does NOT enter Battles until actually learned!
    const readyNow = engine.getReadyToLearnSpells(CURRICULUM_SPELLS);
    const fracReady = readyNow.find((r) => r.spell.id === 'g6-equiv-frac');
    expect(fracReady).toBeDefined();
    expect(fracReady!.isNew).toBe(true);
    expect(fracReady!.trackSpellName?.en).toBe('Fraction Prism');
    expect(engine.getBattleTrackSummaries(CURRICULUM_SPELLS).map((s) => s.track.id)).not.toContain('fractions');

    // Once the player actually learns Fraction Mirror, Fraction Prism joins their Battle spells!
    engine.learnedSpellIds.add('g6-equiv-frac');
    const battleAfterLearn = engine.getBattleTrackSummaries(CURRICULUM_SPELLS);
    expect(battleAfterLearn.map((s) => s.track.id)).toContain('fractions');
    expect(battleAfterLearn.find((s) => s.track.id === 'fractions')?.currentSpell.id).toBe('g6-equiv-frac');

    // Within a track, an actively practicing (unmastered) learned spell is preferred over an already mastered one!
    for (let i = 0; i < 3; i++) {
      engine.recordExerciseSolve(
        'g1-add-10',
        { solveSeconds: 4, expectedSeconds: 10, retries: 0, usedHint: false },
        CURRICULUM_SPELLS,
      );
    }
    engine.learnedSpellIds.add('g1-bridge-10');
    const addSubSummary = engine
      .getBattleTrackSummaries(CURRICULUM_SPELLS)
      .find((s) => s.track.id === 'add-sub');
    expect(addSubSummary?.currentSpell.id).toBe('g1-bridge-10');
  });

  it('starts cleanly with 4-5 on-grade starter spells for every minGrade 1..7 (zero higher-grade leaks)', () => {
    for (let minGrade = 1; minGrade <= 7; minGrade++) {
      const visible = CURRICULUM_SPELLS.filter((s) => s.grade >= minGrade);
      const gs = computeSkillGraphState(visible, new Set(), new Map());
      const starters = visible.filter((s) => gs.rpgTierById.get(s.id) === 'practicing');
      expect(
        starters.length,
        `minGrade=${minGrade} starters: ${starters.map((s) => s.id).join(', ')}`,
      ).toBeGreaterThanOrEqual(4);
      expect(
        starters.length,
        `minGrade=${minGrade} starters: ${starters.map((s) => s.id).join(', ')}`,
      ).toBeLessThanOrEqual(5);
      for (const s of starters) {
        expect(s.grade, `minGrade=${minGrade} leaked higher-grade starter ${s.id}`).toBe(minGrade);
      }
    }
  });

  it('scales Option 1C mastery intensity within a spell and grants instant mastery + downstream unlocks on Challenge-to-Skip-Ahead', () => {
    const engine = new AdaptivePacingEngine(CURRICULUM_SPELLS.length);
    engine.reset();

    // 0/3 & 1/3 -> Standard (0), Overcharged -> Charged (+1)
    expect(engine.getMasteryIntensity('g7-equations', false)).toBe(0);
    expect(engine.getMasteryIntensity('g7-equations', true)).toBe(1);

    engine.recordExerciseSolve(
      'g7-equations',
      { solveSeconds: 6, expectedSeconds: 12, retries: 0, usedHint: false },
      CURRICULUM_SPELLS,
    );
    expect(engine.getMasteryIntensity('g7-equations', false)).toBe(0);

    // 2/3 clean solves -> Charged (+1), Overcharged -> Heroic (+2)
    engine.recordExerciseSolve(
      'g7-equations',
      { solveSeconds: 6, expectedSeconds: 12, retries: 0, usedHint: false },
      CURRICULUM_SPELLS,
    );
    expect(engine.getMasteryIntensity('g7-equations', false)).toBe(1);
    expect(engine.getMasteryIntensity('g7-equations', true)).toBe(2);

    // Mastery Trial / Skip-Ahead uses harder numbers right away (+1 Charged -> +1 Charged -> +2 Heroic finale!)
    expect(getChallengeIntensity(0)).toBe(1);
    expect(getChallengeIntensity(1)).toBe(1);
    expect(getChallengeIntensity(2)).toBe(2);

    // Challenge-to-Skip-Ahead on a locked node (g2-div-rem) immediately masters it (3/3),
    // cascades `trains` basics gold, and unlocks downstream children (e.g. g1-bridge-10 & g2-time)!
    engine.reset();
    expect(engine.isSpellMastered('g2-div-rem')).toBe(false);
    const skipOutcome = engine.grantChallengeMastery('g2-div-rem', CURRICULUM_SPELLS);
    expect(skipOutcome.justMastered).toBe(true);
    expect(engine.isSpellMastered('g2-div-rem')).toBe(true);
    expect(engine.learnedSpellIds.has('g2-div-rem')).toBe(true);
    expect(skipOutcome.newlyUnlockedIds).toContain('g2-time');
  });
});

describe('Exam-Style Bilingual Text Puzzles (Sachaufgaben, Grades 1–7)', () => {
  it('covers 100% of all 66 spells across all 4 intensity tiers (264 combinations), spoiler-free & validated', () => {
    const ids = getWordProblemSpellIds();
    expect(ids.length).toBe(CURRICULUM_SPELLS.length);
    const intensities: IntensityLevel[] = [-1, 0, 1, 2];
    const spoilerOpPattern = /[+\-−·×:÷*]/;

    for (const spell of CURRICULUM_SPELLS) {
      expect(
        ids.includes(spell.id),
        `Missing Story Puzzle generator for spell "${spell.id}"`,
      ).toBe(true);
    }

    for (const id of ids) {
      expect(CURRICULUM_SPELLS.some((s) => s.id === id), `Unknown word problem spellId: ${id}`).toBe(true);
      for (const intensity of intensities) {
        for (let run = 0; run < 5; run++) {
          const wp = generateWordProblem(id, intensity);
          expect(wp).not.toBeNull();
          expect(wp!.riddleStyle).toBe('word-problem');
          expect(wp!.prompt.de.length).toBeGreaterThan(25);
          expect(wp!.prompt.en.length).toBeGreaterThan(25);
          expect(wp!.prompt.de).not.toContain('NaN');
          expect(wp!.prompt.en).not.toContain('NaN');
          expect(wp!.hint.de).not.toContain('NaN');
          expect(wp!.hint.en).not.toContain('NaN');
          // Word problems must NEVER leak an arithmetic/algebraic equation or numbers in `expression`!
          for (const lang of ['de', 'en'] as const) {
            const exprText = resolveExpr(wp!.expression, lang);
            expect(
              spoilerOpPattern.test(exprText),
              `Word problem "${id}" (${intensity}, ${lang}) leaked op in expression: "${exprText}"`,
            ).toBe(false);
            expect(
              /\d/.test(exprText),
              `Word problem "${id}" (${intensity}, ${lang}) leaked numbers in expression: "${exprText}"`,
            ).toBe(false);
          }
          expect(
            validateAnswer(wp!.expected, toCorrectUserAnswer(wp!.expected)).correct,
            `Word problem "${id}" (${intensity}) failed correct-answer validation`,
          ).toBe(true);
        }
      }
    }
  });

  it('keeps ALL 66 drills 100% pure math on -/+ and cleanly separates Story Puzzles (Sachaufgaben)', () => {
    const intensities: IntensityLevel[] = [-1, 0, 1, 2];

    // Full 66/66 story puzzles registered across Grades 1–7!
    expect(getWordProblemSpellIds().length).toBe(66);

    for (const spell of CURRICULUM_SPELLS) {
      for (const intensity of intensities) {
        for (let run = 0; run < 8; run++) {
          const r = spell.generate(intensity);
          // EVERY regular spell stays 100% pure math when clicking -/+ — Story Puzzles live cleanly in Story Mode!
          expect(
            r.riddleStyle,
            `Spell "${spell.id}" (intensity ${intensity}) should stay pure math; story puzzles belong in wordProblems!`,
          ).not.toBe('word-problem');
        }
      }
    }
  });
});
