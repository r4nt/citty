import { describe, expect, it } from 'vitest';
import { CURRICULUM_SPELLS } from '../curriculum';
import {
  computeChapter2BossConfig,
  computeEndbossConfig,
  computeMiniBossConfig,
  getBestLearnedBasePower,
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
});
