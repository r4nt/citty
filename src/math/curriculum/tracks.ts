import type { BiText } from '../../i18n/strings';
import type { IntensityLevel, SpellDef } from '../types';

export type SkillTrackId =
  | 'algebra'
  | 'add-sub'
  | 'mult'
  | 'div'
  | 'number-sense'
  | 'fractions'
  | 'decimals-pct'
  | 'area-vol'
  | 'angles-geom'
  | 'measures'
  | 'data';

export interface SkillTrackDef {
  readonly id: SkillTrackId;
  readonly icon: string;
  readonly name: BiText;
  readonly spellName: BiText;
  readonly color: string;
  /** Strictly ordered spell IDs from easiest rung -> hardest rung inside this coherent 1D ladder! */
  readonly spellIds: readonly string[];
}

/**
 * 11 coherent, 1-dimensional Skill-Ladder Tracks covering 100% of all 66 LehrplanPLUS spells.
 * Each track has its own independent adaptive skill estimate, Mastery Rank, and seamless
 * `− / +` power stepping across rungs — with zero jarring topic jumps!
 */
export const SKILL_TRACKS: readonly SkillTrackDef[] = [
  {
    id: 'algebra',
    icon: '⚖️',
    name: { de: 'Algebra & Gleichungen', en: 'Algebra & Equations' },
    spellName: { de: 'Waage-Zauber', en: 'Balance Beam' },
    color: '#f472b6',
    spellIds: [
      'g3-balance-intro',
      'g7-terms',
      'g7-expand-factor',
      'g7-equations',
    ],
  },
  {
    id: 'add-sub',
    icon: '➕',
    name: { de: 'Addition & Subtraktion', en: 'Addition & Subtraction' },
    spellName: { de: 'Plus-Minus-Funke', en: 'Sum Spark' },
    color: '#ffb347',
    spellIds: [
      'g1-add-10',
      'g1-sub-10',
      'g1-compare',
      'g1-number-patterns',
      'g1-bridge-10',
      'g1-double-half',
      'g2-add-100',
      'g3-add-1000',
      'g3-written-sub',
    ],
  },
  {
    id: 'mult',
    icon: '✖️',
    name: { de: 'Multiplikation', en: 'Multiplication' },
    spellName: { de: 'Mal-Schmiede', en: 'Times Forge' },
    color: '#38bdf8',
    spellIds: [
      'g2-mult',
      'g3-semi-mult',
      'g4-written-mult',
    ],
  },
  {
    id: 'div',
    icon: '➗',
    name: { de: 'Division', en: 'Division' },
    spellName: { de: 'Teiler-Strahl', en: 'Division Ray' },
    color: '#60a5fa',
    spellIds: [
      'g2-div-rem',
      'g4-big-div',
      'g5-written-div-multi',
    ],
  },
  {
    id: 'number-sense',
    icon: '🔮',
    name: { de: 'Zahlen, Klammern & Potenzen', en: 'Integers, Brackets & Powers' },
    spellName: { de: 'Zahlen-Magie', en: 'Number Magic' },
    color: '#c084fc',
    spellIds: [
      'g3-round-place',
      'g4-million-place',
      'g4-divisibility',
      'g5-brackets',
      'g5-integers',
      'g5-int-mult-div',
      'g5-powers',
      'g5-primes-counting',
      'g5-prime-factors',
    ],
  },
  {
    id: 'fractions',
    icon: '🍕',
    name: { de: 'Brüche', en: 'Fractions' },
    spellName: { de: 'Bruch-Kristall', en: 'Fraction Prism' },
    color: '#56f5a8',
    spellIds: ['g6-equiv-frac', 'g6-fractions', 'g6-frac-mult-div'],
  },
  {
    id: 'decimals-pct',
    icon: '💯',
    name: { de: 'Komma & Prozent', en: 'Decimals & Percent' },
    spellName: { de: 'Prozent-Strahl', en: 'Percent Pulse' },
    color: '#34d399',
    spellIds: ['g6-decimals', 'g6-frac-decimal', 'g6-signed-decimals', 'g6-percent', 'g7-percent-applied'],
  },
  {
    id: 'area-vol',
    icon: '📦',
    name: { de: 'Flächen & Volumen', en: 'Area & Volume' },
    spellName: { de: 'Raum-Schild', en: 'Shape Ward' },
    color: '#2dd4bf',
    spellIds: [
      'g1-shapes-patterns',
      'g2-tiling-area',
      'g3-solids-3d',
      'g4-area-perim',
      'g5-surface-area',
      'g6-area-tri-para',
      'g6-trapezoid-comp',
      'g6-volume',
    ],
  },
  {
    id: 'angles-geom',
    icon: '📐',
    name: { de: 'Winkel & Geometrie', en: 'Angles & Geometry' },
    spellName: { de: 'Winkel-Prisma', en: 'Angle Prism' },
    color: '#62ffd0',
    spellIds: [
      'g3-symmetry-grid',
      'g5-angles-circles',
      'g5-angle-arc',
      'g5-coords-geom',
      'g7-angles',
      'g7-parallel-angles',
      'g7-congruence-thales',
      'g7-congruence-ineq',
    ],
  },
  {
    id: 'measures',
    icon: '⏰',
    name: { de: 'Größen & Dreisatz', en: 'Measures & Ratios' },
    spellName: { de: 'Maß-Kompass', en: 'Measure Compass' },
    color: '#ffd25a',
    spellIds: [
      'g2-time',
      'g2-money',
      'g3-units',
      'g4-scale-map',
      'g5-area-units',
      'g6-volume-units',
      'g5-dreisatz',
    ],
  },
  {
    id: 'data',
    icon: '📊',
    name: { de: 'Daten & Zufall', en: 'Data & Probability' },
    spellName: { de: 'Zufalls-Würfel', en: 'Chance Spark' },
    color: '#a78bfa',
    spellIds: [
      'g2-dice-tally',
      'g2-marble-chance',
      'g4-charts-chance',
      'g4-spinner-chance',
      'g6-data-relfreq',
      'g7-stats-median',
      'g7-boxplots-mode',
    ],
  },
];

const TRACK_BY_ID = new Map<SkillTrackId, SkillTrackDef>(SKILL_TRACKS.map((t) => [t.id, t]));
const SPELL_TO_TRACK = new Map<string, { track: SkillTrackDef; rungIndex: number }>();

for (const track of SKILL_TRACKS) {
  track.spellIds.forEach((spellId, rungIndex) => {
    SPELL_TO_TRACK.set(spellId, { track, rungIndex });
  });
}

export function getSkillTrackById(id: SkillTrackId): SkillTrackDef {
  return TRACK_BY_ID.get(id) ?? SKILL_TRACKS[0];
}

export function getTrackForSpellId(
  spellId: string,
): { track: SkillTrackDef; rungIndex: number } | null {
  return SPELL_TO_TRACK.get(spellId) ?? null;
}

export interface TrackLinearStep {
  track: SkillTrackDef;
  rungIndex: number;
  intensity: IntensityLevel;
  /** 0-based deterministic linear position inside the track: rungIndex * 4 + (intensity + 1) */
  linearIndex: number;
  totalSteps: number;
}

/** Pure, stateless mapping of (spellId, intensity) -> deterministic 1D position inside its track (optionally filtered to `allowedSpellIds`). */
export function getTrackLinearStep(
  spellId: string,
  intensity: IntensityLevel,
  allowedSpellIds?: ReadonlySet<string>,
): TrackLinearStep | null {
  const info = getTrackForSpellId(spellId);
  if (!info) return null;
  const effectiveIds = allowedSpellIds
    ? info.track.spellIds.filter((id) => allowedSpellIds.has(id))
    : info.track.spellIds;
  if (effectiveIds.length === 0) return null;
  const effRung = effectiveIds.indexOf(spellId);
  if (effRung < 0) return null;
  const clampedInt = Math.max(-1, Math.min(2, intensity)) as IntensityLevel;
  return {
    track: info.track,
    rungIndex: effRung,
    intensity: clampedInt,
    linearIndex: effRung * 4 + (clampedInt + 1),
    totalSteps: effectiveIds.length * 4,
  };
}

/**
 * Pure, stateless, 100% symmetric 1D step inside a Skill Track:
 *   linearIndex = rungIndex * 4 + (intensity + 1)
 * Stepping +1 then -1 ALWAYS returns to the exact same (spellId, intensity),
 * with zero dependence on persisted ratings or adaptive history!
 * When `allowedSpellIds` is given (e.g. Grade Range limit), stays strictly inside allowed rungs.
 */
export function stepInsideTrack(
  spellId: string,
  intensity: IntensityLevel,
  direction: -1 | 1,
  allowedSpellIds?: ReadonlySet<string>,
): { spellId: string; intensity: IntensityLevel; changedRung: boolean } {
  const pos = getTrackLinearStep(spellId, intensity, allowedSpellIds);
  if (!pos) {
    const nextInt = Math.max(-1, Math.min(2, intensity + direction)) as IntensityLevel;
    return { spellId, intensity: nextInt, changedRung: false };
  }

  const effectiveIds = allowedSpellIds
    ? pos.track.spellIds.filter((id) => allowedSpellIds.has(id))
    : pos.track.spellIds;
  const nextLinear = Math.max(0, Math.min(pos.totalSteps - 1, pos.linearIndex + direction));
  if (nextLinear === pos.linearIndex) {
    return { spellId, intensity: pos.intensity, changedRung: false };
  }

  const nextRung = Math.floor(nextLinear / 4);
  const nextInt = ((nextLinear % 4) - 1) as IntensityLevel;
  return {
    spellId: effectiveIds[nextRung],
    intensity: nextInt,
    changedRung: nextRung !== pos.rungIndex,
  };
}

/** Helper to resolve a track's spell ID to its global index in `allSpells`. */
export function findGlobalSpellIndex(allSpells: readonly SpellDef[], spellId: string): number {
  return allSpells.findIndex((s) => s.id === spellId);
}

export interface NextPathOption {
  track: SkillTrackDef;
  spell: SpellDef;
  spellIndex: number;
  /** 'direct' = builds directly on this spell/track via Skill Graph; 'explore' = another unmastered track */
  relation: 'direct' | 'explore';
}

/**
 * Computes up to `maxCount` branching "Next Path" choices in OTHER Skill Tracks
 * whenever the player reaches the ceiling (top rung) of a track!
 * Uses the Skill Graph DAG (`requires` + `trains`) first so natural continuations
 * (e.g. Add/Sub -> Division, Multiplication, Decimals; Fractions -> Decimals & Percent;
 * Integers/Brackets -> Algebra) appear first, then falls back to other tracks if at a Grade 7 leaf.
 */
export function getBranchingNextPaths(
  spellId: string,
  allSpells: readonly SpellDef[],
  learnedSpellIds?: ReadonlySet<string>,
  maxCount = 4,
  allowedSpellIds?: ReadonlySet<string>,
): NextPathOption[] {
  const curInfo = getTrackForSpellId(spellId);
  if (!curInfo) return [];
  const curTrack = curInfo.track;
  const curTrackSet = new Set(curTrack.spellIds);

  // Collect best candidate per OTHER track via Skill Graph edges
  const bestByTrack = new Map<
    SkillTrackId,
    { spell: SpellDef; spellIndex: number; score: number; relation: 'direct' | 'explore' }
  >();

  allSpells.forEach((candidate, idx) => {
    if (allowedSpellIds && !allowedSpellIds.has(candidate.id)) return;
    const candInfo = getTrackForSpellId(candidate.id);
    if (!candInfo || candInfo.track.id === curTrack.id) return;

    const deps = [...(candidate.requires ?? []), ...(candidate.trains ?? [])];
    const directOnSpell = deps.includes(spellId);
    const directOnTrack = !directOnSpell && deps.some((d) => curTrackSet.has(d));
    if (!directOnSpell && !directOnTrack) return;

    const isUnlearned = !learnedSpellIds?.has(candidate.id);
    // Higher score = stronger match: direct dependent of ceiling spell > track dependent; prefer unlearned & gentler entry
    const score =
      (directOnSpell ? 100 : 50) +
      (isUnlearned ? 25 : 0) -
      candInfo.rungIndex * 2;

    const prev = bestByTrack.get(candInfo.track.id);
    if (!prev || score > prev.score) {
      bestByTrack.set(candInfo.track.id, {
        spell: candidate,
        spellIndex: idx,
        score,
        relation: 'direct',
      });
    }
  });

  const out: NextPathOption[] = [...bestByTrack.entries()]
    .sort((a, b) => b[1].score - a[1].score)
    .slice(0, maxCount)
    .map(([trackId, entry]) => ({
      track: getSkillTrackById(trackId),
      spell: entry.spell,
      spellIndex: entry.spellIndex,
      relation: entry.relation,
    }));

  // If fewer than 3 direct DAG paths (e.g. Grade 7 leaf tracks like Algebra or Data),
  // suggest other tracks (preferring ones with unlearned spells) so there's NEVER a dead end!
  if (out.length < Math.min(3, maxCount)) {
    const chosenTracks = new Set<SkillTrackId>([curTrack.id, ...out.map((o) => o.track.id)]);
    const currentSpell = allSpells.find((s) => s.id === spellId);
    const curGrade = currentSpell?.grade ?? 1;

    const exploreCandidates: { option: NextPathOption; score: number }[] = [];
    for (const track of SKILL_TRACKS) {
      if (chosenTracks.has(track.id)) continue;
      const trackIds = allowedSpellIds
        ? track.spellIds.filter((id) => allowedSpellIds.has(id))
        : track.spellIds;
      if (trackIds.length === 0) continue;
      // Pick the first unlearned spell in that track (or its top spell if all learned)
      const targetId =
        trackIds.find((id) => !learnedSpellIds?.has(id)) ??
        trackIds[trackIds.length - 1];
      const idx = findGlobalSpellIndex(allSpells, targetId);
      if (idx < 0) continue;
      const sp = allSpells[idx];
      const hasUnlearned = trackIds.some((id) => !learnedSpellIds?.has(id));
      const score = (hasUnlearned ? 40 : 0) - Math.abs(sp.grade - curGrade) * 3;
      exploreCandidates.push({
        option: { track, spell: sp, spellIndex: idx, relation: 'explore' },
        score,
      });
    }

    exploreCandidates.sort((a, b) => b.score - a.score);
    for (const c of exploreCandidates) {
      if (out.length >= Math.min(3, maxCount)) break;
      out.push(c.option);
    }
  }

  return out;
}
