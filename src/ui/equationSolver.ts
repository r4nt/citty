import { recordPlayEvent } from '../game/telemetry';
import { Lang, pick } from '../i18n/strings';
import {
  applyOperationToBothSides,
  applyOperationToSide,
  BalanceOp,
  BalanceTrayCard,
  clickSingleTile,
  combineTwoTiles,
  computeScaleTilt,
  createEquationState,
  EqSide,
  EquationState,
  flipTrayCard,
  formatBalanceOpLabel,
  formatTile,
  formatTrayCard,
  generateBalanceTrayCards,
  getCombineChallenge,
  getEquationStepHint,
  getGuidedCoachStep,
  getSingleTileChallenge,
  GuidedCoachStep,
  isEquationSolved,
  isRemovableZeroTile,
  parseAndValidateUserEquation,
  parseRatInput,
  rat,
  ratIsZero,
  ratToNum,
  TileResolutionChallenge,
  TileResolutionInput,
  undoEquationStep,
  verifyAndResolveChallenge,
} from '../math/equationEngine';
import { DIRECT_EQUATION_PENALTY_PCT } from '../math/scaling';
import type { EquationSpec, ExpectedAnswer } from '../math/types';
import type { StructuredUserAnswer } from '../math/validator';
import type { StructuredInputWidget } from './mathInput';

export type EquationSolveMode = 'steps' | 'direct';

const EQ_SOLVE_MODE_STORAGE_KEY = 'citty_eq_solve_mode_v1';

export function getSavedEquationSolveMode(): EquationSolveMode {
  try {
    if (typeof localStorage !== 'undefined' && typeof localStorage.getItem === 'function') {
      return localStorage.getItem(EQ_SOLVE_MODE_STORAGE_KEY) === 'direct' ? 'direct' : 'steps';
    }
  } catch {
    // ignore storage errors
  }
  return 'steps';
}

export function setSavedEquationSolveMode(mode: EquationSolveMode): void {
  try {
    if (typeof localStorage !== 'undefined' && typeof localStorage.setItem === 'function') {
      localStorage.setItem(EQ_SOLVE_MODE_STORAGE_KEY, mode);
    }
  } catch {
    // ignore storage errors
  }
}

/** True when an interactive algebra equation will use the lower-power "Just x = ?" shortcut. */
export function isDirectEquationModeActive(
  expected: ExpectedAnswer | undefined,
  mode: EquationSolveMode = getSavedEquationSolveMode(),
): boolean {
  return expected?.kind === 'equation' && mode === 'direct';
}

export interface EquationSolverOptions {
  /** 'teacher-demo' embeds a live interactive teacher walkthrough with exact step guidance + "Show me this click". */
  mode?: 'practice' | 'teacher-demo';
  /** Teacher display name shown in the speech bubble during teacher-demo. */
  teacherName?: string;
  /** Fired whenever the player toggles between 'steps' and 'direct' mode so parent power displays update live. */
  onSolveModeChange?: (mode: EquationSolveMode) => void;
  /** Fired whenever the player requests a hint or turns on the step guide. */
  onHintUsed?: () => void;
}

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
  options?: EquationSolverOptions,
): StructuredInputWidget {
  const wrap = document.createElement('div');
  wrap.className = 'eq-solver-wrap';
  const isTeacherDemo = options?.mode === 'teacher-demo';
  const teacherLabel = options?.teacherName ?? (lang === 'de' ? 'Lehrer-Anleitung' : 'Teacher Guide');

  let stage: 'write' | 'solve' = !isTeacherDemo && spec.requireWriteFirst ? 'write' : 'solve';
  let solveMode: EquationSolveMode = isTeacherDemo ? 'steps' : getSavedEquationSolveMode();
  let directText = '';
  let directClearOnNext = false;
  let writeText = '';
  let state: EquationState = createEquationState(spec);
  let selectedTile: { side: EqSide; id: string } | null = null;
  let activeOp: BalanceOp | null = null;
  let opValueText = '';
  let opIsX = false;
  let showCustomOp = false;
  let lastRenderedAngle = 0;
  const trayOpOverrides = new Map<string, BalanceOp>();
  let activeDragCleanup: (() => void) | null = null;
  let feedback: { kind: 'error' | 'info' | 'success'; text: string } | null = null;
  let pendingChallenge: TileResolutionChallenge | null = null;
  let resSlot1 = '';
  let resSlot2 = '';
  let resActiveSlot: 1 | 2 = 1;
  let solvedReady = false;
  let submitted = false;
  let guidedOn = isTeacherDemo || Boolean(spec.autoGuided);

  const getCurrentTrayCards = (): BalanceTrayCard[] => {
    const base = generateBalanceTrayCards(state);
    return base.map((c) => {
      const override = trayOpOverrides.get(c.id);
      if (!override) return c;
      const validForFamily =
        c.family === 'addsub'
          ? override === 'add' || override === 'sub'
          : override === 'div' || override === 'mul';
      return validForFamily ? { ...c, op: override } : c;
    });
  };

  const handleFlipCard = (cardId: string) => {
    if (submitted || solvedReady) return;
    const card = getCurrentTrayCards().find((c) => c.id === cardId);
    if (!card) return;
    const flipped = flipTrayCard(card);
    trayOpOverrides.set(card.id, flipped.op);
    render();
  };

  const handleDropCardOnSide = (
    side: EqSide,
    op: BalanceOp,
    val: ReturnType<typeof rat>,
    isXTerm: boolean,
  ) => {
    if (submitted || solvedReady) return;
    clearPendingChallenge();
    selectedTile = null;
    const res = applyOperationToSide(state, side, op, val, isXTerm);
    if (res.ok) {
      if (res.outcome === 'applied') {
        trayOpOverrides.clear();
      }
      feedback = res.message
        ? { kind: res.outcome === 'applied' ? 'success' : 'info', text: pick(res.message, lang) }
        : null;
      render();
      triggerSolvedIfDone();
    } else {
      recordPlayEvent({
        type: 'widget_event',
        widget: 'equation',
        action: 'error',
        detail: `drop:${side}:${op}`,
      });
      feedback = res.message ? { kind: 'error', text: pick(res.message, lang) } : null;
      render();
    }
  };

  const resetDemo = () => {
    state = createEquationState(spec);
    selectedTile = null;
    activeOp = null;
    opValueText = '';
    opIsX = false;
    showCustomOp = false;
    trayOpOverrides.clear();
    feedback = null;
    clearPendingChallenge();
    solvedReady = false;
    submitted = false;
    render();
  };

  const getCoachStep = (): GuidedCoachStep | null => {
    if (!guidedOn || submitted || stage !== 'solve' || solveMode === 'direct') return null;
    return getGuidedCoachStep(
      state,
      {
        activeOp,
        opValueText,
        opIsX,
        selectedTile,
        pendingChallenge,
        resSlot1,
        resSlot2,
        resActiveSlot,
        solvedReady,
        trayCards: getCurrentTrayCards(),
      },
      isTeacherDemo,
    );
  };

  const runTeacherDemoStep = () => {
    const coach = getCoachStep();
    const act = coach?.demoAction;
    if (!act) return;
    if (act.kind === 'flip-card') {
      handleFlipCard(act.cardId);
    } else if (act.kind === 'drop-card') {
      handleDropCardOnSide(act.side, act.op, act.val, act.isXTerm);
    } else if (act.kind === 'set-op') {
      activeOp = act.op;
      if (act.op === 'div' || act.op === 'mul') opIsX = false;
      render();
    } else if (act.kind === 'toggle-x') {
      opIsX = act.on;
      render();
    } else if (act.kind === 'type-op-val') {
      opValueText = act.text;
      render();
    } else if (act.kind === 'apply-op') {
      handleApplyOp();
    } else if (act.kind === 'click-tile') {
      handleTileClick(act.side, act.tileId);
    } else if (act.kind === 'fill-resolve') {
      resSlot1 = act.slot1;
      if (act.slot2 !== undefined) resSlot2 = act.slot2;
      render();
    } else if (act.kind === 'submit-resolve') {
      handleResolveSubmit();
    } else if (act.kind === 'confirm-solved') {
      confirmSolved();
    }
  };

  const clearPendingChallenge = () => {
    pendingChallenge = null;
    resSlot1 = '';
    resSlot2 = '';
    resActiveSlot = 1;
  };

  const openChallenge = (ch: TileResolutionChallenge) => {
    pendingChallenge = ch;
    resSlot1 = '';
    resSlot2 = '';
    resActiveSlot = 1;
    selectedTile = null;
    feedback = null;
    render();
  };

  const isTwoSlotChallenge = (ch: TileResolutionChallenge | null): boolean =>
    Boolean(ch && ch.kind === 'bracket' && ch.needsX && ch.needsConst);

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
            kind: res.outcome === 'cancelled' || res.outcome === 'expanded' || res.outcome === 'simplified' ? 'success' : 'info',
            text: pick(res.message, lang),
          }
        : null;
      render();
      triggerSolvedIfDone();
    } else {
      recordPlayEvent({
        type: 'widget_event',
        widget: 'equation',
        action: 'error',
        detail: `resolve:${pendingChallenge.kind}`,
      });
      feedback = res.message ? { kind: 'error', text: pick(res.message, lang) } : null;
      render();
    }
  };

  const confirmSolved = () => {
    if (submitted || !isEquationSolved(state)) return;
    submitted = true;
    if (isTeacherDemo) {
      feedback = {
        kind: 'success',
        text:
          lang === 'de'
            ? `🎉 Perfekt nachgemacht! Jetzt kennst du jeden Klick auf der Waage — klicke unten auf „Weiter“, um selbst zu üben!`
            : `🎉 You nailed every step! Now you know how the balance scale works — tap “Next” below to try one yourself!`,
      };
      render();
    }
    onSubmit({ solvedEquationX: spec.targetX, equationSolveMode: 'steps' });
  };

  const switchSolveMode = (next: EquationSolveMode) => {
    if (isTeacherDemo || submitted || solveMode === next) return;
    solveMode = next;
    setSavedEquationSolveMode(next);
    clearPendingChallenge();
    selectedTile = null;
    feedback = null;
    directClearOnNext = false;
    recordPlayEvent({
      type: 'widget_event',
      widget: 'equation',
      action: 'mode_switch',
      detail: next,
    });
    render();
    options?.onSolveModeChange?.(next);
  };

  const appendDirectChar = (ch: string) => {
    if (directClearOnNext) {
      directText = '';
      directClearOnNext = false;
    }
    if (ch === '±') {
      directText = directText.startsWith('-') ? directText.slice(1) : `-${directText}`;
    } else if (ch === '/') {
      if (
        directText.length > 0 &&
        directText !== '-' &&
        !directText.includes('/') &&
        !directText.includes('.') &&
        !directText.includes(',') &&
        directText.length < 8
      ) {
        directText += '/';
      }
    } else if (ch === '.' || ch === ',') {
      if (
        !directText.includes('/') &&
        !directText.includes('.') &&
        !directText.includes(',') &&
        directText.length < 8
      ) {
        directText =
          directText === '' || directText === '-' ? `${directText}0${ch}` : `${directText}${ch}`;
      }
    } else if (directText.length < 8) {
      directText += ch;
    }
  };

  const handleDirectSubmit = () => {
    if (submitted) return;
    const raw = directText.trim();
    if (!raw) {
      feedback = {
        kind: 'error',
        text:
          lang === 'de'
            ? 'Gib zuerst deine Lösung für x ein!'
            : 'Enter your solution for x first!',
      };
      render();
      return;
    }
    const parsed = parseRatInput(raw);
    if (!parsed) {
      directClearOnNext = true;
      recordPlayEvent({
        type: 'widget_event',
        widget: 'equation',
        action: 'direct_error',
        detail: 'invalid',
      });
      feedback = {
        kind: 'error',
        text:
          lang === 'de'
            ? 'Bitte gib eine gültige Zahl ein (z.B. 5 oder −3)!'
            : 'Please enter a valid number (e.g. 5 or −3)!',
      };
      render();
      return;
    }
    if (Math.abs(ratToNum(parsed.rat) - spec.targetX) < 1e-6) {
      submitted = true;
      recordPlayEvent({ type: 'widget_event', widget: 'equation', action: 'direct_ok' });
      onSubmit({ solvedEquationX: spec.targetX, equationSolveMode: 'direct' });
    } else {
      directClearOnNext = true;
      recordPlayEvent({
        type: 'widget_event',
        widget: 'equation',
        action: 'direct_error',
        detail: 'wrong-value',
      });
      feedback = {
        kind: 'error',
        text:
          lang === 'de'
            ? 'Noch nicht ganz! Prüfe im Kopf nochmal — oder wechsle zu ⚖️ Schritt für Schritt, um die Waage zu nutzen!'
            : 'Not quite yet! Double-check in your head — or switch to ⚖️ Step-by-Step to solve it on the balance scale!',
      };
      render();
    }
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
      recordPlayEvent({
        type: 'widget_event',
        widget: 'equation',
        action: 'write_error',
        detail: trimmed.slice(0, 32),
      });
      feedback = {
        kind: 'error',
        text: res.feedback ? pick(res.feedback, lang) : 'Check your equation!',
      };
      render();
      return;
    }
    // Encourage actually modeling the problem rather than jumping straight to "x = 6"!
    if (isEquationSolved(res.state)) {
      recordPlayEvent({
        type: 'widget_event',
        widget: 'equation',
        action: 'write_error',
        detail: 'already-solved',
      });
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
    recordPlayEvent({ type: 'widget_event', widget: 'equation', action: 'write_ok' });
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
    if (!activeOp) {
      recordPlayEvent({ type: 'widget_event', widget: 'equation', action: 'error', detail: 'no-op' });
      feedback = {
        kind: 'error',
        text:
          lang === 'de'
            ? 'Wähle zuerst eine Rechenart (+, −, : oder ·)!'
            : 'Pick an operation (+, −, : or ·) first!',
      };
      render();
      return;
    }
    const raw = opValueText.trim().replace('−', '-');
    // Allow shorthand "x" with empty value to mean 1x
    const parsed = raw === '' && opIsX ? { rat: rat(1), isSimplified: true } : parseRatInput(raw);
    if (!parsed || ratIsZero(parsed.rat)) {
      feedback = {
        kind: 'error',
        text:
          lang === 'de'
            ? 'Gib zuerst eine Zahl oder einen Bruch ein (z.B. 3 oder 1/3)!'
            : 'Enter a number or fraction first (e.g. 3 or 1/3)!',
      };
      render();
      return;
    }
    const res = applyOperationToBothSides(state, activeOp, parsed.rat, opIsX);
    selectedTile = null;
    if (res.ok) {
      activeOp = null;
      opValueText = '';
      opIsX = false;
      feedback = res.message ? { kind: 'info', text: pick(res.message, lang) } : null;
      render();
      triggerSolvedIfDone();
    } else {
      recordPlayEvent({
        type: 'widget_event',
        widget: 'equation',
        action: 'error',
        detail: `apply:${activeOp}`,
      });
      feedback = res.message ? { kind: 'error', text: pick(res.message, lang) } : null;
      render();
    }
  };

  const handleTileClick = (side: EqSide, tileId: string) => {
    if (submitted || solvedReady) return;
    if (state.pendingSideOp) {
      const p = state.pendingSideOp;
      const lbl = formatBalanceOpLabel(p.op, p.val, p.isXTerm);
      const otherDe = p.appliedSide === 'left' ? 'rechte' : 'linke';
      const otherEn = p.appliedSide === 'left' ? 'right' : 'left';
      feedback = {
        kind: 'info',
        text:
          lang === 'de'
            ? `⚖️ Bring erst die Waage ins Gleichgewicht! Ziehe „${lbl}“ auf die ${otherDe} Seite (oder tippe Rückgängig).`
            : `⚖️ Balance the scale first! Drag “${lbl}” onto the ${otherEn} pan (or tap Undo).`,
      };
      render();
      return;
    }
    const tile = state[side].find((t) => t.id === tileId);
    if (!tile) return;

    // Clicking any tile while a resolution prompt is open resets the prompt cleanly
    if (pendingChallenge) {
      clearPendingChallenge();
    }

    // 1. Clicking a removable `+ 0`, bracket, division, or multiplication tile!
    if (
      isRemovableZeroTile(state[side], tile) ||
      tile.kind === 'bracket' ||
      tile.kind === 'div' ||
      tile.kind === 'div-bracket' ||
      tile.kind === 'mul' ||
      tile.kind === 'mul-bracket'
    ) {
      const chRes = getSingleTileChallenge(state, side, tileId);
      if (chRes.ok) {
        if ('autoZero' in chRes && chRes.autoZero) {
          const res = clickSingleTile(state, side, tileId);
          selectedTile = null;
          feedback = res.message ? { kind: 'success', text: pick(res.message, lang) } : null;
          render();
          triggerSolvedIfDone();
          return;
        }
        if ('challenge' in chRes) {
          openChallenge(chRes.challenge);
        }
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
            ? 'Klicke eine zweite passende Kachel auf derselben Seite!'
            : 'Click a second matching tile on the same side!',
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

    const combRes = getCombineChallenge(state, side, selectedTile.id, tileId);
    if (!combRes.ok) {
      recordPlayEvent({
        type: 'widget_event',
        widget: 'equation',
        action: 'error',
        detail: 'unlike-terms',
      });
      selectedTile = null;
      feedback = combRes.message ? { kind: 'error', text: pick(combRes.message, lang) } : null;
      render();
      return;
    }
    if (
      ('autoDropZero' in combRes && combRes.autoDropZero) ||
      ('autoZero' in combRes && combRes.autoZero)
    ) {
      const drop = combineTwoTiles(state, side, selectedTile.id, tileId);
      selectedTile = null;
      feedback = drop.message ? { kind: 'success', text: pick(drop.message, lang) } : null;
      render();
      triggerSolvedIfDone();
      return;
    }
    if ('challenge' in combRes) {
      openChallenge(combRes.challenge);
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

    // Direct "Just x = ?" mental-math keyboard handling!
    if (solveMode === 'direct') {
      if (e.key === 'Enter') {
        e.preventDefault();
        e.stopPropagation();
        handleDirectSubmit();
      } else if (e.key === 'Backspace') {
        e.preventDefault();
        e.stopPropagation();
        directClearOnNext = false;
        directText = directText.slice(0, -1);
        render();
      } else if (e.key === '-') {
        e.preventDefault();
        e.stopPropagation();
        appendDirectChar('±');
        render();
      } else if (e.key === '/' || e.key === '.' || e.key === ',') {
        e.preventDefault();
        e.stopPropagation();
        appendDirectChar(e.key);
        render();
      } else if (/^[0-9]$/.test(e.key)) {
        e.preventDefault();
        e.stopPropagation();
        appendDirectChar(e.key);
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

    // Resolution card keyboard handling when entering a tile computation!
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
      } else if (e.key === '/') {
        e.preventDefault();
        e.stopPropagation();
        const cur = getSlot();
        if (cur.length > 0 && cur !== '-' && !cur.includes('/') && !cur.includes('.') && !cur.includes(',') && cur.length < 7) {
          setSlot(`${cur}/`);
          render();
        }
      } else if (e.key === '.' || e.key === ',') {
        e.preventDefault();
        e.stopPropagation();
        const cur = getSlot();
        if (!cur.includes('/') && !cur.includes('.') && !cur.includes(',') && cur.length < 7) {
          setSlot(cur === '' || cur === '-' ? `${cur}0${e.key}` : `${cur}${e.key}`);
          render();
        }
      } else if (/^[0-9]$/.test(e.key)) {
        e.preventDefault();
        e.stopPropagation();
        const cur = getSlot();
        if (cur.length < 7) setSlot(cur + e.key);
        render();
      }
      return;
    }

    // Phase 2 keyboard shortcuts for fast desktop solving (auto-opens Custom panel if typing an op!)
    if (e.key === 'Enter') {
      e.preventDefault();
      e.stopPropagation();
      if (solvedReady) {
        confirmSolved();
      } else if (showCustomOp) {
        handleApplyOp();
      }
    } else if (solvedReady) {
      return;
    } else if (e.key === 'Backspace' && showCustomOp) {
      e.preventDefault();
      e.stopPropagation();
      opValueText = opValueText.slice(0, -1);
      render();
    } else if (/^[0-9]$/.test(e.key) && showCustomOp) {
      e.preventDefault();
      e.stopPropagation();
      if (opValueText.length < 7) opValueText += e.key;
      render();
    } else if (e.key === '+' && !state.pendingSideOp && !isTeacherDemo) {
      e.preventDefault();
      e.stopPropagation();
      showCustomOp = true;
      activeOp = 'add';
      render();
    } else if (e.key === '-' && !state.pendingSideOp && !isTeacherDemo) {
      e.preventDefault();
      e.stopPropagation();
      showCustomOp = true;
      if (opValueText === '' && (activeOp === 'mul' || activeOp === 'div')) {
        opValueText = '-';
      } else {
        activeOp = 'sub';
      }
      render();
    } else if (e.key === '/' && !state.pendingSideOp && !isTeacherDemo) {
      e.preventDefault();
      e.stopPropagation();
      showCustomOp = true;
      if (opValueText.length > 0 && opValueText !== '-' && !opValueText.includes('/') && !opValueText.includes('.') && !opValueText.includes(',') && opValueText.length < 7) {
        opValueText += '/';
      } else {
        activeOp = 'div';
        opIsX = false;
      }
      render();
    } else if ((e.key === '.' || e.key === ',') && showCustomOp) {
      e.preventDefault();
      e.stopPropagation();
      if (!opValueText.includes('/') && !opValueText.includes('.') && !opValueText.includes(',') && opValueText.length < 7) {
        opValueText = opValueText === '' || opValueText === '-' ? `${opValueText}0${e.key}` : `${opValueText}${e.key}`;
      }
      render();
    } else if (e.key === ':' && !state.pendingSideOp && !isTeacherDemo) {
      e.preventDefault();
      e.stopPropagation();
      showCustomOp = true;
      activeOp = 'div';
      opIsX = false;
      render();
    } else if (e.key === '*' && !state.pendingSideOp && !isTeacherDemo) {
      e.preventDefault();
      e.stopPropagation();
      showCustomOp = true;
      activeOp = 'mul';
      opIsX = false;
      render();
    } else if ((e.key === 'x' || e.key === 'X') && showCustomOp) {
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
      options?.onHintUsed?.();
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
    // Mode switcher: Algorithmic Balance Scale ("Step-by-Step") <-> Mental Math ("Just x = ?")!
    if (!isTeacherDemo && !submitted) {
      const modeBar = document.createElement('div');
      modeBar.className = 'eq-mode-toggle';
      modeBar.setAttribute('role', 'group');

      const stepsBtn = document.createElement('button');
      stepsBtn.type = 'button';
      stepsBtn.dataset.eqMode = 'steps';
      stepsBtn.className = `eq-mode-pill ${solveMode === 'steps' ? 'active' : ''}`;
      stepsBtn.textContent = lang === 'de' ? '⚖️ Schritt für Schritt' : '⚖️ Step-by-Step';
      stepsBtn.addEventListener('click', () => switchSolveMode('steps'));

      const directBtn = document.createElement('button');
      directBtn.type = 'button';
      directBtn.dataset.eqMode = 'direct';
      directBtn.className = `eq-mode-pill ${solveMode === 'direct' ? 'active active-direct' : ''}`;
      const pct = Math.round(DIRECT_EQUATION_PENALTY_PCT * 100);
      directBtn.textContent =
        lang === 'de'
          ? `⚡ Direkt x = ? (−${pct}% ⚡)`
          : `⚡ Just x = ? (−${pct}% ⚡)`;
      directBtn.addEventListener('click', () => switchSolveMode('direct'));

      modeBar.append(stepsBtn, directBtn);
      wrap.appendChild(modeBar);
    }

    if (solveMode === 'direct' && !isTeacherDemo) {
      const lhsStr = state.left.map((t, i) => formatTile(t, i === 0)).join(' ');
      const rhsStr = state.right.map((t, i) => formatTile(t, i === 0)).join(' ');

      const eqPreview = document.createElement('div');
      eqPreview.className = 'eq-direct-equation';
      eqPreview.textContent = `${lhsStr} = ${rhsStr}`;
      wrap.appendChild(eqPreview);

      if (feedback) {
        const fb = document.createElement('div');
        fb.className = `math-feedback ${feedback.kind}`;
        fb.textContent = feedback.text;
        wrap.appendChild(fb);
      }

      if (submitted) return;

      const entryCard = document.createElement('div');
      entryCard.className = 'eq-direct-panel';

      const entryRow = document.createElement('div');
      entryRow.className = 'eq-direct-row';

      const xLbl = document.createElement('span');
      xLbl.className = 'eq-direct-xlabel';
      xLbl.textContent = 'x =';

      const valBox = document.createElement('div');
      valBox.className = `eq-resolve-slot active eq-direct-slot ${directText === '' ? 'placeholder' : ''}`;
      valBox.textContent = directText || '?';

      const checkBtn = document.createElement('button');
      checkBtn.type = 'button';
      checkBtn.className = 'primary-btn eq-direct-submit-btn';
      checkBtn.textContent = lang === 'de' ? '✓ x prüfen' : '✓ Check x';
      checkBtn.addEventListener('click', handleDirectSubmit);

      entryRow.append(xLbl, valBox, checkBtn);
      entryCard.appendChild(entryRow);

      const digitRow = document.createElement('div');
      digitRow.className = 'eq-digit-strip';
      const digits = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0', '/', '±', '⌫'];
      for (const d of digits) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `eq-digit-key ${d === '⌫' ? 'action span-2' : d === '/' ? 'frac' : ''}`;
        btn.textContent = d;
        btn.addEventListener('click', () => {
          if (d === '⌫') {
            directClearOnNext = false;
            directText = directText.slice(0, -1);
          } else {
            appendDirectChar(d);
          }
          render();
        });
        digitRow.appendChild(btn);
      }
      entryCard.appendChild(digitRow);

      if (feedback?.kind === 'error') {
        const nudgeBtn = document.createElement('button');
        nudgeBtn.type = 'button';
        nudgeBtn.className = 'mini-btn eq-direct-nudge-btn';
        nudgeBtn.textContent =
          lang === 'de'
            ? '⚖️ Lieber Schritt für Schritt auf der Waage lösen'
            : '⚖️ Switch to Step-by-Step Balance Scale';
        nudgeBtn.addEventListener('click', () => switchSolveMode('steps'));
        entryCard.appendChild(nudgeBtn);
      }

      wrap.appendChild(entryCard);
      return;
    }

    const coach = getCoachStep();

    if (coach) {
      const coachCard = document.createElement('div');
      coachCard.className = `eq-coach-card ${isTeacherDemo ? 'demo' : ''}`;

      const head = document.createElement('div');
      head.className = 'eq-coach-head';
      const titleSpan = document.createElement('span');
      titleSpan.textContent = isTeacherDemo
        ? lang === 'de'
          ? `🎓 ${teacherLabel} erklärt Schritt für Schritt:`
          : `🎓 ${teacherLabel} walks you through step-by-step:`
        : lang === 'de'
          ? '🎓 Schritt-für-Schritt-Helfer:'
          : '🎓 Step-by-Step UX Guide:';
      head.appendChild(titleSpan);

      if (isTeacherDemo && coach.demoAction) {
        const autoBtn = document.createElement('button');
        autoBtn.type = 'button';
        autoBtn.className = 'mini-btn eq-demo-step-btn';
        autoBtn.textContent = lang === 'de' ? '▶ Diesen Klick zeigen' : '▶ Show This Click';
        autoBtn.addEventListener('click', runTeacherDemoStep);
        head.appendChild(autoBtn);
      }
      coachCard.appendChild(head);

      const body = document.createElement('div');
      body.className = 'eq-coach-text';
      body.textContent = pick(coach.instruction, lang);
      coachCard.appendChild(body);
      wrap.appendChild(coachCard);
    }

    // Visual Roberval Balance Scale (two horizontal pans + animated SVG beam & fulcrum underneath!)
    const tilt = computeScaleTilt(state);
    const pendingOp = state.pendingSideOp ?? null;
    const neededSide: EqSide | null = pendingOp
      ? pendingOp.appliedSide === 'left'
        ? 'right'
        : 'left'
      : null;
    const neededLbl = pendingOp
      ? formatBalanceOpLabel(pendingOp.op, pendingOp.val, pendingOp.isXTerm)
      : '';

    const board = document.createElement('div');
    board.className = `eq-scale-board ${solvedReady ? 'solved' : ''} ${!tilt.balanced ? `tilted tilted-${tilt.heavierSide}` : ''}`;
    board.dataset.tiltDeg = tilt.angleDeg.toFixed(1);

    const prevAngle = lastRenderedAngle;
    const animateAngle = Math.abs(tilt.angleDeg - prevAngle) > 0.1;
    const initialAngle = animateAngle ? prevAngle : tilt.angleDeg;

    const pansRow = document.createElement('div');
    pansRow.className = 'eq-pans-row';

    const buildPan = (side: EqSide): HTMLElement => {
      const pan = document.createElement('div');
      const isNeedTarget = neededSide === side;
      const isCoachPan = coach?.highlightPanSide === side;
      pan.className = `eq-pan eq-pan-${side} ${isNeedTarget ? 'eq-pan-needs-match' : ''} ${isCoachPan ? 'eq-pan-spotlight' : ''}`;
      pan.dataset.panSide = side;
      // Negative angleDeg -> left pan sinks (+Y) and right pan rises (-Y), keeping text level & readable!
      const shiftY = side === 'left' ? -initialAngle * 1.4 : initialAngle * 1.4;
      pan.style.transform = `translateY(${shiftY.toFixed(1)}px)`;

      state[side].forEach((tile, idx) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        const isSel =
          (selectedTile?.side === side && selectedTile.id === tile.id) ||
          (pendingChallenge?.side === side &&
            (pendingChallenge.kind === 'combine'
              ? pendingChallenge.idA === tile.id || pendingChallenge.idB === tile.id
              : pendingChallenge.tileId === tile.id));
        const isSpot = Boolean(coach?.highlightTileIds?.includes(tile.id));
        const isZeroRem = isRemovableZeroTile(state[side], tile);
        btn.className = `eq-tile eq-tile-${tile.kind} ${isZeroRem ? 'eq-tile-zero-removable' : ''} ${isSel ? 'selected' : ''} ${isSpot ? 'eq-spotlight' : ''}`;
        btn.textContent = formatTile(tile, idx === 0);
        btn.title = isZeroRem
          ? lang === 'de'
            ? 'Tippen: + 0 fällt einfach weg!'
            : 'Tap: + 0 disappears!'
          : tile.kind === 'bracket'
            ? lang === 'de'
              ? 'Klicken zum Ausmultiplizieren'
              : 'Click to expand'
            : tile.kind === 'div' ||
                tile.kind === 'div-bracket' ||
                tile.kind === 'mul' ||
                tile.kind === 'mul-bracket'
              ? lang === 'de'
                ? 'Klicken zum Ausrechnen'
                : 'Click to simplify'
              : lang === 'de'
                ? 'Klicken & mit passender Kachel verbinden'
                : 'Click to combine or cancel with another tile';
        btn.addEventListener('click', () => handleTileClick(side, tile.id));
        pan.appendChild(btn);
      });

      if (isNeedTarget) {
        const ghost = document.createElement('span');
        ghost.className = 'eq-pan-drop-cue';
        ghost.textContent = neededLbl;
        pan.appendChild(ghost);
      }

      return pan;
    };

    const leftPanEl = buildPan('left');
    const rightPanEl = buildPan('right');

    const eqSign = document.createElement('div');
    eqSign.className = `eq-equals-pivot ${tilt.balanced ? '' : 'unbalanced'}`;
    eqSign.textContent = tilt.balanced ? '=' : '≠';

    pansRow.append(leftPanEl, eqSign, rightPanEl);
    board.appendChild(pansRow);

    // SVG Balance Beam + Fulcrum directly beneath the two pans!
    const svgWrap = document.createElement('div');
    svgWrap.className = 'eq-scale-svg-wrap';
    svgWrap.setAttribute('aria-hidden', 'true');
    const beamStroke = tilt.balanced ? '#fbbf24' : '#fb7185';
    const pivotFill = tilt.balanced ? '#fde047' : '#f43f5e';
    svgWrap.innerHTML = `
      <svg class="eq-scale-svg" viewBox="0 0 420 56" preserveAspectRatio="xMidYMid meet">
        <g class="eq-svg-beam" style="transform: rotate(${initialAngle.toFixed(2)}deg); transform-origin: 210px 22px;">
          <line x1="90" y1="6" x2="90" y2="22" stroke="${beamStroke}" stroke-width="3.5" stroke-linecap="round" />
          <line x1="330" y1="6" x2="330" y2="22" stroke="${beamStroke}" stroke-width="3.5" stroke-linecap="round" />
          <rect x="44" y="4" width="92" height="5" rx="2.5" fill="${beamStroke}" opacity="0.85" />
          <rect x="284" y="4" width="92" height="5" rx="2.5" fill="${beamStroke}" opacity="0.85" />
          <line x1="66" y1="22" x2="354" y2="22" stroke="${beamStroke}" stroke-width="5.5" stroke-linecap="round" />
          <circle cx="90" cy="22" r="4" fill="#0f172a" stroke="${beamStroke}" stroke-width="2" />
          <circle cx="330" cy="22" r="4" fill="#0f172a" stroke="${beamStroke}" stroke-width="2" />
        </g>
        <polygon points="210,18 192,48 228,48" fill="rgba(251,191,36,0.22)" stroke="${beamStroke}" stroke-width="2.5" stroke-linejoin="round" />
        <rect x="160" y="47" width="100" height="6" rx="3" fill="${beamStroke}" opacity="0.85" />
        <circle cx="210" cy="22" r="5.5" fill="${pivotFill}" stroke="#0f172a" stroke-width="2" />
      </svg>
    `;
    board.appendChild(svgWrap);

    lastRenderedAngle = tilt.angleDeg;
    if (animateAngle && typeof requestAnimationFrame === 'function') {
      const targetAngle = tilt.angleDeg;
      const svgBeam = svgWrap.querySelector<SVGGElement>('.eq-svg-beam');
      requestAnimationFrame(() => {
        leftPanEl.style.transform = `translateY(${(-targetAngle * 1.4).toFixed(1)}px)`;
        rightPanEl.style.transform = `translateY(${(targetAngle * 1.4).toFixed(1)}px)`;
        if (svgBeam) {
          svgBeam.style.transform = `rotate(${targetAngle.toFixed(2)}deg)`;
        }
      });
    }

    if (pendingOp) {
      const tiltBar = document.createElement('div');
      tiltBar.className = 'eq-tilt-banner';
      const msg = document.createElement('span');
      const otherDe = neededSide === 'left' ? 'linke' : 'rechte';
      const otherEn = neededSide === 'left' ? 'left' : 'right';
      msg.textContent =
        lang === 'de'
          ? `⚖️ Waage schief! Ziehe „${neededLbl}“ auch auf die ${otherDe} Schale`
          : `⚖️ Scale tilted! Drag “${neededLbl}” onto the ${otherEn} pan too`;
      const undoDropBtn = document.createElement('button');
      undoDropBtn.type = 'button';
      undoDropBtn.className = 'mini-btn eq-undo-drop-btn';
      undoDropBtn.textContent = lang === 'de' ? '↶ Zurück' : '↶ Undo';
      undoDropBtn.addEventListener('click', () => {
        if (undoEquationStep(state)) {
          feedback = null;
          render();
        }
      });
      tiltBar.append(msg, undoDropBtn);
      board.appendChild(tiltBar);
    }

    wrap.appendChild(board);

    if (feedback) {
      const fb = document.createElement('div');
      fb.className = `math-feedback ${feedback.kind}`;
      fb.textContent = feedback.text;
      wrap.appendChild(fb);
    }

    if (submitted) {
      if (isTeacherDemo) {
        const replayRow = document.createElement('div');
        replayRow.className = 'eq-helper-row';
        const replayBtn = document.createElement('button');
        replayBtn.type = 'button';
        replayBtn.className = 'mini-btn';
        replayBtn.textContent = lang === 'de' ? '↺ Beispiel nochmal durchgehen' : '↺ Replay Walkthrough';
        replayBtn.addEventListener('click', resetDemo);
        replayRow.appendChild(replayBtn);
        wrap.appendChild(replayRow);
      }
      return;
    }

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
      confirmBtn.className = `primary-btn eq-confirm-btn ${coach?.highlightConfirm ? 'eq-spotlight' : ''}`;
      confirmBtn.textContent =
        lang === 'de'
          ? `✓ Prüfen & Bestätigen (x = ${spec.targetX})`
          : `✓ Check & Confirm (x = ${spec.targetX})`;
      confirmBtn.addEventListener('click', confirmSolved);

      confirmRow.append(undoSolvedBtn, confirmBtn);
      wrap.appendChild(confirmRow);
      return;
    }

    // Inline Mental-Math Resolution Panel when simplifying/cancelling/expanding clicked tile(s)!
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
            ? '🧮 Multipliziere die Klammer selbst aus (Brüche mit /):'
            : '🧮 Expand the brackets yourself (use / for fractions):'
          : ch.kind === 'div'
            ? lang === 'de'
              ? '🧮 Rechne die Division aus (Brüche mit /):'
              : '🧮 Compute the division (use / for fractions):'
            : ch.kind === 'mul'
              ? lang === 'de'
                ? '🧮 Rechne die Multiplikation aus (Brüche mit /):'
                : '🧮 Compute the multiplication (use / for fractions):'
              : lang === 'de'
                ? '🧮 Rechne aus (0 = wegkürzen, Brüche mit /):'
                : '🧮 Compute the result (0 = cancel out, / for fractions):';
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
          ((ch.kind === 'div' || ch.kind === 'mul') && ch.termKind === 'x') ||
          (ch.kind === 'bracket' && ch.needsX);
        const suffix =
          (ch.kind === 'div' || ch.kind === 'mul') && ch.bracketSuffix
            ? ch.bracketSuffix
            : isXResult
              ? 'x'
              : undefined;
        exprRow.appendChild(makeSlotBtn(1, resSlot1, suffix));
      }
      resCard.appendChild(exprRow);

      // Compact 2-row touch digit strip with `/` fraction key!
      const digitRow = document.createElement('div');
      digitRow.className = 'eq-digit-strip';
      const digits = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0', '/', '±', '⌫'];
      for (const d of digits) {
        const btn = document.createElement('button');
        btn.type = 'button';
        const isSpotDigit = coach?.highlightDigit === d;
        btn.className = `eq-digit-key ${d === '⌫' ? 'action span-2' : d === '/' ? 'frac' : ''} ${isSpotDigit ? 'eq-spotlight' : ''}`;
        btn.textContent = d;
        btn.addEventListener('click', () => {
          const getSlot = () => (resActiveSlot === 2 && twoSlot ? resSlot2 : resSlot1);
          const setSlot = (v: string) => {
            if (resActiveSlot === 2 && twoSlot) resSlot2 = v;
            else resSlot1 = v;
          };
          const cur = getSlot();
          if (d === '⌫') {
            setSlot(cur.slice(0, -1));
          } else if (d === '±') {
            setSlot(cur.startsWith('-') ? cur.slice(1) : `-${cur}`);
          } else if (d === '/') {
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
      okBtn.className = `primary-btn eq-confirm-btn ${coach?.highlightResolve ? 'eq-spotlight' : ''}`;
      okBtn.textContent = lang === 'de' ? '✓ Auflösen' : '✓ Resolve';
      okBtn.addEventListener('click', handleResolveSubmit);

      actionRow.append(cancelBtn, okBtn);
      resCard.appendChild(actionRow);
      wrap.appendChild(resCard);
      return;
    }

    // Pre-Made Flippable & Draggable Card Tray directly beneath the Balance Scale!
    const trayCards = getCurrentTrayCards();
    const trayPanel = document.createElement('div');
    trayPanel.className = 'eq-tray-panel';

    const trayHeader = document.createElement('div');
    trayHeader.className = 'eq-tray-header';
    trayHeader.textContent =
      lang === 'de'
        ? '🃏 Ziehe eine Karte auf beide Waagschalen · Tippen zum Umdrehen (± / :⇄·)'
        : '🃏 Drag a card onto both pans · Tap to flip (± / :⇄·)';
    trayPanel.appendChild(trayHeader);

    const trayRow = document.createElement('div');
    trayRow.className = 'eq-tray-row';

    const hitTestPan = (clientX: number, clientY: number): EqSide | null => {
      const pad = 26;
      const inRect = (el: HTMLElement) => {
        const r = el.getBoundingClientRect();
        return (
          r.width > 0 &&
          r.height > 0 &&
          clientX >= r.left - pad &&
          clientX <= r.right + pad &&
          clientY >= r.top - pad &&
          clientY <= r.bottom + pad
        );
      };
      if (inRect(leftPanEl)) return 'left';
      if (inRect(rightPanEl)) return 'right';
      return null;
    };

    for (const card of trayCards) {
      const cardBtn = document.createElement('button');
      cardBtn.type = 'button';
      const isSpotCard = coach?.highlightCardId === card.id;
      const isPendingMatch = Boolean(
        pendingOp &&
          card.isXTerm === pendingOp.isXTerm &&
          card.op === pendingOp.op &&
          Math.abs(ratToNum(card.val) - Math.abs(ratToNum(pendingOp.val))) < 1e-6 &&
          (card.family === 'addsub' || (card.val.n < 0) === (pendingOp.val.n < 0)),
      );
      cardBtn.className = `eq-tray-card eq-tray-card-${card.op} ${card.isXTerm ? 'is-x' : ''} ${isPendingMatch ? 'match-needed' : ''} ${isSpotCard ? 'eq-spotlight' : ''}`;
      cardBtn.dataset.cardId = card.id;
      cardBtn.dataset.cardOp = card.op;
      cardBtn.draggable = false;
      cardBtn.title =
        card.family === 'addsub'
          ? lang === 'de'
            ? 'Tippen: + / − umdrehen · Ziehen: auf linke oder rechte Waagschale legen'
            : 'Tap: flip + / − · Drag: drop onto left or right pan'
          : lang === 'de'
            ? 'Tippen: : / · umdrehen · Ziehen: auf linke oder rechte Waagschale anwenden'
            : 'Tap: flip : / · · Drag: apply to left or right pan';

      const mainLbl = document.createElement('span');
      mainLbl.className = 'eq-tray-card-main';
      mainLbl.textContent = formatTrayCard(card);

      const flipHint = document.createElement('span');
      flipHint.className = 'eq-tray-card-flip';
      flipHint.textContent =
        card.family === 'addsub'
          ? card.op === 'add'
            ? '⇄ −'
            : '⇄ +'
          : card.op === 'div'
            ? '⇄ ·'
            : '⇄ :';

      cardBtn.append(mainLbl, flipHint);

      let suppressClick = false;
      cardBtn.addEventListener('pointerdown', (ev) => {
        if (ev.button !== 0 && ev.pointerType === 'mouse') return;
        if (submitted || solvedReady) return;
        ev.preventDefault();
        activeDragCleanup?.();

        const startX = ev.clientX;
        const startY = ev.clientY;
        let dragging = false;
        let ghostEl: HTMLElement | null = null;
        let hoveredSide: EqSide | null = null;

        const clearHover = () => {
          leftPanEl.classList.remove('eq-pan-drop-hover');
          rightPanEl.classList.remove('eq-pan-drop-hover');
        };

        const cleanup = () => {
          window.removeEventListener('pointermove', onMove, true);
          window.removeEventListener('pointerup', onUp, true);
          window.removeEventListener('pointercancel', onCancel, true);
          ghostEl?.remove();
          ghostEl = null;
          cardBtn.classList.remove('dragging-source');
          clearHover();
          activeDragCleanup = null;
        };

        const onMove = (mv: PointerEvent) => {
          const dist = Math.hypot(mv.clientX - startX, mv.clientY - startY);
          if (!dragging && dist >= 8) {
            dragging = true;
            cardBtn.classList.add('dragging-source');
            ghostEl = document.createElement('div');
            ghostEl.className = `eq-drag-ghost eq-tray-card-${card.op}`;
            ghostEl.textContent = formatTrayCard(card);
            document.body.appendChild(ghostEl);
          }
          if (dragging && ghostEl) {
            ghostEl.style.left = `${mv.clientX}px`;
            ghostEl.style.top = `${mv.clientY}px`;
            hoveredSide = hitTestPan(mv.clientX, mv.clientY);
            clearHover();
            if (hoveredSide === 'left') leftPanEl.classList.add('eq-pan-drop-hover');
            else if (hoveredSide === 'right') rightPanEl.classList.add('eq-pan-drop-hover');
          }
        };

        const onUp = (up: PointerEvent) => {
          const wasDragging = dragging;
          const dropSide = wasDragging ? hitTestPan(up.clientX, up.clientY) ?? hoveredSide : null;
          cleanup();
          suppressClick = true;
          queueMicrotask(() => {
            suppressClick = false;
          });
          if (wasDragging) {
            if (dropSide) {
              handleDropCardOnSide(dropSide, card.op, card.val, card.isXTerm);
            }
          } else {
            handleFlipCard(card.id);
          }
        };

        const onCancel = () => {
          cleanup();
        };

        activeDragCleanup = cleanup;
        window.addEventListener('pointermove', onMove, true);
        window.addEventListener('pointerup', onUp, true);
        window.addEventListener('pointercancel', onCancel, true);
      });

      // Supports keyboard Enter/Space activation & programmatic `.click()` to flip the card!
      cardBtn.addEventListener('click', () => {
        if (suppressClick) return;
        handleFlipCard(card.id);
      });

      trayRow.appendChild(cardBtn);
    }

    trayPanel.appendChild(trayRow);
    wrap.appendChild(trayPanel);

    // Optional collapsible Custom Operation Panel (for arbitrary fractions / numbers not in the tray!)
    if (showCustomOp && !isTeacherDemo) {
      const opCard = document.createElement('div');
      opCard.className = 'eq-op-panel';

      const opHeader = document.createElement('div');
      opHeader.className = 'eq-op-header';
      opHeader.textContent =
        lang === 'de' ? '⌨️ Eigene Umformung auf BEIDEN Seiten (|):' : '⌨️ Custom operation on BOTH sides (|):';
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
        const isSpotOp = coach?.highlightOp === o.id;
        b.className = `eq-op-btn ${activeOp === o.id ? 'active' : ''} ${isSpotOp ? 'eq-spotlight' : ''}`;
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
      const opSym =
        activeOp === 'add'
          ? '+'
          : activeOp === 'sub'
            ? '−'
            : activeOp === 'div'
              ? ':'
              : activeOp === 'mul'
                ? '·'
                : '?';
      const previewVal = opValueText || (opIsX ? '1' : '?');
      valPreview.textContent = `${opSym} ${previewVal}${opIsX ? 'x' : ''}`;
      opControls.appendChild(valPreview);

      const xBtn = document.createElement('button');
      xBtn.type = 'button';
      xBtn.className = `eq-op-btn eq-x-toggle ${opIsX ? 'active' : ''} ${coach?.highlightXToggle ? 'eq-spotlight' : ''}`;
      xBtn.textContent = 'x';
      xBtn.disabled = activeOp === 'div' || activeOp === 'mul';
      xBtn.addEventListener('click', () => {
        opIsX = !opIsX;
        render();
      });
      opControls.appendChild(xBtn);

      const applyBtn = document.createElement('button');
      applyBtn.type = 'button';
      applyBtn.className = `primary-btn eq-apply-btn ${coach?.highlightApply ? 'eq-spotlight' : ''}`;
      applyBtn.textContent = lang === 'de' ? '⚖️ Anwenden' : '⚖️ Apply';
      applyBtn.addEventListener('click', handleApplyOp);
      opControls.appendChild(applyBtn);

      opCard.appendChild(opControls);

      const digitRow = document.createElement('div');
      digitRow.className = 'eq-digit-strip';
      const digits = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0', '/', '±', '⌫'];
      for (const d of digits) {
        const btn = document.createElement('button');
        btn.type = 'button';
        const isSpotDigit = coach?.highlightDigit === d;
        btn.className = `eq-digit-key ${d === '⌫' ? 'action span-2' : d === '/' ? 'frac' : ''} ${isSpotDigit ? 'eq-spotlight' : ''}`;
        btn.textContent = d;
        btn.addEventListener('click', () => {
          if (d === '⌫') {
            opValueText = opValueText.slice(0, -1);
          } else if (d === '±') {
            opValueText = opValueText.startsWith('-')
              ? opValueText.slice(1)
              : `-${opValueText}`;
          } else if (d === '/') {
            if (opValueText.length > 0 && opValueText !== '-' && !opValueText.includes('/') && opValueText.length < 7) {
              opValueText += '/';
            }
          } else if (opValueText.length < 7) {
            opValueText += d;
          }
          render();
        });
        digitRow.appendChild(btn);
      }
      opCard.appendChild(digitRow);
      wrap.appendChild(opCard);
    }

    // Helper row: Undo + Step Guide + Next-Step Hint + Optional Custom Input Toggle
    const helperRow = document.createElement('div');
    helperRow.className = 'eq-helper-row';

    const undoBtn = document.createElement('button');
    undoBtn.type = 'button';
    undoBtn.className = 'mini-btn';
    undoBtn.disabled = state.history.length === 0 && !state.pendingSideOp;
    undoBtn.textContent = lang === 'de' ? '↶ Rückgängig' : '↶ Undo';
    undoBtn.addEventListener('click', () => {
      if (undoEquationStep(state)) {
        recordPlayEvent({ type: 'widget_event', widget: 'equation', action: 'undo' });
        selectedTile = null;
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
      recordPlayEvent({ type: 'widget_event', widget: 'equation', action: 'hint' });
      feedback = { kind: 'info', text: pick(getEquationStepHint(state), lang) };
      render();
    });

    helperRow.append(undoBtn);
    if (!isTeacherDemo) {
      const customToggle = document.createElement('button');
      customToggle.type = 'button';
      customToggle.className = `mini-btn eq-custom-toggle ${showCustomOp ? 'eq-guide-active' : ''}`;
      customToggle.textContent = lang === 'de' ? '⌨️ Eigene Zahl' : '⌨️ Custom';
      customToggle.addEventListener('click', () => {
        showCustomOp = !showCustomOp;
        render();
      });

      const guideToggle = document.createElement('button');
      guideToggle.type = 'button';
      guideToggle.className = `mini-btn ${guidedOn ? 'eq-guide-active' : ''}`;
      guideToggle.textContent = guidedOn
        ? lang === 'de'
          ? '🎓 Hilfe: AN'
          : '🎓 Guide: ON'
        : lang === 'de'
          ? '🎓 Hilfe: AUS'
          : '🎓 Guide: OFF';
      guideToggle.addEventListener('click', () => {
        guidedOn = !guidedOn;
        if (guidedOn) options?.onHintUsed?.();
        recordPlayEvent({
          type: 'widget_event',
          widget: 'equation',
          action: 'guide_toggle',
          detail: guidedOn ? 'on' : 'off',
        });
        render();
      });
      helperRow.append(customToggle, guideToggle, hintBtn);
    } else {
      const replayBtn = document.createElement('button');
      replayBtn.type = 'button';
      replayBtn.className = 'mini-btn';
      replayBtn.textContent = lang === 'de' ? '↺ Neustart' : '↺ Reset Demo';
      replayBtn.addEventListener('click', resetDemo);
      helperRow.append(replayBtn);
    }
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
      } else if (solveMode === 'direct') {
        directText = '';
        directClearOnNext = false;
      } else {
        activeOp = null;
        opValueText = '';
        opIsX = false;
        selectedTile = null;
      }
      feedback = null;
      render();
    },
    focus: () => undefined,
    dispose() {
      activeDragCleanup?.();
      window.removeEventListener('keydown', onKeyDown, true);
    },
  };
}
