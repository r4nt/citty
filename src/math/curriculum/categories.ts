import type { BiText } from '../../i18n/strings';
import type { SpellDef } from '../types';

export type MathTopicClass =
  | 'algebra'
  | 'arithmetic'
  | 'fractions'
  | 'geometry'
  | 'measures'
  | 'data';

export interface MathTopicClassMeta {
  id: MathTopicClass;
  icon: string;
  label: BiText;
  color: string;
}

export const MATH_TOPIC_CLASSES: readonly MathTopicClassMeta[] = [
  {
    id: 'algebra',
    icon: '⚖️',
    label: { de: 'Algebra & Gleichungen', en: 'Algebra & Equations' },
    color: '#f472b6',
  },
  {
    id: 'arithmetic',
    icon: '➕',
    label: { de: 'Zahlen & Rechnen', en: 'Numbers & Arithmetic' },
    color: '#ffb347',
  },
  {
    id: 'fractions',
    icon: '🍕',
    label: { de: 'Brüche, Komma & %', en: 'Fractions, Decimals & %' },
    color: '#56f5a8',
  },
  {
    id: 'geometry',
    icon: '📐',
    label: { de: 'Geometrie & Winkel', en: 'Geometry & Angles' },
    color: '#62ffd0',
  },
  {
    id: 'measures',
    icon: '⏰',
    label: { de: 'Größen & Dreisatz', en: 'Measures & Ratios' },
    color: '#ffd25a',
  },
  {
    id: 'data',
    icon: '📊',
    label: { de: 'Daten & Zufall', en: 'Data & Probability' },
    color: '#a78bfa',
  },
];

const ALGEBRA_IDS = new Set<string>([
  'g3-balance-intro',
  'g5-brackets',
  'g7-terms',
  'g7-expand-factor',
  'g7-equations',
]);

const DATA_IDS = new Set<string>([
  'g2-dice-tally',
  'g2-marble-chance',
  'g4-charts-chance',
  'g4-spinner-chance',
  'g6-data-relfreq',
  'g7-stats-median',
  'g7-boxplots-mode',
]);

/**
 * Classifies every curriculum spell into one of 6 intuitive Math Classes
 * (splitting Algebra & Equations cleanly out from Data/Probability and Arithmetic).
 */
export function getMathTopicClass(spell: SpellDef): MathTopicClass {
  if (ALGEBRA_IDS.has(spell.id)) return 'algebra';
  if (DATA_IDS.has(spell.id)) return 'data';
  if (spell.branch === 'fractions') return 'fractions';
  if (spell.branch === 'geometry') return 'geometry';
  if (spell.branch === 'measures') return 'measures';
  return 'arithmetic';
}

export function getMathTopicClassMeta(id: MathTopicClass): MathTopicClassMeta {
  return MATH_TOPIC_CLASSES.find((c) => c.id === id) ?? MATH_TOPIC_CLASSES[1];
}
