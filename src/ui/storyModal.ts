import { BiText, getLang, Lang, onLangChange, pick, toggleLang, UI_STRINGS } from '../i18n/strings';
import type { CodeLockId, ShardId } from '../game/creatures';
import type { KittyAppearance } from '../game/kitty';
import { recordPlayEvent } from '../game/telemetry';
import {
  computeSkillGraphState,
  CURRICULUM_SPELLS,
  findGlobalSpellIndex,
  generateWordProblem,
  getTrackForSpellId,
  hasWordProblem,
  MASTERY_CLEAN_SOLVES_REQUIRED,
  SKILL_TRACKS,
  SkillTrackId,
} from '../math/curriculum';
import { AdaptivePacingEngine, getChallengeIntensity, SolveMasteryOutcome } from '../math/pacing';
import {
  autoAdjustIntensityForTarget,
  computeDiverseBossConfig,
  getBestLearnedBasePower,
  getMonsterAffinity,
  getRecommendedMonsterPower,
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
  SpellDef,
} from '../math/types';
import { StructuredUserAnswer, validateAnswer } from '../math/validator';
import { CosmeticSlot, getCosmeticsBySlot } from '../math/wardrobe';
import { renderDiagramSVG } from './diagrams';
import {
  isDirectEquationModeActive,
  setSavedEquationSolveMode,
} from './equationSolver';
import { formatMathHtml } from './lessonFormatter';
import {
  isInteractiveExpected,
  renderBattleAffinityStrip,
  renderCharacterLessonStage,
  renderCollapsibleTrackPicker,
  renderGradeRangeControl,
  renderImmuneGate,
  renderPracticeModeToggle,
} from './lessonStage';
import { createStructuredMathInput, StructuredInputWidget } from './mathInput';
import { renderInteractiveSkillGraph, resetSpellTreeIntroSeen } from './skillGraphView';

export type StoryPhase =
  | 'prologue_woods'
  | 'meet_ollie'
  | 'collect_shards'
  | 'coach_lumia'
  | 'boss_ready'
  | 'chapter1_complete'
  | 'ch2_intro'
  | 'ch2_break_codes'
  | 'ch2_boss_ready'
  | 'chapter2_complete';

const STORY_STORAGE_KEY = 'citty_story_v2';

interface SavedStoryState {
  phase: StoryPhase;
  collectedShards: ShardId[];
  defeatedMonsterCount: number;
  lumiaCoached: boolean;
  brokenCodeLocks?: CodeLockId[];
  ch2MonstersDefeated?: number;
}

export type ChapterJumpPreset = 'ch1_start' | 'ch1_boss' | 'ch2_start' | 'ch2_boss';

export interface StoryCallbacks {
  onOpenChanged: (isOpen: boolean) => void;
  onCollarEnchanted: (level: number) => void;
  onAppearanceChanged: (look: KittyAppearance) => void;
  onDummyCastVisual: () => void;
  onMonsterDefeated: (monsterId: string, overkill: boolean) => void;
  onMiniBossHitVisual: (shardId: ShardId) => void;
  onMiniBossDefeated: (shardId: ShardId) => void;
  onBossHitVisual: () => void;
  onBossDefeated: () => void;
  onChapter2Started: () => void;
  onCodeLockBroken: (lockId: CodeLockId, totalBroken: number) => void;
  onChapter2BossHitVisual: () => void;
  onChapter2BossDefeated: () => void;
  onStoryReset: () => void;
  onChapterJumped?: (preset: ChapterJumpPreset) => void;
  onStoryUpdated: () => void;
  onSoundSuccess: () => void;
  onSoundClick: () => void;
}

type ModalMode =
  | { kind: 'prologue'; step: number }
  | { kind: 'ollie_shards_intro' }
  | { kind: 'ch2_intro'; step: number }
  | { kind: 'npc_chat'; icon: string; speaker: BiText; text: BiText; extraHint?: BiText }
  | {
      kind: 'boutique';
      tab: CosmeticSlot;
      feedback: { kind: 'error' | 'info' | 'success'; text: string } | null;
    }
  | {
      kind: 'teacher';
      teacherName: BiText;
      teacherShop: BiText;
      preferredBranch?: MathBranch;
      spellIndex: number;
      stage: 'choose' | 'lesson' | 'dummy' | 'done' | 'challenge';
      cardIndex: number;
      intensity: IntensityLevel;
      storyMode?: boolean;
      riddle: MathRiddle | null;
      startMs: number;
      retries: number;
      lastSolveSec: number;
      lastPower: number;
      wasMeetOllie?: boolean;
      challengeMode?: 'skip' | 'mastery';
      challengeStreak?: number;
      challengeStatus?: 'playing' | 'won' | 'failed';
      challengeFailReason?: string;
      unlockBanner?: string | null;
      feedback: { kind: 'error' | 'info' | 'success'; text: string } | null;
    }
  | {
      kind: 'monster';
      monsterId: string;
      monsterName: BiText;
      life: number;
      affinity: MonsterAffinityProfile;
      spellIndex: number;
      intensity: IntensityLevel;
      overcharged?: boolean;
      storyMode?: boolean;
      riddle: MathRiddle | null;
      outcome: 'playing' | 'won' | 'overkill';
      unlockBanner?: string | null;
      feedback: { kind: 'error' | 'info' | 'success'; text: string } | null;
    }
  | {
      kind: 'miniboss';
      shardId: ShardId;
      bossName: BiText;
      maxHp: number;
      hp: number;
      turnsLeft: number;
      mistakesLeft: number;
      shieldedTracks: SkillTrackId[];
      weakTrack: SkillTrackId;
      spellIndex: number;
      intensity: IntensityLevel;
      overcharged?: boolean;
      storyMode?: boolean;
      riddle: MathRiddle | null;
      outcome: 'playing' | 'won' | 'lost-turns' | 'lost-mistakes';
      unlockBanner?: string | null;
      feedback: { kind: 'error' | 'info' | 'success'; text: string } | null;
    }
  | {
      kind: 'coach_lumia';
      spellIds: string[];
      step: number;
      completed: boolean;
      feedback: { kind: 'error' | 'info' | 'success'; text: string } | null;
    }
  | {
      kind: 'codelock';
      lockId: CodeLockId;
      lockName: BiText;
      spellIndices: number[];
      step: number;
      crackedSymbols: string[];
      riddle: MathRiddle | null;
      unlocked: boolean;
      unlockBanner?: string | null;
      feedback: { kind: 'error' | 'info' | 'success'; text: string } | null;
    }
  | {
      kind: 'boss';
      chapter: 1 | 2;
      maxHp: number;
      hp: number;
      turnsLeft: number;
      mistakesLeft: number;
      shieldedTracks: SkillTrackId[];
      weakTrack: SkillTrackId;
      spellIndex: number;
      intensity: IntensityLevel;
      overcharged?: boolean;
      storyMode?: boolean;
      riddle: MathRiddle | null;
      outcome: 'playing' | 'won' | 'lost-turns' | 'lost-mistakes';
      feedback: { kind: 'error' | 'info' | 'success'; text: string } | null;
    }
  | { kind: 'chapter1_victory' }
  | { kind: 'chapter2_victory' };

const PROLOGUE_CARDS: readonly { speaker: BiText; icon: string; text: BiText }[] = [
  {
    icon: '🧚',
    speaker: { de: 'Lumia (Waldfee)', en: 'Lumia (Woodland Fairy)' },
    text: {
      de: 'Oh! Ein kleines verirrtes Kätzchen mitten im dunklen Schattenwald! Keine Angst — ich bin Lumia.',
      en: 'Oh! A little lost kitten out here in the dark Shadow Woods! Don’t be scared — I’m Lumia.',
    },
  },
  {
    icon: '✨',
    speaker: { de: 'Lumia (Waldfee)', en: 'Lumia (Woodland Fairy)' },
    text: {
      de: 'Ich muss bald meine große Feen-Mathemagie-Prüfung bestehen und brauche eine schlaue Lernpartnerin! Ich verzaubere dein Glöckchen-Halsband auf Zauber-Halsband Level 1 — lass uns zusammen lernen!',
      en: 'I have my big Fairy Mathmagic Test soon and need a clever study partner! I’ll enchant your bell collar to Magic Collar Level 1 — let’s learn together!',
    },
  },
  {
    icon: '🦉',
    speaker: { de: 'Lumia (Waldfee)', en: 'Lumia (Woodland Fairy)' },
    text: {
      de: 'Schau, Ollie die Laterneneule wartet gleich dort drüben! Er zeigt dir unseren Zauberbaum — tippe einfach einen leuchtend blauen Zauber an, um ihn kennenzulernen und auszuprobieren. Wenn du einen Zauber sicher beherrschst, leuchtet er ★ golden und öffnet neue Zauber darunter!',
      en: 'Look! Ollie the Lantern Owl is perched right over there! He can show you our Spell Tree — tap any glowing blue spell to learn how it works and try it out. As you grow confident with a spell, it turns ★ Gold and opens up new spells deeper in the tree!',
    },
  },
];

const CH2_INTRO_CARDS: readonly { speaker: BiText; icon: string; text: BiText }[] = [
  {
    icon: '🧙',
    speaker: { de: 'Schattenmagier Umbra', en: 'Lord Umbra (Shadow Warlock)' },
    text: {
      de: 'Muahaha! Ihr habt meinen Dornenschatten besiegt — aber ohne diese kleine Fee seid ihr machtlos! Ab in den Schattenkäfig mit dir, Lumia!',
      en: 'Muahaha! You defeated Bramble Shade — let’s see how brave you are without your fairy friend! Into the Shadow Cage with you, Lumia!',
    },
  },
  {
    icon: '🧚',
    speaker: { de: 'Lumia (im Schattenkäfig!)', en: 'Lumia (Trapped in Shadow Cage!)' },
    text: {
      de: 'Hilfe, kleines Kätzchen!! Umbra hat mich im Alten Friedhof eingesperrt und 3 magische Runen-Codeschlösser in der ganzen Stadt versteckt!',
      en: 'Help, little kitten!! Umbra locked me in the Old Graveyard and hid 3 Arcane Rune Code-Locks across town!',
    },
  },
  {
    icon: '🦉',
    speaker: { de: 'Ollie die Laterneneule', en: 'Ollie the Lantern Owl' },
    text: {
      de: 'Nur Mut! Besiege 3 Schatten-Monster in der Stadt und knacke alle 3 Runen-Codeschlösser mit Mathe-Rätseln — dann brechen die Ketten und wir retten Lumia!',
      en: 'Be brave! Defeat 3 Shadow Monsters around town and crack all 3 Arcane Code-Locks with math riddles — then the chains will shatter and we can rescue Lumia!',
    },
  },
];

const ALL_PHASES = new Set<StoryPhase>([
  'prologue_woods',
  'meet_ollie',
  'collect_shards',
  'coach_lumia',
  'boss_ready',
  'chapter1_complete',
  'ch2_intro',
  'ch2_break_codes',
  'ch2_boss_ready',
  'chapter2_complete',
]);

export class StoryModalUI {
  phase: StoryPhase = 'prologue_woods';
  readonly collectedShards = new Set<ShardId>();
  readonly brokenCodeLocks = new Set<CodeLockId>();
  defeatedMonsterCount = 0;
  ch2MonstersDefeated = 0;
  lumiaCoached = false;

  private readonly overlay: HTMLDivElement;
  private readonly panel: HTMLDivElement;
  private mode: ModalMode | null = null;
  private activeInput: StructuredInputWidget | null = null;

  constructor(
    parent: HTMLElement,
    private readonly pacing: AdaptivePacingEngine,
    private readonly callbacks: StoryCallbacks,
  ) {
    this.loadStory();

    this.overlay = document.createElement('div');
    this.overlay.className = 'overlay story-overlay hidden';

    this.panel = document.createElement('div');
    this.panel.className = 'grimoire-panel story-panel';
    this.overlay.appendChild(this.panel);
    parent.appendChild(this.overlay);

    window.addEventListener('keydown', (e) => {
      if (
        this.mode &&
        e.code === 'Escape' &&
        this.mode.kind !== 'prologue' &&
        this.mode.kind !== 'ch2_intro'
      ) {
        e.preventDefault();
        this.close();
      }
    });

    onLangChange(() => {
      if (this.mode) this.render();
      this.callbacks.onStoryUpdated();
    });
  }

  get currentChapter(): 1 | 2 {
    if (
      this.phase === 'ch2_intro' ||
      this.phase === 'ch2_break_codes' ||
      this.phase === 'ch2_boss_ready' ||
      this.phase === 'chapter2_complete'
    ) {
      return 2;
    }
    return 1;
  }

  isLumiaCaptured(): boolean {
    return (
      this.phase === 'ch2_intro' ||
      this.phase === 'ch2_break_codes' ||
      this.phase === 'ch2_boss_ready'
    );
  }

  private saveStory(): void {
    try {
      const data: SavedStoryState = {
        phase: this.phase,
        collectedShards: [...this.collectedShards],
        defeatedMonsterCount: this.defeatedMonsterCount,
        lumiaCoached: this.lumiaCoached,
        brokenCodeLocks: [...this.brokenCodeLocks],
        ch2MonstersDefeated: this.ch2MonstersDefeated,
      };
      localStorage.setItem(STORY_STORAGE_KEY, JSON.stringify(data));
    } catch {
      // Ignore storage quota errors
    }
  }

  private loadStory(): void {
    try {
      const raw = localStorage.getItem(STORY_STORAGE_KEY);
      if (!raw) return;
      const data = JSON.parse(raw) as Partial<SavedStoryState>;
      if (data.phase && ALL_PHASES.has(data.phase)) {
        this.phase = data.phase;
      }
      if (Array.isArray(data.collectedShards)) {
        this.collectedShards.clear();
        for (const s of data.collectedShards) {
          if (s === 'hamlet' || s === 'docks' || s === 'west') this.collectedShards.add(s);
        }
      }
      if (Array.isArray(data.brokenCodeLocks)) {
        this.brokenCodeLocks.clear();
        for (const l of data.brokenCodeLocks) {
          if (l === 'north' || l === 'docks' || l === 'west') this.brokenCodeLocks.add(l);
        }
      }
      if (typeof data.defeatedMonsterCount === 'number') {
        this.defeatedMonsterCount = data.defeatedMonsterCount;
      }
      if (typeof data.ch2MonstersDefeated === 'number') {
        this.ch2MonstersDefeated = data.ch2MonstersDefeated;
      }
      if (typeof data.lumiaCoached === 'boolean') {
        this.lumiaCoached = data.lumiaCoached;
      }
    } catch {
      // Ignore corrupt storage
    }
  }

  isOpen(): boolean {
    return this.mode !== null;
  }

  resetStory(): void {
    this.pacing.reset();
    resetSpellTreeIntroSeen();
    this.phase = 'prologue_woods';
    this.collectedShards.clear();
    this.brokenCodeLocks.clear();
    this.defeatedMonsterCount = 0;
    this.ch2MonstersDefeated = 0;
    this.lumiaCoached = false;
    this.saveStory();
    this.close();
    this.callbacks.onCollarEnchanted(0);
    this.callbacks.onAppearanceChanged(this.pacing.getAppearance());
    this.callbacks.onStoryReset();
    this.callbacks.onStoryUpdated();
  }

  startChapter2(): void {
    this.phase = 'ch2_intro';
    this.brokenCodeLocks.clear();
    this.ch2MonstersDefeated = 0;
    this.saveStory();
    this.callbacks.onChapter2Started();
    this.callbacks.onStoryUpdated();
    this.openMode({ kind: 'ch2_intro', step: 0 });
  }

  /** Quick chapter switcher for testing any chapter or boss encounter immediately! */
  jumpToChapter(preset: ChapterJumpPreset): void {
    if (preset === 'ch1_start') {
      this.resetStory();
      this.callbacks.onChapterJumped?.(preset);
      return;
    }

    // Ensure player has at least 2 starter spells so battles & code-locks work immediately!
    if (this.pacing.learnedSpellIds.size === 0) {
      this.pacing.learnedSpellIds.add('g1-add-10');
      this.pacing.learnedSpellIds.add('g1-bridge-10');
    } else if (this.pacing.learnedSpellIds.size === 1) {
      const next = CURRICULUM_SPELLS.find((s) => !this.pacing.learnedSpellIds.has(s.id));
      if (next) this.pacing.learnedSpellIds.add(next.id);
    }
    if (this.pacing.starlightSparks < 8) {
      this.pacing.starlightSparks = 8;
    }

    if (preset === 'ch1_boss') {
      this.pacing.collarLevel = Math.max(1, this.pacing.collarLevel);
      this.pacing.save();
      this.collectedShards.add('hamlet');
      this.collectedShards.add('docks');
      this.collectedShards.add('west');
      this.brokenCodeLocks.clear();
      this.ch2MonstersDefeated = 0;
      this.lumiaCoached = true;
      this.phase = 'boss_ready';
      this.saveStory();
      this.close();
      this.callbacks.onCollarEnchanted(this.pacing.collarLevel);
      this.callbacks.onChapterJumped?.(preset);
      this.callbacks.onStoryUpdated();
      return;
    }

    // Chapter 2 presets
    this.pacing.collarLevel = Math.max(2, this.pacing.collarLevel);
    this.pacing.save();
    this.collectedShards.add('hamlet');
    this.collectedShards.add('docks');
    this.collectedShards.add('west');
    this.lumiaCoached = true;

    if (preset === 'ch2_start') {
      this.brokenCodeLocks.clear();
      this.ch2MonstersDefeated = 0;
      this.phase = 'ch2_intro';
      this.saveStory();
      this.callbacks.onCollarEnchanted(this.pacing.collarLevel);
      this.callbacks.onChapter2Started();
      this.callbacks.onChapterJumped?.(preset);
      this.callbacks.onStoryUpdated();
      this.openMode({ kind: 'ch2_intro', step: 0 });
      return;
    }

    // ch2_boss: All 3 Code-Locks cracked + 3 monsters done -> ready to battle Lord Umbra & free Lumia!
    this.brokenCodeLocks.add('north');
    this.brokenCodeLocks.add('docks');
    this.brokenCodeLocks.add('west');
    this.ch2MonstersDefeated = 3;
    this.phase = 'ch2_boss_ready';
    this.saveStory();
    this.close();
    this.callbacks.onCollarEnchanted(this.pacing.collarLevel);
    this.callbacks.onChapter2Started();
    this.callbacks.onChapterJumped?.(preset);
    this.callbacks.onStoryUpdated();
  }

  getObjectiveText(): BiText {
    if (this.phase === 'prologue_woods') {
      return {
        de: 'Kap. 1 · Sprich mit Lumia der Waldfee in der Lichtung',
        en: 'Ch. 1 · Meet Lumia the Woodland Fairy in the clearing',
      };
    }
    if (this.phase === 'meet_ollie') {
      return {
        de: 'Kap. 1 · Wähle deinen 1. Zauber bei Ollie der Laterneneule',
        en: 'Ch. 1 · Choose your 1st spell from Ollie the Lantern Owl',
      };
    }
    if (this.phase === 'collect_shards') {
      const n = this.collectedShards.size;
      return {
        de: `Kap. 1 · Finde die 3 Mond-Scherben (${n}/3) · Folge dem Pfeil`,
        en: `Ch. 1 · Recover the 3 Moon-Lantern Shards (${n}/3) · Follow the compass`,
      };
    }
    if (this.phase === 'coach_lumia') {
      return {
        de: 'Kap. 1 · Triff Toby am Brunnen für Lumias Mathemagie-Übung!',
        en: 'Ch. 1 · Visit Toby at Citadel Fountain for Lumia’s Study Session!',
      };
    }
    if (this.phase === 'boss_ready') {
      return {
        de: 'Kap. 1 · Fordere Dornenschatten im Alten Friedhof heraus!',
        en: 'Ch. 1 · Challenge Bramble Shade in the Old Graveyard!',
      };
    }
    if (this.phase === 'chapter1_complete') {
      return {
        de: 'Kap. 1 geschafft! Klick hier oder besuch Ollie für Kapitel 2: Rettet Lumia!',
        en: 'Ch. 1 complete! Click here or visit Ollie to start Chapter 2: Rescue Lumia!',
      };
    }
    if (this.phase === 'ch2_intro' || this.phase === 'ch2_break_codes') {
      const locks = this.brokenCodeLocks.size;
      const mons = Math.min(3, this.ch2MonstersDefeated);
      return {
        de: `Kap. 2 (Rettet Lumia!) · Runen-Codes (${locks}/3) & Monster (${mons}/3)`,
        en: `Ch. 2 (Rescue Lumia!) · Crack Code-Locks (${locks}/3) & Monsters (${mons}/3)`,
      };
    }
    if (this.phase === 'ch2_boss_ready') {
      return {
        de: 'Kap. 2 · Alle Codes geknackt! Besiege Schattenmagier Umbra & befreie Lumia!',
        en: 'Ch. 2 · All Codes Cracked! Defeat Lord Umbra & Rescue Lumia!',
      };
    }
    return {
      de: `Kap. 2 geschafft! Lumia ist frei! (Kap. 3 folgt · ${CURRICULUM_SPELLS.length} Zauber & Boutique!)`,
      en: `Ch. 2 complete! Lumia is free! (Ch. 3 coming soon · ${CURRICULUM_SPELLS.length} spells & Boutique!)`,
    };
  }

  getBossConfig(): { maxHp: number; maxTurns: number; maxMistakes: number } {
    return computeDiverseBossConfig(
      'boss1',
      this.pacing.getLearnedTrackPowers(CURRICULUM_SPELLS),
      this.getBestLearnedBasePower(),
    );
  }

  getChapter2BossConfig(): { maxHp: number; maxTurns: number; maxMistakes: number } {
    return computeDiverseBossConfig(
      'boss2',
      this.pacing.getLearnedTrackPowers(CURRICULUM_SPELLS),
      this.getBestLearnedBasePower(),
    );
  }

  getMiniBossConfig(): { maxHp: number; maxTurns: number; maxMistakes: number } {
    return computeDiverseBossConfig(
      'miniboss',
      this.pacing.getLearnedTrackPowers(CURRICULUM_SPELLS),
      this.getBestLearnedBasePower(),
    );
  }

  getRecommendedMonsterPower(): number {
    return getRecommendedMonsterPower(this.getBestLearnedBasePower());
  }

  private getBestLearnedBasePower(): number {
    return getBestLearnedBasePower(CURRICULUM_SPELLS, this.pacing.learnedSpellIds);
  }

  private getLearnedSpellIndices(): number[] {
    const out: number[] = [];
    CURRICULUM_SPELLS.forEach((s, idx) => {
      if (this.pacing.learnedSpellIds.has(s.id) && this.pacing.isSpellInGradeRange(s)) {
        out.push(idx);
      }
    });
    return out;
  }

  private hasUnlockedCombat(): boolean {
    return this.pacing.learnedSpellIds.size > 0;
  }

  private refreshPhase(): void {
    if (this.phase === 'prologue_woods' || this.phase === 'chapter2_complete') return;

    if (this.phase === 'ch2_intro' || this.phase === 'ch2_break_codes' || this.phase === 'ch2_boss_ready') {
      if (this.brokenCodeLocks.size >= 3 && this.ch2MonstersDefeated >= 3) {
        this.phase = 'ch2_boss_ready';
      } else {
        this.phase = 'ch2_break_codes';
      }
      this.saveStory();
      this.callbacks.onStoryUpdated();
      return;
    }

    if (this.phase === 'chapter1_complete') return;

    if (this.pacing.learnedSpellIds.size === 0) {
      this.phase = 'meet_ollie';
    } else if (this.collectedShards.size < 3) {
      this.phase = 'collect_shards';
    } else if (!this.lumiaCoached) {
      this.phase = 'coach_lumia';
    } else {
      this.phase = 'boss_ready';
    }
    this.saveStory();
    this.callbacks.onStoryUpdated();
  }

  openPrologue(): void {
    this.openMode({ kind: 'prologue', step: 0 });
  }

  openNpcChat(icon: string, speaker: BiText, text: BiText, extraHint?: BiText): void {
    this.openMode({ kind: 'npc_chat', icon, speaker, text, extraHint });
  }

  openBoutique(initialTab: CosmeticSlot = 'hat'): void {
    this.openMode({ kind: 'boutique', tab: initialTab, feedback: null });
  }

  openHatShop(): void {
    this.openBoutique('hat');
  }

  openTeacher(
    teacherName: BiText,
    teacherShop: BiText,
    directDummyOnly = false,
    preferredBranch?: MathBranch,
  ): void {
    const learned = this.getLearnedSpellIndices();

    if (directDummyOnly && learned.length > 0) {
      const practiceIdx = learned[learned.length - 1];
      const pSpell = CURRICULUM_SPELLS[practiceIdx];
      const intensity = this.pacing.getMasteryIntensity(pSpell.id);
      this.openMode({
        kind: 'teacher',
        teacherName,
        teacherShop,
        preferredBranch,
        spellIndex: practiceIdx,
        stage: 'dummy',
        cardIndex: 0,
        intensity,
        riddle: pSpell.generate(intensity),
        startMs: performance.now(),
        retries: 0,
        lastSolveSec: 0,
        lastPower: 0,
        feedback: null,
      });
      return;
    }

    const fallbackIdx = this.pacing.cursorIndex;
    const fallbackSpell = CURRICULUM_SPELLS[fallbackIdx];
    this.openMode({
      kind: 'teacher',
      teacherName,
      teacherShop,
      preferredBranch,
      spellIndex: fallbackIdx,
      stage: 'choose',
      cardIndex: 0,
      intensity: this.pacing.getMasteryIntensity(fallbackSpell.id),
      riddle: null,
      startMs: performance.now(),
      retries: 0,
      lastSolveSec: 0,
      lastPower: 0,
      feedback: null,
    });
  }

  private lastBattleSpellId: string | null = null;

  openMonsterBattle(
    monsterId: string,
    monsterName: BiText,
    life: number,
    monsterArchetype?: string,
  ): void {
    if (!this.hasUnlockedCombat()) {
      this.openMode({ kind: 'prologue', step: 2 });
      return;
    }
    const learned = this.getLearnedSpellIndices();
    const availableTracks = this.pacing.getBattleTrackSummaries(CURRICULUM_SPELLS).map((s) => s.track.id);
    const affinity = getMonsterAffinity(monsterArchetype ?? monsterId, availableTracks);
    const overkillThreshold = Math.max(life + 2, Math.round(life * 1.25));
    const pick = this.pickRandomAutoAdjustedSpell(learned, affinity, life, overkillThreshold, false);
    const spell = CURRICULUM_SPELLS[pick.spellIndex];
    const baseInt = this.pacing.getMasteryIntensity(spell.id, false);
    const overcharged = pick.intensity > baseInt;
    const startInt = overcharged ? this.pacing.getMasteryIntensity(spell.id, true) : baseInt;
    this.lastBattleSpellId = spell.id;
    this.openMode({
      kind: 'monster',
      monsterId,
      monsterName,
      life,
      affinity,
      spellIndex: pick.spellIndex,
      intensity: startInt,
      overcharged,
      riddle: spell.generate(startInt),
      outcome: 'playing',
      feedback: null,
    });
  }

  openMiniBossBattle(shardId: ShardId, bossName: BiText): void {
    if (!this.hasUnlockedCombat()) {
      this.openMode({ kind: 'prologue', step: 2 });
      return;
    }
    const learned = this.getLearnedSpellIndices();
    const cfg = this.getMiniBossConfig();
    const eligible = this.pacing.getBossEligibleTracks(CURRICULUM_SPELLS);
    const weakTrack = pickNextBossWeakness([], eligible);
    const paceTarget = Math.ceil(cfg.maxHp / Math.max(1, cfg.maxTurns));
    const pick = this.pickRandomAutoAdjustedSpell(
      learned,
      { weakTracks: [weakTrack], immuneTracks: [] },
      paceTarget,
      paceTarget,
      true,
    );
    const spell = CURRICULUM_SPELLS[pick.spellIndex];
    const baseInt = this.pacing.getMasteryIntensity(spell.id, false);
    const overcharged = pick.intensity > baseInt;
    const startInt = overcharged ? this.pacing.getMasteryIntensity(spell.id, true) : baseInt;
    this.lastBattleSpellId = spell.id;
    this.openMode({
      kind: 'miniboss',
      shardId,
      bossName,
      maxHp: cfg.maxHp,
      hp: cfg.maxHp,
      turnsLeft: cfg.maxTurns,
      mistakesLeft: cfg.maxMistakes,
      shieldedTracks: [],
      weakTrack,
      spellIndex: pick.spellIndex,
      intensity: startInt,
      overcharged,
      riddle: spell.generate(startInt),
      outcome: 'playing',
      feedback: null,
    });
  }

  openCodeLock(lockId: CodeLockId, lockName: BiText): void {
    if (!this.hasUnlockedCombat()) {
      this.openMode({ kind: 'prologue', step: 2 });
      return;
    }
    let learned = this.getLearnedSpellIndices();
    if (learned.length === 0) {
      learned = this.pacing.getBattleTrackSummaries(CURRICULUM_SPELLS).map((s) => s.currentSpellIndex);
    }

    // Pick 3 riddles from learned spells (preferring diverse learned spells, repeating strongest if <3 learned)
    const sorted = [...learned].sort(
      (a, b) => CURRICULUM_SPELLS[b].basePower - CURRICULUM_SPELLS[a].basePower,
    );
    const pool = sorted.slice(0, Math.min(5, sorted.length));
    const spellIndices: number[] = [];
    for (let i = 0; i < 3; i++) {
      spellIndices.push(pool[i % pool.length]);
    }
    const firstSpell = CURRICULUM_SPELLS[spellIndices[0]];
    const intensity = Math.max(0, this.pacing.getIntensity(firstSpell.id)) as IntensityLevel;

    this.openMode({
      kind: 'codelock',
      lockId,
      lockName,
      spellIndices,
      step: 0,
      crackedSymbols: [],
      riddle: firstSpell.generate(intensity),
      unlocked: false,
      feedback: null,
    });
  }

  openCoachLumia(): void {
    const inRangeMistakes = CURRICULUM_SPELLS.filter(
      (s) => Boolean(s.lumiaMistake) && this.pacing.isSpellInGradeRange(s),
    );
    const withMistakes =
      inRangeMistakes.length > 0
        ? inRangeMistakes
        : CURRICULUM_SPELLS.filter((s) => Boolean(s.lumiaMistake));
    const learnedWithMistakes = withMistakes
      .filter((s) => this.pacing.learnedSpellIds.has(s.id))
      .sort((a, b) => b.basePower - a.basePower);

    const chosen: SpellDef[] = [];
    for (const s of learnedWithMistakes) {
      if (chosen.length < 2) chosen.push(s);
    }
    if (chosen.length < 2) {
      const rest = withMistakes
        .filter((s) => !chosen.some((c) => c.id === s.id))
        .sort(
          (a, b) =>
            Math.abs(a.basePower - this.pacing.targetPower) -
            Math.abs(b.basePower - this.pacing.targetPower),
        );
      for (const s of rest) {
        if (chosen.length < 2) chosen.push(s);
      }
    }

    this.openMode({
      kind: 'coach_lumia',
      spellIds: chosen.map((s) => s.id),
      step: 0,
      completed: false,
      feedback: null,
    });
  }

  openBossBattle(): void {
    if (!this.hasUnlockedCombat()) {
      this.openMode({ kind: 'prologue', step: 2 });
      return;
    }
    const learned = this.getLearnedSpellIndices();
    if (this.collectedShards.size < 3 && this.phase !== 'chapter1_complete') {
      const remaining = 3 - this.collectedShards.size;
      this.openNpcChat(
        '🌿',
        { de: 'Dornenschatten-Barriere', en: 'Bramble Shade Barrier' },
        {
          de: `Ein dunkler Dornenschild umgibt die Kapelle! Du brauchst noch ${remaining} Mond-Scherben aus den Stadtvierteln, um den Schild zu brechen.`,
          en: `A thorny shadow barrier seals the chapel! You still need ${remaining} more Moon-Lantern Shard(s) from the districts to shatter it.`,
        },
      );
      return;
    }
    if (!this.lumiaCoached && this.phase !== 'chapter1_complete') {
      this.openNpcChat(
        '🧚',
        { de: 'Lumia (Waldfee)', en: 'Lumia (Woodland Fairy)' },
        {
          de: 'Wir haben alle 3 Mond-Scherben! Lass uns erst noch kurz mit Toby am Burgplatz-Brunnen für meine Mathemagie-Übung proben — dann sind wir bereit!',
          en: 'We have all 3 Moon-Shards! Let’s stop by Toby at the Citadel Square Fountain for my quick Mathmagic Study Session first — then we’ll be unstoppable!',
        },
      );
      return;
    }

    const cfg = this.getBossConfig();
    const eligible = this.pacing.getBossEligibleTracks(CURRICULUM_SPELLS);
    const weakTrack = pickNextBossWeakness([], eligible);
    const paceTarget = Math.ceil(cfg.maxHp / Math.max(1, cfg.maxTurns));
    const pick = this.pickRandomAutoAdjustedSpell(
      learned,
      { weakTracks: [weakTrack], immuneTracks: [] },
      paceTarget,
      paceTarget,
      true,
    );
    const spell = CURRICULUM_SPELLS[pick.spellIndex];
    const baseInt = this.pacing.getMasteryIntensity(spell.id, false);
    const overcharged = pick.intensity > baseInt;
    const startInt = overcharged ? this.pacing.getMasteryIntensity(spell.id, true) : baseInt;
    this.lastBattleSpellId = spell.id;
    this.openMode({
      kind: 'boss',
      chapter: 1,
      maxHp: cfg.maxHp,
      hp: cfg.maxHp,
      turnsLeft: cfg.maxTurns,
      mistakesLeft: cfg.maxMistakes,
      shieldedTracks: [],
      weakTrack,
      spellIndex: pick.spellIndex,
      intensity: startInt,
      overcharged,
      riddle: spell.generate(startInt),
      outcome: 'playing',
      feedback: null,
    });
  }

  openChapter2BossBattle(): void {
    if (!this.hasUnlockedCombat()) {
      this.openMode({ kind: 'prologue', step: 2 });
      return;
    }
    const learned = this.getLearnedSpellIndices();
    const locksLeft = 3 - this.brokenCodeLocks.size;
    const monsLeft = Math.max(0, 3 - this.ch2MonstersDefeated);
    if (locksLeft > 0 || monsLeft > 0) {
      this.openNpcChat(
        '🔒',
        { de: 'Schattenkäfig-Siegel', en: 'Shadow Cage Seal' },
        {
          de: `Lumia ruft aus dem Käfig: „Der Käfig ist noch verschlossen! Knacke noch ${locksLeft} Runen-Codeschlösser und besiege noch ${monsLeft} Schatten-Monster, dann kannst du Umbra schlagen!“`,
          en: `Lumia calls from inside the cage: “The cage is still sealed! Crack ${locksLeft} more Code-Lock(s) and defeat ${monsLeft} more Shadow Monster(s), then you can break Lord Umbra’s shield!”`,
        },
      );
      return;
    }

    const cfg = this.getChapter2BossConfig();
    const eligible = this.pacing.getBossEligibleTracks(CURRICULUM_SPELLS);
    const weakTrack = pickNextBossWeakness([], eligible);
    const paceTarget = Math.ceil(cfg.maxHp / Math.max(1, cfg.maxTurns));
    const pick = this.pickRandomAutoAdjustedSpell(
      learned,
      { weakTracks: [weakTrack], immuneTracks: [] },
      paceTarget,
      paceTarget,
      true,
    );
    const spell = CURRICULUM_SPELLS[pick.spellIndex];
    const baseInt = this.pacing.getMasteryIntensity(spell.id, false);
    const overcharged = pick.intensity > baseInt;
    const startInt = overcharged ? this.pacing.getMasteryIntensity(spell.id, true) : baseInt;
    this.lastBattleSpellId = spell.id;
    this.openMode({
      kind: 'boss',
      chapter: 2,
      maxHp: cfg.maxHp,
      hp: cfg.maxHp,
      turnsLeft: cfg.maxTurns,
      mistakesLeft: cfg.maxMistakes,
      shieldedTracks: [],
      weakTrack,
      spellIndex: pick.spellIndex,
      intensity: startInt,
      overcharged,
      riddle: spell.generate(startInt),
      outcome: 'playing',
      feedback: null,
    });
  }

  private pickRandomAutoAdjustedSpell(
    learned: number[],
    affinity: MonsterAffinityProfile,
    targetPower: number,
    overkillTarget: number,
    isBoss: boolean,
  ): { spellIndex: number; intensity: IntensityLevel } {
    const summaries = this.pacing.getBattleTrackSummaries(CURRICULUM_SPELLS);
    const visible = CURRICULUM_SPELLS.filter((s) => this.pacing.isSpellInGradeRange(s));
    const graph = computeSkillGraphState(
      visible,
      this.pacing.learnedSpellIds,
      this.pacing.spellRatings,
      this.pacing.spellMastery,
    );

    // Strictly use spells the player has actually LEARNED — never unlearned spells from the tree!
    const learnedCandidates = learned.map((spellIndex) => {
      const spell = CURRICULUM_SPELLS[spellIndex];
      return {
        spell,
        spellIndex,
        savedIntensity: this.pacing.getIntensity(spell.id),
        isPracticing: !graph.coveredIds.has(spell.id),
      };
    });
    const fallbackCandidates = summaries.map((s) => ({
      spell: s.currentSpell,
      spellIndex: s.currentSpellIndex,
      savedIntensity: s.progress.intensity,
      isPracticing: !graph.coveredIds.has(s.currentSpell.id),
    }));
    return pickAutoAdjustedBattleSpell({
      learnedCandidates,
      fallbackCandidates,
      affinity,
      targetPower,
      overkillTarget,
      isBoss,
      lastSpellId: this.lastBattleSpellId,
    });
  }

  private formatMasteryUnlockNote(
    spell: SpellDef,
    outcome: SolveMasteryOutcome,
    lang: Lang,
  ): string | null {
    if (!outcome.justMastered && !outcome.allLearnedMastered) return null;
    const unlockedNames = outcome.newlyUnlockedIds
      .map((id) => CURRICULUM_SPELLS.find((s) => s.id === id))
      .filter((x): x is SpellDef => Boolean(x))
      .map((s) => pick(s.name, lang));
    const parts: string[] = [];
    if (outcome.justMastered) {
      parts.push(
        lang === 'de'
          ? `★ „${pick(spell.name, lang)}“ gemeistert (3/3)!`
          : `★ Mastered “${pick(spell.name, lang)}” (3/3)!`,
      );
    }
    if (unlockedNames.length > 0) {
      parts.push(
        lang === 'de'
          ? `Neu im Talentbaum freigeschaltet: ${unlockedNames.join(', ')}!`
          : `Newly unlocked in Skill Tree: ${unlockedNames.join(', ')}!`,
      );
    }
    if (outcome.allLearnedMastered) {
      parts.push(
        lang === 'de'
          ? '🎓 Alle aktuellen Zauber gemeistert — besuche einen Lehrer oder öffne das Zauberbuch für neue Zauber!'
          : '🎓 All active spells mastered — visit a Teacher or open the Spellbook to learn a new spell!',
      );
    }
    return parts.join(' ');
  }

  private getTrackCurrentSpellIndex(trackId: SkillTrackId): { spellIndex: number; intensity: IntensityLevel } {
    const summary = this.pacing
      .getBattleTrackSummaries(CURRICULUM_SPELLS)
      .find((s) => s.track.id === trackId);
    if (summary) {
      return {
        spellIndex: summary.currentSpellIndex,
        intensity: summary.progress.intensity < 0 ? 0 : summary.progress.intensity,
      };
    }
    return { spellIndex: 0, intensity: 0 };
  }

  private openMode(mode: ModalMode): void {
    this.mode = mode;
    this.overlay.classList.remove('hidden');
    this.callbacks.onOpenChanged(true);
    this.render();
  }

  close(): void {
    this.disposeInput();
    this.mode = null;
    this.overlay.classList.add('hidden');
    this.callbacks.onOpenChanged(false);
  }

  private disposeInput(): void {
    this.activeInput?.dispose();
    this.activeInput = null;
  }

  private buildHeader(titleText: string, allowClose: boolean, compactTree = false): HTMLElement {
    const lang = getLang();
    const header = document.createElement('div');
    header.className = compactTree ? 'grimoire-header grimoire-header-compact' : 'grimoire-header';

    const titleWrap = document.createElement('div');
    const h = document.createElement('h2');
    h.className = 'grimoire-title';
    h.textContent = titleText;
    const meta = document.createElement('div');
    meta.className = 'grimoire-meta';
    const progressChip =
      this.currentChapter === 2
        ? `<span class="grimoire-badge">🔐 ${this.brokenCodeLocks.size}/3</span>`
        : `<span class="grimoire-badge">💎 ${this.collectedShards.size}/3</span>`;
    meta.innerHTML = `
      <span class="grimoire-badge">${pick(UI_STRINGS.collarLabel, lang)} Lv. ${this.pacing.collarLevel}</span>
      <span class="grimoire-badge grimoire-badge-gold">✦ ${this.pacing.starlightSparks} ${pick(UI_STRINGS.sparksLabel, lang)}</span>
      ${progressChip}
    `;
    titleWrap.append(h, meta);

    const actions = document.createElement('div');
    actions.className = 'grimoire-header-actions';

    const langBtn = document.createElement('button');
    langBtn.type = 'button';
    langBtn.className = 'icon-btn';
    langBtn.textContent = lang === 'de' ? 'DE / EN' : 'EN / DE';
    langBtn.addEventListener('click', () => toggleLang());
    actions.appendChild(langBtn);

    if (allowClose) {
      const closeBtn = document.createElement('button');
      closeBtn.type = 'button';
      closeBtn.className = 'icon-btn';
      closeBtn.textContent = '✕';
      closeBtn.addEventListener('click', () => this.close());
      actions.appendChild(closeBtn);
    }

    header.append(titleWrap, actions);
    return header;
  }

  private isStoryBoosted(spellId: string, storyMode?: boolean): boolean {
    return Boolean(storyMode) && hasWordProblem(spellId);
  }

  private generateSpellOrStoryRiddle(
    spell: SpellDef,
    intensity: IntensityLevel,
    storyMode?: boolean,
  ): MathRiddle {
    if (storyMode && hasWordProblem(spell.id)) {
      const wp = generateWordProblem(spell.id, intensity);
      if (wp) return wp;
    }
    return spell.generate(intensity);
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

  private buildMasteryPipsHtml(spellId: string, lang: Lang): string {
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

  /**
   * Option 1C Battle Power Controls (strictly within THIS spell — never jumps tracks!):
   * Shows the live Power Pill + a clean 1-tap `🔥 Overcharge` toggle (+1 tier up to +2)!
   */
  private renderBattlePowerControls(
    spell: SpellDef,
    intensity: IntensityLevel,
    overcharged: boolean,
    onToggleOvercharge: (nextOvercharged: boolean, nextIntensity: IntensityLevel) => void,
    storyBoost = false,
    directEquation = false,
    affinity: SpellAffinityKind = 'neutral',
    isBoss = false,
  ): HTMLElement {
    const lang = getLang();
    const wrap = document.createElement('div');
    wrap.className = 'intensity-dial rpg-battle-controls';

    const pill = document.createElement('span');
    pill.className = 'intensity-pill';
    const power = this.pacing.getScaledSpellPower(spell, intensity, {
      isStoryPuzzle: storyBoost,
      isDirectEquation: directEquation,
      affinity,
      isBoss,
    });
    pill.textContent = this.formatIntensityPillText(intensity, power, storyBoost, affinity);

    const overBtn = document.createElement('button');
    overBtn.type = 'button';
    overBtn.className = `mini-btn rpg-overcharge-btn ${overcharged ? 'active' : ''}`;
    overBtn.setAttribute('aria-pressed', overcharged ? 'true' : 'false');
    const boostedInt = this.pacing.getMasteryIntensity(spell.id, true);
    const boostedPower = this.pacing.getScaledSpellPower(spell, boostedInt, {
      isStoryPuzzle: storyBoost,
      isDirectEquation: directEquation,
      affinity,
      isBoss,
    });
    overBtn.textContent = overcharged
      ? lang === 'de'
        ? '🔥 Überladen (an)'
        : '🔥 Overcharged'
      : lang === 'de'
        ? `🔥 Überladen (⚡${boostedPower})`
        : `🔥 Overcharge (⚡${boostedPower})`;
    overBtn.title =
      lang === 'de'
        ? 'Verstärkt genau diesen Zauber um eine Stufe (+25 % Kraft)'
        : 'Boost this exact spell by one tier (+25% power)';
    overBtn.addEventListener('click', () => {
      const next = !overcharged;
      const nextInt = this.pacing.getMasteryIntensity(spell.id, next);
      onToggleOvercharge(next, nextInt);
    });

    wrap.append(pill, overBtn);
    return wrap;
  }

  private renderWarmupButton(lang: Lang, onWarmup: () => void): HTMLButtonElement {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'mini-btn rpg-warmup-btn';
    btn.textContent =
      lang === 'de' ? '🐢 Sanfteres Aufwärm-Rätsel probieren' : '🐢 Try gentler warm-up riddle';
    btn.addEventListener('click', onWarmup);
    return btn;
  }

  private render(): void {
    this.disposeInput();
    this.panel.innerHTML = '';
    if (!this.mode) return;
    const isTeacherTree = this.mode.kind === 'teacher' && this.mode.stage === 'choose';
    this.overlay.classList.toggle('grimoire-overlay-tree', isTeacherTree);
    this.panel.classList.toggle('grimoire-wide', isTeacherTree);

    switch (this.mode.kind) {
      case 'prologue':
        this.renderPrologue(this.mode);
        break;
      case 'ollie_shards_intro':
        this.renderOllieShardsIntro();
        break;
      case 'ch2_intro':
        this.renderCh2Intro(this.mode);
        break;
      case 'npc_chat':
        this.renderNpcChat(this.mode);
        break;
      case 'boutique':
        this.renderBoutique(this.mode);
        break;
      case 'teacher':
        this.renderTeacher(this.mode);
        break;
      case 'monster':
        this.renderMonster(this.mode);
        break;
      case 'miniboss':
        this.renderMiniBoss(this.mode);
        break;
      case 'coach_lumia':
        this.renderCoachLumia(this.mode);
        break;
      case 'codelock':
        this.renderCodeLock(this.mode);
        break;
      case 'boss':
        this.renderBoss(this.mode);
        break;
      case 'chapter1_victory':
        this.renderVictory(1);
        break;
      case 'chapter2_victory':
        this.renderVictory(2);
        break;
    }
  }

  private renderPrologue(m: Extract<ModalMode, { kind: 'prologue' }>): void {
    const lang = getLang();
    const card = PROLOGUE_CARDS[m.step];
    this.panel.appendChild(
      this.buildHeader(
        lang === 'de' ? 'Kapitel 1 · Die Nacht der Mondlaternen' : 'Chapter 1 · The Night the Lanterns Went Dim',
        false,
      ),
    );

    const body = document.createElement('div');
    body.className = 'grimoire-body';

    const box = document.createElement('div');
    box.className = 'story-dialogue-box';
    box.innerHTML = `
      <div class="story-speaker-icon">${card.icon}</div>
      <div class="story-speaker-name">${pick(card.speaker, lang)}</div>
      <p class="story-dialogue-text">${pick(card.text, lang)}</p>
      <div class="lesson-step-badge">${pick(UI_STRINGS.stepOf, lang)} ${m.step + 1} / ${PROLOGUE_CARDS.length}</div>
    `;
    body.appendChild(box);

    // On Step 1 of the Prologue (game start), let players/parents choose the Grade Range (1..7)!
    if (m.step === 0) {
      body.appendChild(
        renderGradeRangeControl({
          minGrade: this.pacing.minGrade,
          maxGrade: this.pacing.maxGrade,
          variant: 'card',
          onChange: (lo, hi) => {
            this.callbacks.onSoundClick();
            this.pacing.setGradeRange(lo, hi, CURRICULUM_SPELLS);
            this.callbacks.onStoryUpdated();
            this.render();
          },
        }),
      );
    }

    const actions = document.createElement('div');
    actions.className = 'lesson-actions';

    const nextBtn = document.createElement('button');
    nextBtn.type = 'button';
    nextBtn.className = 'primary-btn';
    if (m.step < PROLOGUE_CARDS.length - 1) {
      nextBtn.textContent = pick(UI_STRINGS.nextStep, lang);
      nextBtn.addEventListener('click', () => {
        if (m.step === 0) {
          this.pacing.collarLevel = Math.max(1, this.pacing.collarLevel);
          this.pacing.save();
          this.callbacks.onCollarEnchanted(1);
          this.callbacks.onSoundSuccess();
        } else {
          this.callbacks.onSoundClick();
        }
        m.step += 1;
        this.render();
      });
    } else {
      nextBtn.textContent = lang === 'de' ? 'Auf zu Ollie!' : "Let's meet Ollie!";
      nextBtn.addEventListener('click', () => {
        if (this.phase === 'prologue_woods') {
          this.phase = 'meet_ollie';
          this.pacing.collarLevel = Math.max(1, this.pacing.collarLevel);
          this.pacing.save();
          this.saveStory();
          this.callbacks.onCollarEnchanted(1);
          this.callbacks.onStoryUpdated();
        }
        this.callbacks.onSoundSuccess();
        this.close();
      });
    }
    actions.appendChild(nextBtn);
    body.appendChild(actions);
    this.panel.appendChild(body);
  }

  private renderCh2Intro(m: Extract<ModalMode, { kind: 'ch2_intro' }>): void {
    const lang = getLang();
    const card = CH2_INTRO_CARDS[m.step];
    this.panel.appendChild(
      this.buildHeader(
        lang === 'de' ? 'Kapitel 2 · Rettet Lumia!' : 'Chapter 2 · Rescue Lumia!',
        false,
      ),
    );
    const body = document.createElement('div');
    body.className = 'grimoire-body';

    const box = document.createElement('div');
    box.className = 'story-dialogue-box';
    box.innerHTML = `
      <div class="story-speaker-icon">${card.icon}</div>
      <div class="story-speaker-name">${pick(card.speaker, lang)}</div>
      <p class="story-dialogue-text">${pick(card.text, lang)}</p>
      <div class="lesson-step-badge">${pick(UI_STRINGS.stepOf, lang)} ${m.step + 1} / ${CH2_INTRO_CARDS.length}</div>
    `;
    body.appendChild(box);

    const actions = document.createElement('div');
    actions.className = 'lesson-actions';
    const nextBtn = document.createElement('button');
    nextBtn.type = 'button';
    nextBtn.className = 'primary-btn';
    if (m.step < CH2_INTRO_CARDS.length - 1) {
      nextBtn.textContent = pick(UI_STRINGS.nextStep, lang);
      nextBtn.addEventListener('click', () => {
        this.callbacks.onSoundClick();
        m.step += 1;
        this.render();
      });
    } else {
      nextBtn.textContent = lang === 'de' ? 'Codes knacken & Lumia retten!' : 'Crack Codes & Rescue Lumia!';
      nextBtn.addEventListener('click', () => {
        this.phase = 'ch2_break_codes';
        this.saveStory();
        this.callbacks.onStoryUpdated();
        this.callbacks.onSoundSuccess();
        this.close();
      });
    }
    actions.appendChild(nextBtn);
    body.appendChild(actions);
    this.panel.appendChild(body);
  }

  private renderOllieShardsIntro(): void {
    const lang = getLang();
    this.panel.appendChild(
      this.buildHeader(
        lang === 'de' ? '🦉 Ollies dringende Botschaft' : "🦉 Ollie's Urgent Message",
        true,
      ),
    );
    const body = document.createElement('div');
    body.className = 'grimoire-body';

    const box = document.createElement('div');
    box.className = 'story-dialogue-box';
    box.innerHTML = `
      <div class="story-speaker-icon">🦉💎✨</div>
      <div class="story-speaker-name">${lang === 'de' ? 'Ollie die Laterneneule' : 'Ollie the Lantern Owl'}</div>
      <p class="story-dialogue-text">${
        lang === 'de'
          ? 'Schuhu! Dein erster Zauber sitzt! Aber Citty braucht eure Hilfe: Der Dornenschatten hat die große Mondlaterne zerbrochen und 3 Mond-Scherben an seine Wächter verteilt — im Norddorf, an den Flüster-Docks und in der Westlichen Altstadt!'
          : 'Hoo-hoo! Your first spell shines bright! Midnight Citty needs you: Bramble Shade shattered our Moon-Lantern and hid 3 Moon-Shards with guardians in North Hamlet, Whispering Docks, and West Old Town!'
      }</p>
      <p class="story-dialogue-text" style="font-size:0.92rem;color:#8fffdc">${
        lang === 'de'
          ? 'Folgt dem goldenen Kompass-Pfeil, öffnet jederzeit den Stadtplan im Zauberbuch, lernt weitere Zauber in den Läden und besucht Pip den Fuchs für Hüte, Kleidung, Schuhe & Gesichts-Looks!'
          : 'Follow the golden compass arrow, check the Town Map in your Spellbook anytime, learn more spells in town shops, and visit Pip the Fox for hats, clothes, shoes & face looks!'
      }</p>
    `;
    body.appendChild(box);

    const actions = document.createElement('div');
    actions.className = 'lesson-actions';
    const goBtn = document.createElement('button');
    goBtn.type = 'button';
    goBtn.className = 'primary-btn';
    goBtn.textContent = lang === 'de' ? 'Auf zur Scherben-Jagd!' : 'Start the Shard Quest!';
    goBtn.addEventListener('click', () => {
      this.callbacks.onSoundSuccess();
      this.close();
    });
    actions.appendChild(goBtn);
    body.appendChild(actions);
    this.panel.appendChild(body);
  }

  private renderNpcChat(m: Extract<ModalMode, { kind: 'npc_chat' }>): void {
    const lang = getLang();
    this.panel.appendChild(this.buildHeader(`${m.icon} ${pick(m.speaker, lang)}`, true));
    const body = document.createElement('div');
    body.className = 'grimoire-body';

    const box = document.createElement('div');
    box.className = 'story-dialogue-box';
    box.innerHTML = `
      <div class="story-speaker-icon">${m.icon}</div>
      <div class="story-speaker-name">${pick(m.speaker, lang)}</div>
      <p class="story-dialogue-text">${pick(m.text, lang)}</p>
      ${m.extraHint ? `<div class="fairy-note-box" style="width:100%"><div class="fairy-note-text">${pick(m.extraHint, lang)}</div></div>` : ''}
    `;
    body.appendChild(box);

    const actions = document.createElement('div');
    actions.className = 'lesson-actions';
    const okBtn = document.createElement('button');
    okBtn.type = 'button';
    okBtn.className = 'primary-btn';
    okBtn.textContent = pick(UI_STRINGS.close, lang);
    okBtn.addEventListener('click', () => this.close());
    actions.appendChild(okBtn);
    body.appendChild(actions);
    this.panel.appendChild(body);
  }

  private renderBoutique(m: Extract<ModalMode, { kind: 'boutique' }>): void {
    const lang = getLang();
    this.panel.appendChild(this.buildHeader(`🦊 ${pick(UI_STRINGS.hatShopTitle, lang)}`, true));

    // 4 Wardrobe Tabs: Hats | Clothes | Shoes | Face!
    const tabBar = document.createElement('div');
    tabBar.className = 'grimoire-tabs';
    const slots: { slot: CosmeticSlot; label: BiText }[] = [
      { slot: 'hat', label: UI_STRINGS.tabHats },
      { slot: 'outfit', label: UI_STRINGS.tabOutfits },
      { slot: 'shoes', label: UI_STRINGS.tabShoes },
      { slot: 'face', label: UI_STRINGS.tabFace },
    ];
    for (const s of slots) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `grimoire-tab ${m.tab === s.slot ? 'active' : ''}`;
      btn.textContent = pick(s.label, lang);
      btn.addEventListener('click', () => {
        m.tab = s.slot;
        m.feedback = null;
        this.callbacks.onSoundClick();
        this.render();
      });
      tabBar.appendChild(btn);
    }
    this.panel.appendChild(tabBar);

    const body = document.createElement('div');
    body.className = 'grimoire-body';

    const intro = document.createElement('div');
    intro.className = 'pace-banner';
    intro.innerHTML = `
      <div class="pace-banner-top">
        <strong>${lang === 'de' ? 'Pip der Rotfuchs' : 'Pip the Red Fox'}</strong>
        <span class="pace-pill">✦ ${this.pacing.starlightSparks} ${pick(UI_STRINGS.sparksLabel, lang)}</span>
      </div>
      <div class="pace-reason">${
        lang === 'de'
          ? 'Kombiniere Hüte, Kleidung, Schuhe & Gesichts-Looks gleichzeitig auf deinem 3D-Kätzchen!'
          : 'Mix & match Hats, Clothes, Shoes & Face Looks all at once on your 3D kitten!'
      }</div>
    `;
    body.appendChild(intro);

    if (m.feedback) {
      const fb = document.createElement('div');
      fb.className = `math-feedback ${m.feedback.kind}`;
      fb.textContent = m.feedback.text;
      body.appendChild(fb);
    }

    const items = getCosmeticsBySlot(m.tab);
    const currentEquipped = this.pacing.getEquipped(m.tab);

    const grid = document.createElement('div');
    grid.className = 'hat-shop-grid';

    for (const item of items) {
      const owned = item.cost === 0 || this.pacing.unlockedCosmetics.has(item.id);
      const equipped = currentEquipped === item.id;
      const card = document.createElement('div');
      card.className = `hat-card ${equipped ? 'equipped' : ''}`;
      card.innerHTML = `
        <div class="hat-card-icon">${item.icon}</div>
        <div class="hat-card-name">${pick(item.name, lang)}</div>
        <div class="hat-card-desc">${pick(item.desc, lang)}</div>
      `;

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `mini-btn ${equipped ? '' : 'mini-btn-primary'}`;
      if (equipped) {
        btn.textContent = lang === 'de' ? '✓ Angezogen' : '✓ Wearing';
        btn.disabled = true;
      } else if (owned) {
        btn.textContent = lang === 'de' ? 'Anziehen' : 'Wear';
        btn.addEventListener('click', () => {
          this.pacing.equipCosmetic(m.tab, item.id);
          this.callbacks.onAppearanceChanged(this.pacing.getAppearance());
          this.callbacks.onSoundClick();
          m.feedback = {
            kind: 'success',
            text: lang === 'de' ? `${item.name.de} angezogen!` : `Equipped ${item.name.en}!`,
          };
          this.render();
        });
      } else {
        btn.textContent = `✦ ${item.cost} · ${lang === 'de' ? 'Kaufen' : 'Buy'}`;
        btn.addEventListener('click', () => {
          if (this.pacing.unlockCosmetic(m.tab, item.id, item.cost)) {
            this.callbacks.onAppearanceChanged(this.pacing.getAppearance());
            this.callbacks.onSoundSuccess();
            this.callbacks.onStoryUpdated();
            m.feedback = {
              kind: 'success',
              text:
                lang === 'de'
                  ? `Juhu! ${item.name.de} freigeschaltet & angezogen!`
                  : `Yay! Unlocked & equipped ${item.name.en}!`,
            };
          } else {
            m.feedback = {
              kind: 'error',
              text:
                lang === 'de'
                  ? `Du brauchst noch ${item.cost - this.pacing.starlightSparks} Sternenfunken! Besiege Monster oder knacke Codes für Funken!`
                  : `Need ${item.cost - this.pacing.starlightSparks} more Starlight Sparks! Battle monsters or crack codes to earn Sparks!`,
            };
          }
          this.render();
        });
      }
      card.appendChild(btn);
      grid.appendChild(card);
    }
    body.appendChild(grid);

    if (m.tab !== 'face' && currentEquipped) {
      const actions = document.createElement('div');
      actions.className = 'lesson-actions';
      const removeBtn = document.createElement('button');
      removeBtn.type = 'button';
      removeBtn.className = 'icon-btn';
      removeBtn.textContent = lang === 'de' ? 'Ausziehen / Abnehmen' : 'Take Off';
      removeBtn.addEventListener('click', () => {
        this.pacing.equipCosmetic(m.tab, null);
        this.callbacks.onAppearanceChanged(this.pacing.getAppearance());
        this.callbacks.onSoundClick();
        m.feedback = null;
        this.render();
      });
      actions.appendChild(removeBtn);
      body.appendChild(actions);
    }

    this.panel.appendChild(body);
  }

  private renderTeacher(m: Extract<ModalMode, { kind: 'teacher' }>): void {
    const lang = getLang();
    const spell = CURRICULUM_SPELLS[m.spellIndex];
    this.panel.appendChild(
      this.buildHeader(
        `${pick(m.teacherName, lang)} · ${pick(m.teacherShop, lang)}`,
        true,
        m.stage === 'choose',
      ),
    );

    const body = document.createElement('div');
    body.className = m.stage === 'choose' ? 'grimoire-body grimoire-body-tree' : 'grimoire-body';

    if (m.stage === 'choose') {
      // If Chapter 1 is complete, offer a big gleaming button right here to start Chapter 2!
      if (this.phase === 'chapter1_complete') {
        const ch2Banner = document.createElement('div');
        ch2Banner.className = 'dummy-hit-box';
        ch2Banner.style.display = 'flex';
        ch2Banner.style.flexDirection = 'column';
        ch2Banner.style.gap = '8px';
        ch2Banner.style.alignItems = 'center';
        ch2Banner.innerHTML = `<div class="dummy-hit-title">${lang === 'de' ? 'Bereit für das nächste Abenteuer?' : 'Ready for the next chapter?'}</div>`;
        const ch2Btn = document.createElement('button');
        ch2Btn.type = 'button';
        ch2Btn.className = 'primary-btn';
        ch2Btn.textContent = pick(UI_STRINGS.chapter2StartBtn, lang);
        ch2Btn.addEventListener('click', () => this.startChapter2());
        ch2Banner.appendChild(ch2Btn);
        body.appendChild(ch2Banner);
      }

      // All teachers teach all skills via the RPG Skill Tree directly in Learn Mode!
      const visibleSpells = CURRICULUM_SPELLS.filter((s) => this.pacing.isSpellInGradeRange(s));
      const graphEl = renderInteractiveSkillGraph(
        visibleSpells,
        this.pacing.learnedSpellIds,
        this.pacing.spellRatings,
        {
          onLearnSpell: (localIndex) => {
            const sp = visibleSpells[localIndex];
            const globalIdx = sp ? findGlobalSpellIndex(CURRICULUM_SPELLS, sp.id) : 0;
            this.callbacks.onSoundClick();
            m.spellIndex = Math.max(0, globalIdx);
            m.intensity = this.pacing.getMasteryIntensity(CURRICULUM_SPELLS[m.spellIndex].id);
            m.cardIndex = 0;
            m.stage = 'lesson';
            m.feedback = null;
            m.unlockBanner = null;
            this.render();
          },
          onPracticeDummy: (localIndex, wordProblemOnly) => {
            const sp = visibleSpells[localIndex];
            const globalIdx = sp ? findGlobalSpellIndex(CURRICULUM_SPELLS, sp.id) : 0;
            const chosenSpell = CURRICULUM_SPELLS[Math.max(0, globalIdx)];
            this.callbacks.onSoundClick();
            m.spellIndex = Math.max(0, globalIdx);
            m.intensity = this.pacing.getMasteryIntensity(chosenSpell.id);
            m.storyMode = Boolean(wordProblemOnly && hasWordProblem(chosenSpell.id));
            m.riddle = this.generateSpellOrStoryRiddle(chosenSpell, m.intensity, m.storyMode);
            m.startMs = performance.now();
            m.retries = 0;
            m.stage = 'dummy';
            m.feedback = null;
            m.unlockBanner = null;
            this.render();
          },
          onMasteryTrial: (localIndex) => {
            const sp = visibleSpells[localIndex];
            const globalIdx = sp ? findGlobalSpellIndex(CURRICULUM_SPELLS, sp.id) : 0;
            const chosenSpell = CURRICULUM_SPELLS[Math.max(0, globalIdx)];
            this.callbacks.onSoundClick();
            m.spellIndex = Math.max(0, globalIdx);
            m.challengeMode = 'mastery';
            m.challengeStreak = Math.min(
              MASTERY_CLEAN_SOLVES_REQUIRED - 1,
              this.pacing.getSpellMastery(chosenSpell.id).cleanFastSolves,
            );
            m.intensity = getChallengeIntensity(m.challengeStreak);
            m.challengeStatus = 'playing';
            m.challengeFailReason = '';
            m.storyMode = false;
            m.riddle = this.generateSpellOrStoryRiddle(chosenSpell, m.intensity, m.storyMode);
            m.startMs = performance.now();
            m.retries = 0;
            m.stage = 'challenge';
            m.feedback = null;
            m.unlockBanner = null;
            this.render();
          },
          onChallengeSkip: (localIndex) => {
            const sp = visibleSpells[localIndex];
            const globalIdx = sp ? findGlobalSpellIndex(CURRICULUM_SPELLS, sp.id) : 0;
            const chosenSpell = CURRICULUM_SPELLS[Math.max(0, globalIdx)];
            this.callbacks.onSoundClick();
            m.spellIndex = Math.max(0, globalIdx);
            m.challengeMode = 'skip';
            m.challengeStreak = 0;
            m.intensity = getChallengeIntensity(0);
            m.challengeStatus = 'playing';
            m.challengeFailReason = '';
            m.storyMode = false;
            m.riddle = this.generateSpellOrStoryRiddle(chosenSpell, m.intensity, m.storyMode);
            m.startMs = performance.now();
            m.retries = 0;
            m.stage = 'challenge';
            m.feedback = null;
            m.unlockBanner = null;
            this.render();
          },
        },
        this.pacing.spellMastery,
        {
          readyToLearn: this.pacing.getReadyToLearnSpells(CURRICULUM_SPELLS),
          allLearnedMastered: this.pacing.areAllLearnedSpellsMastered(CURRICULUM_SPELLS),
          learnMode: true,
        },
      );
      body.appendChild(graphEl);
      this.panel.appendChild(body);
      return;
    }

    // Back-to-Skill-Tree shortcut bar on lesson / dummy / challenge / done
    const backBar = document.createElement('div');
    backBar.className = 'rpg-subview-bar';
    const backToTreeBtn = document.createElement('button');
    backToTreeBtn.type = 'button';
    backToTreeBtn.className = 'mini-btn';
    backToTreeBtn.textContent = lang === 'de' ? '← 🌳 Talentbaum' : '← 🌳 Skill Tree';
    backToTreeBtn.addEventListener('click', () => {
      this.callbacks.onSoundClick();
      m.stage = 'choose';
      m.feedback = null;
      this.render();
    });
    backBar.appendChild(backToTreeBtn);
    body.appendChild(backBar);

    if (m.stage === 'challenge') {
      const CHALLENGE_NEEDED = 3;
      const streak = m.challengeStreak ?? 0;
      const status = m.challengeStatus ?? 'playing';
      const challengeCard = document.createElement('div');
      challengeCard.className = 'spell-stage-card rpg-challenge-card';
      challengeCard.style.setProperty('--spell-accent', '#fbbf24');

      const challengeBar = document.createElement('div');
      challengeBar.className = 'rpg-challenge-bar';
      const gems = Array.from({ length: CHALLENGE_NEEDED }, (_, i) => {
        const done = i < streak;
        const active = status === 'playing' && i === streak;
        return `<span class="rpg-challenge-gem ${done ? 'done' : active ? 'active' : ''}">${done ? '★' : i + 1}</span>`;
      }).join('');
      const isMasteryMode = m.challengeMode === 'mastery';
      const tierBadge =
        m.intensity >= 2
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
          status === 'playing'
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
      challengeCard.appendChild(challengeBar);

      if (status === 'won') {
        const winBox = document.createElement('div');
        winBox.className = 'battle-outcome won';
        winBox.innerHTML = `
          <div>🏆 ${lang === 'de' ? `Sprung-Prüfung bestanden! „${spell.name.de}“ ist jetzt gemeistert!` : `Challenge Cleared! “${spell.name.en}” is now Mastered!`}</div>
          <div class="overkill-text">★ 3 / 3 · ${lang === 'de' ? 'Grundlagen & Folge-Zauber freigeschaltet!' : 'Foundations gold & child spells unlocked!'}</div>
        `;
        if (m.unlockBanner) {
          const uBox = document.createElement('div');
          uBox.className = 'math-feedback success rpg-unlock-toast';
          uBox.textContent = m.unlockBanner;
          winBox.appendChild(uBox);
        }
        const actions = document.createElement('div');
        actions.className = 'lesson-actions';
        if (m.wasMeetOllie) {
          const contBtn = document.createElement('button');
          contBtn.type = 'button';
          contBtn.className = 'primary-btn';
          contBtn.textContent = lang === 'de' ? '🦉 Weiter mit Ollie!' : '🦉 Continue with Ollie!';
          contBtn.addEventListener('click', () => {
            this.mode = { kind: 'ollie_shards_intro' };
            this.render();
          });
          actions.appendChild(contBtn);
        } else {
          const treeBtn = document.createElement('button');
          treeBtn.type = 'button';
          treeBtn.className = 'primary-btn';
          treeBtn.textContent = lang === 'de' ? '🌳 Im Talentbaum ansehen' : '🌳 View in Skill Tree';
          treeBtn.addEventListener('click', () => {
            m.stage = 'choose';
            this.render();
          });
          const closeBtn = document.createElement('button');
          closeBtn.type = 'button';
          closeBtn.className = 'icon-btn';
          closeBtn.textContent = lang === 'de' ? '✓ Zurück in die Stadt' : '✓ Back to Town';
          closeBtn.addEventListener('click', () => this.close());
          actions.append(closeBtn, treeBtn);
        }
        winBox.appendChild(actions);
        challengeCard.appendChild(winBox);
        body.appendChild(challengeCard);
        this.panel.appendChild(body);
        return;
      }

      if (status === 'failed') {
        const failBox = document.createElement('div');
        failBox.className = 'battle-outcome lost';
        failBox.innerHTML = `<div>${m.challengeFailReason ?? ''}</div>`;
        const row = document.createElement('div');
        row.className = 'lesson-actions';
        const retryBtn = document.createElement('button');
        retryBtn.type = 'button';
        retryBtn.className = 'primary-btn';
        retryBtn.textContent = lang === 'de' ? '↻ Nochmal versuchen' : '↻ Retry Challenge';
        retryBtn.addEventListener('click', () => {
          m.challengeStreak =
            m.challengeMode === 'mastery'
              ? Math.min(CHALLENGE_NEEDED - 1, this.pacing.getSpellMastery(spell.id).cleanFastSolves)
              : 0;
          m.challengeStatus = 'playing';
          m.challengeFailReason = '';
          m.intensity = getChallengeIntensity(m.challengeStreak);
          m.riddle = this.generateSpellOrStoryRiddle(spell, m.intensity, m.storyMode);
          m.startMs = performance.now();
          m.feedback = null;
          this.render();
        });
        const treeBtn = document.createElement('button');
        treeBtn.type = 'button';
        treeBtn.className = 'icon-btn';
        treeBtn.textContent = lang === 'de' ? '🌳 Zurück zum Baum' : '🌳 Back to Tree';
        treeBtn.addEventListener('click', () => {
          m.stage = 'choose';
          this.render();
        });
        row.append(treeBtn, retryBtn);
        failBox.appendChild(row);
        challengeCard.appendChild(failBox);
        body.appendChild(challengeCard);
        this.panel.appendChild(body);
        return;
      }

      if (hasWordProblem(spell.id)) {
        const modeRow = document.createElement('div');
        modeRow.className = 'spell-toolbar-row';
        modeRow.appendChild(
          renderPracticeModeToggle(
            Boolean(m.storyMode),
            (nextStory) => {
              this.callbacks.onSoundClick();
              m.storyMode = nextStory;
              m.riddle = this.generateSpellOrStoryRiddle(spell, m.intensity, m.storyMode);
              m.startMs = performance.now();
              m.feedback = null;
              this.render();
            },
            false,
          ),
        );
        challengeCard.appendChild(modeRow);
      }

      if (!m.riddle) {
        m.riddle = this.generateSpellOrStoryRiddle(spell, m.intensity, m.storyMode);
        m.startMs = performance.now();
      }
      const riddle = m.riddle;
      if (riddle.diagram) {
        const dBox = document.createElement('div');
        dBox.className = 'diagram-box';
        dBox.innerHTML = renderDiagramSVG(riddle.diagram, lang);
        challengeCard.appendChild(dBox);
      }
      const pr = document.createElement('div');
      pr.className =
        riddle.riddleStyle === 'word-problem' ? 'riddle-prompt riddle-prompt-story' : 'riddle-prompt';
      pr.innerHTML = formatMathHtml(pick(riddle.prompt, lang), false);
      challengeCard.appendChild(pr);
      const exprText = resolveExpr(riddle.expression, lang);
      if (exprText.trim().length > 0 && !isInteractiveExpected(riddle.expected)) {
        const ex = document.createElement('div');
        ex.className = 'riddle-expression';
        ex.innerHTML = formatMathHtml(exprText, true);
        challengeCard.appendChild(ex);
      }
      if (m.feedback) {
        const fb = document.createElement('div');
        fb.className = `math-feedback ${m.feedback.kind}`;
        fb.textContent = m.feedback.text;
        challengeCard.appendChild(fb);
      }

      let usedHint = false;
      this.activeInput = createStructuredMathInput(
        riddle.expected,
        lang,
        (ans: StructuredUserAnswer) => {
          const res = validateAnswer(riddle.expected, ans);
          const solveSec = Math.max(0.2, (performance.now() - m.startMs) / 1000);
          const isStoryRiddle = riddle.riddleStyle === 'word-problem';
          const maxFastSec = isStoryRiddle
            ? Math.max(16, riddle.expectedSeconds * 1.65)
            : Math.max(10, riddle.expectedSeconds * 1.35);
          if (!res.correct) {
            m.challengeStatus = 'failed';
            m.challengeFailReason =
              lang === 'de'
                ? `Knapp daneben! Für die Sprung-Prüfung brauchst du 3 Richtige am Stück. Tipp: ${pick(riddle.hint, lang)}`
                : `Close! Skip-Ahead needs 3 clean answers in a row. Hint: ${pick(riddle.hint, lang)}`;
            this.render();
            return;
          }
          if (usedHint) {
            m.challengeStatus = 'failed';
            m.challengeFailReason =
              lang === 'de'
                ? 'Richtig gelöst — aber für die Sprung-Prüfung muss es ganz ohne Tipp klappen!'
                : 'Correct — but Skip-Ahead needs to be solved without hints!';
            this.render();
            return;
          }
          if (solveSec > maxFastSec) {
            m.challengeStatus = 'failed';
            m.challengeFailReason =
              lang === 'de'
                ? `Richtig (${Math.round(solveSec)}s), aber für die Sprung-Prüfung sollte es etwas zügiger gehen (≤ ${Math.round(maxFastSec)}s).`
                : `Correct (${Math.round(solveSec)}s), but Skip-Ahead needs a brisker pace (≤ ${Math.round(maxFastSec)}s).`;
            this.render();
            return;
          }

          m.challengeStreak = (m.challengeStreak ?? 0) + 1;
          this.callbacks.onDummyCastVisual();
          this.callbacks.onSoundSuccess();
          if (m.challengeMode === 'mastery') {
            m.wasMeetOllie = m.wasMeetOllie || this.phase === 'meet_ollie';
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
            this.refreshPhase();
            if (outcome.justMastered || m.challengeStreak >= CHALLENGE_NEEDED) {
              m.unlockBanner = this.formatMasteryUnlockNote(spell, outcome, lang);
              m.challengeStreak = CHALLENGE_NEEDED;
              m.challengeStatus = 'won';
              this.render();
            } else {
              m.intensity = getChallengeIntensity(m.challengeStreak);
              m.riddle = this.generateSpellOrStoryRiddle(spell, m.intensity, m.storyMode);
              m.startMs = performance.now();
              m.feedback = {
                kind: 'success',
                text:
                  lang === 'de'
                    ? `★ Super! ${m.challengeStreak} / ${CHALLENGE_NEEDED} — weiter so!`
                    : `★ Nice! ${m.challengeStreak} / ${CHALLENGE_NEEDED} — keep going!`,
              };
              this.render();
            }
          } else if (m.challengeStreak >= CHALLENGE_NEEDED) {
            m.wasMeetOllie = this.phase === 'meet_ollie';
            const outcome = this.pacing.grantChallengeMastery(spell.id, CURRICULUM_SPELLS);
            m.unlockBanner = this.formatMasteryUnlockNote(spell, outcome, lang);
            this.refreshPhase();
            m.challengeStatus = 'won';
            this.render();
          } else {
            m.intensity = getChallengeIntensity(m.challengeStreak);
            m.riddle = this.generateSpellOrStoryRiddle(spell, m.intensity, m.storyMode);
            m.startMs = performance.now();
            m.feedback = {
              kind: 'success',
              text:
                lang === 'de'
                  ? `★ Super! ${m.challengeStreak} / ${CHALLENGE_NEEDED} — weiter so!`
                  : `★ Nice! ${m.challengeStreak} / ${CHALLENGE_NEEDED} — keep going!`,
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
      challengeCard.appendChild(this.activeInput.element);
      body.appendChild(challengeCard);
      this.panel.appendChild(body);
      return;
    }

    const spellCard = document.createElement('div');
    spellCard.className = 'spell-stage-card';
    spellCard.style.setProperty('--spell-accent', spell.accentColor);

    if (m.stage === 'dummy' && !m.riddle) {
      m.riddle = this.generateSpellOrStoryRiddle(spell, m.intensity, m.storyMode);
      m.startMs = performance.now();
    }
    const activeStoryBoost = m.stage === 'dummy' && this.isStoryBoosted(spell.id, m.storyMode);
    const activeDirectEq =
      m.stage === 'dummy' && isDirectEquationModeActive(m.riddle?.expected);
    const power = this.pacing.getScaledSpellPower(spell, m.intensity, {
      isStoryPuzzle: activeStoryBoost,
      isDirectEquation: activeDirectEq,
    });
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
    spellCard.appendChild(head);

    if (m.stage === 'lesson') {
      renderCharacterLessonStage({
        spell,
        cardIndex: m.cardIndex,
        container: spellCard,
        feedback: m.feedback,
        hideRungJump: true,
        onPickAnother: () => {
          m.stage = 'choose';
          m.feedback = null;
          this.render();
        },
        onCardIndexChange: (nextCardIdx) => {
          m.cardIndex = nextCardIdx;
          m.feedback = null;
          this.render();
        },
        onTryDummy: () => {
          m.intensity = this.pacing.getMasteryIntensity(spell.id);
          m.stage = 'dummy';
          m.riddle = this.generateSpellOrStoryRiddle(spell, m.intensity, m.storyMode);
          m.startMs = performance.now();
          m.retries = 0;
          m.feedback = null;
          this.render();
        },
        onStartMasteryTrial: this.pacing.isSpellMastered(spell.id)
          ? undefined
          : () => {
              m.challengeMode = 'mastery';
              m.challengeStreak = Math.min(
                MASTERY_CLEAN_SOLVES_REQUIRED - 1,
                this.pacing.getSpellMastery(spell.id).cleanFastSolves,
              );
              m.intensity = getChallengeIntensity(m.challengeStreak);
              m.challengeStatus = 'playing';
              m.challengeFailReason = '';
              m.riddle = this.generateSpellOrStoryRiddle(spell, m.intensity, m.storyMode);
              m.startMs = performance.now();
              m.retries = 0;
              m.feedback = null;
              m.unlockBanner = null;
              m.stage = 'challenge';
              this.render();
            },
        masteryRemaining: Math.max(
          1,
          MASTERY_CLEAN_SOLVES_REQUIRED - this.pacing.getSpellMastery(spell.id).cleanFastSolves,
        ),
        learnedSpellIds: this.pacing.learnedSpellIds,
        allowedSpellIds: this.pacing.getAllowedSpellIds(CURRICULUM_SPELLS),
        onSoundSuccess: () => this.callbacks.onSoundSuccess(),
        onRegisterInput: (handle) => {
          this.activeInput = handle;
        },
      });
    } else if (m.stage === 'dummy') {
      if (!m.riddle) {
        m.riddle = this.generateSpellOrStoryRiddle(spell, m.intensity, m.storyMode);
        m.startMs = performance.now();
      }
      const riddle = m.riddle;

      // Clean Option 1C Practice Toolbar (no track-jumping −/+!)
      const toolbar = document.createElement('div');
      toolbar.className = 'spell-toolbar';
      const intensityPill = document.createElement('span');
      intensityPill.className = 'intensity-pill';
      intensityPill.textContent = this.formatIntensityPillText(
        m.intensity,
        power,
        activeStoryBoost,
      );
      toolbar.appendChild(intensityPill);

      if (hasWordProblem(spell.id)) {
        toolbar.appendChild(
          renderPracticeModeToggle(Boolean(m.storyMode), (nextStory) => {
            this.callbacks.onSoundClick();
            m.storyMode = nextStory;
            m.riddle = this.generateSpellOrStoryRiddle(spell, m.intensity, nextStory);
            m.startMs = performance.now();
            m.retries = 0;
            m.feedback = null;
            this.render();
          }),
        );
      }

      const lessonBtn = document.createElement('button');
      lessonBtn.type = 'button';
      lessonBtn.className = 'mini-btn toolbar-lesson-btn';
      lessonBtn.textContent = lang === 'de' ? '📖 Lektion' : '📖 Lesson';
      lessonBtn.addEventListener('click', () => {
        m.stage = 'lesson';
        m.cardIndex = 0;
        m.feedback = null;
        this.render();
      });
      toolbar.appendChild(lessonBtn);
      spellCard.appendChild(toolbar);

      if (riddle.diagram) {
        const dBox = document.createElement('div');
        dBox.className = 'diagram-box';
        dBox.innerHTML = renderDiagramSVG(riddle.diagram, lang);
        spellCard.appendChild(dBox);
      }

      const pr = document.createElement('div');
      pr.className =
        riddle.riddleStyle === 'word-problem' ? 'riddle-prompt riddle-prompt-story' : 'riddle-prompt';
      pr.innerHTML = formatMathHtml(pick(riddle.prompt, lang), false);
      spellCard.appendChild(pr);
      const dummyExpr = resolveExpr(riddle.expression, lang);
      if (dummyExpr.trim().length > 0 && !isInteractiveExpected(riddle.expected)) {
        const ex = document.createElement('div');
        ex.className = 'riddle-expression';
        ex.innerHTML = formatMathHtml(dummyExpr, true);
        spellCard.appendChild(ex);
      }

      if (m.feedback) {
        const fb = document.createElement('div');
        fb.className = `math-feedback ${m.feedback.kind}`;
        fb.textContent = m.feedback.text;
        spellCard.appendChild(fb);
        if (m.feedback.kind === 'error' && m.intensity > -1) {
          spellCard.appendChild(
            this.renderWarmupButton(lang, () => {
              this.callbacks.onSoundClick();
              m.intensity = -1;
              m.riddle = this.generateSpellOrStoryRiddle(spell, -1, m.storyMode);
              m.startMs = performance.now();
              m.retries = 0;
              m.feedback = null;
              this.render();
            }),
          );
        }
      }

      let dummyHintUsed = false;
      this.activeInput = createStructuredMathInput(
        riddle.expected,
        lang,
        (ans: StructuredUserAnswer) => {
          const res = validateAnswer(riddle.expected, ans);
          const elapsedMs = Math.max(200, Math.round(performance.now() - m.startMs));
          recordPlayEvent({
            type: 'riddle_attempt',
            spellId: spell.id,
            intensity: m.intensity,
            storyMode: riddle.riddleStyle === 'word-problem',
            context: 'dummy',
            correct: res.correct,
            attemptNum: m.retries + 1,
            elapsedMs,
            note: res.note,
          });
          if (res.correct) {
            const usedDirect =
              ans.equationSolveMode === 'direct' ||
              (ans.equationSolveMode === undefined && isDirectEquationModeActive(riddle.expected));
            m.lastSolveSec = Math.max(0.5, (performance.now() - m.startMs) / 1000);
            m.wasMeetOllie = this.phase === 'meet_ollie';
            const outcome = this.pacing.recordExerciseSolve(
              spell.id,
              {
                solveSeconds: m.lastSolveSec,
                expectedSeconds: riddle.expectedSeconds,
                retries: m.retries,
                usedHint: dummyHintUsed,
              },
              CURRICULUM_SPELLS,
            );
            m.unlockBanner = this.formatMasteryUnlockNote(spell, outcome, lang);
            m.lastPower = this.pacing.getScaledSpellPower(spell, m.intensity, {
              isStoryPuzzle: riddle.riddleStyle === 'word-problem',
              isDirectEquation: usedDirect,
            });
            m.feedback =
              res.note === 'unsimplified'
                ? { kind: 'info', text: pick(UI_STRINGS.simplifyHint, lang) }
                : null;
            this.refreshPhase();
            this.callbacks.onDummyCastVisual();
            this.callbacks.onSoundSuccess();
            m.stage = 'done';
            this.render();
          } else {
            m.retries += 1;
            m.feedback = {
              kind: 'error',
              text: `${pick(UI_STRINGS.wrongTryAgain, lang)} ${pick(UI_STRINGS.hintLabel, lang)}: ${pick(riddle.hint, lang)}`,
            };
            this.render();
          }
        },
        {
          onHintUsed: () => {
            dummyHintUsed = true;
          },
          onEquationModeChange: (nextMode) => {
            const nextPower = this.pacing.getScaledSpellPower(spell, m.intensity, {
              isStoryPuzzle: activeStoryBoost,
              isDirectEquation: nextMode === 'direct',
            });
            intensityPill.textContent = this.formatIntensityPillText(
              m.intensity,
              nextPower,
              activeStoryBoost,
            );
            const chipEl = head.querySelector('.spell-power-chip');
            if (chipEl) chipEl.textContent = `⚡ ${nextPower}`;
          },
        },
      );
      spellCard.appendChild(this.activeInput.element);
    } else {
      const hitBox = document.createElement('div');
      hitBox.className = 'dummy-hit-box';
      hitBox.innerHTML = `
        <div class="dummy-hit-title">✨ ${pick(UI_STRINGS.dummySuccess, lang)}</div>
        <div class="dummy-hit-power">⚡ ${m.lastPower} ${pick(UI_STRINGS.powerLabel, lang)} · ${this.buildMasteryPipsHtml(spell.id, lang)}</div>
      `;
      spellCard.appendChild(hitBox);
      if (m.unlockBanner) {
        const uBox = document.createElement('div');
        uBox.className = 'math-feedback success rpg-unlock-toast';
        uBox.textContent = m.unlockBanner;
        spellCard.appendChild(uBox);
      }

      if (m.feedback) {
        const fb = document.createElement('div');
        fb.className = `math-feedback ${m.feedback.kind}`;
        fb.textContent = m.feedback.text;
        spellCard.appendChild(fb);
      }

      if (!this.isLumiaCaptured()) {
        const fairyBox = document.createElement('div');
        fairyBox.className = 'fairy-note-box';
        fairyBox.innerHTML = `
          <div class="fairy-note-head">🧚 ${pick(UI_STRINGS.fairyExplainTitle, lang)}</div>
          <div class="fairy-note-text">${pick(spell.fairyCheckNote, lang)}</div>
        `;
        spellCard.appendChild(fairyBox);
      }

      const actions = document.createElement('div');
      actions.className = 'lesson-actions';
      if (m.wasMeetOllie) {
        if (!this.pacing.isSpellMastered(spell.id)) {
          const left = Math.max(
            1,
            MASTERY_CLEAN_SOLVES_REQUIRED - this.pacing.getSpellMastery(spell.id).cleanFastSolves,
          );
          const masterNowBtn = document.createElement('button');
          masterNowBtn.type = 'button';
          masterNowBtn.className = 'icon-btn rpg-challenge-btn';
          masterNowBtn.textContent =
            lang === 'de' ? `⚡ Weiter meistern (${left} übrig)` : `⚡ Keep Mastering (${left} left)`;
          masterNowBtn.addEventListener('click', () => {
            this.callbacks.onSoundClick();
            m.challengeMode = 'mastery';
            m.challengeStreak = Math.min(
              MASTERY_CLEAN_SOLVES_REQUIRED - 1,
              this.pacing.getSpellMastery(spell.id).cleanFastSolves,
            );
            m.intensity = getChallengeIntensity(m.challengeStreak);
            m.challengeStatus = 'playing';
            m.challengeFailReason = '';
            m.riddle = this.generateSpellOrStoryRiddle(spell, m.intensity, m.storyMode);
            m.startMs = performance.now();
            m.retries = 0;
            m.feedback = null;
            m.stage = 'challenge';
            this.render();
          });
          actions.appendChild(masterNowBtn);
        }
        const contBtn = document.createElement('button');
        contBtn.type = 'button';
        contBtn.className = 'primary-btn';
        contBtn.textContent = lang === 'de' ? '🦉 Weiter mit Ollie!' : '🦉 Continue with Ollie!';
        contBtn.addEventListener('click', () => {
          this.callbacks.onSoundClick();
          this.mode = { kind: 'ollie_shards_intro' };
          this.render();
        });
        actions.appendChild(contBtn);
      } else {
        const closeBtn = document.createElement('button');
        closeBtn.type = 'button';
        closeBtn.className = 'icon-btn';
        closeBtn.textContent = lang === 'de' ? '✓ Zurück in die Stadt' : '✓ Back to Town';
        closeBtn.addEventListener('click', () => this.close());

        const treeBtn = document.createElement('button');
        treeBtn.type = 'button';
        treeBtn.className = 'icon-btn';
        treeBtn.textContent = lang === 'de' ? '🌳 Anderen Zauber' : '🌳 Pick Another';
        treeBtn.addEventListener('click', () => {
          this.callbacks.onSoundClick();
          m.stage = 'choose';
          this.render();
        });

        const againBtn = document.createElement('button');
        againBtn.type = 'button';
        againBtn.className = 'primary-btn';
        againBtn.textContent = `🎯 ${pick(UI_STRINGS.practiceAgain, lang)}`;
        againBtn.addEventListener('click', () => {
          this.callbacks.onSoundClick();
          m.intensity = this.pacing.getMasteryIntensity(spell.id);
          m.riddle = this.generateSpellOrStoryRiddle(spell, m.intensity, m.storyMode);
          m.startMs = performance.now();
          m.retries = 0;
          m.feedback = null;
          m.unlockBanner = null;
          m.stage = 'dummy';
          this.render();
        });
        actions.append(closeBtn, treeBtn, againBtn);
      }
      spellCard.appendChild(actions);
    }

    body.appendChild(spellCard);
    this.panel.appendChild(body);
  }

  private renderCodeLock(m: Extract<ModalMode, { kind: 'codelock' }>): void {
    const lang = getLang();
    this.panel.appendChild(
      this.buildHeader(`🔐 ${pick(m.lockName, lang)} · ${pick(UI_STRINGS.codeBreakerTitle, lang)}`, true),
    );
    const body = document.createElement('div');
    body.className = 'grimoire-body';

    // Visual 3-tumbler arcane padlock strip!
    const tumblerRow = document.createElement('div');
    tumblerRow.className = 'code-tumbler-row';
    for (let i = 0; i < 3; i++) {
      const done = i < m.crackedSymbols.length;
      const active = !m.unlocked && i === m.step;
      const slot = document.createElement('div');
      slot.className = `code-tumbler ${done ? 'unlocked' : active ? 'active' : ''}`;
      slot.textContent = done ? m.crackedSymbols[i] : '🔒';
      tumblerRow.appendChild(slot);
    }
    body.appendChild(tumblerRow);

    if (m.unlocked) {
      const allBroken = this.brokenCodeLocks.size >= 3;
      const monsLeft = Math.max(0, 3 - this.ch2MonstersDefeated);
      const out = document.createElement('div');
      out.className = 'battle-outcome won';
      out.innerHTML = `
        <div>🔓 ${lang === 'de' ? 'Runen-Code geknackt! Eine Kette an Lumias Käfig zerbricht!' : 'Rune Code Cracked! A chain on Lumia’s cage shatters!'} (${this.brokenCodeLocks.size}/3)</div>
        <div class="overkill-text">✦ +2 ${pick(UI_STRINGS.sparksLabel, lang)}</div>
        <div style="font-size:0.95rem;font-family:var(--font-body);color:#f8fafc">${
          allBroken && monsLeft === 0
            ? lang === 'de'
              ? 'Alle Ketten sind gebrochen! Geh jetzt zum Alten Friedhof, besiege Lord Umbra und befreie Lumia!'
              : 'All chains are broken! Race to the Old Graveyard, defeat Lord Umbra, and rescue Lumia!'
            : allBroken
              ? lang === 'de'
                ? `Alle 3 Codes geknackt! Besiege noch ${monsLeft} Schatten-Monster, dann öffnet sich Umbras Schild!`
                : `All 3 Codes cracked! Defeat ${monsLeft} more Shadow Monster(s) to drop Umbra’s shield!`
              : lang === 'de'
                ? 'Folge dem goldenen Kompass zum nächsten Runen-Codeschloss!'
                : 'Follow the golden compass arrow to the next Arcane Code-Lock!'
        }</div>
      `;
      if (m.unlockBanner) {
        const uBox = document.createElement('div');
        uBox.className = 'math-feedback success rpg-unlock-toast';
        uBox.textContent = m.unlockBanner;
        out.appendChild(uBox);
      }
      const okBtn = document.createElement('button');
      okBtn.type = 'button';
      okBtn.className = 'primary-btn';
      okBtn.textContent = pick(UI_STRINGS.nextStep, lang);
      okBtn.addEventListener('click', () => this.close());
      out.appendChild(okBtn);
      body.appendChild(out);
      this.panel.appendChild(body);
      return;
    }

    const spell = CURRICULUM_SPELLS[m.spellIndices[m.step]];
    if (!m.riddle) {
      const intensity = Math.max(0, this.pacing.getIntensity(spell.id)) as IntensityLevel;
      m.riddle = spell.generate(intensity);
    }
    const riddle = m.riddle;

    const card = document.createElement('div');
    card.className = 'spell-stage-card';
    card.style.setProperty('--spell-accent', spell.accentColor);

    const badge = document.createElement('div');
    badge.className = 'lesson-step-badge';
    badge.textContent = `${lang === 'de' ? 'Code-Ziffer' : 'Code Digit'} ${m.step + 1} / 3 · ${pick(spell.name, lang)}`;
    card.appendChild(badge);

    if (riddle.diagram) {
      const d = document.createElement('div');
      d.className = 'diagram-box';
      d.innerHTML = renderDiagramSVG(riddle.diagram, lang);
      card.appendChild(d);
    }
    const pr = document.createElement('div');
    pr.className =
      riddle.riddleStyle === 'word-problem' ? 'riddle-prompt riddle-prompt-story' : 'riddle-prompt';
    pr.innerHTML = formatMathHtml(pick(riddle.prompt, lang), false);
    card.appendChild(pr);
    const exprStr = resolveExpr(riddle.expression, lang);
    if (exprStr.trim().length > 0 && !isInteractiveExpected(riddle.expected)) {
      const ex = document.createElement('div');
      ex.className = 'riddle-expression';
      ex.innerHTML = formatMathHtml(exprStr, true);
      card.appendChild(ex);
    }

    if (m.feedback) {
      const fb = document.createElement('div');
      fb.className = `math-feedback ${m.feedback.kind}`;
      fb.textContent = m.feedback.text;
      card.appendChild(fb);
    }

    const codeStartMs = performance.now();
    let codeHintUsed = false;
    this.activeInput = createStructuredMathInput(
      riddle.expected,
      lang,
      (ans) => {
        const res = validateAnswer(riddle.expected, ans);
        const codeElapsedMs = Math.max(200, Math.round(performance.now() - codeStartMs));
        recordPlayEvent({
          type: 'riddle_attempt',
          spellId: spell.id,
          intensity: 0,
          storyMode: riddle.riddleStyle === 'word-problem',
          context: 'codelock',
          correct: res.correct,
          attemptNum: 1,
          elapsedMs: codeElapsedMs,
          note: res.note,
        });
        if (res.correct) {
          const codeOutcome = this.pacing.recordExerciseSolve(
            spell.id,
            {
              solveSeconds: codeElapsedMs / 1000,
              expectedSeconds: riddle.expectedSeconds,
              retries: m.feedback?.kind === 'error' ? 1 : 0,
              usedHint: codeHintUsed,
            },
            CURRICULUM_SPELLS,
          );
          const codeNote = this.formatMasteryUnlockNote(spell, codeOutcome, lang);
          if (codeNote) m.unlockBanner = codeNote;
          this.callbacks.onSoundSuccess();
        const runes = ['✦', '❖', '★'];
        m.crackedSymbols.push(runes[m.step] ?? '✓');
        if (m.step + 1 < 3) {
          m.step += 1;
          const nextSpell = CURRICULUM_SPELLS[m.spellIndices[m.step]];
          const nextInt = Math.max(0, this.pacing.getIntensity(nextSpell.id)) as IntensityLevel;
          m.riddle = nextSpell.generate(nextInt);
          m.feedback = {
            kind: 'success',
            text:
              lang === 'de'
                ? 'Klick! Schloss-Riegel aufgesprungen — weiter zur nächsten Code-Ziffer!'
                : 'Click! Tumbler unlocked — on to the next code digit!',
          };
          this.render();
        } else {
          this.brokenCodeLocks.add(m.lockId);
          this.pacing.addSparks(2);
          recordPlayEvent({ type: 'story_event', event: 'codelock_broken', detail: m.lockId });
          this.callbacks.onCodeLockBroken(m.lockId, this.brokenCodeLocks.size);
          this.refreshPhase();
          m.unlocked = true;
          m.feedback = null;
          this.render();
        }
      } else {
        m.feedback = {
          kind: 'error',
          text: `${pick(UI_STRINGS.wrongTryAgain, lang)} ${pick(UI_STRINGS.hintLabel, lang)}: ${pick(riddle.hint, lang)}`,
        };
        this.render();
      }
    }, {
      onHintUsed: () => {
        codeHintUsed = true;
      },
    });
    card.appendChild(this.activeInput.element);
    body.appendChild(card);
    this.panel.appendChild(body);
  }

  private spellPickerOpen = false;

  private renderSpellSelect(
    selectedIdx: number,
    onSelect: (idx: number) => void,
    affinity?: MonsterAffinityProfile,
    isBoss = false,
  ): HTMLElement {
    const activeSpellId = CURRICULUM_SPELLS[selectedIdx]?.id ?? CURRICULUM_SPELLS[0].id;
    return renderCollapsibleTrackPicker({
      pacing: this.pacing,
      activeSpellId,
      expanded: this.spellPickerOpen,
      mode: 'spell',
      affinity,
      isBoss,
      onToggleExpanded: (next) => {
        this.spellPickerOpen = next;
        this.render();
      },
      onSelectTrack: (idx) => {
        this.spellPickerOpen = false;
        onSelect(idx);
      },
    });
  }

  private adaptBossShieldAfterHit(
    m: Extract<ModalMode, { kind: 'miniboss' | 'boss' }>,
    usedSpellId: string,
    castPower: number,
    lang: 'de' | 'en',
  ): string {
    const usedTrack = getTrackForSpellId(usedSpellId)?.track;
    const eligible = this.pacing.getBossEligibleTracks(CURRICULUM_SPELLS);
    if (usedTrack && eligible.length > 1 && !m.shieldedTracks.includes(usedTrack.id)) {
      m.shieldedTracks.push(usedTrack.id);
    }
    // Never soft-lock a player with few learned tracks: always keep at least 1 learned track unshielded!
    while (m.shieldedTracks.length >= eligible.length && m.shieldedTracks.length > 0) {
      m.shieldedTracks.shift();
    }
    m.weakTrack = pickNextBossWeakness(m.shieldedTracks, eligible, m.weakTrack);
    const nextSlot = this.getTrackCurrentSpellIndex(m.weakTrack);
    const nextSpell = CURRICULUM_SPELLS[nextSlot.spellIndex];
    const paceTarget = Math.ceil(m.hp / Math.max(1, m.turnsLeft));
    const adj = autoAdjustIntensityForTarget(nextSpell, nextSlot.intensity, paceTarget, {
      affinity: 'weak',
      isBoss: true,
    });
    m.spellIndex = nextSlot.spellIndex;
    m.intensity = adj.intensity;

    const nextWeakTrack = SKILL_TRACKS.find((t) => t.id === m.weakTrack);
    const shieldedLabel = usedTrack ? `${usedTrack.icon} ${pick(usedTrack.spellName, lang)}` : '';
    const nextWeakLabel = nextWeakTrack
      ? `${nextWeakTrack.icon} ${pick(nextWeakTrack.spellName, lang)}`
      : '';
    return lang === 'de'
      ? `⚡ −${castPower} HP! (${m.hp} übrig) · 🛡️ Schild gegen ${shieldedLabel}! Neue Schwäche: 💥 ${nextWeakLabel} (2×)!`
      : `⚡ −${castPower} HP! (${m.hp} left) · 🛡️ Adapted shield vs ${shieldedLabel}! New weakness: 💥 ${nextWeakLabel} (2×)!`;
  }

  private renderMonster(m: Extract<ModalMode, { kind: 'monster' }>): void {
    const lang = getLang();
    this.panel.appendChild(this.buildHeader(`⚔️ ${pick(m.monsterName, lang)}`, true));

    const body = document.createElement('div');
    body.className = 'grimoire-body';

    const overkillThreshold = Math.max(m.life + 2, Math.round(m.life * 1.25));
    const enemyBox = document.createElement('div');
    enemyBox.className = 'battle-enemy-box';
    enemyBox.innerHTML = `
      <div class="enemy-icon">👾</div>
      <div style="flex:1">
        <div class="enemy-name">${pick(m.monsterName, lang)}</div>
        <div class="enemy-stats">${pick(UI_STRINGS.monsterLife, lang)}: <strong>❤️ ${m.life}</strong> · ${lang === 'de' ? `Überkraft ab ⚡ ${overkillThreshold}` : `Overkill at ⚡ ${overkillThreshold}+`}</div>
      </div>
    `;
    body.appendChild(enemyBox);
    body.appendChild(renderBattleAffinityStrip(m.affinity, false));

    if (m.outcome !== 'playing') {
      const out = document.createElement('div');
      out.className = 'battle-outcome won';
      if (m.outcome === 'overkill') {
        out.innerHTML = `<div>🎉 ${pick(UI_STRINGS.monsterDefeated, lang)}</div><div class="overkill-text">✦ +3 ${pick(UI_STRINGS.sparksLabel, lang)} (${lang === 'de' ? 'Überkraft!' : 'Overkill!'})</div>`;
      } else {
        out.innerHTML = `<div>🎉 ${pick(UI_STRINGS.monsterDefeated, lang)}</div><div class="overkill-text">✦ +1 ${pick(UI_STRINGS.sparksLabel, lang)}</div>`;
      }
      if (m.unlockBanner) {
        const uBox = document.createElement('div');
        uBox.className = 'math-feedback success rpg-unlock-toast';
        uBox.textContent = m.unlockBanner;
        out.appendChild(uBox);
      }
      const okBtn = document.createElement('button');
      okBtn.type = 'button';
      okBtn.className = 'primary-btn';
      okBtn.textContent = pick(UI_STRINGS.nextStep, lang);
      okBtn.addEventListener('click', () => this.close());
      out.appendChild(okBtn);
      body.appendChild(out);
      this.panel.appendChild(body);
      return;
    }

    const spell: SpellDef = CURRICULUM_SPELLS[m.spellIndex];
    if (!m.riddle) m.riddle = this.generateSpellOrStoryRiddle(spell, m.intensity, m.storyMode);
    const riddle = m.riddle;
    const monsterAff = getSpellAffinity(spell.id, m.affinity);
    const monsterBoost = this.isStoryBoosted(spell.id, m.storyMode);
    const monsterDirectEq = isDirectEquationModeActive(riddle.expected);
    const power = this.pacing.getScaledSpellPower(spell, m.intensity, {
      isStoryPuzzle: monsterBoost,
      isDirectEquation: monsterDirectEq,
      affinity: monsterAff,
      isBoss: false,
    });

    body.appendChild(
      this.renderSpellSelect(
        m.spellIndex,
        (idx) => {
          const nextSp = CURRICULUM_SPELLS[idx];
          m.spellIndex = idx;
          m.overcharged = false;
          m.intensity = this.pacing.getMasteryIntensity(nextSp.id, false);
          m.riddle = this.generateSpellOrStoryRiddle(nextSp, m.intensity, m.storyMode);
          m.feedback = null;
          this.render();
        },
        m.affinity,
        false,
      ),
    );

    const monsterToolbar = document.createElement('div');
    monsterToolbar.className = 'spell-toolbar';
    const monsterDial = this.renderBattlePowerControls(
      spell,
      m.intensity,
      Boolean(m.overcharged),
      (nextOver, nextInt) => {
        this.callbacks.onSoundClick();
        m.overcharged = nextOver;
        m.intensity = nextInt;
        m.riddle = this.generateSpellOrStoryRiddle(spell, nextInt, m.storyMode);
        m.feedback = null;
        this.render();
      },
      monsterBoost,
      monsterDirectEq,
      monsterAff,
      false,
    );
    monsterToolbar.appendChild(monsterDial);

    if (hasWordProblem(spell.id)) {
      monsterToolbar.appendChild(
        renderPracticeModeToggle(Boolean(m.storyMode), (nextStory) => {
          this.callbacks.onSoundClick();
          m.storyMode = nextStory;
          m.riddle = this.generateSpellOrStoryRiddle(spell, m.intensity, nextStory);
          m.feedback = null;
          this.render();
        }),
      );
    }
    body.appendChild(monsterToolbar);

    if (monsterAff === 'immune') {
      body.appendChild(
        renderImmuneGate({
          enemyName: pick(m.monsterName, lang),
          spellId: spell.id,
          affinity: m.affinity,
          pacing: this.pacing,
          isBoss: false,
          onSelectTrack: (idx) => {
            this.callbacks.onSoundClick();
            const nextSp = CURRICULUM_SPELLS[idx];
            m.spellIndex = idx;
            m.overcharged = false;
            m.intensity = this.pacing.getMasteryIntensity(nextSp.id, false);
            m.riddle = this.generateSpellOrStoryRiddle(nextSp, m.intensity, m.storyMode);
            m.feedback = null;
            this.render();
          },
        }),
      );
      this.panel.appendChild(body);
      return;
    }

    if (power < m.life) {
      const warn = document.createElement('div');
      warn.className = 'math-feedback error';
      warn.textContent = `⚡ ${power} < ❤️ ${m.life} — ${pick(UI_STRINGS.tooWeak, lang)}`;
      body.appendChild(warn);
      if (monsterDirectEq) {
        const switchBtn = document.createElement('button');
        switchBtn.type = 'button';
        switchBtn.className = 'primary-btn eq-switch-steps-btn';
        switchBtn.textContent =
          lang === 'de'
            ? '⚖️ Zu Schritt-für-Schritt wechseln (volle Kraft!)'
            : '⚖️ Switch to Step-by-Step (full power!)';
        switchBtn.addEventListener('click', () => {
          this.callbacks.onSoundClick();
          setSavedEquationSolveMode('steps');
          this.render();
        });
        body.appendChild(switchBtn);
      } else if (!m.overcharged) {
        const boostBtn = document.createElement('button');
        boostBtn.type = 'button';
        boostBtn.className = 'primary-btn';
        boostBtn.textContent =
          lang === 'de' ? '🔥 Zauber überladen (+25 % Kraft!)' : '🔥 Overcharge Spell (+25% Power!)';
        boostBtn.addEventListener('click', () => {
          this.callbacks.onSoundClick();
          m.overcharged = true;
          m.intensity = this.pacing.getMasteryIntensity(spell.id, true);
          m.riddle = this.generateSpellOrStoryRiddle(spell, m.intensity, m.storyMode);
          this.render();
        });
        body.appendChild(boostBtn);
      }
      this.panel.appendChild(body);
      return;
    }

    const card = document.createElement('div');
    card.className = 'spell-stage-card';
    card.style.setProperty('--spell-accent', spell.accentColor);
    if (riddle.diagram) {
      const d = document.createElement('div');
      d.className = 'diagram-box';
      d.innerHTML = renderDiagramSVG(riddle.diagram, lang);
      card.appendChild(d);
    }
    const pr = document.createElement('div');
    pr.className =
      riddle.riddleStyle === 'word-problem' ? 'riddle-prompt riddle-prompt-story' : 'riddle-prompt';
    pr.innerHTML = formatMathHtml(pick(riddle.prompt, lang), false);
    card.appendChild(pr);
    const exprStr = resolveExpr(riddle.expression, lang);
    if (exprStr.trim().length > 0 && !isInteractiveExpected(riddle.expected)) {
      const ex = document.createElement('div');
      ex.className = 'riddle-expression';
      ex.innerHTML = formatMathHtml(exprStr, true);
      card.appendChild(ex);
    }

    if (m.feedback) {
      const fb = document.createElement('div');
      fb.className = `math-feedback ${m.feedback.kind}`;
      fb.textContent = m.feedback.text;
      card.appendChild(fb);
      if (m.feedback.kind === 'error' && m.intensity > -1) {
        const calmPower = this.pacing.getScaledSpellPower(spell, -1, {
          isStoryPuzzle: monsterBoost,
          isDirectEquation: monsterDirectEq,
          affinity: monsterAff,
          isBoss: false,
        });
        if (calmPower >= m.life) {
          card.appendChild(
            this.renderWarmupButton(lang, () => {
              this.callbacks.onSoundClick();
              m.overcharged = false;
              m.intensity = -1;
              m.riddle = this.generateSpellOrStoryRiddle(spell, -1, m.storyMode);
              m.feedback = null;
              this.render();
            }),
          );
        }
      }
    }

    const monsterStartMs = performance.now();
    let monsterHintUsed = false;
    this.activeInput = createStructuredMathInput(
      riddle.expected,
      lang,
      (ans) => {
        const res = validateAnswer(riddle.expected, ans);
        const monsterElapsedMs = Math.max(200, Math.round(performance.now() - monsterStartMs));
        recordPlayEvent({
          type: 'riddle_attempt',
          spellId: spell.id,
          intensity: m.intensity,
          storyMode: riddle.riddleStyle === 'word-problem',
          context: 'monster',
          correct: res.correct,
          attemptNum: 1,
          elapsedMs: monsterElapsedMs,
          note: res.note,
        });
        if (res.correct) {
          const usedDirect =
            ans.equationSolveMode === 'direct' ||
            (ans.equationSolveMode === undefined && isDirectEquationModeActive(riddle.expected));
          const castPower = this.pacing.getScaledSpellPower(spell, m.intensity, {
            isStoryPuzzle: riddle.riddleStyle === 'word-problem',
            isDirectEquation: usedDirect,
            affinity: monsterAff,
            isBoss: false,
          });
          const overkill = castPower >= overkillThreshold;
          const outcome = this.pacing.recordExerciseSolve(
            spell.id,
            {
              solveSeconds: monsterElapsedMs / 1000,
              expectedSeconds: riddle.expectedSeconds,
              retries: m.feedback?.kind === 'error' ? 1 : 0,
              usedHint: monsterHintUsed,
            },
            CURRICULUM_SPELLS,
          );
          m.unlockBanner = this.formatMasteryUnlockNote(spell, outcome, lang);
          this.pacing.addSparks(overkill ? 3 : 1);
          this.defeatedMonsterCount += 1;
          if (this.currentChapter === 2) {
            this.ch2MonstersDefeated += 1;
          }
          this.saveStory();
          recordPlayEvent({
            type: 'story_event',
            event: 'monster_win',
            detail: `${m.monsterId}${overkill ? ':overkill' : ''}`,
          });
          this.callbacks.onMonsterDefeated(m.monsterId, overkill);
          this.callbacks.onSoundSuccess();
          this.refreshPhase();
          m.outcome = overkill ? 'overkill' : 'won';
          this.render();
        } else {
          m.feedback = {
            kind: 'error',
            text: `${pick(UI_STRINGS.wrongTryAgain, lang)} ${pick(UI_STRINGS.hintLabel, lang)}: ${pick(riddle.hint, lang)}`,
          };
          this.render();
        }
      },
      {
        onHintUsed: () => {
          monsterHintUsed = true;
        },
        onEquationModeChange: (nextMode) => {
          const nextPower = this.pacing.getScaledSpellPower(spell, m.intensity, {
            isStoryPuzzle: monsterBoost,
            isDirectEquation: nextMode === 'direct',
            affinity: monsterAff,
            isBoss: false,
          });
          if (nextPower < m.life) {
            this.render();
            return;
          }
          const pillEl = monsterDial.querySelector('.intensity-pill');
          if (pillEl) {
            pillEl.textContent = this.formatIntensityPillText(
              m.intensity,
              nextPower,
              monsterBoost,
              monsterAff,
            );
          }
        },
      },
    );
    card.appendChild(this.activeInput.element);
    body.appendChild(card);
    this.panel.appendChild(body);
  }

  private renderMiniBoss(m: Extract<ModalMode, { kind: 'miniboss' }>): void {
    const lang = getLang();
    const icon = m.shardId === 'hamlet' ? '👹' : m.shardId === 'docks' ? '🦀' : '🎃';
    this.panel.appendChild(this.buildHeader(`💎 ${pick(m.bossName, lang)}`, true));

    const body = document.createElement('div');
    body.className = 'grimoire-body';

    const pct = Math.max(0, Math.round((m.hp / m.maxHp) * 100));
    const enemyBox = document.createElement('div');
    enemyBox.className = 'battle-enemy-box';
    enemyBox.innerHTML = `
      <div class="enemy-icon">${icon}</div>
      <div style="flex:1">
        <div class="enemy-name">${pick(m.bossName, lang)} (${lang === 'de' ? 'Mond-Scherben-Wächter' : 'Moon-Shard Guardian'})</div>
        <div class="boss-hp-track"><div class="boss-hp-bar" style="width:${pct}%"></div></div>
        <div class="enemy-stats">
          ${pick(UI_STRINGS.bossHp, lang)}: <strong>${m.hp} / ${m.maxHp}</strong> ·
          ${pick(UI_STRINGS.turnsLeft, lang)}: <strong>${m.turnsLeft}</strong> ·
          ${pick(UI_STRINGS.mistakesLeft, lang)}: <strong>${m.mistakesLeft}</strong>
        </div>
      </div>
    `;
    body.appendChild(enemyBox);

    if (m.outcome === 'won') {
      const allThree = this.collectedShards.size >= 3;
      const out = document.createElement('div');
      out.className = 'battle-outcome won';
      out.innerHTML = `
        <div>💎 ${lang === 'de' ? 'Mond-Scherben zurückerobert!' : 'Moon-Lantern Shard Recovered!'} (${this.collectedShards.size}/3)</div>
        <div class="overkill-text">✦ +2 ${pick(UI_STRINGS.sparksLabel, lang)}</div>
        <div style="font-size:0.95rem;font-family:var(--font-body);color:#f8fafc">${
          allThree
            ? lang === 'de'
              ? 'Alle 3 Scherben gefunden! Geh jetzt zu Toby am Burgplatz-Brunnen für Lumias Mathemagie-Übung!'
              : 'All 3 Shards recovered! Head to Toby at Citadel Square Fountain for Lumia’s Mathmagic Study Session!'
            : lang === 'de'
              ? 'Folge dem goldenen Kompass-Pfeil zum nächsten Mond-Scherben!'
              : 'Follow the golden compass arrow to the next Moon-Lantern Shard!'
        }</div>
      `;
      if (m.unlockBanner) {
        const uBox = document.createElement('div');
        uBox.className = 'math-feedback success rpg-unlock-toast';
        uBox.textContent = m.unlockBanner;
        out.appendChild(uBox);
      }
      const okBtn = document.createElement('button');
      okBtn.type = 'button';
      okBtn.className = 'primary-btn';
      okBtn.textContent = pick(UI_STRINGS.nextStep, lang);
      okBtn.addEventListener('click', () => this.close());
      out.appendChild(okBtn);
      body.appendChild(out);
      this.panel.appendChild(body);
      return;
    }

    if (m.outcome !== 'playing') {
      const out = document.createElement('div');
      out.className = 'battle-outcome lost';
      out.textContent =
        m.outcome === 'lost-turns'
          ? pick(UI_STRINGS.bossFailedTurns, lang)
          : pick(UI_STRINGS.bossFailedMistakes, lang);
      const retry = document.createElement('button');
      retry.type = 'button';
      retry.className = 'primary-btn';
      retry.textContent = pick(UI_STRINGS.newBattle, lang);
      retry.addEventListener('click', () => this.openMiniBossBattle(m.shardId, m.bossName));
      out.appendChild(retry);
      body.appendChild(out);
      this.panel.appendChild(body);
      return;
    }

    const bossAffinity: MonsterAffinityProfile = {
      weakTracks: [m.weakTrack],
      immuneTracks: m.shieldedTracks,
    };
    body.appendChild(renderBattleAffinityStrip(bossAffinity, true));

    const spell = CURRICULUM_SPELLS[m.spellIndex];
    if (!m.riddle) m.riddle = this.generateSpellOrStoryRiddle(spell, m.intensity, m.storyMode);
    const riddle = m.riddle;
    const bossAff = getSpellAffinity(spell.id, bossAffinity);
    const bossBoost = this.isStoryBoosted(spell.id, m.storyMode);
    const bossDirectEq = isDirectEquationModeActive(riddle.expected);

    body.appendChild(
      this.renderSpellSelect(
        m.spellIndex,
        (idx) => {
          const nextSp = CURRICULUM_SPELLS[idx];
          m.spellIndex = idx;
          m.overcharged = false;
          m.intensity = this.pacing.getMasteryIntensity(nextSp.id, false);
          m.riddle = this.generateSpellOrStoryRiddle(nextSp, m.intensity, m.storyMode);
          m.feedback = null;
          this.render();
        },
        bossAffinity,
        true,
      ),
    );

    const bossToolbar = document.createElement('div');
    bossToolbar.className = 'spell-toolbar';
    const bossDial = this.renderBattlePowerControls(
      spell,
      m.intensity,
      Boolean(m.overcharged),
      (nextOver, nextInt) => {
        this.callbacks.onSoundClick();
        m.overcharged = nextOver;
        m.intensity = nextInt;
        m.riddle = this.generateSpellOrStoryRiddle(spell, nextInt, m.storyMode);
        m.feedback = null;
        this.render();
      },
      bossBoost,
      bossDirectEq,
      bossAff,
      true,
    );
    bossToolbar.appendChild(bossDial);

    if (hasWordProblem(spell.id)) {
      bossToolbar.appendChild(
        renderPracticeModeToggle(Boolean(m.storyMode), (nextStory) => {
          this.callbacks.onSoundClick();
          m.storyMode = nextStory;
          m.riddle = this.generateSpellOrStoryRiddle(spell, m.intensity, nextStory);
          m.feedback = null;
          this.render();
        }),
      );
    }
    body.appendChild(bossToolbar);

    if (bossAff === 'immune') {
      body.appendChild(
        renderImmuneGate({
          enemyName: pick(m.bossName, lang),
          spellId: spell.id,
          affinity: bossAffinity,
          pacing: this.pacing,
          isBoss: true,
          onSelectTrack: (idx) => {
            this.callbacks.onSoundClick();
            const nextSp = CURRICULUM_SPELLS[idx];
            m.spellIndex = idx;
            m.overcharged = false;
            m.intensity = this.pacing.getMasteryIntensity(nextSp.id, false);
            m.riddle = this.generateSpellOrStoryRiddle(nextSp, m.intensity, m.storyMode);
            m.feedback = null;
            this.render();
          },
        }),
      );
      this.panel.appendChild(body);
      return;
    }

    const card = document.createElement('div');
    card.className = 'spell-stage-card';
    card.style.setProperty('--spell-accent', spell.accentColor);
    if (riddle.diagram) {
      const d = document.createElement('div');
      d.className = 'diagram-box';
      d.innerHTML = renderDiagramSVG(riddle.diagram, lang);
      card.appendChild(d);
    }
    const pr = document.createElement('div');
    pr.className =
      riddle.riddleStyle === 'word-problem' ? 'riddle-prompt riddle-prompt-story' : 'riddle-prompt';
    pr.innerHTML = formatMathHtml(pick(riddle.prompt, lang), false);
    card.appendChild(pr);
    const exprStr = resolveExpr(riddle.expression, lang);
    if (exprStr.trim().length > 0 && !isInteractiveExpected(riddle.expected)) {
      const ex = document.createElement('div');
      ex.className = 'riddle-expression';
      ex.innerHTML = formatMathHtml(exprStr, true);
      card.appendChild(ex);
    }

    if (m.feedback) {
      const fb = document.createElement('div');
      fb.className = `math-feedback ${m.feedback.kind}`;
      fb.textContent = m.feedback.text;
      card.appendChild(fb);
      if (m.feedback.kind === 'error' && m.intensity > -1) {
        card.appendChild(
          this.renderWarmupButton(lang, () => {
            this.callbacks.onSoundClick();
            m.overcharged = false;
            m.intensity = -1;
            m.riddle = this.generateSpellOrStoryRiddle(spell, -1, m.storyMode);
            m.feedback = null;
            this.render();
          }),
        );
      }
    }

    const miniStartMs = performance.now();
    this.activeInput = createStructuredMathInput(
      riddle.expected,
      lang,
      (ans) => {
        const res = validateAnswer(riddle.expected, ans);
        recordPlayEvent({
          type: 'riddle_attempt',
          spellId: spell.id,
          intensity: m.intensity,
          storyMode: riddle.riddleStyle === 'word-problem',
          context: 'miniboss',
          correct: res.correct,
          attemptNum: 1,
          elapsedMs: Math.max(200, Math.round(performance.now() - miniStartMs)),
          note: res.note,
        });
        if (res.correct) {
          const usedDirect =
            ans.equationSolveMode === 'direct' ||
            (ans.equationSolveMode === undefined && isDirectEquationModeActive(riddle.expected));
          const castPower = this.pacing.getScaledSpellPower(spell, m.intensity, {
            isStoryPuzzle: riddle.riddleStyle === 'word-problem',
            isDirectEquation: usedDirect,
            affinity: bossAff,
            isBoss: true,
          });
          m.hp = Math.max(0, m.hp - castPower);
          m.turnsLeft -= 1;
          m.riddle = null;
          const miniOutcome = this.pacing.recordExerciseSolve(
            spell.id,
            {
              solveSeconds: Math.max(0.2, (performance.now() - miniStartMs) / 1000),
              expectedSeconds: riddle.expectedSeconds,
              retries: m.feedback?.kind === 'error' ? 1 : 0,
              usedHint: false,
            },
            CURRICULUM_SPELLS,
          );
          const miniNote = this.formatMasteryUnlockNote(spell, miniOutcome, lang);
          if (miniNote) m.unlockBanner = miniNote;
          this.callbacks.onMiniBossHitVisual(m.shardId);
          this.callbacks.onSoundSuccess();
          if (m.hp <= 0) {
            this.collectedShards.add(m.shardId);
            this.pacing.addSparks(2);
            recordPlayEvent({ type: 'story_event', event: 'miniboss_win', detail: m.shardId });
            this.callbacks.onMiniBossDefeated(m.shardId);
            this.refreshPhase();
            m.outcome = 'won';
            this.render();
            return;
          }
          if (m.turnsLeft <= 0) {
            m.outcome = 'lost-turns';
          } else {
            m.feedback = {
              kind: 'success',
              text: this.adaptBossShieldAfterHit(m, spell.id, castPower, lang),
            };
          }
          this.render();
        } else {
          m.mistakesLeft -= 1;
          if (m.mistakesLeft < 0) {
            m.outcome = 'lost-mistakes';
            this.render();
            return;
          }
          m.feedback = {
            kind: 'error',
            text: `${pick(UI_STRINGS.wrongTryAgain, lang)} ${pick(UI_STRINGS.hintLabel, lang)}: ${pick(riddle.hint, lang)}`,
          };
          this.render();
        }
      },
      {
        onEquationModeChange: (nextMode) => {
          const nextPower = this.pacing.getScaledSpellPower(spell, m.intensity, {
            isStoryPuzzle: bossBoost,
            isDirectEquation: nextMode === 'direct',
            affinity: bossAff,
            isBoss: true,
          });
          const pillEl = bossDial.querySelector('.intensity-pill');
          if (pillEl) {
            pillEl.textContent = this.formatIntensityPillText(
              m.intensity,
              nextPower,
              bossBoost,
              bossAff,
            );
          }
        },
      },
    );
    card.appendChild(this.activeInput.element);
    body.appendChild(card);
    this.panel.appendChild(body);
  }

  private renderCoachLumia(m: Extract<ModalMode, { kind: 'coach_lumia' }>): void {
    const lang = getLang();
    this.panel.appendChild(
      this.buildHeader(
        lang === 'de' ? '🧚 Akt 3 · Lumias Mathemagie-Übung' : '🧚 Act 3 · Coach Lumia!',
        true,
      ),
    );
    const body = document.createElement('div');
    body.className = 'grimoire-body';

    if (m.completed) {
      const box = document.createElement('div');
      box.className = 'story-dialogue-box';
      box.innerHTML = `
        <div class="story-speaker-icon">🧚✨🐾</div>
        <div class="story-speaker-name">${lang === 'de' ? 'Lumia & Toby' : 'Lumia & Toby'}</div>
        <p class="story-dialogue-text">${
          lang === 'de'
            ? 'Aha! Jetzt habe ich es endlich richtig verstanden! Vielen Dank, bestes Lern-Kätzchen der Welt! Die 3 Mond-Scherben leuchten — auf zum Alten Friedhof gegen den Dornenschatten!'
            : 'Aha! Now it completely clicks! Thank you, best study-kitten ever! All 3 Moon-Shards are glowing — let’s head to the Old Graveyard and face Bramble Shade!'
        }</p>
        <div class="dummy-hit-power">✦ +3 ${pick(UI_STRINGS.sparksLabel, lang)}</div>
      `;
      body.appendChild(box);

      const actions = document.createElement('div');
      actions.className = 'lesson-actions';
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'primary-btn';
      btn.textContent = lang === 'de' ? 'Auf zum Endboss!' : 'Face Bramble Shade!';
      btn.addEventListener('click', () => this.close());
      actions.appendChild(btn);
      body.appendChild(actions);
      this.panel.appendChild(body);
      return;
    }

    const spell = CURRICULUM_SPELLS.find((s) => s.id === m.spellIds[m.step]);
    const mistake = spell?.lumiaMistake;
    if (!spell || !mistake) {
      this.lumiaCoached = true;
      this.refreshPhase();
      this.close();
      return;
    }

    const intro = document.createElement('div');
    intro.className = 'fairy-note-box';
    intro.innerHTML = `
      <div class="fairy-note-head">🧚 ${pick(UI_STRINGS.coachLumiaTitle, lang)} (${m.step + 1}/${m.spellIds.length})</div>
      <div class="fairy-note-text">“${pick(mistake.wrongAttempt, lang)}”</div>
    `;
    body.appendChild(intro);

    const card = document.createElement('div');
    card.className = 'spell-stage-card';
    card.style.setProperty('--spell-accent', spell.accentColor);

    const pr = document.createElement('div');
    pr.className = 'riddle-prompt';
    pr.textContent =
      lang === 'de'
        ? `Zeig Lumia die richtige Lösung (${pick(spell.name, lang)}):`
        : `Show Lumia the right answer (${pick(spell.name, lang)}):`;
    const ex = document.createElement('div');
    ex.className = 'riddle-expression';
    ex.innerHTML = formatMathHtml(resolveExpr(mistake.expression, lang), true);
    card.append(pr, ex);

    if (m.feedback) {
      const fb = document.createElement('div');
      fb.className = `math-feedback ${m.feedback.kind}`;
      fb.textContent = m.feedback.text;
      card.appendChild(fb);
    }

    this.activeInput = createStructuredMathInput(mistake.expected, lang, (ans) => {
      const res = validateAnswer(mistake.expected, ans);
      if (res.correct) {
        this.callbacks.onSoundSuccess();
        if (m.step + 1 < m.spellIds.length) {
          m.step += 1;
          m.feedback = {
            kind: 'success',
            text:
              lang === 'de'
                ? 'Genau! Lumia notiert sich deinen Trick! Noch eine letzte Frage:'
                : 'Spot on! Lumia jots down your trick! One last question:',
          };
          this.render();
        } else {
          this.lumiaCoached = true;
          this.pacing.addSparks(3);
          this.refreshPhase();
          m.completed = true;
          m.feedback = null;
          this.render();
        }
      } else {
        m.feedback = {
          kind: 'error',
          text: `${pick(UI_STRINGS.wrongTryAgain, lang)} ${pick(UI_STRINGS.hintLabel, lang)}: ${pick(mistake.hint, lang)}`,
        };
        this.render();
      }
    });
    card.appendChild(this.activeInput.element);
    body.appendChild(card);
    this.panel.appendChild(body);
  }

  private renderBoss(m: Extract<ModalMode, { kind: 'boss' }>): void {
    const lang = getLang();
    const isCh2 = m.chapter === 2;
    this.panel.appendChild(
      this.buildHeader(
        isCh2
          ? lang === 'de'
            ? '🧙 Kapitel-2-Boss · Schattenmagier Umbra'
            : '🧙 Chapter 2 Boss · Lord Umbra'
          : lang === 'de'
            ? '🌿 Kapitel-1-Boss · Dornenschatten'
            : '🌿 Chapter 1 Boss · Bramble Shade',
        true,
      ),
    );

    const body = document.createElement('div');
    body.className = 'grimoire-body';

    const pct = Math.max(0, Math.round((m.hp / m.maxHp) * 100));
    const enemyBox = document.createElement('div');
    enemyBox.className = 'battle-enemy-box';
    enemyBox.innerHTML = `
      <div class="enemy-icon">${isCh2 ? '🧙' : '🌿'}</div>
      <div style="flex:1">
        <div class="enemy-name">${
          isCh2
            ? lang === 'de'
              ? 'Schattenmagier Umbra (Befreie Lumia!)'
              : 'Lord Umbra (Rescue Lumia!)'
            : lang === 'de'
              ? 'Dornenschatten (Kapitel-1-Boss)'
              : 'Bramble Shade (Chapter 1 Boss)'
        }</div>
        <div class="boss-hp-track"><div class="boss-hp-bar" style="width:${pct}%"></div></div>
        <div class="enemy-stats">
          ${pick(UI_STRINGS.bossHp, lang)}: <strong>${m.hp} / ${m.maxHp}</strong> ·
          ${pick(UI_STRINGS.turnsLeft, lang)}: <strong>${m.turnsLeft}</strong> ·
          ${pick(UI_STRINGS.mistakesLeft, lang)}: <strong>${m.mistakesLeft}</strong>
        </div>
      </div>
    `;
    body.appendChild(enemyBox);

    if (m.outcome !== 'playing') {
      const out = document.createElement('div');
      out.className = 'battle-outcome lost';
      out.textContent =
        m.outcome === 'lost-turns'
          ? pick(UI_STRINGS.bossFailedTurns, lang)
          : pick(UI_STRINGS.bossFailedMistakes, lang);
      const retry = document.createElement('button');
      retry.type = 'button';
      retry.className = 'primary-btn';
      retry.textContent = pick(UI_STRINGS.newBattle, lang);
      retry.addEventListener('click', () =>
        isCh2 ? this.openChapter2BossBattle() : this.openBossBattle(),
      );
      out.appendChild(retry);
      body.appendChild(out);
      this.panel.appendChild(body);
      return;
    }

    const bossAffinity: MonsterAffinityProfile = {
      weakTracks: [m.weakTrack],
      immuneTracks: m.shieldedTracks,
    };
    body.appendChild(renderBattleAffinityStrip(bossAffinity, true));

    const spell = CURRICULUM_SPELLS[m.spellIndex];
    if (!m.riddle) m.riddle = this.generateSpellOrStoryRiddle(spell, m.intensity, m.storyMode);
    const riddle = m.riddle;
    const bossAff = getSpellAffinity(spell.id, bossAffinity);
    const bossBoost = this.isStoryBoosted(spell.id, m.storyMode);
    const bossDirectEq = isDirectEquationModeActive(riddle.expected);

    body.appendChild(
      this.renderSpellSelect(
        m.spellIndex,
        (idx) => {
          const nextSp = CURRICULUM_SPELLS[idx];
          m.spellIndex = idx;
          m.overcharged = false;
          m.intensity = this.pacing.getMasteryIntensity(nextSp.id, false);
          m.riddle = this.generateSpellOrStoryRiddle(nextSp, m.intensity, m.storyMode);
          m.feedback = null;
          this.render();
        },
        bossAffinity,
        true,
      ),
    );

    const bossToolbar = document.createElement('div');
    bossToolbar.className = 'spell-toolbar';
    const bossDial = this.renderBattlePowerControls(
      spell,
      m.intensity,
      Boolean(m.overcharged),
      (nextOver, nextInt) => {
        this.callbacks.onSoundClick();
        m.overcharged = nextOver;
        m.intensity = nextInt;
        m.riddle = this.generateSpellOrStoryRiddle(spell, nextInt, m.storyMode);
        m.feedback = null;
        this.render();
      },
      bossBoost,
      bossDirectEq,
      bossAff,
      true,
    );
    bossToolbar.appendChild(bossDial);

    if (hasWordProblem(spell.id)) {
      bossToolbar.appendChild(
        renderPracticeModeToggle(Boolean(m.storyMode), (nextStory) => {
          this.callbacks.onSoundClick();
          m.storyMode = nextStory;
          m.riddle = this.generateSpellOrStoryRiddle(spell, m.intensity, nextStory);
          m.feedback = null;
          this.render();
        }),
      );
    }
    body.appendChild(bossToolbar);

    if (bossAff === 'immune') {
      const bossDisplayName = isCh2
        ? lang === 'de'
          ? 'Schattenmagier Umbra'
          : 'Lord Umbra'
        : lang === 'de'
          ? 'Dornenschatten'
          : 'Bramble Shade';
      body.appendChild(
        renderImmuneGate({
          enemyName: bossDisplayName,
          spellId: spell.id,
          affinity: bossAffinity,
          pacing: this.pacing,
          isBoss: true,
          onSelectTrack: (idx) => {
            this.callbacks.onSoundClick();
            const nextSp = CURRICULUM_SPELLS[idx];
            m.spellIndex = idx;
            m.overcharged = false;
            m.intensity = this.pacing.getMasteryIntensity(nextSp.id, false);
            m.riddle = this.generateSpellOrStoryRiddle(nextSp, m.intensity, m.storyMode);
            m.feedback = null;
            this.render();
          },
        }),
      );
      this.panel.appendChild(body);
      return;
    }

    const card = document.createElement('div');
    card.className = 'spell-stage-card';
    card.style.setProperty('--spell-accent', spell.accentColor);
    if (riddle.diagram) {
      const d = document.createElement('div');
      d.className = 'diagram-box';
      d.innerHTML = renderDiagramSVG(riddle.diagram, lang);
      card.appendChild(d);
    }
    const pr = document.createElement('div');
    pr.className =
      riddle.riddleStyle === 'word-problem' ? 'riddle-prompt riddle-prompt-story' : 'riddle-prompt';
    pr.innerHTML = formatMathHtml(pick(riddle.prompt, lang), false);
    card.appendChild(pr);
    const exprStr = resolveExpr(riddle.expression, lang);
    if (exprStr.trim().length > 0 && !isInteractiveExpected(riddle.expected)) {
      const ex = document.createElement('div');
      ex.className = 'riddle-expression';
      ex.innerHTML = formatMathHtml(exprStr, true);
      card.appendChild(ex);
    }

    if (m.feedback) {
      const fb = document.createElement('div');
      fb.className = `math-feedback ${m.feedback.kind}`;
      fb.textContent = m.feedback.text;
      card.appendChild(fb);
      if (m.feedback.kind === 'error' && m.intensity > -1) {
        card.appendChild(
          this.renderWarmupButton(lang, () => {
            this.callbacks.onSoundClick();
            m.overcharged = false;
            m.intensity = -1;
            m.riddle = this.generateSpellOrStoryRiddle(spell, -1, m.storyMode);
            m.feedback = null;
            this.render();
          }),
        );
      }
    }

    const bossStartMs = performance.now();
    this.activeInput = createStructuredMathInput(
      riddle.expected,
      lang,
      (ans) => {
        const res = validateAnswer(riddle.expected, ans);
        recordPlayEvent({
          type: 'riddle_attempt',
          spellId: spell.id,
          intensity: m.intensity,
          storyMode: riddle.riddleStyle === 'word-problem',
          context: isCh2 ? 'boss2' : 'boss1',
          correct: res.correct,
          attemptNum: 1,
          elapsedMs: Math.max(200, Math.round(performance.now() - bossStartMs)),
          note: res.note,
        });
        if (res.correct) {
          const usedDirect =
            ans.equationSolveMode === 'direct' ||
            (ans.equationSolveMode === undefined && isDirectEquationModeActive(riddle.expected));
          const castPower = this.pacing.getScaledSpellPower(spell, m.intensity, {
            isStoryPuzzle: riddle.riddleStyle === 'word-problem',
            isDirectEquation: usedDirect,
            affinity: bossAff,
            isBoss: true,
          });
          m.hp = Math.max(0, m.hp - castPower);
          m.turnsLeft -= 1;
          m.riddle = null;
          this.pacing.recordExerciseSolve(spell.id, {
            solveSeconds: Math.max(0.2, (performance.now() - bossStartMs) / 1000),
            expectedSeconds: riddle.expectedSeconds,
            retries: m.feedback?.kind === 'error' ? 1 : 0,
            usedHint: false,
          });
          if (isCh2) this.callbacks.onChapter2BossHitVisual();
          else this.callbacks.onBossHitVisual();
          this.callbacks.onSoundSuccess();

          if (m.hp <= 0) {
            recordPlayEvent({ type: 'story_event', event: isCh2 ? 'boss2_win' : 'boss1_win' });
            if (isCh2) {
              this.phase = 'chapter2_complete';
              this.pacing.collarLevel = Math.max(3, this.pacing.collarLevel + 1);
              this.pacing.addSparks(8);
              this.saveStory();
              this.callbacks.onCollarEnchanted(this.pacing.collarLevel);
              this.callbacks.onChapter2BossDefeated();
              this.callbacks.onStoryUpdated();
              this.mode = { kind: 'chapter2_victory' };
            } else {
              this.phase = 'chapter1_complete';
              this.pacing.collarLevel = Math.max(2, this.pacing.collarLevel + 1);
              this.pacing.addSparks(5);
              this.saveStory();
              this.callbacks.onCollarEnchanted(this.pacing.collarLevel);
              this.callbacks.onBossDefeated();
              this.callbacks.onStoryUpdated();
              this.mode = { kind: 'chapter1_victory' };
            }
            this.render();
            return;
          }
          if (m.turnsLeft <= 0) {
            m.outcome = 'lost-turns';
          } else {
            m.feedback = {
              kind: 'success',
              text: this.adaptBossShieldAfterHit(m, spell.id, castPower, lang),
            };
          }
          this.render();
        } else {
          m.mistakesLeft -= 1;
          if (m.mistakesLeft < 0) {
            m.outcome = 'lost-mistakes';
            this.render();
            return;
          }
          m.feedback = {
            kind: 'error',
            text: `${pick(UI_STRINGS.wrongTryAgain, lang)} ${pick(UI_STRINGS.hintLabel, lang)}: ${pick(riddle.hint, lang)}`,
          };
          this.render();
        }
      },
      {
        onEquationModeChange: (nextMode) => {
          const nextPower = this.pacing.getScaledSpellPower(spell, m.intensity, {
            isStoryPuzzle: bossBoost,
            isDirectEquation: nextMode === 'direct',
            affinity: bossAff,
            isBoss: true,
          });
          const pillEl = bossDial.querySelector('.intensity-pill');
          if (pillEl) {
            pillEl.textContent = this.formatIntensityPillText(
              m.intensity,
              nextPower,
              bossBoost,
              bossAff,
            );
          }
        },
      },
    );
    card.appendChild(this.activeInput.element);
    body.appendChild(card);
    this.panel.appendChild(body);
  }

  private renderVictory(chapter: 1 | 2): void {
    const lang = getLang();
    this.panel.appendChild(
      this.buildHeader(
        chapter === 1
          ? lang === 'de'
            ? '👑 Kapitel 1 Geschafft!'
            : '👑 Chapter 1 Complete!'
          : lang === 'de'
            ? '🧚✨ Kapitel 2 Geschafft — Lumia ist frei!'
            : '🧚✨ Chapter 2 Complete — Lumia is Free!',
        true,
      ),
    );
    const body = document.createElement('div');
    body.className = 'grimoire-body';

    const box = document.createElement('div');
    box.className = 'story-dialogue-box';
    if (chapter === 1) {
      box.innerHTML = `
        <div class="story-speaker-icon">🧚✨🐱</div>
        <div class="story-speaker-name">${lang === 'de' ? 'Lumia (Waldfee)' : 'Lumia (Woodland Fairy)'}</div>
        <p class="story-dialogue-text">${
          lang === 'de'
            ? 'Juhu! Alle 3 Mond-Scherben leuchten wieder und der Dornenschatten ist besiegt! Dein Zauber-Halsband glänzt auf Level 2 — doch warte… am Horizont zieht schon ein neuer dunkler Schatten auf!'
            : 'Hooray! All 3 Moon-Shards shine again and Bramble Shade is defeated! Your Magic Collar glows at Level 2 — wait… a new dark shadow is creeping across Midnight Citty!'
        }</p>
        <div class="dummy-hit-power">✦ +5 ${pick(UI_STRINGS.sparksLabel, lang)}</div>
      `;
    } else {
      box.innerHTML = `
        <div class="story-speaker-icon">🧚💖🐱👑</div>
        <div class="story-speaker-name">${lang === 'de' ? 'Lumia (Waldfee)' : 'Lumia (Woodland Fairy)'}</div>
        <p class="story-dialogue-text">${
          lang === 'de'
            ? 'DANKE, DU HELDEN-KÄTZCHEN!! Du hast alle 3 Runen-Codes geknackt, Schattenmagier Umbra besiegt und mich aus dem Käfig befreit! Dein Zauber-Halsband strahlt jetzt auf Level 3! (Kapitel 3 kommt bald!)'
            : 'THANK YOU, HERO KITTEN!! You cracked all 3 Arcane Codes, defeated Lord Umbra, and rescued me from the Shadow Cage! Your Magic Collar now shines at Level 3! (Chapter 3 coming soon!)'
        }</p>
        <div class="dummy-hit-power">✦ +8 ${pick(UI_STRINGS.sparksLabel, lang)}</div>
      `;
    }
    body.appendChild(box);

    const actions = document.createElement('div');
    actions.className = 'lesson-actions';

    if (chapter === 1) {
      const ch2Btn = document.createElement('button');
      ch2Btn.type = 'button';
      ch2Btn.className = 'primary-btn';
      ch2Btn.textContent = pick(UI_STRINGS.chapter2StartBtn, lang);
      ch2Btn.addEventListener('click', () => this.startChapter2());
      actions.appendChild(ch2Btn);
    }

    const boutiqueBtn = document.createElement('button');
    boutiqueBtn.type = 'button';
    boutiqueBtn.className = chapter === 2 ? 'primary-btn' : 'icon-btn';
    boutiqueBtn.textContent =
      lang === 'de' ? '🦊 Zu Pips Mode-Boutique!' : "🦊 Visit Pip's Boutique!";
    boutiqueBtn.addEventListener('click', () => this.openBoutique('hat'));
    actions.appendChild(boutiqueBtn);

    const keepBtn = document.createElement('button');
    keepBtn.type = 'button';
    keepBtn.className = 'icon-btn';
    keepBtn.textContent =
      lang === 'de' ? 'Weiter erkunden' : 'Keep Exploring';
    keepBtn.addEventListener('click', () => this.close());
    actions.appendChild(keepBtn);

    body.appendChild(actions);
    this.panel.appendChild(body);
  }
}
