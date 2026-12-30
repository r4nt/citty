import type { BiText } from '../i18n/strings';
import type { EquationSpec, EquationTermInit } from './types';

export type EqSide = 'left' | 'right';
export type BalanceOp = 'add' | 'sub' | 'mul' | 'div';

/** Exact reduced rational number (d > 0, gcd(|n|, d) === 1; 0 is { n: 0, d: 1 }). */
export interface Rat {
  readonly n: number;
  readonly d: number;
}

function gcdInt(a: number, b: number): number {
  let x = Math.abs(Math.round(a));
  let y = Math.abs(Math.round(b));
  while (y !== 0) {
    const t = x % y;
    x = y;
    y = t;
  }
  return x || 1;
}

export function rat(n: number, d = 1): Rat {
  if (!Number.isFinite(n) || !Number.isFinite(d) || d === 0) {
    return { n: 0, d: 1 };
  }
  if (n === 0) return { n: 0, d: 1 };
  const sign = d < 0 ? -1 : 1;
  const rn = Math.round(n) * sign;
  const rd = Math.round(Math.abs(d));
  const g = gcdInt(rn, rd);
  return { n: rn / g, d: rd / g };
}

export function toRat(v: number | Rat): Rat {
  if (typeof v === 'number') {
    if (Number.isInteger(v)) return rat(v, 1);
    const scale = 1000;
    return rat(Math.round(v * scale), scale);
  }
  return rat(v.n, v.d);
}

export function ratAdd(a: Rat, b: Rat): Rat {
  return rat(a.n * b.d + b.n * a.d, a.d * b.d);
}

export function ratSub(a: Rat, b: Rat): Rat {
  return rat(a.n * b.d - b.n * a.d, a.d * b.d);
}

export function ratMul(a: Rat, b: Rat): Rat {
  return rat(a.n * b.n, a.d * b.d);
}

export function ratDiv(a: Rat, b: Rat): Rat {
  return rat(a.n * b.d, a.d * b.n);
}

export function ratNeg(a: Rat): Rat {
  return { n: -a.n, d: a.d };
}

export function ratEq(a: Rat, b: Rat): boolean {
  return a.n === b.n && a.d === b.d;
}

export function ratIsZero(a: Rat): boolean {
  return a.n === 0;
}

export function ratIsOne(a: Rat): boolean {
  return a.n === 1 && a.d === 1;
}

export function ratIsInt(a: Rat): boolean {
  return a.d === 1;
}

export function ratToNum(a: Rat): number {
  return a.n / a.d;
}

export function formatRatAbs(r: Rat): string {
  return r.d === 1 ? `${Math.abs(r.n)}` : `${Math.abs(r.n)}/${r.d}`;
}

export function formatRat(r: Rat): string {
  if (r.n < 0) return `−${formatRatAbs(r)}`;
  return formatRatAbs(r);
}

/**
 * Parses a user-entered integer, fraction, or finite decimal (e.g. "4", "-3", "1/3", "-14/3", "0.5", "-1,25").
 * Reports `isSimplified: false` when the user entered an unreduced fraction like "12/3" or "2/6".
 */
export function parseRatInput(raw: string): { rat: Rat; isSimplified: boolean } | null {
  const s = raw.trim().replace(/−/g, '-').replace(/,/g, '.').replace(/\s+/g, '');
  if (!s) return null;
  const parts = s.split('/');
  if (parts.length > 2) return null;
  if (parts.length === 1) {
    if (/^-?\d+$/.test(parts[0])) {
      const n = Number(parts[0]);
      if (!Number.isSafeInteger(n)) return null;
      return { rat: rat(n, 1), isSimplified: true };
    }
    const decMatch = parts[0].match(/^(-?)(\d*)\.(\d+)$/);
    if (!decMatch) return null;
    const [, sign, intPart, fracPart] = decMatch;
    if (fracPart.length > 6) return null;
    const denom = 10 ** fracPart.length;
    const numAbs = Number(`${intPart || '0'}${fracPart}`);
    if (!Number.isSafeInteger(numAbs) || !Number.isSafeInteger(denom)) return null;
    const signedNum = sign === '-' ? -numAbs : numAbs;
    return { rat: rat(signedNum, denom), isSimplified: true };
  }
  if (!/^-?\d+$/.test(parts[0]) || !/^-?\d+$/.test(parts[1])) return null;
  const rawN = Number(parts[0]);
  const rawD = Number(parts[1]);
  if (!Number.isSafeInteger(rawN) || !Number.isSafeInteger(rawD) || rawD === 0) return null;
  const reduced = rat(rawN, rawD);
  const isSimplified =
    rawD > 1 && gcdInt(rawN, rawD) === 1 && reduced.d > 1;
  return { rat: reduced, isSimplified };
}

export type EqTile =
  | { id: string; kind: 'x'; coeff: Rat }
  | { id: string; kind: 'const'; value: Rat }
  | { id: string; kind: 'bracket'; mult: Rat; xCoeff: Rat; constVal: Rat }
  | { id: string; kind: 'div'; innerKind: 'x' | 'const'; innerVal: Rat; divisor: Rat }
  | { id: string; kind: 'div-bracket'; mult: Rat; xCoeff: Rat; constVal: Rat; divisor: Rat }
  | { id: string; kind: 'mul'; innerKind: 'x' | 'const'; innerVal: Rat; factor: Rat }
  | { id: string; kind: 'mul-bracket'; mult: Rat; xCoeff: Rat; constVal: Rat; factor: Rat };

export interface PendingSideOp {
  /** Which side already received this operation (waiting on the other side to re-balance!). */
  appliedSide: EqSide;
  op: BalanceOp;
  val: Rat;
  isXTerm: boolean;
  /** Pre-operation snapshot so Undo / cancelling restores cleanly. */
  prevLeft: EqTile[];
  prevRight: EqTile[];
}

export interface ScaleTiltInfo {
  /** Negative = left pan sinks (left heavier), Positive = right pan sinks (right heavier), 0 = level. */
  angleDeg: number;
  balanced: boolean;
  heavierSide: EqSide | null;
}

export interface BalanceTrayCard {
  id: string;
  /** 'addsub' toggles '+' <-> '−'; 'muldiv' toggles ':' <-> '·'. */
  family: 'addsub' | 'muldiv';
  op: BalanceOp;
  /** Magnitude (positive except explicit negative divisors like -1 when needed). */
  val: Rat;
  isXTerm: boolean;
}

export interface EquationState {
  left: EqTile[];
  right: EqTile[];
  targetX: number;
  history: { left: EqTile[]; right: EqTile[]; stepLabel: string }[];
  /** Non-null when an operation was dropped onto ONLY ONE side (scale is tilted!). */
  pendingSideOp?: PendingSideOp | null;
}

export interface StepActionResult {
  ok: boolean;
  outcome?: 'applied' | 'tilted' | 'cancelled' | 'zero-vanished' | 'combined' | 'expanded' | 'simplified';
  message?: BiText;
}

export type TileResolutionChallenge =
  | {
      kind: 'combine';
      side: EqSide;
      idA: string;
      idB: string;
      termKind: 'const' | 'x';
      promptExpr: string;
      expectedVal: Rat;
    }
  | {
      kind: 'div';
      side: EqSide;
      tileId: string;
      termKind: 'const' | 'x';
      promptExpr: string;
      expectedVal: Rat;
      /** For dividing a bracket -> displays `· (x + 5)` beside the input slot! */
      bracketSuffix?: string;
    }
  | {
      kind: 'mul';
      side: EqSide;
      tileId: string;
      termKind: 'const' | 'x';
      promptExpr: string;
      expectedVal: Rat;
      /** For multiplying a bracket -> displays `· (x + 5)` beside the input slot! */
      bracketSuffix?: string;
    }
  | {
      kind: 'bracket';
      side: EqSide;
      tileId: string;
      promptExpr: string;
      needsX: boolean;
      needsConst: boolean;
      expectedX: Rat;
      expectedConst: Rat;
    };

export interface TileResolutionInput {
  /** Entered result for combine ('const' or 'x' coeff) or div/mul ('const' or 'x' coeff). */
  val?: number | Rat;
  valSimplified?: boolean;
  /** Entered x-coefficient when expanding a bracket with x. */
  xCoeff?: number | Rat;
  xSimplified?: boolean;
  /** Entered constant when expanding a bracket with a constant. */
  constVal?: number | Rat;
  constSimplified?: boolean;
}

let nextTileSeq = 1;
function makeId(): string {
  return `t${nextTileSeq++}`;
}

function cloneTiles(tiles: readonly EqTile[]): EqTile[] {
  return tiles.map((t) => ({ ...t }));
}

function fromInit(init: EquationTermInit): EqTile {
  if (init.kind === 'x') {
    return { id: makeId(), kind: 'x', coeff: rat(init.coeff) };
  }
  if (init.kind === 'bracket') {
    return {
      id: makeId(),
      kind: 'bracket',
      mult: rat(init.mult),
      xCoeff: rat(init.xCoeff),
      constVal: rat(init.constVal),
    };
  }
  return { id: makeId(), kind: 'const', value: rat(init.value) };
}

export function createEquationState(spec: EquationSpec): EquationState {
  return {
    left: spec.left.map(fromInit),
    right: spec.right.map(fromInit),
    targetX: spec.targetX,
    history: [],
    pendingSideOp: null,
  };
}

/** Creates a single-sided tile state for interactive step-by-step algebraic term simplification. */
export function createTermSimplifyState(tiles: readonly EquationTermInit[]): EquationState {
  return {
    left: tiles.map(fromInit),
    right: [],
    targetX: 0,
    history: [],
    pendingSideOp: null,
  };
}

/** True when a term has no brackets/pending ops, no removable +0, and at most one x-tile & one constant tile. */
export function isTermFullySimplified(state: EquationState): boolean {
  const tiles = state.left;
  if (tiles.length === 0) return false;
  let xCount = 0;
  let cCount = 0;
  for (const t of tiles) {
    if (isRemovableZeroTile(tiles, t)) return false;
    if (t.kind === 'x') xCount++;
    else if (t.kind === 'const') cCount++;
    else return false;
  }
  return xCount <= 1 && cCount <= 1;
}

/** Serializes a simplified tile array into a canonical term string for validateAnswer (e.g. "2x + 14"). */
export function serializeSimplifiedTerm(tiles: readonly EqTile[]): string {
  if (tiles.length === 0) return '0';
  return tiles
    .map((t, i) => formatTile(t, i === 0))
    .join(' ')
    .replace(/−/g, '-');
}

/** Context-aware next-step hint for single-sided step-by-step term simplification. */
export function getTermStepHint(state: EquationState): BiText {
  const tiles = state.left;
  const zeroTile = tiles.find((t) => isRemovableZeroTile(tiles, t));
  if (zeroTile) {
    return {
      de: 'Tippe auf „+ 0“ — Plus 0 ändert nichts und fällt einfach weg!',
      en: 'Tap “+ 0” — adding 0 changes nothing, so it vanishes!',
    };
  }
  const br = tiles.find((t): t is Extract<EqTile, { kind: 'bracket' }> => t.kind === 'bracket');
  if (br) {
    if (br.mult.n === -1 && br.mult.d === 1) {
      return {
        de: 'Tippe auf die gelbe Minusklammer — das Minus davor dreht JEDES Vorzeichen drinnen um!',
        en: 'Tap the amber minus-bracket — the minus outside flips EVERY sign inside!',
      };
    }
    return {
      de: 'Tippe auf die gelbe Klammer-Kachel, um sie auszumultiplizieren!',
      en: 'Tap the amber bracket tile to expand it!',
    };
  }
  const xCount = tiles.filter((t) => t.kind === 'x').length;
  const cCount = tiles.filter((t) => t.kind === 'const').length;
  if (xCount >= 2) {
    return {
      de: 'Tippe zwei x-Kacheln nacheinander an, um sie zusammenzufassen!',
      en: 'Tap two x-tiles one after another to combine them!',
    };
  }
  if (cCount >= 2) {
    return {
      de: 'Tippe zwei Zahlen-Kacheln nacheinander an, um sie zusammenzurechnen!',
      en: 'Tap two number tiles one after another to combine them!',
    };
  }
  return {
    de: 'Fertig vereinfacht! Tippe unten auf „✓ Prüfen & Bestätigen“!',
    en: 'Fully simplified! Tap “✓ Check & Confirm” below!',
  };
}

export function isZeroConstTile(tile: EqTile): boolean {
  return tile.kind === 'const' && ratIsZero(tile.value);
}

export function isRemovableZeroTile(sideTiles: readonly EqTile[], tile: EqTile): boolean {
  return isZeroConstTile(tile) && sideTiles.length > 1;
}

export function isZeroResultOpTile(tile: EqTile): boolean {
  if (tile.kind === 'div' || tile.kind === 'mul') {
    const res =
      tile.kind === 'div'
        ? ratDiv(tile.innerVal, tile.divisor)
        : ratMul(tile.innerVal, tile.factor);
    return ratIsZero(res);
  }
  if (tile.kind === 'div-bracket' || tile.kind === 'mul-bracket') {
    const res =
      tile.kind === 'div-bracket'
        ? ratDiv(tile.mult, tile.divisor)
        : ratMul(tile.mult, tile.factor);
    return ratIsZero(res);
  }
  return false;
}

function formatXRat(c: Rat, showPlus: boolean): string {
  if (c.n === 1 && c.d === 1) return showPlus ? '+ x' : 'x';
  if (c.n === -1 && c.d === 1) return '− x';
  const body = c.d === 1 ? `${Math.abs(c.n)}x` : `(${Math.abs(c.n)}/${c.d})x`;
  if (c.n > 0) return showPlus ? `+ ${body}` : body;
  return `− ${body}`;
}

function formatConstRat(v: Rat, showPlus: boolean): string {
  const body = formatRatAbs(v);
  if (v.n >= 0) return showPlus ? `+ ${body}` : body;
  return `− ${body}`;
}

function formatInnerBracket(xCoeff: Rat, constVal: Rat): string {
  const parts: string[] = [];
  if (!ratIsZero(xCoeff)) parts.push(formatXRat(xCoeff, false));
  if (!ratIsZero(constVal) || parts.length === 0) {
    parts.push(formatConstRat(constVal, parts.length > 0));
  }
  return parts.join(' ');
}

function formatBracketCore(mult: Rat, xCoeff: Rat, constVal: Rat, isFirstOnSide: boolean): string {
  const inner = formatInnerBracket(xCoeff, constVal);
  if (mult.n === -1 && mult.d === 1) {
    return `− (${inner})`;
  }
  if (mult.n === 1 && mult.d === 1) {
    return !isFirstOnSide ? `+ (${inner})` : `(${inner})`;
  }
  const absStr = formatRatAbs(mult);
  const signPrefix =
    mult.n < 0 ? `− ${absStr}` : !isFirstOnSide ? `+ ${absStr}` : absStr;
  return mult.d === 1 ? `${signPrefix}(${inner})` : `${signPrefix} · (${inner})`;
}

/** Formats an EqTile cleanly for display inside a clickable balance tile. */
export function formatTile(tile: EqTile, isFirstOnSide: boolean): string {
  if (tile.kind === 'x') {
    return formatXRat(tile.coeff, !isFirstOnSide);
  }
  if (tile.kind === 'const') {
    return formatConstRat(tile.value, !isFirstOnSide);
  }
  if (tile.kind === 'bracket') {
    return formatBracketCore(tile.mult, tile.xCoeff, tile.constVal, isFirstOnSide);
  }
  if (tile.kind === 'div-bracket') {
    const brStr = formatBracketCore(tile.mult, tile.xCoeff, tile.constVal, isFirstOnSide);
    const dStr = tile.divisor.n < 0 || tile.divisor.d > 1 ? `(${formatRat(tile.divisor)})` : formatRat(tile.divisor);
    return `${brStr} : ${dStr}`;
  }
  if (tile.kind === 'mul-bracket') {
    const brStr = formatBracketCore(tile.mult, tile.xCoeff, tile.constVal, true);
    const fStr = tile.factor.n < 0 ? `(${formatRat(tile.factor)})` : formatRat(tile.factor);
    const prefix = !isFirstOnSide ? '+ ' : '';
    return `${prefix}${fStr} · ${brStr}`;
  }
  if (tile.kind === 'div') {
    const top =
      tile.innerKind === 'x' ? formatXRat(tile.innerVal, false) : formatConstRat(tile.innerVal, false);
    const dStr = tile.divisor.n < 0 || tile.divisor.d > 1 ? `(${formatRat(tile.divisor)})` : formatRat(tile.divisor);
    const prefix = !isFirstOnSide && tile.innerVal.n >= 0 ? '+ ' : '';
    return `${prefix}${top} : ${dStr}`;
  }
  // mul tile
  const fStr = tile.factor.n < 0 ? `(${formatRat(tile.factor)})` : formatRat(tile.factor);
  const prefix = !isFirstOnSide ? '+ ' : '';
  if (tile.innerKind === 'const' && ratIsZero(tile.innerVal)) {
    return `${prefix}0 · ${fStr}`;
  }
  const inner =
    tile.innerKind === 'x' ? formatXRat(tile.innerVal, false) : formatConstRat(tile.innerVal, false);
  const innerWrapped = tile.innerVal.n < 0 ? `(${inner})` : inner;
  return `${prefix}${fStr} · ${innerWrapped}`;
}

function pushHistory(state: EquationState, stepLabel: string): void {
  state.history.push({
    left: cloneTiles(state.left),
    right: cloneTiles(state.right),
    stepLabel,
  });
}

export function undoEquationStep(state: EquationState): boolean {
  if (state.pendingSideOp) {
    state.left = state.pendingSideOp.prevLeft;
    state.right = state.pendingSideOp.prevRight;
    state.pendingSideOp = null;
    return true;
  }
  const prev = state.history.pop();
  if (!prev) return false;
  state.left = prev.left;
  state.right = prev.right;
  return true;
}

export function formatBalanceOpLabel(op: BalanceOp, val: Rat, isXTerm: boolean): string {
  if (op === 'add' || op === 'sub') {
    const signed = op === 'add' ? val : ratNeg(val);
    const signSym = signed.n >= 0 ? '+' : '−';
    const absStr = formatRatAbs(signed);
    if (isXTerm) {
      return absStr === '1' ? `${signSym} x` : `${signSym} ${absStr}x`;
    }
    return `${signSym} ${absStr}`;
  }
  const opSym = op === 'div' ? ':' : '·';
  const vStr = val.n < 0 ? `(${formatRat(val)})` : formatRat(val);
  return `${opSym} ${vStr}`;
}

export function formatTrayCard(card: BalanceTrayCard): string {
  return formatBalanceOpLabel(card.op, card.val, card.isXTerm);
}

export function flipTrayCard(card: BalanceTrayCard): BalanceTrayCard {
  if (card.family === 'addsub') {
    return { ...card, op: card.op === 'add' ? 'sub' : 'add' };
  }
  return { ...card, op: card.op === 'div' ? 'mul' : 'div' };
}

function normalizeBalanceOp(op: BalanceOp, val: Rat): { op: BalanceOp; val: Rat } {
  if (op === 'add' && val.n < 0) return { op: 'sub', val: ratNeg(val) };
  if (op === 'sub' && val.n < 0) return { op: 'add', val: ratNeg(val) };
  return { op, val };
}

function samePendingOp(
  a: { op: BalanceOp; val: Rat; isXTerm: boolean },
  b: { op: BalanceOp; val: Rat; isXTerm: boolean },
): boolean {
  if (a.isXTerm !== b.isXTerm) return false;
  const na = normalizeBalanceOp(a.op, a.val);
  const nb = normalizeBalanceOp(b.op, b.val);
  return na.op === nb.op && ratEq(na.val, nb.val);
}

export function evalTilesAt(tiles: readonly EqTile[], xVal: number): number {
  let total = 0;
  for (const t of tiles) {
    if (t.kind === 'const') {
      total += ratToNum(t.value);
    } else if (t.kind === 'x') {
      total += ratToNum(t.coeff) * xVal;
    } else if (t.kind === 'bracket') {
      total += ratToNum(t.mult) * (ratToNum(t.xCoeff) * xVal + ratToNum(t.constVal));
    } else if (t.kind === 'div') {
      const inner = t.innerKind === 'x' ? ratToNum(t.innerVal) * xVal : ratToNum(t.innerVal);
      total += inner / ratToNum(t.divisor);
    } else if (t.kind === 'mul') {
      const inner = t.innerKind === 'x' ? ratToNum(t.innerVal) * xVal : ratToNum(t.innerVal);
      total += inner * ratToNum(t.factor);
    } else if (t.kind === 'div-bracket') {
      total +=
        (ratToNum(t.mult) / ratToNum(t.divisor)) *
        (ratToNum(t.xCoeff) * xVal + ratToNum(t.constVal));
    } else if (t.kind === 'mul-bracket') {
      total +=
        ratToNum(t.mult) *
        ratToNum(t.factor) *
        (ratToNum(t.xCoeff) * xVal + ratToNum(t.constVal));
    }
  }
  return total;
}

/**
 * Computes the visual balance-beam tilt!
 * - Balanced -> 0 deg
 * - Unbalanced -> tilts toward whichever side is numerically heavier at `targetX`
 *   (negative angle = left pan sinks, positive angle = right pan sinks),
 *   with a small guaranteed tilt even if both sides momentarily evaluate to 0.
 */
export function computeScaleTilt(state: EquationState): ScaleTiltInfo {
  if (!state.pendingSideOp) {
    return { angleDeg: 0, balanced: true, heavierSide: null };
  }
  const leftVal = evalTilesAt(state.left, state.targetX);
  const rightVal = evalTilesAt(state.right, state.targetX);
  const diff = leftVal - rightVal;
  if (Math.abs(diff) > 1e-6) {
    const mag = Math.min(11, Math.max(5.5, Math.log2(1 + Math.abs(diff)) * 2.8));
    return diff > 0
      ? { angleDeg: -mag, balanced: false, heavierSide: 'left' }
      : { angleDeg: mag, balanced: false, heavierSide: 'right' };
  }
  // Even when a side happens to equal 0 (e.g. multiplying 0 by 3), keep a clear visual tilt!
  const p = state.pendingSideOp;
  const appliedHeavier = p.op === 'add' || p.op === 'mul';
  const heavier: EqSide = appliedHeavier
    ? p.appliedSide
    : p.appliedSide === 'left'
      ? 'right'
      : 'left';
  return {
    angleDeg: heavier === 'left' ? -6.5 : 6.5,
    balanced: false,
    heavierSide: heavier,
  };
}

/**
 * Generates contextual pre-made flippable cards (numbers, n·x, and : n / · n) tailored to the
 * current equation state! Add/sub cards start positive (tap to flip negative); mul/div cards
 * start as division `: n` (tap to flip to `· n`), except fraction denominators which also flip freely.
 */
export function generateBalanceTrayCards(state: EquationState): BalanceTrayCard[] {
  const sourceLeft = state.pendingSideOp ? state.pendingSideOp.prevLeft : state.left;
  const sourceRight = state.pendingSideOp ? state.pendingSideOp.prevRight : state.right;
  const all = [...sourceLeft, ...sourceRight];

  const cards: BalanceTrayCard[] = [];
  const seen = new Set<string>();
  const addCard = (family: 'addsub' | 'muldiv', op: BalanceOp, val: Rat, isXTerm: boolean) => {
    if (ratIsZero(val)) return;
    const normVal = family === 'addsub' ? rat(Math.abs(val.n), val.d) : val;
    const key = `${family}:${isXTerm ? 'x' : 'c'}:${normVal.n}/${normVal.d}`;
    if (seen.has(key)) return;
    seen.add(key);
    cards.push({
      id: key,
      family,
      op,
      val: normVal,
      isXTerm,
    });
  };

  // 1. Constants present on the scale (excluding 0)
  const constMags: Rat[] = [];
  for (const t of all) {
    if (t.kind === 'const' && !ratIsZero(t.value)) {
      const mag = rat(Math.abs(t.value.n), t.value.d);
      constMags.push(mag);
      addCard('addsub', 'add', mag, false);
    }
    if (t.kind === 'bracket' && !ratIsZero(t.constVal)) {
      const mag = rat(Math.abs(t.constVal.n), t.constVal.d);
      addCard('addsub', 'add', mag, false);
    }
  }

  // 2. x-terms present on the scale
  const xTiles = all.filter((t): t is Extract<EqTile, { kind: 'x' }> => t.kind === 'x');
  for (const xt of xTiles) {
    addCard('addsub', 'add', rat(Math.abs(xt.coeff.n), xt.coeff.d), true);
  }

  // 3. Multiply / Divide factors (from x coefficients, bracket multipliers, and fraction denominators)
  let mulDivCount = 0;
  for (const xt of xTiles) {
    if (!ratIsOne(xt.coeff)) {
      if (xt.coeff.n < 0) {
        addCard('muldiv', 'div', xt.coeff, false);
        mulDivCount++;
      } else {
        addCard('muldiv', 'div', xt.coeff, false);
        mulDivCount++;
      }
    }
    if (xt.coeff.d > 1) {
      addCard('muldiv', 'div', rat(xt.coeff.d), false);
      mulDivCount++;
    }
  }
  for (const t of all) {
    if (t.kind === 'bracket') {
      if (!ratIsOne(t.mult)) {
        if (t.mult.d > 1) {
          addCard('muldiv', 'div', rat(t.mult.d), false);
          mulDivCount++;
        } else {
          addCard('muldiv', 'div', t.mult, false);
          mulDivCount++;
        }
      }
    }
    if (t.kind === 'const' && t.value.d > 1) {
      addCard('muldiv', 'div', rat(t.value.d), false);
      mulDivCount++;
    }
  }

  // 4. Add 1-2 thoughtful distractors so the child always chooses thoughtfully (never 1 trivial card)
  const constCardCount = cards.filter((c) => c.family === 'addsub' && !c.isXTerm).length;
  if (constCardCount < 2) {
    const seed = Math.abs(Math.round(state.targetX)) || 3;
    const candidates = [seed, seed + 2, 2, 5, 1];
    for (const c of candidates) {
      if (cards.filter((x) => x.family === 'addsub' && !x.isXTerm).length >= 2) break;
      addCard('addsub', 'add', rat(c), false);
    }
  }
  if (mulDivCount === 1) {
    // Pick a plausible second divisor/factor deterministically from the equation
    const existingDiv = cards.find((c) => c.family === 'muldiv')?.val;
    const firstConst = constMags[0]?.d === 1 ? constMags[0].n : 0;
    const distractorCandidates = [
      firstConst > 1 && firstConst <= 12 ? firstConst : 0,
      2,
      3,
      5,
    ];
    for (const cand of distractorCandidates) {
      if (cand > 1 && (!existingDiv || !ratEq(existingDiv, rat(cand)))) {
        addCard('muldiv', 'div', rat(cand), false);
        break;
      }
    }
  }

  // 5. If a one-sided op is currently active, guarantee a matching card is present in its active orientation!
  if (state.pendingSideOp) {
    const p = state.pendingSideOp;
    const family: 'addsub' | 'muldiv' = p.op === 'add' || p.op === 'sub' ? 'addsub' : 'muldiv';
    const norm = normalizeBalanceOp(p.op, p.val);
    const matchIdx = cards.findIndex((c) => {
      if (c.family !== family || c.isXTerm !== p.isXTerm) return false;
      return ratEq(c.val, family === 'addsub' ? rat(Math.abs(norm.val.n), norm.val.d) : norm.val);
    });
    if (matchIdx >= 0) {
      cards[matchIdx] = { ...cards[matchIdx], op: norm.op };
    } else {
      addCard(family, norm.op, norm.val, p.isXTerm);
    }
  }

  return cards;
}

function applyOpToSingleSideTiles(
  side: EqTile[],
  op: BalanceOp,
  val: Rat,
  isXTerm: boolean,
): EqTile[] {
  if (op === 'add' || op === 'sub') {
    const signed = op === 'add' ? val : ratNeg(val);
    const newTile: EqTile = isXTerm
      ? { id: makeId(), kind: 'x', coeff: signed }
      : { id: makeId(), kind: 'const', value: signed };
    return [...side, newTile];
  }

  if (op === 'div') {
    const d = val;
    const allCleanInt = side.every((t) => {
      if (t.kind === 'x') return ratIsInt(ratDiv(t.coeff, d));
      if (t.kind === 'const') return ratIsInt(ratDiv(t.value, d));
      if (t.kind === 'bracket') return ratIsInt(ratDiv(t.mult, d));
      return false;
    });

    const onlyLinearTerms = side.every((t) => t.kind === 'x' || t.kind === 'const');
    if (side.length >= 2 && !allCleanInt && onlyLinearTerms) {
      let sumX = rat(0);
      let sumC = rat(0);
      for (const t of side) {
        if (t.kind === 'x') sumX = ratAdd(sumX, t.coeff);
        else if (t.kind === 'const') sumC = ratAdd(sumC, t.value);
      }
      return [
        {
          id: makeId(),
          kind: 'bracket',
          mult: ratDiv(rat(1), d),
          xCoeff: sumX,
          constVal: sumC,
        },
      ];
    }

    return side.map((t) => {
      if (t.kind === 'x') {
        return { id: makeId(), kind: 'div', innerKind: 'x', innerVal: t.coeff, divisor: d };
      }
      if (t.kind === 'bracket') {
        return {
          id: makeId(),
          kind: 'div-bracket',
          mult: t.mult,
          xCoeff: t.xCoeff,
          constVal: t.constVal,
          divisor: d,
        };
      }
      return {
        id: makeId(),
        kind: 'div',
        innerKind: 'const',
        innerVal: t.kind === 'const' ? t.value : rat(0),
        divisor: d,
      };
    });
  }

  // mul
  const m = val;
  return side.map((t) => {
    if (t.kind === 'x') {
      return { id: makeId(), kind: 'mul', innerKind: 'x', innerVal: t.coeff, factor: m };
    }
    if (t.kind === 'bracket') {
      return {
        id: makeId(),
        kind: 'mul-bracket',
        mult: t.mult,
        xCoeff: t.xCoeff,
        constVal: t.constVal,
        factor: m,
      };
    }
    return {
      id: makeId(),
      kind: 'mul',
      innerKind: 'const',
      innerVal: t.kind === 'const' ? t.value : rat(0),
      factor: m,
    };
  });
}

/**
 * Applies an operation (+, −, ·, :) to ONE side of the balance scale!
 * - 1st drop: tilts the scale (`pendingSideOp` is set) until the matching card is dropped on the other side!
 * - 2nd drop on opposite side with matching card: snaps the scale back to balanced and records history!
 */
export function applyOperationToSide(
  state: EquationState,
  side: EqSide,
  op: BalanceOp,
  rawVal: number | Rat,
  isXTerm: boolean,
): StepActionResult {
  const raw = toRat(rawVal);
  if (ratIsZero(raw)) {
    return {
      ok: false,
      message: {
        de: 'Wähle eine Zahl ungleich 0!',
        en: 'Pick a non-zero number!',
      },
    };
  }
  if ((op === 'mul' || op === 'div') && isXTerm) {
    return {
      ok: false,
      message: {
        de: 'Multipliziere oder teile durch eine Zahl (nicht durch x)!',
        en: 'Multiply or divide by a number (not by x)!',
      },
    };
  }

  const norm = normalizeBalanceOp(op, raw);

  if (!state.pendingSideOp) {
    // Prevent stacking new operations while unsimplified mul/div tiles remain
    if ([...state.left, ...state.right].some(isPendingOpTile)) {
      return {
        ok: false,
        message: {
          de: 'Klicke erst auf die offenen Mal-/Geteilt-Kacheln, um sie auszurechnen!',
          en: 'Click the pending multiplication/division tiles to simplify them first!',
        },
      };
    }

    const prevLeft = cloneTiles(state.left);
    const prevRight = cloneTiles(state.right);
    state[side] = applyOpToSingleSideTiles(state[side], norm.op, norm.val, isXTerm);
    state.pendingSideOp = {
      appliedSide: side,
      op: norm.op,
      val: norm.val,
      isXTerm,
      prevLeft,
      prevRight,
    };

    const lbl = formatBalanceOpLabel(norm.op, norm.val, isXTerm);
    const otherDe = side === 'left' ? 'rechte' : 'linke';
    const otherEn = side === 'left' ? 'right' : 'left';
    return {
      ok: true,
      outcome: 'tilted',
      message: {
        de: `⚖️ Die Waage kippt! Ziehe jetzt dieselbe Karte „${lbl}“ auf die ${otherDe} Seite!`,
        en: `⚖️ The scale tilted! Now drag the same “${lbl}” card onto the ${otherEn} side!`,
      },
    };
  }

  const pending = state.pendingSideOp;
  const pendingLbl = formatBalanceOpLabel(pending.op, pending.val, pending.isXTerm);

  if (side === pending.appliedSide) {
    const otherDe = side === 'left' ? 'rechte' : 'linke';
    const otherEn = side === 'left' ? 'right' : 'left';
    return {
      ok: false,
      message: {
        de: `Auf dieser Seite liegt „${pendingLbl}“ schon — ziehe es jetzt auf die ${otherDe} Seite, damit die Waage wieder gerade steht!`,
        en: `“${pendingLbl}” is already on this side — drag it onto the ${otherEn} side to level the scale!`,
      },
    };
  }

  if (!samePendingOp(pending, { op: norm.op, val: norm.val, isXTerm })) {
    return {
      ok: false,
      message: {
        de: `Das bringt die Waage nicht ins Gleichgewicht! Ziehe genau „${pendingLbl}“ hierher (oder tippe Rückgängig).`,
        en: `That won’t balance the scale! Drag the matching “${pendingLbl}” card here (or tap Undo).`,
      },
    };
  }

  // Exact match on the opposite side -> snap balanced & commit history!
  state.history.push({
    left: pending.prevLeft,
    right: pending.prevRight,
    stepLabel: `| ${pendingLbl}`,
  });
  state[side] = applyOpToSingleSideTiles(state[side], norm.op, norm.val, isXTerm);
  state.pendingSideOp = null;

  return {
    ok: true,
    outcome: 'applied',
    message: {
      de: `⚖️ Perfekt im Gleichgewicht! Klicke jetzt Kacheln zum Vereinfachen!`,
      en: `⚖️ Back in balance! Now click tiles to simplify!`,
    },
  };
}

function isPendingOpTile(t: EqTile): boolean {
  return (
    t.kind === 'div' ||
    t.kind === 'div-bracket' ||
    t.kind === 'mul' ||
    t.kind === 'mul-bracket'
  );
}

/**
 * Applies a chosen operation (+, −, ·, :) equally to BOTH sides of the equation!
 * Supports exact integers AND fractions — and when dividing a multi-term side like `x + 14`
 * by 3, creates a clean `1/3 · (x + 14)` bracket tile instead of artificially rejecting it!
 */
export function applyOperationToBothSides(
  state: EquationState,
  op: BalanceOp,
  rawVal: number | Rat,
  isXTerm: boolean,
): StepActionResult {
  if (state.pendingSideOp) {
    return {
      ok: false,
      message: {
        de: 'Bring erst die schiefe Waage wieder ins Gleichgewicht (oder tippe Rückgängig)!',
        en: 'Balance the tilted scale first (or tap Undo)!',
      },
    };
  }
  const val = toRat(rawVal);
  if (ratIsZero(val)) {
    return {
      ok: false,
      message: {
        de: 'Wähle eine Zahl ungleich 0!',
        en: 'Pick a non-zero number!',
      },
    };
  }

  // Prevent stacking operations on unsimplified division/multiplication tiles
  const hasPending = [...state.left, ...state.right].some(isPendingOpTile);
  if (hasPending) {
    return {
      ok: false,
      message: {
        de: 'Klicke erst auf die offenen Mal-/Geteilt-Kacheln, um sie auszurechnen!',
        en: 'Click the pending multiplication/division tiles to simplify them first!',
      },
    };
  }

  if ((op === 'div' || op === 'mul') && isXTerm) {
    return {
      ok: false,
      message: {
        de: 'Multipliziere oder teile durch eine Zahl (nicht durch x)!',
        en: 'Multiply or divide by a number (not by x)!',
      },
    };
  }

  const norm = normalizeBalanceOp(op, val);
  const label = formatBalanceOpLabel(norm.op, norm.val, isXTerm);
  pushHistory(state, `| ${label}`);
  state.left = applyOpToSingleSideTiles(state.left, norm.op, norm.val, isXTerm);
  state.right = applyOpToSingleSideTiles(state.right, norm.op, norm.val, isXTerm);

  if (norm.op === 'add' || norm.op === 'sub') {
    return {
      ok: true,
      outcome: 'applied',
      message: {
        de: `Auf beiden Seiten ${label} angewendet — klicke jetzt Kacheln zum Wegkürzen oder Zusammenfassen!`,
        en: `Applied ${label} to both sides — now click tiles to cancel out or combine!`,
      },
    };
  }
  if (norm.op === 'div') {
    return {
      ok: true,
      outcome: 'applied',
      message: {
        de: `Beide Seiten durch ${formatRat(norm.val)} geteilt — klicke Kacheln zum Vereinfachen oder Ausmultiplizieren!`,
        en: `Divided both sides by ${formatRat(norm.val)} — click tiles to simplify or expand!`,
      },
    };
  }
  return {
    ok: true,
    outcome: 'applied',
    message: {
      de: `Beide Seiten mit ${formatRat(norm.val)} multipliziert — klicke die Kacheln zum Ausrechnen!`,
      en: `Multiplied both sides by ${formatRat(norm.val)} — click each tile to compute it!`,
    },
  };
}

/**
 * Single-click mutation on a removable `+ 0`, bracket, division, or multiplication tile.
 */
export function clickSingleTile(
  state: EquationState,
  side: EqSide,
  tileId: string,
): StepActionResult {
  if (state.pendingSideOp) return { ok: false };
  const list = state[side];
  const idx = list.findIndex((t) => t.id === tileId);
  if (idx < 0) return { ok: false };
  const tile = list[idx];

  // Clicking a `+ 0` tile when another term is on the same side makes `+ 0` vanish cleanly!
  if (isRemovableZeroTile(list, tile)) {
    pushHistory(state, 'drop-zero');
    state[side] = [...list.slice(0, idx), ...list.slice(idx + 1)];
    return {
      ok: true,
      outcome: 'zero-vanished',
      message: {
        de: '✨ + 0 ändert nichts und fällt einfach weg!',
        en: '✨ + 0 doesn’t change anything — poof, it vanishes!',
      },
    };
  }

  if (tile.kind === 'bracket') {
    pushHistory(state, 'expand');
    const replacement: EqTile[] = [];
    const newX = ratMul(tile.mult, tile.xCoeff);
    const newC = ratMul(tile.mult, tile.constVal);
    if (!ratIsZero(newX)) {
      replacement.push({ id: makeId(), kind: 'x', coeff: newX });
    }
    if (!ratIsZero(newC) || replacement.length === 0) {
      replacement.push({ id: makeId(), kind: 'const', value: newC });
    }
    state[side] = [...list.slice(0, idx), ...replacement, ...list.slice(idx + 1)];
    return {
      ok: true,
      outcome: 'expanded',
      message: {
        de: 'Klammer sauber ausmultipliziert!',
        en: 'Expanded the parentheses cleanly!',
      },
    };
  }

  if (tile.kind === 'div' || tile.kind === 'mul') {
    pushHistory(state, tile.kind === 'div' ? 'simplify-div' : 'simplify-mul');
    const res =
      tile.kind === 'div'
        ? ratDiv(tile.innerVal, tile.divisor)
        : ratMul(tile.innerVal, tile.factor);
    const replacement: EqTile =
      tile.innerKind === 'x' && !ratIsZero(res)
        ? { id: makeId(), kind: 'x', coeff: res }
        : { id: makeId(), kind: 'const', value: res };
    state[side] = [...list.slice(0, idx), replacement, ...list.slice(idx + 1)];
    return {
      ok: true,
      outcome: 'simplified',
      message:
        tile.kind === 'div'
          ? { de: 'Division vereinfacht!', en: 'Simplified the division!' }
          : { de: 'Multiplikation ausgerechnet!', en: 'Computed the multiplication!' },
    };
  }

  if (tile.kind === 'div-bracket' || tile.kind === 'mul-bracket') {
    pushHistory(state, tile.kind === 'div-bracket' ? 'simplify-div-bracket' : 'simplify-mul-bracket');
    const newMult =
      tile.kind === 'div-bracket'
        ? ratDiv(tile.mult, tile.divisor)
        : ratMul(tile.mult, tile.factor);
    const replacement: EqTile[] = [];
    if (ratIsOne(newMult)) {
      // 1·(x + 5) cleanly opens into x and +5!
      if (!ratIsZero(tile.xCoeff)) replacement.push({ id: makeId(), kind: 'x', coeff: tile.xCoeff });
      if (!ratIsZero(tile.constVal) || replacement.length === 0) {
        replacement.push({ id: makeId(), kind: 'const', value: tile.constVal });
      }
    } else if (ratIsZero(newMult)) {
      replacement.push({ id: makeId(), kind: 'const', value: rat(0) });
    } else {
      replacement.push({
        id: makeId(),
        kind: 'bracket',
        mult: newMult,
        xCoeff: tile.xCoeff,
        constVal: tile.constVal,
      });
    }
    state[side] = [...list.slice(0, idx), ...replacement, ...list.slice(idx + 1)];
    return {
      ok: true,
      outcome: 'simplified',
      message: ratIsOne(newMult)
        ? {
            de: 'Stark! Faktor wird zu 1 — die Klammer fällt direkt weg!',
            en: 'Clever! Outer factor becomes 1 — the brackets disappear!',
          }
        : {
            de: 'Faktor vor der Klammer sauber vereinfacht!',
            en: 'Simplified the outer bracket factor cleanly!',
          },
    };
  }

  return { ok: false };
}

/**
 * Combines or cancels two clicked tiles on the SAME side of the equation!
 */
export function combineTwoTiles(
  state: EquationState,
  side: EqSide,
  idA: string,
  idB: string,
): StepActionResult {
  if (idA === idB) return { ok: false };
  const list = state[side];
  const idxA = list.findIndex((t) => t.id === idA);
  const idxB = list.findIndex((t) => t.id === idB);
  if (idxA < 0 || idxB < 0) return { ok: false };

  const a = list[idxA];
  const b = list[idxB];
  const firstIdx = Math.min(idxA, idxB);

  const buildWithout = (replacement: EqTile | null): EqTile[] => {
    const out: EqTile[] = [];
    for (let i = 0; i < list.length; i++) {
      if (i === firstIdx && replacement) out.push(replacement);
      if (i === idxA || i === idxB) continue;
      out.push(list[i]);
    }
    if (out.length === 0) out.push({ id: makeId(), kind: 'const', value: rat(0) });
    return out;
  };

  if (a.kind === 'const' && b.kind === 'const') {
    // Combining a 0 tile with another number simply drops the 0!
    if (ratIsZero(a.value) && !ratIsZero(b.value)) {
      pushHistory(state, 'drop-zero');
      state[side] = buildWithout({ ...b, id: makeId() });
      return {
        ok: true,
        outcome: 'zero-vanished',
        message: { de: '✨ + 0 fällt weg!', en: '✨ + 0 vanishes!' },
      };
    }
    if (ratIsZero(b.value) && !ratIsZero(a.value)) {
      pushHistory(state, 'drop-zero');
      state[side] = buildWithout({ ...a, id: makeId() });
      return {
        ok: true,
        outcome: 'zero-vanished',
        message: { de: '✨ + 0 fällt weg!', en: '✨ + 0 vanishes!' },
      };
    }
    pushHistory(state, 'combine-const');
    const sum = ratAdd(a.value, b.value);
    if (ratIsZero(sum)) {
      // Keep the `0` tile on the pan so the student sees `+ 0` (and can tap it away or multiply 0·n -> 0)!
      state[side] = buildWithout({ id: makeId(), kind: 'const', value: rat(0) });
      return {
        ok: true,
        outcome: 'cancelled',
        message:
          state[side].length > 1
            ? {
                de: '✨ Ergibt 0! Tippe auf „+ 0“, damit es wegfällt!',
                en: '✨ Cancels to 0! Tap “+ 0” to make it disappear!',
              }
            : {
                de: '✨ Hebt sich genau zu 0 auf!',
                en: '✨ Cancels cleanly to 0!',
              },
      };
    }
    state[side] = buildWithout({ id: makeId(), kind: 'const', value: sum });
    return {
      ok: true,
      outcome: 'combined',
      message: {
        de: `Zusammengefasst zu ${formatRat(sum)}!`,
        en: `Combined into ${formatRat(sum)}!`,
      },
    };
  }

  if (a.kind === 'x' && b.kind === 'x') {
    pushHistory(state, 'combine-x');
    const sum = ratAdd(a.coeff, b.coeff);
    if (ratIsZero(sum)) {
      // Keep the `0` tile on the pan so the student sees `+ 0`!
      state[side] = buildWithout({ id: makeId(), kind: 'const', value: rat(0) });
      return {
        ok: true,
        outcome: 'cancelled',
        message:
          state[side].length > 1
            ? {
                de: '✨ Ergibt 0! Tippe auf „+ 0“, damit es wegfällt!',
                en: '✨ Cancels to 0! Tap “+ 0” to make it disappear!',
              }
            : {
                de: '✨ Hebt sich genau zu 0 auf!',
                en: '✨ Cancels cleanly to 0!',
              },
      };
    }
    state[side] = buildWithout({ id: makeId(), kind: 'x', coeff: sum });
    return {
      ok: true,
      outcome: 'combined',
      message: {
        de: `x-Terme gebündelt zu ${formatXRat(sum, false)}!`,
        en: `Combined x-terms into ${formatXRat(sum, false)}!`,
      },
    };
  }

  // Combining 0 with an x-term removes the 0 cleanly!
  if (a.kind === 'const' && ratIsZero(a.value) && b.kind === 'x') {
    pushHistory(state, 'drop-zero');
    state[side] = buildWithout({ ...b, id: makeId() });
    return { ok: true, outcome: 'cancelled' };
  }
  if (b.kind === 'const' && ratIsZero(b.value) && a.kind === 'x') {
    pushHistory(state, 'drop-zero');
    state[side] = buildWithout({ ...a, id: makeId() });
    return { ok: true, outcome: 'cancelled' };
  }

  return {
    ok: false,
    message: {
      de: 'x-Kisten und reine Zahlen darf man nicht mischen — fasse nur gleichartige Kacheln zusammen!',
      en: 'You can’t mix x-terms with plain numbers — only combine like terms!',
    },
  };
}

/**
 * Builds the mental-math resolution challenge when a student clicks a bracket, div, or mul tile.
 * Zero simplifications (`+ 0` vanishing, `0 · 30 -> 0`, `0 : 3 -> 0`) resolve in 1 click without typing 0!
 */
export function getSingleTileChallenge(
  state: EquationState,
  side: EqSide,
  tileId: string,
): { ok: true; challenge: TileResolutionChallenge } | { ok: true; autoZero: true } | { ok: false } {
  if (state.pendingSideOp) return { ok: false };
  const list = state[side];
  const tile = list.find((t) => t.id === tileId);
  if (!tile) return { ok: false };

  if (isRemovableZeroTile(list, tile)) {
    return { ok: true, autoZero: true };
  }

  if (tile.kind === 'div' || tile.kind === 'mul') {
    const expectedVal =
      tile.kind === 'div'
        ? ratDiv(tile.innerVal, tile.divisor)
        : ratMul(tile.innerVal, tile.factor);
    if (ratIsZero(expectedVal)) {
      return { ok: true, autoZero: true };
    }
    return {
      ok: true,
      challenge: {
        kind: tile.kind,
        side,
        tileId,
        termKind: tile.innerKind,
        promptExpr: formatTile(tile, true),
        expectedVal,
      },
    };
  }

  if (tile.kind === 'div-bracket' || tile.kind === 'mul-bracket') {
    const expectedVal =
      tile.kind === 'div-bracket'
        ? ratDiv(tile.mult, tile.divisor)
        : ratMul(tile.mult, tile.factor);
    if (ratIsZero(expectedVal)) {
      return { ok: true, autoZero: true };
    }
    const innerStr = formatInnerBracket(tile.xCoeff, tile.constVal);
    return {
      ok: true,
      challenge: {
        kind: tile.kind === 'div-bracket' ? 'div' : 'mul',
        side,
        tileId,
        termKind: 'const',
        promptExpr: formatTile(tile, true),
        expectedVal,
        bracketSuffix: `· (${innerStr})`,
      },
    };
  }

  if (tile.kind === 'bracket') {
    const expectedX = ratMul(tile.mult, tile.xCoeff);
    const expectedConst = ratMul(tile.mult, tile.constVal);
    return {
      ok: true,
      challenge: {
        kind: 'bracket',
        side,
        tileId,
        promptExpr: formatTile(tile, true),
        needsX: !ratIsZero(expectedX),
        needsConst: !ratIsZero(expectedConst) || ratIsZero(expectedX),
        expectedX,
        expectedConst,
      },
    };
  }

  return { ok: false };
}

/**
 * Builds the mental-math resolution challenge when a student clicks two tiles on the same side.
 * Opposites cancelling to 0 (e.g. `−5` & `+5`, `3x` & `−3x`) and `+ 0` drops resolve directly without typing 0!
 */
export function getCombineChallenge(
  state: EquationState,
  side: EqSide,
  idA: string,
  idB: string,
):
  | { ok: true; challenge: TileResolutionChallenge }
  | { ok: true; autoDropZero: true }
  | { ok: true; autoZero: true }
  | { ok: false; message?: BiText } {
  if (state.pendingSideOp) return { ok: false };
  if (idA === idB) return { ok: false };
  const list = state[side];
  const a = list.find((t) => t.id === idA);
  const b = list.find((t) => t.id === idB);
  if (!a || !b) return { ok: false };

  if (a.kind === 'const' && b.kind === 'const') {
    if (ratIsZero(a.value) || ratIsZero(b.value)) {
      return { ok: true, autoDropZero: true };
    }
    const sum = ratAdd(a.value, b.value);
    if (ratIsZero(sum)) {
      return { ok: true, autoZero: true };
    }
    const expr = `${formatTile(a, true)} ${formatTile(b, false)}`;
    return {
      ok: true,
      challenge: {
        kind: 'combine',
        side,
        idA,
        idB,
        termKind: 'const',
        promptExpr: expr,
        expectedVal: sum,
      },
    };
  }

  if (a.kind === 'x' && b.kind === 'x') {
    const sum = ratAdd(a.coeff, b.coeff);
    if (ratIsZero(sum)) {
      return { ok: true, autoZero: true };
    }
    const expr = `${formatTile(a, true)} ${formatTile(b, false)}`;
    return {
      ok: true,
      challenge: {
        kind: 'combine',
        side,
        idA,
        idB,
        termKind: 'x',
        promptExpr: expr,
        expectedVal: sum,
      },
    };
  }

  if (
    (a.kind === 'const' && ratIsZero(a.value) && b.kind === 'x') ||
    (b.kind === 'const' && ratIsZero(b.value) && a.kind === 'x')
  ) {
    return { ok: true, autoDropZero: true };
  }

  return {
    ok: false,
    message: {
      de: 'x-Kisten und reine Zahlen darf man nicht mischen — fasse nur gleichartige Kacheln zusammen!',
      en: 'You can’t mix x-terms with plain numbers — only combine like terms!',
    },
  };
}

/**
 * Validates the student's entered numeric/fractional result(s) for a tile resolution challenge
 * and ONLY mutates the equation state when the calculation is exact & simplified!
 */
export function verifyAndResolveChallenge(
  state: EquationState,
  challenge: TileResolutionChallenge,
  input: TileResolutionInput,
): StepActionResult {
  if (challenge.kind === 'combine') {
    if (input.val === undefined) {
      return {
        ok: false,
        message: {
          de: 'Gib das Ergebnis ein (0, wenn sie sich wegkürzen — Brüche mit /)!',
          en: 'Enter the result (0 if they cancel out — use / for fractions)!',
        },
      };
    }
    const got = toRat(input.val);
    if (!ratEq(got, challenge.expectedVal)) {
      return {
        ok: false,
        message: ratIsZero(challenge.expectedVal)
          ? {
              de: `Noch nicht ganz — rechne nochmal: ${challenge.promptExpr}. Wenn sich Gegenzahlen aufheben, gib 0 ein!`,
              en: `Not quite — check ${challenge.promptExpr} again! When opposites cancel out, enter 0!`,
            }
          : {
              de: `Noch nicht ganz — rechne nochmal genau: ${challenge.promptExpr}!`,
              en: `Not quite — double-check ${challenge.promptExpr}!`,
            },
      };
    }
    if (input.valSimplified === false) {
      return {
        ok: false,
        message: {
          de: `Fast! Kürze deinen Bruch noch fertig (z.B. ganze Zahl oder vollständig gekürzter Bruch)!`,
          en: `Almost! Simplify that fraction all the way first!`,
        },
      };
    }
    return combineTwoTiles(state, challenge.side, challenge.idA, challenge.idB);
  }

  if (challenge.kind === 'div' || challenge.kind === 'mul') {
    if (input.val === undefined) {
      return {
        ok: false,
        message: {
          de: 'Gib das Ergebnis ein (für Brüche nutze /)!',
          en: 'Enter the computed result (use / for fractions)!',
        },
      };
    }
    const got = toRat(input.val);
    if (!ratEq(got, challenge.expectedVal)) {
      return {
        ok: false,
        message: {
          de: `Rechne nochmal nach: ${challenge.promptExpr}!`,
          en: `Double-check: ${challenge.promptExpr}!`,
        },
      };
    }
    if (input.valSimplified === false) {
      return {
        ok: false,
        message: {
          de: `Stimmt im Wert, aber kürze noch fertig (z.B. ${formatRat(challenge.expectedVal)})!`,
          en: `Right value, now simplify the fraction all the way!`,
        },
      };
    }
    return clickSingleTile(state, challenge.side, challenge.tileId);
  }

  // Bracket expansion check!
  if (challenge.needsX && input.xCoeff === undefined) {
    return {
      ok: false,
      message: {
        de: 'Gib erst ein, wie viele x beim Ausmultiplizieren entstehen (z.B. 3 oder 1/3)!',
        en: 'Enter how many x-terms you get when expanding (e.g. 3 or 1/3)!',
      },
    };
  }
  if (challenge.needsConst && input.constVal === undefined) {
    return {
      ok: false,
      message: {
        de: 'Gib auch die ausmultiplizierte Zahl ein (z.B. 15 oder 14/3)!',
        en: 'Also enter the expanded number part (e.g. 15 or 14/3)!',
      },
    };
  }

  const xOk = !challenge.needsX || ratEq(toRat(input.xCoeff!), challenge.expectedX);
  const cOk = !challenge.needsConst || ratEq(toRat(input.constVal!), challenge.expectedConst);
  if (!xOk || !cOk) {
    return {
      ok: false,
      message:
        !xOk && cOk
          ? {
              de: `Die Zahl stimmt schon! Prüfe nochmal den x-Teil von ${challenge.promptExpr}!`,
              en: `The number part is right! Double-check the x-part of ${challenge.promptExpr}!`,
            }
          : xOk && !cOk
            ? {
                de: `Der x-Teil stimmt schon! Multipliziere auch die Zahl in ${challenge.promptExpr} aus!`,
                en: `The x-part is right! Also multiply the number inside ${challenge.promptExpr}!`,
              }
            : {
                de: `Multipliziere JEDEN Teil in der Klammer aus: ${challenge.promptExpr}!`,
                en: `Multiply EVERY term inside the brackets: ${challenge.promptExpr}!`,
              },
    };
  }

  if (
    (challenge.needsX && input.xSimplified === false) ||
    (challenge.needsConst && input.constSimplified === false)
  ) {
    return {
      ok: false,
      message: {
        de: 'Wert stimmt! Kürze die Brüche noch vollständig!',
        en: 'Right values! Simplify the fractions all the way first!',
      },
    };
  }

  return clickSingleTile(state, challenge.side, challenge.tileId);
}

/** True when x is cleanly isolated (x = targetX OR targetX = x) and the scale is level! */
export function isEquationSolved(state: EquationState): boolean {
  if (state.pendingSideOp) return false;
  const target = rat(state.targetX);
  const isCleanX = (side: readonly EqTile[]) =>
    side.length === 1 && side[0].kind === 'x' && ratIsOne(side[0].coeff);
  const isCleanTarget = (side: readonly EqTile[]) =>
    side.length === 1 && side[0].kind === 'const' && ratEq(side[0].value, target);

  return (
    (isCleanX(state.left) && isCleanTarget(state.right)) ||
    (isCleanX(state.right) && isCleanTarget(state.left))
  );
}

/** Smart context-aware hint guiding the student on the exact next logical step! */
export function getEquationStepHint(state: EquationState): BiText {
  if (state.pendingSideOp) {
    const p = state.pendingSideOp;
    const lbl = formatBalanceOpLabel(p.op, p.val, p.isXTerm);
    const otherDe = p.appliedSide === 'left' ? 'rechte' : 'linke';
    const otherEn = p.appliedSide === 'left' ? 'right' : 'left';
    return {
      de: `Die Waage ist schief! Ziehe dieselbe Karte „${lbl}“ auch auf die ${otherDe} Waagschale!`,
      en: `The scale is tilted! Drag the same “${lbl}” card onto the ${otherEn} pan too!`,
    };
  }

  const all = [...state.left, ...state.right];
  if (all.some(isPendingOpTile)) {
    return {
      de: 'Klicke auf die Mal-/Geteilt-Kacheln, um sie auszurechnen!',
      en: 'Click the pending multiplication/division tiles to simplify them!',
    };
  }

  for (const side of [state.left, state.right]) {
    if (side.some((t) => isRemovableZeroTile(side, t))) {
      return {
        de: 'Tippe auf „+ 0“ — Plus 0 ändert nichts und fällt einfach weg!',
        en: 'Tap “+ 0” — adding 0 changes nothing, so it disappears!',
      };
    }
  }

  // If there's a fractional bracket like 1/3 · (x + 14), suggest expanding OR multiplying by its denominator!
  const fracBracket = all.find(
    (t): t is Extract<EqTile, { kind: 'bracket' }> => t.kind === 'bracket' && t.mult.d > 1,
  );
  if (fracBracket) {
    return {
      de: `Klicke auf die Bruch-Klammer zum Ausmultiplizieren — oder multipliziere beide Seiten mit ${fracBracket.mult.d} (· ${fracBracket.mult.d}), um den Nenner loszuwerden!`,
      en: `Click the fraction bracket to expand it — or multiply both sides by ${fracBracket.mult.d} (· ${fracBracket.mult.d}) to clear the denominator!`,
    };
  }

  if (all.some((t) => t.kind === 'bracket')) {
    return {
      de: 'Klicke auf die Klammer-Kachel zum Ausmultiplizieren (oder teile beide Seiten durch ihren Faktor)!',
      en: 'Click the bracket tile to expand it (or divide both sides by its outer factor)!',
    };
  }

  for (const side of [state.left, state.right]) {
    const xTiles = side.filter((t) => t.kind === 'x');
    const cTiles = side.filter((t) => t.kind === 'const');
    if (xTiles.length >= 2) {
      return {
        de: 'Klicke zwei x-Kacheln auf derselben Seite an, um sie zusammenzufassen oder wegzukürzen!',
        en: 'Click two x-tiles on the same side to cancel or combine them!',
      };
    }
    if (cTiles.length >= 2) {
      return {
        de: 'Klicke zwei Zahlen-Kacheln auf derselben Seite an, um sie wegzukürzen oder zu addieren!',
        en: 'Click two number tiles on the same side to cancel or combine them!',
      };
    }
  }

  // Clear denominators hint if fractions remain
  const fracDen = all.reduce((acc, t) => {
    if (t.kind === 'x' && t.coeff.d > acc) return t.coeff.d;
    if (t.kind === 'const' && t.value.d > acc) return t.value.d;
    return acc;
  }, 1);
  if (fracDen > 1) {
    return {
      de: `Tipp: Du kannst jederzeit beide Seiten mit ${fracDen} multiplizieren (· ${fracDen}), um Brüche wegzubekommen — oder einfach mit Brüchen (/) weiterrechnen!`,
      en: `Tip: You can multiply both sides by ${fracDen} (· ${fracDen}) anytime to clear fractions — or keep solving with fractions (/)!`,
    };
  }

  const leftX = state.left.find((t): t is Extract<EqTile, { kind: 'x' }> => t.kind === 'x');
  const rightX = state.right.find((t): t is Extract<EqTile, { kind: 'x' }> => t.kind === 'x');

  if (leftX && rightX) {
    const smaller =
      Math.abs(ratToNum(leftX.coeff)) <= Math.abs(ratToNum(rightX.coeff))
        ? leftX.coeff
        : rightX.coeff;
    const op =
      smaller.n > 0 ? `− ${formatRatAbs(smaller)}x` : `+ ${formatRatAbs(smaller)}x`;
    return {
      de: `Auf beiden Seiten gibt es x! Wende „${op}“ auf beiden Seiten an, damit x nur noch auf einer Seite steht.`,
      en: `There is x on both sides! Apply “${op}” to both sides so x is only on one side.`,
    };
  }

  const xSide = leftX ? state.left : state.right;
  const xTile = leftX ?? rightX;
  const cOnXSide = xSide.find(
    (t): t is Extract<EqTile, { kind: 'const' }> => t.kind === 'const' && !ratIsZero(t.value),
  );
  if (cOnXSide) {
    const undo =
      cOnXSide.value.n > 0
        ? `− ${formatRatAbs(cOnXSide.value)}`
        : `+ ${formatRatAbs(cOnXSide.value)}`;
    return {
      de: `Ziel: x allein lassen! Wende „${undo}“ auf beiden Seiten an, um die Zahl neben x wegzubekommen.`,
      en: `Goal: isolate x! Apply “${undo}” to both sides to cancel the number next to x.`,
    };
  }

  if (xTile && !ratIsOne(xTile.coeff)) {
    const cStr = formatRat(xTile.coeff);
    return {
      de: `Fast geschafft! Teile beide Seiten durch ${cStr} (: ${cStr}), damit 1x allein steht!`,
      en: `Almost there! Divide both sides by ${cStr} (: ${cStr}) to isolate x!`,
    };
  }

  return {
    de: 'Halte die Waage im Gleichgewicht, bis x allein auf einer Seite steht!',
    en: 'Keep the scale balanced until x stands alone on one side!',
  };
}

// ============================================================
// Guided Step-by-Step UX Coach & Teacher Walkthrough Engine
// ============================================================

export interface GuidedCoachUiSnapshot {
  activeOp: BalanceOp | null;
  opValueText: string;
  opIsX: boolean;
  selectedTile: { side: EqSide; id: string } | null;
  pendingChallenge: TileResolutionChallenge | null;
  resSlot1: string;
  resSlot2: string;
  resActiveSlot: 1 | 2;
  solvedReady: boolean;
  /** When present, coach guides using the draggable & flippable Balance Tray Cards! */
  trayCards?: readonly BalanceTrayCard[];
}

export type GuidedDemoAction =
  | { kind: 'set-op'; op: BalanceOp }
  | { kind: 'toggle-x'; on: boolean }
  | { kind: 'type-op-val'; text: string }
  | { kind: 'apply-op' }
  | { kind: 'flip-card'; cardId: string }
  | { kind: 'drop-card'; side: EqSide; op: BalanceOp; val: Rat; isXTerm: boolean }
  | { kind: 'click-tile'; side: EqSide; tileId: string }
  | { kind: 'fill-resolve'; slot1: string; slot2?: string }
  | { kind: 'submit-resolve' }
  | { kind: 'confirm-solved' };

export interface GuidedCoachStep {
  instruction: BiText;
  highlightOp?: BalanceOp;
  highlightXToggle?: boolean;
  highlightDigit?: string;
  highlightApply?: boolean;
  highlightCardId?: string;
  highlightPanSide?: EqSide;
  highlightTileIds?: string[];
  highlightResolve?: boolean;
  highlightConfirm?: boolean;
  demoAction?: GuidedDemoAction;
}

/**
 * Computes the EXACT next micro-step for the Guided UX Coach / Teacher Walkthrough!
 * - When `revealNumbers` is true (Teacher Walkthrough Demo), explains both the exact math
 *   values AND which button/tile to tap, plus provides `demoAction` so the student can either
 *   tap the glowing button themselves OR watch the teacher perform the click.
 * - When `revealNumbers` is false (Optional UX Guide during practice), explains the UX buttons
 *   & choreography WITHOUT spoiling the mental-math answer!
 */
export function getGuidedCoachStep(
  state: EquationState,
  ui: GuidedCoachUiSnapshot,
  revealNumbers: boolean,
): GuidedCoachStep {
  // 1. Solved! Waiting for explicit Confirm click!
  if (ui.solvedReady || isEquationSolved(state)) {
    return {
      instruction: {
        de: `🎉 Geschafft! x = ${state.targetX} steht ganz allein auf der Waage! Tippe jetzt auf den leuchtenden „✓ Prüfen & Bestätigen“-Button!`,
        en: `🎉 Awesome! x = ${state.targetX} stands all alone on the scale! Now tap the glowing “✓ Check & Confirm” button!`,
      },
      highlightConfirm: true,
      demoAction: { kind: 'confirm-solved' },
    };
  }

  // 1b. Scale is tilted (one-sided drop active): guide dragging the SAME card onto the opposite pan!
  if (state.pendingSideOp) {
    const p = state.pendingSideOp;
    const otherSide: EqSide = p.appliedSide === 'left' ? 'right' : 'left';
    const otherDe = otherSide === 'left' ? 'linke' : 'rechte';
    const otherEn = otherSide === 'left' ? 'left' : 'right';
    const lbl = formatBalanceOpLabel(p.op, p.val, p.isXTerm);
    const matchingCard = ui.trayCards?.find((c) => {
      if (c.isXTerm !== p.isXTerm) return false;
      const cFamily = p.op === 'add' || p.op === 'sub' ? 'addsub' : 'muldiv';
      if (c.family !== cFamily) return false;
      return ratEq(c.val, cFamily === 'addsub' ? rat(Math.abs(p.val.n), p.val.d) : p.val);
    });
    if (matchingCard && matchingCard.op !== p.op) {
      return {
        instruction: {
          de: `Tippe erst die Karte „${formatTrayCard(matchingCard)}“ an, damit sie wieder „${lbl}“ zeigt!`,
          en: `First tap “${formatTrayCard(matchingCard)}” so it shows “${lbl}” again!`,
        },
        highlightCardId: matchingCard.id,
        demoAction: { kind: 'flip-card', cardId: matchingCard.id },
      };
    }
    return {
      instruction: {
        de: `⚖️ Schau, die Waage kippt! Ziehe jetzt dieselbe Karte „${lbl}“ auf die ${otherDe} Waagschale, damit sie wieder gerade steht!`,
        en: `⚖️ Look, the scale tilted! Now drag the same “${lbl}” card onto the ${otherEn} pan to level it!`,
      },
      highlightCardId: matchingCard?.id,
      highlightPanSide: otherSide,
      demoAction: {
        kind: 'drop-card',
        side: otherSide,
        op: p.op,
        val: p.val,
        isXTerm: p.isXTerm,
      },
    };
  }

  // 2. Inside the inline Mental-Math Resolution Box!
  if (ui.pendingChallenge) {
    const ch = ui.pendingChallenge;
    if (ch.kind === 'bracket') {
      const exp1 = formatRat(ch.needsX ? ch.expectedX : ch.expectedConst).replace('−', '-');
      const exp2 = ch.needsX && ch.needsConst ? formatRat(ch.expectedConst).replace('−', '-') : undefined;
      if (revealNumbers) {
        const s1Match = ui.resSlot1.trim().replace('−', '-') === exp1;
        const s2Match = exp2 === undefined || ui.resSlot2.trim().replace('−', '-') === exp2;
        if (!s1Match || !s2Match) {
          return {
            instruction:
              exp2 !== undefined
                ? {
                    de: `Multipliziere beide Teile in ${ch.promptExpr}: gib ${exp1} (für x) und ${exp2} (Zahl) ein!`,
                    en: `Expand both parts of ${ch.promptExpr}: enter ${exp1} (for x) and ${exp2} (number)!`,
                  }
                : {
                    de: `Rechne ${ch.promptExpr} aus: gib ${exp1} ein!`,
                    en: `Expand ${ch.promptExpr}: enter ${exp1}!`,
                  },
            highlightDigit: !s1Match ? exp1[ui.resSlot1.length] ?? exp1[0] : exp2?.[ui.resSlot2.length] ?? exp2?.[0],
            demoAction: { kind: 'fill-resolve', slot1: exp1, slot2: exp2 },
          };
        }
        return {
          instruction: {
            de: 'Super! Tippe jetzt auf „✓ Auflösen“, damit die Klammer ausmultipliziert wird!',
            en: 'Great! Now tap “✓ Resolve” to expand the brackets!',
          },
          highlightResolve: true,
          demoAction: { kind: 'submit-resolve' },
        };
      }
      return {
        instruction: {
          de: `Rechne ${ch.promptExpr} im Kopf aus, tippe das Ergebnis in die Kästchen und drücke dann auf „✓ Auflösen“!`,
          en: `Expand ${ch.promptExpr} mentally, enter your answer in the box(es), then tap “✓ Resolve”!`,
        },
        highlightResolve: ui.resSlot1 !== '' && (exp2 === undefined || ui.resSlot2 !== ''),
      };
    }

    // Combine / Div / Mul single-slot resolution!
    const expStr = formatRat(ch.expectedVal).replace('−', '-');
    const isCancel = ch.kind === 'combine' && ratIsZero(ch.expectedVal);
    if (revealNumbers) {
      const cur = ui.resSlot1.trim().replace('−', '-');
      if (cur !== expStr) {
        const nextChar =
          expStr.startsWith(cur) && cur.length < expStr.length ? expStr[cur.length] : expStr[0];
        return {
          instruction: isCancel
            ? {
                de: `Schau: ${ch.promptExpr} hebt sich komplett auf — das Ergebnis ist 0! Tippe auf die leuchtende „0“!`,
                en: `Look: ${ch.promptExpr} cancels out completely — the result is 0! Tap the glowing “0”!`,
              }
            : ch.kind === 'div' && ch.termKind === 'x' && ratIsOne(ch.expectedVal)
              ? {
                  de: `Bei ${ch.promptExpr}: Wie oft passt der Teiler hinein? Genau 1-mal (und 1x ist einfach x)! Tippe „1“!`,
                  en: `For ${ch.promptExpr}: divide the number in front of x — you get 1 (and 1x is just x)! Tap “1”!`,
                }
              : {
                  de: `Rechne aus: ${ch.promptExpr} = ${formatRat(ch.expectedVal)}! Tippe ${formatRat(ch.expectedVal)} über die Zifferntasten ein!`,
                  en: `Compute: ${ch.promptExpr} = ${formatRat(ch.expectedVal)}! Enter ${formatRat(ch.expectedVal)} using the keypad!`,
                },
          highlightDigit: nextChar === '-' ? '±' : nextChar,
          demoAction: { kind: 'fill-resolve', slot1: expStr },
        };
      }
      return {
        instruction: isCancel
          ? {
              de: 'Genau! Tippe jetzt auf „✓ Auflösen“ — schwupps, verschwinden beide Kacheln!',
              en: 'Yes! Now tap “✓ Resolve” — poof, both tiles vanish!',
            }
          : {
              de: 'Perfekt! Tippe jetzt auf „✓ Auflösen“, um das Ergebnis auf die Waage zu schreiben!',
              en: 'Perfect! Now tap “✓ Resolve” to place the simplified tile on the scale!',
            },
        highlightResolve: true,
        demoAction: { kind: 'submit-resolve' },
      };
    }

    return {
      instruction: isCancel
        ? {
            de: `Tipp: Wenn sich zwei Gegenzahlen aufheben (${ch.promptExpr}), tippe 0 ein und dann auf „✓ Auflösen“!`,
            en: `Tip: When opposites cancel (${ch.promptExpr}), enter 0 and then tap “✓ Resolve”!`,
          }
        : {
            de: `Gib dein Ergebnis für ${ch.promptExpr} über die Zifferntasten ein und tippe dann auf „✓ Auflösen“!`,
            en: `Enter your result for ${ch.promptExpr} on the keypad, then tap “✓ Resolve”!`,
          },
      highlightResolve: ui.resSlot1.trim() !== '',
    };
  }

  // 3. Pending division or multiplication tile waiting to be clicked!
  for (const side of ['left', 'right'] as const) {
    const pending = state[side].find(isPendingOpTile);
    if (pending) {
      const sideWordDe = side === 'left' ? 'links' : 'rechts';
      const sideWordEn = side === 'left' ? 'left' : 'right';
      const zeroOp = isZeroResultOpTile(pending);
      return {
        instruction: zeroOp
          ? {
              de: `Tippe auf „${formatTile(pending, true)}“ (${sideWordDe}) — das ergibt direkt 0!`,
              en: `Tap “${formatTile(pending, true)}” (on the ${sideWordEn}) — that simplifies straight to 0!`,
            }
          : {
              de: `Tippe jetzt auf die grüne Kachel „${formatTile(pending, true)}“ (${sideWordDe}), um sie auszurechnen!`,
              en: `Now tap the green tile “${formatTile(pending, true)}” (on the ${sideWordEn}) to compute it!`,
            },
        highlightTileIds: [pending.id],
        demoAction: { kind: 'click-tile', side, tileId: pending.id },
      };
    }
  }

  // 3b. Removable `+ 0` tile waiting for a 1-tap poof!
  for (const side of ['left', 'right'] as const) {
    const zeroTile = state[side].find((t) => isRemovableZeroTile(state[side], t));
    if (zeroTile) {
      const idx = state[side].indexOf(zeroTile);
      const lbl = formatTile(zeroTile, idx === 0);
      return {
        instruction: {
          de: `Tippe auf „${lbl}“ — Plus 0 ändert nichts und verschwindet einfach!`,
          en: `Tap “${lbl}” — adding 0 changes nothing, so it disappears!`,
        },
        highlightTileIds: [zeroTile.id],
        demoAction: { kind: 'click-tile', side, tileId: zeroTile.id },
      };
    }
  }

  // 4. Combinable / cancellable pair on left or right side!
  for (const side of ['left', 'right'] as const) {
    const list = state[side];
    const sideWordDe = side === 'left' ? 'auf der linken Seite' : 'auf der rechten Seite';
    const sideWordEn = side === 'left' ? 'on the left side' : 'on the right side';

    const findPair = (kind: 'const' | 'x'): [EqTile, EqTile] | null => {
      const matching = list.filter((t) => t.kind === kind);
      if (matching.length < 2) return null;
      // Prefer an exact cancelling pair first!
      for (let i = 0; i < matching.length; i++) {
        for (let j = i + 1; j < matching.length; j++) {
          const a = matching[i];
          const b = matching[j];
          const sum =
            a.kind === 'const' && b.kind === 'const'
              ? ratAdd(a.value, b.value)
              : a.kind === 'x' && b.kind === 'x'
                ? ratAdd(a.coeff, b.coeff)
                : rat(1);
          if (ratIsZero(sum)) return [a, b];
        }
      }
      return [matching[0], matching[1]];
    };

    const pair = findPair('const') ?? findPair('x');
    if (pair) {
      const [tA, tB] = pair;
      const idxA = list.indexOf(tA);
      const idxB = list.indexOf(tB);
      const lblA = formatTile(tA, idxA === 0);
      const lblB = formatTile(tB, idxB === 0);
      const isCancel =
        (tA.kind === 'const' && tB.kind === 'const' && ratIsZero(ratAdd(tA.value, tB.value))) ||
        (tA.kind === 'x' && tB.kind === 'x' && ratIsZero(ratAdd(tA.coeff, tB.coeff)));

      if (ui.selectedTile?.side === side && ui.selectedTile.id === tA.id) {
        return {
          instruction: isCancel
            ? {
                de: `Super! Tippe jetzt auf die zweite leuchtende Kachel „${lblB}“, um beide wegzukürzen!`,
                en: `Nice! Now tap the second glowing tile “${lblB}” to cancel both out!`,
              }
            : {
                de: `Super! Tippe jetzt auf „${lblB}“ daneben, um beide zusammenzurechnen!`,
                en: `Nice! Now tap “${lblB}” beside it to combine them!`,
              },
          highlightTileIds: [tB.id],
          demoAction: { kind: 'click-tile', side, tileId: tB.id },
        };
      }
      if (ui.selectedTile?.side === side && ui.selectedTile.id === tB.id) {
        return {
          instruction: {
            de: `Super! Tippe jetzt auf „${lblA}“, um beide zu verbinden!`,
            en: `Nice! Now tap “${lblA}” to combine them!`,
          },
          highlightTileIds: [tA.id],
          demoAction: { kind: 'click-tile', side, tileId: tA.id },
        };
      }
      return {
        instruction: isCancel
          ? {
              de: `Schau ${sideWordDe}: „${lblA}“ und „${lblB}“ heben sich auf! Tippe zuerst auf „${lblA}“ und danach auf „${lblB}“!`,
              en: `Look ${sideWordEn}: “${lblA}” and “${lblB}” cancel out! Tap “${lblA}” first, then tap “${lblB}”!`,
            }
          : {
              de: `Jetzt ${sideWordDe} aufräumen! Tippe zuerst auf „${lblA}“ und danach auf „${lblB}“, um sie zusammenzufassen!`,
              en: `Now tidy up ${sideWordEn}! Tap “${lblA}” first, then tap “${lblB}” to combine them!`,
            },
        highlightTileIds: [tA.id, tB.id],
        demoAction: { kind: 'click-tile', side, tileId: tA.id },
      };
    }
  }

  // 5. Bracket tile waiting to be expanded!
  for (const side of ['left', 'right'] as const) {
    const br = state[side].find((t) => t.kind === 'bracket');
    if (br) {
      return {
        instruction: {
          de: `Tippe auf die gelbe Klammer-Kachel „${formatTile(br, true)}“, um sie auszumultiplizieren!`,
          en: `Tap the amber bracket tile “${formatTile(br, true)}” to expand it!`,
        },
        highlightTileIds: [br.id],
        demoAction: { kind: 'click-tile', side, tileId: br.id },
      };
    }
  }

  // 6. Decide the next Both-Sides Operation (+, −, :, ·)
  const guideBothSides = (
    targetOp: BalanceOp,
    targetVal: Rat,
    targetIsX: boolean,
    whyDe: string,
    whyEn: string,
  ): GuidedCoachStep => {
    // When using the visual Balance Scale Tray Cards: guide flip -> drag onto left pan!
    if (ui.trayCards && ui.trayCards.length > 0) {
      const norm = normalizeBalanceOp(targetOp, targetVal);
      const family: 'addsub' | 'muldiv' = norm.op === 'add' || norm.op === 'sub' ? 'addsub' : 'muldiv';
      const wantLbl = formatBalanceOpLabel(norm.op, norm.val, targetIsX);
      const card = ui.trayCards.find(
        (c) =>
          c.family === family &&
          c.isXTerm === targetIsX &&
          ratEq(c.val, family === 'addsub' ? rat(Math.abs(norm.val.n), norm.val.d) : norm.val),
      );
      if (card) {
        if (card.op !== norm.op) {
          return {
            instruction: revealNumbers
              ? {
                  de: `${whyDe} Tippe unten zuerst auf die Karte „${formatTrayCard(card)}“, um sie auf „${wantLbl}“ umzudrehen!`,
                  en: `${whyEn} First tap the “${formatTrayCard(card)}” card below to flip it to “${wantLbl}”!`,
                }
              : {
                  de: `${whyDe} Tipp: Tippe eine Karte unten an, um ihr Zeichen (+/– oder :/·) umzudrehen!`,
                  en: `${whyEn} Tip: Tap a card below to flip its sign (+/− or :/·)!`,
                },
            highlightCardId: revealNumbers ? card.id : undefined,
            demoAction: { kind: 'flip-card', cardId: card.id },
          };
        }
        return {
          instruction: revealNumbers
            ? {
                de: `${whyDe} Ziehe jetzt „${wantLbl}“ auf die linke Waagschale (danach auf die rechte)!`,
                en: `${whyEn} Now drag “${wantLbl}” onto the left pan (then onto the right pan)!`,
              }
            : {
                de: `${whyDe} Ziehe die passende Karte unten nacheinander auf beide Waagschalen!`,
                en: `${whyEn} Drag the matching card below onto both scale pans!`,
              },
          highlightCardId: revealNumbers ? card.id : undefined,
          highlightPanSide: revealNumbers ? 'left' : undefined,
          demoAction: {
            kind: 'drop-card',
            side: 'left',
            op: norm.op,
            val: norm.val,
            isXTerm: targetIsX,
          },
        };
      }
    }

    const opSym = targetOp === 'add' ? '+' : targetOp === 'sub' ? '−' : targetOp === 'div' ? ':' : '·';
    const valStr = formatRatAbs(targetVal);

    if (ui.activeOp !== targetOp) {
      return {
        instruction: {
          de: `${whyDe} Tippe unten zuerst auf das leuchtende „${opSym}“!`,
          en: `${whyEn} First tap the glowing “${opSym}” button below!`,
        },
        highlightOp: targetOp,
        demoAction: { kind: 'set-op', op: targetOp },
      };
    }

    if ((targetOp === 'add' || targetOp === 'sub') && ui.opIsX !== targetIsX) {
      return {
        instruction: targetIsX
          ? {
              de: 'Weil wir einen x-Term verschieben, tippe auf den „x“-Knopf daneben!',
              en: 'Since we’re moving an x-term, tap the “x” toggle button!',
            }
          : {
              de: 'Wir verschieben eine reine Zahl (ohne x) — tippe auf „x“, um es auszuschalten!',
              en: 'We’re moving a plain number (no x) — tap “x” to turn it off!',
            },
        highlightXToggle: true,
        demoAction: { kind: 'toggle-x', on: targetIsX },
      };
    }

    const curParsed = parseRatInput(ui.opValueText);
    const matchesTarget =
      (targetIsX && ratIsOne(targetVal) && ui.opValueText.trim() === '') ||
      Boolean(curParsed && ratEq(curParsed.rat, targetVal));

    if (!matchesTarget) {
      if (revealNumbers) {
        const cur = ui.opValueText.trim();
        const nextChar = valStr.startsWith(cur) && cur.length < valStr.length ? valStr[cur.length] : valStr[0];
        return {
          instruction: {
            de: `Super! Tippe jetzt die Zahl ${valStr} auf den Zifferntasten ein!`,
            en: `Nice! Now enter ${valStr} on the number keys below!`,
          },
          highlightDigit: nextChar,
          demoAction: { kind: 'type-op-val', text: valStr },
        };
      }
      return {
        instruction: {
          de: `Super! Gib jetzt die passende Zahl für „${opSym} ?${targetIsX ? 'x' : ''}“ ein und tippe dann auf „⚖️ Anwenden“!`,
          en: `Nice! Now enter the number for “${opSym} ?${targetIsX ? 'x' : ''}”, then tap “⚖️ Apply”!`,
        },
      };
    }

    return {
      instruction: {
        de: `Perfekt! Tippe jetzt auf „⚖️ Anwenden“, damit „${opSym} ${valStr}${targetIsX ? 'x' : ''}“ auf BEIDEN Seiten der Waage erscheint!`,
        en: `Perfect! Now tap “⚖️ Apply” so “${opSym} ${valStr}${targetIsX ? 'x' : ''}” is added to BOTH sides of the scale!`,
      },
      highlightApply: true,
      demoAction: { kind: 'apply-op' },
    };
  };

  const leftX = state.left.find((t): t is Extract<EqTile, { kind: 'x' }> => t.kind === 'x');
  const rightX = state.right.find((t): t is Extract<EqTile, { kind: 'x' }> => t.kind === 'x');

  // 6a. x on both sides
  if (leftX && rightX) {
    const smaller =
      Math.abs(ratToNum(leftX.coeff)) <= Math.abs(ratToNum(rightX.coeff))
        ? leftX.coeff
        : rightX.coeff;
    const op: BalanceOp = smaller.n > 0 ? 'sub' : 'add';
    const absR = rat(Math.abs(smaller.n), smaller.d);
    return guideBothSides(
      op,
      absR,
      true,
      `Auf beiden Seiten steht x! Um ${formatXRat(smaller, false)} wegzubekommen, rechne auf beiden Seiten das Gegenteil.`,
      `There is x on both sides! To cancel ${formatXRat(smaller, false)}, apply its opposite to both sides.`,
    );
  }

  // 6b. Constant beside x
  const xSide = leftX ? state.left : state.right;
  const xTile = leftX ?? rightX;
  const cOnXSide = xSide.find(
    (t): t is Extract<EqTile, { kind: 'const' }> => t.kind === 'const' && !ratIsZero(t.value),
  );
  if (cOnXSide) {
    const op: BalanceOp = cOnXSide.value.n > 0 ? 'sub' : 'add';
    const absR = rat(Math.abs(cOnXSide.value.n), cOnXSide.value.d);
    const cLbl = formatConstRat(cOnXSide.value, true);
    const invLbl = `${op === 'add' ? '+' : '−'} ${formatRatAbs(absR)}`;
    return guideBothSides(
      op,
      absR,
      false,
      revealNumbers
        ? `Wir wollen „${cLbl}“ neben x loswerden — das Gegenteil ist ${invLbl}!`
        : `Wir wollen die Zahl „${cLbl}“ neben x wegbekommen — wähle dafür das Gegenteil!`,
      revealNumbers
        ? `We want to cancel “${cLbl}” next to x — the opposite is ${invLbl}!`
        : `We want to cancel “${cLbl}” next to x — pick its opposite!`,
    );
  }

  // 6c. Divide by x's coefficient (e.g. 3x = 30 -> : 3)
  if (xTile && !ratIsOne(xTile.coeff)) {
    const cStr = formatRat(xTile.coeff);
    return guideBothSides(
      'div',
      xTile.coeff,
      false,
      revealNumbers
        ? `Zwischen ${cStr} und x steht ein Mal-Zeichen (${cStr} · x). Teile beide Seiten durch ${cStr}!`
        : `Jetzt steht nur noch ${formatXRat(xTile.coeff, false)} auf einer Seite! Teile beide Seiten, damit 1x allein steht!`,
      revealNumbers
        ? `${cStr}x means ${cStr} × x. Divide both sides by ${cStr} to get x alone!`
        : `Only ${formatXRat(xTile.coeff, false)} is left on this side! Divide both sides to isolate x!`,
    );
  }

  return {
    instruction: getEquationStepHint(state),
  };
}

/**
 * Safely parses a linear algebraic expression in `x` into a list of EqTiles
 * (preserving uncombined terms & simple brackets so students can simplify THEIR OWN equation in Phase 2!).
 */
function parseLinearSideToTiles(raw: string): { tiles: EqTile[]; slope: number; intercept: number } | null {
  const s = raw
    .trim()
    .toLowerCase()
    .replace(/−/g, '-')
    .replace(/·/g, '*')
    .replace(/\s+/g, '');
  if (!s || /[^0-9x+\-*().,]/.test(s)) return null;
  const norm = s.replace(/,/g, '.');

  const evalAt = (xVal: number): number | null => {
    let i = 0;
    const parseExpr = (): number | null => {
      let left = parseTerm();
      if (left === null) return null;
      while (i < norm.length && (norm[i] === '+' || norm[i] === '-')) {
        const op = norm[i++];
        const right = parseTerm();
        if (right === null) return null;
        left = op === '+' ? left + right : left - right;
      }
      return left;
    };
    const parseTerm = (): number | null => {
      let left = parseUnary();
      if (left === null) return null;
      while (i < norm.length) {
        if (norm[i] === '*') {
          i++;
          const right = parseUnary();
          if (right === null) return null;
          left *= right;
        } else if (norm[i] === '(' || norm[i] === 'x') {
          const right = parseUnary();
          if (right === null) return null;
          left *= right;
        } else break;
      }
      return left;
    };
    const parseUnary = (): number | null => {
      if (norm[i] === '+') {
        i++;
        return parseUnary();
      }
      if (norm[i] === '-') {
        i++;
        const v = parseUnary();
        return v === null ? null : -v;
      }
      return parseAtom();
    };
    const parseAtom = (): number | null => {
      if (i >= norm.length) return null;
      if (norm[i] === '(') {
        i++;
        const inner = parseExpr();
        if (inner === null || norm[i] !== ')') return null;
        i++;
        return inner;
      }
      if (norm[i] === 'x') {
        i++;
        return xVal;
      }
      const start = i;
      while (i < norm.length && /[0-9.]/.test(norm[i])) i++;
      if (i === start) return null;
      const num = Number(norm.slice(start, i));
      return Number.isFinite(num) ? num : null;
    };
    const res = parseExpr();
    if (res === null || i !== norm.length) return null;
    return res;
  };

  const y0 = evalAt(0);
  const y1 = evalAt(1);
  const y2 = evalAt(2);
  if (y0 === null || y1 === null || y2 === null) return null;
  if (Math.abs(y2 - y1 - (y1 - y0)) > 1e-6) return null;

  const intercept = Math.round(y0 * 1000) / 1000;
  const slope = Math.round((y1 - y0) * 1000) / 1000;

  const chunks: string[] = [];
  let depth = 0;
  let cur = '';
  for (let i = 0; i < norm.length; i++) {
    const ch = norm[i];
    if (ch === '(') depth++;
    else if (ch === ')') depth--;
    if (depth === 0 && (ch === '+' || ch === '-') && cur.length > 0) {
      chunks.push(cur);
      cur = ch;
    } else {
      cur += ch;
    }
  }
  if (cur.length > 0) chunks.push(cur);

  const tiles: EqTile[] = [];
  for (const chunk of chunks) {
    const brMatch = chunk.match(/^([+-]?\d+)?\*?\((.+)\)$/);
    if (brMatch) {
      const mult = brMatch[1] === undefined || brMatch[1] === '+' ? 1 : brMatch[1] === '-' ? -1 : Number(brMatch[1]);
      const inner = parseLinearSideToTiles(brMatch[2]);
      if (inner && Number.isInteger(mult) && Number.isInteger(inner.slope) && Number.isInteger(inner.intercept)) {
        tiles.push({
          id: makeId(),
          kind: 'bracket',
          mult: rat(mult),
          xCoeff: rat(inner.slope),
          constVal: rat(inner.intercept),
        });
        continue;
      }
    }
    const sub = parseLinearSideToTilesSimple(chunk);
    if (sub) {
      tiles.push(...sub);
    }
  }

  if (tiles.length === 0) {
    if (slope !== 0) tiles.push({ id: makeId(), kind: 'x', coeff: toRat(slope) });
    if (intercept !== 0 || tiles.length === 0) tiles.push({ id: makeId(), kind: 'const', value: toRat(intercept) });
  }

  return { tiles, slope, intercept };
}

function parseLinearSideToTilesSimple(chunk: string): EqTile[] | null {
  const mX = chunk.match(/^([+-]?\d*)\*?x$/);
  if (mX) {
    const rawC = mX[1];
    const coeff = rawC === '' || rawC === '+' ? 1 : rawC === '-' ? -1 : Number(rawC);
    if (Number.isFinite(coeff)) return [{ id: makeId(), kind: 'x', coeff: toRat(coeff) }];
  }
  const mC = chunk.match(/^[+-]?\d+$/);
  if (mC) {
    return [{ id: makeId(), kind: 'const', value: rat(Number(chunk)) }];
  }
  return null;
}

export interface ParsedUserEquationResult {
  valid: boolean;
  state?: EquationState;
  feedback?: BiText;
}

/**
 * Validates a student-written equation string (e.g. "2(x + 2x) = 36" or "2x + 5 = 19")
 * against the expected solution `targetX` and builds an interactive EquationState from THEIR equation!
 */
export function parseAndValidateUserEquation(
  rawEquation: string,
  targetX: number,
): ParsedUserEquationResult {
  const parts = rawEquation.split('=');
  if (parts.length !== 2 || !parts[0].trim() || !parts[1].trim()) {
    return {
      valid: false,
      feedback: {
        de: 'Eine Gleichung braucht ein „=“-Zeichen mit einer linken und rechten Seite (z.B. 2x + 5 = 19)!',
        en: 'An equation needs an “=” sign with a left and right side (e.g. 2x + 5 = 19)!',
      },
    };
  }

  const leftParsed = parseLinearSideToTiles(parts[0]);
  const rightParsed = parseLinearSideToTiles(parts[1]);
  if (!leftParsed || !rightParsed) {
    return {
      valid: false,
      feedback: {
        de: 'Prüfe deine Schreibweise — nutze Zahlen, x, +, − und Klammern (z.B. 2(x + 3) = 14).',
        en: 'Check your syntax — use numbers, x, +, −, and brackets (e.g. 2(x + 3) = 14).',
      },
    };
  }

  const netSlope = leftParsed.slope - rightParsed.slope;
  const netIntercept = leftParsed.intercept - rightParsed.intercept;

  if (Math.abs(netSlope) < 1e-6) {
    return {
      valid: false,
      feedback: {
        de: 'Deine Gleichung enthält gar kein x (oder x hebt sich komplett weg)! Schreibe eine Gleichung mit x.',
        en: 'Your equation doesn’t have x left to solve! Write an equation involving x.',
      },
    };
  }

  const solvedX = -netIntercept / netSlope;
  if (Math.abs(solvedX - targetX) > 1e-5) {
    return {
      valid: false,
      feedback: {
        de: 'Diese Gleichung passt noch nicht genau zum Text — lies nochmal langsam Satz für Satz!',
        en: 'That equation doesn’t match the word problem yet — re-read each sentence carefully!',
      },
    };
  }

  const evalTiles = (tiles: EqTile[]): { slope: number; intercept: number } => {
    let slope = 0;
    let intercept = 0;
    for (const t of tiles) {
      if (t.kind === 'x') slope += ratToNum(t.coeff);
      else if (t.kind === 'const') intercept += ratToNum(t.value);
      else if (t.kind === 'bracket') {
        slope += ratToNum(ratMul(t.mult, t.xCoeff));
        intercept += ratToNum(ratMul(t.mult, t.constVal));
      }
    }
    return { slope, intercept };
  };

  const lt = evalTiles(leftParsed.tiles);
  const rt = evalTiles(rightParsed.tiles);
  const useLeft =
    Math.abs(lt.slope - leftParsed.slope) < 1e-5 && Math.abs(lt.intercept - leftParsed.intercept) < 1e-5
      ? leftParsed.tiles
      : [
          ...(leftParsed.slope !== 0 ? [{ id: makeId(), kind: 'x' as const, coeff: toRat(leftParsed.slope) }] : []),
          ...(leftParsed.intercept !== 0 || leftParsed.slope === 0
            ? [{ id: makeId(), kind: 'const' as const, value: toRat(leftParsed.intercept) }]
            : []),
        ];
  const useRight =
    Math.abs(rt.slope - rightParsed.slope) < 1e-5 && Math.abs(rt.intercept - rightParsed.intercept) < 1e-5
      ? rightParsed.tiles
      : [
          ...(rightParsed.slope !== 0 ? [{ id: makeId(), kind: 'x' as const, coeff: toRat(rightParsed.slope) }] : []),
          ...(rightParsed.intercept !== 0 || rightParsed.slope === 0
            ? [{ id: makeId(), kind: 'const' as const, value: toRat(rightParsed.intercept) }]
            : []),
        ];

  return {
    valid: true,
    state: {
      left: useLeft,
      right: useRight,
      targetX,
      history: [],
    },
  };
}
