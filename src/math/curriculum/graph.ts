import type { SkullRating, SpellDef } from '../types';

export type NodeMasteryStatus = 'mastered' | 'trained' | 'frontier' | 'locked';

/** The 3 clear RPG Skill Tree visual tiers. */
export type RpgSkillTier = 'mastered' | 'practicing' | 'locked';

export interface SpellMasteryRecord {
  /** Number of exercises solved cleanly on the first try, relatively fast, and without hints. */
  cleanFastSolves: number;
  /** Total correct solves recorded for this spell. */
  totalSolves: number;
}

/** Number of clean, fast, hint-free solves required to truly MASTER a skill node! */
export const MASTERY_CLEAN_SOLVES_REQUIRED = 3;

export interface SkillGraphState {
  /** Spells directly mastered (either >= 3 clean fast hint-free solves when `spellMastery` is provided, or legacy learned). */
  masteredDirect: ReadonlySet<string>;
  /** Spells implicitly trained/proven via mastering a higher spell (`spellId -> sourceSpellId`). */
  trainedImplicit: ReadonlyMap<string, string>;
  /** All spells considered covered (explicitly mastered OR implicitly trained). */
  coveredIds: ReadonlySet<string>;
  /** Detailed status of every spell node in the graph. */
  statusById: ReadonlyMap<string, NodeMasteryStatus>;
  /** Simplified 3-color RPG Skill Tree tier for every spell node: mastered | practicing | locked. */
  rpgTierById: ReadonlyMap<string, RpgSkillTier>;
}

export interface GraphValidationResult {
  valid: boolean;
  missingRefs: string[];
  cycles: string[][];
}

/**
 * Computes live mastery & transitive implicit training across the Curriculum Skill Graph (DAG).
 * - When `spellMastery` is provided: a spell is directly MASTERED once it has at least
 *   `MASTERY_CLEAN_SOLVES_REQUIRED` (3) clean, fast, hint-free solves (and isn't rated 2 Skulls).
 * - Spells that are learned/in-progress (< 3 clean fast solves) OR whose in-range prerequisites
 *   are all mastered are marked `'practicing'` (active to be chosen!).
 * - Spells with unmastered prerequisites that haven't been started yet are `'locked'` (not yet freed up).
 */
export function computeSkillGraphState(
  spells: readonly SpellDef[],
  learnedSpellIds: ReadonlySet<string>,
  spellRatings?: ReadonlyMap<string, SkullRating>,
  spellMastery?: ReadonlyMap<string, SpellMasteryRecord>,
): SkillGraphState {
  const byId = new Map<string, SpellDef>(spells.map((s) => [s.id, s]));
  const masteredDirect = new Set<string>();
  const trainedImplicit = new Map<string, string>();

  if (spellMastery) {
    for (const spell of spells) {
      const rec = spellMastery.get(spell.id);
      const rating = spellRatings?.get(spell.id);
      if (rec && rec.cleanFastSolves >= MASTERY_CLEAN_SOLVES_REQUIRED && rating !== 2) {
        masteredDirect.add(spell.id);
      }
    }
  } else {
    for (const id of learnedSpellIds) {
      if (byId.has(id)) masteredDirect.add(id);
    }
  }

  // Propagate implicit mastery transitively along `trains` edges for confidently mastered spells (rating !== 2)
  for (const sourceId of masteredDirect) {
    const rating = spellRatings?.get(sourceId);
    if (rating === 2) continue; // Keep underlying skills visible if student rated the higher skill Hard (2 skulls)

    const queue: string[] = [...(byId.get(sourceId)?.trains ?? [])];
    const visited = new Set<string>([sourceId]);
    while (queue.length > 0) {
      const targetId = queue.shift()!;
      if (visited.has(targetId) || !byId.has(targetId)) continue;
      visited.add(targetId);

      if (!masteredDirect.has(targetId) && !trainedImplicit.has(targetId)) {
        trainedImplicit.set(targetId, sourceId);
      }
      for (const next of byId.get(targetId)?.trains ?? []) {
        if (!visited.has(next)) queue.push(next);
      }
    }
  }

  const coveredIds = new Set<string>([...masteredDirect, ...trainedImplicit.keys()]);
  const statusById = new Map<string, NodeMasteryStatus>();
  const rpgTierById = new Map<string, RpgSkillTier>();

  for (const spell of spells) {
    if (masteredDirect.has(spell.id)) {
      statusById.set(spell.id, 'mastered');
      rpgTierById.set(spell.id, 'mastered');
    } else if (trainedImplicit.has(spell.id)) {
      statusById.set(spell.id, 'trained');
      rpgTierById.set(spell.id, 'mastered');
    } else {
      const reqs = spell.requires ?? [];
      // Prerequisites outside the currently visible Grade Range are treated as already cleared
      const allReqsCovered = reqs.every((r) => !byId.has(r) || coveredIds.has(r));
      const isStarted = learnedSpellIds.has(spell.id) || (spellMastery?.get(spell.id)?.totalSolves ?? 0) > 0;
      const isPracticing = allReqsCovered || isStarted;
      statusById.set(spell.id, isPracticing ? 'frontier' : 'locked');
      rpgTierById.set(spell.id, isPracticing ? 'practicing' : 'locked');
    }
  }

  return {
    masteredDirect,
    trainedImplicit,
    coveredIds,
    statusById,
    rpgTierById,
  };
}

/**
 * Validates that both `requires` and `trains` edges reference real spells
 * and form a strict Directed Acyclic Graph (zero cycles!).
 */
export function validateSkillGraphDAG(spells: readonly SpellDef[]): GraphValidationResult {
  const byId = new Map<string, SpellDef>(spells.map((s) => [s.id, s]));
  const missingRefs: string[] = [];

  for (const s of spells) {
    for (const r of s.requires ?? []) {
      if (!byId.has(r)) missingRefs.push(`${s.id}.requires -> ${r}`);
    }
    for (const t of s.trains ?? []) {
      if (!byId.has(t)) missingRefs.push(`${s.id}.trains -> ${t}`);
    }
  }

  // DFS 3-color cycle detection across combined dependency edges (requires U trains)
  const color = new Map<string, 0 | 1 | 2>(); // 0=unvisited, 1=visiting, 2=done
  const cycles: string[][] = [];
  const stack: string[] = [];

  const dfs = (id: string): void => {
    color.set(id, 1);
    stack.push(id);
    const spell = byId.get(id);
    const neighbors = new Set<string>([...(spell?.requires ?? []), ...(spell?.trains ?? [])]);
    for (const nxt of neighbors) {
      if (!byId.has(nxt)) continue;
      const c = color.get(nxt) ?? 0;
      if (c === 1) {
        const idx = stack.indexOf(nxt);
        cycles.push([...stack.slice(idx), nxt]);
      } else if (c === 0) {
        dfs(nxt);
      }
    }
    stack.pop();
    color.set(id, 2);
  };

  for (const s of spells) {
    if ((color.get(s.id) ?? 0) === 0) dfs(s.id);
  }

  return {
    valid: missingRefs.length === 0 && cycles.length === 0,
    missingRefs,
    cycles,
  };
}
