import { getTrackForSpellId } from './curriculum/tracks';
import type { IntensityLevel, SpellDef } from './types';

export interface BossScaleConfig {
  maxHp: number;
  maxTurns: number;
  maxMistakes: number;
}

export interface TrackEstimateRef {
  rungIndex: number;
  intensity: IntensityLevel;
}

/**
 * Relative Sweet-Spot Battle Power (3..9) normalized to the child's personal skill estimate
 * in THAT spell's category/track!
 * - Comfortable sweet spot in ANY track (e.g. Grade 7 Algebra OR Grade 4 Written Division) = ⚡ 5!
 * - Stepping down (-1 / -2 steps) = ⚡ 4 / ⚡ 3
 * - Stretching up (+1 / +2 / +3+ steps) = ⚡ 6 / ⚡ 7 / ⚡ 9 (triggers Overkill + bonus Sparks!)
 *
 * Solves BOTH RPG traps: high Algebra skill never locks out Written Division in combat,
 * while permanent Track Mastery Ranks (Lv. 1..N / Grade 1..7) show true growth without rubber-banding!
 */
/** Extra battle power awarded when casting a spell as a Story Puzzle (Sachaufgabe)! */
export const STORY_PUZZLE_POWER_BONUS = 2;

/** Power reduction when using the Algebra "Just x = ?" shortcut instead of Step-by-Step! */
export const DIRECT_EQUATION_POWER_PENALTY = 2;

export function computeRelativeBattlePower(
  spellId: string,
  intensity: IntensityLevel,
  estimate: TrackEstimateRef,
  isStoryPuzzle = false,
  isDirectEquation = false,
): number {
  const info = getTrackForSpellId(spellId);
  const actualRung = info ? info.rungIndex : estimate.rungIndex;
  // Exact 1D linear step distance inside the track (4 intensities per rung: -1, 0, +1, +2)
  // Guarantees strictly monotonic power when stepping - / + across rung boundaries!
  const actualLinear = actualRung * 4 + (intensity + 1);
  const estLinear = estimate.rungIndex * 4 + (estimate.intensity + 1);
  const deltaSteps = actualLinear - estLinear;
  let base = 9;
  if (deltaSteps <= -2) base = 3;
  else if (deltaSteps === -1) base = 4;
  else if (deltaSteps === 0) base = 5;
  else if (deltaSteps === 1) base = 6;
  else if (deltaSteps === 2) base = 7;
  else if (deltaSteps === 3) base = 8;
  const adjusted =
    base +
    (isStoryPuzzle ? STORY_PUZZLE_POWER_BONUS : 0) -
    (isDirectEquation ? DIRECT_EQUATION_POWER_PENALTY : 0);
  return Math.max(1, adjusted);
}

/** Clean roaming monster HP (3..7) calibrated to Relative Sweet-Spot Power (⚡ 5)! */
export function scaleRelativeMonsterLife(powerScale: number): number {
  if (powerScale <= 0.72) return 3;
  if (powerScale <= 0.92) return 4;
  if (powerScale <= 1.08) return 5;
  if (powerScale <= 1.24) return 6;
  return 7;
}

export const RELATIVE_MINI_BOSS_CONFIG: BossScaleConfig = {
  maxHp: 10,
  maxTurns: 2,
  maxMistakes: 2,
};

export const RELATIVE_CH1_BOSS_CONFIG: BossScaleConfig = {
  maxHp: 15,
  maxTurns: 4,
  maxMistakes: 2,
};

export const RELATIVE_CH2_BOSS_CONFIG: BossScaleConfig = {
  maxHp: 21,
  maxTurns: 5,
  maxMistakes: 2,
};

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
