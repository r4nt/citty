import type { IntensityLevel, MathRiddle, SpellDef } from '../types';
import { PRIMARY_WORD_PROBLEMS, type WordGen } from './wordProblemsPrimary';
import { SECONDARY_WORD_PROBLEMS } from './wordProblemsSecondary';

/**
 * Full 60/60 coverage of story-integrated Bavarian LehrplanPLUS text puzzles (Sachaufgaben, Grades 1–7)
 * across all 4 intensity tiers (-1, 0, +1, +2) = 240 difficulty combinations!
 * Every puzzle is set natively in Citty's Shadow Woods & Moonlit Lantern Town,
 * 100% spoiler-free, and awards +2 ⚡ Battle Power!
 */
const WORD_PROBLEM_GENERATORS: Readonly<Record<string, WordGen>> = {
  ...PRIMARY_WORD_PROBLEMS,
  ...SECONDARY_WORD_PROBLEMS,
};

export function hasWordProblem(spellId: string): boolean {
  return Object.prototype.hasOwnProperty.call(WORD_PROBLEM_GENERATORS, spellId);
}

export function getWordProblemSpellIds(): readonly string[] {
  return Object.keys(WORD_PROBLEM_GENERATORS);
}

/**
 * Generates a story-integrated exam-style text puzzle (Sachaufgabe) for a spell at the given intensity.
 * Covers all 60/60 curriculum spells across all 4 intensities (-1, 0, +1, +2)!
 */
export function generateWordProblem(spellId: string, intensity: IntensityLevel): MathRiddle | null {
  const gen = WORD_PROBLEM_GENERATORS[spellId];
  return gen ? gen(intensity) : null;
}

/**
 * Legacy helper kept for backward compatibility; no longer auto-wrapped onto CURRICULUM_SPELLS
 * because players explicitly toggle Pure Math <-> Story Puzzle (+2 ⚡) instead!
 */
export function withWordProblemMix(spell: SpellDef): SpellDef {
  return spell;
}
