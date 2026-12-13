import type { SpellDef } from '../types';
import { GRADE1_SPELLS } from './grade1';
import { GRADE2_SPELLS } from './grade2';
import { GRADE3_SPELLS } from './grade3';
import { GRADE4_SPELLS } from './grade4';
import { GRADE5_SPELLS } from './grade5';
import { GRADE6_SPELLS } from './grade6';
import { GRADE7_SPELLS } from './grade7';

export { LEHRPLAN_BY_CODE, LEHRPLAN_ITEMS, type LehrplanItem } from './lehrplan';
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
 * Full Bavarian LehrplanPLUS Grades 1–7 Curriculum (Grundschule M1/2, M3/4 & Gymnasium M5–M7):
 * 47 spells organized cleanly by grade and sorted by grade then basePower.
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
