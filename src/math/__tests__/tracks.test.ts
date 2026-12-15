import { describe, expect, it } from 'vitest';
import {
  CURRICULUM_SPELLS,
  findGlobalSpellIndex,
  getBranchingNextPaths,
  getTrackForSpellId,
  getTrackLinearStep,
  SKILL_TRACKS,
  stepInsideTrack,
} from '../curriculum';
import { AdaptivePacingEngine } from '../pacing';
import {
  computeRelativeBattlePower,
  RELATIVE_CH1_BOSS_CONFIG,
  RELATIVE_CH2_BOSS_CONFIG,
  RELATIVE_MINI_BOSS_CONFIG,
  scaleRelativeMonsterLife,
} from '../scaling';
import type { IntensityLevel } from '../types';

describe('Hybrid 11-Track Skill Ladders, Per-Track Progress & Relative Sweet-Spot Power', () => {
  it('partitions all 59 LehrplanPLUS spells into exactly 11 cohesive disjoint Skill-Ladder Tracks with zero gaps or duplicates', () => {
    expect(SKILL_TRACKS.length).toBe(11);
    const seen = new Set<string>();
    const allIds = new Set(CURRICULUM_SPELLS.map((s) => s.id));

    for (const track of SKILL_TRACKS) {
      expect(track.spellIds.length).toBeGreaterThanOrEqual(3);
      for (const id of track.spellIds) {
        expect(allIds.has(id), `Unknown spellId "${id}" in track "${track.id}"`).toBe(true);
        expect(seen.has(id), `Duplicate spellId "${id}" across tracks`).toBe(false);
        seen.add(id);
      }
    }

    const missing = [...allIds].filter((id) => !seen.has(id));
    expect(missing, `Spells missing from SKILL_TRACKS: ${missing.join(', ')}`).toEqual([]);
  });

  it('tracks Algebra and Written Calculation completely independently and steps down cleanly inside the same track on "Too Hard"', () => {
    const engine = new AdaptivePacingEngine(CURRICULUM_SPELLS.length);
    engine.reset();

    // Child crushes Grade 7 Terms fast (0 skulls)
    const termsIdx = findGlobalSpellIndex(CURRICULUM_SPELLS, 'g7-terms');
    const termsSpell = CURRICULUM_SPELLS[termsIdx];
    const eqDec = engine.recordTrial(
      termsIdx,
      {
        spellId: termsSpell.id,
        branch: termsSpell.branch,
        basePower: termsSpell.basePower,
        intensity: 0,
        rating: 0,
        solveSeconds: 6,
        expectedSeconds: 18,
        retries: 0,
      },
      CURRICULUM_SPELLS,
    );

    // Algebra advances to rung 3 (g7-equations) while Division stays untouched at rung 0!
    expect(CURRICULUM_SPELLS[eqDec.nextIndex].id).toBe('g7-equations');
    expect(engine.getTrackProgress('algebra').rungIndex).toBe(3);
    expect(engine.getTrackProgress('div').rungIndex).toBe(0);

    // Now click "Too Hard" on g5-written-div-multi at intensity 0 -> steps down to intensity -1 on same rung first
    const g5DivIdx = findGlobalSpellIndex(CURRICULUM_SPELLS, 'g5-written-div-multi');
    const g5Div = CURRICULUM_SPELLS[g5DivIdx];
    const step1 = engine.recordTrial(
      g5DivIdx,
      {
        spellId: g5Div.id,
        branch: g5Div.branch,
        basePower: g5Div.basePower,
        intensity: 0,
        rating: 'declined',
        solveSeconds: 0,
        expectedSeconds: 45,
        retries: 0,
      },
      CURRICULUM_SPELLS,
    );
    expect(CURRICULUM_SPELLS[step1.nextIndex].id).toBe('g5-written-div-multi');
    expect(step1.recommendedIntensity).toBe(-1);

    // Click "Too Hard" again at intensity -1 -> steps cleanly back to g4-big-div inside pure Division track!
    const step2 = engine.recordTrial(
      g5DivIdx,
      {
        spellId: g5Div.id,
        branch: g5Div.branch,
        basePower: g5Div.basePower,
        intensity: -1,
        rating: 'declined',
        solveSeconds: 0,
        expectedSeconds: 45,
        retries: 0,
      },
      CURRICULUM_SPELLS,
    );
    expect(CURRICULUM_SPELLS[step2.nextIndex].id).toBe('g4-big-div');
    expect(step2.recommendedIntensity).toBe(0);
    // Algebra progress remains completely untouched!
    expect(engine.getTrackProgress('algebra').rungIndex).toBe(3);
  });

  it('steps symmetrically & deterministically across every rung and intensity in all 9 tracks (-/+ are exact inverses)', () => {
    // Crossing below -1 on g7-equations lands on previous Algebra rung (g7-expand-factor at +2)
    const down = stepInsideTrack('g7-equations', -1, -1);
    expect(down.changedRung).toBe(true);
    expect(down.spellId).toBe('g7-expand-factor');
    expect(down.intensity).toBe(2);

    // Stepping back up (+1) returns to the EXACT starting spot!
    const backUp = stepInsideTrack(down.spellId, down.intensity, 1);
    expect(backUp.changedRung).toBe(true);
    expect(backUp.spellId).toBe('g7-equations');
    expect(backUp.intensity).toBe(-1);

    // Exhaustive symmetry & strict monotonic power check across ALL 9 tracks!
    const intensities: IntensityLevel[] = [-1, 0, 1, 2];
    for (const track of SKILL_TRACKS) {
      let prevPower = 0;
      const estimate = { rungIndex: 0, intensity: 0 as IntensityLevel };
      for (let r = 0; r < track.spellIds.length; r++) {
        const id = track.spellIds[r];
        for (const int of intensities) {
          const pos = getTrackLinearStep(id, int)!;
          expect(pos.linearIndex).toBe(r * 4 + (int + 1));

          // Power MUST NEVER drop when stepping forward through the track!
          const p = computeRelativeBattlePower(id, int, estimate);
          expect(p).toBeGreaterThanOrEqual(prevPower);
          prevPower = p;

          // If not at the top, (+1 then -1) must be an exact identity!
          if (pos.linearIndex < pos.totalSteps - 1) {
            const up = stepInsideTrack(id, int, 1);
            const undo = stepInsideTrack(up.spellId, up.intensity, -1);
            expect(undo.spellId).toBe(id);
            expect(undo.intensity).toBe(int);
          }
        }
      }
    }

    // Clamps cleanly at the bottom of the pure Algebra track (g3-balance-intro at -1)
    const clamped = stepInsideTrack('g3-balance-intro', -1, -1);
    expect(clamped.changedRung).toBe(false);
    expect(clamped.spellId).toBe('g3-balance-intro');
    expect(clamped.intensity).toBe(-1);
  });

  it('never randomly hijacks pure-math drills with word problems when dialing +1/+2', () => {
    const bigDiv = CURRICULUM_SPELLS.find((s) => s.id === 'g4-big-div')!;
    const mult = CURRICULUM_SPELLS.find((s) => s.id === 'g2-mult')!;
    for (let i = 0; i < 30; i++) {
      expect(bigDiv.generate(2).riddleStyle).not.toBe('word-problem');
      expect(mult.generate(1).riddleStyle).not.toBe('word-problem');
    }
  });

  it('normalizes Relative Sweet-Spot Battle Power (⚡5) so Grade 7 Algebra and Grade 4 Written Division are equally viable in combat!', () => {
    const engine = new AdaptivePacingEngine(CURRICULUM_SPELLS.length);
    engine.reset();

    // Child is at Algebra rung 3 (g7-equations, Grade 7) and Division rung 1 (g4-big-div, Grade 4)
    engine.trackProgress.set('algebra', {
      rungIndex: getTrackForSpellId('g7-equations')!.rungIndex,
      intensity: 0,
      velocity: 1.2,
      trials: 4,
      bestRungIndex: 3,
    });
    engine.trackProgress.set('div', {
      rungIndex: getTrackForSpellId('g4-big-div')!.rungIndex,
      intensity: 0,
      velocity: 1.0,
      trials: 2,
      bestRungIndex: 1,
    });

    // Both tracks deal ⚡ 5 at their respective sweet spots!
    expect(engine.getRelativeBattlePower('g7-equations', 0)).toBe(5);
    expect(engine.getRelativeBattlePower('g4-big-div', 0)).toBe(5);

    // Casting as a Story Puzzle grants a +2 ⚡ power boost (⚡ 5 -> ⚡ 7, enabling Overkill on 5 HP monsters!)
    expect(engine.getRelativeBattlePower('g7-equations', 0, true)).toBe(7);
    expect(engine.getRelativeBattlePower('g4-big-div', 0, true)).toBe(7);
    expect(engine.getRelativeBattlePower('g4-big-div', 2, true)).toBe(9);

    // Solving Algebra via the "Just x = ?" mental-math shortcut yields −2 ⚡ less power than Step-by-Step (min 1)!
    expect(engine.getRelativeBattlePower('g7-equations', 0, false, true)).toBe(3);
    expect(engine.getRelativeBattlePower('g7-equations', 2, false, true)).toBe(5);
    expect(engine.getRelativeBattlePower('g7-equations', 0, true, true)).toBe(5);
    expect(engine.getRelativeBattlePower('g7-equations', -1, false, true)).toBe(2);
    expect(
      computeRelativeBattlePower(
        'g3-balance-intro',
        -1,
        { rungIndex: getTrackForSpellId('g7-equations')!.rungIndex, intensity: 0 },
        false,
        true,
      ),
    ).toBe(1);

    // Stretching +2 deals ⚡ 7 (Overkill on 5 HP monsters!) in BOTH tracks!
    expect(engine.getRelativeBattlePower('g7-equations', 2)).toBe(7);
    expect(engine.getRelativeBattlePower('g4-big-div', 2)).toBe(7);

    // Stepping down inside Division deals ⚡ 4 / ⚡ 3
    expect(engine.getRelativeBattlePower('g4-big-div', -1)).toBe(4);
    expect(engine.getRelativeBattlePower('g2-div-rem', 0)).toBe(3);

    // Bosses & roaming monsters are always cleanly winnable with ⚡ 5 sweet-spot casts!
    expect(scaleRelativeMonsterLife(0.65)).toBe(3);
    expect(scaleRelativeMonsterLife(1.0)).toBe(5);
    expect(5 * RELATIVE_MINI_BOSS_CONFIG.maxTurns).toBeGreaterThanOrEqual(RELATIVE_MINI_BOSS_CONFIG.maxHp);
    expect(5 * RELATIVE_CH1_BOSS_CONFIG.maxTurns).toBeGreaterThanOrEqual(RELATIVE_CH1_BOSS_CONFIG.maxHp);
    expect(5 * RELATIVE_CH2_BOSS_CONFIG.maxTurns).toBeGreaterThanOrEqual(RELATIVE_CH2_BOSS_CONFIG.maxHp);
  });

  it('offers branching Next Paths at the ceiling of EVERY single Skill Track so players never hit a dead end', () => {
    for (const track of SKILL_TRACKS) {
      const ceilingSpellId = track.spellIds[track.spellIds.length - 1];
      const nextPaths = getBranchingNextPaths(ceilingSpellId, CURRICULUM_SPELLS);
      expect(
        nextPaths.length,
        `Track "${track.id}" ceiling "${ceilingSpellId}" should offer branching next paths`,
      ).toBeGreaterThanOrEqual(3);

      const targetTracks = new Set(nextPaths.map((p) => p.track.id));
      expect(targetTracks.has(track.id)).toBe(false);
      expect(targetTracks.size).toBe(nextPaths.length);
    }

    // Top of Addition & Subtraction (g3-written-sub) directly unlocks Division & Multiplication!
    const addSubNext = getBranchingNextPaths('g3-written-sub', CURRICULUM_SPELLS);
    const addSubTrackIds = addSubNext.map((p) => p.track.id);
    expect(addSubTrackIds).toContain('div');
    expect(addSubTrackIds).toContain('decimals-pct');
  });
});
