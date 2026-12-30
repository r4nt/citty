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
  getMathTopicClass,
  getTrackForSpellId,
  getTrackLinearStep,
  hasWordProblem,
  MATH_TOPIC_CLASSES,
  MathTopicClass,
  SKILL_TRACKS,
  SkillTrackId,
  stepInsideTrack,
} from '../math/curriculum';
import { AdaptivePacingEngine } from '../math/pacing';
import {
  computeDiverseBossConfig,
  computeThemedMonsterLife,
  getMonsterAffinity,
  getSpellAffinity,
  MonsterAffinityProfile,
  pickAutoAdjustedBattleSpell,
  pickNextBossWeakness,
  SpellAffinityKind,
} from '../math/scaling';
import {
  IntensityLevel,
  MathBranch,
  MathRiddle,
  resolveExpr,
  SkullRating,
  SpellDef,
} from '../math/types';
import { StructuredUserAnswer, validateAnswer } from '../math/validator';
import { renderDiagramSVG } from './diagrams';
import {
  isDirectEquationModeActive,
  setSavedEquationSolveMode,
} from './equationSolver';
import { preventAwkwardMathBreaks } from './lessonFormatter';
import {
  isInteractiveExpected,
  renderBattleAffinityStrip,
  renderBranchingPathsStrip,
  renderCharacterLessonStage,
  renderCollapsibleTrackPicker,
  renderGradeRangeControl,
  renderImmuneGate,
  renderPracticeModeToggle,
} from './lessonStage';
import { createStructuredMathInput, StructuredInputWidget } from './mathInput';
import { renderInteractiveSkillGraph } from './skillGraphView';
import type { ChapterJumpPreset } from './storyModal';

type PreviewTab = 'adaptive' | 'graph' | 'browser' | 'battle' | 'map';
type LessonStage = 'lesson' | 'dummy' | 'rate';

const BRANCH_ICON: Record<MathBranch, string> = {
  arithmetic: '➕',
  measures: '⏰',
  geometry: '📐',
  fractions: '🍕',
  logic: '🔮',
};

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

interface MonsterPreset {
  name: { de: string; en: string };
  archetype: string;
  baseLife: number;
  powerScale: number;
  emoji: string;
}

interface BossPreset {
  name: { de: string; en: string };
  chapter: number;
  kind: 'miniboss' | 'boss1' | 'boss2';
  emoji: string;
}

const MONSTER_PRESETS: readonly MonsterPreset[] = [
  { name: { de: 'Schattenschleim', en: 'Shadow Slime' }, archetype: 'slime', baseLife: 3, powerScale: 0.75, emoji: '👾' },
  { name: { de: 'Laternenfledermaus', en: 'Lantern Bat' }, archetype: 'bat', baseLife: 4, powerScale: 0.9, emoji: '🦇' },
  { name: { de: 'Hafen-Geisterratte', en: 'Dock Ghost-Rat' }, archetype: 'rat', baseLife: 5, powerScale: 1.0, emoji: '🐀' },
  { name: { de: 'Schattenspinne', en: 'Shadow Spider' }, archetype: 'spider', baseLife: 6, powerScale: 1.0, emoji: '🕷️' },
  { name: { de: 'Fluchkürbis', en: 'Cursed Pumpkin' }, archetype: 'pumpkin', baseLife: 7, powerScale: 1.15, emoji: '🎃' },
];

const BOSS_PRESETS: readonly BossPreset[] = [
  {
    name: { de: 'Dornenschatten (Kap. 1)', en: 'Bramble Shade (Ch. 1)' },
    chapter: 1,
    kind: 'boss1',
    emoji: '🌿',
  },
  {
    name: { de: 'Schattenmagier Umbra (Kap. 2)', en: 'Lord Umbra (Ch. 2)' },
    chapter: 2,
    kind: 'boss2',
    emoji: '🧙',
  },
  {
    name: { de: 'Mond-Scherben-Wächter', en: 'Moon-Shard Guardian' },
    chapter: 1,
    kind: 'miniboss',
    emoji: '💎',
  },
];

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
  private readonly insightsBtn: HTMLButtonElement;
  private readonly langBtn: HTMLButtonElement;

  private isOpen = false;
  private activeTab: PreviewTab = 'graph';
  private showInsights = false;
  private insightsToast: string | null = null;
  private trackPickerOpen = false;
  private battlePickerOpen = false;
  private browserGradeFilter: number | 'all' = 'all';
  private browserClassFilter: MathTopicClass | 'all' = 'all';
  private browserGroupBy: 'class' | 'grade' = 'class';

  // Lesson & Dummy state
  private activeSpellIndex = 0;
  private stage: LessonStage = 'lesson';
  private cardIndex = 0;
  private currentIntensity: IntensityLevel = 0;
  private practiceStoryMode = false;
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
  private battleStoryMode = false;
  private battleRiddle: MathRiddle | null = null;
  private bossMaxHp = 15;
  private bossHp = 15;
  private bossTurnsLeft = 4;
  private bossMistakesLeft = 2;
  private bossShieldedTracks: SkillTrackId[] = [];
  private bossWeakTrack: SkillTrackId = 'add-sub';
  private lastBattleSpellId: string | null = null;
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

    this.insightsBtn = document.createElement('button');
    this.insightsBtn.type = 'button';
    this.insightsBtn.className = 'icon-btn grimoire-insights-btn';
    this.insightsBtn.textContent = '📊';
    this.insightsBtn.title = 'Play Insights & Export JSON / Lern-Statistik';
    this.insightsBtn.setAttribute('aria-label', 'Play Insights');
    this.insightsBtn.addEventListener('click', () => {
      this.showInsights = !this.showInsights;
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

    headerActions.append(this.insightsBtn, this.langBtn, closeBtn);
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
    if (!this.pacing.isSpellInGradeRange(CURRICULUM_SPELLS[this.activeSpellIndex])) {
      const firstAllowed = CURRICULUM_SPELLS.findIndex((s) => this.pacing.isSpellInGradeRange(s));
      if (firstAllowed >= 0) this.activeSpellIndex = firstAllowed;
    }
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

  private generateDummyRiddle(spell: SpellDef, intensity: IntensityLevel): MathRiddle {
    if (this.practiceStoryMode && hasWordProblem(spell.id)) {
      const wp = generateWordProblem(spell.id, intensity);
      if (wp) return wp;
    }
    return spell.generate(intensity);
  }

  private enterDummyStage(): void {
    if (!this.pacing.isSpellInGradeRange(CURRICULUM_SPELLS[this.activeSpellIndex])) {
      const firstAllowed = CURRICULUM_SPELLS.findIndex((s) => this.pacing.isSpellInGradeRange(s));
      if (firstAllowed >= 0) this.activeSpellIndex = firstAllowed;
    }
    const spell = CURRICULUM_SPELLS[this.activeSpellIndex];
    this.stage = 'dummy';
    this.currentRiddle = this.generateDummyRiddle(spell, this.currentIntensity);
    this.riddleStartMs = performance.now();
    this.riddleRetries = 0;
    this.lastFeedback = null;
    this.render();
  }

  private startBattle(): void {
    this.battleOutcome = 'playing';
    this.battleFeedback = null;
    const summaries = this.pacing.getBattleTrackSummaries(CURRICULUM_SPELLS);
    const availableTracks = summaries.map((s) => s.track.id);
    const learnedCandidates = CURRICULUM_SPELLS.map((spell, spellIndex) => ({
      spell,
      spellIndex,
      savedIntensity: this.pacing.getIntensity(spell.id),
    })).filter(
      ({ spell }) =>
        this.pacing.learnedSpellIds.has(spell.id) && this.pacing.isSpellInGradeRange(spell),
    );
    const fallbackCandidates = summaries.map((s) => ({
      spell: s.currentSpell,
      spellIndex: s.currentSpellIndex,
      savedIntensity: s.progress.intensity,
    }));

    if (this.battleMode === 'boss') {
      const boss = BOSS_PRESETS[this.bossIdx];
      const cfg = computeDiverseBossConfig(
        boss.kind,
        this.pacing.getLearnedTrackPowers(CURRICULUM_SPELLS),
      );
      this.bossMaxHp = cfg.maxHp;
      this.bossHp = cfg.maxHp;
      this.bossTurnsLeft = cfg.maxTurns;
      this.bossMistakesLeft = cfg.maxMistakes;
      this.bossShieldedTracks = [];
      const eligible = this.pacing.getBossEligibleTracks(CURRICULUM_SPELLS);
      this.bossWeakTrack = pickNextBossWeakness([], eligible);
      const paceTarget = Math.ceil(cfg.maxHp / Math.max(1, cfg.maxTurns));
      const picked = pickAutoAdjustedBattleSpell({
        learnedCandidates,
        fallbackCandidates,
        affinity: { weakTracks: [this.bossWeakTrack], immuneTracks: [] },
        targetPower: paceTarget,
        overkillTarget: paceTarget,
        isBoss: true,
        lastSpellId: this.lastBattleSpellId,
      });
      this.battleSpellIdx = picked.spellIndex;
      this.battleIntensity = picked.intensity;
      this.lastBattleSpellId = CURRICULUM_SPELLS[picked.spellIndex]?.id ?? null;
    } else {
      const preset = MONSTER_PRESETS[this.monsterIdx];
      const life = computeThemedMonsterLife(
        preset.archetype,
        preset.powerScale,
        preset.baseLife,
        this.pacing.getTrackPowerMap(CURRICULUM_SPELLS),
      );
      const overkillThreshold = Math.max(life + 2, Math.round(life * 1.25));
      const picked = pickAutoAdjustedBattleSpell({
        learnedCandidates,
        fallbackCandidates,
        affinity: getMonsterAffinity(preset.archetype, availableTracks),
        targetPower: life,
        overkillTarget: overkillThreshold,
        isBoss: false,
        lastSpellId: this.lastBattleSpellId,
      });
      this.battleSpellIdx = picked.spellIndex;
      this.battleIntensity = picked.intensity;
      this.lastBattleSpellId = CURRICULUM_SPELLS[picked.spellIndex]?.id ?? null;
    }
    this.battleRiddle = null;
    this.render();
  }

  private render(): void {
    this.disposeInput();
    const lang = getLang();

    this.titleEl.textContent = pick(UI_STRINGS.previewTitle, lang);
    this.langBtn.textContent = lang === 'de' ? 'DE / EN' : 'EN / DE';
    this.insightsBtn.classList.toggle('icon-btn-accent', this.showInsights);
    this.insightsBtn.title =
      lang === 'de'
        ? 'Lern-Statistik & JSON herunterladen'
        : 'Play Insights & Download JSON';
    const shortVer =
      typeof __APP_VERSION__ === 'string' ? __APP_VERSION__.slice(-7) : 'dev';
    this.metaEl.innerHTML = `
      <span class="grimoire-badge">${pick(UI_STRINGS.collarLabel, lang)} Lv. ${this.pacing.collarLevel}</span>
      <span class="grimoire-badge grimoire-badge-gold">✦ ${this.pacing.starlightSparks} ${pick(UI_STRINGS.sparksLabel, lang)}</span>
      <span class="grimoire-badge grimoire-badge-ver" title="Build version">v${shortVer}</span>
    `;

    // Responsive Spellbook sizing: spacious wide canvas for RPG Skill Tree & All Spells/Map!
    const isTreeTab = !this.showInsights && this.activeTab === 'graph';
    const isMediumTab =
      !this.showInsights && (this.activeTab === 'browser' || this.activeTab === 'map');
    this.panelEl.classList.toggle('grimoire-wide', isTreeTab);
    this.panelEl.classList.toggle('grimoire-medium', isMediumTab);
    this.bodyEl.classList.toggle('grimoire-body-tree', isTreeTab);

    // Tabs (RPG Skill Tree first & default!) + inline Grade Range limiter on the same bar
    this.tabsEl.innerHTML = '';
    const tabsGroup = document.createElement('div');
    tabsGroup.className = 'grimoire-tabs-group';
    const tabs: { id: PreviewTab; label: string }[] = [
      { id: 'graph', label: `🌳 ${pick(UI_STRINGS.tabGraph, lang)}` },
      { id: 'map', label: `🗺️ ${pick(UI_STRINGS.tabMap, lang)}` },
      { id: 'adaptive', label: pick(UI_STRINGS.tabAdaptive, lang) },
      { id: 'browser', label: pick(UI_STRINGS.tabBrowser, lang) },
      { id: 'battle', label: pick(UI_STRINGS.tabBattle, lang) },
    ];
    for (const t of tabs) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `grimoire-tab ${!this.showInsights && this.activeTab === t.id ? 'active' : ''}`;
      btn.textContent = t.label;
      btn.addEventListener('click', () => {
        this.showInsights = false;
        this.activeTab = t.id;
        if (t.id === 'battle' && this.battleRiddle === null && this.battleOutcome === 'playing') {
          this.startBattle();
          return;
        }
        this.render();
      });
      tabsGroup.appendChild(btn);
    }
    this.tabsEl.appendChild(tabsGroup);

    if (!this.showInsights && this.activeTab !== 'map') {
      const gradeCtl = renderGradeRangeControl({
        minGrade: this.pacing.minGrade,
        maxGrade: this.pacing.maxGrade,
        variant: 'inline',
        onChange: (lo, hi) => {
          this.callbacks.onSoundClick?.();
          this.pacing.setGradeRange(lo, hi, CURRICULUM_SPELLS);
          if (!this.pacing.isSpellInGradeRange(CURRICULUM_SPELLS[this.activeSpellIndex])) {
            this.activeSpellIndex = this.pacing.cursorIndex;
            this.currentRiddle = null;
            this.cardIndex = 0;
          }
          if (
            typeof this.browserGradeFilter === 'number' &&
            (this.browserGradeFilter < lo || this.browserGradeFilter > hi)
          ) {
            this.browserGradeFilter = 'all';
          }
          this.callbacks.onGradeRangeChanged?.();
          if (this.activeTab === 'battle') {
            this.startBattle();
            return;
          }
          this.render();
        },
      });
      gradeCtl.classList.add('grimoire-tab-grade-range');
      this.tabsEl.appendChild(gradeCtl);
    }

    this.bodyEl.innerHTML = '';
    if (this.showInsights) {
      this.renderInsightsTab();
    } else if (this.activeTab === 'map') {
      this.renderMapTab();
    } else if (this.activeTab === 'graph') {
      this.renderGraphTab();
    } else if (this.activeTab === 'adaptive') {
      this.renderAdaptiveTab();
    } else if (this.activeTab === 'browser') {
      this.renderBrowserTab();
    } else {
      this.renderBattleTab();
    }
  }

  /**
   * Seamless Track-Ladder Power Dial:
   * − / + adjusts intensity (-1..+2) AND seamlessly walks into easier/harder rungs inside the SAME track!
   * Shows Relative Sweet-Spot Battle Power (⚡ 3..9) calibrated to the child's personal skill in this track!
   */
  private isStoryBoosted(spellId: string, storyMode: boolean): boolean {
    return storyMode && hasWordProblem(spellId);
  }

  private formatIntensityPillText(
    intensity: IntensityLevel,
    power: number,
    storyBoost: boolean,
    affinity: SpellAffinityKind = 'neutral',
  ): string {
    const lang = getLang();
    const nameKey = String(intensity) as '-1' | '0' | '1' | '2';
    if (affinity === 'immune') {
      return `${pick(UI_STRINGS.intensityNames[nameKey], lang)} · 🛡️ ${lang === 'de' ? 'Immun' : 'Immune'}`;
    }
    const weakMark = affinity === 'weak' ? '💥 ' : '';
    return `${pick(UI_STRINGS.intensityNames[nameKey], lang)} · ${weakMark}⚡ ${power}${storyBoost ? ' 📖' : ''}`;
  }

  private renderTrackPowerDial(
    spell: SpellDef,
    intensity: IntensityLevel,
    onStep: (nextSpellIdx: number, nextIntensity: IntensityLevel, changedRung: boolean) => void,
    storyBoost = false,
    directEquation = false,
    affinity: SpellAffinityKind = 'neutral',
    isBoss = false,
  ): HTMLElement {
    const lang = getLang();
    const wrap = document.createElement('div');
    wrap.className = 'intensity-dial';

    const allowedIds = this.pacing.getAllowedSpellIds(CURRICULUM_SPELLS);
    const downStep = stepInsideTrack(spell.id, intensity, -1, allowedIds);
    const upStep = stepInsideTrack(spell.id, intensity, 1, allowedIds);
    const canStepDown =
      downStep.spellId !== spell.id || downStep.intensity !== intensity;
    const canStepUp = upStep.spellId !== spell.id || upStep.intensity !== intensity;

    const minus = document.createElement('button');
    minus.type = 'button';
    minus.className = 'dial-btn';
    minus.textContent = '−';
    minus.title = lang === 'de' ? 'Leichter' : 'Easier';
    minus.disabled = !canStepDown;
    minus.addEventListener('click', () => {
      if (!canStepDown) return;
      const idx = findGlobalSpellIndex(CURRICULUM_SPELLS, downStep.spellId);
      if (idx >= 0) onStep(idx, downStep.intensity, downStep.changedRung);
    });

    const pill = document.createElement('span');
    pill.className = 'intensity-pill';
    const power = this.pacing.getScaledSpellPower(spell, intensity, {
      isStoryPuzzle: storyBoost,
      isDirectEquation: directEquation,
      affinity,
      isBoss,
    });
    pill.textContent = this.formatIntensityPillText(intensity, power, storyBoost, affinity);

    const plus = document.createElement('button');
    plus.type = 'button';
    plus.className = 'dial-btn';
    plus.textContent = '+';
    plus.title = lang === 'de' ? 'Schwerer' : 'Harder';
    plus.disabled = !canStepUp;
    plus.addEventListener('click', () => {
      if (!canStepUp) return;
      const idx = findGlobalSpellIndex(CURRICULUM_SPELLS, upStep.spellId);
      if (idx >= 0) onStep(idx, upStep.intensity, upStep.changedRung);
    });

    wrap.append(minus, pill, plus);
    return wrap;
  }

  private renderAdaptiveTab(): void {
    const lang = getLang();
    if (!this.pacing.isSpellInGradeRange(CURRICULUM_SPELLS[this.activeSpellIndex])) {
      const firstAllowed = CURRICULUM_SPELLS.findIndex((s) => this.pacing.isSpellInGradeRange(s));
      if (firstAllowed >= 0) this.activeSpellIndex = firstAllowed;
    }
    const spell = CURRICULUM_SPELLS[this.activeSpellIndex];
    const activeTrackInfo = getTrackForSpellId(spell.id);

    // Compact collapsible 1-line Track Selector (expands 11-track drawer on tap!)
    const trailingActions = document.createElement('div');
    trailingActions.className = 'track-picker-links';
    const resetBtn = document.createElement('button');
    resetBtn.type = 'button';
    resetBtn.className = 'link-btn';
    resetBtn.textContent = pick(UI_STRINGS.resetPace, lang);
    resetBtn.addEventListener('click', () => {
      this.pacing.reset();
      this.startLesson(0, false, 0);
    });
    trailingActions.appendChild(resetBtn);

    if (this.callbacks.onRestartStory) {
      const restartStoryBtn = document.createElement('button');
      restartStoryBtn.type = 'button';
      restartStoryBtn.className = 'link-btn';
      restartStoryBtn.style.color = '#fda4af';
      restartStoryBtn.textContent = `↺ ${pick(UI_STRINGS.newStoryBtn, lang)}`;
      restartStoryBtn.addEventListener('click', () => {
        this.close();
        this.callbacks.onRestartStory?.();
      });
      trailingActions.appendChild(restartStoryBtn);
    }

    this.bodyEl.appendChild(
      renderCollapsibleTrackPicker({
        pacing: this.pacing,
        activeSpellId: spell.id,
        expanded: this.trackPickerOpen,
        mode: 'topic',
        onToggleExpanded: (next) => {
          this.trackPickerOpen = next;
          this.render();
        },
        onSelectTrack: (idx, intensity) => {
          this.startLesson(idx, false, intensity);
        },
        trailingEl: trailingActions,
      }),
    );

    if (this.callbacks.onJumpChapter && this.trackPickerOpen) {
      this.bodyEl.appendChild(this.renderChapterJumpBar());
    }

    // Compact Spell Stage Header (no duplicate teacher line — portrait sits right inside lesson!)
    const spellCard = document.createElement('div');
    spellCard.className = 'spell-stage-card';
    spellCard.style.setProperty('--spell-accent', spell.accentColor);

    if (this.stage === 'dummy' && !this.currentRiddle) {
      this.currentRiddle = this.generateDummyRiddle(spell, this.currentIntensity);
      this.riddleStartMs = performance.now();
    }
    const activeStoryBoost =
      this.stage === 'dummy' && this.isStoryBoosted(spell.id, this.practiceStoryMode);
    const activeDirectEq =
      this.stage === 'dummy' && isDirectEquationModeActive(this.currentRiddle?.expected);
    const power = this.pacing.getScaledSpellPower(spell, this.currentIntensity, {
      isStoryPuzzle: activeStoryBoost,
      isDirectEquation: activeDirectEq,
    });
    const catPillHtml = activeTrackInfo
      ? `<span class="spell-category-pill" style="--cat-color:${activeTrackInfo.track.color}">${activeTrackInfo.track.icon} ${pick(activeTrackInfo.track.name, lang)} · ${pick(UI_STRINGS.gradeLabel, lang)} ${spell.grade}</span>`
      : '';
    const head = document.createElement('div');
    head.className = 'spell-stage-head spell-stage-head-compact';
    head.innerHTML = `
      <div class="spell-stage-head-main">
        <div class="spell-stage-meta-row">${catPillHtml}<span class="lp-ref">${spell.lehrplanRef}</span></div>
        <h3 class="spell-name">${pick(spell.name, lang)}</h3>
      </div>
      <div class="spell-power-chip" title="${lang === 'de' ? 'Kampfkraft relativ zu deiner Stufe in diesem Gebiet' : 'Battle Power relative to your personal level in this track'}">⚡ ${power}</div>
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
    renderCharacterLessonStage({
      spell,
      cardIndex: this.cardIndex,
      container,
      onCardIndexChange: (nextCardIdx) => {
        this.cardIndex = nextCardIdx;
        this.render();
      },
      onJumpToRung: (nextGlobalIdx) => {
        this.callbacks.onSoundClick?.();
        this.startLesson(nextGlobalIdx, false, 0);
      },
      onDecline: () => {
        const decision = this.pacing.recordTrial(
          this.activeSpellIndex,
          {
            spellId: spell.id,
            branch: spell.branch,
            basePower: spell.basePower,
            intensity: this.currentIntensity,
            rating: 'declined',
            solveSeconds: 0,
            expectedSeconds: 10,
            retries: 0,
          },
          CURRICULUM_SPELLS,
        );
        this.startLesson(decision.nextIndex, false, decision.recommendedIntensity);
      },
      onTryDummy: () => this.enterDummyStage(),
      learnedSpellIds: this.pacing.learnedSpellIds,
      allowedSpellIds: this.pacing.getAllowedSpellIds(CURRICULUM_SPELLS),
      onSoundSuccess: () => this.callbacks.onSoundSuccess?.(),
      onRegisterInput: (handle) => {
        this.activeInput = handle;
      },
    });
  }

  private renderDummyStage(spell: SpellDef, container: HTMLElement): void {
    const lang = getLang();
    if (!this.currentRiddle) {
      this.currentRiddle = spell.generate(this.currentIntensity);
      this.riddleStartMs = performance.now();
    }
    const riddle = this.currentRiddle;
    const dummyStoryBoost = this.isStoryBoosted(spell.id, this.practiceStoryMode);
    const dummyDirectEq = isDirectEquationModeActive(riddle.expected);

    // ONE compact unified toolbar: Power Dial + Pure/Story Toggle + Lesson button
    const toolbar = document.createElement('div');
    toolbar.className = 'spell-toolbar';
    const powerDial = this.renderTrackPowerDial(
      spell,
      this.currentIntensity,
      (nextIdx, nextInt, changedRung) => {
        this.activeSpellIndex = nextIdx;
        this.currentIntensity = nextInt;
        const nextSpell = CURRICULUM_SPELLS[nextIdx];
        if (changedRung && !this.pacing.learnedSpellIds.has(nextSpell.id)) {
          this.lastFeedback = {
            kind: 'info',
            text:
              lang === 'de'
                ? `✨ Neue Stufe: „${nextSpell.name.de}“! Tippe auf „📖 Lektion“, wenn du die Erklärung sehen möchtest.`
                : `✨ New level: “${nextSpell.name.en}”! Tap “📖 Lesson” if you want to see the explanation first.`,
          };
          this.stage = 'dummy';
          this.currentRiddle = this.generateDummyRiddle(nextSpell, nextInt);
          this.riddleStartMs = performance.now();
          this.riddleRetries = 0;
          this.render();
        } else {
          this.enterDummyStage();
        }
      },
      dummyStoryBoost,
      dummyDirectEq,
    );
    toolbar.appendChild(powerDial);

    if (hasWordProblem(spell.id)) {
      toolbar.appendChild(
        renderPracticeModeToggle(this.practiceStoryMode, (nextStory) => {
          this.callbacks.onSoundClick?.();
          this.practiceStoryMode = nextStory;
          this.enterDummyStage();
        }),
      );
    }

    const lessonShortcut = document.createElement('button');
    lessonShortcut.type = 'button';
    lessonShortcut.className = 'mini-btn toolbar-lesson-btn';
    lessonShortcut.textContent = lang === 'de' ? '📖 Lektion' : '📖 Lesson';
    lessonShortcut.addEventListener('click', () => {
      this.stage = 'lesson';
      this.cardIndex = 0;
      this.render();
    });
    toolbar.appendChild(lessonShortcut);
    container.appendChild(toolbar);

    if (riddle.diagram) {
      const diagWrap = document.createElement('div');
      diagWrap.className = 'diagram-box';
      diagWrap.innerHTML = renderDiagramSVG(riddle.diagram, lang);
      container.appendChild(diagWrap);
    }

    const prompt = document.createElement('div');
    prompt.className =
      riddle.riddleStyle === 'word-problem' ? 'riddle-prompt riddle-prompt-story' : 'riddle-prompt';
    prompt.textContent = pick(riddle.prompt, lang);
    container.appendChild(prompt);

    const exprText = resolveExpr(riddle.expression, lang);
    if (exprText.trim().length > 0 && !isInteractiveExpected(riddle.expected)) {
      const expr = document.createElement('div');
      expr.className = 'riddle-expression';
      expr.textContent = preventAwkwardMathBreaks(exprText);
      container.appendChild(expr);
    }

    if (this.lastFeedback) {
      const fb = document.createElement('div');
      fb.className = `math-feedback ${this.lastFeedback.kind}`;
      fb.textContent = this.lastFeedback.text;
      container.appendChild(fb);
    }

    let dummyHintUsed = false;
    const handleSubmit = (ans: StructuredUserAnswer) => {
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
        this.lastSolveSeconds = Math.max(0.5, (performance.now() - this.riddleStartMs) / 1000);
        this.pacing.recordExerciseSolve(
          spell.id,
          {
            solveSeconds: this.lastSolveSeconds,
            expectedSeconds: riddle.expectedSeconds,
            retries: this.riddleRetries,
            usedHint: dummyHintUsed,
          },
          CURRICULUM_SPELLS,
        );
        this.lastSpellPower = this.pacing.getScaledSpellPower(spell, this.currentIntensity, {
          isStoryPuzzle: riddle.riddleStyle === 'word-problem',
          isDirectEquation: usedDirect,
        });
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

    this.activeInput = createStructuredMathInput(riddle.expected, lang, handleSubmit, {
      onHintUsed: () => {
        dummyHintUsed = true;
      },
      onEquationModeChange: (nextMode) => {
        const nextPower = this.pacing.getScaledSpellPower(spell, this.currentIntensity, {
          isStoryPuzzle: dummyStoryBoost,
          isDirectEquation: nextMode === 'direct',
        });
        const pillEl = powerDial.querySelector('.intensity-pill');
        if (pillEl) {
          pillEl.textContent = this.formatIntensityPillText(
            this.currentIntensity,
            nextPower,
            dummyStoryBoost,
          );
        }
        const chipEl = container.querySelector('.spell-power-chip');
        if (chipEl) chipEl.textContent = `⚡ ${nextPower}`;
      },
    });
    container.appendChild(this.activeInput.element);

    // Subtle footer escape hatch + ceiling Next Paths placed BELOW the math problem
    const dummyFoot = document.createElement('div');
    dummyFoot.className = 'dummy-footer-links';
    const tooHardDummyBtn = document.createElement('button');
    tooHardDummyBtn.type = 'button';
    tooHardDummyBtn.className = 'ghost-link-btn';
    tooHardDummyBtn.textContent =
      lang === 'de' ? '🐢 Zu schwer · kleinerer Schritt' : '🐢 Too hard · smaller step';
    tooHardDummyBtn.addEventListener('click', () => {
      const decision = this.pacing.recordTrial(
        this.activeSpellIndex,
        {
          spellId: spell.id,
          branch: spell.branch,
          basePower: spell.basePower,
          intensity: this.currentIntensity,
          rating: 'declined',
          solveSeconds: 0,
          expectedSeconds: 10,
          retries: 0,
        },
        CURRICULUM_SPELLS,
      );
      this.startLesson(decision.nextIndex, true, decision.recommendedIntensity);
    });
    dummyFoot.appendChild(tooHardDummyBtn);
    container.appendChild(dummyFoot);

    const allowedIdsAtDummy = this.pacing.getAllowedSpellIds(CURRICULUM_SPELLS);
    const posAtDummy = getTrackLinearStep(spell.id, this.currentIntensity, allowedIdsAtDummy);
    if (posAtDummy && posAtDummy.linearIndex >= posAtDummy.totalSteps - 1) {
      const branchBar = renderBranchingPathsStrip(
        spell.id,
        this.pacing.learnedSpellIds,
        (nextGlobalIdx) => {
          this.callbacks.onSoundClick?.();
          this.startLesson(nextGlobalIdx, false, 0);
        },
        allowedIdsAtDummy,
      );
      if (branchBar) container.appendChild(branchBar);
    }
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
        const decision = this.pacing.recordTrial(
          this.activeSpellIndex,
          {
            spellId: spell.id,
            branch: spell.branch,
            basePower: spell.basePower,
            intensity: this.currentIntensity,
            rating: r.rating,
            solveSeconds: this.lastSolveSeconds,
            expectedSeconds: this.currentRiddle?.expectedSeconds ?? 12,
            retries: this.riddleRetries,
          },
          CURRICULUM_SPELLS,
        );
        recordPlayEvent({
          type: 'riddle_rated',
          spellId: spell.id,
          intensity: this.currentIntensity,
          storyMode: this.practiceStoryMode,
          rating: r.rating,
          solveSec: Math.round(this.lastSolveSeconds * 10) / 10,
          retries: this.riddleRetries,
        });
        this.startLesson(decision.nextIndex, false, decision.recommendedIntensity);
      });
      skullRow.appendChild(btn);
    }

    container.appendChild(skullRow);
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
          this.activeTab = 'adaptive';
          this.startLesson(Math.max(0, globalIdx), false);
        },
        onPracticeDummy: (localIndex, wordProblemOnly) => {
          const sp = visibleSpells[localIndex];
          const globalIdx = sp ? findGlobalSpellIndex(CURRICULUM_SPELLS, sp.id) : 0;
          this.activeTab = 'adaptive';
          this.activeSpellIndex = Math.max(0, globalIdx);
          const spell = CURRICULUM_SPELLS[this.activeSpellIndex];
          this.currentIntensity = this.pacing.getIntensity(spell.id);
          this.practiceStoryMode = Boolean(wordProblemOnly && hasWordProblem(spell.id));
          this.cardIndex = 0;
          this.enterDummyStage();
        },
        onToggleUnlockAllMode: (next) => {
          this.callbacks.onSoundClick?.();
          this.pacing.setUnlockAllMode(next);
          this.render();
        },
      },
      this.pacing.spellMastery,
      {
        unlockAllMode: this.pacing.unlockAllMode,
        readyToLearn: this.pacing.getReadyToLearnSpells(CURRICULUM_SPELLS),
        allLearnedMastered: this.pacing.areAllLearnedSpellsMastered(CURRICULUM_SPELLS),
      },
    );
    this.bodyEl.appendChild(graphEl);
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
    const objectivesSvg = isCh2 && snap.codeLocks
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
    if (this.callbacks.onJumpChapter) {
      this.bodyEl.appendChild(this.renderChapterJumpBar());
    }
  }

  private renderBrowserTab(): void {
    const lang = getLang();
    const inRangeSpells = CURRICULUM_SPELLS.filter((s) => this.pacing.isSpellInGradeRange(s));

    // 1. Math Class filter chips (All + 6 clear Math Classes: Algebra, Arithmetic, Fractions, Geometry, Measures, Data)
    const classRow = document.createElement('div');
    classRow.className = 'preview-tier-row browser-class-row';

    const countByClass = new Map<MathTopicClass, number>();
    for (const s of inRangeSpells) {
      const c = getMathTopicClass(s);
      countByClass.set(c, (countByClass.get(c) ?? 0) + 1);
    }

    const allClassBtn = document.createElement('button');
    allClassBtn.type = 'button';
    allClassBtn.className = `mini-btn ${this.browserClassFilter === 'all' ? 'mini-btn-primary' : ''}`;
    allClassBtn.style.flex = '0 0 auto';
    allClassBtn.textContent =
      lang === 'de'
        ? `Alle Gebiete (${inRangeSpells.length})`
        : `All Topics (${inRangeSpells.length})`;
    allClassBtn.addEventListener('click', () => {
      this.browserClassFilter = 'all';
      this.render();
    });
    classRow.appendChild(allClassBtn);

    for (const meta of MATH_TOPIC_CLASSES) {
      const cnt = countByClass.get(meta.id) ?? 0;
      if (cnt === 0) continue;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `mini-btn ${this.browserClassFilter === meta.id ? 'mini-btn-primary' : ''}`;
      btn.style.flex = '0 0 auto';
      btn.textContent = `${meta.icon} ${pick(meta.label, lang)} (${cnt})`;
      btn.addEventListener('click', () => {
        this.browserClassFilter = meta.id;
        this.render();
      });
      classRow.appendChild(btn);
    }
    this.bodyEl.appendChild(classRow);

    // 2. Grade filter + Sort/Group-By toggle row (dynamically scoped to [minGrade..maxGrade]!)
    const filterRow = document.createElement('div');
    filterRow.className = 'preview-tier-row';
    const filterOptions: (number | 'all')[] = ['all'];
    for (let g = this.pacing.minGrade; g <= this.pacing.maxGrade; g++) {
      filterOptions.push(g);
    }
    for (const opt of filterOptions) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `mini-btn ${this.browserGradeFilter === opt ? 'mini-btn-primary' : ''}`;
      btn.style.flex = '0 0 auto';
      btn.textContent =
        opt === 'all'
          ? lang === 'de'
            ? 'Alle Kl.'
            : 'All Gr.'
          : `${lang === 'de' ? 'Kl.' : 'Gr.'} ${opt}`;
      btn.addEventListener('click', () => {
        this.browserGradeFilter = opt;
        this.render();
      });
      filterRow.appendChild(btn);
    }

    const groupBtn = document.createElement('button');
    groupBtn.type = 'button';
    groupBtn.className = 'mini-btn browser-group-toggle';
    groupBtn.style.flex = '0 0 auto';
    groupBtn.textContent =
      this.browserGroupBy === 'class'
        ? lang === 'de'
          ? '🗂️ Gruppiert: Gebiet ⇄ Klasse'
          : '🗂️ Grouped: Topic ⇄ Grade'
        : lang === 'de'
          ? '🗂️ Gruppiert: Klasse ⇄ Gebiet'
          : '🗂️ Grouped: Grade ⇄ Topic';
    groupBtn.addEventListener('click', () => {
      this.browserGroupBy = this.browserGroupBy === 'class' ? 'grade' : 'class';
      this.render();
    });
    filterRow.appendChild(groupBtn);
    this.bodyEl.appendChild(filterRow);

    const indexed = CURRICULUM_SPELLS.map((spell, idx) => ({
      spell,
      idx,
      topicClass: getMathTopicClass(spell),
    })).filter(
      (item) =>
        this.pacing.isSpellInGradeRange(item.spell) &&
        (this.browserGradeFilter === 'all' || item.spell.grade === this.browserGradeFilter) &&
        (this.browserClassFilter === 'all' || item.topicClass === this.browserClassFilter),
    );

    if (indexed.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'math-feedback info';
      empty.textContent =
        lang === 'de'
          ? 'Keine Zauber in dieser Kombination — probiere „Alle Kl.“!'
          : 'No spells match this topic + grade combo — try “All Gr.”!';
      this.bodyEl.appendChild(empty);
      return;
    }

    const buildCard = (spell: SpellDef, idx: number): HTMLElement => {
      const card = document.createElement('div');
      card.className = 'curriculum-card';
      card.style.setProperty('--spell-accent', spell.accentColor);

      const rating = this.pacing.spellRatings.get(spell.id);
      const ratingBadge =
        rating === 0 ? '○○' : rating === 1 ? '💀○' : rating === 2 ? '💀💀' : '';

      card.innerHTML = `
        <div class="curriculum-card-top">
          <span class="grade-chip">${pick(UI_STRINGS.gradeLabel, lang)} ${spell.grade} · ${spell.lehrplanRef}</span>
          <span class="power-mini">⚡ ${spell.basePower}</span>
        </div>
        <div class="curriculum-card-name">${BRANCH_ICON[spell.branch]} ${pick(spell.name, lang)} ${ratingBadge}</div>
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
      return card;
    };

    if (this.browserGroupBy === 'class') {
      for (const meta of MATH_TOPIC_CLASSES) {
        const items = indexed.filter((it) => it.topicClass === meta.id);
        if (items.length === 0) continue;

        const section = document.createElement('section');
        section.className = 'browser-section';

        const heading = document.createElement('div');
        heading.className = 'browser-section-head';
        heading.style.borderLeftColor = meta.color;
        heading.innerHTML = `<span>${meta.icon} ${pick(meta.label, lang)}</span><span class="browser-section-count">${items.length}</span>`;
        section.appendChild(heading);

        const grid = document.createElement('div');
        grid.className = 'curriculum-grid';
        for (const it of items) grid.appendChild(buildCard(it.spell, it.idx));
        section.appendChild(grid);
        this.bodyEl.appendChild(section);
      }
    } else {
      for (let g = 1; g <= 7; g++) {
        const items = indexed.filter((it) => it.spell.grade === g);
        if (items.length === 0) continue;

        const section = document.createElement('section');
        section.className = 'browser-section';

        const heading = document.createElement('div');
        heading.className = 'browser-section-head';
        heading.innerHTML = `<span>${pick(UI_STRINGS.gradeLabel, lang)} ${g}</span><span class="browser-section-count">${items.length}</span>`;
        section.appendChild(heading);

        const grid = document.createElement('div');
        grid.className = 'curriculum-grid';
        for (const it of items) grid.appendChild(buildCard(it.spell, it.idx));
        section.appendChild(grid);
        this.bodyEl.appendChild(section);
      }
    }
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

    // Enemy Status Card + Affinity Strip
    const trackPowers = this.pacing.getTrackPowerMap(CURRICULUM_SPELLS);
    const availableTracks = Array.from(trackPowers.keys());
    const activeMonsterPreset = MONSTER_PRESETS[this.monsterIdx];
    const monsterLife = computeThemedMonsterLife(
      activeMonsterPreset.archetype,
      activeMonsterPreset.powerScale,
      activeMonsterPreset.baseLife,
      trackPowers,
    );
    const monsterOverkillThreshold = Math.max(monsterLife + 2, Math.round(monsterLife * 1.25));
    const battleAffinity: MonsterAffinityProfile =
      this.battleMode === 'monster'
        ? getMonsterAffinity(activeMonsterPreset.archetype, availableTracks)
        : { weakTracks: [this.bossWeakTrack], immuneTracks: this.bossShieldedTracks };
    const isBossBattle = this.battleMode === 'boss';

    const enemyBox = document.createElement('div');
    enemyBox.className = 'battle-enemy-box';
    if (this.battleMode === 'monster') {
      enemyBox.innerHTML = `
        <div class="enemy-icon">${activeMonsterPreset.emoji}</div>
        <div style="flex:1">
          <div class="enemy-name">${pick(activeMonsterPreset.name, lang)}</div>
          <div class="enemy-stats">${pick(UI_STRINGS.monsterLife, lang)}: <strong>❤️ ${monsterLife}</strong> · ${lang === 'de' ? `Überkraft ab ⚡ ${monsterOverkillThreshold}` : `Overkill at ⚡ ${monsterOverkillThreshold}+`}</div>
        </div>
      `;
    } else {
      const boss = BOSS_PRESETS[this.bossIdx];
      const pct = Math.max(0, Math.round((this.bossHp / this.bossMaxHp) * 100));
      enemyBox.innerHTML = `
        <div class="enemy-icon">${boss.emoji}</div>
        <div style="flex:1">
          <div class="enemy-name">${pick(boss.name, lang)}</div>
          <div class="boss-hp-track"><div class="boss-hp-bar" style="width:${pct}%"></div></div>
          <div class="enemy-stats">
            ${pick(UI_STRINGS.bossHp, lang)}: <strong>${this.bossHp} / ${this.bossMaxHp}</strong> ·
            ${pick(UI_STRINGS.turnsLeft, lang)}: <strong>${this.bossTurnsLeft}</strong> ·
            ${pick(UI_STRINGS.mistakesLeft, lang)}: <strong>${this.bossMistakesLeft}</strong>
          </div>
        </div>
      `;
    }
    this.bodyEl.appendChild(enemyBox);
    this.bodyEl.appendChild(renderBattleAffinityStrip(battleAffinity, isBossBattle));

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

    // Collapsible 1-line Spell Picker + Unified Power & Story Toolbar!
    const spell = CURRICULUM_SPELLS[this.battleSpellIdx];
    if (!this.battleRiddle) {
      this.battleRiddle =
        this.battleStoryMode && hasWordProblem(spell.id)
          ? (generateWordProblem(spell.id, this.battleIntensity) ??
            spell.generate(this.battleIntensity))
          : spell.generate(this.battleIntensity);
    }
    const riddle = this.battleRiddle;
    const battleAff = getSpellAffinity(spell.id, battleAffinity);
    const battleBoost = this.isStoryBoosted(spell.id, this.battleStoryMode);
    const battleDirectEq = isDirectEquationModeActive(riddle.expected);
    const power = this.pacing.getScaledSpellPower(spell, this.battleIntensity, {
      isStoryPuzzle: battleBoost,
      isDirectEquation: battleDirectEq,
      affinity: battleAff,
      isBoss: isBossBattle,
    });

    this.bodyEl.appendChild(
      renderCollapsibleTrackPicker({
        pacing: this.pacing,
        activeSpellId: spell.id,
        expanded: this.battlePickerOpen,
        mode: 'spell',
        affinity: battleAffinity,
        isBoss: isBossBattle,
        onToggleExpanded: (next) => {
          this.battlePickerOpen = next;
          this.render();
        },
        onSelectTrack: (idx, intensity) => {
          this.battleSpellIdx = idx;
          this.battleIntensity = intensity;
          this.battleRiddle = null;
          this.battleFeedback = null;
          this.render();
        },
      }),
    );

    const battleToolbar = document.createElement('div');
    battleToolbar.className = 'spell-toolbar';
    const battleDial = this.renderTrackPowerDial(
      spell,
      this.battleIntensity,
      (nextIdx, nextInt) => {
        this.battleSpellIdx = nextIdx;
        this.battleIntensity = nextInt;
        this.battleRiddle = null;
        this.battleFeedback = null;
        this.render();
      },
      battleBoost,
      battleDirectEq,
      battleAff,
      isBossBattle,
    );
    battleToolbar.appendChild(battleDial);

    if (hasWordProblem(spell.id)) {
      battleToolbar.appendChild(
        renderPracticeModeToggle(this.battleStoryMode, (nextStory) => {
          this.callbacks.onSoundClick?.();
          this.battleStoryMode = nextStory;
          this.battleRiddle = null;
          this.battleFeedback = null;
          this.render();
        }),
      );
    }
    this.bodyEl.appendChild(battleToolbar);

    // Immunity shield gate (both Monsters and Adapting Boss Shields!)
    if (battleAff === 'immune') {
      const enemyTitle =
        this.battleMode === 'monster'
          ? pick(activeMonsterPreset.name, lang)
          : pick(BOSS_PRESETS[this.bossIdx].name, lang);
      this.bodyEl.appendChild(
        renderImmuneGate({
          enemyName: enemyTitle,
          spellId: spell.id,
          affinity: battleAffinity,
          pacing: this.pacing,
          isBoss: isBossBattle,
          onSelectTrack: (idx, nextInt) => {
            this.callbacks.onSoundClick?.();
            this.battleSpellIdx = idx;
            this.battleIntensity = nextInt < 0 ? 0 : nextInt;
            this.battleRiddle = null;
            this.battleFeedback = null;
            this.render();
          },
        }),
      );
      return;
    }

    // Gate check for regular monsters!
    if (this.battleMode === 'monster') {
      if (power < monsterLife) {
        const warn = document.createElement('div');
        warn.className = 'math-feedback error';
        warn.textContent = `⚡ ${power} < ❤️ ${monsterLife} — ${pick(UI_STRINGS.tooWeak, lang)}`;
        this.bodyEl.appendChild(warn);
        if (battleDirectEq) {
          const switchBtn = document.createElement('button');
          switchBtn.type = 'button';
          switchBtn.className = 'primary-btn eq-switch-steps-btn';
          switchBtn.textContent =
            lang === 'de'
              ? '⚖️ Zu Schritt-für-Schritt wechseln (volle Kraft!)'
              : '⚖️ Switch to Step-by-Step (full power!)';
          switchBtn.addEventListener('click', () => {
            this.callbacks.onSoundClick?.();
            setSavedEquationSolveMode('steps');
            this.render();
          });
          this.bodyEl.appendChild(switchBtn);
        }
        return;
      }
    }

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
    pr.className =
      riddle.riddleStyle === 'word-problem' ? 'riddle-prompt riddle-prompt-story' : 'riddle-prompt';
    pr.textContent = pick(riddle.prompt, lang);
    riddleCard.appendChild(pr);
    const battleExprText = resolveExpr(riddle.expression, lang);
    if (battleExprText.trim().length > 0 && !isInteractiveExpected(riddle.expected)) {
      const ex = document.createElement('div');
      ex.className = 'riddle-expression';
      ex.textContent = preventAwkwardMathBreaks(battleExprText);
      riddleCard.appendChild(ex);
    }

    if (this.battleFeedback) {
      const fb = document.createElement('div');
      fb.className = `math-feedback ${this.battleFeedback.kind}`;
      fb.textContent = this.battleFeedback.text;
      riddleCard.appendChild(fb);
    }

    const sandboxStartMs = performance.now();
    let sandboxHintUsed = false;
    this.activeInput = createStructuredMathInput(
      riddle.expected,
      lang,
      (ans) => {
        const res = validateAnswer(riddle.expected, ans);
        const sbElapsedMs = Math.max(200, Math.round(performance.now() - sandboxStartMs));
        recordPlayEvent({
          type: 'riddle_attempt',
          spellId: spell.id,
          intensity: this.battleIntensity,
          storyMode: riddle.riddleStyle === 'word-problem',
          context: 'sandbox',
          correct: res.correct,
          attemptNum: 1,
          elapsedMs: sbElapsedMs,
          note: res.note,
        });
        if (res.correct) {
          this.pacing.recordExerciseSolve(
            spell.id,
            {
              solveSeconds: sbElapsedMs / 1000,
              expectedSeconds: riddle.expectedSeconds,
              retries: this.battleFeedback?.kind === 'error' ? 1 : 0,
              usedHint: sandboxHintUsed,
            },
            CURRICULUM_SPELLS,
          );
          const usedDirect =
          ans.equationSolveMode === 'direct' ||
          (ans.equationSolveMode === undefined && isDirectEquationModeActive(riddle.expected));
        const castPower = this.pacing.getScaledSpellPower(spell, this.battleIntensity, {
          isStoryPuzzle: riddle.riddleStyle === 'word-problem',
          isDirectEquation: usedDirect,
          affinity: battleAff,
          isBoss: isBossBattle,
        });
        this.callbacks.onSoundSuccess?.();
        if (this.battleMode === 'monster') {
          if (castPower >= monsterOverkillThreshold) {
            this.pacing.addSparks(2);
            this.battleOutcome = 'overkill';
          } else {
            this.battleOutcome = 'won';
          }
          this.render();
          return;
        }
        // Endboss turn resolution + Adapting Shield!
        this.bossHp = Math.max(0, this.bossHp - castPower);
        this.bossTurnsLeft -= 1;
        this.battleRiddle = null;
        if (this.bossHp <= 0) {
          this.pacing.collarLevel = Math.max(this.pacing.collarLevel, BOSS_PRESETS[this.bossIdx].chapter + 1);
          this.battleOutcome = 'won';
        } else if (this.bossTurnsLeft <= 0) {
          this.battleOutcome = 'lost-turns';
        } else {
          const usedTrack = getTrackForSpellId(spell.id)?.track;
          if (usedTrack && !this.bossShieldedTracks.includes(usedTrack.id)) {
            this.bossShieldedTracks.push(usedTrack.id);
          }
          const eligible = this.pacing.getBossEligibleTracks(CURRICULUM_SPELLS);
          this.bossWeakTrack = pickNextBossWeakness(
            this.bossShieldedTracks,
            eligible,
            this.bossWeakTrack,
          );
          const nextSummary = this.pacing
            .getBattleTrackSummaries(CURRICULUM_SPELLS)
            .find((s) => s.track.id === this.bossWeakTrack);
          if (nextSummary) {
            this.battleSpellIdx = nextSummary.currentSpellIndex;
            this.battleIntensity =
              nextSummary.progress.intensity < 0 ? 0 : nextSummary.progress.intensity;
          }
          const nextWeakTrack = SKILL_TRACKS.find((t) => t.id === this.bossWeakTrack);
          const shieldedLbl = usedTrack ? `${usedTrack.icon} ${pick(usedTrack.spellName, lang)}` : '';
          const weakLbl = nextWeakTrack
            ? `${nextWeakTrack.icon} ${pick(nextWeakTrack.spellName, lang)}`
            : '';
          this.battleFeedback = {
            kind: 'success',
            text:
              lang === 'de'
                ? `⚡ −${castPower} HP! (${this.bossHp} übrig) · 🛡️ Schild gegen ${shieldedLbl}! Neue Schwäche: 💥 ${weakLbl} (2×)!`
                : `⚡ −${castPower} HP! (${this.bossHp} left) · 🛡️ Shield vs ${shieldedLbl}! New weakness: 💥 ${weakLbl} (2×)!`,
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
    }, {
      onHintUsed: () => {
        sandboxHintUsed = true;
      },
      onEquationModeChange: (nextMode) => {
        const nextPower = this.pacing.getScaledSpellPower(spell, this.battleIntensity, {
          isStoryPuzzle: battleBoost,
          isDirectEquation: nextMode === 'direct',
          affinity: battleAff,
          isBoss: isBossBattle,
        });
        if (this.battleMode === 'monster' && nextPower < monsterLife) {
          this.render();
          return;
        }
        const pillEl = battleDial.querySelector('.intensity-pill');
        if (pillEl) {
          pillEl.textContent = this.formatIntensityPillText(
            this.battleIntensity,
            nextPower,
            battleBoost,
            battleAff,
          );
        }
      },
    });

    riddleCard.appendChild(this.activeInput.element);
    this.bodyEl.appendChild(riddleCard);
  }

  private buildPacingSnapshot(): Record<string, unknown> {
    return {
      collarLevel: this.pacing.collarLevel,
      targetPower: this.pacing.targetPower,
      stepVelocity: Math.round(this.pacing.stepVelocity * 100) / 100,
      starlightSparks: this.pacing.starlightSparks,
      learnedSpellIds: [...this.pacing.learnedSpellIds],
      trackProgress: Object.fromEntries(this.pacing.trackProgress.entries()),
      branchVelocity: Object.fromEntries(this.pacing.branchVelocity.entries()),
    };
  }

  private renderInsightsTab(): void {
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

    // Export / Copy / Clear controls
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
      this.insightsToast =
        lang === 'de' ? 'Protokoll geleert.' : 'Play log cleared.';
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

    // KPI overview tiles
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

    // Friction Hotspots (spells with most retries / declines / 2-skull ratings)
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
        const skulls =
          item.skullCounts[0] + item.skullCounts[1] + item.skullCounts[2] > 0
            ? ` · ○○${item.skullCounts[0]} 💀${item.skullCounts[1]} 💀💀${item.skullCounts[2]}`
            : '';
        row.innerHTML = `
          <span class="insights-row-name">${name}</span>
          <span class="insights-row-meta">✓${item.correct} ✕${item.wrong}${item.declines > 0 ? ` 🐢${item.declines}` : ''} · ⏱ ${timeStr}${skulls}</span>
        `;
        list.appendChild(row);
      }
      sec.appendChild(list);
      card.appendChild(sec);
    }

    // Interactive Widget Friction Breakdown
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

    this.bodyEl.appendChild(card);
  }
}
