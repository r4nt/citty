import type { BiText } from '../i18n/strings';

// ============================================================
// 1. Written Division Engine (Bavarian Schriftliches Dividieren)
// ============================================================

export type WrittenDivPhase = 'divide' | 'multiply' | 'subtract' | 'bringdown' | 'done';

export interface WrittenDivRow {
  /** 0-based column index into `digits` where the ones digit of this row aligns */
  endCol: number;
  /** The current working chunk being divided (e.g. 36, 8, 14, 24) */
  workingValue: number;
  /** Entered quotient digit (0..9) */
  qDigit?: number;
  /** Entered back-multiplication product (qDigit * divisor) */
  product?: number;
  /** Entered subtraction remainder (workingValue - product) */
  remainder?: number;
  /** Next digit pulled down beside the remainder (if any) */
  broughtDownDigit?: number;
}

export interface WrittenDivState {
  dividend: number;
  divisor: number;
  quotient: number;
  expectedRemainder: number;
  digits: readonly number[];
  /** Number of starting digits grouped for the first step (1 or 2) */
  initialGroupLen: number;
  /** Index of the next unused digit in `digits` */
  nextDigitIdx: number;
  quotientDigits: number[];
  rows: WrittenDivRow[];
  phase: WrittenDivPhase;
}

export interface WrittenStepResult {
  ok: boolean;
  message?: BiText;
}

export function createWrittenDivState(dividend: number, divisor: number): WrittenDivState {
  const digits = String(dividend).split('').map(Number);
  let initialGroupLen = 1;
  let chunk = digits[0];
  while (chunk < divisor && initialGroupLen < digits.length) {
    chunk = chunk * 10 + digits[initialGroupLen];
    initialGroupLen += 1;
  }

  return {
    dividend,
    divisor,
    quotient: Math.floor(dividend / divisor),
    expectedRemainder: dividend % divisor,
    digits,
    initialGroupLen,
    nextDigitIdx: initialGroupLen,
    quotientDigits: [],
    rows: [
      {
        endCol: initialGroupLen - 1,
        workingValue: chunk,
      },
    ],
    phase: 'divide',
  };
}

export function getWrittenDivPrompt(state: WrittenDivState): BiText {
  const row = state.rows[state.rows.length - 1];
  if (state.phase === 'divide') {
    return {
      de: `Wie oft passt ${state.divisor} in ${row.workingValue}?`,
      en: `How many times does ${state.divisor} fit into ${row.workingValue}?`,
    };
  }
  if (state.phase === 'multiply') {
    return {
      de: `Rückrechnung: ${row.qDigit} · ${state.divisor} = ?`,
      en: `Multiply back: ${row.qDigit} × ${state.divisor} = ?`,
    };
  }
  if (state.phase === 'subtract') {
    return {
      de: `Rest berechnen: ${row.workingValue} − ${row.product} = ?`,
      en: `Subtract to find remainder: ${row.workingValue} − ${row.product} = ?`,
    };
  }
  if (state.phase === 'bringdown') {
    const nextD = state.digits[state.nextDigitIdx];
    return {
      de: `Tippe auf die nächste Ziffer (${nextD}) oben, um sie herunterzuholen!`,
      en: `Tap the next digit (${nextD}) above to bring it down!`,
    };
  }
  if (state.expectedRemainder > 0) {
    return {
      de: `✨ Fertig! ${state.dividend} : ${state.divisor} = ${state.quotient} Rest ${state.expectedRemainder} — prüfe kurz & tippe auf Bestätigen!`,
      en: `✨ Done! ${state.dividend} ÷ ${state.divisor} = ${state.quotient} R ${state.expectedRemainder} — double-check & tap Confirm!`,
    };
  }
  return {
    de: `✨ Fertig! ${state.dividend} : ${state.divisor} = ${state.quotient} — prüfe kurz & tippe auf Bestätigen!`,
    en: `✨ Done! ${state.dividend} ÷ ${state.divisor} = ${state.quotient} — double-check & tap Confirm!`,
  };
}

export function submitWrittenDivInput(state: WrittenDivState, value: number): WrittenStepResult {
  if (!Number.isInteger(value) || value < 0) {
    return {
      ok: false,
      message: { de: 'Gib eine gültige Zahl ein!', en: 'Enter a valid whole number!' },
    };
  }
  const row = state.rows[state.rows.length - 1];

  if (state.phase === 'divide') {
    const expectedQ = Math.floor(row.workingValue / state.divisor);
    if (value > 9) {
      return {
        ok: false,
        message: {
          de: 'Gib eine einzelne Ziffer (0–9) fürs Ergebnis ein!',
          en: 'Enter a single digit (0–9) for the quotient!',
        },
      };
    }
    if (value !== expectedQ) {
      if (value * state.divisor > row.workingValue) {
        return {
          ok: false,
          message:
            expectedQ === 0
              ? {
                  de: `${value} · ${state.divisor} = ${value * state.divisor} ist größer als ${row.workingValue}! Wie oft passt ${state.divisor} in ${row.workingValue}? Genau 0-mal!`,
                  en: `${value} × ${state.divisor} = ${value * state.divisor} is bigger than ${row.workingValue}! It fits 0 times!`,
                }
              : {
                  de: `${value} · ${state.divisor} = ${value * state.divisor} ist größer als ${row.workingValue} — probiere kleiner!`,
                  en: `${value} × ${state.divisor} = ${value * state.divisor} is bigger than ${row.workingValue} — try smaller!`,
                },
        };
      }
      return {
        ok: false,
        message: {
          de: `Da passt die ${state.divisor} noch öfter in ${row.workingValue} hinein — probiere größer!`,
          en: `${state.divisor} fits into ${row.workingValue} more times — try bigger!`,
        },
      };
    }
    row.qDigit = value;
    state.quotientDigits.push(value);
    state.phase = 'multiply';
    return {
      ok: true,
      message: {
        de: `Richtig! Jetzt Rückrechnung: ${value} · ${state.divisor} = ?`,
        en: `Right! Now multiply back: ${value} × ${state.divisor} = ?`,
      },
    };
  }

  if (state.phase === 'multiply') {
    const expectedP = (row.qDigit ?? 0) * state.divisor;
    if (value !== expectedP) {
      return {
        ok: false,
        message: {
          de: `Rechne nochmal: ${row.qDigit} · ${state.divisor}!`,
          en: `Check again: ${row.qDigit} × ${state.divisor}!`,
        },
      };
    }
    row.product = value;
    state.phase = 'subtract';
    return {
      ok: true,
      message: {
        de: `Stimmt! Ziehe jetzt ab: ${row.workingValue} − ${value}!`,
        en: `Correct! Now subtract: ${row.workingValue} − ${value}!`,
      },
    };
  }

  if (state.phase === 'subtract') {
    const expectedR = row.workingValue - (row.product ?? 0);
    if (value !== expectedR) {
      return {
        ok: false,
        message: {
          de: `Rechne nochmal: ${row.workingValue} − ${row.product}!`,
          en: `Double-check: ${row.workingValue} − ${row.product}!`,
        },
      };
    }
    row.remainder = value;
    if (state.nextDigitIdx < state.digits.length) {
      state.phase = 'bringdown';
      return {
        ok: true,
        message: {
          de: `Rest ${value}! Tippe auf die nächste Ziffer oben (${state.digits[state.nextDigitIdx]}), um sie herunterzuholen!`,
          en: `Remainder ${value}! Tap the next digit above (${state.digits[state.nextDigitIdx]}) to bring it down!`,
        },
      };
    }
    state.phase = 'done';
    return {
      ok: true,
      message:
        value > 0
          ? {
              de: `✨ Rest ${value} (kleiner als ${state.divisor}) — Division vollständig gelöst!`,
              en: `✨ Remainder ${value} (less than ${state.divisor}) — division complete!`,
            }
          : {
              de: `✨ Rest 0 — Division vollständig gelöst!`,
              en: `✨ Remainder 0 — division complete!`,
            },
    };
  }

  return { ok: false };
}

export function triggerBringDown(state: WrittenDivState): WrittenStepResult {
  if (state.phase !== 'bringdown' || state.nextDigitIdx >= state.digits.length) {
    return { ok: false };
  }
  const prevRow = state.rows[state.rows.length - 1];
  const nextD = state.digits[state.nextDigitIdx];
  prevRow.broughtDownDigit = nextD;

  const newWorking = (prevRow.remainder ?? 0) * 10 + nextD;
  state.rows.push({
    endCol: state.nextDigitIdx,
    workingValue: newWorking,
  });
  state.nextDigitIdx += 1;
  state.phase = 'divide';

  return {
    ok: true,
    message: {
      de: `Die ${nextD} kommt herunter → neue Zahl ${newWorking}! Wie oft passt ${state.divisor} in ${newWorking}?`,
      en: `Brought down ${nextD} → new chunk ${newWorking}! How many times does ${state.divisor} fit into ${newWorking}?`,
    },
  };
}

export function isWrittenDivComplete(state: WrittenDivState): boolean {
  return state.phase === 'done';
}

// ============================================================
// 2. Written Multiplication Engine (Bavarian Schriftliches Multiplizieren)
// ============================================================

export type WrittenMultPhase = 'partial' | 'add' | 'done';

export interface WrittenMultState {
  a: number;
  b: number;
  product: number;
  aDigits: readonly number[];
  bDigits: readonly number[];
  totalCols: number;
  /** Partial product rows (one per digit of `b`, left-to-right Bavarian order: tens first, then ones) */
  partialRows: (number | null)[][];
  /** Which cells in each partialRow are pre-filled trailing shift zeros */
  shiftZeroMask: boolean[][];
  /** Final sum row (length = totalCols) */
  sumRow: (number | null)[];
  /** Current carry badges per column during addition (for visual clarity) */
  addCarries: (number | null)[];
  /** Active phase */
  phase: WrittenMultPhase;
  /** Active row index into bDigits (0 = tens, 1 = ones, ...) when phase === 'partial' */
  bRowIdx: number;
  /** Active digit index into aDigits (right-to-left: aDigits.length - 1 down to 0) */
  aDigitIdx: number;
  /** Active column index during phase === 'add' (right-to-left: totalCols - 1 down to 0) */
  addCol: number;
  /** Current running carry (0..9) */
  carry: number;
}

export function createWrittenMultState(a: number, b: number): WrittenMultState {
  const product = a * b;
  const aDigits = String(a).split('').map(Number);
  const bDigits = String(b).split('').map(Number);
  const totalCols = String(product).length;

  const partialRows: (number | null)[][] = [];
  const shiftZeroMask: boolean[][] = [];

  for (let r = 0; r < bDigits.length; r++) {
    const shift = bDigits.length - 1 - r;
    const row = Array<number | null>(totalCols).fill(null);
    const mask = Array<boolean>(totalCols).fill(false);
    // Pre-fill trailing shift zeros (e.g. tens row ends in 0)
    for (let s = 0; s < shift; s++) {
      const col = totalCols - 1 - s;
      row[col] = 0;
      mask[col] = true;
    }
    partialRows.push(row);
    shiftZeroMask.push(mask);
  }

  return {
    a,
    b,
    product,
    aDigits,
    bDigits,
    totalCols,
    partialRows,
    shiftZeroMask,
    sumRow: Array<number | null>(totalCols).fill(null),
    addCarries: Array<number | null>(totalCols).fill(null),
    phase: 'partial',
    bRowIdx: 0,
    aDigitIdx: aDigits.length - 1,
    addCol: totalCols - 1,
    carry: 0,
  };
}

/** Returns the active grid column index being filled in the current step. */
export function getWrittenMultActiveCol(state: WrittenMultState): number {
  if (state.phase === 'partial') {
    const shift = state.bDigits.length - 1 - state.bRowIdx;
    const fromRight = state.aDigits.length - 1 - state.aDigitIdx;
    return state.totalCols - 1 - shift - fromRight;
  }
  return state.addCol;
}

export function getWrittenMultPrompt(state: WrittenMultState): BiText {
  if (state.phase === 'partial') {
    const bD = state.bDigits[state.bRowIdx];
    const aD = state.aDigits[state.aDigitIdx];
    if (state.carry > 0) {
      return {
        de: `Teilprodukt: ${bD} · ${aD} + ${state.carry} (Übertrag) = ?`,
        en: `Partial product: ${bD} × ${aD} + ${state.carry} (carry) = ?`,
      };
    }
    return {
      de: `Teilprodukt: ${bD} · ${aD} = ?`,
      en: `Partial product: ${bD} × ${aD} = ?`,
    };
  }
  if (state.phase === 'add') {
    const colDigits = state.partialRows
      .map((r) => r[state.addCol])
      .filter((v): v is number => v !== null);
    const terms = [...colDigits, ...(state.carry > 0 ? [state.carry] : [])];
    const expr = terms.length > 0 ? terms.join(' + ') : '0';
    return {
      de:
        state.carry > 0
          ? `Spalte addieren (mit Übertrag ${state.carry}): ${expr} = ?`
          : `Spalte addieren: ${expr} = ?`,
      en:
        state.carry > 0
          ? `Add column (with carry ${state.carry}): ${expr} = ?`
          : `Add column: ${expr} = ?`,
    };
  }
  return {
    de: `✨ Fertig! ${state.a} · ${state.b} = ${state.product} — prüfe kurz & tippe auf Bestätigen!`,
    en: `✨ Done! ${state.a} × ${state.b} = ${state.product} — double-check & tap Confirm!`,
  };
}

export function submitWrittenMultInput(state: WrittenMultState, value: number): WrittenStepResult {
  if (!Number.isInteger(value) || value < 0) {
    return {
      ok: false,
      message: { de: 'Gib eine gültige ganze Zahl ein!', en: 'Enter a valid whole number!' },
    };
  }

  if (state.phase === 'partial') {
    const bD = state.bDigits[state.bRowIdx];
    const aD = state.aDigits[state.aDigitIdx];
    const expected = bD * aD + state.carry;
    if (value !== expected) {
      return {
        ok: false,
        message:
          state.carry > 0
            ? {
                de: `Vergiss den Übertrag +${state.carry} nicht: ${bD} · ${aD} = ${bD * aD}, plus ${state.carry} = ?`,
                en: `Don’t forget the carry +${state.carry}: ${bD} × ${aD} = ${bD * aD}, plus ${state.carry} = ?`,
              }
            : {
                de: `Rechne nochmal: ${bD} · ${aD}!`,
                en: `Double-check: ${bD} × ${aD}!`,
              },
      };
    }

    const col = getWrittenMultActiveCol(state);
    const row = state.partialRows[state.bRowIdx];

    if (state.aDigitIdx > 0) {
      const ones = expected % 10;
      const nextCarry = Math.floor(expected / 10);
      row[col] = ones;
      state.carry = nextCarry;
      state.aDigitIdx -= 1;
      return {
        ok: true,
        message:
          nextCarry > 0
            ? {
                de: `${expected} → ${ones} an, ${nextCarry} gemerkt!`,
                en: `${expected} → write ${ones}, carry ${nextCarry}!`,
              }
            : { de: `Sauber! ${ones} eingetragen.`, en: `Nice! Wrote ${ones}.` },
      };
    }

    // Leftmost digit of `a` for this row: write both ones & tens (if >= 10)!
    row[col] = expected % 10;
    if (expected >= 10 && col - 1 >= 0) {
      row[col - 1] = Math.floor(expected / 10);
    }
    state.carry = 0;

    if (state.bRowIdx + 1 < state.bDigits.length) {
      state.bRowIdx += 1;
      state.aDigitIdx = state.aDigits.length - 1;
      return {
        ok: true,
        message: {
          de: `Erstes Teilprodukt fertig! Jetzt die nächste Ziffer (${state.bDigits[state.bRowIdx]}) multiplizieren!`,
          en: `First partial product complete! Now multiply by the next digit (${state.bDigits[state.bRowIdx]})!`,
        },
      };
    }

    // All partial rows complete -> move to written column addition!
    state.phase = 'add';
    state.addCol = state.totalCols - 1;
    state.carry = 0;
    return {
      ok: true,
      message: {
        de: 'Alle Teilprodukte fertig! Jetzt Spalte für Spalte von rechts nach links addieren!',
        en: 'All partial products done! Now add column by column from right to left!',
      },
    };
  }

  if (state.phase === 'add') {
    let colSum = state.carry;
    for (const r of state.partialRows) {
      const cell = r[state.addCol];
      if (cell !== null) colSum += cell;
    }
    if (value !== colSum) {
      return {
        ok: false,
        message:
          state.carry > 0
            ? {
                de: `Rechne die Spalte nochmal nach — denk an den Übertrag +${state.carry}!`,
                en: `Add this column again — remember the carry +${state.carry}!`,
              }
            : {
                de: 'Addiere die Ziffern in der markierten Spalte nochmal genau!',
                en: 'Double-check the sum of the highlighted column!',
              },
      };
    }

    const ones = colSum % 10;
    const nextCarry = Math.floor(colSum / 10);
    state.sumRow[state.addCol] = ones;

    if (state.addCol > 0) {
      state.carry = nextCarry;
      state.addCarries[state.addCol - 1] = nextCarry > 0 ? nextCarry : null;
      state.addCol -= 1;
      return {
        ok: true,
        message:
          nextCarry > 0
            ? {
                de: `${colSum} → ${ones} an, Übertrag ${nextCarry}!`,
                en: `${colSum} → write ${ones}, carry ${nextCarry}!`,
              }
            : { de: `Stimmt! ${ones} eingetragen.`, en: `Right! Wrote ${ones}.` },
      };
    }

    state.carry = 0;
    state.phase = 'done';
    return {
      ok: true,
      message: {
        de: `✨ Schriftliche Multiplikation fertig: ${state.product}!`,
        en: `✨ Written multiplication complete: ${state.product}!`,
      },
    };
  }

  return { ok: false };
}

export function isWrittenMultComplete(state: WrittenMultState): boolean {
  return state.phase === 'done';
}
