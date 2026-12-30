import { recordPlayEvent } from '../game/telemetry';
import { Lang, pick } from '../i18n/strings';
import {
  clickSingleTile,
  combineTwoTiles,
  createTermSimplifyState,
  EquationState,
  formatTile,
  getCombineChallenge,
  getSingleTileChallenge,
  getTermStepHint,
  isRemovableZeroTile,
  isTermFullySimplified,
  parseRatInput,
  serializeSimplifiedTerm,
  TileResolutionChallenge,
  TileResolutionInput,
  undoEquationStep,
  verifyAndResolveChallenge,
} from '../math/equationEngine';
import type { EquationTermInit } from '../math/types';
import type { StructuredUserAnswer } from '../math/validator';
import {
  type EquationSolveMode,
  getSavedEquationSolveMode,
  setSavedEquationSolveMode,
} from './equationSolver';
import type { StructuredInputWidget } from './mathInput';

/**
 * Interactive Step-by-Step Algebraic Term Simplifier (for Grade 7 Terms & Brackets)!
 * - Step-by-Step Mode: Tap amber bracket tiles (`4(x + 2)`, `− (2x + 5)`) to expand them,
 *   tap two like tiles (`4x` & `− 2x`) to combine them, opposites auto-cancel to `+ 0`
 *   (no typing 0!), and 1-tap `+ 0` makes it vanish!
 * - Direct Mode: Enter the simplified expression all at once on the term keypad.
 */
export function createTermSimplifierWidget(
  initialTiles: readonly EquationTermInit[],
  lang: Lang,
  onSubmit: (answer: StructuredUserAnswer) => void,
  options?: { onHintUsed?: () => void },
): StructuredInputWidget {
  const wrap = document.createElement('div');
  wrap.className = 'eq-solver-wrap eq-term-simplifier-wrap';

  let solveMode: EquationSolveMode = getSavedEquationSolveMode();
  let state: EquationState = createTermSimplifyState(initialTiles);
  let selectedTileId: string | null = null;
  let pendingChallenge: TileResolutionChallenge | null = null;
  let resSlot1 = '';
  let resSlot2 = '';
  let resActiveSlot: 1 | 2 = 1;
  let directText = '';
  let feedback: { kind: 'error' | 'info' | 'success'; text: string } | null = null;
  let solvedReady = isTermFullySimplified(state);
  let submitted = false;

  const clearPendingChallenge = () => {
    pendingChallenge = null;
    resSlot1 = '';
    resSlot2 = '';
    resActiveSlot = 1;
  };

  const isTwoSlotChallenge = (ch: TileResolutionChallenge | null): boolean =>
    Boolean(ch && ch.kind === 'bracket' && ch.needsX && ch.needsConst);

  const openChallenge = (ch: TileResolutionChallenge) => {
    pendingChallenge = ch;
    resSlot1 = '';
    resSlot2 = '';
    resActiveSlot = 1;
    selectedTileId = null;
    feedback = null;
    render();
  };

  const updateSolvedState = () => {
    if (isTermFullySimplified(state)) {
      solvedReady = true;
      selectedTileId = null;
      const pretty = state.left.map((t, i) => formatTile(t, i === 0)).join(' ');
      feedback = {
        kind: 'success',
        text:
          lang === 'de'
            ? `✨ Fertig vereinfacht: ${pretty} — prüfe kurz & tippe auf Bestätigen!`
            : `✨ Fully simplified: ${pretty} — double-check & tap Confirm!`,
      };
    } else {
      solvedReady = false;
    }
  };

  const switchSolveMode = (next: EquationSolveMode) => {
    if (submitted || solveMode === next) return;
    solveMode = next;
    setSavedEquationSolveMode(next);
    clearPendingChallenge();
    selectedTileId = null;
    feedback = null;
    recordPlayEvent({
      type: 'widget_event',
      widget: 'equation',
      action: 'mode_switch',
      detail: `term:${next}`,
    });
    render();
  };

  const confirmSolved = () => {
    if (submitted || !isTermFullySimplified(state)) return;
    submitted = true;
    onSubmit({ text: serializeSimplifiedTerm(state.left) });
  };

  const handleDirectSubmit = () => {
    if (submitted) return;
    const trimmed = directText.trim();
    if (!trimmed) {
      feedback = {
        kind: 'error',
        text:
          lang === 'de'
            ? 'Gib zuerst den vereinfachten Term ein!'
            : 'Enter the simplified term first!',
      };
      render();
      return;
    }
    onSubmit({ text: trimmed });
  };

  const handleResolveSubmit = () => {
    if (!pendingChallenge || submitted) return;
    const input: TileResolutionInput = {};
    if (
      pendingChallenge.kind === 'combine' ||
      pendingChallenge.kind === 'div' ||
      pendingChallenge.kind === 'mul'
    ) {
      const parsed = parseRatInput(resSlot1);
      if (parsed) {
        input.val = parsed.rat;
        input.valSimplified = parsed.isSimplified;
      }
    } else if (pendingChallenge.needsX && pendingChallenge.needsConst) {
      const pX = parseRatInput(resSlot1);
      const pC = parseRatInput(resSlot2);
      if (pX) {
        input.xCoeff = pX.rat;
        input.xSimplified = pX.isSimplified;
      }
      if (pC) {
        input.constVal = pC.rat;
        input.constSimplified = pC.isSimplified;
      }
    } else if (pendingChallenge.needsX) {
      const pX = parseRatInput(resSlot1);
      if (pX) {
        input.xCoeff = pX.rat;
        input.xSimplified = pX.isSimplified;
      }
    } else {
      const pC = parseRatInput(resSlot1);
      if (pC) {
        input.constVal = pC.rat;
        input.constSimplified = pC.isSimplified;
      }
    }

    const res = verifyAndResolveChallenge(state, pendingChallenge, input);
    if (res.ok) {
      clearPendingChallenge();
      feedback = res.message
        ? {
            kind:
              res.outcome === 'cancelled' || res.outcome === 'expanded' || res.outcome === 'simplified'
                ? 'success'
                : 'info',
            text: pick(res.message, lang),
          }
        : null;
      updateSolvedState();
      render();
    } else {
      recordPlayEvent({
        type: 'widget_event',
        widget: 'equation',
        action: 'error',
        detail: `term-resolve:${pendingChallenge.kind}`,
      });
      feedback = res.message ? { kind: 'error', text: pick(res.message, lang) } : null;
      render();
    }
  };

  const handleTileClick = (tileId: string) => {
    if (submitted || solvedReady) return;
    const tile = state.left.find((t) => t.id === tileId);
    if (!tile) return;

    if (pendingChallenge) {
      clearPendingChallenge();
    }

    // 1. Removable `+ 0` or bracket tile
    if (isRemovableZeroTile(state.left, tile) || tile.kind === 'bracket') {
      const chRes = getSingleTileChallenge(state, 'left', tileId);
      if (chRes.ok) {
        if ('autoZero' in chRes && chRes.autoZero) {
          const res = clickSingleTile(state, 'left', tileId);
          selectedTileId = null;
          feedback = res.message ? { kind: 'success', text: pick(res.message, lang) } : null;
          updateSolvedState();
          render();
          return;
        }
        if ('challenge' in chRes) {
          openChallenge(chRes.challenge);
        }
      }
      return;
    }

    // 2. Select first or combine two like tiles
    if (!selectedTileId) {
      selectedTileId = tileId;
      feedback = {
        kind: 'info',
        text:
          lang === 'de'
            ? 'Tippe eine zweite passende Kachel an (x mit x, oder Zahl mit Zahl)!'
            : 'Tap a second matching tile (x with x, or number with number)!',
      };
      render();
      return;
    }

    if (selectedTileId === tileId) {
      selectedTileId = null;
      feedback = null;
      render();
      return;
    }

    const combRes = getCombineChallenge(state, 'left', selectedTileId, tileId);
    if (!combRes.ok) {
      recordPlayEvent({
        type: 'widget_event',
        widget: 'equation',
        action: 'error',
        detail: 'term-unlike',
      });
      selectedTileId = null;
      feedback = combRes.message ? { kind: 'error', text: pick(combRes.message, lang) } : null;
      render();
      return;
    }
    if (
      ('autoDropZero' in combRes && combRes.autoDropZero) ||
      ('autoZero' in combRes && combRes.autoZero)
    ) {
      const drop = combineTwoTiles(state, 'left', selectedTileId, tileId);
      selectedTileId = null;
      feedback = drop.message ? { kind: 'success', text: pick(drop.message, lang) } : null;
      updateSolvedState();
      render();
      return;
    }
    if ('challenge' in combRes) {
      openChallenge(combRes.challenge);
    }
  };

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;

    if (solveMode === 'direct') {
      if (e.key === 'Enter') {
        e.preventDefault();
        e.stopPropagation();
        handleDirectSubmit();
      } else if (e.key === 'Backspace') {
        e.preventDefault();
        e.stopPropagation();
        directText = directText.slice(0, -1);
        render();
      } else if (/^[0-9xab+\- ]$/i.test(e.key)) {
        e.preventDefault();
        e.stopPropagation();
        if (directText.length < 16) directText += e.key.toLowerCase();
        render();
      } else if (
        ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'Space', 'KeyM', 'KeyR', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(
          e.code,
        )
      ) {
        e.stopPropagation();
      }
      return;
    }

    if (pendingChallenge) {
      const twoSlot = isTwoSlotChallenge(pendingChallenge);
      const getSlot = () => (resActiveSlot === 2 && twoSlot ? resSlot2 : resSlot1);
      const setSlot = (val: string) => {
        if (resActiveSlot === 2 && twoSlot) resSlot2 = val;
        else resSlot1 = val;
      };
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        clearPendingChallenge();
        feedback = null;
        render();
      } else if (e.key === 'Tab' && twoSlot) {
        e.preventDefault();
        e.stopPropagation();
        resActiveSlot = resActiveSlot === 1 ? 2 : 1;
        render();
      } else if (e.key === 'Enter') {
        e.preventDefault();
        e.stopPropagation();
        if (twoSlot && resActiveSlot === 1 && resSlot2 === '') {
          resActiveSlot = 2;
          render();
        } else {
          handleResolveSubmit();
        }
      } else if (e.key === 'Backspace') {
        e.preventDefault();
        e.stopPropagation();
        setSlot(getSlot().slice(0, -1));
        render();
      } else if (e.key === '-') {
        e.preventDefault();
        e.stopPropagation();
        const cur = getSlot();
        setSlot(cur.startsWith('-') ? cur.slice(1) : `-${cur}`);
        render();
      } else if (/^[0-9]$/.test(e.key)) {
        e.preventDefault();
        e.stopPropagation();
        const cur = getSlot();
        if (cur.length < 7) setSlot(cur + e.key);
        render();
      }
      return;
    }

    if (e.key === 'Enter' && solvedReady) {
      e.preventDefault();
      e.stopPropagation();
      confirmSolved();
    }
  };
  window.addEventListener('keydown', onKeyDown, true);

  const initialPretty = createTermSimplifyState(initialTiles)
    .left.map((t, i) => formatTile(t, i === 0))
    .join(' ');

  const render = () => {
    wrap.innerHTML = '';

    // Mode toggle: Step-by-Step Clickable Tiles <-> Direct Term Input
    if (!submitted) {
      const modeBar = document.createElement('div');
      modeBar.className = 'eq-mode-toggle';
      modeBar.setAttribute('role', 'group');

      const stepsBtn = document.createElement('button');
      stepsBtn.type = 'button';
      stepsBtn.dataset.termMode = 'steps';
      stepsBtn.className = `eq-mode-pill ${solveMode === 'steps' ? 'active' : ''}`;
      stepsBtn.textContent = lang === 'de' ? '🧩 Schritt für Schritt' : '🧩 Step-by-Step';
      stepsBtn.addEventListener('click', () => switchSolveMode('steps'));

      const directBtn = document.createElement('button');
      directBtn.type = 'button';
      directBtn.dataset.termMode = 'direct';
      directBtn.className = `eq-mode-pill ${solveMode === 'direct' ? 'active active-direct' : ''}`;
      directBtn.textContent = lang === 'de' ? '⚡ Direkt eingeben' : '⚡ Direct Entry';
      directBtn.addEventListener('click', () => switchSolveMode('direct'));

      modeBar.append(stepsBtn, directBtn);
      wrap.appendChild(modeBar);
    }

    if (solveMode === 'direct') {
      const preview = document.createElement('div');
      preview.className = 'eq-direct-equation';
      preview.textContent = initialPretty;
      wrap.appendChild(preview);

      if (feedback) {
        const fb = document.createElement('div');
        fb.className = `math-feedback ${feedback.kind}`;
        fb.textContent = feedback.text;
        wrap.appendChild(fb);
      }

      const displayRow = document.createElement('div');
      displayRow.className = 'math-display-row';
      const mainBox = document.createElement('div');
      mainBox.className = `math-slot math-slot-main active ${directText ? '' : 'placeholder'}`;
      mainBox.textContent = directText || '?';
      displayRow.appendChild(mainBox);
      wrap.appendChild(displayRow);

      const keypad = document.createElement('div');
      keypad.className = 'math-keypad math-keypad-term';
      const rows = [
        ['7', '8', '9', 'x'],
        ['4', '5', '6', '+'],
        ['1', '2', '3', '−'],
        ['0', 'a', 'b', '⌫'],
      ];
      for (const r of rows) {
        for (const k of r) {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className =
            k === '⌫'
              ? 'math-key math-key-action'
              : ['x', '+', '−', 'a', 'b'].includes(k)
                ? 'math-key math-key-op'
                : 'math-key';
          btn.textContent = k;
          btn.addEventListener('click', () => {
            if (k === '⌫') directText = directText.slice(0, -1);
            else if (k === '−') {
              if (directText.length < 16) directText += '-';
            } else if (directText.length < 16) {
              directText += k;
            }
            render();
          });
          keypad.appendChild(btn);
        }
      }
      wrap.appendChild(keypad);

      const submitBtn = document.createElement('button');
      submitBtn.type = 'button';
      submitBtn.className = 'primary-btn math-submit-btn eq-term-direct-submit';
      submitBtn.textContent = lang === 'de' ? '✓ Prüfen' : '✓ Check';
      submitBtn.addEventListener('click', handleDirectSubmit);
      wrap.appendChild(submitBtn);
      return;
    }

    // Step-by-Step Clickable Tile Board!
    const board = document.createElement('div');
    board.className = `eq-scale-board eq-term-board ${solvedReady ? 'solved' : ''}`;

    const pan = document.createElement('div');
    pan.className = 'eq-pan eq-term-pan';
    state.left.forEach((tile, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      const isSel =
        selectedTileId === tile.id ||
        (pendingChallenge &&
          (pendingChallenge.kind === 'combine'
            ? pendingChallenge.idA === tile.id || pendingChallenge.idB === tile.id
            : pendingChallenge.tileId === tile.id));
      const isZeroRem = isRemovableZeroTile(state.left, tile);
      btn.className = `eq-tile eq-tile-${tile.kind} ${isZeroRem ? 'eq-tile-zero-removable' : ''} ${isSel ? 'selected' : ''}`;
      btn.textContent = formatTile(tile, idx === 0);
      btn.title = isZeroRem
        ? lang === 'de'
          ? 'Tippen: + 0 fällt einfach weg!'
          : 'Tap: + 0 disappears!'
        : tile.kind === 'bracket'
          ? lang === 'de'
            ? 'Tippen zum Ausmultiplizieren'
            : 'Tap to expand'
          : lang === 'de'
            ? 'Tippen & mit gleichartiger Kachel zusammenfassen'
            : 'Tap & combine with a like tile';
      btn.addEventListener('click', () => handleTileClick(tile.id));
      pan.appendChild(btn);
    });

    board.appendChild(pan);

    if (!solvedReady && !pendingChallenge) {
      const subHint = document.createElement('div');
      subHint.className = 'eq-tray-header';
      subHint.style.marginTop = '6px';
      subHint.textContent =
        lang === 'de'
          ? '👆 Tippe Klammern zum Ausmultiplizieren · Tippe 2 gleiche Kacheln zum Zusammenfassen'
          : '👆 Tap brackets to expand · Tap 2 like tiles to combine them';
      board.appendChild(subHint);
    }

    wrap.appendChild(board);

    if (feedback) {
      const fb = document.createElement('div');
      fb.className = `math-feedback ${feedback.kind}`;
      fb.textContent = feedback.text;
      wrap.appendChild(fb);
    }

    if (submitted) return;

    if (solvedReady) {
      const pretty = state.left.map((t, i) => formatTile(t, i === 0)).join(' ');
      const confirmRow = document.createElement('div');
      confirmRow.className = 'eq-confirm-row';

      const undoSolvedBtn = document.createElement('button');
      undoSolvedBtn.type = 'button';
      undoSolvedBtn.className = 'mini-btn';
      undoSolvedBtn.disabled = state.history.length === 0;
      undoSolvedBtn.textContent = lang === 'de' ? '↶ Schritt zurück' : '↶ Undo Step';
      undoSolvedBtn.addEventListener('click', () => {
        if (undoEquationStep(state)) {
          solvedReady = isTermFullySimplified(state);
          selectedTileId = null;
          feedback = null;
          render();
        }
      });

      const confirmBtn = document.createElement('button');
      confirmBtn.type = 'button';
      confirmBtn.className = 'primary-btn eq-confirm-btn';
      confirmBtn.textContent =
        lang === 'de'
          ? `✓ Prüfen & Bestätigen (${pretty})`
          : `✓ Check & Confirm (${pretty})`;
      confirmBtn.addEventListener('click', confirmSolved);

      confirmRow.append(undoSolvedBtn, confirmBtn);
      wrap.appendChild(confirmRow);
      return;
    }

    if (pendingChallenge) {
      const ch = pendingChallenge;
      const twoSlot = isTwoSlotChallenge(ch);
      const resCard = document.createElement('div');
      resCard.className = 'eq-resolve-panel';

      const resHeader = document.createElement('div');
      resHeader.className = 'eq-resolve-header';
      resHeader.textContent =
        ch.kind === 'bracket'
          ? lang === 'de'
            ? '🧮 Multipliziere die Klammer selbst aus (achte auf Minuszeichen!):'
            : '🧮 Expand the brackets yourself (watch minus signs!):'
          : lang === 'de'
            ? '🧮 Rechne zusammen:'
            : '🧮 Combine the terms:';
      resCard.appendChild(resHeader);

      const exprRow = document.createElement('div');
      exprRow.className = 'eq-resolve-expr-row';

      const lhsSpan = document.createElement('span');
      lhsSpan.className = 'eq-resolve-lhs';
      lhsSpan.textContent = `${ch.promptExpr}  =`;
      exprRow.appendChild(lhsSpan);

      const makeSlotBtn = (slotIdx: 1 | 2, val: string, suffix?: string) => {
        const group = document.createElement('span');
        group.className = 'eq-resolve-slot-group';
        const sBtn = document.createElement('button');
        sBtn.type = 'button';
        const isActive = twoSlot ? resActiveSlot === slotIdx : true;
        sBtn.className = `eq-resolve-slot ${isActive ? 'active' : ''} ${val === '' ? 'placeholder' : ''}`;
        sBtn.textContent = val || '?';
        sBtn.addEventListener('click', () => {
          resActiveSlot = slotIdx;
          render();
        });
        group.appendChild(sBtn);
        if (suffix) {
          const suf = document.createElement('span');
          suf.className = 'eq-resolve-suffix';
          suf.textContent = suffix;
          group.appendChild(suf);
        }
        return group;
      };

      if (ch.kind === 'bracket' && ch.needsX && ch.needsConst) {
        exprRow.appendChild(makeSlotBtn(1, resSlot1, 'x'));
        const plusSep = document.createElement('span');
        plusSep.className = 'eq-resolve-plus';
        plusSep.textContent = '+';
        exprRow.appendChild(plusSep);
        exprRow.appendChild(makeSlotBtn(2, resSlot2));
      } else {
        const isXResult =
          (ch.kind === 'combine' && ch.termKind === 'x') ||
          (ch.kind === 'bracket' && ch.needsX);
        exprRow.appendChild(makeSlotBtn(1, resSlot1, isXResult ? 'x' : undefined));
      }
      resCard.appendChild(exprRow);

      const digitRow = document.createElement('div');
      digitRow.className = 'eq-digit-strip';
      const digits = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0', '/', '±', '⌫'];
      for (const d of digits) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `eq-digit-key ${d === '⌫' ? 'action span-2' : d === '/' ? 'frac' : ''}`;
        btn.textContent = d;
        btn.addEventListener('click', () => {
          const getSlot = () => (resActiveSlot === 2 && twoSlot ? resSlot2 : resSlot1);
          const setSlot = (v: string) => {
            if (resActiveSlot === 2 && twoSlot) resSlot2 = v;
            else resSlot1 = v;
          };
          const cur = getSlot();
          if (d === '⌫') setSlot(cur.slice(0, -1));
          else if (d === '±') setSlot(cur.startsWith('-') ? cur.slice(1) : `-${cur}`);
          else if (d === '/') {
            if (cur.length > 0 && cur !== '-' && !cur.includes('/') && cur.length < 7) {
              setSlot(`${cur}/`);
            }
          } else if (cur.length < 7) {
            setSlot(cur + d);
          }
          render();
        });
        digitRow.appendChild(btn);
      }
      resCard.appendChild(digitRow);

      const actionRow = document.createElement('div');
      actionRow.className = 'eq-confirm-row';

      const cancelBtn = document.createElement('button');
      cancelBtn.type = 'button';
      cancelBtn.className = 'mini-btn';
      cancelBtn.textContent = lang === 'de' ? '✕ Abbrechen' : '✕ Cancel';
      cancelBtn.addEventListener('click', () => {
        clearPendingChallenge();
        feedback = null;
        render();
      });

      const okBtn = document.createElement('button');
      okBtn.type = 'button';
      okBtn.className = 'primary-btn eq-confirm-btn';
      okBtn.textContent = lang === 'de' ? '✓ Auflösen' : '✓ Resolve';
      okBtn.addEventListener('click', handleResolveSubmit);

      actionRow.append(cancelBtn, okBtn);
      resCard.appendChild(actionRow);
      wrap.appendChild(resCard);
      return;
    }

    const helperRow = document.createElement('div');
    helperRow.className = 'eq-helper-row';

    const undoBtn = document.createElement('button');
    undoBtn.type = 'button';
    undoBtn.className = 'mini-btn';
    undoBtn.disabled = state.history.length === 0;
    undoBtn.textContent = lang === 'de' ? '↶ Rückgängig' : '↶ Undo';
    undoBtn.addEventListener('click', () => {
      if (undoEquationStep(state)) {
        selectedTileId = null;
        feedback = null;
        render();
      }
    });

    const hintBtn = document.createElement('button');
    hintBtn.type = 'button';
    hintBtn.className = 'mini-btn';
    hintBtn.textContent = lang === 'de' ? '💡 Tipp' : '💡 Hint';
    hintBtn.addEventListener('click', () => {
      options?.onHintUsed?.();
      feedback = { kind: 'info', text: pick(getTermStepHint(state), lang) };
      render();
    });

    helperRow.append(undoBtn, hintBtn);
    wrap.appendChild(helperRow);
  };

  render();

  return {
    element: wrap,
    getAnswer: () => ({
      text: solveMode === 'direct' ? directText : serializeSimplifiedTerm(state.left),
    }),
    clear: () => {
      if (solveMode === 'direct') {
        directText = '';
      } else {
        selectedTileId = null;
        clearPendingChallenge();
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
