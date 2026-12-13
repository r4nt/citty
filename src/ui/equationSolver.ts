import { Lang, pick } from '../i18n/strings';
import {
  applyOperationToBothSides,
  BalanceOp,
  clickSingleTile,
  combineTwoTiles,
  createEquationState,
  EqSide,
  EquationState,
  formatTile,
  getEquationStepHint,
  isEquationSolved,
  parseAndValidateUserEquation,
  undoEquationStep,
} from '../math/equationEngine';
import type { EquationSpec } from '../math/types';
import type { StructuredUserAnswer } from '../math/validator';
import type { StructuredInputWidget } from './mathInput';

/**
 * Interactive DragonBox-style Balance Scale Equation Solver!
 * - Optional Phase 1 (Word Problems): Student writes the equation from the text puzzle first.
 * - Phase 2 (Interactive Balance): Choose an operation for BOTH sides (+, −, ·, :), then
 *   click tiles to expand brackets, cancel opposites (+3 & −3 -> poof!), combine like terms,
 *   and simplify divisions until x stands alone!
 */
export function createEquationSolverWidget(
  spec: EquationSpec,
  lang: Lang,
  onSubmit: (answer: StructuredUserAnswer) => void,
): StructuredInputWidget {
  const wrap = document.createElement('div');
  wrap.className = 'eq-solver-wrap';

  let stage: 'write' | 'solve' = spec.requireWriteFirst ? 'write' : 'solve';
  let writeText = '';
  let state: EquationState = createEquationState(spec);
  let selectedTile: { side: EqSide; id: string } | null = null;
  let activeOp: BalanceOp = 'sub';
  let opValueText = '';
  let opIsX = false;
  let feedback: { kind: 'error' | 'info' | 'success'; text: string } | null = null;
  let solvedReady = false;
  let submitted = false;

  const confirmSolved = () => {
    if (submitted || !isEquationSolved(state)) return;
    submitted = true;
    onSubmit({ solvedEquationX: spec.targetX });
  };

  const triggerSolvedIfDone = () => {
    if (submitted) return;
    if (isEquationSolved(state)) {
      solvedReady = true;
      selectedTile = null;
      feedback = {
        kind: 'success',
        text:
          lang === 'de'
            ? `✨ Super! x steht allein: x = ${spec.targetX} — prüfe kurz & tippe auf Bestätigen!`
            : `✨ Awesome! x is isolated: x = ${spec.targetX} — double-check & tap Confirm!`,
      };
      render();
    } else {
      solvedReady = false;
    }
  };

  const handleWriteSubmit = () => {
    const trimmed = writeText.trim();
    const res = parseAndValidateUserEquation(trimmed, spec.targetX);
    if (!res.valid || !res.state) {
      feedback = {
        kind: 'error',
        text: res.feedback ? pick(res.feedback, lang) : 'Check your equation!',
      };
      render();
      return;
    }
    // Encourage actually modeling the problem rather than jumping straight to "x = 6"!
    if (isEquationSolved(res.state)) {
      feedback = {
        kind: 'info',
        text:
          lang === 'de'
            ? 'Schreibe zuerst die unvereinfachte Gleichung aus dem Text auf (z.B. mit + / · / Klammern) — danach lösen wir sie gemeinsam!'
            : 'Write the unsimplified equation from the text first (e.g. with + / × / brackets) — then we’ll solve it step by step!',
      };
      render();
      return;
    }
    state = res.state;
    stage = 'solve';
    selectedTile = null;
    feedback = {
      kind: 'success',
      text:
        lang === 'de'
          ? 'Super aufgestellt! Jetzt vereinfache & löse deine Gleichung Schritt für Schritt auf der Waage!'
          : 'Awesome equation! Now simplify & solve your own equation step-by-step on the balance scale!',
    };
    render();
  };

  const handleApplyOp = () => {
    if (submitted) return;
    const raw = opValueText.trim().replace('−', '-');
    // Allow shorthand "x" with empty value to mean 1x
    const num = raw === '' && opIsX ? 1 : Number(raw);
    if (!Number.isFinite(num) || !Number.isInteger(num) || num === 0) {
      feedback = {
        kind: 'error',
        text:
          lang === 'de'
            ? 'Gib zuerst eine ganze Zahl ein (z.B. 3 oder 2)!'
            : 'Enter a whole number first (e.g. 3 or 2)!',
      };
      render();
      return;
    }
    const res = applyOperationToBothSides(state, activeOp, num, opIsX);
    selectedTile = null;
    if (res.ok) {
      opValueText = '';
      opIsX = false;
      feedback = res.message ? { kind: 'info', text: pick(res.message, lang) } : null;
      render();
      triggerSolvedIfDone();
    } else {
      feedback = res.message ? { kind: 'error', text: pick(res.message, lang) } : null;
      render();
    }
  };

  const handleTileClick = (side: EqSide, tileId: string) => {
    if (submitted || solvedReady) return;
    const tile = state[side].find((t) => t.id === tileId);
    if (!tile) return;

    // 1. Single-click expands brackets or simplifies divisions immediately!
    if (tile.kind === 'bracket' || tile.kind === 'div') {
      const res = clickSingleTile(state, side, tileId);
      selectedTile = null;
      if (res.ok) {
        feedback = res.message ? { kind: 'success', text: pick(res.message, lang) } : null;
        render();
        triggerSolvedIfDone();
      }
      return;
    }

    // 2. Selecting / combining two tiles on the same side!
    if (!selectedTile || selectedTile.side !== side) {
      selectedTile = { side, id: tileId };
      feedback = {
        kind: 'info',
        text:
          lang === 'de'
            ? 'Klicke eine zweite passende Kachel auf derselben Seite zum Wegkürzen oder Zusammenfassen!'
            : 'Click a second matching tile on the same side to cancel out or combine!',
      };
      render();
      return;
    }

    if (selectedTile.id === tileId) {
      selectedTile = null;
      feedback = null;
      render();
      return;
    }

    const res = combineTwoTiles(state, side, selectedTile.id, tileId);
    selectedTile = null;
    if (res.ok) {
      feedback = res.message
        ? { kind: res.outcome === 'cancelled' ? 'success' : 'info', text: pick(res.message, lang) }
        : null;
      render();
      triggerSolvedIfDone();
    } else {
      feedback = res.message ? { kind: 'error', text: pick(res.message, lang) } : null;
      render();
    }
  };

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (stage === 'write') {
      if (e.key === 'Enter') {
        e.preventDefault();
        e.stopPropagation();
        handleWriteSubmit();
      } else if (e.key === 'Backspace') {
        e.preventDefault();
        e.stopPropagation();
        writeText = writeText.slice(0, -1);
        render();
      } else if (/^[0-9xX+\-*=() ]$/.test(e.key)) {
        e.preventDefault();
        e.stopPropagation();
        writeText += e.key.toLowerCase();
        render();
      }
      return;
    }

    // Phase 2 keyboard shortcuts for fast desktop solving!
    if (e.key === 'Enter') {
      e.preventDefault();
      e.stopPropagation();
      if (solvedReady) {
        confirmSolved();
      } else {
        handleApplyOp();
      }
    } else if (solvedReady) {
      return;
    } else if (e.key === 'Backspace') {
      e.preventDefault();
      e.stopPropagation();
      opValueText = opValueText.slice(0, -1);
      render();
    } else if (/^[0-9]$/.test(e.key)) {
      e.preventDefault();
      e.stopPropagation();
      if (opValueText.length < 4) opValueText += e.key;
      render();
    } else if (e.key === '+') {
      e.preventDefault();
      e.stopPropagation();
      activeOp = 'add';
      render();
    } else if (e.key === '-') {
      e.preventDefault();
      e.stopPropagation();
      if (opValueText === '' && (activeOp === 'mul' || activeOp === 'div')) {
        opValueText = '-';
      } else {
        activeOp = 'sub';
      }
      render();
    } else if (e.key === ':' || e.key === '/') {
      e.preventDefault();
      e.stopPropagation();
      activeOp = 'div';
      opIsX = false;
      render();
    } else if (e.key === '*') {
      e.preventDefault();
      e.stopPropagation();
      activeOp = 'mul';
      opIsX = false;
      render();
    } else if (e.key === 'x' || e.key === 'X') {
      e.preventDefault();
      e.stopPropagation();
      if (activeOp === 'add' || activeOp === 'sub') {
        opIsX = !opIsX;
        render();
      }
    }
  };
  window.addEventListener('keydown', onKeyDown, true);

  const renderWriteStage = () => {
    const phaseBadge = document.createElement('div');
    phaseBadge.className = 'eq-phase-banner';
    phaseBadge.textContent =
      lang === 'de'
        ? '✍️ Schritt 1 von 2: Schreibe die Gleichung aus dem Text auf!'
        : '✍️ Step 1 of 2: Write the equation from the story!';
    wrap.appendChild(phaseBadge);

    const display = document.createElement('div');
    display.className = `math-slot math-slot-main active ${writeText ? '' : 'placeholder'}`;
    display.style.width = '100%';
    display.textContent =
      writeText || (lang === 'de' ? 'z.B. 2x + 5 = 19' : 'e.g. 2x + 5 = 19');
    wrap.appendChild(display);

    if (feedback) {
      const fb = document.createElement('div');
      fb.className = `math-feedback ${feedback.kind}`;
      fb.textContent = feedback.text;
      wrap.appendChild(fb);
    }

    const keypad = document.createElement('div');
    keypad.className = 'math-keypad math-keypad-term';
    const keys = [
      '7', '8', '9', 'x',
      '4', '5', '6', '+',
      '1', '2', '3', '-',
      '(', '0', ')', '=',
      'C', '⌫',
    ];
    for (const k of keys) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className =
        k === '⌫' || k === 'C'
          ? 'math-key math-key-action'
          : ['x', '+', '-', '(', ')', '='].includes(k)
            ? 'math-key math-key-op'
            : 'math-key';
      btn.textContent = k === '-' ? '−' : k;
      btn.addEventListener('click', () => {
        if (k === '⌫') writeText = writeText.slice(0, -1);
        else if (k === 'C') writeText = '';
        else writeText += k;
        render();
      });
      keypad.appendChild(btn);
    }
    wrap.appendChild(keypad);

    const actionRow = document.createElement('div');
    actionRow.className = 'eq-helper-row';

    const hintBtn = document.createElement('button');
    hintBtn.type = 'button';
    hintBtn.className = 'mini-btn';
    hintBtn.textContent = lang === 'de' ? '💡 Tipp zur Gleichung' : '💡 Equation Hint';
    hintBtn.addEventListener('click', () => {
      feedback = {
        kind: 'info',
        text: spec.sampleEquation
          ? lang === 'de'
            ? `Übersetze Satz für Satz — eine mögliche Gleichung sieht so aus: ${spec.sampleEquation}`
            : `Translate sentence by sentence — one valid equation looks like: ${spec.sampleEquation}`
          : lang === 'de'
            ? 'Schreibe die unbekannte Zahl als x und verbinde beide Seiten mit =!'
            : 'Write the unknown as x and connect both sides with =!',
      };
      render();
    });

    const submitBtn = document.createElement('button');
    submitBtn.type = 'button';
    submitBtn.className = 'primary-btn math-submit-btn';
    submitBtn.textContent =
      lang === 'de' ? 'Gleichung prüfen →' : 'Check Equation →';
    submitBtn.addEventListener('click', handleWriteSubmit);

    actionRow.append(hintBtn, submitBtn);
    wrap.appendChild(actionRow);
  };

  const renderSolveStage = () => {
    const phaseBadge = document.createElement('div');
    phaseBadge.className = 'eq-phase-banner';
    phaseBadge.textContent = spec.requireWriteFirst
      ? lang === 'de'
        ? '⚖️ Schritt 2 von 2: Löse deine Gleichung — wähle eine Umformung & klicke Kacheln zum Kürzen!'
        : '⚖️ Step 2 of 2: Solve your equation — apply to both sides & click tiles to cancel/combine!'
      : lang === 'de'
        ? '⚖️ Löse Schritt für Schritt: Erst beide Seiten umformen, dann Kacheln anklicken zum Kürzen!'
        : '⚖️ Solve step by step: Apply an operation to both sides, then click tiles to cancel or combine!';
    wrap.appendChild(phaseBadge);

    // Visual Balance Scale with clickable Term Tiles!
    const board = document.createElement('div');
    board.className = `eq-scale-board ${solvedReady ? 'solved' : ''}`;

    const buildPan = (side: EqSide): HTMLElement => {
      const pan = document.createElement('div');
      pan.className = 'eq-pan';
      state[side].forEach((tile, idx) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        const isSel = selectedTile?.side === side && selectedTile.id === tile.id;
        btn.className = `eq-tile eq-tile-${tile.kind} ${isSel ? 'selected' : ''}`;
        btn.textContent = formatTile(tile, idx === 0);
        btn.title =
          tile.kind === 'bracket'
            ? lang === 'de'
              ? 'Klicken zum Ausmultiplizieren'
              : 'Click to expand'
            : tile.kind === 'div'
              ? lang === 'de'
                ? 'Klicken zum Ausrechnen'
                : 'Click to simplify'
              : lang === 'de'
                ? 'Klicken & mit passender Kachel verbinden'
                : 'Click to combine or cancel with another tile';
        btn.addEventListener('click', () => handleTileClick(side, tile.id));
        pan.appendChild(btn);
      });
      return pan;
    };

    const eqSign = document.createElement('div');
    eqSign.className = 'eq-equals-pivot';
    eqSign.textContent = '=';

    board.append(buildPan('left'), eqSign, buildPan('right'));
    wrap.appendChild(board);

    if (feedback) {
      const fb = document.createElement('div');
      fb.className = `math-feedback ${feedback.kind}`;
      fb.textContent = feedback.text;
      wrap.appendChild(fb);
    }

    if (submitted) return;

    if (solvedReady) {
      const confirmRow = document.createElement('div');
      confirmRow.className = 'eq-confirm-row';

      const undoSolvedBtn = document.createElement('button');
      undoSolvedBtn.type = 'button';
      undoSolvedBtn.className = 'mini-btn';
      undoSolvedBtn.disabled = state.history.length === 0;
      undoSolvedBtn.textContent = lang === 'de' ? '↶ Schritt zurück' : '↶ Undo Step';
      undoSolvedBtn.addEventListener('click', () => {
        if (undoEquationStep(state)) {
          solvedReady = isEquationSolved(state);
          selectedTile = null;
          feedback = null;
          render();
        }
      });

      const confirmBtn = document.createElement('button');
      confirmBtn.type = 'button';
      confirmBtn.className = 'primary-btn eq-confirm-btn';
      confirmBtn.textContent =
        lang === 'de'
          ? `✓ Prüfen & Bestätigen (x = ${spec.targetX})`
          : `✓ Check & Confirm (x = ${spec.targetX})`;
      confirmBtn.addEventListener('click', confirmSolved);

      confirmRow.append(undoSolvedBtn, confirmBtn);
      wrap.appendChild(confirmRow);
      return;
    }

    // Both-Sides Operation Panel
    const opCard = document.createElement('div');
    opCard.className = 'eq-op-panel';

    const opHeader = document.createElement('div');
    opHeader.className = 'eq-op-header';
    opHeader.textContent =
      lang === 'de' ? 'Umformung auf BEIDEN Seiten (|):' : 'Operation on BOTH sides (|):';
    opCard.appendChild(opHeader);

    const opControls = document.createElement('div');
    opControls.className = 'eq-op-controls';

    const ops: { id: BalanceOp; label: string }[] = [
      { id: 'add', label: '+' },
      { id: 'sub', label: '−' },
      { id: 'div', label: ':' },
      { id: 'mul', label: '·' },
    ];
    for (const o of ops) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = `eq-op-btn ${activeOp === o.id ? 'active' : ''}`;
      b.textContent = o.label;
      b.addEventListener('click', () => {
        activeOp = o.id;
        if (o.id === 'div' || o.id === 'mul') opIsX = false;
        render();
      });
      opControls.appendChild(b);
    }

    const valPreview = document.createElement('div');
    valPreview.className = 'eq-op-value-box';
    const previewVal = opValueText || (opIsX ? '1' : '?');
    valPreview.textContent = `${previewVal}${opIsX ? 'x' : ''}`;
    opControls.appendChild(valPreview);

    const xBtn = document.createElement('button');
    xBtn.type = 'button';
    xBtn.className = `eq-op-btn eq-x-toggle ${opIsX ? 'active' : ''}`;
    xBtn.textContent = 'x';
    xBtn.disabled = activeOp === 'div' || activeOp === 'mul';
    xBtn.addEventListener('click', () => {
      opIsX = !opIsX;
      render();
    });
    opControls.appendChild(xBtn);

    const applyBtn = document.createElement('button');
    applyBtn.type = 'button';
    applyBtn.className = 'primary-btn eq-apply-btn';
    applyBtn.textContent = lang === 'de' ? '⚖️ Anwenden' : '⚖️ Apply';
    applyBtn.addEventListener('click', handleApplyOp);
    opControls.appendChild(applyBtn);

    opCard.appendChild(opControls);

    // Compact touch-friendly digit strip (1-9, 0, ±, ⌫)
    const digitRow = document.createElement('div');
    digitRow.className = 'eq-digit-strip';
    const digits = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0', '±', '⌫'];
    for (const d of digits) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `eq-digit-key ${d === '⌫' ? 'action' : ''}`;
      btn.textContent = d;
      btn.addEventListener('click', () => {
        if (d === '⌫') {
          opValueText = opValueText.slice(0, -1);
        } else if (d === '±') {
          opValueText = opValueText.startsWith('-')
            ? opValueText.slice(1)
            : `-${opValueText}`;
        } else if (opValueText.length < 4) {
          opValueText += d;
        }
        render();
      });
      digitRow.appendChild(btn);
    }
    opCard.appendChild(digitRow);
    wrap.appendChild(opCard);

    // Helper row: Undo + Smart Context-Aware Next-Step Hint
    const helperRow = document.createElement('div');
    helperRow.className = 'eq-helper-row';

    const undoBtn = document.createElement('button');
    undoBtn.type = 'button';
    undoBtn.className = 'mini-btn';
    undoBtn.disabled = state.history.length === 0;
    undoBtn.textContent = lang === 'de' ? '↶ Rückgängig' : '↶ Undo';
    undoBtn.addEventListener('click', () => {
      if (undoEquationStep(state)) {
        selectedTile = null;
        feedback = null;
        render();
      }
    });

    const hintBtn = document.createElement('button');
    hintBtn.type = 'button';
    hintBtn.className = 'mini-btn';
    hintBtn.textContent = lang === 'de' ? '💡 Nächster Schritt' : '💡 Next Step Hint';
    hintBtn.addEventListener('click', () => {
      feedback = { kind: 'info', text: pick(getEquationStepHint(state), lang) };
      render();
    });

    helperRow.append(undoBtn, hintBtn);
    wrap.appendChild(helperRow);
  };

  const render = () => {
    wrap.innerHTML = '';
    if (stage === 'write') {
      renderWriteStage();
    } else {
      renderSolveStage();
    }
  };

  render();

  return {
    element: wrap,
    getAnswer: () => ({ solvedEquationX: submitted ? spec.targetX : undefined }),
    clear: () => {
      if (stage === 'write') {
        writeText = '';
      } else {
        opValueText = '';
        opIsX = false;
        selectedTile = null;
      }
      feedback = null;
      render();
    },
    focus: () => undefined,
    dispose() {
      window.removeEventListener('keydown', onKeyDown, true);
    },
  };
}
