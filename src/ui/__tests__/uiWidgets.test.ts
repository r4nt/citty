// @vitest-environment happy-dom
import { beforeEach, describe, expect, it, vi } from 'vitest';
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
import { renderInteractiveSkillGraph } from '../skillGraphView';
import { StoryModalUI } from '../storyModal';
import { createWrittenDivWidget, createWrittenMultWidget } from '../writtenCalcWidget';

beforeEach(() => {
  document.body.innerHTML = '';
  localStorage.clear();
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
    expect(pills[1].textContent).toContain('+2 ⚡');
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

    // Phase 2: Balance Scale — verify NO operation button is preselected!
    const activeOps = widget.element.querySelectorAll('.eq-op-btn.active');
    expect(activeOps.length).toBe(0);

    // Select "−" op, type 4, apply to both sides
    const minusOp = [...widget.element.querySelectorAll<HTMLButtonElement>('.eq-op-btn')].find(
      (b) => b.textContent?.trim() === '−',
    )!;
    minusOp.click();
    const clickDigitKey = (k: string) => {
      const btn = [...widget.element.querySelectorAll<HTMLButtonElement>('.eq-digit-key')].find(
        (b) => b.textContent?.trim() === k,
      )!;
      btn.click();
    };
    clickDigitKey('4');
    widget.element.querySelector<HTMLButtonElement>('.eq-apply-btn')!.click();

    // Cancel +4 and −4 on left pan -> enter 0 -> confirm!
    const leftTiles = widget.element.querySelectorAll<HTMLButtonElement>(
      '.eq-pan:first-child .eq-tile',
    );
    leftTiles[1].click();
    leftTiles[2].click();
    const enterResolveResult = (digits: string) => {
      for (const ch of digits) clickDigitKey(ch);
      widget.element.querySelector<HTMLButtonElement>('.eq-confirm-btn')!.click();
    };
    enterResolveResult('0');

    // Combine 11 and −4 on right pan -> enter 7 -> confirm!
    const rightTiles = widget.element.querySelectorAll<HTMLButtonElement>(
      '.eq-pan:last-child .eq-tile',
    );
    rightTiles[0].click();
    rightTiles[1].click();
    enterResolveResult('7');

    // Solved state must WAIT for explicit "Check & Confirm" click!
    expect(submitted).toBeNull();
    const confirmBtn = widget.element.querySelector<HTMLButtonElement>('.eq-confirm-btn')!;
    expect(confirmBtn).not.toBeNull();
    confirmBtn.click();
    expect(submitted).toEqual({ solvedEquationX: 7 });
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
    graphEl.querySelector<HTMLButtonElement>('[data-action="edge-toggle"]')!.click();
    graphEl.querySelector<HTMLButtonElement>('[data-action="zoom-in"]')!.click();
    graphEl
      .querySelector<SVGGElement>('g.svg-graph-node')!
      .dispatchEvent(new MouseEvent('click', { bubbles: true }));
    graphEl.querySelector<HTMLButtonElement>('.graph-inspector .mini-btn-primary')!.click();
    expect(learnedIdx).toBeGreaterThanOrEqual(0);

    // 2. Spellbook Preview Modal (Adaptive -> Browser -> Battle -> Graph -> Map)
    const pacing = new AdaptivePacingEngine(CURRICULUM_SPELLS.length);
    pacing.reset();
    const preview = new CurriculumPreviewUI(document.body, {
      onSoundClick: vi.fn(),
      onSoundSuccess: vi.fn(),
    });
    preview.open('adaptive');
    expect(preview.isOpened()).toBe(true);
    // Switch tabs cleanly
    const tabs = document.querySelectorAll<HTMLButtonElement>('.grimoire-tab');
    expect(tabs.length).toBe(5);
    tabs[3].click(); // All Spells browser
    expect(document.querySelectorAll('.curriculum-card').length).toBe(CURRICULUM_SPELLS.length);
    tabs[4].click(); // Battle Sandbox
    expect(document.querySelector('.practice-mode-toggle')).not.toBeNull();
    preview.close();
    expect(preview.isOpened()).toBe(false);

    // 3. Story Modal: Boutique + Roaming Monster Battle (+2 ⚡ Story Toggle!) + Teacher Lesson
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
    expect(document.querySelector('.practice-mode-toggle')).not.toBeNull();
    // Toggle Story Puzzle (+2 ⚡): power rises from ⚡ 5 -> ⚡ 7!
    const beforePill = document.querySelector('.intensity-pill')!.textContent!;
    expect(beforePill).toContain('⚡ 5');
    document.querySelectorAll<HTMLButtonElement>('.practice-mode-pill')[1].click();
    const afterPill = document.querySelector('.intensity-pill')!.textContent!;
    expect(afterPill).toContain('⚡ 7');

    // Open Teacher Lesson & verify category pill renders
    const eqIdx = findGlobalSpellIndex(CURRICULUM_SPELLS, 'g7-equations');
    expect(eqIdx).toBeGreaterThan(0);
    story.openTeacher({ de: 'Mortimer', en: 'Mortimer' }, { de: 'Haus', en: 'Cottage' });
    expect(document.querySelectorAll('.spell-choice-card').length).toBeGreaterThan(0);
    document.querySelector<HTMLButtonElement>('.spell-choice-card')!.click();
    expect(document.querySelector('.spell-category-pill')).not.toBeNull();
    story.close();
  });
});
