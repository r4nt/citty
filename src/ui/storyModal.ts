import { BiText, getLang, onLangChange, pick, toggleLang, UI_STRINGS } from '../i18n/strings';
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

export type StoryPhase =
  | 'prologue_woods'
  | 'meet_ollie'
  | 'explore_and_grow'
  | 'boss_ready'
  | 'chapter1_complete';

export interface StoryCallbacks {
  onOpenChanged: (isOpen: boolean) => void;
  onCollarEnchanted: (level: number) => void;
  onDummyCastVisual: () => void;
  onMonsterDefeated: (monsterId: string, overkill: boolean) => void;
  onBossHitVisual: () => void;
  onBossDefeated: () => void;
  onStoryUpdated: () => void;
  onSoundSuccess: () => void;
  onSoundClick: () => void;
}

type ModalMode =
  | { kind: 'prologue'; step: number }
  | {
      kind: 'teacher';
      teacherName: BiText;
      teacherShop: BiText;
      spellIndex: number;
      stage: 'menu' | 'lesson' | 'dummy' | 'rate';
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
      de: 'Ich muss bald meine große Feen-Mathemagie-Prüfung bestehen und bin so aufgeregt! Ich verzaubere dein Glöckchen-Halsband auf Zauber-Halsband Level 1 — lass uns zusammen lernen!',
      en: 'I have my big Fairy Mathmagic Test soon and I’m so nervous! I’ll enchant your bell collar to Magic Collar Level 1 — let’s be study partners!',
    },
  },
  {
    icon: '🦉',
    speaker: { de: 'Lumia (Waldfee)', en: 'Lumia (Woodland Fairy)' },
    text: {
      de: 'Schau, Ollie die Laterneneule sitzt gleich dort drüben neben einer Übungspuppe! Lass uns von Ollie unseren ersten Mathe-Zauber lernen — und du hilfst mir, ihn mir zu merken!',
      en: 'Look! Ollie the Lantern Owl is perched right over there beside a Training Dummy! Let’s ask Ollie to teach us our first math spell — and you can help explain it to me!',
    },
  },
];

export class StoryModalUI {
  phase: StoryPhase = 'prologue_woods';
  defeatedMonsterCount = 0;

  private readonly overlay: HTMLDivElement;
  private readonly panel: HTMLDivElement;
  private mode: ModalMode | null = null;
  private activeInput: StructuredInputWidget | null = null;

  constructor(
    parent: HTMLElement,
    private readonly pacing: AdaptivePacingEngine,
    private readonly callbacks: StoryCallbacks,
  ) {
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

  isOpen(): boolean {
    return this.mode !== null;
  }

  resetStory(): void {
    this.pacing.reset();
    this.phase = 'prologue_woods';
    this.defeatedMonsterCount = 0;
    this.close();
    this.callbacks.onCollarEnchanted(0);
    this.callbacks.onStoryUpdated();
  }

  getObjectiveText(): BiText {
    const learned = this.pacing.learnedSpellIds.size;
    if (this.phase === 'prologue_woods') {
      return {
        de: 'Sprich mit Lumia der Waldfee in der Lichtung',
        en: 'Meet Lumia the Woodland Fairy in the clearing',
      };
    }
    if (this.phase === 'meet_ollie') {
      return {
        de: 'Lerne deinen 1. Zauber bei Ollie der Laterneneule',
        en: 'Learn your 1st spell from Ollie the Lantern Owl',
      };
    }
    if (this.phase === 'explore_and_grow') {
      const s = Math.min(2, learned);
      const m = Math.min(2, this.defeatedMonsterCount);
      return {
        de: `Kapitel 1: Zauber (${s}/2) in Läden lernen & Monster (${m}/2) besiegen`,
        en: `Chapter 1: Learn spells (${s}/2) in shops & defeat monsters (${m}/2)`,
      };
    }
    if (this.phase === 'boss_ready') {
      return {
        de: 'Fordere den Endboss Dornenschatten im Alten Friedhof heraus!',
        en: 'Challenge Endboss Bramble Shade in the Old Graveyard!',
      };
    }
    return {
      de: 'Kapitel 1 geschafft! Erkunde weiter & meistere Klasse 1–7!',
      en: 'Chapter 1 complete! Keep exploring & mastering Grades 1–7!',
    };
  }

  /** Computes the Chapter 1 Endboss HP strictly from the player's actual learned spells! */
  getBossConfig(): { maxHp: number; maxTurns: number; maxMistakes: number } {
    const refPower = Math.max(this.getBestLearnedBasePower(), 3);
    // Grade 1 (refPower=3..5): 15 HP in 5 turns -> needs 5x3 or 3x5!
    if (refPower <= 5) {
      return { maxHp: 15, maxTurns: 5, maxMistakes: 2 };
    }
    return {
      maxHp: Math.round(refPower * 3.8),
      maxTurns: 4,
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
    if (this.phase === 'chapter1_complete') return;
    if (this.phase === 'prologue_woods') return;
    if (this.pacing.learnedSpellIds.size === 0) {
      this.phase = 'meet_ollie';
    } else if (this.pacing.learnedSpellIds.size >= 2 && this.defeatedMonsterCount >= 2) {
      this.phase = 'boss_ready';
    } else {
      this.phase = 'explore_and_grow';
    }
    this.callbacks.onStoryUpdated();
  }

  openPrologue(): void {
    this.openMode({ kind: 'prologue', step: 0 });
  }

  openTeacher(teacherName: BiText, teacherShop: BiText, directDummyOnly = false): void {
    const learned = this.getLearnedSpellIndices();
    const nextIdx = this.pacing.cursorIndex;
    const spell = CURRICULUM_SPELLS[nextIdx];

    if (directDummyOnly && learned.length > 0) {
      const practiceIdx = learned[learned.length - 1];
      const pSpell = CURRICULUM_SPELLS[practiceIdx];
      const intensity = this.pacing.getIntensity(pSpell.id);
      this.openMode({
        kind: 'teacher',
        teacherName,
        teacherShop,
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

    // If first time meeting Ollie (no spells learned yet), jump right into Lesson 1!
    const initialStage = learned.length === 0 ? 'lesson' : 'menu';
    this.openMode({
      kind: 'teacher',
      teacherName,
      teacherShop,
      spellIndex: nextIdx,
      stage: initialStage,
      cardIndex: 0,
      intensity: this.pacing.getIntensity(spell.id),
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
      // Gently remind player to learn their first spell from Ollie!
      this.openMode({
        kind: 'prologue',
        step: 2,
      });
      return;
    }
    // Default to strongest learned spell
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

  openBossBattle(): void {
    const learned = this.getLearnedSpellIndices();
    if (learned.length === 0) {
      this.openMode({ kind: 'prologue', step: 2 });
      return;
    }
    const cfg = this.getBossConfig();
    const bestIdx = learned[learned.length - 1];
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

    if (this.mode.kind === 'prologue') {
      this.renderPrologue(this.mode);
    } else if (this.mode.kind === 'teacher') {
      this.renderTeacher(this.mode);
    } else if (this.mode.kind === 'monster') {
      this.renderMonster(this.mode);
    } else if (this.mode.kind === 'boss') {
      this.renderBoss(this.mode);
    } else {
      this.renderVictory();
    }
  }

  private renderPrologue(m: Extract<ModalMode, { kind: 'prologue' }>): void {
    const lang = getLang();
    const card = PROLOGUE_CARDS[m.step];
    this.panel.appendChild(
      this.buildHeader(
        lang === 'de' ? 'Kapitel 1 · Der Schattenwald' : 'Chapter 1 · The Shadow Woods',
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
          // Enchant collar on step 2!
          this.pacing.collarLevel = Math.max(1, this.pacing.collarLevel);
          this.callbacks.onCollarEnchanted(1);
          this.callbacks.onSoundSuccess();
        } else {
          this.callbacks.onSoundClick();
        }
        m.step += 1;
        this.render();
      });
    } else {
      nextBtn.textContent = lang === 'de' ? 'Los geht’s mit Lumia!' : "Let's go with Lumia!";
      nextBtn.addEventListener('click', () => {
        if (this.phase === 'prologue_woods') {
          this.phase = 'meet_ollie';
          this.pacing.collarLevel = Math.max(1, this.pacing.collarLevel);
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

  private renderTeacher(m: Extract<ModalMode, { kind: 'teacher' }>): void {
    const lang = getLang();
    const spell = CURRICULUM_SPELLS[m.spellIndex];
    this.panel.appendChild(
      this.buildHeader(`${pick(m.teacherName, lang)} · ${pick(m.teacherShop, lang)}`, true),
    );

    const body = document.createElement('div');
    body.className = 'grimoire-body';

    if (m.stage === 'menu') {
      const nextSpell = CURRICULUM_SPELLS[this.pacing.cursorIndex];
      const menuBox = document.createElement('div');
      menuBox.className = 'spell-stage-card';
      menuBox.innerHTML = `
        <p class="lesson-text">${
          lang === 'de'
            ? `Willkommen zurück, kleines Kätzchen und Lumia! Wollt ihr einen neuen Zauber lernen oder an meiner Übungspuppe trainieren?`
            : `Welcome back, little kitten and Lumia! Would you like to learn a new spell or practice on my Training Dummy?`
        }</p>
      `;

      const learnBtn = document.createElement('button');
      learnBtn.type = 'button';
      learnBtn.className = 'primary-btn';
      learnBtn.textContent =
        lang === 'de'
          ? `✨ Neuen Zauber lernen: ${pick(nextSpell.name, lang)} (Kl. ${nextSpell.grade} · ⚡${nextSpell.basePower})`
          : `✨ Learn Next Spell: ${pick(nextSpell.name, lang)} (Gr. ${nextSpell.grade} · ⚡${nextSpell.basePower})`;
      learnBtn.addEventListener('click', () => {
        m.spellIndex = this.pacing.cursorIndex;
        m.intensity = this.pacing.getIntensity(nextSpell.id);
        m.cardIndex = 0;
        m.stage = 'lesson';
        m.feedback = null;
        this.render();
      });
      menuBox.appendChild(learnBtn);

      // List learned spells so kitty can practice any of them on the dummy again!
      const learned = this.getLearnedSpellIndices();
      if (learned.length > 0) {
        const subTitle = document.createElement('div');
        subTitle.className = 'riddle-prompt';
        subTitle.textContent =
          lang === 'de'
            ? 'Oder übe einen gelernten Zauber an der Puppe:'
            : 'Or re-practice a learned spell on the Training Dummy:';
        menuBox.appendChild(subTitle);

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
        menuBox.appendChild(list);
      }

      body.appendChild(menuBox);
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
        <div class="spell-topic">${pick(spell.topic, lang)}</div>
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
          rating: 'declined',
          solveSeconds: 0,
          expectedSeconds: 10,
          retries: 0,
        });
        this.pacing.setIntensity(spell.id, dec.recommendedIntensity);
        m.intensity = dec.recommendedIntensity;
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
          this.callbacks.onSoundClick();
          this.pacing.recordTrial(m.spellIndex, {
            spellId: spell.id,
            rating: r.rating,
            solveSeconds: m.lastSolveSec,
            expectedSeconds: m.riddle?.expectedSeconds ?? 12,
            retries: m.retries,
          });
          this.refreshPhase();
          this.close();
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
          ? 'Juhu! Wir haben den Dornenschatten besiegt! Dein Zauber-Halsband leuchtet jetzt auf Level 2 — und dank deiner tollen Erklärungen habe ich Teil 1 meiner Feen-Mathemagie-Prüfung bestanden!'
          : 'Hooray! We defeated Bramble Shade! Your Magic Collar now glows at Level 2 — and thanks to your crystal-clear explanations, I aced Part 1 of my Fairy Mathmagic Test!'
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
      lang === 'de' ? 'Weiter erkunden & mehr Zauber lernen!' : 'Keep exploring & learning spells!';
    keepBtn.addEventListener('click', () => this.close());
    actions.appendChild(keepBtn);
    body.appendChild(actions);

    this.panel.appendChild(body);
  }
}
