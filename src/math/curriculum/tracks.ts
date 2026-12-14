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
 * 11 coherent, 1-dimensional Skill-Ladder Tracks covering 100% of all 59 LehrplanPLUS spells.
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
    spellIds: ['g6-decimals', 'g6-frac-decimal', 'g6-percent', 'g7-percent-applied'],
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
      'g4-charts-chance',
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

/** Pure, stateless mapping of (spellId, intensity) -> deterministic 1D position inside its track. */
export function getTrackLinearStep(
  spellId: string,
  intensity: IntensityLevel,
): TrackLinearStep | null {
  const info = getTrackForSpellId(spellId);
  if (!info) return null;
  const clampedInt = Math.max(-1, Math.min(2, intensity)) as IntensityLevel;
  return {
    track: info.track,
    rungIndex: info.rungIndex,
    intensity: clampedInt,
    linearIndex: info.rungIndex * 4 + (clampedInt + 1),
    totalSteps: info.track.spellIds.length * 4,
  };
}

/**
 * Pure, stateless, 100% symmetric 1D step inside a Skill Track:
 *   linearIndex = rungIndex * 4 + (intensity + 1)
 * Stepping +1 then -1 ALWAYS returns to the exact same (spellId, intensity),
 * with zero dependence on persisted ratings or adaptive history!
 */
export function stepInsideTrack(
  spellId: string,
  intensity: IntensityLevel,
  direction: -1 | 1,
): { spellId: string; intensity: IntensityLevel; changedRung: boolean } {
  const pos = getTrackLinearStep(spellId, intensity);
  if (!pos) {
    const nextInt = Math.max(-1, Math.min(2, intensity + direction)) as IntensityLevel;
    return { spellId, intensity: nextInt, changedRung: false };
  }

  const nextLinear = Math.max(0, Math.min(pos.totalSteps - 1, pos.linearIndex + direction));
  if (nextLinear === pos.linearIndex) {
    return { spellId, intensity: pos.intensity, changedRung: false };
  }

  const nextRung = Math.floor(nextLinear / 4);
  const nextInt = ((nextLinear % 4) - 1) as IntensityLevel;
  return {
    spellId: pos.track.spellIds[nextRung],
    intensity: nextInt,
    changedRung: nextRung !== pos.rungIndex,
  };
}

/** Helper to resolve a track's spell ID to its global index in `allSpells`. */
export function findGlobalSpellIndex(allSpells: readonly SpellDef[], spellId: string): number {
  return allSpells.findIndex((s) => s.id === spellId);
}
