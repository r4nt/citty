import { buildCacheBustedUrl, RELOAD_GUARD_KEY } from '../game/autoUpdate';
import {
  buildPlayLogExport,
  clearPlayLog,
  downloadPlayLogJson,
  getPlayEvents,
  recordPlayEvent,
  summarizePlayLog,
} from '../game/telemetry';
import { getLang, onLangChange, pick, toggleLang, UI_STRINGS } from '../i18n/strings';
import {
  CURRICULUM_SPELLS,
  findGlobalSpellIndex,
  generateWordProblem,
  getTrackForSpellId,
  hasWordProblem,
  MASTERY_CLEAN_SOLVES_REQUIRED,
} from '../math/curriculum';
import { AdaptivePacingEngine, getChallengeIntensity, SolveMasteryOutcome } from '../math/pacing';
import { IntensityLevel, MathRiddle, resolveExpr, SpellDef } from '../math/types';
import { StructuredUserAnswer, validateAnswer } from '../math/validator';
import { renderDiagramSVG } from './diagrams';
import { isDirectEquationModeActive } from './equationSolver';
import { formatMathHtml } from './lessonFormatter';
import {
  isInteractiveExpected,
  renderCharacterLessonStage,
  renderGradeRangeControl,
  renderPracticeModeToggle,
} from './lessonStage';
import { createStructuredMathInput, StructuredInputWidget } from './mathInput';
import { renderInteractiveSkillGraph } from './skillGraphView';
import type { ChapterJumpPreset } from './storyModal';

type PreviewTab = 'graph' | 'map';
type SpellSubView = 'none' | 'lesson' | 'practice' | 'practice_done' | 'challenge';

const CHALLENGE_REQUIRED_STREAK = 3;

export interface TownMapSnapshot {
  chapter?: 1 | 2;
  kittyX: number;
  kittyZ: number;
  owl: { x: number; z: number };
  pip: { x: number; z: number };
  fountain: { x: number; z: number };
  shops: { name: string; x: number; z: number }[];
  shards: { id: string; name: string; x: number; z: number; collected: boolean; color: string }[];
  codeLocks?: { id: string; name: string; x: number; z: number; unlocked: boolean; color: string }[];
  boss: { x: number; z: number; defeated: boolean };
  boss2?: { x: number; z: number; defeated: boolean };
}

export interface CurriculumPreviewCallbacks {
  onOpenChanged?: (isOpen: boolean) => void;
  onSoundSuccess?: () => void;
  onSoundClick?: () => void;
  onRestartStory?: () => void;
  onJumpChapter?: (preset: ChapterJumpPreset) => void;
  onGradeRangeChanged?: () => void;
  getMapSnapshot?: () => TownMapSnapshot | null;
}

export class CurriculumPreviewUI {
  readonly pacing = new AdaptivePacingEngine(CURRICULUM_SPELLS.length);

  private readonly overlay: HTMLDivElement;
  private readonly panelEl: HTMLDivElement;
  private readonly bodyEl: HTMLDivElement;
  private readonly metaEl: HTMLDivElement;
  private readonly tabsEl: HTMLDivElement;
  private readonly titleEl: HTMLHeadingElement;
  private readonly settingsBtn: HTMLButtonElement;
  private readonly langBtn: HTMLButtonElement;

  private isOpen = false;
  private activeTab: PreviewTab = 'graph';
  private showSettings = false;
  private subView: SpellSubView = 'none';
  private insightsToast: string | null = null;

  // Inline Lesson / Practice / Challenge-to-Skip state (launched directly from the RPG Skill Tree)
  private activeSpellIndex = 0;
  private cardIndex = 0;
  private currentIntensity: IntensityLevel = 0;
  private practiceStoryMode = false;
  private currentRiddle: MathRiddle | null = null;
  private riddleStartMs = 0;
  private riddleRetries = 0;
  private lastSpellPower = 0;
  private lastUnlockBanner: string | null = null;
  private lastFeedback: { kind: 'error' | 'info' | 'success'; text: string } | null = null;
  private challengeStreak = 0;
  private challengeMode: 'skip' | 'mastery' = 'skip';
  private challengeStoryMode = false;
  private challengeStatus: 'playing' | 'won' | 'failed' = 'playing';
  private challengeFailReason = '';
  private activeInput: StructuredInputWidget | null = null;

  constructor(
    parent: HTMLElement,
    private readonly callbacks: CurriculumPreviewCallbacks = {},
  ) {
    this.overlay = document.createElement('div');
    this.overlay.id = 'grimoire-overlay';
    this.overlay.className = 'overlay grimoire-overlay hidden';

    const panel = document.createElement('div');
    panel.className = 'grimoire-panel';
    this.panelEl = panel;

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

    this.settingsBtn = document.createElement('button');
    this.settingsBtn.type = 'button';
    this.settingsBtn.className = 'icon-btn grimoire-settings-btn';
    this.settingsBtn.textContent = '⚙️';
    this.settingsBtn.title = 'Settings, Grade Range & Play Insights / Einstellungen';
    this.settingsBtn.setAttribute('aria-label', 'Settings & Parent Tools');
    this.settingsBtn.addEventListener('click', () => {
      this.showSettings = !this.showSettings;
      if (this.showSettings) this.subView = 'none';
      this.insightsToast = null;
      this.render();
    });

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

    headerActions.append(this.settingsBtn, this.langBtn, closeBtn);

    this.tabsEl = document.createElement('div');
    this.tabsEl.className = 'grimoire-tabs';

    header.append(titleWrap, this.tabsEl, headerActions);

    this.bodyEl = document.createElement('div');
    this.bodyEl.className = 'grimoire-body';

    panel.append(header, this.bodyEl);
    this.overlay.appendChild(panel);
    parent.appendChild(this.overlay);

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

  open(tab?: PreviewTab | 'settings'): void {
    if (tab === 'settings') {
      this.showSettings = true;
      this.subView = 'none';
    } else if (tab) {
      this.activeTab = tab;
      this.showSettings = false;
      this.subView = 'none';
    } else {
      this.showSettings = false;
      this.subView = 'none';
    }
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

  private formatMasteryUnlockNote(
    spell: SpellDef,
    outcome: SolveMasteryOutcome,
    lang: 'de' | 'en',
  ): string | null {
    if (!outcome.justMastered) return null;
    const unlockedNames = outcome.newlyUnlockedIds
      .map((id) => CURRICULUM_SPELLS.find((s) => s.id === id))
      .filter((s): s is SpellDef => Boolean(s))
      .slice(0, 3)
      .map((s) => pick(s.name, lang));
    if (unlockedNames.length > 0) {
      return lang === 'de'
        ? `★ ${spell.name.de} gemeistert! Neu freigeschaltet: ${unlockedNames.join(', ')}!`
        : `★ Mastered ${spell.name.en}! Newly unlocked: ${unlockedNames.join(', ')}!`;
    }
    return lang === 'de'
      ? `★ ${spell.name.de} gemeistert! (Gold im Talentbaum)`
      : `★ Mastered ${spell.name.en}! (Gold in your Skill Tree)`;
  }

  private startLesson(spellIndex: number): void {
    this.activeSpellIndex = Math.max(0, Math.min(CURRICULUM_SPELLS.length - 1, spellIndex));
    const spell = CURRICULUM_SPELLS[this.activeSpellIndex];
    this.currentIntensity = this.pacing.getMasteryIntensity(spell.id);
    this.cardIndex = 0;
    this.lastFeedback = null;
    this.lastUnlockBanner = null;
    this.currentRiddle = null;
    this.showSettings = false;
    this.subView = 'lesson';
    this.render();
  }

  private startPractice(spellIndex: number, wordProblemOnly = false, overrideIntensity?: IntensityLevel): void {
    this.activeSpellIndex = Math.max(0, Math.min(CURRICULUM_SPELLS.length - 1, spellIndex));
    const spell = CURRICULUM_SPELLS[this.activeSpellIndex];
    this.currentIntensity = overrideIntensity ?? this.pacing.getMasteryIntensity(spell.id);
    this.practiceStoryMode = Boolean(wordProblemOnly && hasWordProblem(spell.id));
    this.currentRiddle = this.generatePracticeRiddle(spell, this.currentIntensity);
    this.riddleStartMs = performance.now();
    this.riddleRetries = 0;
    this.lastFeedback = null;
    this.lastUnlockBanner = null;
    this.showSettings = false;
    this.subView = 'practice';
    this.render();
  }

  private startChallenge(
    spellIndex: number,
    mode: 'skip' | 'mastery' = 'skip',
    storyMode = false,
  ): void {
    this.activeSpellIndex = Math.max(0, Math.min(CURRICULUM_SPELLS.length - 1, spellIndex));
    const spell = CURRICULUM_SPELLS[this.activeSpellIndex];
    this.challengeMode = mode;
    this.challengeStoryMode = Boolean(storyMode && hasWordProblem(spell.id));
    this.challengeStreak =
      mode === 'mastery'
        ? Math.min(CHALLENGE_REQUIRED_STREAK - 1, this.pacing.getSpellMastery(spell.id).cleanFastSolves)
        : 0;
    this.challengeStatus = 'playing';
    this.challengeFailReason = '';
    this.lastUnlockBanner = null;
    this.lastFeedback = null;
    this.currentIntensity = getChallengeIntensity(this.challengeStreak);
    this.currentRiddle = this.generateChallengeRiddle(spell, this.currentIntensity);
    this.riddleStartMs = performance.now();
    this.riddleRetries = 0;
    this.showSettings = false;
    this.subView = 'challenge';
    this.render();
  }

  private generatePracticeRiddle(spell: SpellDef, intensity: IntensityLevel): MathRiddle {
    if (this.practiceStoryMode && hasWordProblem(spell.id)) {
      const wp = generateWordProblem(spell.id, intensity);
      if (wp) return wp;
    }
    return spell.generate(intensity);
  }

  private generateChallengeRiddle(spell: SpellDef, intensity: IntensityLevel): MathRiddle {
    if (this.challengeStoryMode && hasWordProblem(spell.id)) {
      const wp = generateWordProblem(spell.id, intensity);
      if (wp) return wp;
    }
    return spell.generate(intensity);
  }

  private render(): void {
    this.disposeInput();
    const lang = getLang();

    this.titleEl.textContent = pick(UI_STRINGS.previewTitle, lang);
    this.langBtn.textContent = lang === 'de' ? 'DE / EN' : 'EN / DE';
    this.settingsBtn.classList.toggle('icon-btn-accent', this.showSettings);
    this.settingsBtn.title =
      lang === 'de'
        ? 'Einstellungen, Klassenstufen & Lern-Statistik'
        : 'Settings, Grade Range & Play Insights';

    const shortVer =
      typeof __APP_VERSION__ === 'string' ? __APP_VERSION__.slice(-7) : 'dev';
    this.metaEl.innerHTML = `
      <span class="grimoire-badge">${pick(UI_STRINGS.collarLabel, lang)} Lv. ${this.pacing.collarLevel}</span>
      <span class="grimoire-badge grimoire-badge-gold">✦ ${this.pacing.starlightSparks} ${pick(UI_STRINGS.sparksLabel, lang)}</span>
      <span class="grimoire-badge grimoire-badge-ver" title="Build version">v${shortVer}</span>
    `;

    // Clean sizing: Full wide canvas for RPG Skill Tree; crisp medium for Town Map / Settings / Spell views
    const isTreeView = !this.showSettings && this.subView === 'none' && this.activeTab === 'graph';
    const isMapView = !this.showSettings && this.subView === 'none' && this.activeTab === 'map';
    this.overlay.classList.toggle('grimoire-overlay-tree', isTreeView);
    this.panelEl.classList.toggle('grimoire-wide', isTreeView);
    this.panelEl.classList.toggle('grimoire-medium', isMapView || this.showSettings);
    this.bodyEl.classList.toggle('grimoire-body-tree', isTreeView);

    // Simplified Spellbook: ONLY 2 main tabs (🌳 Skill Tree + 🗺️ Town Map)!
    this.tabsEl.innerHTML = '';
    const tabsGroup = document.createElement('div');
    tabsGroup.className = 'grimoire-tabs-group';
    const tabs: { id: PreviewTab; label: string }[] = [
      { id: 'graph', label: `🌳 ${pick(UI_STRINGS.tabGraph, lang)}` },
      { id: 'map', label: `🗺️ ${pick(UI_STRINGS.tabMap, lang)}` },
    ];
    for (const t of tabs) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `grimoire-tab ${!this.showSettings && this.subView === 'none' && this.activeTab === t.id ? 'active' : ''}`;
      btn.textContent = t.label;
      btn.addEventListener('click', () => {
        this.showSettings = false;
        this.subView = 'none';
        this.activeTab = t.id;
        this.render();
      });
      tabsGroup.appendChild(btn);
    }
    this.tabsEl.appendChild(tabsGroup);

    this.bodyEl.innerHTML = '';
    if (this.showSettings) {
      this.renderSettingsDrawer();
    } else if (this.subView === 'lesson') {
      this.renderInlineLessonView();
    } else if (this.subView === 'practice') {
      this.renderInlinePracticeView();
    } else if (this.subView === 'practice_done') {
      this.renderInlinePracticeDoneView();
    } else if (this.subView === 'challenge') {
      this.renderInlineChallengeView();
    } else if (this.activeTab === 'map') {
      this.renderMapTab();
    } else {
      this.renderGraphTab();
    }
  }

  private renderGraphTab(): void {
    const visibleSpells = CURRICULUM_SPELLS.filter((s) => this.pacing.isSpellInGradeRange(s));
    const graphEl = renderInteractiveSkillGraph(
      visibleSpells,
      this.pacing.learnedSpellIds,
      this.pacing.spellRatings,
      {
        onLearnSpell: (localIndex) => {
          const sp = visibleSpells[localIndex];
          const globalIdx = sp ? findGlobalSpellIndex(CURRICULUM_SPELLS, sp.id) : 0;
          this.callbacks.onSoundClick?.();
          this.startLesson(Math.max(0, globalIdx));
        },
        onPracticeDummy: (localIndex, wordProblemOnly) => {
          const sp = visibleSpells[localIndex];
          const globalIdx = sp ? findGlobalSpellIndex(CURRICULUM_SPELLS, sp.id) : 0;
          this.callbacks.onSoundClick?.();
          this.startPractice(Math.max(0, globalIdx), Boolean(wordProblemOnly));
        },
        onMasteryTrial: (localIndex) => {
          const sp = visibleSpells[localIndex];
          const globalIdx = sp ? findGlobalSpellIndex(CURRICULUM_SPELLS, sp.id) : 0;
          this.callbacks.onSoundClick?.();
          this.startChallenge(Math.max(0, globalIdx), 'mastery');
        },
        onChallengeSkip: (localIndex) => {
          const sp = visibleSpells[localIndex];
          const globalIdx = sp ? findGlobalSpellIndex(CURRICULUM_SPELLS, sp.id) : 0;
          this.callbacks.onSoundClick?.();
          this.startChallenge(Math.max(0, globalIdx), 'skip');
        },
      },
      this.pacing.spellMastery,
      {
        readyToLearn: this.pacing.getReadyToLearnSpells(CURRICULUM_SPELLS),
        allLearnedMastered: this.pacing.areAllLearnedSpellsMastered(CURRICULUM_SPELLS),
      },
    );
    this.bodyEl.appendChild(graphEl);
  }

  private renderBackToTreeBar(extraEl?: HTMLElement): HTMLElement {
    const lang = getLang();
    const bar = document.createElement('div');
    bar.className = 'rpg-subview-bar';
    const backBtn = document.createElement('button');
    backBtn.type = 'button';
    backBtn.className = 'mini-btn';
    backBtn.textContent = lang === 'de' ? '← 🌳 Zurück zum Talentbaum' : '← 🌳 Back to Skill Tree';
    backBtn.addEventListener('click', () => {
      this.callbacks.onSoundClick?.();
      this.subView = 'none';
      this.activeTab = 'graph';
      this.render();
    });
    bar.appendChild(backBtn);
    if (extraEl) bar.appendChild(extraEl);
    return bar;
  }

  private buildMasteryPipsHtml(spellId: string, lang: 'de' | 'en'): string {
    const rec = this.pacing.getSpellMastery(spellId);
    const done = Math.min(MASTERY_CLEAN_SOLVES_REQUIRED, rec.cleanFastSolves);
    const mastered = this.pacing.isSpellMastered(spellId);
    const pips = Array.from({ length: MASTERY_CLEAN_SOLVES_REQUIRED }, (_, i) =>
      i < done ? '●' : '○',
    ).join(' ');
    return mastered
      ? `<span class="rpg-pips-badge mastered">★ ${lang === 'de' ? 'Gemeistert' : 'Mastered'}</span>`
      : `<span class="rpg-pips-badge">${pips} ${done}/${MASTERY_CLEAN_SOLVES_REQUIRED}</span>`;
  }

  private buildSpellStageHeader(spell: SpellDef, power: number, lang: 'de' | 'en'): HTMLElement {
    const activeTrackInfo = getTrackForSpellId(spell.id);
    const catPillHtml = activeTrackInfo
      ? `<span class="spell-category-pill" style="--cat-color:${activeTrackInfo.track.color}">${activeTrackInfo.track.icon} ${pick(activeTrackInfo.track.spellName, lang)} · ${pick(UI_STRINGS.gradeLabel, lang)} ${spell.grade}</span>`
      : '';
    const head = document.createElement('div');
    head.className = 'spell-stage-head spell-stage-head-compact';
    head.innerHTML = `
      <div class="spell-stage-head-main">
        <div class="spell-stage-meta-row">${catPillHtml}${this.buildMasteryPipsHtml(spell.id, lang)}</div>
        <h3 class="spell-name">${pick(spell.name, lang)}</h3>
      </div>
      <div class="spell-power-chip">⚡ ${power}</div>
    `;
    return head;
  }

  private renderInlineLessonView(): void {
    const lang = getLang();
    const spell = CURRICULUM_SPELLS[this.activeSpellIndex];
    this.bodyEl.appendChild(this.renderBackToTreeBar());

    const spellCard = document.createElement('div');
    spellCard.className = 'spell-stage-card';
    spellCard.style.setProperty('--spell-accent', spell.accentColor);
    const power = this.pacing.getScaledSpellPower(spell, this.currentIntensity);
    spellCard.appendChild(this.buildSpellStageHeader(spell, power, lang));

    renderCharacterLessonStage({
      spell,
      cardIndex: this.cardIndex,
      container: spellCard,
      hideRungJump: true,
      onPickAnother: () => {
        this.subView = 'none';
        this.activeTab = 'graph';
        this.render();
      },
      onCardIndexChange: (nextCardIdx) => {
        this.cardIndex = nextCardIdx;
        this.render();
      },
      onTryDummy: () => {
        this.startPractice(this.activeSpellIndex, false);
      },
      onStartMasteryTrial: this.pacing.isSpellMastered(spell.id)
        ? undefined
        : () => {
            this.startChallenge(this.activeSpellIndex, 'mastery');
          },
      masteryRemaining: Math.max(
        1,
        CHALLENGE_REQUIRED_STREAK - this.pacing.getSpellMastery(spell.id).cleanFastSolves,
      ),
      learnedSpellIds: this.pacing.learnedSpellIds,
      allowedSpellIds: this.pacing.getAllowedSpellIds(CURRICULUM_SPELLS),
      onSoundSuccess: () => this.callbacks.onSoundSuccess?.(),
      onRegisterInput: (handle) => {
        this.activeInput = handle;
      },
    });
    this.bodyEl.appendChild(spellCard);
  }

  private renderInlinePracticeView(): void {
    const lang = getLang();
    const spell = CURRICULUM_SPELLS[this.activeSpellIndex];
    if (!this.currentRiddle) {
      this.currentRiddle = this.generatePracticeRiddle(spell, this.currentIntensity);
      this.riddleStartMs = performance.now();
    }
    const riddle = this.currentRiddle;
    const isStoryBoost = this.practiceStoryMode && hasWordProblem(spell.id);
    const isDirectEq = isDirectEquationModeActive(riddle.expected);
    const power = this.pacing.getScaledSpellPower(spell, this.currentIntensity, {
      isStoryPuzzle: isStoryBoost,
      isDirectEquation: isDirectEq,
    });

    this.bodyEl.appendChild(this.renderBackToTreeBar());

    const spellCard = document.createElement('div');
    spellCard.className = 'spell-stage-card';
    spellCard.style.setProperty('--spell-accent', spell.accentColor);
    const head = this.buildSpellStageHeader(spell, power, lang);
    spellCard.appendChild(head);

    // Clean Option 1C Practice Toolbar (no track-jumping −/+!)
    const toolbar = document.createElement('div');
    toolbar.className = 'spell-toolbar';

    const nameKey = String(this.currentIntensity) as '-1' | '0' | '1' | '2';
    const intensityBadge = document.createElement('span');
    intensityBadge.className = 'intensity-pill';
    intensityBadge.textContent = `${pick(UI_STRINGS.intensityNames[nameKey], lang)} · ⚡ ${power}${isStoryBoost ? ' 📖' : ''}`;
    toolbar.appendChild(intensityBadge);

    if (hasWordProblem(spell.id)) {
      toolbar.appendChild(
        renderPracticeModeToggle(this.practiceStoryMode, (nextStory) => {
          this.callbacks.onSoundClick?.();
          this.startPractice(this.activeSpellIndex, nextStory, this.currentIntensity);
        }),
      );
    }

    const lessonBtn = document.createElement('button');
    lessonBtn.type = 'button';
    lessonBtn.className = 'mini-btn toolbar-lesson-btn';
    lessonBtn.textContent = lang === 'de' ? '📖 Lektion' : '📖 Lesson';
    lessonBtn.addEventListener('click', () => {
      this.cardIndex = 0;
      this.subView = 'lesson';
      this.render();
    });
    toolbar.appendChild(lessonBtn);
    spellCard.appendChild(toolbar);

    if (riddle.diagram) {
      const diagWrap = document.createElement('div');
      diagWrap.className = 'diagram-box';
      diagWrap.innerHTML = renderDiagramSVG(riddle.diagram, lang);
      spellCard.appendChild(diagWrap);
    }

    const prompt = document.createElement('div');
    prompt.className =
      riddle.riddleStyle === 'word-problem' ? 'riddle-prompt riddle-prompt-story' : 'riddle-prompt';
    prompt.innerHTML = formatMathHtml(pick(riddle.prompt, lang), false);
    spellCard.appendChild(prompt);

    const exprText = resolveExpr(riddle.expression, lang);
    if (exprText.trim().length > 0 && !isInteractiveExpected(riddle.expected)) {
      const expr = document.createElement('div');
      expr.className = 'riddle-expression';
      expr.innerHTML = formatMathHtml(exprText, true);
      spellCard.appendChild(expr);
    }

    if (this.lastFeedback) {
      const fb = document.createElement('div');
      fb.className = `math-feedback ${this.lastFeedback.kind}`;
      fb.textContent = this.lastFeedback.text;
      spellCard.appendChild(fb);

      // Gentle 1-tap Warm-Up escape hatch ONLY when they stumble & aren't already at -1!
      if (this.lastFeedback.kind === 'error' && this.currentIntensity > -1) {
        const warmBtn = document.createElement('button');
        warmBtn.type = 'button';
        warmBtn.className = 'mini-btn rpg-warmup-btn';
        warmBtn.textContent =
          lang === 'de' ? '🐢 Sanfteres Aufwärm-Rätsel probieren' : '🐢 Try gentler warm-up riddle';
        warmBtn.addEventListener('click', () => {
          this.callbacks.onSoundClick?.();
          this.startPractice(this.activeSpellIndex, this.practiceStoryMode, -1);
        });
        spellCard.appendChild(warmBtn);
      }
    }

    let hintUsed = false;
    this.activeInput = createStructuredMathInput(
      riddle.expected,
      lang,
      (ans: StructuredUserAnswer) => {
        const res = validateAnswer(riddle.expected, ans);
        const elapsedMs = Math.max(200, Math.round(performance.now() - this.riddleStartMs));
        recordPlayEvent({
          type: 'riddle_attempt',
          spellId: spell.id,
          intensity: this.currentIntensity,
          storyMode: riddle.riddleStyle === 'word-problem',
          context: 'dummy',
          correct: res.correct,
          attemptNum: this.riddleRetries + 1,
          elapsedMs,
          note: res.note,
        });
        if (res.correct) {
          const usedDirect =
            ans.equationSolveMode === 'direct' ||
            (ans.equationSolveMode === undefined && isDirectEquationModeActive(riddle.expected));
          const solveSec = Math.max(0.5, (performance.now() - this.riddleStartMs) / 1000);
          const outcome = this.pacing.recordExerciseSolve(
            spell.id,
            {
              solveSeconds: solveSec,
              expectedSeconds: riddle.expectedSeconds,
              retries: this.riddleRetries,
              usedHint: hintUsed,
            },
            CURRICULUM_SPELLS,
          );
          this.lastUnlockBanner = this.formatMasteryUnlockNote(spell, outcome, lang);
          this.lastSpellPower = this.pacing.getScaledSpellPower(spell, this.currentIntensity, {
            isStoryPuzzle: riddle.riddleStyle === 'word-problem',
            isDirectEquation: usedDirect,
          });
          this.lastFeedback =
            res.note === 'unsimplified'
              ? { kind: 'info', text: pick(UI_STRINGS.simplifyHint, lang) }
              : null;
          this.callbacks.onSoundSuccess?.();
          this.subView = 'practice_done';
          this.render();
        } else {
          this.riddleRetries += 1;
          this.lastFeedback = {
            kind: 'error',
            text: `${pick(UI_STRINGS.wrongTryAgain, lang)} ${pick(UI_STRINGS.hintLabel, lang)}: ${pick(riddle.hint, lang)}`,
          };
          this.render();
        }
      },
      {
        onHintUsed: () => {
          hintUsed = true;
        },
        onEquationModeChange: (nextMode) => {
          const nextPower = this.pacing.getScaledSpellPower(spell, this.currentIntensity, {
            isStoryPuzzle: isStoryBoost,
            isDirectEquation: nextMode === 'direct',
          });
          intensityBadge.textContent = `${pick(UI_STRINGS.intensityNames[nameKey], lang)} · ⚡ ${nextPower}${isStoryBoost ? ' 📖' : ''}`;
          const chipEl = head.querySelector('.spell-power-chip');
          if (chipEl) chipEl.textContent = `⚡ ${nextPower}`;
        },
      },
    );
    spellCard.appendChild(this.activeInput.element);
    this.bodyEl.appendChild(spellCard);
  }

  private renderInlinePracticeDoneView(): void {
    const lang = getLang();
    const spell = CURRICULUM_SPELLS[this.activeSpellIndex];
    this.bodyEl.appendChild(this.renderBackToTreeBar());

    const spellCard = document.createElement('div');
    spellCard.className = 'spell-stage-card';
    spellCard.style.setProperty('--spell-accent', spell.accentColor);
    spellCard.appendChild(this.buildSpellStageHeader(spell, this.lastSpellPower, lang));

    const hitBox = document.createElement('div');
    hitBox.className = 'dummy-hit-box';
    hitBox.innerHTML = `
      <div class="dummy-hit-title">✨ ${pick(UI_STRINGS.dummySuccess, lang)}</div>
      <div class="dummy-hit-power">⚡ ${this.lastSpellPower} ${pick(UI_STRINGS.powerLabel, lang)} · ${this.buildMasteryPipsHtml(spell.id, lang)}</div>
    `;
    spellCard.appendChild(hitBox);

    if (this.lastUnlockBanner) {
      const uBox = document.createElement('div');
      uBox.className = 'math-feedback success rpg-unlock-toast';
      uBox.textContent = this.lastUnlockBanner;
      spellCard.appendChild(uBox);
    }

    if (this.lastFeedback) {
      const fb = document.createElement('div');
      fb.className = `math-feedback ${this.lastFeedback.kind}`;
      fb.textContent = this.lastFeedback.text;
      spellCard.appendChild(fb);
    }

    const fairyBox = document.createElement('div');
    fairyBox.className = 'fairy-note-box';
    fairyBox.innerHTML = `
      <div class="fairy-note-head">🧚 ${pick(UI_STRINGS.fairyExplainTitle, lang)}</div>
      <div class="fairy-note-text">${pick(spell.fairyCheckNote, lang)}</div>
    `;
    spellCard.appendChild(fairyBox);

    const actions = document.createElement('div');
    actions.className = 'lesson-actions';

    const againBtn = document.createElement('button');
    againBtn.type = 'button';
    againBtn.className = 'primary-btn';
    againBtn.textContent = `🎯 ${pick(UI_STRINGS.practiceAgain, lang)}`;
    againBtn.addEventListener('click', () => {
      this.callbacks.onSoundClick?.();
      this.startPractice(this.activeSpellIndex, this.practiceStoryMode);
    });

    const treeBtn = document.createElement('button');
    treeBtn.type = 'button';
    treeBtn.className = 'icon-btn';
    treeBtn.textContent = lang === 'de' ? '🌳 Zum Talentbaum' : '🌳 Back to Skill Tree';
    treeBtn.addEventListener('click', () => {
      this.callbacks.onSoundClick?.();
      this.subView = 'none';
      this.activeTab = 'graph';
      this.render();
    });

    actions.append(treeBtn, againBtn);
    spellCard.appendChild(actions);
    this.bodyEl.appendChild(spellCard);
  }

  private renderInlineChallengeView(): void {
    const lang = getLang();
    const spell = CURRICULUM_SPELLS[this.activeSpellIndex];
    this.bodyEl.appendChild(this.renderBackToTreeBar());

    const spellCard = document.createElement('div');
    spellCard.className = 'spell-stage-card rpg-challenge-card';
    spellCard.style.setProperty('--spell-accent', '#fbbf24');

    // Glowing 3-gem Challenge-to-Skip-Ahead progress strip
    const challengeBar = document.createElement('div');
    challengeBar.className = 'rpg-challenge-bar';
    const gems = Array.from({ length: CHALLENGE_REQUIRED_STREAK }, (_, i) => {
      const done = i < this.challengeStreak;
      const active = this.challengeStatus === 'playing' && i === this.challengeStreak;
      return `<span class="rpg-challenge-gem ${done ? 'done' : active ? 'active' : ''}">${done ? '★' : i + 1}</span>`;
    }).join('');
    const isMasteryMode = this.challengeMode === 'mastery';
    const tierBadge =
      this.currentIntensity >= 2
        ? lang === 'de'
          ? '🔥 Heldenhaft (+2)'
          : '🔥 Heroic (+2)'
        : lang === 'de'
          ? '⚡ Geladen (+1)'
          : '⚡ Charged (+1)';
    challengeBar.innerHTML = `
      <div class="rpg-challenge-title">⚡ ${
        isMasteryMode
          ? lang === 'de'
            ? 'Meister-Prüfung'
            : 'Mastery Trial'
          : lang === 'de'
            ? 'Sprung-Prüfung'
            : 'Challenge to Skip Ahead'
      }: <strong>${pick(spell.name, lang)}</strong>${
        this.challengeStatus === 'playing'
          ? ` <span class="rpg-challenge-tier">${tierBadge}</span>`
          : ''
      }</div>
      <div class="rpg-challenge-gems">${gems}</div>
      <div class="rpg-challenge-sub">${
        isMasteryMode
          ? lang === 'de'
            ? 'Löse zügig & ohne Tipp bis 3/3, um diesen Zauber zu meistern und die nächsten freizuschalten!'
            : 'Solve cleanly & briskly to 3/3 to master this spell and unlock its next spells!'
          : lang === 'de'
            ? 'Löse 3 Aufgaben hintereinander beim 1. Versuch (ohne Tipp & zügig), um diesen Zauber sofort zu meistern!'
            : 'Solve 3 in a row on the 1st try (no hints & briskly) to master this spell right away and unlock its children!'
      }</div>
    `;
    spellCard.appendChild(challengeBar);

    if (this.challengeStatus === 'won') {
      const winBox = document.createElement('div');
      winBox.className = 'battle-outcome won';
      winBox.innerHTML = `
        <div>🏆 ${lang === 'de' ? `Sprung-Prüfung bestanden! „${spell.name.de}“ ist jetzt gemeistert!` : `Challenge Cleared! “${spell.name.en}” is now Mastered!`}</div>
        <div class="overkill-text">★ 3 / 3 · ${lang === 'de' ? 'Grundlagen & Folge-Zauber freigeschaltet!' : 'Foundations gold & child spells unlocked!'}</div>
      `;
      if (this.lastUnlockBanner) {
        const uBox = document.createElement('div');
        uBox.className = 'math-feedback success rpg-unlock-toast';
        uBox.textContent = this.lastUnlockBanner;
        winBox.appendChild(uBox);
      }
      const treeBtn = document.createElement('button');
      treeBtn.type = 'button';
      treeBtn.className = 'primary-btn';
      treeBtn.textContent = lang === 'de' ? '🌳 Im Talentbaum ansehen' : '🌳 View in Skill Tree';
      treeBtn.addEventListener('click', () => {
        this.subView = 'none';
        this.activeTab = 'graph';
        this.render();
      });
      winBox.appendChild(treeBtn);
      spellCard.appendChild(winBox);
      this.bodyEl.appendChild(spellCard);
      return;
    }

    if (this.challengeStatus === 'failed') {
      const failBox = document.createElement('div');
      failBox.className = 'battle-outcome lost';
      failBox.innerHTML = `<div>${this.challengeFailReason}</div>`;
      const row = document.createElement('div');
      row.className = 'lesson-actions';
      const retryBtn = document.createElement('button');
      retryBtn.type = 'button';
      retryBtn.className = 'primary-btn';
      retryBtn.textContent = lang === 'de' ? '↻ Nochmal versuchen' : '↻ Retry Challenge';
      retryBtn.addEventListener('click', () =>
        this.startChallenge(this.activeSpellIndex, this.challengeMode, this.challengeStoryMode),
      );
      const treeBtn = document.createElement('button');
      treeBtn.type = 'button';
      treeBtn.className = 'icon-btn';
      treeBtn.textContent = lang === 'de' ? '🌳 Zurück zum Baum' : '🌳 Back to Tree';
      treeBtn.addEventListener('click', () => {
        this.subView = 'none';
        this.activeTab = 'graph';
        this.render();
      });
      row.append(treeBtn, retryBtn);
      failBox.appendChild(row);
      spellCard.appendChild(failBox);
      this.bodyEl.appendChild(spellCard);
      return;
    }

    if (hasWordProblem(spell.id)) {
      const modeRow = document.createElement('div');
      modeRow.className = 'spell-toolbar-row';
      modeRow.appendChild(
        renderPracticeModeToggle(
          this.challengeStoryMode,
          (nextStory) => {
            this.callbacks.onSoundClick?.();
            this.challengeStoryMode = nextStory;
            this.currentRiddle = this.generateChallengeRiddle(spell, this.currentIntensity);
            this.riddleStartMs = performance.now();
            this.lastFeedback = null;
            this.render();
          },
          false,
        ),
      );
      spellCard.appendChild(modeRow);
    }

    if (!this.currentRiddle) {
      this.currentRiddle = this.generateChallengeRiddle(spell, this.currentIntensity);
      this.riddleStartMs = performance.now();
    }
    const riddle = this.currentRiddle;

    if (riddle.diagram) {
      const diagWrap = document.createElement('div');
      diagWrap.className = 'diagram-box';
      diagWrap.innerHTML = renderDiagramSVG(riddle.diagram, lang);
      spellCard.appendChild(diagWrap);
    }

    const prompt = document.createElement('div');
    prompt.className =
      riddle.riddleStyle === 'word-problem' ? 'riddle-prompt riddle-prompt-story' : 'riddle-prompt';
    prompt.innerHTML = formatMathHtml(pick(riddle.prompt, lang), false);
    spellCard.appendChild(prompt);

    const exprText = resolveExpr(riddle.expression, lang);
    if (exprText.trim().length > 0 && !isInteractiveExpected(riddle.expected)) {
      const expr = document.createElement('div');
      expr.className = 'riddle-expression';
      expr.innerHTML = formatMathHtml(exprText, true);
      spellCard.appendChild(expr);
    }

    if (this.lastFeedback) {
      const fb = document.createElement('div');
      fb.className = `math-feedback ${this.lastFeedback.kind}`;
      fb.textContent = this.lastFeedback.text;
      spellCard.appendChild(fb);
    }

    let usedHint = false;
    this.activeInput = createStructuredMathInput(
      riddle.expected,
      lang,
      (ans: StructuredUserAnswer) => {
        const res = validateAnswer(riddle.expected, ans);
        const solveSec = Math.max(0.2, (performance.now() - this.riddleStartMs) / 1000);
        const isStoryRiddle = riddle.riddleStyle === 'word-problem';
        const maxFastSec = isStoryRiddle
          ? Math.max(16, riddle.expectedSeconds * 1.65)
          : Math.max(10, riddle.expectedSeconds * 1.35);
        recordPlayEvent({
          type: 'riddle_attempt',
          spellId: spell.id,
          intensity: this.currentIntensity,
          storyMode: isStoryRiddle,
          context: 'dummy',
          correct: res.correct,
          attemptNum: 1,
          elapsedMs: Math.round(solveSec * 1000),
          note: 'challenge_skip',
        });

        if (!res.correct) {
          this.challengeStatus = 'failed';
          this.challengeFailReason =
            lang === 'de'
              ? `Knapp daneben! Für die Sprung-Prüfung brauchst du 3 Richtige am Stück. Tipp: ${pick(riddle.hint, lang)}`
              : `Close! Skip-Ahead needs 3 clean answers in a row. Hint: ${pick(riddle.hint, lang)}`;
          this.render();
          return;
        }
        if (usedHint) {
          this.challengeStatus = 'failed';
          this.challengeFailReason =
            lang === 'de'
              ? 'Richtig gelöst — aber für die Sprung-Prüfung muss es ganz ohne Tipp klappen!'
              : 'Correct — but Skip-Ahead needs to be solved without hints!';
          this.render();
          return;
        }
        if (solveSec > maxFastSec) {
          this.challengeStatus = 'failed';
          this.challengeFailReason =
            lang === 'de'
              ? `Richtig (${Math.round(solveSec)}s), aber für die Sprung-Prüfung sollte es etwas zügiger gehen (≤ ${Math.round(maxFastSec)}s). Versuch’s nochmal oder meistere die Vorstufen!`
              : `Correct (${Math.round(solveSec)}s), but Skip-Ahead needs a brisker pace (≤ ${Math.round(maxFastSec)}s). Try again or master the earlier spells first!`;
          this.render();
          return;
        }

        this.challengeStreak += 1;
        this.callbacks.onSoundSuccess?.();
        if (this.challengeMode === 'mastery') {
          const outcome = this.pacing.recordExerciseSolve(
            spell.id,
            {
              solveSeconds: Math.min(solveSec, riddle.expectedSeconds),
              expectedSeconds: riddle.expectedSeconds,
              retries: 0,
              usedHint: false,
            },
            CURRICULUM_SPELLS,
          );
          if (outcome.justMastered || this.challengeStreak >= CHALLENGE_REQUIRED_STREAK) {
            this.lastUnlockBanner = this.formatMasteryUnlockNote(spell, outcome, lang);
            this.challengeStreak = CHALLENGE_REQUIRED_STREAK;
            this.challengeStatus = 'won';
            this.render();
          } else {
            this.currentIntensity = getChallengeIntensity(this.challengeStreak);
            this.currentRiddle = this.generateChallengeRiddle(spell, this.currentIntensity);
            this.riddleStartMs = performance.now();
            this.lastFeedback = {
              kind: 'success',
              text:
                lang === 'de'
                  ? `★ Super! ${this.challengeStreak} / ${CHALLENGE_REQUIRED_STREAK} — weiter so!`
                  : `★ Nice! ${this.challengeStreak} / ${CHALLENGE_REQUIRED_STREAK} — keep going!`,
            };
            this.render();
          }
        } else if (this.challengeStreak >= CHALLENGE_REQUIRED_STREAK) {
          const outcome = this.pacing.grantChallengeMastery(spell.id, CURRICULUM_SPELLS);
          this.lastUnlockBanner = this.formatMasteryUnlockNote(spell, outcome, lang);
          this.challengeStatus = 'won';
          this.render();
        } else {
          this.currentIntensity = getChallengeIntensity(this.challengeStreak);
          this.currentRiddle = this.generateChallengeRiddle(spell, this.currentIntensity);
          this.riddleStartMs = performance.now();
          this.lastFeedback = {
            kind: 'success',
            text:
              lang === 'de'
                ? `★ Super! ${this.challengeStreak} / ${CHALLENGE_REQUIRED_STREAK} — weiter so!`
                : `★ Nice! ${this.challengeStreak} / ${CHALLENGE_REQUIRED_STREAK} — keep going!`,
          };
          this.render();
        }
      },
      {
        onHintUsed: () => {
          usedHint = true;
        },
      },
    );
    spellCard.appendChild(this.activeInput.element);
    this.bodyEl.appendChild(spellCard);
  }

  private renderChapterJumpBar(): HTMLElement {
    const lang = getLang();
    const box = document.createElement('div');
    box.className = 'pace-banner';
    const head = document.createElement('div');
    head.className = 'pace-banner-top';
    head.innerHTML = `<strong>${lang === 'de' ? '⚡ Kapitel-Sprung (Testen)' : '⚡ Chapter Jump (Test Mode)'}</strong>`;
    box.appendChild(head);

    const row = document.createElement('div');
    row.className = 'preview-tier-row';
    const presets: { id: ChapterJumpPreset; label: { de: string; en: string } }[] = [
      { id: 'ch1_start', label: { de: '🌲 Kap. 1 Start', en: '🌲 Ch. 1 Start' } },
      { id: 'ch1_boss', label: { de: '🌿 Kap. 1 Boss', en: '🌿 Ch. 1 Boss' } },
      { id: 'ch2_start', label: { de: '🔐 Kap. 2: Rettet Lumia!', en: '🔐 Ch. 2: Rescue Lumia!' } },
      { id: 'ch2_boss', label: { de: '🧙 Kap. 2 Boss (Umbra)', en: '🧙 Ch. 2 Boss (Umbra)' } },
    ];
    for (const p of presets) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `mini-btn ${p.id === 'ch2_start' ? 'mini-btn-primary' : ''}`;
      btn.textContent = pick(p.label, lang);
      btn.addEventListener('click', () => {
        this.callbacks.onSoundClick?.();
        this.close();
        this.callbacks.onJumpChapter?.(p.id);
      });
      row.appendChild(btn);
    }
    box.appendChild(row);
    return box;
  }

  private renderMapTab(): void {
    const lang = getLang();
    const snap = this.callbacks.getMapSnapshot?.();
    if (!snap) {
      const msg = document.createElement('div');
      msg.className = 'math-feedback info';
      msg.textContent = lang === 'de' ? 'Karte lädt...' : 'Loading town map...';
      this.bodyEl.appendChild(msg);
      return;
    }

    const wrap = document.createElement('div');
    wrap.className = 'town-map-wrap';

    const shortShopName = (full: string): string => {
      const cleaned = full.replace(/^(The|Old)\s+/i, '');
      const word = cleaned.split(/\s+/)[0] ?? full;
      return word.length > 7 ? `${word.slice(0, 6)}.` : word;
    };

    const shopsSvg = snap.shops
      .map(
        (s) => `
        <g transform="translate(${s.x.toFixed(1)}, ${s.z.toFixed(1)})">
          <rect x="-4.4" y="-2.5" width="8.8" height="5.0" rx="1.2" fill="#2a3556" stroke="#ffb347" stroke-width="0.65" />
          <text x="0" y="0.9" text-anchor="middle" font-size="2.35" font-weight="700" fill="#fde68a">${shortShopName(s.name)}</text>
        </g>`,
      )
      .join('');

    const isCh2 = snap.chapter === 2;
    const objectivesSvg =
      isCh2 && snap.codeLocks
        ? snap.codeLocks
            .map((cl) => {
              const fill = cl.unlocked ? '#34d399' : cl.color;
              const mark = cl.unlocked ? '✓' : '⚷';
              return `
            <g transform="translate(${cl.x.toFixed(1)}, ${cl.z.toFixed(1)})">
              <circle r="3.6" fill="${fill}" fill-opacity="0.28" stroke="${fill}" stroke-width="0.9" />
              <text x="0" y="1.3" text-anchor="middle" font-size="3.8" font-weight="800" fill="#fff">${mark}</text>
              <text x="0" y="6.2" text-anchor="middle" font-size="2.6" font-weight="700" fill="${fill}">${cl.name}</text>
            </g>`;
            })
            .join('')
        : snap.shards
            .map((sh) => {
              const fill = sh.collected ? '#34d399' : sh.color;
              const mark = sh.collected ? '✓' : '◆';
              return `
            <g transform="translate(${sh.x.toFixed(1)}, ${sh.z.toFixed(1)})">
              <circle r="3.6" fill="${fill}" fill-opacity="0.28" stroke="${fill}" stroke-width="0.9" />
              <text x="0" y="1.3" text-anchor="middle" font-size="3.8" font-weight="800" fill="#fff">${mark}</text>
              <text x="0" y="6.2" text-anchor="middle" font-size="2.7" font-weight="700" fill="${fill}">${sh.name}</text>
            </g>`;
            })
            .join('');

    const activeBoss = isCh2 && snap.boss2 ? snap.boss2 : snap.boss;
    const bossColor = activeBoss.defeated ? '#34d399' : isCh2 ? '#ff5fa2' : '#f87171';
    const bossMark = activeBoss.defeated ? '✓' : '★';
    const bossLabel = isCh2
      ? lang === 'de'
        ? 'Käfig & Umbra'
        : 'Cage & Umbra'
      : lang === 'de'
        ? 'Endboss'
        : 'Endboss';

    wrap.innerHTML = `
      <svg class="town-map-svg" viewBox="-52 -52 104 104" role="img" aria-label="Midnight Citty Town Map">
        <defs>
          <radialGradient id="mapBg" cx="50%" cy="50%" r="60%">
            <stop offset="0%" stop-color="#1b2642" />
            <stop offset="100%" stop-color="#0b1020" />
          </radialGradient>
        </defs>
        <rect x="-52" y="-52" width="104" height="104" rx="6" fill="url(#mapBg)" stroke="#334155" stroke-width="1" />

        <!-- District zones -->
        <rect x="-22" y="-22" width="44" height="44" rx="3" fill="#1e293b" fill-opacity="0.65" stroke="#475569" stroke-width="0.8" stroke-dasharray="2 1.5" />
        <rect x="28" y="-14" width="22" height="28" rx="3" fill="#0f2942" fill-opacity="0.65" />
        <rect x="-18" y="24" width="36" height="24" rx="3" fill="#1e1733" fill-opacity="0.7" />

        <!-- Roads -->
        <line x1="0" y1="-48" x2="0" y2="44" stroke="#3b4a6b" stroke-width="2.8" />
        <line x1="-44" y1="0" x2="44" y2="0" stroke="#3b4a6b" stroke-width="2.8" />

        <!-- District Labels -->
        <text x="0" y="-46" text-anchor="middle" font-size="3.1" font-weight="700" fill="#94a3b8">${lang === 'de' ? 'Schattenwald' : 'Shadow Woods'}</text>
        <text x="-28" y="-34" text-anchor="middle" font-size="2.9" font-weight="700" fill="#cbd5e1">${lang === 'de' ? 'Norddorf' : 'North Hamlet'}</text>
        <text x="0" y="-15" text-anchor="middle" font-size="3.0" font-weight="700" fill="#e2e8f0">${lang === 'de' ? 'Burgplatz' : 'Citadel Square'}</text>
        <text x="38" y="-16" text-anchor="middle" font-size="2.8" font-weight="700" fill="#7dd3fc">${lang === 'de' ? 'Docks' : 'Docks'}</text>
        <text x="-35" y="-16" text-anchor="middle" font-size="2.8" font-weight="700" fill="#d8b4fe">${lang === 'de' ? 'Altstadt' : 'West Town'}</text>
        <text x="0" y="29" text-anchor="middle" font-size="2.9" font-weight="700" fill="#fca5a5">${lang === 'de' ? 'Alter Friedhof' : 'Old Graveyard'}</text>

        <!-- 6 Enterable Shops -->
        ${shopsSvg}

        <!-- Ollie the Owl -->
        <g transform="translate(${snap.owl.x.toFixed(1)}, ${snap.owl.z.toFixed(1)})">
          <circle r="2.7" fill="#ffb347" />
          <text x="0" y="5.6" text-anchor="middle" font-size="2.6" font-weight="700" fill="#fde68a">Ollie</text>
        </g>

        <!-- Pip's Hat Shop -->
        <g transform="translate(${snap.pip.x.toFixed(1)}, ${snap.pip.z.toFixed(1)})">
          <circle r="2.7" fill="#ff70a6" />
          <text x="0" y="5.6" text-anchor="middle" font-size="2.6" font-weight="700" fill="#fbcfe8">Pip</text>
        </g>

        <!-- Toby at Citadel Fountain -->
        <g transform="translate(${snap.fountain.x.toFixed(1)}, ${snap.fountain.z.toFixed(1)})">
          <circle r="2.5" fill="#62ffd0" />
          <text x="0" y="5.4" text-anchor="middle" font-size="2.5" font-weight="700" fill="#a7f3d0">Toby</text>
        </g>

        <!-- Chapter Objectives (Moon-Shards or Arcane Code-Locks) -->
        ${objectivesSvg}

        <!-- Active Chapter Endboss -->
        <g transform="translate(${activeBoss.x.toFixed(1)}, ${activeBoss.z.toFixed(1)})">
          <circle r="4.0" fill="${bossColor}" fill-opacity="0.32" stroke="${bossColor}" stroke-width="0.9" />
          <text x="0" y="1.4" text-anchor="middle" font-size="3.6" fill="#fff">${bossMark}</text>
          <text x="0" y="6.8" text-anchor="middle" font-size="2.6" font-weight="700" fill="${bossColor}">${bossLabel}</text>
        </g>

        <!-- Kitty Live Position -->
        <g transform="translate(${snap.kittyX.toFixed(1)}, ${snap.kittyZ.toFixed(1)})">
          <circle r="4.5" fill="#ff9f43" fill-opacity="0.32" />
          <circle r="2.4" fill="#ff9f43" stroke="#ffffff" stroke-width="0.9" />
        </g>
      </svg>
      <div class="map-legend">
        <span><i style="background:#ff9f43"></i> ${lang === 'de' ? 'Kätzchen (Du)' : 'Kitty (You)'}</span>
        <span><i style="background:#ffb347"></i> ${lang === 'de' ? 'Läden & Ollie' : 'Shops & Ollie'}</span>
        <span><i style="background:#ff70a6"></i> ${lang === 'de' ? 'Pips Boutique' : "Pip's Boutique"}</span>
        <span><i style="background:#62ffd0"></i> ${isCh2 ? (lang === 'de' ? 'Runen-Codes' : 'Code-Locks') : lang === 'de' ? 'Mond-Scherben' : 'Moon-Shards'}</span>
        <span><i style="background:${isCh2 ? '#ff5fa2' : '#f87171'}"></i> ${bossLabel}</span>
      </div>
    `;
    this.bodyEl.appendChild(wrap);
  }

  private buildPacingSnapshot(): Record<string, unknown> {
    return {
      collarLevel: this.pacing.collarLevel,
      minGrade: this.pacing.minGrade,
      maxGrade: this.pacing.maxGrade,
      starlightSparks: this.pacing.starlightSparks,
      learnedSpellIds: [...this.pacing.learnedSpellIds],
      spellMastery: Object.fromEntries(this.pacing.spellMastery.entries()),
    };
  }

  /** Parent / Teacher / Debug Settings Drawer (Grade Range, Progress Reset, Chapter Jump, Local Play Insights). */
  private renderSettingsDrawer(): void {
    const lang = getLang();
    const wrap = document.createElement('div');
    wrap.className = 'grimoire-settings-panel';

    // 0. App Version & Manual Update Check (always visible on mobile & desktop!)
    const appVersion = typeof __APP_VERSION__ === 'string' ? __APP_VERSION__ : 'dev';
    const verCard = document.createElement('div');
    verCard.className = 'settings-version-bar';
    const verLeft = document.createElement('div');
    verLeft.className = 'settings-version-info';
    const verLabel = document.createElement('span');
    verLabel.className = 'settings-version-label';
    verLabel.textContent = lang === 'de' ? 'App-Version' : 'App Version';
    const verChip = document.createElement('code');
    verChip.className = 'settings-version-chip';
    verChip.textContent = `v${appVersion}`;
    const verStatus = document.createElement('span');
    verStatus.className = 'settings-version-status';
    verLeft.append(verLabel, verChip, verStatus);

    const checkBtn = document.createElement('button');
    checkBtn.type = 'button';
    checkBtn.className = 'mini-btn settings-update-btn';
    checkBtn.textContent = lang === 'de' ? '↻ Update prüfen' : '↻ Check Update';
    checkBtn.addEventListener('click', async () => {
      checkBtn.disabled = true;
      verStatus.textContent = lang === 'de' ? 'Prüfe…' : 'Checking…';
      try {
        const resp = await fetch(`./version.json?t=${Date.now()}`, { cache: 'no-store' });
        if (!resp.ok) throw new Error('http');
        const data = (await resp.json()) as { version?: string };
        const remote = typeof data.version === 'string' ? data.version.trim() : '';
        if (remote && remote !== appVersion) {
          verStatus.textContent =
            lang === 'de' ? `Neu: v${remote} — lade neu…` : `New: v${remote} — updating…`;
          try {
            sessionStorage.setItem(RELOAD_GUARD_KEY, remote);
          } catch {
            // ignore
          }
          window.location.replace(buildCacheBustedUrl(window.location.href, remote));
          return;
        }
        verStatus.textContent = lang === 'de' ? '✓ Aktuell' : '✓ Up to date';
      } catch {
        verStatus.textContent =
          lang === 'de' ? 'Offline / nicht erreichbar' : 'Offline / unreachable';
      } finally {
        checkBtn.disabled = false;
      }
    });

    verCard.append(verLeft, checkBtn);
    wrap.appendChild(verCard);

    // 1. Grade Range Limiter (1..7)
    wrap.appendChild(
      renderGradeRangeControl({
        minGrade: this.pacing.minGrade,
        maxGrade: this.pacing.maxGrade,
        variant: 'card',
        onChange: (lo, hi) => {
          this.callbacks.onSoundClick?.();
          this.pacing.setGradeRange(lo, hi, CURRICULUM_SPELLS);
          this.callbacks.onGradeRangeChanged?.();
          this.render();
        },
      }),
    );

    // 2. Progress Reset Controls
    const modeCard = document.createElement('div');
    modeCard.className = 'spell-stage-card settings-card-row';
    modeCard.innerHTML = `
      <div>
        <div class="grade-range-title">${lang === 'de' ? '🌳 Fortschritt verwalten' : '🌳 Manage Progress'}</div>
        <div class="grade-range-sub">${
          lang === 'de'
            ? 'Meistere Vorstufen im Talentbaum (oder bestehe die 3×-Sprung-Prüfung), um neue Zauber freizuschalten.'
            : 'Master prerequisites on the Skill Tree (or pass the 3× Skip-Ahead challenge) to unlock downstream spells.'
        }</div>
      </div>
    `;
    const modeActions = document.createElement('div');
    modeActions.className = 'settings-actions-row';

    const resetBtn = document.createElement('button');
    resetBtn.type = 'button';
    resetBtn.className = 'mini-btn';
    resetBtn.textContent = `↺ ${pick(UI_STRINGS.resetPace, lang)}`;
    resetBtn.addEventListener('click', () => {
      this.pacing.reset();
      this.callbacks.onGradeRangeChanged?.();
      this.render();
    });
    modeActions.appendChild(resetBtn);

    if (this.callbacks.onRestartStory) {
      const restartStoryBtn = document.createElement('button');
      restartStoryBtn.type = 'button';
      restartStoryBtn.className = 'mini-btn';
      restartStoryBtn.style.color = '#fda4af';
      restartStoryBtn.textContent = `↺ ${pick(UI_STRINGS.newStoryBtn, lang)}`;
      restartStoryBtn.addEventListener('click', () => {
        this.close();
        this.callbacks.onRestartStory?.();
      });
      modeActions.appendChild(restartStoryBtn);
    }

    modeCard.appendChild(modeActions);
    wrap.appendChild(modeCard);

    // 3. Chapter Jump (for quick testing)
    if (this.callbacks.onJumpChapter) {
      wrap.appendChild(this.renderChapterJumpBar());
    }

    // 4. Local Play Insights & JSON Export
    wrap.appendChild(this.buildInsightsCard());
    this.bodyEl.appendChild(wrap);
  }

  private buildInsightsCard(): HTMLElement {
    const lang = getLang();
    const events = getPlayEvents();
    const summary = summarizePlayLog(events);
    const appVersion = typeof __APP_VERSION__ === 'string' ? __APP_VERSION__ : 'dev';

    const card = document.createElement('div');
    card.className = 'spell-stage-card insights-panel';

    const head = document.createElement('div');
    head.className = 'insights-head';
    head.innerHTML = `
      <div>
        <div class="spell-name">📊 ${lang === 'de' ? 'Lern-Statistik & Spiel-Protokoll' : 'Play Insights & Session Log'}</div>
        <div class="spell-teacher">${
          lang === 'de'
            ? '100 % lokal auf diesem Gerät — keine Cookies, keine Namen, kein automatischer Versand.'
            : '100% local on this device — zero cookies, zero names, nothing sent over the network.'
        }</div>
      </div>
    `;
    card.appendChild(head);

    const actions = document.createElement('div');
    actions.className = 'insights-actions';

    const downloadBtn = document.createElement('button');
    downloadBtn.type = 'button';
    downloadBtn.className = 'primary-btn insights-download-btn';
    downloadBtn.textContent = lang === 'de' ? '💾 JSON herunterladen' : '💾 Download JSON';
    downloadBtn.addEventListener('click', () => {
      const payload = buildPlayLogExport(appVersion, this.buildPacingSnapshot());
      const filename = downloadPlayLogJson(payload);
      this.insightsToast =
        lang === 'de' ? `✓ Gespeichert als ${filename}` : `✓ Saved as ${filename}`;
      this.render();
    });

    const copyBtn = document.createElement('button');
    copyBtn.type = 'button';
    copyBtn.className = 'icon-btn insights-copy-btn';
    copyBtn.textContent = lang === 'de' ? '📋 JSON kopieren' : '📋 Copy JSON';
    copyBtn.addEventListener('click', () => {
      const payload = buildPlayLogExport(appVersion, this.buildPacingSnapshot());
      const json = JSON.stringify(payload, null, 2);
      if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
        void navigator.clipboard.writeText(json);
      }
      this.insightsToast =
        lang === 'de'
          ? `✓ ${events.length} Einträge in die Zwischenablage kopiert!`
          : `✓ Copied ${events.length} events to clipboard!`;
      this.render();
    });

    const clearBtn = document.createElement('button');
    clearBtn.type = 'button';
    clearBtn.className = 'icon-btn decline-btn insights-clear-btn';
    clearBtn.textContent = lang === 'de' ? '🗑 Verlauf leeren' : '🗑 Clear Log';
    clearBtn.addEventListener('click', () => {
      clearPlayLog();
      this.insightsToast = lang === 'de' ? 'Protokoll geleert.' : 'Play log cleared.';
      this.render();
    });

    actions.append(downloadBtn, copyBtn, clearBtn);
    card.appendChild(actions);

    if (this.insightsToast) {
      const toast = document.createElement('div');
      toast.className = 'math-feedback success';
      toast.textContent = this.insightsToast;
      card.appendChild(toast);
    }

    const kpiGrid = document.createElement('div');
    kpiGrid.className = 'insights-kpi-grid';
    const kpis: { label: string; value: string; sub: string }[] = [
      {
        label: lang === 'de' ? 'Rätsel-Versuche' : 'Riddle Attempts',
        value: `${summary.correctAttempts} / ${summary.totalAttempts}`,
        sub:
          summary.firstTryAccuracyPct !== null
            ? `${summary.firstTryAccuracyPct}% ${lang === 'de' ? 'beim 1. Versuch' : '1st-try accuracy'}`
            : lang === 'de'
              ? 'Noch keine Versuche'
              : 'No attempts yet',
      },
      {
        label: lang === 'de' ? 'Ø Lösezeit' : 'Avg Solve Time',
        value: summary.avgSolveSec !== null ? `${summary.avgSolveSec}s` : '—',
        sub: `${summary.pureMathAttempts} 🔢 · ${summary.storyModeAttempts} 📖`,
      },
      {
        label: lang === 'de' ? 'Hilfen & Stolperer' : 'Friction Signals',
        value: `${summary.declines + summary.hintsUsed + summary.widgetErrors}`,
        sub:
          lang === 'de'
            ? `${summary.declines} zu schwer · ${summary.hintsUsed} Tipps · ${summary.widgetErrors} Schritt-Fehler`
            : `${summary.declines} declined · ${summary.hintsUsed} hints · ${summary.widgetErrors} step errors`,
      },
      {
        label: lang === 'de' ? 'Sitzungen / Events' : 'Sessions / Events',
        value: `${summary.sessionCount} / ${summary.totalEvents}`,
        sub: `${this.pacing.learnedSpellIds.size} ${lang === 'de' ? 'Zauber gelernt' : 'spells learned'}`,
      },
    ];
    for (const k of kpis) {
      const box = document.createElement('div');
      box.className = 'insights-kpi';
      box.innerHTML = `
        <div class="insights-kpi-label">${k.label}</div>
        <div class="insights-kpi-value">${k.value}</div>
        <div class="insights-kpi-sub">${k.sub}</div>
      `;
      kpiGrid.appendChild(box);
    }
    card.appendChild(kpiGrid);

    if (summary.frictionHotspots.length > 0) {
      const sec = document.createElement('div');
      sec.className = 'insights-section';
      const title = document.createElement('div');
      title.className = 'insights-section-title';
      title.textContent =
        lang === 'de'
          ? '🔍 Aufgaben-Übersicht (sortiert nach Schwierigkeit)'
          : '🔍 Spell Hotspots (sorted by friction)';
      sec.appendChild(title);

      const list = document.createElement('div');
      list.className = 'insights-list';
      for (const item of summary.frictionHotspots.slice(0, 8)) {
        const sp = CURRICULUM_SPELLS.find((s) => s.id === item.spellId);
        const name = sp ? pick(sp.name, lang) : item.spellId;
        const row = document.createElement('div');
        row.className = 'insights-row';
        const timeStr = item.avgSolveSec !== null ? `${item.avgSolveSec}s` : '—';
        row.innerHTML = `
          <span class="insights-row-name">${name}</span>
          <span class="insights-row-meta">✓${item.correct} ✕${item.wrong} · ⏱ ${timeStr}</span>
        `;
        list.appendChild(row);
      }
      sec.appendChild(list);
      card.appendChild(sec);
    }

    if (summary.widgetHotspots.length > 0) {
      const sec = document.createElement('div');
      sec.className = 'insights-section';
      const title = document.createElement('div');
      title.className = 'insights-section-title';
      title.textContent =
        lang === 'de'
          ? '🧮 Interaktive Werkzeuge (Waage & Schriftliches Rechnen)'
          : '🧮 Interactive Widgets (Balance Scale & Written Calc)';
      sec.appendChild(title);

      const list = document.createElement('div');
      list.className = 'insights-list';
      for (const w of summary.widgetHotspots.slice(0, 6)) {
        const row = document.createElement('div');
        row.className = 'insights-row';
        row.innerHTML = `
          <span class="insights-row-name">${w.widget} · ${w.action}${w.detail ? ` (${w.detail})` : ''}</span>
          <span class="insights-row-meta">${w.count}×</span>
        `;
        list.appendChild(row);
      }
      sec.appendChild(list);
      card.appendChild(sec);
    }

    if (events.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'riddle-prompt';
      empty.textContent =
        lang === 'de'
          ? 'Spiele ein paar Zauber oder Kämpfe — danach erscheinen hier alle Daten zum Herunterladen!'
          : 'Play a few spells or battles — your downloadable play insights will appear right here!';
      card.appendChild(empty);
    }

    return card;
  }
}
