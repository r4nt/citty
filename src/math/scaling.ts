import type { SpellDef } from './types';

export interface BossScaleConfig {
  maxHp: number;
  maxTurns: number;
  maxMistakes: number;
}

/**
 * Finds the highest basePower among spells the player has ACTUALLY learned.
 * Never peeks at unlearned cursorIndex so enemies cannot jump out of reach!
 */
export function getBestLearnedBasePower(
  spells: readonly SpellDef[],
  learnedSpellIds: ReadonlySet<string>,
): number {
  let best = 0;
  for (const s of spells) {
    if (learnedSpellIds.has(s.id) && s.basePower > best) {
      best = s.basePower;
    }
  }
  return best;
}

/** Recommended reference power for roaming monsters (at least 3). */
export function getRecommendedMonsterPower(bestLearnedBasePower: number): number {
  return Math.max(3, bestLearnedBasePower);
}

/** Scales an individual roaming monster's life cleanly from learned power. */
export function scaleMonsterLife(
  baseLife: number,
  powerScale: number,
  bestLearnedBasePower: number,
): number {
  return Math.max(baseLife, Math.round(getRecommendedMonsterPower(bestLearnedBasePower) * powerScale));
}

/**
 * District Shard Mini-Boss config (2 turns, 2 mistakes).
 * Winnable in 2 turns with the player's strongest learned spell (standard or +1 charged),
 * while preventing 1-turn weak-spell cheese.
 */
export function computeMiniBossConfig(bestLearnedBasePower: number): BossScaleConfig {
  const refPower = Math.max(bestLearnedBasePower, 3);
  return {
    maxHp: Math.max(6, Math.round(refPower * 1.9)),
    maxTurns: 2,
    maxMistakes: 2,
  };
}

/**
 * Chapter 1 Endboss config (step-limited & mistake-limited).
 * Grade 1 (refPower <= 5): 15 HP in 5 turns -> needs 5x3 or 3x5!
 * Higher tiers: ~3.7x refPower in 4 turns -> always winnable in 4 standard casts!
 */
export function computeEndbossConfig(bestLearnedBasePower: number): BossScaleConfig {
  const refPower = Math.max(bestLearnedBasePower, 3);
  if (refPower <= 5) {
    return { maxHp: 15, maxTurns: 5, maxMistakes: 2 };
  }
  return {
    maxHp: Math.round(refPower * 3.7),
    maxTurns: 4,
    maxMistakes: 2,
  };
}

/**
 * Chapter 2 Endboss (Lord Umbra) config: step-limited & mistake-limited,
 * slightly tougher than Chapter 1 while always cleanly winnable with learned spells!
 */
export function computeChapter2BossConfig(bestLearnedBasePower: number): BossScaleConfig {
  const refPower = Math.max(bestLearnedBasePower, 3);
  if (refPower <= 5) {
    return { maxHp: Math.round(refPower * 4.5), maxTurns: 5, maxMistakes: 2 };
  }
  return {
    maxHp: Math.round(refPower * 4.3),
    maxTurns: 5,
    maxMistakes: 2,
  };
}
