// @vitest-environment happy-dom
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { getPlayEvents, resetPlayLogCache } from '../../game/telemetry';
import { setLang } from '../../i18n/strings';
import { CURRICULUM_SPELLS, findGlobalSpellIndex } from '../../math/curriculum';
import { AdaptivePacingEngine } from '../../math/pacing';
import type { StructuredUserAnswer } from '../../math/validator';
import { CurriculumPreviewUI } from '../curriculumPreview';
import { createEquationSolverWidget } from '../equationSolver';
import {
  renderBranchingPathsStrip,
  renderCharacterLessonStage,
  renderPracticeModeToggle,
} from '../lessonStage';
import { createStructuredMathInput } from '../mathInput';
import { renderInteractiveSkillGraph, resetSpellTreeIntroSeen } from '../skillGraphView';
import { StoryModalUI } from '../storyModal';
import { createWrittenDivWidget, createWrittenMultWidget } from '../writtenCalcWidget';

beforeEach(() => {
  document.body.innerHTML = '';
  localStorage.clear();
  resetPlayLogCache();
  setLang('en');
});

describe('UI Widgets & Modal Flows (happy-dom)', () => {
  it('renders conversational character lesson with avatar, chalkboard, Lumia reaction, Easier/Harder titles & ceiling branching paths', () => {
    const container = document.createElement('div');
    document.body.appendChild(container);

    const g7Eq = CURRICULUM_SPELLS.find((s) => s.id === 'g7-equations')!;
    const jumped: number[] = [];
    let cardChanged = -1;
    let triedDummy = false;

    // Render final card of g7-equations (top rung of Algebra track -> shows ceiling Next Paths + Lumia!)
    renderCharacterLessonStage({
      spell: g7Eq,
      cardIndex: g7Eq.explanationCards.length - 1,
      container,
      learnedSpellIds: new Set<string>(),
      onCardIndexChange: (n) => {
        cardChanged = n;
      },
      onJumpToRung: (idx) => jumped.push(idx),
      onDecline: () => {},
      onTryDummy: () => {
        triedDummy = true;
      },
    });

    expect(container.querySelector('.lesson-avatar')?.textContent).toBeTruthy();
    expect(container.querySelector('.lesson-lumia-bubble')).not.toBeNull();
    expect(container.querySelector('.lesson-rung-cat')?.textContent).toContain('Algebra');
    // Previous lesson name ("Bracket & Factor Forge") is displayed right on the Easier button!
    expect(container.querySelector('.lesson-rung-sub')?.textContent).toContain('Bracket');
    // Ceiling branching paths appear because g7-equations is the top rung of Algebra!
    const nextPathChips = container.querySelectorAll<HTMLButtonElement>('.next-path-chip');
    expect(nextPathChips.length).toBeGreaterThanOrEqual(3);
    nextPathChips[0].click();
    expect(jumped.length).toBe(1);

    // Clicking "Try on Training Dummy!" triggers callback
    const primaryBtn = container.querySelector<HTMLButtonElement>('.lesson-actions .primary-btn')!;
    primaryBtn.click();
    expect(triedDummy).toBe(true);
    expect(cardChanged).toBe(-1);

    // Practice mode segmented toggle switches cleanly and advertises +2 ⚡ boost
    let toggledTo: boolean | null = null;
    const toggle = renderPracticeModeToggle(false, (v) => {
      toggledTo = v;
    });
    const pills = toggle.querySelectorAll<HTMLButtonElement>('.practice-mode-pill');
    expect(pills.length).toBe(2);
    expect(pills[1].textContent).toContain('+30% ⚡');
    pills[1].click();
    expect(toggledTo).toBe(true);

    // Direct renderBranchingPathsStrip check
    const strip = renderBranchingPathsStrip('g3-written-sub', new Set(), (i) => jumped.push(i));
    expect(strip).not.toBeNull();
    expect(strip!.querySelectorAll('.next-path-chip').length).toBeGreaterThanOrEqual(3);
  });

  it('runs Equation Solver UX: no preselected minus op, full Write-First -> Balance Scale -> Check & Confirm solve & Teacher Demo', () => {
    let submitted: StructuredUserAnswer | null = null;
    const widget = createEquationSolverWidget(
      {
        left: [
          { kind: 'x', coeff: 1 },
          { kind: 'const', value: 4 },
        ],
        right: [{ kind: 'const', value: 11 }],
        targetX: 7,
        requireWriteFirst: true,
        sampleEquation: 'x + 4 = 11',
      },
      'en',
      (ans) => {
        submitted = ans;
      },
    );
    document.body.appendChild(widget.element);

    // Phase 1: Write the equation via on-screen keypad ("x + 4 = 11")
    const clickWriteKey = (label: string) => {
      const btn = [...widget.element.querySelectorAll<HTMLButtonElement>('.math-key')].find(
        (b) => b.textContent?.trim() === label,
      );
      expect(btn, `Write keypad button "${label}" not found`).toBeDefined();
      btn!.click();
    };
    clickWriteKey('x');
    clickWriteKey('+');
    clickWriteKey('4');
    clickWriteKey('=');
    clickWriteKey('1');
    clickWriteKey('1');
    const buildBtn = widget.element.querySelector<HTMLButtonElement>('.math-submit-btn')!;
    expect(buildBtn).not.toBeNull();
    buildBtn.click();

    // Phase 2: Visual Balance Scale + Flippable Draggable Card Tray!
    expect(widget.element.querySelector('.eq-scale-svg')).not.toBeNull();
    expect(widget.element.querySelector('.eq-equals-pivot')?.textContent).toBe('=');

    // Helper to simulate dragging a tray card onto the left or right pan via PointerEvents
    const dragTrayCardToPan = (cardId: string, side: 'left' | 'right') => {
      const leftPan = widget.element.querySelector<HTMLElement>('.eq-pan-left')!;
      const rightPan = widget.element.querySelector<HTMLElement>('.eq-pan-right')!;
      leftPan.getBoundingClientRect = () =>
        ({ left: 10, right: 190, top: 10, bottom: 90, width: 180, height: 80, x: 10, y: 10, toJSON: () => ({}) });
      rightPan.getBoundingClientRect = () =>
        ({ left: 220, right: 400, top: 10, bottom: 90, width: 180, height: 80, x: 220, y: 10, toJSON: () => ({}) });
      const card = widget.element.querySelector<HTMLButtonElement>(`[data-card-id="${cardId}"]`)!;
      expect(card, `Tray card ${cardId} not found`).not.toBeNull();
      const targetX = side === 'left' ? 90 : 300;
      const targetY = 50;
      card.dispatchEvent(new PointerEvent('pointerdown', { clientX: 100, clientY: 220, button: 0, bubbles: true }));
      window.dispatchEvent(new PointerEvent('pointermove', { clientX: targetX, clientY: targetY, bubbles: true }));
      window.dispatchEvent(new PointerEvent('pointerup', { clientX: targetX, clientY: targetY, bubbles: true }));
    };

    // Tap "+ 4" card to flip it to "− 4"!
    const fourCard = widget.element.querySelector<HTMLButtonElement>('[data-card-id="addsub:c:4/1"]')!;
    expect(fourCard.querySelector('.eq-tray-card-main')?.textContent).toBe('+ 4');
    fourCard.click();
    expect(
      widget.element.querySelector('[data-card-id="addsub:c:4/1"] .eq-tray-card-main')?.textContent,
    ).toBe('− 4');

    // Drag "− 4" onto LEFT pan -> scale tilts (right heavier, pivot shows ≠)!
    dragTrayCardToPan('addsub:c:4/1', 'left');
    expect(widget.element.querySelector('.eq-scale-board.tilted.tilted-right')).not.toBeNull();
    expect(widget.element.querySelector('.eq-equals-pivot')?.textContent).toBe('≠');
    expect(widget.element.querySelector('.eq-pan-right .eq-pan-drop-cue')?.textContent).toBe('− 4');

    // Drag the same "− 4" onto RIGHT pan -> scale snaps back to level (=)!
    dragTrayCardToPan('addsub:c:4/1', 'right');
    expect(widget.element.querySelector('.eq-scale-board.tilted')).toBeNull();
    expect(widget.element.querySelector('.eq-equals-pivot')?.textContent).toBe('=');

    // Cancel +4 and −4 on left pan -> NO typing 0! Leaves removable `+ 0`, then 1-click removes `+ 0`!
    const leftTiles = widget.element.querySelectorAll<HTMLButtonElement>(
      '.eq-pan:first-child .eq-tile',
    );
    leftTiles[1].click();
    leftTiles[2].click();
    expect(widget.element.querySelector('.eq-resolve-panel')).toBeNull();
    const zeroTile = widget.element.querySelector<HTMLButtonElement>('.eq-tile-zero-removable')!;
    expect(zeroTile).not.toBeNull();
    expect(zeroTile.textContent).toBe('+ 0');
    zeroTile.click();
    expect(widget.element.querySelectorAll('.eq-pan:first-child .eq-tile').length).toBe(1);

    // Combine 11 and −4 on right pan -> still asks for mental-math result (7)!
    const clickDigitKey = (k: string) => {
      const btn = [...widget.element.querySelectorAll<HTMLButtonElement>('.eq-digit-key')].find(
        (b) => b.textContent?.trim() === k,
      )!;
      btn.click();
    };
    const rightTiles = widget.element.querySelectorAll<HTMLButtonElement>(
      '.eq-pan:last-child .eq-tile',
    );
    rightTiles[0].click();
    rightTiles[1].click();
    clickDigitKey('7');
    widget.element.querySelector<HTMLButtonElement>('.eq-confirm-btn')!.click();

    // Solved state must WAIT for explicit "Check & Confirm" click!
    expect(submitted).toBeNull();
    const confirmBtn = widget.element.querySelector<HTMLButtonElement>('.eq-confirm-btn')!;
    expect(confirmBtn).not.toBeNull();
    confirmBtn.click();
    expect(submitted).toEqual({ solvedEquationX: 7, equationSolveMode: 'steps' });
    widget.dispose();

    // Teacher Demo Walkthrough renders live spotlight & advances on "Show This Click"
    const demo = createEquationSolverWidget(
      {
        left: [
          { kind: 'x', coeff: 1 },
          { kind: 'const', value: 4 },
        ],
        right: [{ kind: 'const', value: 11 }],
        targetX: 7,
      },
      'en',
      () => {},
      { mode: 'teacher-demo', teacherName: 'Griselda' },
    );
    document.body.appendChild(demo.element);
    expect(demo.element.querySelector('.eq-coach-card.demo')).not.toBeNull();
    const stepBtn = demo.element.querySelector<HTMLButtonElement>('.eq-demo-step-btn')!;
    expect(stepBtn).not.toBeNull();
    stepBtn.click();
    demo.dispose();
  });

  it('drives interactive Written Division & Written Multiplication workbooks plus Structured Math Inputs', () => {
    // Written Division: 72 : 3 = 24
    let divAns: StructuredUserAnswer | null = null;
    const divW = createWrittenDivWidget(
      { dividend: 72, divisor: 3, quotient: 24, remainder: 0 },
      'en',
      (a) => {
        divAns = a;
      },
    );
    document.body.appendChild(divW.element);
    const tapDivKey = (k: string) => {
      const btn = [...divW.element.querySelectorAll<HTMLButtonElement>('.eq-digit-key')].find(
        (b) => b.textContent?.trim() === k,
      )!;
      btn.click();
    };
    const submitDiv = () =>
      divW.element.querySelector<HTMLButtonElement>('.wc-ok-btn')!.click();

    // 7 : 3 = 2, 2*3 = 6, 7-6 = 1, bring down 2 -> 12 : 3 = 4, 4*3 = 12, 12-12 = 0 -> confirm!
    tapDivKey('2');
    submitDiv();
    tapDivKey('6');
    submitDiv();
    tapDivKey('1');
    submitDiv();
    // Bring-down button
    divW.element.querySelector<HTMLButtonElement>('.wc-bringdown-cta')!.click();
    tapDivKey('4');
    submitDiv();
    tapDivKey('1');
    tapDivKey('2');
    submitDiv();
    tapDivKey('0');
    submitDiv();
    // Final Confirm button
    divW.element.querySelector<HTMLButtonElement>('.eq-confirm-btn')!.click();
    expect(divAns).toEqual({ solvedWrittenResult: 24, solvedWrittenRemainder: 0 });
    divW.dispose();

    // Written Multiplication: 23 * 14 = 322 renders cleanly & accepts keypad input
    const multW = createWrittenMultWidget({ a: 23, b: 14, product: 322 }, 'en', () => {});
    document.body.appendChild(multW.element);
    expect(multW.element.querySelectorAll('.wc-cell').length).toBeGreaterThanOrEqual(6);
    multW.dispose();

    // Structured Math Input: integer, fraction, compare, remainder, term
    let intAns: StructuredUserAnswer | null = null;
    const intInput = createStructuredMathInput(
      { kind: 'integer', numberValue: 42 },
      'en',
      (a) => {
        intAns = a;
      },
    );
    document.body.appendChild(intInput.element);
    const tapKey = (root: HTMLElement, k: string) => {
      [...root.querySelectorAll<HTMLButtonElement>('.math-key')]
        .find((b) => b.textContent?.trim() === k)!
        .click();
    };
    tapKey(intInput.element, '4');
    tapKey(intInput.element, '2');
    intInput.element.querySelector<HTMLButtonElement>('.math-submit-btn')!.click();
    expect(intAns).toEqual({ text: '42' });
    intInput.dispose();

    let cmpAns: StructuredUserAnswer | null = null;
    const cmpInput = createStructuredMathInput(
      { kind: 'compare', compareOp: '>' },
      'en',
      (a) => {
        cmpAns = a;
      },
    );
    document.body.appendChild(cmpInput.element);
    const gtBtn = [...cmpInput.element.querySelectorAll<HTMLButtonElement>('button')].find(
      (b) => b.textContent?.trim() === '>',
    )!;
    gtBtn.click();
    expect(cmpAns).toEqual({ compareOp: '>' });
    cmpInput.dispose();

    const fracInput = createStructuredMathInput({ kind: 'fraction', num: 3, den: 4 }, 'en', () => {});
    const remInput = createStructuredMathInput(
      { kind: 'remainder', quotient: 4, remainder: 1 },
      'en',
      () => {},
    );
    const termInput = createStructuredMathInput({ kind: 'term', termExpr: '5x + 2' }, 'en', () => {});
    expect(fracInput.element.querySelectorAll('.math-slot').length).toBe(2);
    expect(remInput.element.querySelectorAll('.math-slot').length).toBe(2);
    expect(termInput.element.querySelectorAll('.math-key').length).toBeGreaterThan(10);
    fracInput.dispose();
    remInput.dispose();
    termInput.dispose();
  });

  it('renders interactive Skill Graph SVG, Spellbook Preview Modal & Story Modal end-to-end', () => {
    // 1. Skill Graph View
    let learnedIdx = -1;
    const graphEl = renderInteractiveSkillGraph(
      CURRICULUM_SPELLS,
      new Set(['g1-add-10']),
      new Map([['g1-add-10', 0]]),
      {
        onLearnSpell: (i) => {
          learnedIdx = i;
        },
        onPracticeDummy: () => {},
      },
    );
    document.body.appendChild(graphEl);
    expect(graphEl.querySelectorAll('g.svg-graph-node').length).toBe(CURRICULUM_SPELLS.length);
    graphEl
      .querySelector<SVGGElement>('g.svg-graph-node.rpg-node-practicing')!
      .dispatchEvent(new MouseEvent('click', { bubbles: true }));
    graphEl.querySelector<HTMLButtonElement>('.graph-inspector .mini-btn-primary')!.click();
    expect(learnedIdx).toBeGreaterThanOrEqual(0);

    // 2. Spellbook Preview Modal defaults directly to the clean Top-Down RPG Skill Tree (zero top toolbar clutter!)
    resetSpellTreeIntroSeen();
    const pacing = new AdaptivePacingEngine(CURRICULUM_SPELLS.length);
    pacing.reset();
    const preview = new CurriculumPreviewUI(document.body, {
      onSoundClick: vi.fn(),
      onSoundSuccess: vi.fn(),
    });
    preview.open();
    expect(preview.isOpened()).toBe(true);
    const grimoireEl = document.getElementById('grimoire-overlay')!;
    // First-time Ollie Welcome Card appears once, dismisses cleanly, and does not reappear on reopen!
    expect(grimoireEl.querySelector('.tree-welcome-card')).not.toBeNull();
    grimoireEl.querySelector<HTMLButtonElement>('.tree-welcome-cta')!.click();
    expect(grimoireEl.querySelector('.tree-welcome-card')).toBeNull();
    preview.close();
    preview.open();
    expect(grimoireEl.querySelector('.tree-welcome-card')).toBeNull();
    expect(grimoireEl.classList.contains('grimoire-overlay-tree')).toBe(true);
    expect(grimoireEl.querySelector('.grimoire-panel.grimoire-wide')).not.toBeNull();
    expect(grimoireEl.querySelector('.grimoire-body.grimoire-body-tree')).not.toBeNull();
    expect(grimoireEl.querySelector('.grimoire-header .grimoire-tabs')).not.toBeNull();
    expect(grimoireEl.querySelector('.rpg-skill-tree-svg')).not.toBeNull();
    expect(grimoireEl.querySelector('.rpg-tree-toolbar')).toBeNull();
    expect(grimoireEl.querySelector('.rpg-ready-strip')).toBeNull();
    // Zero bottom waste when no node is selected + one-time starter nudge while 0 spells are learned!
    expect(grimoireEl.querySelector('.graph-inspector.is-empty')).not.toBeNull();
    expect(grimoireEl.querySelector('.rpg-starter-nudge:not(.hidden)')).not.toBeNull();
    // Floating zoom controls resize the vector SVG cleanly!
    const treeSvg = grimoireEl.querySelector<SVGSVGElement>('.rpg-skill-tree-svg')!;
    const widthBeforeZoom = parseFloat(treeSvg.style.width);
    grimoireEl.querySelector<HTMLButtonElement>('[data-zoom="in"]')!.click();
    const widthAfterZoomIn = parseFloat(treeSvg.style.width);
    expect(widthAfterZoomIn).toBeGreaterThan(widthBeforeZoom);
    grimoireEl.querySelector<HTMLButtonElement>('[data-zoom="out"]')!.click();
    expect(parseFloat(treeSvg.style.width)).toBeLessThan(widthAfterZoomIn);
    expect(grimoireEl.querySelectorAll('.rpg-node-practicing').length).toBeGreaterThan(0);
    expect(grimoireEl.querySelectorAll('.rpg-node-locked').length).toBeGreaterThan(0);
    expect(grimoireEl.querySelectorAll('.svg-graph-node').length).toBe(CURRICULUM_SPELLS.length);

    // Clicking a practicing node shows Learn + Master Now + Track badge (and un-hides the bottom inspector & hides starter nudge)!
    grimoireEl
      .querySelector<SVGGElement>('g.svg-graph-node.rpg-node-practicing')!
      .dispatchEvent(new MouseEvent('click', { bubbles: true }));
    expect(grimoireEl.querySelector('.graph-inspector.is-empty')).toBeNull();
    expect(grimoireEl.querySelector('.rpg-starter-nudge.hidden')).not.toBeNull();
    expect(grimoireEl.querySelector('.graph-inspector .mini-btn-primary')).not.toBeNull();
    expect(grimoireEl.querySelector('.graph-inspector .rpg-master-now-btn')).not.toBeNull();
    expect(grimoireEl.querySelector('.graph-inspector .rpg-track-badge')).not.toBeNull();

    // Simplified Spellbook: ONLY 2 main tabs (🌳 Skill Tree + 🗺️ Town Map)!
    const tabs = grimoireEl.querySelectorAll<HTMLButtonElement>('.grimoire-tab');
    expect(tabs.length).toBe(2);

    // Clicking a 🔒 Locked node shows ONLY "⚡ Challenge to Skip Ahead" (never Learn!) and opens the 3-gem Challenge runner!
    grimoireEl
      .querySelector<SVGGElement>('g.svg-graph-node.rpg-node-locked')!
      .dispatchEvent(new MouseEvent('click', { bubbles: true }));
    const challengeBtn = grimoireEl.querySelector<HTMLButtonElement>('.rpg-challenge-btn')!;
    expect(challengeBtn).not.toBeNull();
    expect(grimoireEl.querySelector('.rpg-master-now-btn')).toBeNull();
    expect(grimoireEl.querySelector('.graph-inspector')?.textContent).not.toContain('Learn Spell');
    challengeBtn.click();
    expect(grimoireEl.querySelector('.rpg-challenge-bar')).not.toBeNull();
    expect(grimoireEl.querySelectorAll('.rpg-challenge-gem').length).toBe(3);

    // Return to Skill Tree, click a Practicing node -> "⚡ Master Now (3× fast)" launches the 3-gem Mastery Trial!
    grimoireEl.querySelector<HTMLButtonElement>('.rpg-subview-bar .mini-btn')!.click();
    expect(grimoireEl.querySelector('.rpg-skill-tree-svg')).not.toBeNull();
    grimoireEl
      .querySelector<SVGGElement>('g.svg-graph-node.rpg-node-practicing')!
      .dispatchEvent(new MouseEvent('click', { bubbles: true }));
    grimoireEl.querySelector<HTMLButtonElement>('.rpg-master-now-btn')!.click();
    expect(grimoireEl.querySelector('.rpg-challenge-title')?.textContent).toContain('Mastery Trial');
    // Can switch between Pure Math and Story Puzzle right inside Mastery Trial without losing the 3-gem bar!
    const challengeToggleBtns = grimoireEl.querySelectorAll<HTMLButtonElement>(
      '.rpg-challenge-card .practice-mode-pill',
    );
    expect(challengeToggleBtns.length).toBe(2);
    challengeToggleBtns[1].click();
    expect(grimoireEl.querySelector('.rpg-challenge-card .riddle-prompt-story')).not.toBeNull();
    expect(grimoireEl.querySelectorAll('.rpg-challenge-gem').length).toBe(3);
    grimoireEl.querySelectorAll<HTMLButtonElement>('.rpg-challenge-card .practice-mode-pill')[0].click();
    expect(grimoireEl.querySelector('.rpg-challenge-card .riddle-prompt-story')).toBeNull();

    // Back to Tree, click Learn -> inline Lesson (no track-jumping nav!)
    grimoireEl.querySelector<HTMLButtonElement>('.rpg-subview-bar .mini-btn')!.click();
    grimoireEl
      .querySelector<SVGGElement>('g.svg-graph-node.rpg-node-practicing')!
      .dispatchEvent(new MouseEvent('click', { bubbles: true }));
    grimoireEl.querySelector<HTMLButtonElement>('.graph-inspector .mini-btn-primary')!.click();
    expect(grimoireEl.querySelector('.lesson-rung-nav')).toBeNull();
    expect(grimoireEl.querySelector('.rpg-subview-bar')).not.toBeNull();
    // Advance to final lesson card: Practice ("Try the Spell!") is primary CTA; Master Now is secondary!
    for (let step = 0; step < 4 && !grimoireEl.querySelector('.rpg-practice-cta'); step++) {
      grimoireEl.querySelector<HTMLButtonElement>('.lesson-actions .primary-btn')?.click();
    }
    expect(grimoireEl.querySelector('.rpg-practice-cta.primary-btn')).not.toBeNull();
    expect(grimoireEl.querySelector('.rpg-master-cta.icon-btn')).not.toBeNull();
    expect(grimoireEl.querySelector('.rpg-master-cta.primary-btn')).toBeNull();
    expect(grimoireEl.querySelector('.lesson-cta-hint')).not.toBeNull();

    // Open ⚙️ Settings / Parent Drawer: App Version + Grade Range + Play Insights & JSON Export (no Free-Pick mode!)
    document.querySelector<HTMLButtonElement>('.grimoire-settings-btn')!.click();
    expect(document.querySelector('.grimoire-settings-panel')).not.toBeNull();
    expect(document.querySelector('.settings-version-chip')?.textContent).toMatch(/^v/);
    expect(document.querySelector('.settings-update-btn')).not.toBeNull();
    expect(document.querySelector('[data-grade-bound="min"]')).not.toBeNull();
    expect(document.querySelector('[data-action="settings-progression-mode"]')).toBeNull();
    expect(document.querySelector('.insights-panel')).not.toBeNull();
    expect(document.querySelectorAll('.insights-kpi').length).toBe(4);
    expect(getPlayEvents().length).toBeGreaterThan(0);
    document.querySelector<HTMLButtonElement>('.insights-download-btn')!.click();
    expect(document.querySelector('.math-feedback.success')?.textContent).toContain('.json');
    document.querySelector<HTMLButtonElement>('.insights-copy-btn')!.click();
    expect(document.querySelector('.math-feedback.success')?.textContent).toContain('Copied');
    document.querySelector<HTMLButtonElement>('.insights-clear-btn')!.click();
    expect(getPlayEvents().length).toBe(0);

    preview.close();
    expect(preview.isOpened()).toBe(false);

    // 3. Story Modal: Boutique + Roaming Monster Battle (Option 1C Overcharge + Story Toggle) + Teacher RPG Skill Tree
    const story = new StoryModalUI(document.body, pacing, {
      onOpenChanged: vi.fn(),
      onCollarEnchanted: vi.fn(),
      onDummyCastVisual: vi.fn(),
      onMonsterDefeated: vi.fn(),
      onMiniBossHitVisual: vi.fn(),
      onMiniBossDefeated: vi.fn(),
      onBossHitVisual: vi.fn(),
      onBossDefeated: vi.fn(),
      onAppearanceChanged: vi.fn(),
      onChapter2Started: vi.fn(),
      onCodeLockBroken: vi.fn(),
      onChapter2BossHitVisual: vi.fn(),
      onChapter2BossDefeated: vi.fn(),
      onStoryReset: vi.fn(),
      onStoryUpdated: vi.fn(),
      onSoundSuccess: vi.fn(),
      onSoundClick: vi.fn(),
    });

    story.openHatShop();
    expect(story.isOpen()).toBe(true);
    expect(document.querySelectorAll('.hat-card').length).toBeGreaterThan(0);

    pacing.learnedSpellIds.add('g1-add-10');
    story.openMonsterBattle('m1', { de: 'Schatten-Wicht', en: 'Shadow Imp' }, 5);
    expect(document.querySelector('.spell-toolbar')).not.toBeNull();
    expect(document.querySelector('.track-picker-trigger')).not.toBeNull();
    expect(document.querySelectorAll('.track-chip').length).toBe(0);
    expect(document.querySelector('.rpg-overcharge-btn')).not.toBeNull();
    expect(document.querySelector('.dial-btn')).toBeNull();
    expect(document.querySelector('.practice-mode-toggle')).not.toBeNull();
    expect(document.querySelector('.word-problem-badge')).toBeNull();
    // Auto-overcharged to clear HP, and Story Puzzle (+30% ⚡) boosts power further!
    const beforePill = document.querySelector('.intensity-pill')!.textContent!;
    const beforePow = Number(beforePill.match(/⚡\s*(\d+)/)?.[1] ?? 0);
    expect(beforePow).toBeGreaterThanOrEqual(5);
    document.querySelectorAll<HTMLButtonElement>('.practice-mode-pill')[1].click();
    const afterPill = document.querySelector('.intensity-pill')!.textContent!;
    const afterPow = Number(afterPill.match(/⚡\s*(\d+)/)?.[1] ?? 0);
    expect(afterPow).toBeGreaterThan(beforePow);

    // Open Teacher -> opens the wide RPG Skill Tree directly with NO top clutter strip!
    const eqIdx = findGlobalSpellIndex(CURRICULUM_SPELLS, 'g7-equations');
    expect(eqIdx).toBeGreaterThan(0);
    story.openTeacher({ de: 'Mortimer', en: 'Mortimer' }, { de: 'Haus', en: 'Cottage' });
    expect(document.querySelector('.story-panel.grimoire-wide')).not.toBeNull();
    expect(document.querySelector('.rpg-skill-tree-svg')).not.toBeNull();
    expect(document.querySelector('.rpg-ready-strip')).toBeNull();
    // Clicking a glowing practicing node on the graph itself opens its inspector & Learn opens the spell lesson!
    document
      .querySelector<SVGGElement>('.story-panel g.svg-graph-node.rpg-node-practicing')!
      .dispatchEvent(new MouseEvent('click', { bubbles: true }));
    document.querySelector<HTMLButtonElement>('.story-panel .graph-inspector .mini-btn-primary')!.click();
    expect(document.querySelector('.story-panel.grimoire-wide')).toBeNull();
    expect(document.querySelector('.spell-category-pill')).not.toBeNull();
    story.close();
  });

  it('exercises Equation Solver brackets (2-slot resolve), x-toggle, Undo/Hint/Guide, keyboard input, error states, and full Teacher Demo replay', () => {
    let solvedAns: StructuredUserAnswer | null = null;
    const w = createEquationSolverWidget(
      {
        left: [{ kind: 'bracket', mult: 3, xCoeff: 1, constVal: 2 }],
        right: [
          { kind: 'x', coeff: 1 },
          { kind: 'const', value: 14 },
        ],
        targetX: 4,
      },
      'en',
      (a) => {
        solvedAns = a;
      },
    );
    document.body.appendChild(w.element);

    const clickDigit = (d: string) => {
      const btn = [...w.element.querySelectorAll<HTMLButtonElement>('.eq-digit-key')].find(
        (b) => b.textContent?.trim() === d,
      )!;
      btn.click();
    };
    const clickOp = (lbl: string) => {
      const btn = [...w.element.querySelectorAll<HTMLButtonElement>('.eq-op-btn')].find(
        (b) => b.textContent?.trim() === lbl,
      )!;
      btn.click();
    };
    const clickHelper = (contains: string) => {
      const btn = [...w.element.querySelectorAll<HTMLButtonElement>('.eq-helper-row .mini-btn')].find(
        (b) => b.textContent?.includes(contains),
      )!;
      btn.click();
    };

    // Open optional collapsible Custom bar, verify NO op is preselected, and error if Apply clicked empty
    clickHelper('Custom');
    expect(w.element.querySelectorAll('.eq-op-btn.active').length).toBe(0);
    w.element.querySelector<HTMLButtonElement>('.eq-apply-btn')!.click();
    expect(w.element.querySelector('.math-feedback.error')).not.toBeNull();

    // Test Hint & Guide toggle buttons
    clickHelper('Hint');
    expect(w.element.querySelector('.math-feedback.info')).not.toBeNull();
    clickHelper('Guide');
    expect(w.element.querySelector('.eq-coach-card')).not.toBeNull();
    clickHelper('Guide'); // turn back off

    // Click bracket tile -> opens 2-slot mental-math resolution panel!
    w.element.querySelector<HTMLButtonElement>('.eq-pan:first-child .eq-tile')!.click();
    expect(w.element.querySelectorAll('.eq-resolve-slot').length).toBe(2);

    // Cancel and reopen bracket challenge
    const cancelBtn = [...w.element.querySelectorAll<HTMLButtonElement>('.mini-btn')].find((b) =>
      b.textContent?.includes('Cancel'),
    )!;
    cancelBtn.click();
    expect(w.element.querySelector('.eq-resolve-panel')).toBeNull();
    w.element.querySelector<HTMLButtonElement>('.eq-pan:first-child .eq-tile')!.click();

    // Try keypad ±, /, ⌫, then enter WRONG values (3 and 9) -> error feedback
    clickDigit('3');
    clickDigit('±');
    clickDigit('±');
    clickDigit('/');
    clickDigit('⌫');
    // Switch to slot 2 by clicking second slot button
    w.element.querySelectorAll<HTMLButtonElement>('.eq-resolve-slot')[1].click();
    clickDigit('9');
    w.element.querySelector<HTMLButtonElement>('.eq-confirm-btn')!.click();
    expect(w.element.querySelector('.math-feedback.error')).not.toBeNull();

    // Fix slot 2 to 6 via keyboard Backspace + '6' + Enter!
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Backspace', bubbles: true }));
    window.dispatchEvent(new KeyboardEvent('keydown', { key: '6', bubbles: true }));
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    // Expanded to 3x and +6!
    expect(w.element.querySelectorAll('.eq-pan:first-child .eq-tile').length).toBe(2);

    // Trying to combine unlike terms (3x and +6) gives error feedback
    const leftAfterExpand = w.element.querySelectorAll<HTMLButtonElement>('.eq-pan:first-child .eq-tile');
    leftAfterExpand[0].click();
    leftAfterExpand[1].click();
    expect(w.element.querySelector('.math-feedback.error')).not.toBeNull();

    // Apply -x to both sides using op-bar x-toggle + keypad digits/±/frac/⌫
    clickOp('−');
    w.element.querySelector<HTMLButtonElement>('.eq-x-toggle')!.click();
    clickDigit('1');
    clickDigit('±');
    clickDigit('±');
    clickDigit('/');
    clickDigit('⌫');
    w.element.querySelector<HTMLButtonElement>('.eq-apply-btn')!.click();
    // Undo brings it right back!
    clickHelper('Undo');
    expect(w.element.querySelectorAll('.eq-pan:first-child .eq-tile').length).toBe(2);

    // Keyboard shortcuts on main solve bar: '-' then 'x' then 'Enter'
    window.dispatchEvent(new KeyboardEvent('keydown', { key: '-', bubbles: true }));
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'x', bubbles: true }));
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    expect(w.element.querySelectorAll('.eq-pan:first-child .eq-tile').length).toBe(3);

    // clear() & getAnswer() before solved
    w.clear();
    expect(w.getAnswer()).toEqual({ solvedEquationX: undefined });
    expect(solvedAns).toBeNull();
    w.dispose();

    // Run Teacher Demo for 2x + 3 = 11 all the way to solved + click Replay Walkthrough!
    let demoDone = false;
    const demo = createEquationSolverWidget(
      {
        left: [
          { kind: 'x', coeff: 2 },
          { kind: 'const', value: 3 },
        ],
        right: [{ kind: 'const', value: 11 }],
        targetX: 4,
      },
      'en',
      () => {
        demoDone = true;
      },
      { mode: 'teacher-demo', teacherName: 'Griselda' },
    );
    document.body.appendChild(demo.element);
    let guard = 0;
    while (!demoDone && guard++ < 40) {
      const stepBtn = demo.element.querySelector<HTMLButtonElement>('.eq-demo-step-btn');
      if (!stepBtn) break;
      stepBtn.click();
    }
    expect(demoDone).toBe(true);
    // Replay button appears after completion and resets demo cleanly!
    const replayBtn = [...demo.element.querySelectorAll<HTMLButtonElement>('.mini-btn')].find((b) =>
      b.textContent?.includes('Replay'),
    )!;
    expect(replayBtn).toBeDefined();
    replayBtn.click();
    expect(demo.element.querySelector('.eq-demo-step-btn')).not.toBeNull();
    demo.dispose();
  });

  it('completes full Written Multiplication (with carries & column addition) and Written Division (with remainder & keyboard) widgets', () => {
    // 1. Full Written Multiplication: 23 * 14 = 322
    let multAns: StructuredUserAnswer | null = null;
    const multW = createWrittenMultWidget({ a: 23, b: 14, product: 322 }, 'en', (a) => {
      multAns = a;
    });
    document.body.appendChild(multW.element);

    const tapMultKey = (k: string) => {
      [...multW.element.querySelectorAll<HTMLButtonElement>('.eq-digit-key')]
        .find((b) => b.textContent?.trim() === k)!
        .click();
    };
    const okMult = () => multW.element.querySelector<HTMLButtonElement>('.wc-ok-btn')!.click();

    // Empty submit + wrong answer error feedback -> wrong guess stays visible, next digit replaces it!
    okMult();
    expect(multW.element.querySelector('.math-feedback.error')).not.toBeNull();
    tapMultKey('9');
    tapMultKey('⌫');
    tapMultKey('9');
    okMult();
    expect(multW.element.querySelector('.math-feedback.error')).not.toBeNull();
    expect(multW.element.querySelector('.eq-resolve-slot')?.textContent).toBe('9');

    // Row 0 (1*3=3, 1*2=2): tapping '3' replaces wrong '9' automatically without needing Backspace!
    tapMultKey('3');
    expect(multW.element.querySelector('.eq-resolve-slot')?.textContent).toBe('3');
    okMult();
    window.dispatchEvent(new KeyboardEvent('keydown', { key: '2', bubbles: true }));
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));

    // Row 1 (4*3=12 -> carry pill renders!, 4*2+1=9)
    tapMultKey('1');
    tapMultKey('2');
    okMult();
    expect(multW.element.querySelector('.wc-carry-pill')).not.toBeNull();
    tapMultKey('9');
    okMult();

    // Column addition phase (0+2=2, 3+9=12 -> carry row renders!, 2+1=3)
    expect(multW.element.querySelector('.wc-mult-sum-line')).not.toBeNull();
    tapMultKey('2');
    okMult();
    tapMultKey('1');
    tapMultKey('2');
    okMult();
    tapMultKey('3');
    okMult();

    // Explicit confirm button submits { solvedWrittenResult: 322 }
    expect(multAns).toBeNull();
    multW.element.querySelector<HTMLButtonElement>('.eq-confirm-btn')!.click();
    expect(multAns).toEqual({ solvedWrittenResult: 322 });
    expect(multW.getAnswer()).toEqual({ solvedWrittenResult: 322 });
    multW.clear();
    multW.dispose();

    // 2. Written Division with Remainder (1345 : 251 = 5 R 90) + keyboard & error feedback
    let divRemAns: StructuredUserAnswer | null = null;
    const divW = createWrittenDivWidget(
      { dividend: 1345, divisor: 251, quotient: 5, remainder: 90 },
      'en',
      (a) => {
        divRemAns = a;
      },
    );
    document.body.appendChild(divW.element);

    // Wrong guess shows error feedback & stays visible; typing '5' replaces it automatically!
    window.dispatchEvent(new KeyboardEvent('keydown', { key: '6', bubbles: true }));
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    expect(divW.element.querySelector('.math-feedback.error')).not.toBeNull();
    expect(divW.element.querySelector('.eq-resolve-slot')?.textContent).toBe('6');

    // Solve via keyboard: 5 (auto-replaces 6!), 1255, 90, then Enter to confirm!
    window.dispatchEvent(new KeyboardEvent('keydown', { key: '5', bubbles: true }));
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    for (const ch of '1255') window.dispatchEvent(new KeyboardEvent('keydown', { key: ch, bubbles: true }));
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    for (const ch of '99') window.dispatchEvent(new KeyboardEvent('keydown', { key: ch, bubbles: true }));
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Backspace', bubbles: true }));
    window.dispatchEvent(new KeyboardEvent('keydown', { key: '0', bubbles: true }));
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));

    // Remainder badge displays "R 90"
    expect(divW.element.querySelector('.wc-rem-badge')?.textContent).toContain('90');
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    expect(divRemAns).toEqual({ solvedWrittenResult: 5, solvedWrittenRemainder: 90 });
    expect(divW.getAnswer()).toEqual({ solvedWrittenResult: 5 });
    divW.clear();
    divW.dispose();
  });

  it('covers Structured Math Input kinds (fraction, remainder, decimal, negative, prefix/unit, keyboard & WASD isolation)', () => {
    const tap = (root: HTMLElement, k: string) => {
      [...root.querySelectorAll<HTMLButtonElement>('.math-key')]
        .find((b) => b.textContent?.trim() === k)!
        .click();
    };

    // 1. Fraction: slot click + '/' keypad + keyboard + Enter
    let fracAns: StructuredUserAnswer | null = null;
    const frac = createStructuredMathInput({ kind: 'fraction', num: 3, den: 4 }, 'en', (a) => {
      fracAns = a;
    });
    document.body.appendChild(frac.element);
    tap(frac.element, '3');
    tap(frac.element, '/');
    tap(frac.element, '5');
    tap(frac.element, '⌫');
    window.dispatchEvent(new KeyboardEvent('keydown', { key: '4', bubbles: true }));
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    expect(fracAns).toEqual({ numText: '3', denText: '4' });
    // Clicking numerator/denominator slots directly & clear()
    const fracSlots = frac.element.querySelectorAll<HTMLElement>('.math-slot');
    fracSlots[0].click();
    fracSlots[1].click();
    frac.clear();
    expect(frac.getAnswer()).toEqual({ numText: '', denText: '' });
    frac.dispose();

    // 2. Remainder: R key, slot clicks, backspace jumping back from rem -> quot, keyboard 'r'
    let remAns: StructuredUserAnswer | null = null;
    const rem = createStructuredMathInput({ kind: 'remainder', quotient: 7, remainder: 2 }, 'en', (a) => {
      remAns = a;
    });
    document.body.appendChild(rem.element);
    tap(rem.element, '7');
    tap(rem.element, 'R');
    // Backspace when rem is empty jumps back to quot!
    tap(rem.element, '⌫');
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'r', bubbles: true }));
    window.dispatchEvent(new KeyboardEvent('keydown', { key: '2', bubbles: true }));
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    expect(remAns).toEqual({ quotientText: '7', remainderText: '2' });
    const remSlots = rem.element.querySelectorAll<HTMLElement>('.math-slot');
    remSlots[0].click();
    remSlots[1].click();
    rem.dispose();

    // 3. Decimal with prefix & unit + German comma + negative integer with ±
    let decAns: StructuredUserAnswer | null = null;
    const dec = createStructuredMathInput(
      { kind: 'decimal', numberValue: 3.5, prefix: '≈', unit: 'cm' },
      'de',
      (a) => {
        decAns = a;
      },
    );
    document.body.appendChild(dec.element);
    expect(dec.element.querySelector('.math-prefix')?.textContent).toBe('≈');
    expect(dec.element.querySelector('.math-unit')?.textContent).toBe('cm');
    tap(dec.element, '3');
    tap(dec.element, ',');
    tap(dec.element, ','); // duplicate decimal ignored
    tap(dec.element, '5');
    dec.element.querySelector<HTMLButtonElement>('.math-submit-btn')!.click();
    expect(decAns).toEqual({ text: '3,5' });
    dec.dispose();

    let negAns: StructuredUserAnswer | null = null;
    const neg = createStructuredMathInput(
      { kind: 'integer', numberValue: -12, allowNegative: true },
      'en',
      (a) => {
        negAns = a;
      },
    );
    document.body.appendChild(neg.element);
    tap(neg.element, '1');
    tap(neg.element, '2');
    tap(neg.element, '±');
    // Test WASD isolation does not leak to bubbling window listeners!
    let leakedW = false;
    const onLeak = () => {
      leakedW = true;
    };
    window.addEventListener('keydown', onLeak, false);
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'w', code: 'KeyW', bubbles: true }));
    window.removeEventListener('keydown', onLeak, false);
    expect(leakedW).toBe(false);
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    expect(negAns).toEqual({ text: '-12' });
    neg.dispose();

    // 4. Compare keyboard shortcut & Term keyboard + router delegation for equation/written-div/written-mult
    let cmpKey: StructuredUserAnswer | null = null;
    const cmp = createStructuredMathInput({ kind: 'compare', compareOp: '<' }, 'en', (a) => {
      cmpKey = a;
    });
    window.dispatchEvent(new KeyboardEvent('keydown', { key: '<', bubbles: true }));
    expect(cmpKey).toEqual({ compareOp: '<' });
    cmp.clear();
    cmp.focus();
    cmp.dispose();

    let termAns: StructuredUserAnswer | null = null;
    const term = createStructuredMathInput({ kind: 'term', termExpr: '2x-3' }, 'en', (a) => {
      termAns = a;
    });
    for (const k of ['2', 'x', '-', '3']) {
      window.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true }));
    }
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    expect(termAns).toEqual({ text: '2x-3' });
    term.dispose();

    // Delegated factories via createStructuredMathInput
    const dEq = createStructuredMathInput(
      {
        kind: 'equation',
        equationSpec: { left: [{ kind: 'x', coeff: 1 }], right: [{ kind: 'const', value: 5 }], targetX: 5 },
      },
      'en',
      () => {},
    );
    const dDiv = createStructuredMathInput(
      { kind: 'written-div', writtenDivSpec: { dividend: 24, divisor: 4, quotient: 6 } },
      'en',
      () => {},
    );
    const dMult = createStructuredMathInput(
      { kind: 'written-mult', writtenMultSpec: { a: 12, b: 11, product: 132 } },
      'en',
      () => {},
    );
    expect(dEq.element.className).toContain('eq-solver');
    expect(dDiv.element.className).toContain('wc-wrap');
    expect(dMult.element.className).toContain('wc-wrap');
    dEq.dispose();
    dDiv.dispose();
    dMult.dispose();
  });

  it('switches Equation Solver between Step-by-Step and Just x = ? mode, persists preference, handles wrong/correct mental math & hides toggle in Teacher Demo', () => {
    let ans: StructuredUserAnswer | null = null;
    const w = createEquationSolverWidget(
      {
        left: [
          { kind: 'x', coeff: 3 },
          { kind: 'const', value: -5 },
        ],
        right: [{ kind: 'const', value: 25 }],
        targetX: 10,
      },
      'en',
      (a) => {
        ans = a;
      },
    );
    document.body.appendChild(w.element);

    // Starts in Step-by-Step mode with toggle visible showing the −30% ⚡ trade-off on direct mode
    expect(w.element.querySelector('.eq-scale-board')).not.toBeNull();
    const directToggle = w.element.querySelector<HTMLButtonElement>('[data-eq-mode="direct"]')!;
    expect(directToggle).not.toBeNull();
    expect(directToggle.textContent).toContain('−30% ⚡');
    directToggle.click();

    // Now in "Just x = ?" mode showing equation + direct keypad
    expect(w.element.querySelector('.eq-direct-equation')?.textContent).toContain('3x');
    expect(w.element.querySelector('.eq-scale-board')).toBeNull();

    // Empty submit gives friendly error
    w.element.querySelector<HTMLButtonElement>('.eq-direct-submit-btn')!.click();
    expect(w.element.querySelector('.math-feedback.error')).not.toBeNull();

    // Wrong guess (7) shows error + Switch to Step-by-Step nudge button, and stays visible until replaced!
    const tapKey = (k: string) => {
      [...w.element.querySelectorAll<HTMLButtonElement>('.eq-digit-key')]
        .find((b) => b.textContent?.trim() === k)!
        .click();
    };
    tapKey('7');
    w.element.querySelector<HTMLButtonElement>('.eq-direct-submit-btn')!.click();
    expect(w.element.querySelector('.math-feedback.error')).not.toBeNull();
    expect(w.element.querySelector('.eq-direct-slot')?.textContent).toBe('7');
    expect(w.element.querySelector('.eq-direct-nudge-btn')).not.toBeNull();

    // Typing '1' then '0' automatically replaces wrong '7' -> '10', Enter submits!
    window.dispatchEvent(new KeyboardEvent('keydown', { key: '1', bubbles: true }));
    expect(w.element.querySelector('.eq-direct-slot')?.textContent).toBe('1');
    window.dispatchEvent(new KeyboardEvent('keydown', { key: '0', bubbles: true }));
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    expect(ans).toEqual({ solvedEquationX: 10, equationSolveMode: 'direct' });
    w.dispose();

    // Preference persisted in localStorage: next equation opens directly in "Just x = ?" mode!
    const w2 = createEquationSolverWidget(
      {
        left: [{ kind: 'x', coeff: 2 }],
        right: [{ kind: 'const', value: 14 }],
        targetX: 7,
      },
      'de',
      () => {},
    );
    document.body.appendChild(w2.element);
    expect(w2.element.querySelector('.eq-direct-panel')).not.toBeNull();
    // Can switch back to Step-by-Step in 1 tap!
    w2.element.querySelector<HTMLButtonElement>('[data-eq-mode="steps"]')!.click();
    expect(w2.element.querySelector('.eq-scale-board')).not.toBeNull();
    w2.dispose();

    // Teacher Demo always stays Step-by-Step and never shows the mode toggle!
    const demo = createEquationSolverWidget(
      {
        left: [{ kind: 'x', coeff: 2 }],
        right: [{ kind: 'const', value: 14 }],
        targetX: 7,
      },
      'en',
      () => {},
      { mode: 'teacher-demo', teacherName: 'Griselda' },
    );
    expect(demo.element.querySelector('.eq-mode-toggle')).toBeNull();
    expect(demo.element.querySelector('.eq-scale-board')).not.toBeNull();
    demo.dispose();
  });

  it('reduces Algebra spell power live in Just x = ? mode, enforces Monster Immunity Gates & adapts Boss Shields', () => {
    const pacing = new AdaptivePacingEngine(CURRICULUM_SPELLS.length);
    pacing.reset();
    const eqIdx = findGlobalSpellIndex(CURRICULUM_SPELLS, 'g7-equations');
    pacing.learnedSpellIds.add('g1-add-10');
    pacing.learnedSpellIds.add('g4-big-div');
    pacing.learnedSpellIds.add('g7-equations');
    pacing.trackProgress.set('algebra', {
      rungIndex: 3,
      intensity: 0,
      velocity: 1.0,
      trials: 1,
      bestRungIndex: 3,
    });

    const story = new StoryModalUI(document.body, pacing, {
      onOpenChanged: vi.fn(),
      onCollarEnchanted: vi.fn(),
      onDummyCastVisual: vi.fn(),
      onMonsterDefeated: vi.fn(),
      onMiniBossHitVisual: vi.fn(),
      onMiniBossDefeated: vi.fn(),
      onBossHitVisual: vi.fn(),
      onBossDefeated: vi.fn(),
      onAppearanceChanged: vi.fn(),
      onChapter2Started: vi.fn(),
      onCodeLockBroken: vi.fn(),
      onChapter2BossHitVisual: vi.fn(),
      onChapter2BossDefeated: vi.fn(),
      onStoryReset: vi.fn(),
      onStoryUpdated: vi.fn(),
      onSoundSuccess: vi.fn(),
      onSoundClick: vi.fn(),
    });

    // 1. Against a 70 HP neutral monster, Step-by-Step deals ⚡ 74 (passes gate), switching to Just x = ? drops to ⚡ 52 (< 70 HP)!
    story.openMonsterBattle('m-eq', { de: 'Waagen-Geist', en: 'Scale Ghost' }, 70);
    document.querySelector<HTMLButtonElement>('.track-picker-trigger')!.click();
    const algebraChip = [...document.querySelectorAll<HTMLButtonElement>('.track-chip')].find(
      (b) => b.textContent?.includes('⚖️'),
    )!;
    algebraChip.click();

    expect(document.querySelector('.intensity-pill')?.textContent).toContain('⚡ 74');
    expect(document.querySelector('.eq-scale-board')).not.toBeNull();

    // Switch to "Just x = ? (−30% ⚡)": power drops to ⚡ 52 < ❤️ 70, triggering gate + 1-tap recovery button!
    document.querySelector<HTMLButtonElement>('[data-eq-mode="direct"]')!.click();
    expect(document.querySelector('.intensity-pill')?.textContent).toContain('⚡ 52');
    expect(document.querySelector('.math-feedback.error')?.textContent).toContain('⚡ 52 < ❤️ 70');
    const recoverBtn = document.querySelector<HTMLButtonElement>('.eq-switch-steps-btn')!;
    expect(recoverBtn).not.toBeNull();

    // Clicking the recovery button restores Step-by-Step mode (⚡ 74) and re-opens the balance scale!
    recoverBtn.click();
    expect(document.querySelector('.intensity-pill')?.textContent).toContain('⚡ 74');
    expect(document.querySelector('.eq-scale-board')).not.toBeNull();
    story.close();

    // 2. Monster Immunity Gate: Harbor Mist Crab is 🛡️ IMMUNE to Algebra (⚖️) and 💥 WEAK to Division (➗)!
    story.openMonsterBattle('m-dock-crab', { de: 'Nebelkrabbe', en: 'Mist Crab' }, 12, 'crab');
    expect(document.querySelector('.affinity-strip')).not.toBeNull();
    // Try forcing Algebra onto the Crab -> Immunity Shield Gate blocks it with 1-tap weak spell switches!
    document.querySelector<HTMLButtonElement>('.track-picker-trigger')!.click();
    [...document.querySelectorAll<HTMLButtonElement>('.track-chip')]
      .find((b) => b.textContent?.includes('⚖️'))!
      .click();
    expect(document.querySelector('.immune-gate-card')).not.toBeNull();
    expect(document.querySelector('.eq-scale-board')).toBeNull();
    // Clicking the 1-tap 💥 switch button jumps to a weak spell and removes the gate!
    document.querySelector<HTMLButtonElement>('.immune-switch-btn')!.click();
    expect(document.querySelector('.immune-gate-card')).toBeNull();
    expect(document.querySelector('.intensity-pill')?.textContent).toContain('💥');
    story.close();

    // 3. In a 40 HP neutral battle, toggling between Step-by-Step (⚡ 74) and Direct (⚡ 52) updates power live in-place!
    story.openMonsterBattle('m-neutral', { de: 'Geist', en: 'Ghost' }, 40);
    document.querySelector<HTMLButtonElement>('.track-picker-trigger')!.click();
    [...document.querySelectorAll<HTMLButtonElement>('.track-chip')]
      .find((b) => b.textContent?.includes('⚖️'))!
      .click();
    expect(document.querySelector('.intensity-pill')?.textContent).toContain('⚡ 74');
    document.querySelector<HTMLButtonElement>('[data-eq-mode="direct"]')!.click();
    expect(document.querySelector('.intensity-pill')?.textContent).toContain('⚡ 52');
    expect(document.querySelector('.eq-direct-panel')).not.toBeNull();
    document.querySelector<HTMLButtonElement>('[data-eq-mode="steps"]')!.click();
    expect(document.querySelector('.intensity-pill')?.textContent).toContain('⚡ 74');
    expect(eqIdx).toBeGreaterThan(0);
    story.close();

    // 4. Mini-Boss Adapting Shield: shows glowing 💥 Weakness (2×) right at start!
    story.openMiniBossBattle('docks', { de: 'Riesenkrabbe', en: 'Giant Crab' });
    expect(document.querySelector('.affinity-pill-weak')?.textContent).toContain('2×');
    story.close();

    // 5. Grade Range Picker on Prologue Start Screen & inside Spellbook!
    pacing.reset();
    story.openPrologue();
    const minSel = document.querySelector<HTMLSelectElement>('[data-grade-bound="min"]')!;
    const maxSel = document.querySelector<HTMLSelectElement>('[data-grade-bound="max"]')!;
    expect(minSel).not.toBeNull();
    expect(maxSel).not.toBeNull();
    // Set Grades 2..4 via Prologue selects
    minSel.value = '2';
    minSel.dispatchEvent(new Event('change'));
    document.querySelector<HTMLSelectElement>('[data-grade-bound="max"]')!.value = '4';
    document.querySelector<HTMLSelectElement>('[data-grade-bound="max"]')!.dispatchEvent(new Event('change'));
    expect(pacing.minGrade).toBe(2);
    expect(pacing.maxGrade).toBe(4);
    story.close();

    // Opening Spellbook reflects Grades 2..4 in the Skill Tree and lets you change it inside ⚙️ Settings!
    const preview = new CurriculumPreviewUI(document.body, {});
    preview.open('graph');
    const grimoireEl = document.getElementById('grimoire-overlay')!;
    const expectedGr2to4 = CURRICULUM_SPELLS.filter((s) => s.grade >= 2 && s.grade <= 4).length;
    expect(grimoireEl.querySelectorAll('.svg-graph-node').length).toBe(expectedGr2to4);
    // Open ⚙️ Settings and change maxGrade to 5, then return to Skill Tree!
    grimoireEl.querySelector<HTMLButtonElement>('.grimoire-settings-btn')!.click();
    const sbMax = grimoireEl.querySelector<HTMLSelectElement>('[data-grade-bound="max"]')!;
    sbMax.value = '5';
    sbMax.dispatchEvent(new Event('change'));
    grimoireEl.querySelector<HTMLButtonElement>('.grimoire-tab')!.click();
    const expectedGr2to5 = CURRICULUM_SPELLS.filter((s) => s.grade >= 2 && s.grade <= 5).length;
    expect(grimoireEl.querySelectorAll('.svg-graph-node').length).toBe(expectedGr2to5);
    preview.close();
    pacing.reset();
  });

  it('supports Step-by-Step interactive tiles (and Direct toggle) across higher-level Algebra (g7-terms, g7-expand-factor & g7-equations)', () => {
    const g7Terms = CURRICULUM_SPELLS.find((s) => s.id === 'g7-terms')!;
    const g7Expand = CURRICULUM_SPELLS.find((s) => s.id === 'g7-expand-factor')!;
    const g7Eq = CURRICULUM_SPELLS.find((s) => s.id === 'g7-equations')!;

    // 1. g7-terms (-1, 0, +1) & g7-expand-factor (-1, 0, +2) all provide interactive termTiles!
    for (const lvl of [-1, 0, 1] as const) {
      expect(g7Terms.generate(lvl).expected.termTiles?.length).toBeGreaterThanOrEqual(2);
    }
    for (const lvl of [-1, 0, 2] as const) {
      expect(g7Expand.generate(lvl).expected.termTiles?.length).toBeGreaterThanOrEqual(1);
    }

    // 2. Step-by-Step widget solves 4(x + 2) − 2(x − 3) -> 2x + 14!
    let termAns: StructuredUserAnswer | null = null;
    const tw = createStructuredMathInput(
      {
        kind: 'term',
        termExpr: '2x + 14',
        termTiles: [
          { kind: 'bracket', mult: 4, xCoeff: 1, constVal: 2 },
          { kind: 'bracket', mult: -2, xCoeff: 1, constVal: -3 },
        ],
      },
      'en',
      (a) => {
        termAns = a;
      },
    );
    document.body.appendChild(tw.element);
    expect(tw.element.querySelector('.eq-term-board')).not.toBeNull();
    expect(tw.element.querySelector('[data-term-mode="steps"]')).not.toBeNull();
    expect(tw.element.querySelector('[data-term-mode="direct"]')).not.toBeNull();

    const tapDigit = (d: string) => {
      const btn = [...tw.element.querySelectorAll<HTMLButtonElement>('.eq-digit-key')].find(
        (b) => b.textContent?.trim() === d,
      )!;
      btn.click();
    };
    // Expand first bracket: 4(x + 2) -> 4x + 8
    tw.element.querySelectorAll<HTMLButtonElement>('.eq-tile')[0].click();
    tapDigit('4');
    tw.element.querySelectorAll<HTMLButtonElement>('.eq-resolve-slot')[1].click();
    tapDigit('8');
    tw.element.querySelector<HTMLButtonElement>('.eq-confirm-btn')!.click();

    // Expand second bracket: −2(x − 3) -> -2x + 6
    tw.element.querySelectorAll<HTMLButtonElement>('.eq-tile')[2].click();
    tapDigit('2');
    tapDigit('±');
    tw.element.querySelectorAll<HTMLButtonElement>('.eq-resolve-slot')[1].click();
    tapDigit('6');
    tw.element.querySelector<HTMLButtonElement>('.eq-confirm-btn')!.click();

    // Combine 4x & −2x -> 2x
    let tiles = tw.element.querySelectorAll<HTMLButtonElement>('.eq-tile');
    tiles[0].click();
    tiles[2].click();
    tapDigit('2');
    tw.element.querySelector<HTMLButtonElement>('.eq-confirm-btn')!.click();

    // Combine +8 & +6 -> 14
    tiles = tw.element.querySelectorAll<HTMLButtonElement>('.eq-tile');
    tiles[1].click();
    tiles[2].click();
    tapDigit('1');
    tapDigit('4');
    tw.element.querySelector<HTMLButtonElement>('.eq-confirm-btn')!.click();

    // Confirm simplified term!
    tw.element.querySelector<HTMLButtonElement>('.eq-confirm-btn')!.click();
    expect(termAns).toEqual({ text: '2x + 14' });
    tw.dispose();

    // 3. All 4 intensities of g7-equations (-1..+2) render the full visual tilting Balance Scale + Card Tray!
    for (const lvl of [-1, 0, 1, 2] as const) {
      const r = g7Eq.generate(lvl);
      const ew = createStructuredMathInput(r.expected, 'en', () => {});
      expect(ew.element.querySelector('.eq-scale-board')).not.toBeNull();
      expect(ew.element.querySelector('.eq-scale-svg')).not.toBeNull();
      expect(ew.element.querySelector('.eq-tray-panel')).not.toBeNull();
      ew.dispose();
    }
  });
});
