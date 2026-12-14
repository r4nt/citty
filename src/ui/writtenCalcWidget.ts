import { recordPlayEvent } from '../game/telemetry';
import { Lang, pick } from '../i18n/strings';
import type { WrittenDivSpec, WrittenMultSpec } from '../math/types';
import type { StructuredUserAnswer } from '../math/validator';
import {
  createWrittenDivState,
  createWrittenMultState,
  getWrittenDivPrompt,
  getWrittenMultActiveCol,
  getWrittenMultPrompt,
  isWrittenDivComplete,
  isWrittenMultComplete,
  submitWrittenDivInput,
  submitWrittenMultInput,
  triggerBringDown,
} from '../math/writtenCalcEngine';
import type { StructuredInputWidget } from './mathInput';

/**
 * Helper to place a multi-digit number's characters into an array of column cells,
 * right-aligned at `endCol` (with an optional leading minus sign placed into the dedicated sign gutter or cell before).
 */
function placeRightAligned(
  cols: number,
  endCol: number,
  text: string,
  prefixMinus = false,
): { gutter: string; cells: (string | null)[] } {
  const cells = Array<string | null>(cols).fill(null);
  const chars = text.split('');
  for (let i = 0; i < chars.length; i++) {
    const c = endCol - (chars.length - 1 - i);
    if (c >= 0 && c < cols) cells[c] = chars[i];
  }
  let gutter = '';
  if (prefixMinus) {
    const minusCol = endCol - chars.length;
    if (minusCol >= 0) {
      cells[minusCol] = '−';
    } else {
      gutter = '−';
    }
  }
  return { gutter, cells };
}

/**
 * Interactive Step-by-Step Written Division Widget (Bavarian Schriftliches Dividieren / Treppchen).
 */
export function createWrittenDivWidget(
  spec: WrittenDivSpec,
  lang: Lang,
  onSubmit: (answer: StructuredUserAnswer) => void,
): StructuredInputWidget {
  const wrap = document.createElement('div');
  wrap.className = 'wc-wrap';

  const state = createWrittenDivState(spec.dividend, spec.divisor);
  let inputText = '';
  let clearOnNextDigit = false;
  let feedback: { kind: 'error' | 'info' | 'success'; text: string } | null = null;
  let submitted = false;

  const appendDivDigit = (d: string) => {
    if (clearOnNextDigit) {
      inputText = '';
      clearOnNextDigit = false;
    }
    if (inputText.length < getMaxInputLen()) inputText += d;
  };

  const getMaxInputLen = (): number => {
    if (state.phase === 'divide') return 1;
    if (state.phase === 'multiply') return Math.max(2, String(state.divisor * 9).length);
    const curRow = state.rows[state.rows.length - 1];
    return Math.max(2, String(curRow.workingValue).length);
  };

  const confirmSolved = () => {
    if (submitted || !isWrittenDivComplete(state)) return;
    submitted = true;
    onSubmit({
      solvedWrittenResult: spec.quotient,
      solvedWrittenRemainder: state.expectedRemainder,
    });
  };

  const handleBringDown = () => {
    if (submitted || state.phase !== 'bringdown') return;
    const res = triggerBringDown(state);
    inputText = '';
    clearOnNextDigit = false;
    if (res.ok) {
      feedback = res.message ? { kind: 'info', text: pick(res.message, lang) } : null;
      render();
    }
  };

  const handleStepSubmit = () => {
    if (submitted) return;
    if (state.phase === 'done') {
      confirmSolved();
      return;
    }
    if (state.phase === 'bringdown') {
      handleBringDown();
      return;
    }
    if (inputText.trim() === '') {
      feedback = {
        kind: 'error',
        text: lang === 'de' ? 'Gib zuerst eine Zahl ein!' : 'Enter a number first!',
      };
      render();
      return;
    }
    const val = Number(inputText);
    const res = submitWrittenDivInput(state, val);
    if (res.ok) {
      inputText = '';
      clearOnNextDigit = false;
      feedback = res.message
        ? {
            kind: isWrittenDivComplete(state) ? 'success' : 'info',
            text: pick(res.message, lang),
          }
        : null;
      render();
    } else {
      clearOnNextDigit = true;
      recordPlayEvent({
        type: 'widget_event',
        widget: 'written-div',
        action: 'error',
        detail: state.phase,
      });
      feedback = res.message ? { kind: 'error', text: pick(res.message, lang) } : null;
      render();
    }
  };

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === 'Enter') {
      e.preventDefault();
      e.stopPropagation();
      handleStepSubmit();
    } else if (state.phase === 'bringdown') {
      const nextD = String(state.digits[state.nextDigitIdx] ?? '');
      if (e.key === nextD || e.key === 'ArrowDown' || e.key === ' ') {
        e.preventDefault();
        e.stopPropagation();
        handleBringDown();
      }
    } else if (state.phase !== 'done') {
      if (e.key === 'Backspace') {
        e.preventDefault();
        e.stopPropagation();
        clearOnNextDigit = false;
        inputText = inputText.slice(0, -1);
        render();
      } else if (/^[0-9]$/.test(e.key)) {
        e.preventDefault();
        e.stopPropagation();
        appendDivDigit(e.key);
        render();
      }
    }
  };
  window.addEventListener('keydown', onKeyDown, true);

  const render = () => {
    wrap.innerHTML = '';
    const done = isWrittenDivComplete(state);
    const cols = state.digits.length;

    // Step Banner
    const banner = document.createElement('div');
    banner.className = `eq-phase-banner ${done ? 'wc-banner-done' : ''}`;
    banner.textContent = pick(getWrittenDivPrompt(state), lang);
    wrap.appendChild(banner);

    // Bavarian Staircase Paper Card
    const board = document.createElement('div');
    board.className = `wc-board wc-div-board ${done ? 'solved' : ''}`;

    // Single left-aligned inner wrapper so staircase columns line up pixel-perfectly under dividend digits!
    const paper = document.createElement('div');
    paper.className = 'wc-div-paper';

    // Header Row: [d0][d1][d2] : divisor = [q0][q1][?]
    const topRow = document.createElement('div');
    topRow.className = 'wc-div-top-row';

    const divDigitsGrid = document.createElement('div');
    divDigitsGrid.className = 'wc-digit-row';
    divDigitsGrid.style.gridTemplateColumns = `18px repeat(${cols}, 34px)`;
    // Leading empty sign gutter cell so header aligns pixel-perfectly with staircase rows!
    divDigitsGrid.appendChild(document.createElement('span'));

    state.digits.forEach((d, idx) => {
      const isBringDownTarget = state.phase === 'bringdown' && idx === state.nextDigitIdx;
      const isInitialHighlight =
        state.rows.length === 1 && state.phase === 'divide' && idx < state.initialGroupLen;
      const isUsed = idx < state.nextDigitIdx;

      if (isBringDownTarget) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'wc-cell wc-cell-bringdown';
        btn.textContent = `${d}↓`;
        btn.title = lang === 'de' ? 'Antippen zum Herunterholen' : 'Tap to bring down';
        btn.addEventListener('click', handleBringDown);
        divDigitsGrid.appendChild(btn);
      } else {
        const cell = document.createElement('span');
        cell.className = `wc-cell ${isInitialHighlight ? 'wc-cell-active' : isUsed ? 'wc-cell-used' : ''}`;
        cell.textContent = String(d);
        divDigitsGrid.appendChild(cell);
      }
    });

    const rhs = document.createElement('div');
    rhs.className = 'wc-div-rhs';
    const opLabel = document.createElement('span');
    opLabel.className = 'wc-div-op';
    opLabel.textContent = `: ${state.divisor} =`;
    rhs.appendChild(opLabel);

    const qWrap = document.createElement('span');
    qWrap.className = 'wc-div-quotient';
    for (const qd of state.quotientDigits) {
      const s = document.createElement('span');
      s.className = 'wc-q-digit';
      s.textContent = String(qd);
      qWrap.appendChild(s);
    }
    if (state.phase === 'divide') {
      const activeQ = document.createElement('span');
      activeQ.className = 'wc-q-digit wc-q-active';
      activeQ.textContent = inputText || '?';
      qWrap.appendChild(activeQ);
    }
    if (done && state.expectedRemainder > 0) {
      const remBadge = document.createElement('span');
      remBadge.className = 'wc-rem-badge';
      remBadge.textContent =
        lang === 'de' ? `Rest ${state.expectedRemainder}` : `R ${state.expectedRemainder}`;
      qWrap.appendChild(remBadge);
    }
    rhs.appendChild(qWrap);

    topRow.append(divDigitsGrid, rhs);
    paper.appendChild(topRow);

    // Staircase Rows below dividend (exact column alignment!)
    const stairs = document.createElement('div');
    stairs.className = 'wc-div-stairs';

    const renderAlignedRow = (
      placed: { gutter: string; cells: (string | null)[] },
      extraClass: string,
      activeCols?: Set<number>,
      highlightLastCol?: number,
    ) => {
      const rEl = document.createElement('div');
      rEl.className = `wc-digit-row ${extraClass}`;
      rEl.style.gridTemplateColumns = `18px repeat(${cols}, 34px)`;
      const gSp = document.createElement('span');
      gSp.className = 'wc-gutter-sign';
      gSp.textContent = placed.gutter;
      rEl.appendChild(gSp);
      placed.cells.forEach((txt, cIdx) => {
        const sp = document.createElement('span');
        const isAct = activeCols?.has(cIdx);
        const isNew = highlightLastCol === cIdx;
        sp.className = `wc-cell ${txt === null ? 'wc-cell-empty' : ''} ${isAct ? 'wc-cell-slot' : ''} ${isNew ? 'wc-cell-cyan' : ''}`;
        sp.textContent = txt ?? '';
        rEl.appendChild(sp);
      });
      stairs.appendChild(rEl);
    };

    state.rows.forEach((row, rIdx) => {
      const isLastRow = rIdx === state.rows.length - 1;

      // For rows after the first, show the formed working chunk (previous remainder + brought-down digit)!
      if (rIdx > 0) {
        const chunkStr = String(row.workingValue);
        const placed = placeRightAligned(cols, row.endCol, chunkStr, false);
        renderAlignedRow(
          placed,
          isLastRow && state.phase === 'divide' ? 'wc-row-highlight' : '',
          undefined,
          row.endCol,
        );
      }

      // Product row (− qDigit * divisor)
      if (row.product !== undefined) {
        const placed = placeRightAligned(cols, row.endCol, String(row.product), true);
        renderAlignedRow(placed, 'wc-row-sub');
      } else if (isLastRow && state.phase === 'multiply') {
        const placeholder = inputText || '?';
        const placed = placeRightAligned(cols, row.endCol, placeholder, true);
        const activeCols = new Set<number>();
        for (let k = 0; k < placeholder.length; k++) activeCols.add(row.endCol - k);
        renderAlignedRow(placed, 'wc-row-sub', activeCols);
      }

      // Horizontal subtraction bar once product is shown
      if (row.product !== undefined) {
        const barRow = document.createElement('div');
        barRow.className = 'wc-digit-row wc-bar-row';
        barRow.style.gridTemplateColumns = `18px repeat(${cols}, 34px)`;
        barRow.appendChild(document.createElement('span'));
        const spanLen = Math.max(String(row.workingValue).length, String(row.product).length);
        const startC = Math.max(0, row.endCol - spanLen + 1);
        for (let c = 0; c < cols; c++) {
          const seg = document.createElement('span');
          seg.className = c >= startC && c <= row.endCol ? 'wc-bar-line' : '';
          barRow.appendChild(seg);
        }
        stairs.appendChild(barRow);
      }

      // Remainder row (only render if it's the final remainder, OR while subtracting/waiting to bring down!)
      if (isLastRow && state.phase === 'subtract') {
        const placeholder = inputText || '?';
        const placed = placeRightAligned(cols, row.endCol, placeholder, false);
        const activeCols = new Set<number>();
        for (let k = 0; k < placeholder.length; k++) activeCols.add(row.endCol - k);
        renderAlignedRow(placed, 'wc-row-rem', activeCols);
      } else if (row.remainder !== undefined && isLastRow) {
        const placed = placeRightAligned(cols, row.endCol, String(row.remainder), false);
        renderAlignedRow(placed, done ? 'wc-row-rem wc-row-rem-done' : 'wc-row-rem');
      }
    });

    paper.appendChild(stairs);
    board.appendChild(paper);
    wrap.appendChild(board);

    if (feedback) {
      const fb = document.createElement('div');
      fb.className = `math-feedback ${feedback.kind}`;
      fb.textContent = feedback.text;
      wrap.appendChild(fb);
    }

    if (submitted) return;

    // Done -> explicit Check & Confirm click!
    if (done) {
      const confirmRow = document.createElement('div');
      confirmRow.className = 'eq-confirm-row';
      const confirmBtn = document.createElement('button');
      confirmBtn.type = 'button';
      confirmBtn.className = 'primary-btn eq-confirm-btn';
      const remLabel =
        state.expectedRemainder > 0
          ? lang === 'de'
            ? ` Rest ${state.expectedRemainder}`
            : ` R ${state.expectedRemainder}`
          : '';
      confirmBtn.textContent =
        lang === 'de'
          ? `✓ Prüfen & Bestätigen (${spec.quotient}${remLabel})`
          : `✓ Check & Confirm (${spec.quotient}${remLabel})`;
      confirmBtn.addEventListener('click', confirmSolved);
      confirmRow.appendChild(confirmBtn);
      wrap.appendChild(confirmRow);
      return;
    }

    // Bring-down button!
    if (state.phase === 'bringdown') {
      const nextD = state.digits[state.nextDigitIdx];
      const bdBtn = document.createElement('button');
      bdBtn.type = 'button';
      bdBtn.className = 'primary-btn wc-bringdown-cta';
      bdBtn.textContent =
        lang === 'de'
          ? `↓ Ziffer ${nextD} herunterholen`
          : `↓ Bring down digit ${nextD}`;
      bdBtn.addEventListener('click', handleBringDown);
      wrap.appendChild(bdBtn);
      return;
    }

    // Compact numeric entry strip for divide / multiply / subtract steps
    const entryPanel = document.createElement('div');
    entryPanel.className = 'wc-entry-panel';

    const previewRow = document.createElement('div');
    previewRow.className = 'wc-preview-row';

    const valBox = document.createElement('div');
    valBox.className = `eq-resolve-slot active ${inputText === '' ? 'placeholder' : ''}`;
    valBox.textContent = inputText || '?';

    const okBtn = document.createElement('button');
    okBtn.type = 'button';
    okBtn.className = 'primary-btn wc-ok-btn';
    okBtn.textContent = lang === 'de' ? '✓ Weiter' : '✓ Enter';
    okBtn.addEventListener('click', handleStepSubmit);

    previewRow.append(valBox, okBtn);
    entryPanel.appendChild(previewRow);

    const digitRow = document.createElement('div');
    digitRow.className = 'wc-digit-strip';
    const digits = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0', '⌫'];
    for (const d of digits) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `eq-digit-key ${d === '⌫' ? 'action span-2' : ''}`;
      btn.textContent = d;
      btn.addEventListener('click', () => {
        if (d === '⌫') {
          clearOnNextDigit = false;
          inputText = inputText.slice(0, -1);
        } else {
          appendDivDigit(d);
        }
        render();
      });
      digitRow.appendChild(btn);
    }
    entryPanel.appendChild(digitRow);
    wrap.appendChild(entryPanel);
  };

  render();

  return {
    element: wrap,
    getAnswer: () => ({ solvedWrittenResult: submitted ? spec.quotient : undefined }),
    clear: () => {
      inputText = '';
      clearOnNextDigit = false;
      feedback = null;
      render();
    },
    focus: () => undefined,
    dispose() {
      window.removeEventListener('keydown', onKeyDown, true);
    },
  };
}

/**
 * Interactive Step-by-Step Written Multiplication Widget (Bavarian Schriftliches Multiplizieren).
 */
export function createWrittenMultWidget(
  spec: WrittenMultSpec,
  lang: Lang,
  onSubmit: (answer: StructuredUserAnswer) => void,
): StructuredInputWidget {
  const wrap = document.createElement('div');
  wrap.className = 'wc-wrap';

  const state = createWrittenMultState(spec.a, spec.b);
  let inputText = '';
  let clearOnNextDigit = false;
  let feedback: { kind: 'error' | 'info' | 'success'; text: string } | null = null;
  let submitted = false;

  const appendMultDigit = (d: string) => {
    if (clearOnNextDigit) {
      inputText = '';
      clearOnNextDigit = false;
    }
    if (inputText.length < 2) inputText += d;
  };

  const confirmSolved = () => {
    if (submitted || !isWrittenMultComplete(state)) return;
    submitted = true;
    onSubmit({ solvedWrittenResult: spec.product });
  };

  const handleStepSubmit = () => {
    if (submitted) return;
    if (state.phase === 'done') {
      confirmSolved();
      return;
    }
    if (inputText.trim() === '') {
      feedback = {
        kind: 'error',
        text: lang === 'de' ? 'Gib zuerst eine Zahl ein!' : 'Enter a number first!',
      };
      render();
      return;
    }
    const val = Number(inputText);
    const res = submitWrittenMultInput(state, val);
    if (res.ok) {
      inputText = '';
      clearOnNextDigit = false;
      feedback = res.message
        ? {
            kind: isWrittenMultComplete(state) ? 'success' : 'info',
            text: pick(res.message, lang),
          }
        : null;
      render();
    } else {
      clearOnNextDigit = true;
      recordPlayEvent({
        type: 'widget_event',
        widget: 'written-mult',
        action: 'error',
        detail: `${state.phase}${state.carry > 0 ? '+carry' : ''}`,
      });
      feedback = res.message ? { kind: 'error', text: pick(res.message, lang) } : null;
      render();
    }
  };

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === 'Enter') {
      e.preventDefault();
      e.stopPropagation();
      handleStepSubmit();
    } else if (state.phase !== 'done') {
      if (e.key === 'Backspace') {
        e.preventDefault();
        e.stopPropagation();
        clearOnNextDigit = false;
        inputText = inputText.slice(0, -1);
        render();
      } else if (/^[0-9]$/.test(e.key)) {
        e.preventDefault();
        e.stopPropagation();
        appendMultDigit(e.key);
        render();
      }
    }
  };
  window.addEventListener('keydown', onKeyDown, true);

  const render = () => {
    wrap.innerHTML = '';
    const done = isWrittenMultComplete(state);
    const cols = state.totalCols;
    const activeCol = getWrittenMultActiveCol(state);

    // Step Banner
    const banner = document.createElement('div');
    banner.className = `eq-phase-banner ${done ? 'wc-banner-done' : ''}`;
    banner.textContent = pick(getWrittenMultPrompt(state), lang);
    wrap.appendChild(banner);

    // Written Column Grid Card
    const board = document.createElement('div');
    board.className = `wc-board wc-mult-board ${done ? 'solved' : ''}`;

    // Top factor bar highlighting the exact two digits being multiplied!
    const factorBar = document.createElement('div');
    factorBar.className = 'wc-mult-factors';

    const aSpan = document.createElement('span');
    aSpan.className = 'wc-factor-group';
    state.aDigits.forEach((d, idx) => {
      const s = document.createElement('span');
      const isAct = state.phase === 'partial' && idx === state.aDigitIdx;
      s.className = `wc-factor-digit ${isAct ? 'active-a' : ''}`;
      s.textContent = String(d);
      aSpan.appendChild(s);
    });

    const dotSpan = document.createElement('span');
    dotSpan.className = 'wc-factor-op';
    dotSpan.textContent = '·';

    const bSpan = document.createElement('span');
    bSpan.className = 'wc-factor-group';
    state.bDigits.forEach((d, idx) => {
      const s = document.createElement('span');
      const isAct = state.phase === 'partial' && idx === state.bRowIdx;
      s.className = `wc-factor-digit ${isAct ? 'active-b' : ''}`;
      s.textContent = String(d);
      bSpan.appendChild(s);
    });

    factorBar.append(aSpan, dotSpan, bSpan);
    if (state.phase === 'partial' && state.carry > 0) {
      const carryChip = document.createElement('span');
      carryChip.className = 'wc-carry-pill';
      carryChip.textContent =
        lang === 'de' ? `Übertrag +${state.carry}` : `Carry +${state.carry}`;
      factorBar.appendChild(carryChip);
    }
    board.appendChild(factorBar);

    // Place-value column labels (ZT / T / H / Z / E)
    const pvNames =
      lang === 'de' ? ['ZT', 'T', 'H', 'Z', 'E'] : ['TTh', 'Th', 'H', 'T', 'O'];
    const pvRow = document.createElement('div');
    pvRow.className = 'wc-mult-grid-row wc-pv-row';
    pvRow.style.gridTemplateColumns = `24px repeat(${cols}, 36px)`;
    const pvLead = document.createElement('span');
    pvRow.appendChild(pvLead);
    for (let c = 0; c < cols; c++) {
      const lbl = document.createElement('span');
      lbl.className = `wc-pv-label ${state.phase === 'add' && c === activeCol ? 'active' : ''}`;
      lbl.textContent = pvNames[pvNames.length - cols + c] ?? '';
      pvRow.appendChild(lbl);
    }
    board.appendChild(pvRow);

    // Partial product rows
    state.partialRows.forEach((row, rIdx) => {
      const rEl = document.createElement('div');
      rEl.className = `wc-mult-grid-row ${state.phase === 'partial' && rIdx === state.bRowIdx ? 'wc-row-highlight' : ''}`;
      rEl.style.gridTemplateColumns = `24px repeat(${cols}, 36px)`;

      const lead = document.createElement('span');
      lead.className = 'wc-row-sign';
      lead.textContent = rIdx > 0 ? '+' : '';
      rEl.appendChild(lead);

      row.forEach((val, cIdx) => {
        const sp = document.createElement('span');
        const isActiveTarget =
          state.phase === 'partial' && rIdx === state.bRowIdx && cIdx === activeCol;
        const isAddHighlight = state.phase === 'add' && cIdx === activeCol;
        const isShiftZero = state.shiftZeroMask[rIdx][cIdx];
        sp.className = `wc-cell ${isShiftZero ? 'wc-cell-shift0' : ''} ${isActiveTarget ? 'wc-cell-slot' : ''} ${isAddHighlight ? 'wc-cell-col-hi' : ''}`;
        sp.textContent = isActiveTarget ? inputText || '?' : val === null ? '' : String(val);
        rEl.appendChild(sp);
      });
      board.appendChild(rEl);
    });

    // Addition carry strip (shown during/after addition if any carry exists)
    if (state.phase === 'add' || state.phase === 'done') {
      const hasCarry = state.addCarries.some((c) => c !== null && c > 0);
      if (hasCarry) {
        const cRow = document.createElement('div');
        cRow.className = 'wc-mult-grid-row wc-carry-row';
        cRow.style.gridTemplateColumns = `24px repeat(${cols}, 36px)`;
        cRow.appendChild(document.createElement('span'));
        state.addCarries.forEach((cv, cIdx) => {
          const sp = document.createElement('span');
          sp.className = `wc-carry-cell ${state.phase === 'add' && cIdx === activeCol && cv ? 'active' : ''}`;
          sp.textContent = cv ? `+${cv}` : '';
          cRow.appendChild(sp);
        });
        board.appendChild(cRow);
      }

      // Horizontal sum line
      const line = document.createElement('div');
      line.className = 'wc-mult-sum-line';
      board.appendChild(line);

      // Final Sum Row
      const sRow = document.createElement('div');
      sRow.className = 'wc-mult-grid-row wc-sum-row';
      sRow.style.gridTemplateColumns = `24px repeat(${cols}, 36px)`;
      const eqLead = document.createElement('span');
      eqLead.className = 'wc-row-sign';
      eqLead.textContent = '=';
      sRow.appendChild(eqLead);

      state.sumRow.forEach((val, cIdx) => {
        const sp = document.createElement('span');
        const isAct = state.phase === 'add' && cIdx === activeCol;
        sp.className = `wc-cell wc-cell-sum ${isAct ? 'wc-cell-slot' : ''} ${done ? 'wc-cell-done' : ''}`;
        sp.textContent = isAct ? inputText || '?' : val === null ? '' : String(val);
        sRow.appendChild(sp);
      });
      board.appendChild(sRow);
    }

    wrap.appendChild(board);

    if (feedback) {
      const fb = document.createElement('div');
      fb.className = `math-feedback ${feedback.kind}`;
      fb.textContent = feedback.text;
      wrap.appendChild(fb);
    }

    if (submitted) return;

    if (done) {
      const confirmRow = document.createElement('div');
      confirmRow.className = 'eq-confirm-row';
      const confirmBtn = document.createElement('button');
      confirmBtn.type = 'button';
      confirmBtn.className = 'primary-btn eq-confirm-btn';
      confirmBtn.textContent =
        lang === 'de'
          ? `✓ Prüfen & Bestätigen (${spec.product})`
          : `✓ Check & Confirm (${spec.product})`;
      confirmBtn.addEventListener('click', confirmSolved);
      confirmRow.appendChild(confirmBtn);
      wrap.appendChild(confirmRow);
      return;
    }

    // Compact numeric entry strip
    const entryPanel = document.createElement('div');
    entryPanel.className = 'wc-entry-panel';

    const previewRow = document.createElement('div');
    previewRow.className = 'wc-preview-row';

    const valBox = document.createElement('div');
    valBox.className = `eq-resolve-slot active ${inputText === '' ? 'placeholder' : ''}`;
    valBox.textContent = inputText || '?';

    const okBtn = document.createElement('button');
    okBtn.type = 'button';
    okBtn.className = 'primary-btn wc-ok-btn';
    okBtn.textContent = lang === 'de' ? '✓ Weiter' : '✓ Enter';
    okBtn.addEventListener('click', handleStepSubmit);

    previewRow.append(valBox, okBtn);
    entryPanel.appendChild(previewRow);

    const digitRow = document.createElement('div');
    digitRow.className = 'wc-digit-strip';
    const digits = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0', '⌫'];
    for (const d of digits) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `eq-digit-key ${d === '⌫' ? 'action span-2' : ''}`;
      btn.textContent = d;
      btn.addEventListener('click', () => {
        if (d === '⌫') {
          clearOnNextDigit = false;
          inputText = inputText.slice(0, -1);
        } else {
          appendMultDigit(d);
        }
        render();
      });
      digitRow.appendChild(btn);
    }
    entryPanel.appendChild(digitRow);
    wrap.appendChild(entryPanel);
  };

  render();

  return {
    element: wrap,
    getAnswer: () => ({ solvedWrittenResult: submitted ? spec.product : undefined }),
    clear: () => {
      inputText = '';
      clearOnNextDigit = false;
      feedback = null;
      render();
    },
    focus: () => undefined,
    dispose() {
      window.removeEventListener('keydown', onKeyDown, true);
    },
  };
}
