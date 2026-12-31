import { describe, expect, it } from 'vitest';
import { CURRICULUM_SPELLS, type SkillTrackId } from '../curriculum';
import { AdaptivePacingEngine } from '../pacing';
import {
  autoAdjustIntensityForTarget,
  computeChapter2BossConfig,
  computeDiverseBossConfig,
  computeEndbossConfig,
  computeMiniBossConfig,
  computeScaledSpellPower,
  computeThemedMonsterLife,
  getBestLearnedBasePower,
  getMonsterAffinity,
  getSpellAffinity,
  pickAutoAdjustedBattleSpell,
  pickNextBossWeakness,
  scaleMonsterLife,
} from '../scaling';
import { computeSpellPower } from '../types';

describe('Monster, Mini-Boss & Endboss Scaling Invariants', () => {
  it('scales strictly from LEARNED spells (never unlearned cursor jumps)', () => {
    // Regression test: after learning only Grade 1 spells (basePower 3 and 5),
    // bestLearnedBasePower must stay 5 even if pacing velocity jumps!
    const learned = new Set(['g1-add-10', 'g1-bridge-10']);
    const best = getBestLearnedBasePower(CURRICULUM_SPELLS, learned);
    expect(best).toBe(5);

    // Every North Hamlet / starter monster (scales 0.65..1.0) must be easily fightable with ⚡5!
    expect(scaleMonsterLife(3, 0.65, best)).toBeLessThanOrEqual(5);
    expect(scaleMonsterLife(3, 0.85, best)).toBeLessThanOrEqual(5);
    expect(scaleMonsterLife(3, 1.0, best)).toBeLessThanOrEqual(5);
    // Higher-tier roaming monsters scale up cleanly to 6 & 7!
    expect(scaleMonsterLife(5, 1.2, best)).toBe(6);
    expect(scaleMonsterLife(7, 1.4, best)).toBe(7);

    // Grade 1 Endboss: 15 HP in 5 turns -> winnable with 3x⚡5 or 5x⚡3!
    const boss = computeEndbossConfig(best);
    expect(boss).toEqual({ maxHp: 15, maxTurns: 5, maxMistakes: 2 });
  });

  it('guarantees Mini-Bosses and Endbosses are ALWAYS winnable for EVERY spell in Grades 1–7', () => {
    for (const spell of CURRICULUM_SPELLS) {
      const learned = new Set([spell.id]);
      const best = getBestLearnedBasePower(CURRICULUM_SPELLS, learned);
      expect(best).toBe(spell.basePower);

      const standardPower = computeSpellPower(spell.basePower, 0);
      const chargedPower = computeSpellPower(spell.basePower, 1);

      // 1. Shard Mini-Boss (2 turns): must be defeated within 2 standard casts (and never 1 standard cast!)
      const mini = computeMiniBossConfig(best);
      expect(
        standardPower * mini.maxTurns,
        `Mini-Boss unwinnable for ${spell.id} (basePower=${spell.basePower}, hp=${mini.maxHp})`,
      ).toBeGreaterThanOrEqual(mini.maxHp);
      expect(standardPower).toBeLessThan(mini.maxHp);

      // 2. Chapter 1 Endboss: must be defeated within maxTurns standard casts and not in 1-2 hits
      const boss = computeEndbossConfig(best);
      expect(
        standardPower * boss.maxTurns,
        `Endboss unwinnable for ${spell.id} (basePower=${spell.basePower}, hp=${boss.maxHp}, turns=${boss.maxTurns})`,
      ).toBeGreaterThanOrEqual(boss.maxHp);
      expect(chargedPower).toBeLessThan(boss.maxHp);

      // 3. Chapter 2 Endboss (Lord Umbra): slightly tougher than Ch. 1, always winnable in 5 turns!
      const boss2 = computeChapter2BossConfig(best);
      expect(
        standardPower * boss2.maxTurns,
        `Chapter 2 Boss unwinnable for ${spell.id} (basePower=${spell.basePower}, hp=${boss2.maxHp}, turns=${boss2.maxTurns})`,
      ).toBeGreaterThanOrEqual(boss2.maxHp);
      expect(boss2.maxHp).toBeGreaterThanOrEqual(mini.maxHp);
      expect(chargedPower).toBeLessThan(boss2.maxHp);
    }
  });

  it('scales spell power genuinely with Story (+30%), Direct Algebra (−30%), Weakness (1.5x/2x) & Immunity (0)', () => {
    // Grade 1 (base 3) vs Grade 4 (base 22) vs Grade 7 (base 74)
    expect(computeScaledSpellPower(3, 0)).toBe(3);
    expect(computeScaledSpellPower(22, 0)).toBe(22);
    expect(computeScaledSpellPower(74, 0)).toBe(74);
    expect(computeScaledSpellPower(74, 2)).toBe(148);

    // Story bonus (+30%, min +2)
    expect(computeScaledSpellPower(3, 0, { isStoryPuzzle: true })).toBe(5);
    expect(computeScaledSpellPower(74, 0, { isStoryPuzzle: true })).toBe(96);

    // Direct Algebra shortcut (−30%, min −2, always < Step-by-Step!)
    expect(computeScaledSpellPower(74, 0, { isDirectEquation: true })).toBe(52);
    expect(computeScaledSpellPower(16, 0, { isDirectEquation: true })).toBe(11);
    expect(computeScaledSpellPower(3, 0, { isDirectEquation: true })).toBe(1);

    // Weakness multipliers (1.5x roaming monsters, 2x bosses) & Immunity (0)
    expect(computeScaledSpellPower(22, 0, { affinity: 'weak', isBoss: false })).toBe(33);
    expect(computeScaledSpellPower(22, 0, { affinity: 'weak', isBoss: true })).toBe(44);
    expect(computeScaledSpellPower(74, 0, { affinity: 'immune' })).toBe(0);
    expect(computeScaledSpellPower(74, 2, { affinity: 'immune', isStoryPuzzle: true })).toBe(0);
  });

  it('gives roaming monsters themed HP + immunities so high Algebra cannot steamroll Division Crabs', () => {
    // Asymmetric child profile: Grade 7 Algebra (74), Grade 6 Fractions (46), Grade 4 Division (22), Grade 3 Add/Sub (14)
    const trackPowers = new Map<SkillTrackId, number>([
      ['algebra', 74],
      ['fractions', 46],
      ['div', 22],
      ['mult', 20],
      ['add-sub', 14],
      ['measures', 15],
      ['area-vol', 15],
      ['number-sense', 36],
      ['decimals-pct', 48],
      ['angles-geom', 18],
      ['data', 34],
    ]);

    const crabAff = getMonsterAffinity('crab');
    expect(getSpellAffinity('g7-equations', crabAff)).toBe('immune');
    expect(getSpellAffinity('g4-big-div', crabAff)).toBe('weak');
    const crabHp = computeThemedMonsterLife('crab', 1.0, 3, trackPowers);
    // Division (22 × 1.5 = 33) cleanly beats the Crab, while Algebra is blocked (0)!
    expect(computeScaledSpellPower(22, 0, { affinity: 'weak' })).toBeGreaterThanOrEqual(crabHp);
    expect(computeScaledSpellPower(74, 0, { affinity: 'immune' })).toBe(0);

    // Cursed Pumpkin scales up to big Grade 7 numbers where Algebra shines!
    const pumpkinAff = getMonsterAffinity('pumpkin');
    expect(getSpellAffinity('g7-equations', pumpkinAff)).toBe('weak');
    const pumpkinHp = computeThemedMonsterLife('pumpkin', 1.15, 4, trackPowers);
    expect(pumpkinHp).toBeGreaterThan(35);
    expect(computeScaledSpellPower(74, 0, { affinity: 'weak' })).toBeGreaterThanOrEqual(pumpkinHp);
  });

  it('scales diverse Bosses with Adapting Shields & guarantees winnability across Grade 1 to Grade 7 profiles', () => {
    const profiles: { name: string; powers: number[] }[] = [
      { name: 'Grade 1 starter', powers: [3, 4] },
      { name: 'Grade 4 balanced', powers: [22, 21, 20, 18, 16] },
      { name: 'Asymmetric G7 Algebra + G4 Rest', powers: [74, 46, 22, 16, 15] },
      { name: 'Full Grade 7', powers: [74, 72, 68, 66, 64] },
    ];

    for (const p of profiles) {
      const mini = computeDiverseBossConfig('miniboss', p.powers);
      const boss1 = computeDiverseBossConfig('boss1', p.powers);
      const boss2 = computeDiverseBossConfig('boss2', p.powers);

      // Boss HP genuinely grows from Mini-Boss -> Ch.1 -> Ch.2
      expect(boss1.maxHp, `${p.name} boss1 >= mini`).toBeGreaterThanOrEqual(mini.maxHp);
      expect(boss2.maxHp, `${p.name} boss2 >= boss1`).toBeGreaterThanOrEqual(boss1.maxHp);

      // Simulate Adapting Boss Shield: each turn uses a DIFFERENT track, hitting 2x weakness on at least half the turns!
      const p0 = p.powers[0];
      const p1 = p.powers[1] ?? Math.max(3, Math.round(p0 * 0.72));
      const p2 = p.powers[2] ?? Math.max(3, Math.round(p1 * 0.72));
      const p3 = p.powers[3] ?? Math.max(3, Math.round(p2 * 0.72));
      const p4 = p.powers[4] ?? Math.max(3, Math.round(p3 * 0.72));

      // Mini-Boss (2 turns, 2 distinct tracks with Turn 2 hitting 2x weakness)
      expect(p0 + p1 * 2, `${p.name} miniboss winnable`).toBeGreaterThanOrEqual(mini.maxHp);
      // Boss 1 (4 turns, 4 distinct tracks with 2x weakness)
      expect(p0 + p1 * 2 + p2 * 2 + p3 * 2, `${p.name} boss1 winnable`).toBeGreaterThanOrEqual(
        boss1.maxHp,
      );
      // Boss 2 (5 turns, 5 distinct tracks with 2x weakness)
      expect(
        p0 + p1 * 2 + p2 * 2 + p3 * 2 + p4 * 2,
        `${p.name} boss2 winnable`,
      ).toBeGreaterThanOrEqual(boss2.maxHp);
    }

    // Adapting shield weakness picker NEVER picks a shielded track!
    const shielded: SkillTrackId[] = ['algebra', 'fractions', 'div'];
    for (let i = 0; i < 20; i++) {
      const next = pickNextBossWeakness(shielded, ['algebra', 'fractions', 'div', 'area-vol', 'mult']);
      expect(shielded).not.toContain(next);
    }

    // Teacher "Different Spells" exclusion deals 4 fresh spells instead of repeating!
    const pacing = new AdaptivePacingEngine(CURRICULUM_SPELLS.length);
    pacing.reset();
    const batch1 = pacing.getSpellChoices(CURRICULUM_SPELLS);
    const batch2 = pacing.getSpellChoices(
      CURRICULUM_SPELLS,
      undefined,
      new Set(batch1.map((o) => o.spell.id)),
    );
    expect(batch1.length).toBe(4);
    expect(batch2.length).toBe(4);
    for (const o of batch2) {
      expect(batch1.map((x) => x.spell.id)).not.toContain(o.spell.id);
    }
  });

  it('picks a random viable learned spell per battle and auto-adjusts intensity for maximum impact', () => {
    const byId = (id: string) => {
      const idx = CURRICULUM_SPELLS.findIndex((s) => s.id === id);
      return { spell: CURRICULUM_SPELLS[idx], spellIndex: idx, savedIntensity: 0 as const };
    };

    const divCand = byId('g4-big-div'); // basePower 22
    const fracCand = byId('g6-fractions'); // basePower 46
    const eqCand = byId('g7-equations'); // basePower 74

    // 1. Intensity auto-adjustment: base 22 (neutral) vs 30 HP monster -> auto-adjusts to +1 (32) or +2 (44 overkill)!
    const adj = autoAdjustIntensityForTarget(divCand.spell, 0, 30, {
      overkillTarget: 38,
      affinity: 'neutral',
      isBoss: false,
    });
    expect(adj.intensity).toBe(2); // +2 hits 44 >= 38 Overkill!
    expect(adj.meetsOverkill).toBe(true);

    // When standard intensity already hits Overkill (e.g. 46 × 1.5 = 69 >= 35), keep intensity 0 (no needless Overload!)
    const adjFrac = autoAdjustIntensityForTarget(fracCand.spell, 0, 24, {
      overkillTarget: 30,
      affinity: 'weak',
      isBoss: false,
    });
    expect(adjFrac.intensity).toBe(0);
    expect(adjFrac.meetsOverkill).toBe(true);

    // 2. Against Mist Crab (Immune: algebra, Weak: div & fractions):
    //    - NEVER picks immune Algebra
    //    - Randomly rotates between viable weak learned spells (div & fractions) and avoids repeating lastSpellId!
    const crabAff = getMonsterAffinity('crab');
    const firstPick = pickAutoAdjustedBattleSpell({
      learnedCandidates: [divCand, fracCand, eqCand],
      fallbackCandidates: [],
      affinity: crabAff,
      targetPower: 24,
      overkillTarget: 30,
      isBoss: false,
      lastSpellId: null,
      rng: () => 0.0,
    });
    expect(CURRICULUM_SPELLS[firstPick.spellIndex].id).not.toBe('g7-equations');

    const secondPick = pickAutoAdjustedBattleSpell({
      learnedCandidates: [divCand, fracCand, eqCand],
      fallbackCandidates: [],
      affinity: crabAff,
      targetPower: 24,
      overkillTarget: 30,
      isBoss: false,
      lastSpellId: CURRICULUM_SPELLS[firstPick.spellIndex].id,
      rng: () => 0.0,
    });
    expect(secondPick.spellIndex).not.toBe(firstPick.spellIndex);
    expect(CURRICULUM_SPELLS[secondPick.spellIndex].id).not.toBe('g7-equations');

    // 3. Against a 36 HP Bone Imp (no weak learned tracks here): Division (base 22) is auto-adjusted to +2 (44 >= 36)!
    const impAff = getMonsterAffinity('imp');
    const divOnlyPick = pickAutoAdjustedBattleSpell({
      learnedCandidates: [divCand],
      fallbackCandidates: [],
      affinity: impAff,
      targetPower: 36,
      overkillTarget: 45,
      isBoss: false,
      rng: () => 0.0,
    });

    // 4. Actively practicing (unmastered) learned spells are prioritized over already ★ Mastered spells!
    const practicingPick = pickAutoAdjustedBattleSpell({
      learnedCandidates: [
        { ...eqCand, isPracticing: false }, // mastered higher power
        { ...divCand, isPracticing: true }, // actively practicing
      ],
      fallbackCandidates: [],
      affinity: { weakTracks: ['algebra'], immuneTracks: [] },
      targetPower: 20,
      overkillTarget: 26,
      isBoss: false,
      rng: () => 0.0,
    });
    expect(CURRICULUM_SPELLS[practicingPick.spellIndex].id).toBe('g4-big-div');
    expect(divOnlyPick.spellIndex).toBe(divCand.spellIndex);
    expect(divOnlyPick.intensity).toBe(2);

    // 4. Regression: if only 1 weak learned track exists (Add/Sub vs Slime) alongside another viable neutral
    //    learned track (Division), fighting two Slimes back-to-back MUST NOT repeat the same spell!
    const addSubCand = byId('g3-written-sub'); // base 14 (weak vs slime)
    const slimeAff = getMonsterAffinity('slime');
    const slimePick1 = pickAutoAdjustedBattleSpell({
      learnedCandidates: [addSubCand, divCand],
      fallbackCandidates: [],
      affinity: slimeAff,
      targetPower: 12,
      overkillTarget: 15,
      isBoss: false,
      lastSpellId: addSubCand.spell.id,
      rng: () => 0.0,
    });
    expect(slimePick1.spellIndex).toBe(divCand.spellIndex);
  });

  it('supports every single (minGrade, maxGrade) pair 1..7 without soft-locks in tracks, choices, or monster affinities', () => {
    const store = new Map<string, string>();
    const prevStorage = globalThis.localStorage;
    Object.defineProperty(globalThis, 'localStorage', {
      configurable: true,
      value: {
        getItem: (k: string) => store.get(k) ?? null,
        setItem: (k: string, v: string) => store.set(k, v),
        removeItem: (k: string) => store.delete(k),
        clear: () => store.clear(),
      },
    });
    try {
      const archetypes = ['slime', 'bat', 'lantern', 'rat', 'crab', 'spider', 'imp', 'pumpkin'];
      for (let lo = 1; lo <= 7; lo++) {
        for (let hi = lo; hi <= 7; hi++) {
          const pacing = new AdaptivePacingEngine(CURRICULUM_SPELLS.length);
          pacing.reset();
          pacing.setGradeRange(lo, hi, CURRICULUM_SPELLS);

          // 1. Track summaries strictly stay inside [lo..hi] and always have >= 2 tracks
          const summaries = pacing.getTrackSummaries(CURRICULUM_SPELLS);
          expect(summaries.length, `Range ${lo}..${hi} has active tracks`).toBeGreaterThanOrEqual(2);
          for (const s of summaries) {
            expect(s.currentSpell.grade).toBeGreaterThanOrEqual(lo);
            expect(s.currentSpell.grade).toBeLessThanOrEqual(hi);
          }

          // 2. Teacher spell offers strictly stay inside [lo..hi]
          const offers = pacing.getSpellChoices(CURRICULUM_SPELLS);
          expect(offers.length, `Range ${lo}..${hi} has teacher offers`).toBeGreaterThanOrEqual(1);
          for (const o of offers) {
            expect(o.spell.grade).toBeGreaterThanOrEqual(lo);
            expect(o.spell.grade).toBeLessThanOrEqual(hi);
          }

          // 3. Every monster archetype has >= 1 non-immune track and >= 1 weak track inside [lo..hi]!
          const availTracks = summaries.map((s) => s.track.id);
          for (const arch of archetypes) {
            const aff = getMonsterAffinity(arch, availTracks);
            const openTracks = availTracks.filter((id) => !aff.immuneTracks.includes(id));
            expect(openTracks.length, `${arch} in Gr.${lo}-${hi} has open track`).toBeGreaterThanOrEqual(1);
            expect(aff.weakTracks.length, `${arch} in Gr.${lo}-${hi} has weak track`).toBeGreaterThanOrEqual(1);
          }

          // 4. Persistence round-trip keeps [lo..hi]
          const reloaded = new AdaptivePacingEngine(CURRICULUM_SPELLS.length);
          expect(reloaded.minGrade).toBe(lo);
          expect(reloaded.maxGrade).toBe(hi);
        }
      }
    } finally {
      Object.defineProperty(globalThis, 'localStorage', {
        configurable: true,
        value: prevStorage,
      });
    }
  });
});
