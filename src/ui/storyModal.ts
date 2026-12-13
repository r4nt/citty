import { BiText, getLang, onLangChange, pick, toggleLang, UI_STRINGS } from '../i18n/strings';
import type { ShardId } from '../game/creatures';
import { CURRICULUM_SPELLS } from '../math/curriculum';
import { AdaptivePacingEngine } from '../math/pacing';
import {
  computeSpellPower,
  IntensityLevel,
  MathBranch,
  MathRiddle,
  SkullRating,
  SpellDef,
} from '../math/types';
import { StructuredUserAnswer, validateAnswer } from '../math/validator';
import { renderDiagramSVG } from './diagrams';
import { createStructuredMathInput, StructuredInputWidget } from './mathInput';

export type StoryPhase =
  | 'prologue_woods'
  | 'meet_ollie'
  | 'collect_shards'
  | 'coach_lumia'
  | 'boss_ready'
  | 'chapter1_complete';

export interface HatCatalogItem {
  id: string;
  icon: string;
  name: BiText;
  desc: BiText;
  cost: number;
}

export const HAT_CATALOG: readonly HatCatalogItem[] = [
  {
    id: 'witch-hat',
    icon: '🧙',
    name: { de: 'Sternen-Hexenhut', en: 'Starlight Witch Hat' },
    desc: { de: 'Spitzer Zauberhut mit goldenem Band', en: 'Pointy midnight hat with a golden band' },
    cost: 2,
  },
  {
    id: 'glasses',
    icon: '👓',
    name: { de: 'Eulen-Lesebrille', en: 'Owl Reading Glasses' },
    desc: { de: 'Schlaue runde Brille für Mathe-Profis', en: 'Clever round specs for math pros' },
    cost: 3,
  },
  {
    id: 'crown',
    icon: '👑',
    name: { de: 'Goldene Katzenkrone', en: 'Golden Cat Crown' },
    desc: { de: 'Funkelnde Krone mit Zauberjuwel', en: 'Sparkling royal crown with magic gem' },
    cost: 4,
  },
  {
    id: 'moon-halo',
    icon: '🌙',
    name: { de: 'Mondlaternen-Heiligenschein', en: 'Moon-Lantern Halo' },
    desc: { de: 'Schwebender Mondring aus Sternenlicht', en: 'Floating ring of pure moonlight' },
    cost: 6,
  },
];

const BRANCH_ICON: Record<MathBranch, string> = {
  arithmetic: '➕',
  measures: '⏰',
  geometry: '📐',
  fractions: '🍕',
  logic: '🔮',
};

const STORY_STORAGE_KEY = 'citty_story_v2';

interface SavedStoryState {
  phase: StoryPhase;
  collectedShards: ShardId[];
  defeatedMonsterCount: number;
  lumiaCoached: boolean;
}

export interface StoryCallbacks {
  onOpenChanged: (isOpen: boolean) => void;
  onCollarEnchanted: (level: number) => void;
  onHatChanged: (hatId: string | null) => void;
  onDummyCastVisual: () => void;
  onMonsterDefeated: (monsterId: string, overkill: boolean) => void;
  onMiniBossHitVisual: (shardId: ShardId) => void;
  onMiniBossDefeated: (shardId: ShardId) => void;
  onBossHitVisual: () => void;
  onBossDefeated: () => void;
  onStoryReset: () => void;
  onStoryUpdated: () => void;
  onSoundSuccess: () => void;
  onSoundClick: () => void;
}

type ModalMode =
  | { kind: 'prologue'; step: number }
  | { kind: 'ollie_shards_intro' }
  | { kind: 'npc_chat'; icon: string; speaker: BiText; text: BiText; extraHint?: BiText }
  | { kind: 'hat_shop'; feedback: { kind: 'error' | 'info' | 'success'; text: string } | null }
  | {
      kind: 'teacher';
      teacherName: BiText;
      teacherShop: BiText;
      preferredBranch?: MathBranch;
      spellIndex: number;
      stage: 'choose' | 'lesson' | 'dummy' | 'rate';
      cardIndex: number;
      intensity: IntensityLevel;
      riddle: MathRiddle | null;
      startMs: number;
      retries: number;
      lastSolveSec: number;
      lastPower: number;
      feedback: { kind: 'error' | 'info' | 'success'; text: string } | null;
    }
  | {
      kind: 'monster';
      monsterId: string;
      monsterName: BiText;
      life: number;
      spellIndex: number;
      intensity: IntensityLevel;
      riddle: MathRiddle | null;
      outcome: 'playing' | 'won' | 'overkill';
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
      spellIndex: number;
      intensity: IntensityLevel;
      riddle: MathRiddle | null;
      outcome: 'playing' | 'won' | 'lost-turns' | 'lost-mistakes';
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
      kind: 'boss';
      maxHp: number;
      hp: number;
      turnsLeft: number;
      mistakesLeft: number;
      spellIndex: number;
      intensity: IntensityLevel;
      riddle: MathRiddle | null;
      outcome: 'playing' | 'won' | 'lost-turns' | 'lost-mistakes';
      feedback: { kind: 'error' | 'info' | 'success'; text: string } | null;
    }
  | { kind: 'chapter1_victory' };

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
      de: 'Schau, Ollie die Laterneneule sitzt gleich dort drüben neben einer Übungspuppe! Du kannst bei jedem Lehrer aus 4 ganz verschiedenen Schwierigkeitsstufen wählen — von sanft bis extrem mächtig!',
      en: 'Look! Ollie the Lantern Owl is perched right over there beside a Training Dummy! With every teacher you can pick from 4 very different difficulty levels — from gentle to super powerful!',
    },
  },
];

export class StoryModalUI {
  phase: StoryPhase = 'prologue_woods';
  readonly collectedShards = new Set<ShardId>();
  defeatedMonsterCount = 0;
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
      if (this.mode && e.code === 'Escape' && this.mode.kind !== 'prologue') {
        e.preventDefault();
        this.close();
      }
    });

    onLangChange(() => {
      if (this.mode) this.render();
      this.callbacks.onStoryUpdated();
    });
  }

  private saveStory(): void {
    try {
      const data: SavedStoryState = {
        phase: this.phase,
        collectedShards: [...this.collectedShards],
        defeatedMonsterCount: this.defeatedMonsterCount,
        lumiaCoached: this.lumiaCoached,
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
      if (
        data.phase === 'prologue_woods' ||
        data.phase === 'meet_ollie' ||
        data.phase === 'collect_shards' ||
        data.phase === 'coach_lumia' ||
        data.phase === 'boss_ready' ||
        data.phase === 'chapter1_complete'
      ) {
        this.phase = data.phase;
      }
      if (Array.isArray(data.collectedShards)) {
        this.collectedShards.clear();
        for (const s of data.collectedShards) {
          if (s === 'hamlet' || s === 'docks' || s === 'west') this.collectedShards.add(s);
        }
      }
      if (typeof data.defeatedMonsterCount === 'number') {
        this.defeatedMonsterCount = data.defeatedMonsterCount;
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
    this.phase = 'prologue_woods';
    this.collectedShards.clear();
    this.defeatedMonsterCount = 0;
    this.lumiaCoached = false;
    this.saveStory();
    this.close();
    this.callbacks.onCollarEnchanted(0);
    this.callbacks.onHatChanged(null);
    this.callbacks.onStoryReset();
    this.callbacks.onStoryUpdated();
  }

  getObjectiveText(): BiText {
    if (this.phase === 'prologue_woods') {
      return {
        de: 'Akt 1: Sprich mit Lumia der Waldfee in der Lichtung',
        en: 'Act 1: Meet Lumia the Woodland Fairy in the clearing',
      };
    }
    if (this.phase === 'meet_ollie') {
      return {
        de: 'Akt 1: Wähle deinen 1. Zauber bei Ollie der Laterneneule',
        en: 'Act 1: Choose your 1st spell from Ollie the Lantern Owl',
      };
    }
    if (this.phase === 'collect_shards') {
      const n = this.collectedShards.size;
      return {
        de: `Akt 2: Finde die 3 Mond-Scherben (${n}/3) · Folge dem goldenen Pfeil & Stadtplan`,
        en: `Act 2: Recover the 3 Moon-Lantern Shards (${n}/3) · Follow the compass & Town Map`,
      };
    }
    if (this.phase === 'coach_lumia') {
      return {
        de: 'Akt 3: Triff Toby am Burgplatz-Brunnen für Lumias Mathemagie-Übung!',
        en: 'Act 3: Visit Toby at Citadel Fountain for Lumia’s Mathmagic Study Session!',
      };
    }
    if (this.phase === 'boss_ready') {
      return {
        de: 'Akt 4: Fordere den Endboss Dornenschatten im Alten Friedhof heraus!',
        en: 'Act 4: Challenge Endboss Bramble Shade in the Old Graveyard!',
      };
    }
    return {
      de: 'Kapitel 1 geschafft! Erkunde alle 27 Zauber & Pips Hutladen!',
      en: 'Chapter 1 complete! Keep exploring all 27 spells & Pip’s Hat Shop!',
    };
  }

  /** Computes Chapter 1 Endboss HP strictly from the player's actual learned spells! */
  getBossConfig(): { maxHp: number; maxTurns: number; maxMistakes: number } {
    const refPower = Math.max(this.getBestLearnedBasePower(), 3);
    if (refPower <= 5) {
      return { maxHp: 15, maxTurns: 5, maxMistakes: 2 };
    }
    return {
      maxHp: Math.round(refPower * 3.7),
      maxTurns: 4,
      maxMistakes: 2,
    };
  }

  /** Computes District Mini-Boss HP strictly from learned spells (2 turns, 2 mistakes). */
  getMiniBossConfig(): { maxHp: number; maxTurns: number; maxMistakes: number } {
    const refPower = Math.max(this.getBestLearnedBasePower(), 3);
    return {
      maxHp: Math.max(6, Math.round(refPower * 1.9)),
      maxTurns: 2,
      maxMistakes: 2,
    };
  }

  /** Scales roaming monsters strictly from the strongest spell actually learned so far. */
  getRecommendedMonsterPower(): number {
    return Math.max(3, this.getBestLearnedBasePower());
  }

  private getBestLearnedBasePower(): number {
    let best = 0;
    for (const s of CURRICULUM_SPELLS) {
      if (this.pacing.learnedSpellIds.has(s.id)) {
        if (s.basePower > best) best = s.basePower;
      }
    }
    return best;
  }

  private getLearnedSpellIndices(): number[] {
    const out: number[] = [];
    CURRICULUM_SPELLS.forEach((s, idx) => {
      if (this.pacing.learnedSpellIds.has(s.id)) out.push(idx);
    });
    return out;
  }

  private refreshPhase(): void {
    if (this.phase === 'chapter1_complete' || this.phase === 'prologue_woods') return;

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

  openHatShop(): void {
    this.openMode({ kind: 'hat_shop', feedback: null });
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
      const intensity = this.pacing.getIntensity(pSpell.id);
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
      intensity: this.pacing.getIntensity(fallbackSpell.id),
      riddle: null,
      startMs: performance.now(),
      retries: 0,
      lastSolveSec: 0,
      lastPower: 0,
      feedback: null,
    });
  }

  openMonsterBattle(monsterId: string, monsterName: BiText, life: number): void {
    const learned = this.getLearnedSpellIndices();
    if (learned.length === 0) {
      this.openMode({ kind: 'prologue', step: 2 });
      return;
    }
    const bestIdx = this.pickStrongestLearnedIndex(learned);
    const spell = CURRICULUM_SPELLS[bestIdx];
    const savedIntensity = this.pacing.getIntensity(spell.id);
    const intensity: IntensityLevel = savedIntensity < 0 ? 0 : savedIntensity;
    this.openMode({
      kind: 'monster',
      monsterId,
      monsterName,
      life,
      spellIndex: bestIdx,
      intensity,
      riddle: spell.generate(intensity),
      outcome: 'playing',
      feedback: null,
    });
  }

  openMiniBossBattle(shardId: ShardId, bossName: BiText): void {
    const learned = this.getLearnedSpellIndices();
    if (learned.length === 0) {
      this.openMode({ kind: 'prologue', step: 2 });
      return;
    }
    const cfg = this.getMiniBossConfig();
    const bestIdx = this.pickStrongestLearnedIndex(learned);
    const spell = CURRICULUM_SPELLS[bestIdx];
    const savedIntensity = this.pacing.getIntensity(spell.id);
    const intensity: IntensityLevel = savedIntensity < 0 ? 0 : savedIntensity;
    this.openMode({
      kind: 'miniboss',
      shardId,
      bossName,
      maxHp: cfg.maxHp,
      hp: cfg.maxHp,
      turnsLeft: cfg.maxTurns,
      mistakesLeft: cfg.maxMistakes,
      spellIndex: bestIdx,
      intensity,
      riddle: spell.generate(intensity),
      outcome: 'playing',
      feedback: null,
    });
  }

  openCoachLumia(): void {
    // Pick 2 distinct spells that have a Lumia mistake, prioritizing learned spells!
    const withMistakes = CURRICULUM_SPELLS.filter((s) => Boolean(s.lumiaMistake));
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
    const learned = this.getLearnedSpellIndices();
    if (learned.length === 0) {
      this.openMode({ kind: 'prologue', step: 2 });
      return;
    }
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
    const bestIdx = this.pickStrongestLearnedIndex(learned);
    const spell = CURRICULUM_SPELLS[bestIdx];
    const savedIntensity = this.pacing.getIntensity(spell.id);
    const intensity: IntensityLevel = savedIntensity < 0 ? 0 : savedIntensity;
    this.openMode({
      kind: 'boss',
      maxHp: cfg.maxHp,
      hp: cfg.maxHp,
      turnsLeft: cfg.maxTurns,
      mistakesLeft: cfg.maxMistakes,
      spellIndex: bestIdx,
      intensity,
      riddle: spell.generate(intensity),
      outcome: 'playing',
      feedback: null,
    });
  }

  private pickStrongestLearnedIndex(learned: number[]): number {
    let bestIdx = learned[learned.length - 1];
    let bestP = 0;
    for (const idx of learned) {
      const s = CURRICULUM_SPELLS[idx];
      const p = computeSpellPower(s.basePower, this.pacing.getIntensity(s.id));
      if (p >= bestP) {
        bestP = p;
        bestIdx = idx;
      }
    }
    return bestIdx;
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

  private buildHeader(titleText: string, allowClose: boolean): HTMLElement {
    const lang = getLang();
    const header = document.createElement('div');
    header.className = 'grimoire-header';

    const titleWrap = document.createElement('div');
    const h = document.createElement('h2');
    h.className = 'grimoire-title';
    h.textContent = titleText;
    const meta = document.createElement('div');
    meta.className = 'grimoire-meta';
    meta.innerHTML = `
      <span class="grimoire-badge">${pick(UI_STRINGS.collarLabel, lang)} Lv. ${this.pacing.collarLevel}</span>
      <span class="grimoire-badge grimoire-badge-gold">✦ ${this.pacing.starlightSparks} ${pick(UI_STRINGS.sparksLabel, lang)}</span>
      <span class="grimoire-badge">💎 ${this.collectedShards.size}/3</span>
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

  private render(): void {
    this.disposeInput();
    this.panel.innerHTML = '';
    if (!this.mode) return;

    switch (this.mode.kind) {
      case 'prologue':
        this.renderPrologue(this.mode);
        break;
      case 'ollie_shards_intro':
        this.renderOllieShardsIntro();
        break;
      case 'npc_chat':
        this.renderNpcChat(this.mode);
        break;
      case 'hat_shop':
        this.renderHatShop(this.mode);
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
      case 'boss':
        this.renderBoss(this.mode);
        break;
      case 'chapter1_victory':
        this.renderVictory();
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
          ? 'Folgt dem schwebenden goldenen Kompass-Pfeil, öffnet jederzeit den Stadtplan im Zauberbuch, lernt weitere Zauber in den Läden und besucht Pip den Fuchs für magische 3D-Katzenhüte!'
          : 'Follow the glowing golden compass arrow, check the Town Map in your Spellbook anytime, learn more spells in town shops, and visit Pip the Fox for magical 3D cat hats!'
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

  private renderHatShop(m: Extract<ModalMode, { kind: 'hat_shop' }>): void {
    const lang = getLang();
    this.panel.appendChild(this.buildHeader(`🦊 ${pick(UI_STRINGS.hatShopTitle, lang)}`, true));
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
          ? 'Tausche deine Sternenfunken (aus Überkraft-Zaubern & Mond-Scherben) gegen echte 3D-Hüte für dein Kätzchen!'
          : 'Spend your Starlight Sparks (from Overkill spells & Moon-Shards) on real 3D hats for your kitten!'
      }</div>
    `;
    body.appendChild(intro);

    if (m.feedback) {
      const fb = document.createElement('div');
      fb.className = `math-feedback ${m.feedback.kind}`;
      fb.textContent = m.feedback.text;
      body.appendChild(fb);
    }

    const grid = document.createElement('div');
    grid.className = 'hat-shop-grid';

    for (const hat of HAT_CATALOG) {
      const owned = this.pacing.unlockedHats.has(hat.id);
      const equipped = this.pacing.equippedHat === hat.id;
      const card = document.createElement('div');
      card.className = `hat-card ${equipped ? 'equipped' : ''}`;
      card.innerHTML = `
        <div class="hat-card-icon">${hat.icon}</div>
        <div class="hat-card-name">${pick(hat.name, lang)}</div>
        <div class="hat-card-desc">${pick(hat.desc, lang)}</div>
      `;

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `mini-btn ${equipped ? '' : 'mini-btn-primary'}`;
      if (equipped) {
        btn.textContent = lang === 'de' ? '✓ Aufgesetzt' : '✓ Wearing';
        btn.disabled = true;
      } else if (owned) {
        btn.textContent = lang === 'de' ? 'Aufsetzen' : 'Wear Hat';
        btn.addEventListener('click', () => {
          this.pacing.equipHat(hat.id);
          this.callbacks.onHatChanged(hat.id);
          this.callbacks.onSoundClick();
          m.feedback = {
            kind: 'success',
            text: lang === 'de' ? `${hat.name.de} aufgesetzt!` : `Equipped ${hat.name.en}!`,
          };
          this.render();
        });
      } else {
        btn.textContent = `✦ ${hat.cost} · ${lang === 'de' ? 'Kaufen' : 'Buy'}`;
        btn.addEventListener('click', () => {
          if (this.pacing.unlockHat(hat.id, hat.cost)) {
            this.callbacks.onHatChanged(hat.id);
            this.callbacks.onSoundSuccess();
            this.callbacks.onStoryUpdated();
            m.feedback = {
              kind: 'success',
              text:
                lang === 'de'
                  ? `Juhu! ${hat.name.de} freigeschaltet & aufgesetzt!`
                  : `Yay! Unlocked & equipped ${hat.name.en}!`,
            };
          } else {
            m.feedback = {
              kind: 'error',
              text:
                lang === 'de'
                  ? `Du brauchst noch ${hat.cost - this.pacing.starlightSparks} Sternenfunken! Tipp: Nutze Überkraft-Zauber gegen Monster!`
                  : `Need ${hat.cost - this.pacing.starlightSparks} more Starlight Sparks! Tip: Use Overkill spells on monsters!`,
            };
          }
          this.render();
        });
      }
      card.appendChild(btn);
      grid.appendChild(card);
    }
    body.appendChild(grid);

    if (this.pacing.equippedHat) {
      const actions = document.createElement('div');
      actions.className = 'lesson-actions';
      const removeBtn = document.createElement('button');
      removeBtn.type = 'button';
      removeBtn.className = 'icon-btn';
      removeBtn.textContent = lang === 'de' ? 'Hut abnehmen' : 'Take Hat Off';
      removeBtn.addEventListener('click', () => {
        this.pacing.equipHat(null);
        this.callbacks.onHatChanged(null);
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
      this.buildHeader(`${pick(m.teacherName, lang)} · ${pick(m.teacherShop, lang)}`, true),
    );

    const body = document.createElement('div');
    body.className = 'grimoire-body';

    if (m.stage === 'choose') {
      const offers = this.pacing.getSpellChoices(CURRICULUM_SPELLS, m.preferredBranch);
      const intro = document.createElement('div');
      intro.className = 'pace-banner';
      intro.innerHTML = `
        <div class="pace-banner-top">
          <strong>${pick(UI_STRINGS.chooseSpellPrompt, lang)}</strong>
          <span class="pace-pill">${lang === 'de' ? 'Ziel-Kraft' : 'Target'} ⚡ ${this.pacing.targetPower}</span>
        </div>
        <div class="pace-reason">${pick(this.pacing.lastReason, lang)}</div>
      `;
      body.appendChild(intro);

      if (offers.length > 0) {
        const grid = document.createElement('div');
        grid.className = 'spell-choice-grid';

        for (const offer of offers) {
          const s = offer.spell;
          const card = document.createElement('button');
          card.type = 'button';
          card.className = `spell-choice-card choice-tier-${offer.tierKind}`;
          card.style.setProperty('--spell-accent', s.accentColor);
          card.innerHTML = `
            <div class="choice-card-top">
              <span class="choice-tier-badge">${pick(offer.tierLabel, lang)}</span>
              <span class="spell-power-chip" style="font-size:0.92rem;padding:2px 9px">⚡ ${s.basePower}</span>
            </div>
            <div class="choice-card-name">${BRANCH_ICON[s.branch]} ${pick(s.name, lang)}</div>
            <div class="choice-card-topic">${pick(s.topic, lang)}</div>
            <div class="choice-card-grade">${pick(UI_STRINGS.gradeLabel, lang)} ${s.grade}</div>
          `;
          card.addEventListener('click', () => {
            this.callbacks.onSoundClick();
            m.spellIndex = offer.spellIndex;
            m.intensity = this.pacing.getIntensity(s.id);
            m.cardIndex = 0;
            m.stage = 'lesson';
            m.feedback = null;
            this.render();
          });
          grid.appendChild(card);
        }
        body.appendChild(grid);
      } else {
        const doneNote = document.createElement('div');
        doneNote.className = 'math-feedback info';
        doneNote.textContent =
          lang === 'de'
            ? 'Unglaublich! Du hast schon alle 27 Zauber aus Klasse 1–7 gelernt! Übe sie jederzeit an der Puppe!'
            : 'Amazing! You already learned all 27 spells from Grades 1–7! Practice any of them on the Training Dummy!';
        body.appendChild(doneNote);
      }

      const learned = this.getLearnedSpellIndices();
      if (learned.length > 0) {
        const practiceBox = document.createElement('div');
        practiceBox.className = 'spell-stage-card';
        const subTitle = document.createElement('div');
        subTitle.className = 'riddle-prompt';
        subTitle.textContent =
          lang === 'de'
            ? 'Oder übe einen gelernten Zauber an der Übungspuppe:'
            : 'Or re-practice a learned spell on the Training Dummy:';
        practiceBox.appendChild(subTitle);

        const list = document.createElement('div');
        list.className = 'practice-list';
        for (const idx of learned) {
          const s = CURRICULUM_SPELLS[idx];
          const p = computeSpellPower(s.basePower, this.pacing.getIntensity(s.id));
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'mini-btn';
          btn.textContent = `🎯 ${pick(s.name, lang)} (⚡ ${p})`;
          btn.addEventListener('click', () => {
            m.spellIndex = idx;
            m.intensity = this.pacing.getIntensity(s.id);
            m.riddle = s.generate(m.intensity);
            m.startMs = performance.now();
            m.retries = 0;
            m.stage = 'dummy';
            m.feedback = null;
            this.render();
          });
          list.appendChild(btn);
        }
        practiceBox.appendChild(list);
        body.appendChild(practiceBox);
      }

      this.panel.appendChild(body);
      return;
    }

    const spellCard = document.createElement('div');
    spellCard.className = 'spell-stage-card';
    spellCard.style.setProperty('--spell-accent', spell.accentColor);

    const power = computeSpellPower(spell.basePower, m.intensity);
    const head = document.createElement('div');
    head.className = 'spell-stage-head';
    head.innerHTML = `
      <div>
        <div class="spell-topic">${BRANCH_ICON[spell.branch]} ${pick(spell.topic, lang)} · ${pick(UI_STRINGS.gradeLabel, lang)} ${spell.grade}</div>
        <h3 class="spell-name">${pick(spell.name, lang)}</h3>
      </div>
      <div class="spell-power-chip">⚡ ${power}</div>
    `;
    spellCard.appendChild(head);

    if (m.stage === 'lesson') {
      const card = spell.explanationCards[m.cardIndex];
      const badge = document.createElement('div');
      badge.className = 'lesson-step-badge';
      badge.textContent = `${pick(UI_STRINGS.stepOf, lang)} ${m.cardIndex + 1} / ${spell.explanationCards.length}`;
      spellCard.appendChild(badge);

      if (card.diagram) {
        const dBox = document.createElement('div');
        dBox.className = 'diagram-box';
        dBox.innerHTML = renderDiagramSVG(card.diagram, lang);
        spellCard.appendChild(dBox);
      }

      const txt = document.createElement('p');
      txt.className = 'lesson-text';
      txt.textContent = pick(card.text, lang);
      spellCard.appendChild(txt);

      const actions = document.createElement('div');
      actions.className = 'lesson-actions';

      const backToChoose = document.createElement('button');
      backToChoose.type = 'button';
      backToChoose.className = 'icon-btn';
      backToChoose.textContent = lang === 'de' ? '← Andere Wahl' : '← Pick Another';
      backToChoose.addEventListener('click', () => {
        m.stage = 'choose';
        m.feedback = null;
        this.render();
      });
      actions.appendChild(backToChoose);

      if (m.cardIndex > 0) {
        const back = document.createElement('button');
        back.type = 'button';
        back.className = 'icon-btn';
        back.textContent = pick(UI_STRINGS.prevStep, lang);
        back.addEventListener('click', () => {
          m.cardIndex -= 1;
          this.render();
        });
        actions.appendChild(back);
      }

      const decline = document.createElement('button');
      decline.type = 'button';
      decline.className = 'icon-btn decline-btn';
      decline.textContent = pick(UI_STRINGS.declineSpell, lang);
      decline.addEventListener('click', () => {
        const dec = this.pacing.recordTrial(m.spellIndex, {
          spellId: spell.id,
          branch: spell.branch,
          basePower: spell.basePower,
          rating: 'declined',
          solveSeconds: 0,
          expectedSeconds: 10,
          retries: 0,
        });
        this.pacing.setIntensity(spell.id, dec.recommendedIntensity);
        m.intensity = dec.recommendedIntensity;
        m.stage = 'choose';
        m.feedback = { kind: 'info', text: pick(dec.reason, lang) };
        this.callbacks.onStoryUpdated();
        this.render();
      });
      actions.appendChild(decline);

      if (m.cardIndex < spell.explanationCards.length - 1) {
        const next = document.createElement('button');
        next.type = 'button';
        next.className = 'primary-btn';
        next.textContent = pick(UI_STRINGS.nextStep, lang);
        next.addEventListener('click', () => {
          m.cardIndex += 1;
          this.render();
        });
        actions.appendChild(next);
      } else {
        const tryBtn = document.createElement('button');
        tryBtn.type = 'button';
        tryBtn.className = 'primary-btn';
        tryBtn.textContent = pick(UI_STRINGS.tryOnDummy, lang);
        tryBtn.addEventListener('click', () => {
          m.stage = 'dummy';
          m.riddle = spell.generate(m.intensity);
          m.startMs = performance.now();
          m.retries = 0;
          m.feedback = null;
          this.render();
        });
        actions.appendChild(tryBtn);
      }

      if (m.feedback) {
        const fb = document.createElement('div');
        fb.className = `math-feedback ${m.feedback.kind}`;
        fb.textContent = m.feedback.text;
        spellCard.appendChild(fb);
      }
      spellCard.appendChild(actions);
    } else if (m.stage === 'dummy') {
      if (!m.riddle) {
        m.riddle = spell.generate(m.intensity);
        m.startMs = performance.now();
      }
      const riddle = m.riddle;

      const dHead = document.createElement('div');
      dHead.className = 'dummy-banner';
      dHead.textContent = `🎯 ${pick(UI_STRINGS.dummyTitle, lang)}`;
      spellCard.appendChild(dHead);

      spellCard.appendChild(
        this.renderIntensityDial(spell.basePower, m.intensity, (next) => {
          m.intensity = next;
          this.pacing.setIntensity(spell.id, next);
          m.riddle = spell.generate(next);
          m.startMs = performance.now();
          m.retries = 0;
          m.feedback = null;
          this.render();
        }),
      );

      if (riddle.diagram) {
        const dBox = document.createElement('div');
        dBox.className = 'diagram-box';
        dBox.innerHTML = renderDiagramSVG(riddle.diagram, lang);
        spellCard.appendChild(dBox);
      }

      const pr = document.createElement('div');
      pr.className = 'riddle-prompt';
      pr.textContent = pick(riddle.prompt, lang);
      const ex = document.createElement('div');
      ex.className = 'riddle-expression';
      ex.textContent = riddle.expression;
      spellCard.append(pr, ex);

      if (m.feedback) {
        const fb = document.createElement('div');
        fb.className = `math-feedback ${m.feedback.kind}`;
        fb.textContent = m.feedback.text;
        spellCard.appendChild(fb);
      }

      this.activeInput = createStructuredMathInput(riddle.expected, lang, (ans: StructuredUserAnswer) => {
        const res = validateAnswer(riddle.expected, ans);
        if (res.correct) {
          m.lastSolveSec = Math.max(0.5, (performance.now() - m.startMs) / 1000);
          m.lastPower = computeSpellPower(spell.basePower, m.intensity);
          m.feedback =
            res.note === 'unsimplified'
              ? { kind: 'info', text: pick(UI_STRINGS.simplifyHint, lang) }
              : null;
          this.callbacks.onDummyCastVisual();
          this.callbacks.onSoundSuccess();
          m.stage = 'rate';
          this.render();
        } else {
          m.retries += 1;
          m.feedback = {
            kind: 'error',
            text: `${pick(UI_STRINGS.wrongTryAgain, lang)} ${pick(UI_STRINGS.hintLabel, lang)}: ${pick(riddle.hint, lang)}`,
          };
          this.render();
        }
      });
      spellCard.appendChild(this.activeInput.element);
    } else {
      // Rate & explain to Lumia!
      const hitBox = document.createElement('div');
      hitBox.className = 'dummy-hit-box';
      hitBox.innerHTML = `
        <div class="dummy-hit-title">✨ ${pick(UI_STRINGS.dummySuccess, lang)}</div>
        <div class="dummy-hit-power">⚡ ${m.lastPower} ${pick(UI_STRINGS.powerLabel, lang)}</div>
      `;
      spellCard.appendChild(hitBox);

      if (m.feedback) {
        const fb = document.createElement('div');
        fb.className = `math-feedback ${m.feedback.kind}`;
        fb.textContent = m.feedback.text;
        spellCard.appendChild(fb);
      }

      const fairyBox = document.createElement('div');
      fairyBox.className = 'fairy-note-box';
      fairyBox.innerHTML = `
        <div class="fairy-note-head">🧚 ${pick(UI_STRINGS.fairyExplainTitle, lang)}</div>
        <div class="fairy-note-text">${pick(spell.fairyCheckNote, lang)}</div>
      `;
      spellCard.appendChild(fairyBox);

      const ratePrompt = document.createElement('div');
      ratePrompt.className = 'rate-prompt';
      ratePrompt.textContent = pick(UI_STRINGS.ratePrompt, lang);
      spellCard.appendChild(ratePrompt);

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
          const wasMeetOllie = this.phase === 'meet_ollie';
          this.callbacks.onSoundClick();
          this.pacing.recordTrial(m.spellIndex, {
            spellId: spell.id,
            branch: spell.branch,
            basePower: spell.basePower,
            rating: r.rating,
            solveSeconds: m.lastSolveSec,
            expectedSeconds: m.riddle?.expectedSeconds ?? 12,
            retries: m.retries,
          });
          this.refreshPhase();
          if (wasMeetOllie) {
            this.mode = { kind: 'ollie_shards_intro' };
            this.render();
          } else {
            this.close();
          }
        });
        skullRow.appendChild(btn);
      }
      spellCard.appendChild(skullRow);
    }

    body.appendChild(spellCard);
    this.panel.appendChild(body);
  }

  private renderSpellSelect(
    selectedIdx: number,
    onSelect: (idx: number) => void,
  ): HTMLElement {
    const lang = getLang();
    const learned = this.getLearnedSpellIndices();
    const select = document.createElement('select');
    select.className = 'battle-spell-select';
    for (const idx of learned) {
      const s = CURRICULUM_SPELLS[idx];
      const opt = document.createElement('option');
      opt.value = String(idx);
      opt.textContent = `${pick(UI_STRINGS.gradeLabel, lang)} ${s.grade} · ${pick(s.name, lang)} (⚡ ${s.basePower})`;
      if (idx === selectedIdx) opt.selected = true;
      select.appendChild(opt);
    }
    select.addEventListener('change', () => onSelect(Number(select.value)));
    return select;
  }

  private renderMonster(m: Extract<ModalMode, { kind: 'monster' }>): void {
    const lang = getLang();
    this.panel.appendChild(this.buildHeader(`⚔️ ${pick(m.monsterName, lang)}`, true));

    const body = document.createElement('div');
    body.className = 'grimoire-body';

    const enemyBox = document.createElement('div');
    enemyBox.className = 'battle-enemy-box';
    enemyBox.innerHTML = `
      <div class="enemy-icon">👾</div>
      <div>
        <div class="enemy-name">${pick(m.monsterName, lang)}</div>
        <div class="enemy-stats">${pick(UI_STRINGS.monsterLife, lang)}: <strong>⚡ ${m.life}</strong> · ${lang === 'de' ? `Überkraft ab ⚡ ${m.life + 2}` : `Overkill at ⚡ ${m.life + 2}+`}</div>
      </div>
    `;
    body.appendChild(enemyBox);

    if (m.outcome !== 'playing') {
      const out = document.createElement('div');
      out.className = 'battle-outcome won';
      if (m.outcome === 'overkill') {
        out.innerHTML = `<div>🎉 ${pick(UI_STRINGS.monsterDefeated, lang)}</div><div class="overkill-text">✦ ${pick(UI_STRINGS.overkillBanner, lang)}</div>`;
      } else {
        out.textContent = `🎉 ${pick(UI_STRINGS.monsterDefeated, lang)}`;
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
    const power = computeSpellPower(spell.basePower, m.intensity);

    body.appendChild(
      this.renderSpellSelect(m.spellIndex, (idx) => {
        m.spellIndex = idx;
        m.intensity = this.pacing.getIntensity(CURRICULUM_SPELLS[idx].id);
        m.riddle = CURRICULUM_SPELLS[idx].generate(m.intensity);
        m.feedback = null;
        this.render();
      }),
    );

    body.appendChild(
      this.renderIntensityDial(spell.basePower, m.intensity, (next) => {
        m.intensity = next;
        this.pacing.setIntensity(spell.id, next);
        m.riddle = spell.generate(next);
        m.feedback = null;
        this.render();
      }),
    );

    if (power < m.life) {
      const warn = document.createElement('div');
      warn.className = 'math-feedback error';
      warn.textContent = `⚡ ${power} < ⚡ ${m.life} — ${pick(UI_STRINGS.tooWeak, lang)}`;
      body.appendChild(warn);
      this.panel.appendChild(body);
      return;
    }

    if (!m.riddle) m.riddle = spell.generate(m.intensity);
    const riddle = m.riddle;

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
    pr.className = 'riddle-prompt';
    pr.textContent = pick(riddle.prompt, lang);
    const ex = document.createElement('div');
    ex.className = 'riddle-expression';
    ex.textContent = riddle.expression;
    card.append(pr, ex);

    if (m.feedback) {
      const fb = document.createElement('div');
      fb.className = `math-feedback ${m.feedback.kind}`;
      fb.textContent = m.feedback.text;
      card.appendChild(fb);
    }

    this.activeInput = createStructuredMathInput(riddle.expected, lang, (ans) => {
      const res = validateAnswer(riddle.expected, ans);
      if (res.correct) {
        const overkill = power >= m.life + 2;
        if (overkill) this.pacing.addSparks(2);
        this.defeatedMonsterCount += 1;
        this.saveStory();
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
    });
    card.appendChild(this.activeInput.element);
    body.appendChild(card);
    this.panel.appendChild(body);
  }

  private renderMiniBoss(m: Extract<ModalMode, { kind: 'miniboss' }>): void {
    const lang = getLang();
    const icon = m.shardId === 'hamlet' ? '👹' : m.shardId === 'docks' ? '🦀' : '🎃';
    this.panel.appendChild(
      this.buildHeader(`💎 ${pick(m.bossName, lang)}`, true),
    );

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

    const spell = CURRICULUM_SPELLS[m.spellIndex];
    const power = computeSpellPower(spell.basePower, m.intensity);

    body.appendChild(
      this.renderSpellSelect(m.spellIndex, (idx) => {
        m.spellIndex = idx;
        m.intensity = this.pacing.getIntensity(CURRICULUM_SPELLS[idx].id);
        m.riddle = CURRICULUM_SPELLS[idx].generate(m.intensity);
        m.feedback = null;
        this.render();
      }),
    );

    body.appendChild(
      this.renderIntensityDial(spell.basePower, m.intensity, (next) => {
        m.intensity = next;
        this.pacing.setIntensity(spell.id, next);
        m.riddle = spell.generate(next);
        m.feedback = null;
        this.render();
      }),
    );

    if (!m.riddle) m.riddle = spell.generate(m.intensity);
    const riddle = m.riddle;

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
    pr.className = 'riddle-prompt';
    pr.textContent = pick(riddle.prompt, lang);
    const ex = document.createElement('div');
    ex.className = 'riddle-expression';
    ex.textContent = riddle.expression;
    card.append(pr, ex);

    if (m.feedback) {
      const fb = document.createElement('div');
      fb.className = `math-feedback ${m.feedback.kind}`;
      fb.textContent = m.feedback.text;
      card.appendChild(fb);
    }

    this.activeInput = createStructuredMathInput(riddle.expected, lang, (ans) => {
      const res = validateAnswer(riddle.expected, ans);
      if (res.correct) {
        m.hp = Math.max(0, m.hp - power);
        m.turnsLeft -= 1;
        m.riddle = null;
        this.callbacks.onMiniBossHitVisual(m.shardId);
        this.callbacks.onSoundSuccess();
        if (m.hp <= 0) {
          this.collectedShards.add(m.shardId);
          this.pacing.addSparks(2);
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
            text: `⚡ −${power} HP! (${m.hp} HP ${lang === 'de' ? 'übrig' : 'left'})`,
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
    });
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
    ex.textContent = mistake.expression;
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
    this.panel.appendChild(
      this.buildHeader(
        lang === 'de' ? '🌿 Endboss · Dornenschatten' : '🌿 Endboss · Bramble Shade',
        true,
      ),
    );

    const body = document.createElement('div');
    body.className = 'grimoire-body';

    const pct = Math.max(0, Math.round((m.hp / m.maxHp) * 100));
    const enemyBox = document.createElement('div');
    enemyBox.className = 'battle-enemy-box';
    enemyBox.innerHTML = `
      <div class="enemy-icon">🌿</div>
      <div style="flex:1">
        <div class="enemy-name">${lang === 'de' ? 'Dornenschatten (Kapitel-1-Boss)' : 'Bramble Shade (Chapter 1 Boss)'}</div>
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
      retry.addEventListener('click', () => this.openBossBattle());
      out.appendChild(retry);
      body.appendChild(out);
      this.panel.appendChild(body);
      return;
    }

    const spell = CURRICULUM_SPELLS[m.spellIndex];
    const power = computeSpellPower(spell.basePower, m.intensity);

    body.appendChild(
      this.renderSpellSelect(m.spellIndex, (idx) => {
        m.spellIndex = idx;
        m.intensity = this.pacing.getIntensity(CURRICULUM_SPELLS[idx].id);
        m.riddle = CURRICULUM_SPELLS[idx].generate(m.intensity);
        m.feedback = null;
        this.render();
      }),
    );

    body.appendChild(
      this.renderIntensityDial(spell.basePower, m.intensity, (next) => {
        m.intensity = next;
        this.pacing.setIntensity(spell.id, next);
        m.riddle = spell.generate(next);
        m.feedback = null;
        this.render();
      }),
    );

    if (!m.riddle) m.riddle = spell.generate(m.intensity);
    const riddle = m.riddle;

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
    pr.className = 'riddle-prompt';
    pr.textContent = pick(riddle.prompt, lang);
    const ex = document.createElement('div');
    ex.className = 'riddle-expression';
    ex.textContent = riddle.expression;
    card.append(pr, ex);

    if (m.feedback) {
      const fb = document.createElement('div');
      fb.className = `math-feedback ${m.feedback.kind}`;
      fb.textContent = m.feedback.text;
      card.appendChild(fb);
    }

    this.activeInput = createStructuredMathInput(riddle.expected, lang, (ans) => {
      const res = validateAnswer(riddle.expected, ans);
      if (res.correct) {
        m.hp = Math.max(0, m.hp - power);
        m.turnsLeft -= 1;
        m.riddle = null;
        this.callbacks.onBossHitVisual();
        this.callbacks.onSoundSuccess();
        if (m.hp <= 0) {
          this.phase = 'chapter1_complete';
          this.pacing.collarLevel = Math.max(2, this.pacing.collarLevel + 1);
          this.pacing.addSparks(5);
          this.saveStory();
          this.callbacks.onCollarEnchanted(this.pacing.collarLevel);
          this.callbacks.onBossDefeated();
          this.callbacks.onStoryUpdated();
          this.mode = { kind: 'chapter1_victory' };
          this.render();
          return;
        }
        if (m.turnsLeft <= 0) {
          m.outcome = 'lost-turns';
        } else {
          m.feedback = {
            kind: 'success',
            text: `⚡ −${power} HP! (${m.hp} HP ${lang === 'de' ? 'übrig' : 'left'})`,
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
    });
    card.appendChild(this.activeInput.element);
    body.appendChild(card);
    this.panel.appendChild(body);
  }

  private renderVictory(): void {
    const lang = getLang();
    this.panel.appendChild(
      this.buildHeader(
        lang === 'de' ? '👑 Kapitel 1 Geschafft!' : '👑 Chapter 1 Complete!',
        true,
      ),
    );
    const body = document.createElement('div');
    body.className = 'grimoire-body';

    const box = document.createElement('div');
    box.className = 'story-dialogue-box';
    box.innerHTML = `
      <div class="story-speaker-icon">🧚✨🐱</div>
      <div class="story-speaker-name">${lang === 'de' ? 'Lumia (Waldfee)' : 'Lumia (Woodland Fairy)'}</div>
      <p class="story-dialogue-text">${
        lang === 'de'
          ? 'Juhu! Alle 3 Mond-Scherben leuchten wieder und der Dornenschatten ist besiegt! Dein Zauber-Halsband glänzt jetzt auf Level 2 — und ich habe meine Feen-Mathemagie-Prüfung mit Bravour bestanden!'
          : 'Hooray! All 3 Moon-Shards shine again and Bramble Shade is defeated! Your Magic Collar now glows at Level 2 — and I aced my Fairy Mathmagic Test with flying colors!'
      }</p>
      <div class="dummy-hit-power">✦ +5 ${pick(UI_STRINGS.sparksLabel, lang)}</div>
    `;
    body.appendChild(box);

    const actions = document.createElement('div');
    actions.className = 'lesson-actions';
    const keepBtn = document.createElement('button');
    keepBtn.type = 'button';
    keepBtn.className = 'primary-btn';
    keepBtn.textContent =
      lang === 'de' ? 'Weiter erkunden & Hüte sammeln!' : 'Keep exploring & collecting hats!';
    keepBtn.addEventListener('click', () => this.close());
    actions.appendChild(keepBtn);
    body.appendChild(actions);

    this.panel.appendChild(body);
  }
}
