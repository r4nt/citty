import { Lang, pick, UI_STRINGS } from '../i18n/strings';
import type { ExpectedAnswer } from '../math/types';
import type { StructuredUserAnswer } from '../math/validator';
import { createEquationSolverWidget, type EquationSolveMode } from './equationSolver';
import { createTermSimplifierWidget } from './termSimplifier';
import { createWrittenDivWidget, createWrittenMultWidget } from './writtenCalcWidget';

export interface StructuredInputOptions {
  onEquationModeChange?: (mode: EquationSolveMode) => void;
  onHintUsed?: () => void;
}

export interface StructuredInputWidget {
  element: HTMLElement;
  getAnswer: () => StructuredUserAnswer;
  clear: () => void;
  focus: () => void;
  dispose: () => void;
}

/**
 * High-quality structured math input widget (NO multiple choice!)
 * Works seamlessly on both physical keyboard and touchscreens.
 */
export function createStructuredMathInput(
  expected: ExpectedAnswer,
  lang: Lang,
  onSubmit: (answer: StructuredUserAnswer) => void,
  options?: StructuredInputOptions,
): StructuredInputWidget {
  if (expected.kind === 'equation' && expected.equationSpec) {
    return createEquationSolverWidget(expected.equationSpec, lang, onSubmit, {
      onSolveModeChange: options?.onEquationModeChange,
      onHintUsed: options?.onHintUsed,
    });
  }
  if (expected.kind === 'term' && expected.termTiles && expected.termTiles.length > 0) {
    return createTermSimplifierWidget(expected.termTiles, lang, onSubmit, {
      onHintUsed: options?.onHintUsed,
    });
  }
  if (expected.kind === 'written-div' && expected.writtenDivSpec) {
    return createWrittenDivWidget(expected.writtenDivSpec, lang, onSubmit);
  }
  if (expected.kind === 'written-mult' && expected.writtenMultSpec) {
    return createWrittenMultWidget(expected.writtenMultSpec, lang, onSubmit);
  }

  const root = document.createElement('div');
  root.className = 'math-input-widget';

  let textVal = '';
  let numVal = '';
  let denVal = '';
  let quotVal = '';
  let remVal = '';
  let activeSlot: 'main' | 'num' | 'den' | 'quot' | 'rem' =
    expected.kind === 'fraction'
      ? 'num'
      : expected.kind === 'remainder'
        ? 'quot'
        : 'main';

  const decChar = lang === 'de' ? ',' : '.';
  const cleanups: (() => void)[] = [];

  const getAnswer = (): StructuredUserAnswer => {
    if (expected.kind === 'fraction') return { numText: numVal, denText: denVal };
    if (expected.kind === 'remainder') return { quotientText: quotVal, remainderText: remVal };
    return { text: textVal };
  };

  // --- Compare widget (<, =, >) ---
  if (expected.kind === 'compare') {
    const row = document.createElement('div');
    row.className = 'math-compare-row';
    const ops: ('<' | '=' | '>')[] = ['<', '=', '>'];
    for (const op of ops) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'math-compare-btn';
      btn.textContent = op;
      btn.addEventListener('click', () => onSubmit({ compareOp: op }));
      row.appendChild(btn);
    }
    root.appendChild(row);

    const onKey = (e: KeyboardEvent) => {
      if (e.key === '<' || e.key === '=' || e.key === '>') {
        e.preventDefault();
        e.stopPropagation();
        onSubmit({ compareOp: e.key });
      }
    };
    window.addEventListener('keydown', onKey, true);
    cleanups.push(() => window.removeEventListener('keydown', onKey, true));

    return {
      element: root,
      getAnswer,
      clear: () => undefined,
      focus: () => undefined,
      dispose: () => cleanups.forEach((fn) => fn()),
    };
  }

  // --- Structured Display Area ---
  const displayRow = document.createElement('div');
  displayRow.className = 'math-display-row';

  let mainBox: HTMLElement | null = null;
  let numBox: HTMLButtonElement | null = null;
  let denBox: HTMLButtonElement | null = null;
  let quotBox: HTMLButtonElement | null = null;
  let remBox: HTMLButtonElement | null = null;

  const syncDisplay = () => {
    if (mainBox) {
      mainBox.textContent = textVal || '?';
      mainBox.classList.toggle('placeholder', textVal === '');
    }
    if (numBox && denBox) {
      numBox.textContent = numVal || pick(UI_STRINGS.numerator, lang);
      numBox.classList.toggle('placeholder', numVal === '');
      numBox.classList.toggle('active', activeSlot === 'num');
      denBox.textContent = denVal || pick(UI_STRINGS.denominator, lang);
      denBox.classList.toggle('placeholder', denVal === '');
      denBox.classList.toggle('active', activeSlot === 'den');
    }
    if (quotBox && remBox) {
      quotBox.textContent = quotVal || pick(UI_STRINGS.quotient, lang);
      quotBox.classList.toggle('placeholder', quotVal === '');
      quotBox.classList.toggle('active', activeSlot === 'quot');
      remBox.textContent = remVal || pick(UI_STRINGS.remainder, lang);
      remBox.classList.toggle('placeholder', remVal === '');
      remBox.classList.toggle('active', activeSlot === 'rem');
    }
  };

  if (expected.kind === 'fraction') {
    const frac = document.createElement('div');
    frac.className = 'math-fraction-box';

    numBox = document.createElement('button');
    numBox.type = 'button';
    numBox.className = 'math-slot active';
    numBox.addEventListener('click', () => {
      activeSlot = 'num';
      syncDisplay();
    });

    const bar = document.createElement('div');
    bar.className = 'math-fraction-bar';

    denBox = document.createElement('button');
    denBox.type = 'button';
    denBox.className = 'math-slot';
    denBox.addEventListener('click', () => {
      activeSlot = 'den';
      syncDisplay();
    });

    frac.append(numBox, bar, denBox);
    displayRow.appendChild(frac);
  } else if (expected.kind === 'remainder') {
    quotBox = document.createElement('button');
    quotBox.type = 'button';
    quotBox.className = 'math-slot active';
    quotBox.addEventListener('click', () => {
      activeSlot = 'quot';
      syncDisplay();
    });

    const rBadge = document.createElement('span');
    rBadge.className = 'math-prefix';
    rBadge.textContent = 'R';

    remBox = document.createElement('button');
    remBox.type = 'button';
    remBox.className = 'math-slot';
    remBox.addEventListener('click', () => {
      activeSlot = 'rem';
      syncDisplay();
    });

    displayRow.append(quotBox, rBadge, remBox);
  } else {
    if (expected.prefix) {
      const pre = document.createElement('span');
      pre.className = 'math-prefix';
      pre.textContent = expected.prefix;
      displayRow.appendChild(pre);
    }
    mainBox = document.createElement('div');
    mainBox.className = 'math-slot math-slot-main active';
    displayRow.appendChild(mainBox);
    if (expected.unit) {
      const unit = document.createElement('span');
      unit.className = 'math-unit';
      unit.textContent = expected.unit;
      displayRow.appendChild(unit);
    }
  }
  root.appendChild(displayRow);

  const getSlotStr = (): string => {
    if (activeSlot === 'num') return numVal;
    if (activeSlot === 'den') return denVal;
    if (activeSlot === 'quot') return quotVal;
    if (activeSlot === 'rem') return remVal;
    return textVal;
  };

  const setSlotStr = (val: string): void => {
    if (activeSlot === 'num') numVal = val;
    else if (activeSlot === 'den') denVal = val;
    else if (activeSlot === 'quot') quotVal = val;
    else if (activeSlot === 'rem') remVal = val;
    else textVal = val;
    syncDisplay();
  };

  const pushChar = (ch: string): void => {
    const cur = getSlotStr();
    if (cur.length >= 16) return;
    if (ch === '±') {
      setSlotStr(cur.startsWith('-') ? cur.slice(1) : `-${cur}`);
      return;
    }
    if (ch === ',' || ch === '.') {
      if (cur.includes(',') || cur.includes('.')) return;
      setSlotStr((cur || '0') + decChar);
      return;
    }
    setSlotStr(cur + ch);
  };

  const backspace = (): void => {
    const cur = getSlotStr();
    if (cur.length > 0) {
      setSlotStr(cur.slice(0, -1));
    } else if (activeSlot === 'den') {
      activeSlot = 'num';
      syncDisplay();
    } else if (activeSlot === 'rem') {
      activeSlot = 'quot';
      syncDisplay();
    }
  };

  // --- Touch-Friendly Structured Keypad ---
  const keypad = document.createElement('div');
  keypad.className = expected.kind === 'term' ? 'math-keypad math-keypad-term' : 'math-keypad';

  const addKey = (label: string, onClick: () => void, extraClass = '') => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `math-key ${extraClass}`.trim();
    btn.textContent = label;
    btn.addEventListener('click', onClick);
    keypad.appendChild(btn);
  };

  if (expected.kind === 'term') {
    const rows = [
      ['7', '8', '9', 'x'],
      ['4', '5', '6', '+'],
      ['1', '2', '3', '−'],
      ['0', 'a', 'b', '⌫'],
    ];
    for (const r of rows) {
      for (const k of r) {
        if (k === '⌫') addKey(k, backspace, 'math-key-action');
        else if (k === '−') addKey(k, () => pushChar('-'), 'math-key-op');
        else if (k === '+' || k === 'x' || k === 'a' || k === 'b')
          addKey(k, () => pushChar(k), 'math-key-op');
        else addKey(k, () => pushChar(k));
      }
    }
  } else {
    for (const d of ['7', '8', '9', '4', '5', '6', '1', '2', '3']) {
      addKey(d, () => pushChar(d));
    }
    // Bottom-left special key depending on input kind
    if (expected.kind === 'decimal') {
      addKey(decChar, () => pushChar(decChar), 'math-key-op');
    } else if (expected.kind === 'fraction') {
      addKey('/', () => {
        activeSlot = activeSlot === 'num' ? 'den' : 'num';
        syncDisplay();
      }, 'math-key-op');
    } else if (expected.kind === 'remainder') {
      addKey('R', () => {
        activeSlot = activeSlot === 'quot' ? 'rem' : 'quot';
        syncDisplay();
      }, 'math-key-op');
    } else if (expected.allowNegative) {
      addKey('±', () => pushChar('±'), 'math-key-op');
    } else {
      addKey('C', () => setSlotStr(''), 'math-key-action');
    }
    addKey('0', () => pushChar('0'));
    addKey('⌫', backspace, 'math-key-action');
  }

  root.appendChild(keypad);

  // Big primary Cast button
  const submitBtn = document.createElement('button');
  submitBtn.type = 'button';
  submitBtn.className = 'primary-btn math-submit-btn';
  submitBtn.textContent = pick(UI_STRINGS.castSpell, lang);
  submitBtn.addEventListener('click', () => onSubmit(getAnswer()));
  root.appendChild(submitBtn);

  // Physical keyboard support (captures keys while modal is open so kitty doesn't walk!)
  const onKeyDown = (e: KeyboardEvent) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.key === 'Enter') {
      e.preventDefault();
      e.stopPropagation();
      onSubmit(getAnswer());
      return;
    }
    if (e.key === 'Backspace') {
      e.preventDefault();
      e.stopPropagation();
      backspace();
      return;
    }
    if (e.key >= '0' && e.key <= '9') {
      e.preventDefault();
      e.stopPropagation();
      pushChar(e.key);
      return;
    }
    if ((e.key === ',' || e.key === '.') && expected.kind === 'decimal') {
      e.preventDefault();
      e.stopPropagation();
      pushChar(decChar);
      return;
    }
    if (e.key === '-' && (expected.allowNegative || expected.kind === 'term')) {
      e.preventDefault();
      e.stopPropagation();
      if (expected.kind === 'term') pushChar('-');
      else pushChar('±');
      return;
    }
    if (e.key === '/' && expected.kind === 'fraction') {
      e.preventDefault();
      e.stopPropagation();
      activeSlot = activeSlot === 'num' ? 'den' : 'num';
      syncDisplay();
      return;
    }
    if ((e.key === 'r' || e.key === 'R' || e.key === 'Tab') && expected.kind === 'remainder') {
      e.preventDefault();
      e.stopPropagation();
      activeSlot = activeSlot === 'quot' ? 'rem' : 'quot';
      syncDisplay();
      return;
    }
    if (expected.kind === 'term' && /^[+xab()]$/.test(e.key.toLowerCase())) {
      e.preventDefault();
      e.stopPropagation();
      pushChar(e.key.toLowerCase());
      return;
    }
    // Block WASD / Space / M / R from leaking to 3D game while modal is open
    if (['KeyW', 'KeyA', 'KeyS', 'KeyD', 'Space', 'KeyM', 'KeyR', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) {
      e.stopPropagation();
    }
  };
  window.addEventListener('keydown', onKeyDown, true);
  cleanups.push(() => window.removeEventListener('keydown', onKeyDown, true));

  syncDisplay();

  return {
    element: root,
    getAnswer,
    clear: () => {
      textVal = '';
      numVal = '';
      denVal = '';
      quotVal = '';
      remVal = '';
      activeSlot =
        expected.kind === 'fraction'
          ? 'num'
          : expected.kind === 'remainder'
            ? 'quot'
            : 'main';
      syncDisplay();
    },
    focus: () => undefined,
    dispose: () => cleanups.forEach((fn) => fn()),
  };
}
