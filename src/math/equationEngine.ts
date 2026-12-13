import type { BiText } from '../i18n/strings';
import type { EquationSpec, EquationTermInit } from './types';

export type EqSide = 'left' | 'right';
export type BalanceOp = 'add' | 'sub' | 'mul' | 'div';

export type EqTile =
  | { id: string; kind: 'x'; coeff: number }
  | { id: string; kind: 'const'; value: number }
  | { id: string; kind: 'bracket'; mult: number; xCoeff: number; constVal: number }
  | { id: string; kind: 'div'; innerKind: 'x' | 'const'; innerVal: number; divisor: number }
  | {
      id: string;
      kind: 'div-bracket';
      mult: number;
      xCoeff: number;
      constVal: number;
      divisor: number;
    };

export interface EquationState {
  left: EqTile[];
  right: EqTile[];
  targetX: number;
  history: { left: EqTile[]; right: EqTile[]; stepLabel: string }[];
}

export interface StepActionResult {
  ok: boolean;
  outcome?: 'applied' | 'cancelled' | 'combined' | 'expanded' | 'simplified';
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
      expectedVal: number;
    }
  | {
      kind: 'div';
      side: EqSide;
      tileId: string;
      termKind: 'const' | 'x';
      promptExpr: string;
      expectedVal: number;
      /** For dividing a bracket like 3(x + 5) : 3 -> displays `· (x + 5)` beside the input slot! */
      bracketSuffix?: string;
    }
  | {
      kind: 'bracket';
      side: EqSide;
      tileId: string;
      promptExpr: string;
      needsX: boolean;
      needsConst: boolean;
      expectedX: number;
      expectedConst: number;
    };

export interface TileResolutionInput {
  /** Entered result for combine ('const' or 'x' coeff) or division ('const' or 'x' coeff). */
  val?: number;
  /** Entered x-coefficient when expanding a bracket with x. */
  xCoeff?: number;
  /** Entered constant when expanding a bracket with a constant. */
  constVal?: number;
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
    return { id: makeId(), kind: 'x', coeff: init.coeff };
  }
  if (init.kind === 'bracket') {
    return {
      id: makeId(),
      kind: 'bracket',
      mult: init.mult,
      xCoeff: init.xCoeff,
      constVal: init.constVal,
    };
  }
  return { id: makeId(), kind: 'const', value: init.value };
}

export function createEquationState(spec: EquationSpec): EquationState {
  return {
    left: spec.left.map(fromInit),
    right: spec.right.map(fromInit),
    targetX: spec.targetX,
    history: [],
  };
}

/** Formats an EqTile cleanly for display inside a clickable balance tile. */
export function formatTile(tile: EqTile, isFirstOnSide: boolean): string {
  const fmtX = (c: number, showPlus: boolean): string => {
    if (c === 1) return showPlus ? '+ x' : 'x';
    if (c === -1) return '− x';
    if (c > 0) return showPlus ? `+ ${c}x` : `${c}x`;
    return `− ${Math.abs(c)}x`;
  };
  const fmtC = (v: number, showPlus: boolean): string => {
    if (v >= 0) return showPlus ? `+ ${v}` : `${v}`;
    return `− ${Math.abs(v)}`;
  };

  if (tile.kind === 'x') {
    return fmtX(tile.coeff, !isFirstOnSide);
  }
  if (tile.kind === 'const') {
    return fmtC(tile.value, !isFirstOnSide);
  }
  if (tile.kind === 'bracket' || tile.kind === 'div-bracket') {
    const innerParts: string[] = [];
    if (tile.xCoeff !== 0) innerParts.push(fmtX(tile.xCoeff, false));
    if (tile.constVal !== 0) innerParts.push(fmtC(tile.constVal, innerParts.length > 0));
    const inner = innerParts.join(' ');
    const prefix = tile.mult < 0 ? `− ${Math.abs(tile.mult)}` : !isFirstOnSide ? `+ ${tile.mult}` : `${tile.mult}`;
    const brStr = `${prefix}(${inner})`;
    if (tile.kind === 'div-bracket') {
      const divStr = tile.divisor < 0 ? `(${tile.divisor})` : `${tile.divisor}`;
      return `${brStr} : ${divStr}`;
    }
    return brStr;
  }
  // Division tile waiting for click-to-simplify
  const top =
    tile.innerKind === 'x' ? fmtX(tile.innerVal, false) : fmtC(tile.innerVal, false);
  const divStr = tile.divisor < 0 ? `(${tile.divisor})` : `${tile.divisor}`;
  return `${top} : ${divStr}`;
}

function pushHistory(state: EquationState, stepLabel: string): void {
  state.history.push({
    left: cloneTiles(state.left),
    right: cloneTiles(state.right),
    stepLabel,
  });
}

export function undoEquationStep(state: EquationState): boolean {
  const prev = state.history.pop();
  if (!prev) return false;
  state.left = prev.left;
  state.right = prev.right;
  return true;
}

/**
 * Applies a chosen operation (+, −, ·, :) equally to BOTH sides of the equation!
 */
export function applyOperationToBothSides(
  state: EquationState,
  op: BalanceOp,
  rawVal: number,
  isXTerm: boolean,
): StepActionResult {
  if (!Number.isFinite(rawVal) || rawVal === 0) {
    return {
      ok: false,
      message: {
        de: 'Wähle eine Zahl ungleich 0!',
        en: 'Pick a non-zero number!',
      },
    };
  }

  // Prevent stacking operations on unsimplified division tiles
  const hasDiv = [...state.left, ...state.right].some(
    (t) => t.kind === 'div' || t.kind === 'div-bracket',
  );
  if (hasDiv) {
    return {
      ok: false,
      message: {
        de: 'Klicke erst auf die Geteilt-Kacheln, um sie auszurechnen!',
        en: 'Click the division tiles to simplify them first!',
      },
    };
  }

  if (op === 'add' || op === 'sub') {
    const signed = op === 'add' ? rawVal : -rawVal;
    const label = `${op === 'add' ? '+' : '−'} ${Math.abs(rawVal)}${isXTerm ? 'x' : ''}`;
    pushHistory(state, `| ${label}`);

    const makeNew = (): EqTile =>
      isXTerm
        ? { id: makeId(), kind: 'x', coeff: signed }
        : { id: makeId(), kind: 'const', value: signed };

    // Drop lonely 0 before adding a non-zero tile so 0 + 5 becomes clean 5
    const appendClean = (side: EqTile[], tile: EqTile): EqTile[] => {
      if (side.length === 1 && side[0].kind === 'const' && side[0].value === 0) {
        return [tile];
      }
      return [...side, tile];
    };

    state.left = appendClean(state.left, makeNew());
    state.right = appendClean(state.right, makeNew());
    return {
      ok: true,
      outcome: 'applied',
      message: {
        de: `Auf beiden Seiten ${label} angewendet — klicke jetzt auf Kacheln zum Wegkürzen oder Zusammenfassen!`,
        en: `Applied ${label} to both sides — now click tiles to cancel out or combine them!`,
      },
    };
  }

  if (isXTerm) {
    return {
      ok: false,
      message: {
        de: 'Multipliziere oder teile durch eine Zahl (nicht durch x)!',
        en: 'Multiply or divide by a number (not by x)!',
      },
    };
  }

  if (op === 'div') {
    const d = rawVal;
    // Check clean integer divisibility of every tile on both sides!
    // Brackets k(...) divide cleanly whenever their outer factor k is divisible by d (e.g. 3(x+5) : 3)!
    const allDivisible = [...state.left, ...state.right].every((t) => {
      if (t.kind === 'x') return t.coeff % d === 0;
      if (t.kind === 'const') return t.value % d === 0;
      if (t.kind === 'bracket') return t.mult % d === 0;
      return false;
    });
    if (!allDivisible) {
      return {
        ok: false,
        message: {
          de: `Nicht alle Kacheln sind sauber durch ${d} teilbar — räume erst andere Zahlen weg oder multipliziere die Klammer aus!`,
          en: `Not every tile divides evenly by ${d} — clear other terms or expand the bracket first!`,
        },
      };
    }

    pushHistory(state, `| : ${d}`);
    const wrapDiv = (side: EqTile[]): EqTile[] =>
      side.map((t) => {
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
          innerVal: t.kind === 'const' ? t.value : 0,
          divisor: d,
        };
      });

    state.left = wrapDiv(state.left);
    state.right = wrapDiv(state.right);
    return {
      ok: true,
      outcome: 'applied',
      message: {
        de: `Beide Seiten durch ${d} geteilt — klicke die Kacheln an, um sie zu vereinfachen!`,
        en: `Divided both sides by ${d} — click each tile to simplify it!`,
      },
    };
  }

  // Multiply both sides by rawVal (great for flipping −x = −4 via · (−1)!)
  const m = rawVal;
  pushHistory(state, `| · ${m}`);
  const mulSide = (side: EqTile[]): EqTile[] =>
    side.map((t) => {
      if (t.kind === 'x') return { ...t, id: makeId(), coeff: t.coeff * m };
      if (t.kind === 'const') return { ...t, id: makeId(), value: t.value * m };
      if (t.kind === 'bracket') return { ...t, id: makeId(), mult: t.mult * m };
      return t;
    });
  state.left = mulSide(state.left);
  state.right = mulSide(state.right);
  return {
    ok: true,
    outcome: 'applied',
    message: {
      de: `Beide Seiten mit ${m} multipliziert!`,
      en: `Multiplied both sides by ${m}!`,
    },
  };
}

/**
 * Single-click action on a bracket tile (expands it!) or division tile (simplifies it!).
 */
export function clickSingleTile(
  state: EquationState,
  side: EqSide,
  tileId: string,
): StepActionResult {
  const list = state[side];
  const idx = list.findIndex((t) => t.id === tileId);
  if (idx < 0) return { ok: false };
  const tile = list[idx];

  if (tile.kind === 'bracket') {
    pushHistory(state, 'expand');
    const replacement: EqTile[] = [];
    if (tile.mult * tile.xCoeff !== 0) {
      replacement.push({ id: makeId(), kind: 'x', coeff: tile.mult * tile.xCoeff });
    }
    if (tile.mult * tile.constVal !== 0) {
      replacement.push({ id: makeId(), kind: 'const', value: tile.mult * tile.constVal });
    }
    if (replacement.length === 0) {
      replacement.push({ id: makeId(), kind: 'const', value: 0 });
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

  if (tile.kind === 'div') {
    pushHistory(state, 'simplify-div');
    const res = tile.innerVal / tile.divisor;
    const replacement: EqTile =
      tile.innerKind === 'x'
        ? { id: makeId(), kind: 'x', coeff: res }
        : { id: makeId(), kind: 'const', value: res };
    state[side] = [...list.slice(0, idx), replacement, ...list.slice(idx + 1)];
    return {
      ok: true,
      outcome: 'simplified',
      message: {
        de: 'Division vereinfacht!',
        en: 'Simplified the division!',
      },
    };
  }

  if (tile.kind === 'div-bracket') {
    pushHistory(state, 'simplify-div-bracket');
    const newMult = tile.mult / tile.divisor;
    const replacement: EqTile[] = [];
    if (newMult === 1) {
      // 1·(x + 5) cleanly opens into x and +5!
      if (tile.xCoeff !== 0) replacement.push({ id: makeId(), kind: 'x', coeff: tile.xCoeff });
      if (tile.constVal !== 0 || replacement.length === 0) {
        replacement.push({ id: makeId(), kind: 'const', value: tile.constVal });
      }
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
      message:
        newMult === 1
          ? {
              de: 'Stark! Faktor gekürzt — die Klammer fällt direkt weg!',
              en: 'Clever! Outer factor cancelled — the brackets disappear!',
            }
          : {
              de: 'Faktor vor der Klammer sauber gekürzt!',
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
    if (out.length === 0) out.push({ id: makeId(), kind: 'const', value: 0 });
    return out;
  };

  // Two constant tiles
  if (a.kind === 'const' && b.kind === 'const') {
    pushHistory(state, 'combine-const');
    const sum = a.value + b.value;
    if (sum === 0) {
      state[side] = buildWithout(null);
      return {
        ok: true,
        outcome: 'cancelled',
        message: {
          de: '✨ Weggekürzt! Die beiden Zahlen heben sich genau zu 0 auf!',
          en: '✨ Cancelled out! The two opposite numbers vanish to 0!',
        },
      };
    }
    state[side] = buildWithout({ id: makeId(), kind: 'const', value: sum });
    return {
      ok: true,
      outcome: 'combined',
      message: {
        de: `Zusammengefasst zu ${sum}!`,
        en: `Combined into ${sum}!`,
      },
    };
  }

  // Two x-term tiles
  if (a.kind === 'x' && b.kind === 'x') {
    pushHistory(state, 'combine-x');
    const sum = a.coeff + b.coeff;
    if (sum === 0) {
      state[side] = buildWithout(null);
      return {
        ok: true,
        outcome: 'cancelled',
        message: {
          de: '✨ Weggekürzt! Die beiden x-Terme heben sich genau zu 0 auf!',
          en: '✨ Cancelled out! The opposite x-terms vanish to 0!',
        },
      };
    }
    state[side] = buildWithout({ id: makeId(), kind: 'x', coeff: sum });
    return {
      ok: true,
      outcome: 'combined',
      message: {
        de: `x-Terme gebündelt zu ${sum === 1 ? 'x' : sum === -1 ? '−x' : `${sum}x`}!`,
        en: `Combined x-terms into ${sum === 1 ? 'x' : sum === -1 ? '−x' : `${sum}x`}!`,
      },
    };
  }

  // Combining 0 with an x-term removes the 0 cleanly!
  if (a.kind === 'const' && a.value === 0 && b.kind === 'x') {
    pushHistory(state, 'drop-zero');
    state[side] = buildWithout({ ...b, id: makeId() });
    return { ok: true, outcome: 'cancelled' };
  }
  if (b.kind === 'const' && b.value === 0 && a.kind === 'x') {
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
 * Builds the mental-math resolution challenge when a student clicks a bracket or division tile,
 * requiring them to enter the computed result (e.g. 3(x + 5) -> 3x + 15, or 8 : 2 -> 4).
 */
export function getSingleTileChallenge(
  state: EquationState,
  side: EqSide,
  tileId: string,
): { ok: true; challenge: TileResolutionChallenge } | { ok: false } {
  const tile = state[side].find((t) => t.id === tileId);
  if (!tile) return { ok: false };

  if (tile.kind === 'div') {
    const expectedVal = tile.innerVal / tile.divisor;
    return {
      ok: true,
      challenge: {
        kind: 'div',
        side,
        tileId,
        termKind: tile.innerKind,
        promptExpr: formatTile(tile, true),
        expectedVal,
      },
    };
  }

  if (tile.kind === 'div-bracket') {
    const expectedVal = tile.mult / tile.divisor;
    const innerParts: string[] = [];
    if (tile.xCoeff !== 0) {
      innerParts.push(
        tile.xCoeff === 1 ? 'x' : tile.xCoeff === -1 ? '−x' : `${tile.xCoeff}x`,
      );
    }
    if (tile.constVal !== 0) {
      innerParts.push(
        tile.constVal > 0
          ? innerParts.length > 0
            ? `+ ${tile.constVal}`
            : `${tile.constVal}`
          : `− ${Math.abs(tile.constVal)}`,
      );
    }
    return {
      ok: true,
      challenge: {
        kind: 'div',
        side,
        tileId,
        termKind: 'const',
        promptExpr: formatTile(tile, true),
        expectedVal,
        bracketSuffix: `· (${innerParts.join(' ')})`,
      },
    };
  }

  if (tile.kind === 'bracket') {
    const expectedX = tile.mult * tile.xCoeff;
    const expectedConst = tile.mult * tile.constVal;
    return {
      ok: true,
      challenge: {
        kind: 'bracket',
        side,
        tileId,
        promptExpr: formatTile(tile, true),
        needsX: expectedX !== 0,
        needsConst: expectedConst !== 0 || expectedX === 0,
        expectedX,
        expectedConst,
      },
    };
  }

  return { ok: false };
}

/**
 * Builds the mental-math resolution challenge when a student clicks two tiles on the same side
 * (e.g. +3 and -3 -> enter 0 to cancel; 11 and -3 -> enter 8; 5x and -2x -> enter 3 for 3x).
 */
export function getCombineChallenge(
  state: EquationState,
  side: EqSide,
  idA: string,
  idB: string,
):
  | { ok: true; challenge: TileResolutionChallenge }
  | { ok: true; autoDropZero: true }
  | { ok: false; message?: BiText } {
  if (idA === idB) return { ok: false };
  const list = state[side];
  const a = list.find((t) => t.id === idA);
  const b = list.find((t) => t.id === idB);
  if (!a || !b) return { ok: false };

  if (a.kind === 'const' && b.kind === 'const') {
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
        expectedVal: a.value + b.value,
      },
    };
  }

  if (a.kind === 'x' && b.kind === 'x') {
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
        expectedVal: a.coeff + b.coeff,
      },
    };
  }

  // Dropping a trivial +0 next to an x-term doesn't need extra arithmetic entry
  if (
    (a.kind === 'const' && a.value === 0 && b.kind === 'x') ||
    (b.kind === 'const' && b.value === 0 && a.kind === 'x')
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
 * Validates the student's entered numeric result(s) for a tile resolution challenge
 * and ONLY mutates the equation state when the calculation is exact!
 */
export function verifyAndResolveChallenge(
  state: EquationState,
  challenge: TileResolutionChallenge,
  input: TileResolutionInput,
): StepActionResult {
  if (challenge.kind === 'combine') {
    if (typeof input.val !== 'number' || !Number.isFinite(input.val)) {
      return {
        ok: false,
        message: {
          de: 'Gib das Ergebnis ein (0, wenn sie sich wegkürzen)!',
          en: 'Enter the result (0 if they cancel out)!',
        },
      };
    }
    if (input.val !== challenge.expectedVal) {
      return {
        ok: false,
        message:
          challenge.expectedVal === 0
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
    return combineTwoTiles(state, challenge.side, challenge.idA, challenge.idB);
  }

  if (challenge.kind === 'div') {
    if (typeof input.val !== 'number' || !Number.isFinite(input.val)) {
      return {
        ok: false,
        message: {
          de: 'Gib das Ergebnis der Division ein!',
          en: 'Enter the division result!',
        },
      };
    }
    if (input.val !== challenge.expectedVal) {
      return {
        ok: false,
        message: {
          de: `Rechne die Division nochmal nach: ${challenge.promptExpr}!`,
          en: `Double-check that division: ${challenge.promptExpr}!`,
        },
      };
    }
    return clickSingleTile(state, challenge.side, challenge.tileId);
  }

  // Bracket expansion check!
  if (challenge.needsX) {
    if (typeof input.xCoeff !== 'number' || !Number.isFinite(input.xCoeff)) {
      return {
        ok: false,
        message: {
          de: 'Gib erst ein, wie viele x beim Ausmultiplizieren entstehen!',
          en: 'Enter how many x-terms you get when expanding!',
        },
      };
    }
  }
  if (challenge.needsConst) {
    if (typeof input.constVal !== 'number' || !Number.isFinite(input.constVal)) {
      return {
        ok: false,
        message: {
          de: 'Gib auch die ausmultiplizierte Zahl ein (z.B. 3 · 5 = 15)!',
          en: 'Also enter the expanded number part (e.g. 3 × 5 = 15)!',
        },
      };
    }
  }

  const xOk = !challenge.needsX || input.xCoeff === challenge.expectedX;
  const cOk = !challenge.needsConst || input.constVal === challenge.expectedConst;
  if (!xOk || !cOk) {
    return {
      ok: false,
      message: !xOk && cOk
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

  return clickSingleTile(state, challenge.side, challenge.tileId);
}

/** True when x is cleanly isolated (x = targetX OR targetX = x)! */
export function isEquationSolved(state: EquationState): boolean {
  const isCleanX = (side: readonly EqTile[]) =>
    side.length === 1 && side[0].kind === 'x' && side[0].coeff === 1;
  const isCleanTarget = (side: readonly EqTile[]) =>
    side.length === 1 && side[0].kind === 'const' && side[0].value === state.targetX;

  return (
    (isCleanX(state.left) && isCleanTarget(state.right)) ||
    (isCleanX(state.right) && isCleanTarget(state.left))
  );
}

/** Smart context-aware hint guiding the student on the exact next logical step! */
export function getEquationStepHint(state: EquationState): BiText {
  const all = [...state.left, ...state.right];
  if (all.some((t) => t.kind === 'bracket')) {
    return {
      de: 'Klicke zuerst auf die Klammer-Kachel, um sie auszumultiplizieren!',
      en: 'Click the bracket tile first to expand it!',
    };
  }
  if (all.some((t) => t.kind === 'div' || t.kind === 'div-bracket')) {
    return {
      de: 'Klicke auf die Geteilt-Kacheln, um die Divisionen auszurechnen!',
      en: 'Click the division tiles to simplify them!',
    };
  }

  // Check if any side has combinable/cancellable pairs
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

  const leftX = state.left.find((t): t is Extract<EqTile, { kind: 'x' }> => t.kind === 'x');
  const rightX = state.right.find((t): t is Extract<EqTile, { kind: 'x' }> => t.kind === 'x');

  if (leftX && rightX) {
    const smaller = Math.abs(leftX.coeff) <= Math.abs(rightX.coeff) ? leftX.coeff : rightX.coeff;
    const op = smaller > 0 ? `− ${smaller}x` : `+ ${Math.abs(smaller)}x`;
    return {
      de: `Auf beiden Seiten gibt es x! Wende „${op}“ auf beiden Seiten an, damit x nur noch auf einer Seite steht.`,
      en: `There is x on both sides! Apply “${op}” to both sides so x is only on one side.`,
    };
  }

  const xSide = leftX ? state.left : state.right;
  const xTile = leftX ?? rightX;
  const cOnXSide = xSide.find(
    (t): t is Extract<EqTile, { kind: 'const' }> => t.kind === 'const' && t.value !== 0,
  );
  if (cOnXSide) {
    const undo = cOnXSide.value > 0 ? `− ${cOnXSide.value}` : `+ ${Math.abs(cOnXSide.value)}`;
    return {
      de: `Ziel: x allein lassen! Wende „${undo}“ auf beiden Seiten an, um die Zahl neben x wegzubekommen.`,
      en: `Goal: isolate x! Apply “${undo}” to both sides to cancel the number next to x.`,
    };
  }

  if (xTile && xTile.coeff !== 1) {
    return {
      de: `Fast geschafft! Teile beide Seiten durch ${xTile.coeff} (: ${xTile.coeff}), damit 1x allein steht!`,
      en: `Almost there! Divide both sides by ${xTile.coeff} (: ${xTile.coeff}) to isolate x!`,
    };
  }

  return {
    de: 'Halte die Waage im Gleichgewicht, bis x allein auf einer Seite steht!',
    en: 'Keep the scale balanced until x stands alone on one side!',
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

  // Evaluate cleanly at x = 0 and x = 1 using a safe recursive-descent evaluator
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
  // Must be linear (no x^2!)
  if (Math.abs(y2 - y1 - (y1 - y0)) > 1e-6) return null;

  const intercept = Math.round(y0 * 1000) / 1000;
  const slope = Math.round((y1 - y0) * 1000) / 1000;

  // Split top-level additive chunks (outside parentheses) so user's written terms become clickable tiles!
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
    // Check simple bracket pattern like 2*(x+3) or 2(x+2x)
    const brMatch = chunk.match(/^([+-]?\d+)?\*?\((.+)\)$/);
    if (brMatch) {
      const mult = brMatch[1] === undefined || brMatch[1] === '+' ? 1 : brMatch[1] === '-' ? -1 : Number(brMatch[1]);
      const inner = parseLinearSideToTiles(brMatch[2]);
      if (inner && Number.isInteger(mult) && Number.isInteger(inner.slope) && Number.isInteger(inner.intercept)) {
        tiles.push({
          id: makeId(),
          kind: 'bracket',
          mult,
          xCoeff: inner.slope,
          constVal: inner.intercept,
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
    if (slope !== 0) tiles.push({ id: makeId(), kind: 'x', coeff: slope });
    if (intercept !== 0 || tiles.length === 0) tiles.push({ id: makeId(), kind: 'const', value: intercept });
  }

  return { tiles, slope, intercept };
}

function parseLinearSideToTilesSimple(chunk: string): EqTile[] | null {
  const mX = chunk.match(/^([+-]?\d*)\*?x$/);
  if (mX) {
    const rawC = mX[1];
    const coeff = rawC === '' || rawC === '+' ? 1 : rawC === '-' ? -1 : Number(rawC);
    if (Number.isFinite(coeff)) return [{ id: makeId(), kind: 'x', coeff }];
  }
  const mC = chunk.match(/^[+-]?\d+$/);
  if (mC) {
    return [{ id: makeId(), kind: 'const', value: Number(chunk) }];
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

  // Ensure tiles evaluate accurately to the parsed linear function; fallback to clean canonical tiles if complex
  const evalTiles = (tiles: EqTile[]): { slope: number; intercept: number } => {
    let slope = 0;
    let intercept = 0;
    for (const t of tiles) {
      if (t.kind === 'x') slope += t.coeff;
      else if (t.kind === 'const') intercept += t.value;
      else if (t.kind === 'bracket') {
        slope += t.mult * t.xCoeff;
        intercept += t.mult * t.constVal;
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
          ...(leftParsed.slope !== 0 ? [{ id: makeId(), kind: 'x' as const, coeff: leftParsed.slope }] : []),
          ...(leftParsed.intercept !== 0 || leftParsed.slope === 0
            ? [{ id: makeId(), kind: 'const' as const, value: leftParsed.intercept }]
            : []),
        ];
  const useRight =
    Math.abs(rt.slope - rightParsed.slope) < 1e-5 && Math.abs(rt.intercept - rightParsed.intercept) < 1e-5
      ? rightParsed.tiles
      : [
          ...(rightParsed.slope !== 0 ? [{ id: makeId(), kind: 'x' as const, coeff: rightParsed.slope }] : []),
          ...(rightParsed.intercept !== 0 || rightParsed.slope === 0
            ? [{ id: makeId(), kind: 'const' as const, value: rightParsed.intercept }]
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
