import type { SpellDef } from '../types';
import { GRADE1_SPELLS } from './grade1';
import { GRADE2_SPELLS } from './grade2';
import { GRADE3_SPELLS } from './grade3';
import { GRADE4_SPELLS } from './grade4';
import { GRADE5_SPELLS } from './grade5';
import { GRADE6_SPELLS } from './grade6';
import { GRADE7_SPELLS } from './grade7';

export {
  getMathTopicClass,
  getMathTopicClassMeta,
  MATH_TOPIC_CLASSES,
  type MathTopicClass,
  type MathTopicClassMeta,
} from './categories';
export {
  findGlobalSpellIndex,
  getBranchingNextPaths,
  getSkillTrackById,
  getTrackForSpellId,
  getTrackLinearStep,
  SKILL_TRACKS,
  stepInsideTrack,
  type NextPathOption,
  type SkillTrackDef,
  type SkillTrackId,
  type TrackLinearStep,
} from './tracks';
export {
  computeSkillGraphState,
  MASTERY_CLEAN_SOLVES_REQUIRED,
  validateSkillGraphDAG,
  type GraphValidationResult,
  type NodeMasteryStatus,
  type RpgSkillTier,
  type SkillGraphState,
  type SpellMasteryRecord,
} from './graph';
export { LEHRPLAN_BY_CODE, LEHRPLAN_ITEMS, type LehrplanItem } from './lehrplan';
export {
  generateWordProblem,
  getWordProblemSpellIds,
  hasWordProblem,
} from './wordProblems';
export {
  GRADE1_SPELLS,
  GRADE2_SPELLS,
  GRADE3_SPELLS,
  GRADE4_SPELLS,
  GRADE5_SPELLS,
  GRADE6_SPELLS,
  GRADE7_SPELLS,
};

/**
 * Full Bavarian LehrplanPLUS Grades 1–7 Skill Graph Curriculum (Grundschule M1/2, M3/4 & Gymnasium M5–M7):
 * 57 distinct, non-duplicative spells with explicit `requires` + `trains` DAG edges and exam text puzzles!
 */
export const CURRICULUM_SPELLS: readonly SpellDef[] = [
  ...GRADE1_SPELLS,
  ...GRADE2_SPELLS,
  ...GRADE3_SPELLS,
  ...GRADE4_SPELLS,
  ...GRADE5_SPELLS,
  ...GRADE6_SPELLS,
  ...GRADE7_SPELLS,
].sort((a, b) => a.grade - b.grade || a.basePower - b.basePower);
