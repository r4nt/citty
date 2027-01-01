import type { BiText, Lang } from '../i18n/strings';

export type LocalizableText = string | BiText;

export function resolveExpr(expr: LocalizableText, lang: Lang): string {
  return typeof expr === 'string' ? expr : expr[lang];
}

export type IntensityLevel = -1 | 0 | 1 | 2;
export type SkullRating = 0 | 1 | 2;
export type MathBranch = 'arithmetic' | 'measures' | 'geometry' | 'fractions' | 'logic';

export type InputKind =
  | 'integer'
  | 'decimal'
  | 'remainder'
  | 'compare'
  | 'fraction'
  | 'term'
  | 'equation'
  | 'written-div'
  | 'written-mult';

export type VisualDiagram =
  | { kind: 'ten-frame'; filledA: number; filledB: number; highlightBridge?: boolean }
  | { kind: 'array'; rows: number; cols: number; groupSize?: number }
  | { kind: 'number-line'; min: number; max: number; start: number; jump: number }
  | {
      kind: 'fraction-bars';
      aNum: number;
      aDen: number;
      bNum?: number;
      bDen?: number;
      commonDen?: number;
    }
  | {
      kind: 'rectangle-area';
      width: number;
      height: number;
      unit: string;
      ask: 'area' | 'perimeter';
      cutoutTiles?: number;
      cutoutW?: number;
      cutoutH?: number;
    }
  | { kind: 'balance-scale'; leftLabel: string; rightLabel: string; stepNote?: BiText }
  | {
      kind: 'angle-triangle';
      a: number;
      b: number;
      cLabel: string;
      aLabel?: string;
      bLabel?: string;
    }
  | {
      kind: 'shape-2d';
      shape:
        | 'triangle'
        | 'equilateral-triangle'
        | 'isosceles-triangle'
        | 'square'
        | 'rectangle'
        | 'pentagon'
        | 'hexagon';
      highlightCorners?: boolean;
      showEqualTicks?: boolean;
      sideLabel?: string;
    }
  | {
      kind: 'clock-span';
      startH: number;
      startM: number;
      endH?: number;
      endM?: number;
      hoursCount?: number;
    }
  | { kind: 'tally-marks'; count: number; rows?: readonly { label: BiText; count: number }[] }
  | { kind: 'marble-bag'; red: number; blue: number }
  | { kind: 'mirror-grid'; minCol: number; maxCol: number; mirrorCol: number; pointCol: number }
  | {
      kind: 'solid-3d';
      solid: 'cube' | 'cuboid' | 'pyramid' | 'cylinder' | 'tri-prism';
      dimA?: string;
      dimB?: string;
      dimC?: string;
    }
  | {
      kind: 'data-table';
      title: BiText;
      colHeaders: readonly [BiText, BiText];
      rows: readonly { label: BiText; value: number; highlight?: boolean }[];
      unit?: string;
      showBars?: boolean;
    }
  | { kind: 'spinner-wheel'; total: number; gold: number; silver?: number }
  | { kind: 'map-scale'; mapCm: number; scaleMetersPerCm: number; ask: 'real' | 'map' }
  | {
      kind: 'coord-plane';
      x1: number;
      y1: number;
      x2: number;
      y2: number;
      labelA?: string;
      labelB?: string;
    }
  | {
      kind: 'circle-measure';
      show: 'radius' | 'diameter';
      knownLabel: string;
      askLabel: string;
    }
  | { kind: 'angle-arc'; total: 90 | 180 | 360; knownDeg: number }
  | {
      kind: 'polygon-area';
      shape: 'parallelogram' | 'triangle' | 'trapezoid';
      baseLabel: string;
      topLabel?: string;
      heightLabel: string;
    }
  | {
      kind: 'percent-bar';
      pct: number;
      totalLabel: string;
      partLabel: string;
      hidePct?: boolean;
    }
  | {
      kind: 'parallel-angles';
      mode: 'vertical' | 'supplementary' | 'z-angle' | 'f-neighbor';
      alphaDeg: number;
      askSymbol: string;
    }
  | { kind: 'quad-angles'; a: number; b: number; c: number; dLabel: string }
  | { kind: 'thales-semicircle'; alphaDeg: number; askLabel: string }
  | { kind: 'triangle-sides'; sideA: string; sideB: string; sideC: string }
  | { kind: 'data-bars'; values: readonly number[]; mode: 'bars' | 'dot-plot' }
  | {
      kind: 'boxplot';
      min: number;
      q1: number;
      median: number;
      q3: number;
      max: number;
      hideQ1?: boolean;
      highlightIqr?: boolean;
    };

export type EquationTermInit =
  | { kind: 'x'; coeff: number }
  | { kind: 'const'; value: number }
  | { kind: 'bracket'; mult: number; xCoeff: number; constVal: number };

export interface EquationSpec {
  left: readonly EquationTermInit[];
  right: readonly EquationTermInit[];
  targetX: number;
  /**
   * When true (Word Problems!), Phase 1 asks the student to WRITE the equation from the text first,
   * and Phase 2 lets them simplify & solve their equation step-by-step on the balance scale!
   */
  requireWriteFirst?: boolean;
  /** Example equation shown in hint during Phase 1 if the student gets stuck writing it. */
  sampleEquation?: string;
  /** When true, enables the UX Spotlight Coach automatically on start (great for Grade 3 intro!). */
  autoGuided?: boolean;
}

export interface WrittenDivSpec {
  dividend: number;
  divisor: number;
  quotient: number;
  /** Non-zero remainder when dividing with remainder (default 0). */
  remainder?: number;
}

export interface WrittenMultSpec {
  a: number;
  b: number;
  product: number;
}

export interface ExpectedAnswer {
  kind: InputKind;
  /** Used for integer / decimal */
  numberValue?: number;
  /** Optional list of equally valid integer answers (e.g. any missing digit making a number divisible by 3) */
  acceptedNumbers?: readonly number[];
  /** Used for remainder */
  quotient?: number;
  remainder?: number;
  /** Used for compare */
  compareOp?: '<' | '=' | '>';
  /** Used for fraction */
  num?: number;
  den?: number;
  /** Used for algebraic term (linear expression in x, a, b) */
  termExpr?: string;
  /** Optional initial clickable tiles for interactive step-by-step term simplification (kind: 'term'). */
  termTiles?: readonly EquationTermInit[];
  /** Used for interactive step-by-step equation solver */
  equationSpec?: EquationSpec;
  /** Used for interactive step-by-step written division (Schriftliches Dividieren) */
  writtenDivSpec?: WrittenDivSpec;
  /** Used for interactive step-by-step written multiplication (Schriftliches Multiplizieren) */
  writtenMultSpec?: WrittenMultSpec;
  /** Optional unit badge shown beside numeric input */
  unit?: string;
  /** Optional prefix shown before input, e.g. "x =" */
  prefix?: string;
  /** Allow negative sign toggle on integer keypad */
  allowNegative?: boolean;
}

export interface MathRiddle {
  prompt: BiText;
  expression: LocalizableText;
  expected: ExpectedAnswer;
  hint: BiText;
  diagram?: VisualDiagram;
  expectedSeconds: number;
  /** Optional style tag: 'word-problem' marks exam-style Sachaufgaben / text puzzles! */
  riddleStyle?: 'standard' | 'word-problem';
}

export interface TeachingCard {
  text: BiText;
  /** Optional short chalkboard example callout shown prominently below the character's speech bubble. */
  example?: BiText;
  /** Optional reaction line spoken by Lumia the Fairy after this card. */
  lumiaReaction?: BiText;
  diagram?: VisualDiagram;
  /** Optional interactive Teacher Walkthrough equation solved live step-by-step on the real balance UI! */
  equationDemo?: EquationSpec;
}

export interface SpellDef {
  id: string;
  grade: 1 | 2 | 3 | 4 | 5 | 6 | 7;
  branch: MathBranch;
  /** Official LehrplanPLUS Bayern Lernbereich code(s), e.g. 'M1/2 LB 1.2' or 'M7 LB 3'. */
  lehrplanRef: string;
  /** Optional secondary LehrplanPLUS Bayern Lernbereich codes also covered by this spell. */
  lehrplanSecondaryRefs?: readonly string[];
  /** Skill Graph DAG: conceptual prerequisite spell IDs recommended before this spell. */
  requires?: readonly string[];
  /**
   * Skill Graph DAG: lower-level spell IDs that are automatically trained & implicitly proven
   * whenever this spell is mastered (e.g. big division trains mult, add & sub — NOT fractions!).
   */
  trains?: readonly string[];
  name: BiText;
  topic: BiText;
  teacherName: BiText;
  teacherShop: BiText;
  basePower: number;
  accentColor: string;
  explanationCards: readonly TeachingCard[];
  /** What Lumia the Fairy asks / notes down for her Fairy Mathmagic Test! */
  fairyCheckNote: BiText;
  /** Optional cute mistake Lumia makes during the Act 3 study session so the player can coach her! */
  lumiaMistake?: {
    wrongAttempt: BiText;
    expression: LocalizableText;
    expected: ExpectedAnswer;
    hint: BiText;
  };
  generate: (intensity: IntensityLevel) => MathRiddle;
}

export const INTENSITY_MULTIPLIERS: Record<IntensityLevel, number> = {
  '-1': 0.7,
  '0': 1.0,
  '1': 1.45,
  '2': 2.0,
};

export function computeSpellPower(basePower: number, intensity: IntensityLevel): number {
  return Math.max(1, Math.round(basePower * INTENSITY_MULTIPLIERS[intensity]));
}
