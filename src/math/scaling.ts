import { getTrackForSpellId, SKILL_TRACKS, SkillTrackId } from './curriculum/tracks';
import { computeSpellPower, IntensityLevel, SpellDef } from './types';

export interface BossScaleConfig {
  maxHp: number;
  maxTurns: number;
  maxMistakes: number;
}

export interface TrackEstimateRef {
  rungIndex: number;
  intensity: IntensityLevel;
}

export type SpellAffinityKind = 'weak' | 'neutral' | 'immune';

export interface MonsterAffinityProfile {
  /** Tracks that deal Super Effective bonus damage (1.5x roaming monsters, 2x bosses). */
  weakTracks: readonly SkillTrackId[];
  /** Tracks completely blocked by this monster's magic immunity shield (0 damage). */
  immuneTracks: readonly SkillTrackId[];
}

/** Proportional Story Puzzle bonus (+30%, min +2 ⚡) so rewards grow naturally with big spell power! */
export const STORY_PUZZLE_POWER_BONUS = 2;
export const STORY_PUZZLE_POWER_PCT = 0.3;

/** Proportional Algebra "Just x = ?" shortcut reduction (−30%, min −2 ⚡) vs Step-by-Step! */
export const DIRECT_EQUATION_POWER_PENALTY = 2;
export const DIRECT_EQUATION_PENALTY_PCT = 0.3;

export const MONSTER_WEAKNESS_MULT = 1.5;
export const BOSS_WEAKNESS_MULT = 2.0;

/**
 * Pokémon-style math affinities per roaming monster archetype.
 * Prevents spamming one high-level track (e.g. Grade 7 Algebra) on every monster,
 * while giving every math category monsters where it shines with huge Overkill hits!
 */
export const MONSTER_ARCHETYPE_AFFINITIES: Record<string, MonsterAffinityProfile> = {
  slime: {
    weakTracks: ['add-sub', 'measures'],
    immuneTracks: ['algebra', 'fractions'],
  },
  bat: {
    weakTracks: ['mult', 'angles-geom'],
    immuneTracks: ['algebra', 'add-sub'],
  },
  lantern: {
    weakTracks: ['area-vol', 'measures'],
    immuneTracks: ['algebra', 'number-sense'],
  },
  rat: {
    weakTracks: ['div', 'mult'],
    immuneTracks: ['algebra', 'angles-geom'],
  },
  crab: {
    weakTracks: ['div', 'fractions'],
    immuneTracks: ['algebra', 'add-sub'],
  },
  spider: {
    weakTracks: ['fractions', 'decimals-pct'],
    immuneTracks: ['algebra', 'add-sub', 'mult'],
  },
  imp: {
    weakTracks: ['number-sense', 'data'],
    immuneTracks: ['add-sub', 'measures'],
  },
  pumpkin: {
    weakTracks: ['algebra', 'number-sense', 'data'],
    immuneTracks: ['add-sub', 'mult', 'area-vol'],
  },
  gargoyle: {
    weakTracks: ['area-vol', 'angles-geom', 'algebra'],
    immuneTracks: ['add-sub', 'measures'],
  },
};

const DEFAULT_AFFINITY: MonsterAffinityProfile = {
  weakTracks: ['add-sub', 'div'],
  immuneTracks: [],
};

export function getMonsterAffinity(
  archetypeOrId: string,
  availableTrackIds?: readonly SkillTrackId[],
): MonsterAffinityProfile {
  let base: MonsterAffinityProfile = DEFAULT_AFFINITY;
  if (MONSTER_ARCHETYPE_AFFINITIES[archetypeOrId]) {
    base = MONSTER_ARCHETYPE_AFFINITIES[archetypeOrId];
  } else {
    const lower = archetypeOrId.toLowerCase();
    for (const key of Object.keys(MONSTER_ARCHETYPE_AFFINITIES)) {
      if (lower.includes(key)) {
        base = MONSTER_ARCHETYPE_AFFINITIES[key];
        break;
      }
    }
  }
  if (!availableTrackIds || availableTrackIds.length === 0) return base;
  return constrainAffinityToAvailableTracks(base, availableTrackIds);
}

/**
 * Keeps a monster's Weak & Immune lists strictly inside the tracks available for the active
 * `[minGrade, maxGrade]` filter, and guarantees at least 1 (or 2 when ≥3 tracks exist)
 * available tracks are NEVER immune — preventing any soft-lock in narrow grade ranges (e.g. Grade 1–1)!
 */
export function constrainAffinityToAvailableTracks(
  affinity: MonsterAffinityProfile,
  availableTrackIds: readonly SkillTrackId[],
): MonsterAffinityProfile {
  const availSet = new Set(availableTrackIds);
  let immune = affinity.immuneTracks.filter((id) => availSet.has(id));
  const minOpen = availableTrackIds.length >= 3 ? 2 : 1;
  while (availableTrackIds.length - immune.length < minOpen && immune.length > 0) {
    immune = immune.slice(0, immune.length - 1);
  }
  const immuneSet = new Set(immune);
  let weak = affinity.weakTracks.filter((id) => availSet.has(id) && !immuneSet.has(id));
  if (weak.length === 0) {
    const fallbackWeak = availableTrackIds.find((id) => !immuneSet.has(id));
    if (fallbackWeak) weak = [fallbackWeak];
  }
  return { weakTracks: weak, immuneTracks: immune };
}

export function getSpellAffinity(
  spellId: string,
  affinity: MonsterAffinityProfile | null | undefined,
): SpellAffinityKind {
  if (!affinity) return 'neutral';
  const info = getTrackForSpellId(spellId);
  if (!info) return 'neutral';
  if (affinity.immuneTracks.includes(info.track.id)) return 'immune';
  if (affinity.weakTracks.includes(info.track.id)) return 'weak';
  return 'neutral';
}

export interface ScaledPowerOptions {
  isStoryPuzzle?: boolean;
  isDirectEquation?: boolean;
  affinity?: SpellAffinityKind;
  isBoss?: boolean;
}

/**
 * True RPG-scaling Spell Power (Grade 1: ⚡ 3..10 → Grade 7: ⚡ 62..148+):
 * - Scales up genuinely from curriculum `basePower` × intensity multiplier
 * - Story Puzzle adds +30% (min +2 ⚡)
 * - Algebra "Just x = ?" mental-math shortcut subtracts 30% (min −2 ⚡)
 * - Immunity returns 0 (blocked by 🛡️ Shield!)
 * - Weakness multiplies damage (1.5× vs roaming monsters, 2× vs bosses!)
 */
export function computeScaledSpellPower(
  basePower: number,
  intensity: IntensityLevel,
  opts: ScaledPowerOptions = {},
): number {
  if (opts.affinity === 'immune') return 0;
  let power = computeSpellPower(basePower, intensity);
  if (opts.isStoryPuzzle) {
    power += Math.max(STORY_PUZZLE_POWER_BONUS, Math.round(power * STORY_PUZZLE_POWER_PCT));
  }
  if (opts.isDirectEquation) {
    const penalty = Math.max(
      DIRECT_EQUATION_POWER_PENALTY,
      Math.round(power * DIRECT_EQUATION_PENALTY_PCT),
    );
    power = Math.max(1, power - penalty);
  }
  if (opts.affinity === 'weak') {
    const mult = opts.isBoss ? BOSS_WEAKNESS_MULT : MONSTER_WEAKNESS_MULT;
    power = Math.max(power + 2, Math.round(power * mult));
  }
  return Math.max(1, power);
}

/**
 * Scales a roaming monster's HP to the player's power in THAT monster's weak (themed) tracks!
 * Result:
 *  - Division-themed Harbor Crabs match the child's Division level (never locked out by Grade 7 Algebra!)
 *  - Algebra-themed Graveyard Pumpkins scale up to epic 75–100+ HP numbers!
 *  - Starter Slimes stay welcoming for Grade 1 while growing as Add/Sub & Measures grow!
 */
export function computeThemedMonsterLife(
  archetypeOrId: string,
  powerScale: number,
  baseLife: number,
  trackPowers: ReadonlyMap<SkillTrackId, number>,
): number {
  const availableTracks = trackPowers.size > 0 ? Array.from(trackPowers.keys()) : undefined;
  const affinity = getMonsterAffinity(archetypeOrId, availableTracks);
  const weakVals = affinity.weakTracks
    .map((tid) => trackPowers.get(tid))
    .filter((v): v is number => typeof v === 'number' && v > 0);
  const refPower =
    weakVals.length > 0
      ? Math.min(...weakVals) * 0.65 + (weakVals.reduce((a, b) => a + b, 0) / weakVals.length) * 0.35
      : baseLife;
  return Math.max(baseLife, Math.round(refPower * powerScale));
}

/**
 * Scales Boss HP from the player's diverse track powers (not 4× a single maxed-out track),
 * so bosses grow huge (15 → 180 → 350+ HP) while staying cleanly winnable with Adapting Shields!
 */
export function computeDiverseBossConfig(
  kind: 'miniboss' | 'boss1' | 'boss2',
  learnedTrackPowers: readonly number[],
  fallbackBasePower = 4,
): BossScaleConfig {
  const sorted = [...learnedTrackPowers].filter((n) => n > 0).sort((a, b) => b - a);
  const top = sorted[0] ?? Math.max(3, fallbackBasePower);
  const needCount = kind === 'miniboss' ? 2 : kind === 'boss1' ? 4 : 5;
  const slots: number[] = [];
  for (let i = 0; i < needCount; i++) {
    if (i < sorted.length) {
      slots.push(sorted[i]);
    } else {
      const prev = slots[slots.length - 1] ?? top;
      slots.push(Math.max(3, Math.round(prev * 0.72)));
    }
  }
  const sum = slots.reduce((a, b) => a + b, 0);
  if (kind === 'miniboss') {
    return {
      maxHp: Math.max(8, Math.round(slots[0] + slots[1] * 1.1)),
      maxTurns: 2,
      maxMistakes: 2,
    };
  }
  if (kind === 'boss1') {
    return {
      maxHp: Math.max(15, Math.round(sum * 1.1)),
      maxTurns: 4,
      maxMistakes: 2,
    };
  }
  return {
    maxHp: Math.max(22, Math.round(sum * 1.2)),
    maxTurns: 5,
    maxMistakes: 2,
  };
}

/**
 * Picks the boss's next glowing 💥 Weakness track (2× damage!),
 * guaranteed never to be in `shieldedTracks` and preferring tracks in the player's comfortable range.
 */
export function pickNextBossWeakness(
  shieldedTracks: readonly SkillTrackId[],
  preferredTracks: readonly SkillTrackId[],
  prevWeak?: SkillTrackId | null,
): SkillTrackId {
  const shielded = new Set(shieldedTracks);
  const prefCandidates = preferredTracks.filter((id) => !shielded.has(id) && id !== prevWeak);
  if (prefCandidates.length > 0) {
    return prefCandidates[Math.floor(Math.random() * prefCandidates.length)];
  }
  const prefAny = preferredTracks.filter((id) => !shielded.has(id));
  if (prefAny.length > 0) return prefAny[0];

  const allUnshielded = SKILL_TRACKS.map((t) => t.id).filter(
    (id) => !shielded.has(id) && id !== prevWeak,
  );
  if (allUnshielded.length > 0) {
    return allUnshielded[Math.floor(Math.random() * allUnshielded.length)];
  }
  return SKILL_TRACKS.find((t) => !shielded.has(t.id))?.id ?? 'add-sub';
}

export interface AutoBattleSpellCandidate {
  spell: SpellDef;
  spellIndex: number;
  savedIntensity: IntensityLevel;
  /** True when the spell is learned & still being practiced (< 3/3 ★ Mastery) — prioritized in battles! */
  isPracticing?: boolean;
}

export interface AutoBattleSpellPick {
  spellIndex: number;
  intensity: IntensityLevel;
}

/**
 * Auto-adjusts a spell's intensity (starting from `Math.max(0, savedIntensity)` up to `+2` Overload)
 * for maximum impact:
 * - On roaming monsters: dials up to trigger Overkill (`>= overkillTarget`) when reachable,
 *   or at minimum to defeat the monster (`>= targetPower`).
 * - On bosses: dials up to hit or exceed the per-turn damage pace (`targetPower`).
 */
export function autoAdjustIntensityForTarget(
  spell: Pick<SpellDef, 'basePower'>,
  savedIntensity: IntensityLevel,
  targetPower: number,
  opts: {
    overkillTarget?: number;
    affinity?: SpellAffinityKind;
    isBoss?: boolean;
  } = {},
): { intensity: IntensityLevel; power: number; meetsTarget: boolean; meetsOverkill: boolean } {
  const startInt = (savedIntensity < 0 ? 0 : savedIntensity) as IntensityLevel;
  const levels = ([0, 1, 2] as const).filter((lv) => lv >= startInt);
  const overkillGoal = opts.overkillTarget ?? targetPower;

  // 1. Prefer the lowest intensity >= startInt that achieves Overkill (maximum impact without needless Overload!)
  for (const lv of levels) {
    const p = computeScaledSpellPower(spell.basePower, lv, {
      affinity: opts.affinity,
      isBoss: opts.isBoss,
    });
    if (p >= overkillGoal) {
      return { intensity: lv, power: p, meetsTarget: p >= targetPower, meetsOverkill: true };
    }
  }

  // 2. Otherwise pick the highest intensity (2) if it beats targetPower, or lowest that beats targetPower
  //    (Wait: if +2 still can't overkill, +2 gives the closest to maximum impact; for monsters, if +1 beats
  //     and +2 still doesn't overkill, +1 avoids unnecessary overload while still defeating cleanly!)
  for (const lv of levels) {
    const p = computeScaledSpellPower(spell.basePower, lv, {
      affinity: opts.affinity,
      isBoss: opts.isBoss,
    });
    if (p >= targetPower) {
      return { intensity: lv, power: p, meetsTarget: true, meetsOverkill: false };
    }
  }

  // 3. Even at +2 Overload it's under targetPower — return max intensity (2) for best possible impact!
  const maxP = computeScaledSpellPower(spell.basePower, 2, {
    affinity: opts.affinity,
    isBoss: opts.isBoss,
  });
  return {
    intensity: 2,
    power: maxP,
    meetsTarget: maxP >= targetPower,
    meetsOverkill: maxP >= overkillGoal,
  };
}

/**
 * Picks a RANDOM viable learned spell (deduplicated per Skill Track so every learned math area
 * gets equal representation) and auto-adjusts its intensity for maximum impact!
 * - Skips 🛡️ Immune spells.
 * - Prefers 💥 Weak learned tracks that can defeat/pace the enemy; otherwise picks randomly among
 *   ALL viable non-immune learned tracks (auto-adjusted up to +2 so lower-tier tracks can shine too!).
 * - Avoids immediately repeating `lastSpellId` whenever 2+ viable tracks exist.
 */
export function pickAutoAdjustedBattleSpell(opts: {
  learnedCandidates: readonly AutoBattleSpellCandidate[];
  fallbackCandidates: readonly AutoBattleSpellCandidate[];
  affinity: MonsterAffinityProfile;
  targetPower: number;
  overkillTarget?: number;
  isBoss: boolean;
  lastSpellId?: string | null;
  rng?: () => number;
}): AutoBattleSpellPick {
  const rng = opts.rng ?? Math.random;

  // Keep the player's best learned spell per non-immune Skill Track
  // (preferring actively practicing unmastered spells over already-mastered spells!)
  const bestPerTrack = new Map<
    string,
    AutoBattleSpellCandidate & {
      aff: SpellAffinityKind;
      adj: ReturnType<typeof autoAdjustIntensityForTarget>;
    }
  >();

  for (const c of opts.learnedCandidates) {
    const aff = getSpellAffinity(c.spell.id, opts.affinity);
    if (aff === 'immune') continue;
    const trackKey = getTrackForSpellId(c.spell.id)?.track.id ?? c.spell.id;
    const adj = autoAdjustIntensityForTarget(c.spell, c.savedIntensity, opts.targetPower, {
      overkillTarget: opts.overkillTarget,
      affinity: aff,
      isBoss: opts.isBoss,
    });
    const prev = bestPerTrack.get(trackKey);
    const curPracticing = Boolean(c.isPracticing);
    const prevPracticing = Boolean(prev?.isPracticing);
    const better =
      !prev ||
      (curPracticing !== prevPracticing
        ? curPracticing
        : c.spell.basePower > prev.spell.basePower);
    if (better) {
      bestPerTrack.set(trackKey, { ...c, aff, adj });
    }
  }

  const learnedList = Array.from(bestPerTrack.values());

  const chooseWeightedRandom = <
    T extends { spell: SpellDef; spellIndex: number; aff: SpellAffinityKind; adj: { intensity: IntensityLevel } },
  >(
    pool: T[],
  ): AutoBattleSpellPick => {
    const nonRepeat =
      opts.lastSpellId && pool.length > 1
        ? pool.filter((x) => x.spell.id !== opts.lastSpellId)
        : pool;
    const finalPool = nonRepeat.length > 0 ? nonRepeat : pool;
    // Give 💥 Weak tracks a 2x weight while still rotating freely across ALL viable learned tracks!
    const weights = finalPool.map((x) => (x.aff === 'weak' ? 2 : 1));
    const totalW = weights.reduce((a, b) => a + b, 0);
    let roll = (rng() % 1 + 1) % 1 * totalW;
    for (let i = 0; i < finalPool.length; i++) {
      roll -= weights[i];
      if (roll <= 0) {
        return { spellIndex: finalPool[i].spellIndex, intensity: finalPool[i].adj.intensity };
      }
    }
    const last = finalPool[finalPool.length - 1];
    return { spellIndex: last.spellIndex, intensity: last.adj.intensity };
  };

  if (learnedList.length > 0) {
    // Prefer actively practicing (unmastered) learned spells by default so battles naturally help master them!
    const practicingList = learnedList.filter((x) => x.isPracticing);
    const candidatePool = practicingList.length > 0 ? practicingList : learnedList;

    // Pool ALL viable non-immune tracks in the active pool (auto-adjusted up to +2 Overload)
    const anyViable = candidatePool.filter((x) => x.adj.meetsTarget);
    if (anyViable.length > 0) return chooseWeightedRandom(anyViable);

    // If none meet targetPower yet, prefer 💥 Weak tracks, otherwise strongest tracks in the pool
    const weakAny = candidatePool.filter((x) => x.aff === 'weak');
    if (weakAny.length > 0) return chooseWeightedRandom(weakAny);

    const maxPower = Math.max(...candidatePool.map((x) => x.adj.power));
    const topLearned = candidatePool.filter((x) => x.adj.power >= Math.round(maxPower * 0.75));
    return chooseWeightedRandom(topLearned);
  }

  // Fallback if EVERY learned spell is 🛡️ Immune to this enemy: pick a 💥 Weak (or unshielded) track!
  const nonImmuneFallback = opts.fallbackCandidates
    .map((c) => {
      const aff = getSpellAffinity(c.spell.id, opts.affinity);
      return {
        ...c,
        aff,
        adj: autoAdjustIntensityForTarget(c.spell, c.savedIntensity, opts.targetPower, {
          overkillTarget: opts.overkillTarget,
          affinity: aff,
          isBoss: opts.isBoss,
        }),
      };
    })
    .filter((c) => c.aff !== 'immune');

  const weakFallback = nonImmuneFallback.filter((c) => c.aff === 'weak');
  if (weakFallback.length > 0) return chooseWeightedRandom(weakFallback);
  if (nonImmuneFallback.length > 0) return chooseWeightedRandom(nonImmuneFallback);

  const first = opts.learnedCandidates[0] ?? opts.fallbackCandidates[0];
  return { spellIndex: first?.spellIndex ?? 0, intensity: 0 };
}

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
