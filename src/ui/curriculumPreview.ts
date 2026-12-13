import { getLang, onLangChange, pick, toggleLang, UI_STRINGS } from '../i18n/strings';
import { CURRICULUM_SPELLS } from '../math/curriculum';
import { AdaptivePacingEngine } from '../math/pacing';
import {
  computeSpellPower,
  IntensityLevel,
  MathRiddle,
  SkullRating,
  SpellDef,
} from '../math/types';
import { StructuredUserAnswer, validateAnswer } from '../math/validator';
import { renderDiagramSVG } from './diagrams';
import { createStructuredMathInput, StructuredInputWidget } from './mathInput';

type PreviewTab = 'adaptive' | 'browser' | 'battle';
type LessonStage = 'lesson' | 'dummy' | 'rate';

interface MonsterPreset {
  name: { de: string; en: string };
  life: number;
  emoji: string;
}

interface BossPreset {
  name: { de: string; en: string };
  chapter: number;
  maxHp: number;
  maxTurns: number;
  maxMistakes: number;
  emoji: string;
}

const MONSTER_PRESETS: readonly MonsterPreset[] = [
  { name: { de: 'Schattenschleim', en: 'Shadow Slime' }, life: 3, emoji: '👾' },
  { name: { de: 'Laternenfledermaus', en: 'Lantern Bat' }, life: 8, emoji: '🦇' },
  { name: { de: 'Hafen-Geisterratte', en: 'Dock Ghost-Rat' }, life: 16, emoji: '🐀' },
  { name: { de: 'Knochenwicht', en: 'Bone Imp' }, life: 32, emoji: '💀' },
  { name: { de: 'Kristall-Gargoyle', en: 'Crystal Gargoyle' }, life: 60, emoji: '🗿' },
];

const BOSS_PRESETS: readonly BossPreset[] = [
  {
    name: { de: 'Dornenschatten (Kap. 1)', en: 'Bramble Shade (Ch. 1)' },
    chapter: 1,
    maxHp: 15,
    maxTurns: 5,
    maxMistakes: 2,
    emoji: '🌿',
  },
  {
    name: { de: 'Kopfstein-Kobold (Kap. 2)', en: 'Cobblestone Gremlin (Ch. 2)' },
    chapter: 2,
    maxHp: 32,
    maxTurns: 4,
    maxMistakes: 2,
    emoji: '👹',
  },
  {
    name: { de: 'Baron Unter-Null (Kap. 5)', en: 'Baron Sub-Zero (Ch. 5)' },
    chapter: 5,
    maxHp: 140,
    maxTurns: 4,
    maxMistakes: 2,
    emoji: '🥶',
  },
  {
    name: { de: 'Erzmagier Umbra (Kap. 7)', en: 'Archmage Umbra (Ch. 7)' },
    chapter: 7,
    maxHp: 280,
    maxTurns: 4,
    maxMistakes: 2,
    emoji: '🧙',
  },
];

export interface CurriculumPreviewCallbacks {
  onOpenChanged?: (isOpen: boolean) => void;
  onSoundSuccess?: () => void;
  onSoundClick?: () => void;
}

export class CurriculumPreviewUI {
  readonly pacing = new AdaptivePacingEngine(CURRICULUM_SPELLS.length);

  private readonly overlay: HTMLDivElement;
  private readonly bodyEl: HTMLDivElement;
  private readonly metaEl: HTMLDivElement;
  private readonly tabsEl: HTMLDivElement;
  private readonly titleEl: HTMLHeadingElement;
  private readonly langBtn: HTMLButtonElement;

  private isOpen = false;
  private activeTab: PreviewTab = 'adaptive';

  // Lesson & Dummy state
  private activeSpellIndex = 0;
  private stage: LessonStage = 'lesson';
  private cardIndex = 0;
  private currentIntensity: IntensityLevel = 0;
  private currentRiddle: MathRiddle | null = null;
  private riddleStartMs = 0;
  private riddleRetries = 0;
  private lastSolveSeconds = 0;
  private lastSpellPower = 0;
  private lastFeedback: { kind: 'error' | 'info' | 'success'; text: string } | null = null;
  private activeInput: StructuredInputWidget | null = null;

  // Battle sandbox state
  private battleMode: 'monster' | 'boss' = 'monster';
  private monsterIdx = 0;
  private bossIdx = 0;
  private battleSpellIdx = 0;
  private battleIntensity: IntensityLevel = 0;
  private battleRiddle: MathRiddle | null = null;
  private bossHp = 15;
  private bossTurnsLeft = 5;
  private bossMistakesLeft = 2;
  private battleOutcome: 'playing' | 'won' | 'overkill' | 'lost-turns' | 'lost-mistakes' = 'playing';
  private battleFeedback: { kind: 'error' | 'info' | 'success'; text: string } | null = null;

  constructor(
    parent: HTMLElement,
    private readonly callbacks: CurriculumPreviewCallbacks = {},
  ) {
    this.overlay = document.createElement('div');
    this.overlay.id = 'grimoire-overlay';
    this.overlay.className = 'overlay grimoire-overlay hidden';

    const panel = document.createElement('div');
    panel.className = 'grimoire-panel';

    // Header
    const header = document.createElement('div');
    header.className = 'grimoire-header';

    const titleWrap = document.createElement('div');
    titleWrap.className = 'grimoire-title-wrap';
    this.titleEl = document.createElement('h2');
    this.titleEl.className = 'grimoire-title';
    this.metaEl = document.createElement('div');
    this.metaEl.className = 'grimoire-meta';
    titleWrap.append(this.titleEl, this.metaEl);

    const headerActions = document.createElement('div');
    headerActions.className = 'grimoire-header-actions';

    this.langBtn = document.createElement('button');
    this.langBtn.type = 'button';
    this.langBtn.className = 'icon-btn grimoire-lang-btn';
    this.langBtn.addEventListener('click', () => {
      toggleLang();
    });

    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'icon-btn';
    closeBtn.textContent = '✕';
    closeBtn.setAttribute('aria-label', 'Close');
    closeBtn.addEventListener('click', () => this.close());

    headerActions.append(this.langBtn, closeBtn);
    header.append(titleWrap, headerActions);

    this.tabsEl = document.createElement('div');
    this.tabsEl.className = 'grimoire-tabs';

    this.bodyEl = document.createElement('div');
    this.bodyEl.className = 'grimoire-body';

    panel.append(header, this.tabsEl, this.bodyEl);
    this.overlay.appendChild(panel);
    parent.appendChild(this.overlay);

    // Close on Escape
    window.addEventListener('keydown', (e) => {
      if (this.isOpen && e.code === 'Escape') {
        e.preventDefault();
        this.close();
      }
    });

    onLangChange(() => {
      if (this.isOpen) this.render();
    });
  }

  open(tab?: PreviewTab): void {
    if (tab) this.activeTab = tab;
    this.isOpen = true;
    this.overlay.classList.remove('hidden');
    this.callbacks.onOpenChanged?.(true);
    this.render();
  }

  close(): void {
    if (!this.isOpen) return;
    this.isOpen = false;
    this.disposeInput();
    this.overlay.classList.add('hidden');
    this.callbacks.onOpenChanged?.(false);
  }

  isOpened(): boolean {
    return this.isOpen;
  }

  private disposeInput(): void {
    this.activeInput?.dispose();
    this.activeInput = null;
  }

  private startLesson(spellIndex: number, startAtDummy = false, intensity?: IntensityLevel): void {
    this.activeSpellIndex = Math.max(0, Math.min(CURRICULUM_SPELLS.length - 1, spellIndex));
    const spell = CURRICULUM_SPELLS[this.activeSpellIndex];
    this.currentIntensity = intensity ?? this.pacing.getIntensity(spell.id);
    this.cardIndex = 0;
    this.lastFeedback = null;
    if (startAtDummy) {
      this.enterDummyStage();
    } else {
      this.stage = 'lesson';
      this.currentRiddle = null;
      this.render();
    }
  }

  private enterDummyStage(): void {
    const spell = CURRICULUM_SPELLS[this.activeSpellIndex];
    this.stage = 'dummy';
    this.currentRiddle = spell.generate(this.currentIntensity);
    this.riddleStartMs = performance.now();
    this.riddleRetries = 0;
    this.lastFeedback = null;
    this.render();
  }

  private startBattle(): void {
    this.battleOutcome = 'playing';
    this.battleFeedback = null;
    if (this.battleMode === 'boss') {
      const boss = BOSS_PRESETS[this.bossIdx];
      this.bossHp = boss.maxHp;
      this.bossTurnsLeft = boss.maxTurns;
      this.bossMistakesLeft = boss.maxMistakes;
    }
    this.battleRiddle = null;
    this.render();
  }

  private render(): void {
    this.disposeInput();
    const lang = getLang();

    this.titleEl.textContent = pick(UI_STRINGS.previewTitle, lang);
    this.langBtn.textContent = lang === 'de' ? 'DE / EN' : 'EN / DE';
    this.metaEl.innerHTML = `
      <span class="grimoire-badge">${pick(UI_STRINGS.collarLabel, lang)} Lv. ${this.pacing.collarLevel}</span>
      <span class="grimoire-badge grimoire-badge-gold">✦ ${this.pacing.starlightSparks} ${pick(UI_STRINGS.sparksLabel, lang)}</span>
    `;

    // Tabs
    this.tabsEl.innerHTML = '';
    const tabs: { id: PreviewTab; label: string }[] = [
      { id: 'adaptive', label: pick(UI_STRINGS.tabAdaptive, lang) },
      { id: 'browser', label: pick(UI_STRINGS.tabBrowser, lang) },
      { id: 'battle', label: pick(UI_STRINGS.tabBattle, lang) },
    ];
    for (const t of tabs) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `grimoire-tab ${this.activeTab === t.id ? 'active' : ''}`;
      btn.textContent = t.label;
      btn.addEventListener('click', () => {
        this.activeTab = t.id;
        if (t.id === 'battle' && this.battleRiddle === null && this.battleOutcome === 'playing') {
          this.startBattle();
          return;
        }
        this.render();
      });
      this.tabsEl.appendChild(btn);
    }

    this.bodyEl.innerHTML = '';
    if (this.activeTab === 'adaptive') {
      this.renderAdaptiveTab();
    } else if (this.activeTab === 'browser') {
      this.renderBrowserTab();
    } else {
      this.renderBattleTab();
    }
  }

  private renderIntensityDial(
    basePower: number,
    intensity: IntensityLevel,
    onChange: (next: IntensityLevel) => void,
  ): HTMLElement {
    const lang = getLang();
    const wrap = document.createElement('div');
    wrap.className = 'intensity-dial';

    const label = document.createElement('span');
    label.className = 'intensity-label';
    label.textContent = pick(UI_STRINGS.intensityLabel, lang);

    const minus = document.createElement('button');
    minus.type = 'button';
    minus.className = 'dial-btn';
    minus.textContent = '−';
    minus.disabled = intensity <= -1;
    minus.addEventListener('click', () => {
      if (intensity > -1) onChange((intensity - 1) as IntensityLevel);
    });

    const pill = document.createElement('span');
    pill.className = 'intensity-pill';
    const power = computeSpellPower(basePower, intensity);
    const nameKey = String(intensity) as '-1' | '0' | '1' | '2';
    pill.textContent = `${pick(UI_STRINGS.intensityNames[nameKey], lang)} · ⚡ ${power}`;

    const plus = document.createElement('button');
    plus.type = 'button';
    plus.className = 'dial-btn';
    plus.textContent = '+';
    plus.disabled = intensity >= 2;
    plus.addEventListener('click', () => {
      if (intensity < 2) onChange((intensity + 1) as IntensityLevel);
    });

    wrap.append(label, minus, pill, plus);
    return wrap;
  }

  private renderAdaptiveTab(): void {
    const lang = getLang();
    const spell = CURRICULUM_SPELLS[this.activeSpellIndex];

    // Adaptive pacing status bar
    const paceBar = document.createElement('div');
    paceBar.className = 'pace-banner';
    paceBar.innerHTML = `
      <div class="pace-banner-top">
        <strong>${pick(UI_STRINGS.pacingStatus, lang)}</strong>
        <span class="pace-pill">${pick(UI_STRINGS.gradeLabel, lang)} ${spell.grade} · #${this.activeSpellIndex + 1}/${CURRICULUM_SPELLS.length} · ×${this.pacing.stepVelocity.toFixed(2)}</span>
      </div>
      <div class="pace-reason">${pick(this.pacing.lastReason, lang)}</div>
    `;
    const resetBtn = document.createElement('button');
    resetBtn.type = 'button';
    resetBtn.className = 'link-btn';
    resetBtn.textContent = pick(UI_STRINGS.resetPace, lang);
    resetBtn.addEventListener('click', () => {
      this.pacing.reset();
      this.startLesson(0, false, 0);
    });
    paceBar.querySelector('.pace-banner-top')!.appendChild(resetBtn);
    this.bodyEl.appendChild(paceBar);

    // Spell card header
    const spellCard = document.createElement('div');
    spellCard.className = 'spell-stage-card';
    spellCard.style.setProperty('--spell-accent', spell.accentColor);

    const power = computeSpellPower(spell.basePower, this.currentIntensity);
    const head = document.createElement('div');
    head.className = 'spell-stage-head';
    head.innerHTML = `
      <div>
        <div class="spell-topic">${pick(spell.topic, lang)}</div>
        <h3 class="spell-name">${pick(spell.name, lang)}</h3>
        <div class="spell-teacher">${pick(UI_STRINGS.teacherLabel, lang)}: <strong>${pick(spell.teacherName, lang)}</strong> · ${pick(spell.teacherShop, lang)}</div>
      </div>
      <div class="spell-power-chip">⚡ ${power}</div>
    `;
    spellCard.appendChild(head);

    if (this.stage === 'lesson') {
      this.renderLessonStage(spell, spellCard);
    } else if (this.stage === 'dummy') {
      this.renderDummyStage(spell, spellCard);
    } else {
      this.renderRateStage(spell, spellCard);
    }

    this.bodyEl.appendChild(spellCard);
  }

  private renderLessonStage(spell: SpellDef, container: HTMLElement): void {
    const lang = getLang();
    const card = spell.explanationCards[this.cardIndex];

    const stepBadge = document.createElement('div');
    stepBadge.className = 'lesson-step-badge';
    stepBadge.textContent = `${pick(UI_STRINGS.stepOf, lang)} ${this.cardIndex + 1} / ${spell.explanationCards.length}`;
    container.appendChild(stepBadge);

    if (card.diagram) {
      const diagWrap = document.createElement('div');
      diagWrap.className = 'diagram-box';
      diagWrap.innerHTML = renderDiagramSVG(card.diagram, lang);
      container.appendChild(diagWrap);
    }

    const text = document.createElement('p');
    text.className = 'lesson-text';
    text.textContent = pick(card.text, lang);
    container.appendChild(text);

    // Controls row
    const actions = document.createElement('div');
    actions.className = 'lesson-actions';

    if (this.cardIndex > 0) {
      const prevBtn = document.createElement('button');
      prevBtn.type = 'button';
      prevBtn.className = 'icon-btn';
      prevBtn.textContent = pick(UI_STRINGS.prevStep, lang);
      prevBtn.addEventListener('click', () => {
        this.cardIndex -= 1;
        this.render();
      });
      actions.appendChild(prevBtn);
    }

    const declineBtn = document.createElement('button');
    declineBtn.type = 'button';
    declineBtn.className = 'icon-btn decline-btn';
    declineBtn.textContent = pick(UI_STRINGS.declineSpell, lang);
    declineBtn.addEventListener('click', () => {
      const decision = this.pacing.recordTrial(this.activeSpellIndex, {
        spellId: spell.id,
        rating: 'declined',
        solveSeconds: 0,
        expectedSeconds: 10,
        retries: 0,
      });
      this.pacing.setIntensity(spell.id, decision.recommendedIntensity);
      this.startLesson(decision.nextIndex, false, decision.recommendedIntensity);
    });
    actions.appendChild(declineBtn);

    if (this.cardIndex < spell.explanationCards.length - 1) {
      const nextBtn = document.createElement('button');
      nextBtn.type = 'button';
      nextBtn.className = 'primary-btn';
      nextBtn.textContent = pick(UI_STRINGS.nextStep, lang);
      nextBtn.addEventListener('click', () => {
        this.cardIndex += 1;
        this.render();
      });
      actions.appendChild(nextBtn);
    } else {
      const tryBtn = document.createElement('button');
      tryBtn.type = 'button';
      tryBtn.className = 'primary-btn';
      tryBtn.textContent = pick(UI_STRINGS.tryOnDummy, lang);
      tryBtn.addEventListener('click', () => this.enterDummyStage());
      actions.appendChild(tryBtn);
    }

    container.appendChild(actions);
  }

  private renderDummyStage(spell: SpellDef, container: HTMLElement): void {
    const lang = getLang();
    if (!this.currentRiddle) {
      this.currentRiddle = spell.generate(this.currentIntensity);
      this.riddleStartMs = performance.now();
    }
    const riddle = this.currentRiddle;

    const dummyHead = document.createElement('div');
    dummyHead.className = 'dummy-banner';
    dummyHead.textContent = `🎯 ${pick(UI_STRINGS.dummyTitle, lang)}`;
    container.appendChild(dummyHead);

    container.appendChild(
      this.renderIntensityDial(spell.basePower, this.currentIntensity, (next) => {
        this.currentIntensity = next;
        this.pacing.setIntensity(spell.id, next);
        this.enterDummyStage();
      }),
    );

    if (riddle.diagram) {
      const diagWrap = document.createElement('div');
      diagWrap.className = 'diagram-box';
      diagWrap.innerHTML = renderDiagramSVG(riddle.diagram, lang);
      container.appendChild(diagWrap);
    }

    const prompt = document.createElement('div');
    prompt.className = 'riddle-prompt';
    prompt.textContent = pick(riddle.prompt, lang);

    const expr = document.createElement('div');
    expr.className = 'riddle-expression';
    expr.textContent = riddle.expression;
    container.append(prompt, expr);

    if (this.lastFeedback) {
      const fb = document.createElement('div');
      fb.className = `math-feedback ${this.lastFeedback.kind}`;
      fb.textContent = this.lastFeedback.text;
      container.appendChild(fb);
    }

    const handleSubmit = (ans: StructuredUserAnswer) => {
      const res = validateAnswer(riddle.expected, ans);
      if (res.correct) {
        this.lastSolveSeconds = Math.max(0.5, (performance.now() - this.riddleStartMs) / 1000);
        this.lastSpellPower = computeSpellPower(spell.basePower, this.currentIntensity);
        this.lastFeedback =
          res.note === 'unsimplified'
            ? { kind: 'info', text: pick(UI_STRINGS.simplifyHint, lang) }
            : null;
        this.callbacks.onSoundSuccess?.();
        this.stage = 'rate';
        this.render();
      } else {
        this.riddleRetries += 1;
        this.lastFeedback = {
          kind: 'error',
          text: `${pick(UI_STRINGS.wrongTryAgain, lang)} ${pick(UI_STRINGS.hintLabel, lang)}: ${pick(riddle.hint, lang)}`,
        };
        this.render();
      }
    };

    this.activeInput = createStructuredMathInput(riddle.expected, lang, handleSubmit);
    container.appendChild(this.activeInput.element);
  }

  private renderRateStage(spell: SpellDef, container: HTMLElement): void {
    const lang = getLang();

    const hitBox = document.createElement('div');
    hitBox.className = 'dummy-hit-box';
    hitBox.innerHTML = `
      <div class="dummy-hit-title">✨ ${pick(UI_STRINGS.dummySuccess, lang)}</div>
      <div class="dummy-hit-power">⚡ ${this.lastSpellPower} ${pick(UI_STRINGS.powerLabel, lang)}</div>
    `;
    container.appendChild(hitBox);

    if (this.lastFeedback) {
      const fb = document.createElement('div');
      fb.className = `math-feedback ${this.lastFeedback.kind}`;
      fb.textContent = this.lastFeedback.text;
      container.appendChild(fb);
    }

    // Lumia the Fairy learns alongside the kitten for her Fairy Mathmagic Test!
    const fairyBox = document.createElement('div');
    fairyBox.className = 'fairy-note-box';
    fairyBox.innerHTML = `
      <div class="fairy-note-head">🧚 ${pick(UI_STRINGS.fairyExplainTitle, lang)}</div>
      <div class="fairy-note-text">${pick(spell.fairyCheckNote, lang)}</div>
    `;
    container.appendChild(fairyBox);

    // 0 / 1 / 2 Skull Rating selector
    const ratePrompt = document.createElement('div');
    ratePrompt.className = 'rate-prompt';
    ratePrompt.textContent = pick(UI_STRINGS.ratePrompt, lang);
    container.appendChild(ratePrompt);

    const skullRow = document.createElement('div');
    skullRow.className = 'skull-row';

    const ratings: { rating: SkullRating; skulls: string; label: string; cls: string }[] = [
      { rating: 0, skulls: '○○', label: pick(UI_STRINGS.skull0, lang), cls: 'skull-easy' },
      { rating: 1, skulls: '💀○', label: pick(UI_STRINGS.skull1, lang), cls: 'skull-med' },
      { rating: 2, skulls: '💀💀', label: pick(UI_STRINGS.skull2, lang), cls: 'skull-hard' },
    ];

    for (const r of ratings) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `skull-btn ${r.cls}`;
      btn.innerHTML = `<span class="skull-icons">${r.skulls}</span><span>${r.label}</span>`;
      btn.addEventListener('click', () => {
        this.callbacks.onSoundClick?.();
        const decision = this.pacing.recordTrial(this.activeSpellIndex, {
          spellId: spell.id,
          rating: r.rating,
          solveSeconds: this.lastSolveSeconds,
          expectedSeconds: this.currentRiddle?.expectedSeconds ?? 12,
          retries: this.riddleRetries,
        });
        this.startLesson(decision.nextIndex, false, decision.recommendedIntensity);
      });
      skullRow.appendChild(btn);
    }

    container.appendChild(skullRow);
  }

  private renderBrowserTab(): void {
    const lang = getLang();
    const grid = document.createElement('div');
    grid.className = 'curriculum-grid';

    CURRICULUM_SPELLS.forEach((spell, idx) => {
      const card = document.createElement('div');
      card.className = 'curriculum-card';
      card.style.setProperty('--spell-accent', spell.accentColor);

      const rating = this.pacing.spellRatings.get(spell.id);
      const ratingBadge =
        rating === 0 ? '○○' : rating === 1 ? '💀○' : rating === 2 ? '💀💀' : '';

      card.innerHTML = `
        <div class="curriculum-card-top">
          <span class="grade-chip">${pick(UI_STRINGS.gradeLabel, lang)} ${spell.grade}</span>
          <span class="power-mini">⚡ ${spell.basePower}</span>
        </div>
        <div class="curriculum-card-name">${pick(spell.name, lang)} ${ratingBadge}</div>
        <div class="curriculum-card-topic">${pick(spell.topic, lang)}</div>
        <div class="curriculum-card-teacher">${pick(spell.teacherName, lang)}</div>
      `;

      const btnRow = document.createElement('div');
      btnRow.className = 'curriculum-card-actions';

      const learnBtn = document.createElement('button');
      learnBtn.type = 'button';
      learnBtn.className = 'mini-btn mini-btn-primary';
      learnBtn.textContent = pick(UI_STRINGS.learnSpell, lang);
      learnBtn.addEventListener('click', () => {
        this.activeTab = 'adaptive';
        this.startLesson(idx, false);
      });

      const dummyBtn = document.createElement('button');
      dummyBtn.type = 'button';
      dummyBtn.className = 'mini-btn';
      dummyBtn.textContent = pick(UI_STRINGS.practiceAgain, lang);
      dummyBtn.addEventListener('click', () => {
        this.activeTab = 'adaptive';
        this.startLesson(idx, true);
      });

      btnRow.append(learnBtn, dummyBtn);
      card.appendChild(btnRow);
      grid.appendChild(card);
    });

    this.bodyEl.appendChild(grid);
  }

  private renderBattleTab(): void {
    const lang = getLang();

    // Sub-switch: Regular Monster vs Chapter Endboss
    const modeRow = document.createElement('div');
    modeRow.className = 'battle-mode-row';

    const mBtn = document.createElement('button');
    mBtn.type = 'button';
    mBtn.className = `mini-btn ${this.battleMode === 'monster' ? 'mini-btn-primary' : ''}`;
    mBtn.textContent = pick(UI_STRINGS.battleMonsterTab, lang);
    mBtn.addEventListener('click', () => {
      this.battleMode = 'monster';
      this.startBattle();
    });

    const bBtn = document.createElement('button');
    bBtn.type = 'button';
    bBtn.className = `mini-btn ${this.battleMode === 'boss' ? 'mini-btn-primary' : ''}`;
    bBtn.textContent = pick(UI_STRINGS.battleBossTab, lang);
    bBtn.addEventListener('click', () => {
      this.battleMode = 'boss';
      this.startBattle();
    });

    // Cycle enemy button
    const nextEnemy = document.createElement('button');
    nextEnemy.type = 'button';
    nextEnemy.className = 'mini-btn';
    nextEnemy.textContent = lang === 'de' ? 'Gegner wechseln ↻' : 'Switch Enemy ↻';
    nextEnemy.addEventListener('click', () => {
      if (this.battleMode === 'monster') {
        this.monsterIdx = (this.monsterIdx + 1) % MONSTER_PRESETS.length;
      } else {
        this.bossIdx = (this.bossIdx + 1) % BOSS_PRESETS.length;
      }
      this.startBattle();
    });

    modeRow.append(mBtn, bBtn, nextEnemy);
    this.bodyEl.appendChild(modeRow);

    // Enemy Status Card
    const enemyBox = document.createElement('div');
    enemyBox.className = 'battle-enemy-box';
    if (this.battleMode === 'monster') {
      const m = MONSTER_PRESETS[this.monsterIdx];
      enemyBox.innerHTML = `
        <div class="enemy-icon">${m.emoji}</div>
        <div>
          <div class="enemy-name">${pick(m.name, lang)}</div>
          <div class="enemy-stats">${pick(UI_STRINGS.monsterLife, lang)}: <strong>⚡ ${m.life}</strong> · ${lang === 'de' ? `Überkraft ab ⚡ ${m.life + 2}` : `Overkill at ⚡ ${m.life + 2}+`}</div>
        </div>
      `;
    } else {
      const boss = BOSS_PRESETS[this.bossIdx];
      const pct = Math.max(0, Math.round((this.bossHp / boss.maxHp) * 100));
      enemyBox.innerHTML = `
        <div class="enemy-icon">${boss.emoji}</div>
        <div style="flex:1">
          <div class="enemy-name">${pick(boss.name, lang)}</div>
          <div class="boss-hp-track"><div class="boss-hp-bar" style="width:${pct}%"></div></div>
          <div class="enemy-stats">
            ${pick(UI_STRINGS.bossHp, lang)}: <strong>${this.bossHp} / ${boss.maxHp}</strong> ·
            ${pick(UI_STRINGS.turnsLeft, lang)}: <strong>${this.bossTurnsLeft}</strong> ·
            ${pick(UI_STRINGS.mistakesLeft, lang)}: <strong>${this.bossMistakesLeft}</strong>
          </div>
        </div>
      `;
    }
    this.bodyEl.appendChild(enemyBox);

    // Outcome states
    if (this.battleOutcome !== 'playing') {
      const out = document.createElement('div');
      out.className = `battle-outcome ${this.battleOutcome.startsWith('lost') ? 'lost' : 'won'}`;
      if (this.battleOutcome === 'overkill') {
        out.innerHTML = `<div>🎉 ${pick(UI_STRINGS.monsterDefeated, lang)}</div><div class="overkill-text">✦ ${pick(UI_STRINGS.overkillBanner, lang)}</div>`;
      } else if (this.battleOutcome === 'won') {
        out.textContent =
          this.battleMode === 'boss'
            ? `👑 ${pick(UI_STRINGS.bossDefeated, lang)}`
            : `🎉 ${pick(UI_STRINGS.monsterDefeated, lang)}`;
      } else if (this.battleOutcome === 'lost-turns') {
        out.textContent = pick(UI_STRINGS.bossFailedTurns, lang);
      } else {
        out.textContent = pick(UI_STRINGS.bossFailedMistakes, lang);
      }

      const again = document.createElement('button');
      again.type = 'button';
      again.className = 'primary-btn';
      again.textContent = pick(UI_STRINGS.newBattle, lang);
      again.addEventListener('click', () => this.startBattle());
      out.appendChild(again);
      this.bodyEl.appendChild(out);
      return;
    }

    // Spell Picker + Intensity Dial
    const spell = CURRICULUM_SPELLS[this.battleSpellIdx];
    const power = computeSpellPower(spell.basePower, this.battleIntensity);

    const pickerRow = document.createElement('div');
    pickerRow.className = 'battle-picker-row';
    const select = document.createElement('select');
    select.className = 'battle-spell-select';
    CURRICULUM_SPELLS.forEach((s, idx) => {
      const opt = document.createElement('option');
      opt.value = String(idx);
      opt.textContent = `${pick(UI_STRINGS.gradeLabel, lang)} ${s.grade} · ${pick(s.name, lang)} (⚡ ${s.basePower})`;
      if (idx === this.battleSpellIdx) opt.selected = true;
      select.appendChild(opt);
    });
    select.addEventListener('change', () => {
      this.battleSpellIdx = Number(select.value);
      this.battleRiddle = null;
      this.battleFeedback = null;
      this.render();
    });
    pickerRow.appendChild(select);
    this.bodyEl.appendChild(pickerRow);

    this.bodyEl.appendChild(
      this.renderIntensityDial(spell.basePower, this.battleIntensity, (next) => {
        this.battleIntensity = next;
        this.battleRiddle = null;
        this.battleFeedback = null;
        this.render();
      }),
    );

    // Gate check for regular monsters!
    if (this.battleMode === 'monster') {
      const m = MONSTER_PRESETS[this.monsterIdx];
      if (power < m.life) {
        const warn = document.createElement('div');
        warn.className = 'math-feedback error';
        warn.textContent = `⚡ ${power} < ⚡ ${m.life} — ${pick(UI_STRINGS.tooWeak, lang)}`;
        this.bodyEl.appendChild(warn);
        return;
      }
    }

    if (!this.battleRiddle) {
      this.battleRiddle = spell.generate(this.battleIntensity);
    }
    const riddle = this.battleRiddle;

    const riddleCard = document.createElement('div');
    riddleCard.className = 'spell-stage-card';
    riddleCard.style.setProperty('--spell-accent', spell.accentColor);

    if (riddle.diagram) {
      const diag = document.createElement('div');
      diag.className = 'diagram-box';
      diag.innerHTML = renderDiagramSVG(riddle.diagram, lang);
      riddleCard.appendChild(diag);
    }

    const pr = document.createElement('div');
    pr.className = 'riddle-prompt';
    pr.textContent = pick(riddle.prompt, lang);
    const ex = document.createElement('div');
    ex.className = 'riddle-expression';
    ex.textContent = riddle.expression;
    riddleCard.append(pr, ex);

    if (this.battleFeedback) {
      const fb = document.createElement('div');
      fb.className = `math-feedback ${this.battleFeedback.kind}`;
      fb.textContent = this.battleFeedback.text;
      riddleCard.appendChild(fb);
    }

    this.activeInput = createStructuredMathInput(riddle.expected, lang, (ans) => {
      const res = validateAnswer(riddle.expected, ans);
      if (res.correct) {
        this.callbacks.onSoundSuccess?.();
        if (this.battleMode === 'monster') {
          const m = MONSTER_PRESETS[this.monsterIdx];
          if (power >= m.life + 2) {
            this.pacing.addSparks(2);
            this.battleOutcome = 'overkill';
          } else {
            this.battleOutcome = 'won';
          }
          this.render();
          return;
        }
        // Endboss turn resolution
        this.bossHp = Math.max(0, this.bossHp - power);
        this.bossTurnsLeft -= 1;
        this.battleRiddle = null;
        if (this.bossHp <= 0) {
          this.pacing.collarLevel = Math.max(this.pacing.collarLevel, BOSS_PRESETS[this.bossIdx].chapter + 1);
          this.battleOutcome = 'won';
        } else if (this.bossTurnsLeft <= 0) {
          this.battleOutcome = 'lost-turns';
        } else {
          this.battleFeedback = {
            kind: 'success',
            text: `⚡ −${power} HP! (${this.bossHp} HP ${lang === 'de' ? 'übrig' : 'left'})`,
          };
        }
        this.render();
      } else {
        if (this.battleMode === 'boss') {
          this.bossMistakesLeft -= 1;
          if (this.bossMistakesLeft < 0) {
            this.battleOutcome = 'lost-mistakes';
            this.render();
            return;
          }
        }
        this.battleFeedback = {
          kind: 'error',
          text: `${pick(UI_STRINGS.wrongTryAgain, lang)} ${pick(UI_STRINGS.hintLabel, lang)}: ${pick(riddle.hint, lang)}`,
        };
        this.render();
      }
    });

    riddleCard.appendChild(this.activeInput.element);
    this.bodyEl.appendChild(riddleCard);
  }
}
