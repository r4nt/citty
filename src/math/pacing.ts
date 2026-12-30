import type { BiText } from '../i18n/strings';
import {
  computeSkillGraphState,
  MASTERY_CLEAN_SOLVES_REQUIRED,
  SpellMasteryRecord,
} from './curriculum/graph';
import {
  findGlobalSpellIndex,
  getTrackForSpellId,
  SKILL_TRACKS,
  SkillTrackDef,
  SkillTrackId,
} from './curriculum/tracks';
import {
  computeRelativeBattlePower,
  computeScaledSpellPower,
  ScaledPowerOptions,
} from './scaling';
import type { IntensityLevel, MathBranch, SkullRating, SpellDef } from './types';
import type { CosmeticSlot } from './wardrobe';

export interface TrackProgress {
  /** Current recommended rung index (0 .. track.spellIds.length - 1) */
  rungIndex: number;
  /** Recommended intensity at that rung (-1 | 0 | 1 | 2) */
  intensity: IntensityLevel;
  /** Adaptive pace multiplier for this track (0.5 .. 2.5) */
  velocity: number;
  /** Completed trials in this track */
  trials: number;
  /** Highest mastered rung index (permanent RPG rank — never rubber-bands!) */
  bestRungIndex: number;
}

export interface TrackSpellSummary {
  track: SkillTrackDef;
  progress: TrackProgress;
  currentSpell: SpellDef;
  currentSpellIndex: number;
  battlePower: number;
}

export interface ReadyToLearnSpell {
  spell: SpellDef;
  spellIndex: number;
  isNew: boolean;
  cleanFastSolves: number;
  trackId: SkillTrackId | null;
  trackIcon: string;
  trackSpellName: BiText | null;
  trackRungLabel: string | null;
  unlockedByIds: string[];
}

export interface SolveMasteryOutcome {
  record: SpellMasteryRecord;
  justMastered: boolean;
  newlyUnlockedIds: string[];
  allLearnedMastered: boolean;
}

export interface TrialEvent {
  spellId: string;
  branch: MathBranch;
  basePower: number;
  /** Optional current intensity when solving or declining (enables smooth step-down within track!) */
  intensity?: IntensityLevel;
  rating: SkullRating | 'declined';
  solveSeconds: number;
  expectedSeconds: number;
  retries: number;
}

export interface PacingDecision {
  nextIndex: number;
  recommendedIntensity: IntensityLevel;
  reason: BiText;
}

export interface SpellChoiceOffer {
  spellIndex: number;
  spell: SpellDef;
  tierLabel: BiText;
  tierKind: 'gentle' | 'match' | 'bold' | 'arcane';
}

export interface SavedPacingState {
  cursorIndex: number;
  stepVelocity: number;
  targetPower: number;
  minGrade?: number;
  maxGrade?: number;
  /** When false (default), Battle spells follow Skill Tree progression; when true, any spell in Grade Range is selectable. */
  unlockAllMode?: boolean;
  learnedSpellIds: string[];
  spellRatings: Record<string, SkullRating>;
  spellMastery?: Record<string, SpellMasteryRecord>;
  spellIntensities: Record<string, IntensityLevel>;
  branchVelocity: Record<string, number>;
  trackProgress?: Partial<Record<SkillTrackId, TrackProgress>>;
  starlightSparks: number;
  collarLevel: number;
  unlockedHats: string[];
  equippedHat: string | null;
  unlockedCosmetics?: string[];
  equippedOutfit?: string | null;
  equippedShoes?: string | null;
  equippedFace?: string | null;
}

const STORAGE_KEY = 'citty_pacing_v2';

export class AdaptivePacingEngine {
  cursorIndex = 0;
  stepVelocity = 1.0;
  /** Tracks the player's current comfortable target Spell Power so offers adapt seamlessly! */
  targetPower = 4;
  /** Inclusive lower & upper grade bounds (1..7) restricting which spells can appear! */
  minGrade = 1;
  maxGrade = 7;
  /** False (default) = RPG Tree Progression Mode (battles only use unlocked/learned spells); True = Free-Pick Mode. */
  unlockAllMode = false;
  readonly learnedSpellIds = new Set<string>();
  readonly spellRatings = new Map<string, SkullRating>();
  readonly spellMastery = new Map<string, SpellMasteryRecord>();
  readonly spellIntensities = new Map<string, IntensityLevel>();
  readonly branchVelocity = new Map<MathBranch, number>();
  readonly trackProgress = new Map<SkillTrackId, TrackProgress>();
  readonly unlockedHats = new Set<string>();
  readonly unlockedCosmetics = new Set<string>(['classic']);
  equippedHat: string | null = null;
  equippedOutfit: string | null = null;
  equippedShoes: string | null = null;
  equippedFace: string | null = 'classic';
  starlightSparks = 0;
  collarLevel = 1;
  lastReason: BiText = {
    de: 'Wähle jederzeit aus 4 verschiedenen Schwierigkeitsstufen — das Spiel passt sich deiner Zauberkraft an!',
    en: 'Pick from 4 very different difficulty levels each time — the game adapts to your Spell Power!',
  };

  constructor(private readonly totalSpells: number) {
    this.load();
  }

  save(): void {
    try {
      const data: SavedPacingState = {
        cursorIndex: this.cursorIndex,
        stepVelocity: this.stepVelocity,
        targetPower: this.targetPower,
        minGrade: this.minGrade,
        maxGrade: this.maxGrade,
        unlockAllMode: this.unlockAllMode,
        learnedSpellIds: [...this.learnedSpellIds],
        spellRatings: Object.fromEntries(this.spellRatings),
        spellMastery: Object.fromEntries(this.spellMastery),
        spellIntensities: Object.fromEntries(this.spellIntensities),
        branchVelocity: Object.fromEntries(this.branchVelocity),
        trackProgress: Object.fromEntries(this.trackProgress),
        starlightSparks: this.starlightSparks,
        collarLevel: this.collarLevel,
        unlockedHats: [...this.unlockedHats],
        equippedHat: this.equippedHat,
        unlockedCosmetics: [...this.unlockedCosmetics],
        equippedOutfit: this.equippedOutfit,
        equippedShoes: this.equippedShoes,
        equippedFace: this.equippedFace,
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch {
      // Ignore storage quota errors
    }
  }

  load(): void {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const data = JSON.parse(raw) as Partial<SavedPacingState>;
      if (typeof data.cursorIndex === 'number') {
        this.cursorIndex = Math.max(0, Math.min(this.totalSpells - 1, data.cursorIndex));
      }
      if (typeof data.stepVelocity === 'number') this.stepVelocity = data.stepVelocity;
      if (typeof data.targetPower === 'number') this.targetPower = data.targetPower;
      if (typeof data.minGrade === 'number' || typeof data.maxGrade === 'number') {
        const lo = Math.max(1, Math.min(7, Math.round(data.minGrade ?? 1)));
        const hi = Math.max(lo, Math.min(7, Math.round(data.maxGrade ?? 7)));
        this.minGrade = lo;
        this.maxGrade = hi;
      }
      if (typeof data.unlockAllMode === 'boolean') {
        this.unlockAllMode = data.unlockAllMode;
      }
      if (Array.isArray(data.learnedSpellIds)) {
        this.learnedSpellIds.clear();
        for (const id of data.learnedSpellIds) this.learnedSpellIds.add(id);
      }
      if (data.spellRatings) {
        this.spellRatings.clear();
        for (const [k, v] of Object.entries(data.spellRatings)) this.spellRatings.set(k, v);
      }
      if (data.spellMastery) {
        this.spellMastery.clear();
        for (const [k, v] of Object.entries(data.spellMastery)) {
          if (v && typeof v.cleanFastSolves === 'number') {
            this.spellMastery.set(k, {
              cleanFastSolves: Math.max(0, Math.round(v.cleanFastSolves)),
              totalSolves: Math.max(0, Math.round(v.totalSolves ?? v.cleanFastSolves)),
            });
          }
        }
      }
      if (data.spellIntensities) {
        this.spellIntensities.clear();
        for (const [k, v] of Object.entries(data.spellIntensities))
          this.spellIntensities.set(k, v);
      }
      if (data.branchVelocity) {
        this.branchVelocity.clear();
        for (const [k, v] of Object.entries(data.branchVelocity)) {
          this.branchVelocity.set(k as MathBranch, v);
        }
      }
      if (data.trackProgress) {
        this.trackProgress.clear();
        for (const [k, v] of Object.entries(data.trackProgress)) {
          if (v) this.trackProgress.set(k as SkillTrackId, { ...v });
        }
      }
      if (typeof data.starlightSparks === 'number') this.starlightSparks = data.starlightSparks;
      if (typeof data.collarLevel === 'number') this.collarLevel = data.collarLevel;
      if (Array.isArray(data.unlockedHats)) {
        this.unlockedHats.clear();
        for (const h of data.unlockedHats) {
          this.unlockedHats.add(h);
          this.unlockedCosmetics.add(h);
        }
      }
      if (Array.isArray(data.unlockedCosmetics)) {
        for (const c of data.unlockedCosmetics) this.unlockedCosmetics.add(c);
      }
      this.unlockedCosmetics.add('classic');
      if (typeof data.equippedHat === 'string' || data.equippedHat === null) {
        this.equippedHat = data.equippedHat ?? null;
      }
      if (typeof data.equippedOutfit === 'string' || data.equippedOutfit === null) {
        this.equippedOutfit = data.equippedOutfit ?? null;
      }
      if (typeof data.equippedShoes === 'string' || data.equippedShoes === null) {
        this.equippedShoes = data.equippedShoes ?? null;
      }
      if (typeof data.equippedFace === 'string' || data.equippedFace === null) {
        this.equippedFace = data.equippedFace ?? 'classic';
      }
    } catch {
      // Ignore corrupt storage
    }
  }

  reset(preserveGradeRange = false): void {
    this.cursorIndex = 0;
    this.stepVelocity = 1.0;
    this.targetPower = 4;
    if (!preserveGradeRange) {
      this.minGrade = 1;
      this.maxGrade = 7;
    }
    this.unlockAllMode = false;
    this.learnedSpellIds.clear();
    this.spellRatings.clear();
    this.spellMastery.clear();
    this.spellIntensities.clear();
    this.branchVelocity.clear();
    this.trackProgress.clear();
    this.unlockedHats.clear();
    this.unlockedCosmetics.clear();
    this.unlockedCosmetics.add('classic');
    this.equippedHat = null;
    this.equippedOutfit = null;
    this.equippedShoes = null;
    this.equippedFace = 'classic';
    this.starlightSparks = 0;
    this.collarLevel = 1;
    this.lastReason = {
      de: 'Pfad zurückgesetzt — wähle frei zwischen leichten und starken Zaubern!',
      en: 'Path restarted — choose freely between gentle and powerful spells!',
    };
    this.save();
  }

  /** Returns the mastery record for a spell (clean fast hint-free solves & total solves). */
  getSpellMastery(spellId: string): SpellMasteryRecord {
    return this.spellMastery.get(spellId) ?? { cleanFastSolves: 0, totalSolves: 0 };
  }

  /** True when the player has earned direct mastery (>= 3 clean, fast, hint-free solves). */
  isSpellMastered(spellId: string): boolean {
    const rec = this.spellMastery.get(spellId);
    return Boolean(
      rec && rec.cleanFastSolves >= MASTERY_CLEAN_SOLVES_REQUIRED && this.spellRatings.get(spellId) !== 2,
    );
  }

  /**
   * Option 1C Mastery-Based Intensity:
   * - 0/3 or 1/3 clean solves ->  0 (Standard, exact basePower)
   * - 2/3+ clean solves       -> +1 (Charged, scales up as you approach Mastery)
   * Overcharge in Battle bumps +1 tier (0 -> +1, +1 -> +2) strictly within this spell!
   * (-1 Calm warm-up is always available 1-tap if a student misses once.)
   */
  getMasteryIntensity(spellId: string, overcharged = false): IntensityLevel {
    const clean = this.getSpellMastery(spellId).cleanFastSolves;
    const base = clean >= 2 ? 1 : 0;
    const target = overcharged ? Math.min(2, base + 1) : base;
    return target as IntensityLevel;
  }

  /**
   * Grants instant Mastery (3/3) when a student aces a 3-in-a-row "Challenge to Skip Ahead"
   * on a locked Skill Tree node — cascading `trains` gold and returning newly unlocked downstream spells!
   */
  grantChallengeMastery(spellId: string, allSpells: readonly SpellDef[]): SolveMasteryOutcome {
    const visible = allSpells.filter((s) => this.isSpellInGradeRange(s));
    const beforeGraph = computeSkillGraphState(
      visible,
      this.learnedSpellIds,
      this.spellRatings,
      this.spellMastery,
    );
    const wasMastered = this.isSpellMastered(spellId);

    this.learnedSpellIds.add(spellId);
    if (this.spellRatings.get(spellId) === 2) {
      this.spellRatings.set(spellId, 0);
    }
    const prev = this.getSpellMastery(spellId);
    const next: SpellMasteryRecord = {
      cleanFastSolves: Math.max(prev.cleanFastSolves, MASTERY_CLEAN_SOLVES_REQUIRED),
      totalSolves: prev.totalSolves + MASTERY_CLEAN_SOLVES_REQUIRED,
    };
    this.spellMastery.set(spellId, next);
    this.save();

    const afterGraph = computeSkillGraphState(
      visible,
      this.learnedSpellIds,
      this.spellRatings,
      this.spellMastery,
    );
    const newlyUnlockedIds: string[] = [];
    for (const s of visible) {
      if (
        beforeGraph.rpgTierById.get(s.id) === 'locked' &&
        afterGraph.rpgTierById.get(s.id) === 'practicing'
      ) {
        newlyUnlockedIds.push(s.id);
      }
    }
    return {
      record: next,
      justMastered: !wasMastered,
      newlyUnlockedIds,
      allLearnedMastered: this.areAllLearnedSpellsMastered(allSpells),
    };
  }

  setUnlockAllMode(on: boolean): void {
    this.unlockAllMode = on;
    this.save();
  }

  /**
   * Records a correctly solved exercise (from Dummy Practice, Monster Battle, Boss, or Code Lock).
   * Counts toward Skill Tree Mastery (`cleanFastSolves`) ONLY when solved on the first try,
   * without hints, and relatively fast (`solveSeconds <= expectedSeconds * 1.25`).
   */
  recordExerciseSolve(
    spellId: string,
    opts: {
      solveSeconds: number;
      expectedSeconds: number;
      retries: number;
      usedHint: boolean;
    },
    allSpells?: readonly SpellDef[],
  ): SolveMasteryOutcome {
    const visibleBefore = allSpells ? allSpells.filter((s) => this.isSpellInGradeRange(s)) : null;
    const beforeGraph = visibleBefore
      ? computeSkillGraphState(visibleBefore, this.learnedSpellIds, this.spellRatings, this.spellMastery)
      : null;
    const wasMastered = this.isSpellMastered(spellId);

    this.learnedSpellIds.add(spellId);
    const prev = this.getSpellMastery(spellId);
    const isCleanFast =
      opts.retries === 0 &&
      !opts.usedHint &&
      opts.solveSeconds <= Math.max(8, opts.expectedSeconds * 1.25);
    const next: SpellMasteryRecord = {
      cleanFastSolves: prev.cleanFastSolves + (isCleanFast ? 1 : 0),
      totalSolves: prev.totalSolves + 1,
    };
    this.spellMastery.set(spellId, next);
    this.save();

    const justMastered = !wasMastered && this.isSpellMastered(spellId);
    const newlyUnlockedIds: string[] = [];
    if (justMastered && visibleBefore && beforeGraph) {
      const afterGraph = computeSkillGraphState(
        visibleBefore,
        this.learnedSpellIds,
        this.spellRatings,
        this.spellMastery,
      );
      for (const s of visibleBefore) {
        if (
          beforeGraph.rpgTierById.get(s.id) === 'locked' &&
          afterGraph.rpgTierById.get(s.id) === 'practicing'
        ) {
          newlyUnlockedIds.push(s.id);
        }
      }
    }
    const allLearnedMastered = allSpells ? this.areAllLearnedSpellsMastered(allSpells) : false;
    return { record: next, justMastered, newlyUnlockedIds, allLearnedMastered };
  }

  /**
   * Returns all in-range spells whose Skill Tree prerequisites are 100% fulfilled (Mastered)
   * and that aren't mastered yet — brand-new unlearned spells first!
   */
  getReadyToLearnSpells(allSpells: readonly SpellDef[]): ReadyToLearnSpell[] {
    const visible = allSpells.filter((s) => this.isSpellInGradeRange(s));
    const graph = computeSkillGraphState(
      visible,
      this.learnedSpellIds,
      this.spellRatings,
      this.spellMastery,
    );
    const visibleById = new Map(visible.map((s) => [s.id, s]));
    const out: ReadyToLearnSpell[] = [];

    for (const s of visible) {
      if (graph.coveredIds.has(s.id)) continue;
      const reqs = s.requires ?? [];
      const reqsFulfilled = reqs.every((r) => !visibleById.has(r) || graph.coveredIds.has(r));
      if (!reqsFulfilled) continue;
      const idx = findGlobalSpellIndex(allSpells, s.id);
      if (idx < 0) continue;
      const tInfo = getTrackForSpellId(s.id);
      const rec = this.getSpellMastery(s.id);
      out.push({
        spell: s,
        spellIndex: idx,
        isNew: !this.learnedSpellIds.has(s.id) && rec.totalSolves === 0,
        cleanFastSolves: rec.cleanFastSolves,
        trackId: tInfo?.track.id ?? null,
        trackIcon: tInfo?.track.icon ?? '✨',
        trackSpellName: tInfo?.track.spellName ?? null,
        trackRungLabel: tInfo ? `${tInfo.rungIndex + 1}/${tInfo.track.spellIds.length}` : null,
        unlockedByIds: reqs.filter((r) => visibleById.has(r)),
      });
    }

    // Show newly freed-up unlearned spells first, then by grade & power!
    out.sort((a, b) => {
      if (a.isNew !== b.isNew) return a.isNew ? -1 : 1;
      if (a.spell.grade !== b.spell.grade) return a.spell.grade - b.spell.grade;
      return a.spell.basePower - b.spell.basePower;
    });
    return out;
  }

  /** True when the player has learned at least one spell in range and EVERY learned in-range spell is Mastered! */
  areAllLearnedSpellsMastered(allSpells: readonly SpellDef[]): boolean {
    const visible = allSpells.filter((s) => this.isSpellInGradeRange(s));
    const learnedVisible = visible.filter((s) => this.learnedSpellIds.has(s.id));
    if (learnedVisible.length === 0) return false;
    const graph = computeSkillGraphState(
      visible,
      this.learnedSpellIds,
      this.spellRatings,
      this.spellMastery,
    );
    return learnedVisible.every((s) => graph.coveredIds.has(s.id));
  }

  /**
   * Returns the recommended default intensity for `spellId`:
   * uses the track's persisted adaptive default ONLY when `spellId` is that track's
   * current default rung, otherwise defaults cleanly to `0` (Standard).
   */
  getIntensity(spellId: string): IntensityLevel {
    const info = getTrackForSpellId(spellId);
    if (info) {
      const prog = this.getTrackProgress(info.track.id);
      if (prog.rungIndex === info.rungIndex) return prog.intensity;
      return 0;
    }
    return this.spellIntensities.get(spellId) ?? 0;
  }

  /** Returns the child's independent adaptive skill estimate for a given Skill Track. */
  getTrackProgress(trackId: SkillTrackId): TrackProgress {
    const existing = this.trackProgress.get(trackId);
    if (existing) return existing;
    return {
      rungIndex: 0,
      intensity: 0,
      velocity: 1.0,
      trials: 0,
      bestRungIndex: 0,
    };
  }

  /**
   * Computes the Relative Sweet-Spot Battle Power (3..9, +2 for Story Puzzles, −2 for Direct Algebra shortcut)
   * for casting `spellId` at `intensity`, normalized against the child's personal skill estimate in THAT track!
   */
  getRelativeBattlePower(
    spellId: string,
    intensity: IntensityLevel,
    isStoryPuzzle = false,
    isDirectEquation = false,
  ): number {
    const info = getTrackForSpellId(spellId);
    if (!info) return Math.max(1, 5 + (isStoryPuzzle ? 2 : 0) - (isDirectEquation ? 2 : 0));
    const prog = this.getTrackProgress(info.track.id);
    return computeRelativeBattlePower(spellId, intensity, prog, isStoryPuzzle, isDirectEquation);
  }

  /**
   * Computes true RPG-scaling Spell Power (Grade 1: ⚡ 3..10 → Grade 7: ⚡ 62..148+),
   * factoring in Story Puzzle (+30%), Algebra Direct shortcut (−30%), and monster Immunity/Weakness!
   */
  getScaledSpellPower(
    spell: Pick<SpellDef, 'basePower'>,
    intensity: IntensityLevel,
    opts?: ScaledPowerOptions,
  ): number {
    return computeScaledSpellPower(spell.basePower, intensity, opts);
  }

  /** Map of current standard spell power per Skill Track (used for themed monster & boss HP scaling). */
  getTrackPowerMap(allSpells: readonly SpellDef[]): Map<SkillTrackId, number> {
    const map = new Map<SkillTrackId, number>();
    for (const s of this.getTrackSummaries(allSpells)) {
      map.set(s.track.id, s.battlePower);
    }
    return map;
  }

  /** Powers of tracks the player has actually learned or progressed in (for diverse Boss HP scaling). */
  getLearnedTrackPowers(allSpells: readonly SpellDef[]): number[] {
    const summaries = this.getTrackSummaries(allSpells);
    const active: number[] = [];
    for (const s of summaries) {
      const hasLearnedInTrack = s.track.spellIds.some((id) => this.learnedSpellIds.has(id));
      if (hasLearnedInTrack || s.progress.trials > 0 || s.progress.rungIndex > 0) {
        active.push(s.battlePower);
      }
    }
    if (active.length === 0) {
      // Fallback: starter tracks so bosses never start at 0
      return [3, 4];
    }
    return active.sort((a, b) => b - a);
  }

  /**
   * Tracks suitable for Boss 💥 Weakness rotation:
   * prefers tracks the player has learned or whose entry spell is within comfortable reach!
   */
  getBossEligibleTracks(allSpells: readonly SpellDef[]): SkillTrackId[] {
    const summaries = this.getBattleTrackSummaries(allSpells);
    const learnedPowers = this.getLearnedTrackPowers(allSpells);
    const maxLearned = learnedPowers[0] ?? 5;
    const cap = Math.max(16, Math.round(maxLearned * 1.25));
    const eligible = summaries
      .filter((s) => {
        const hasLearned = s.track.spellIds.some((id) => this.learnedSpellIds.has(id));
        return hasLearned || s.progress.trials > 0 || s.currentSpell.basePower <= cap;
      })
      .map((s) => s.track.id);
    return eligible.length > 0 ? eligible : summaries.map((s) => s.track.id);
  }

  isSpellInGradeRange(spell: Pick<SpellDef, 'grade'>): boolean {
    return spell.grade >= this.minGrade && spell.grade <= this.maxGrade;
  }

  getAllowedSpellIds(allSpells: readonly SpellDef[]): Set<string> {
    const out = new Set<string>();
    for (const s of allSpells) {
      if (this.isSpellInGradeRange(s)) out.add(s.id);
    }
    return out;
  }

  setGradeRange(minGrade: number, maxGrade: number, allSpells?: readonly SpellDef[]): void {
    const lo = Math.max(1, Math.min(7, Math.round(minGrade)));
    const hi = Math.max(lo, Math.min(7, Math.round(maxGrade)));
    this.minGrade = lo;
    this.maxGrade = hi;

    if (allSpells && allSpells.length > 0) {
      const inRange = allSpells
        .map((spell, idx) => ({ spell, idx }))
        .filter(({ spell }) => this.isSpellInGradeRange(spell));
      if (inRange.length > 0) {
        const curSpell = allSpells[this.cursorIndex];
        if (!curSpell || !this.isSpellInGradeRange(curSpell)) {
          this.cursorIndex = inRange[0].idx;
        }
        const minP = Math.min(...inRange.map((x) => x.spell.basePower));
        const maxP = Math.max(...inRange.map((x) => x.spell.basePower));
        this.targetPower = Math.max(minP, Math.min(maxP, this.targetPower));
      }
    }
    this.save();
  }

  /** Returns all Skill-Ladder Tracks that have at least 1 spell inside `[minGrade, maxGrade]`. */
  getTrackSummaries(allSpells: readonly SpellDef[]): TrackSpellSummary[] {
    const allowedIds = this.getAllowedSpellIds(allSpells);
    const out: TrackSpellSummary[] = [];
    for (const track of SKILL_TRACKS) {
      const allowedTrackIds = track.spellIds.filter((id) => allowedIds.has(id));
      if (allowedTrackIds.length === 0) continue;
      const prog = this.getTrackProgress(track.id);
      const clampedRung = Math.max(0, Math.min(track.spellIds.length - 1, prog.rungIndex));
      let targetId = track.spellIds[clampedRung];
      if (!allowedIds.has(targetId)) {
        // Clamp to the nearest allowed rung inside this track!
        let bestId = allowedTrackIds[0];
        let bestDist = Infinity;
        for (const candId of allowedTrackIds) {
          const r = track.spellIds.indexOf(candId);
          const d = Math.abs(r - clampedRung);
          if (d < bestDist) {
            bestDist = d;
            bestId = candId;
          }
        }
        targetId = bestId;
      }
      const idx = findGlobalSpellIndex(allSpells, targetId);
      if (idx < 0) continue;
      const spell = allSpells[idx];
      const effRungIndex = allowedTrackIds.indexOf(targetId);
      out.push({
        track: { ...track, spellIds: allowedTrackIds },
        progress: {
          ...prog,
          rungIndex: Math.max(0, effRungIndex),
          bestRungIndex: Math.min(allowedTrackIds.length - 1, prog.bestRungIndex),
        },
        currentSpell: spell,
        currentSpellIndex: idx,
        battlePower: computeScaledSpellPower(spell.basePower, prog.intensity),
      });
    }
    return out;
  }

  /**
   * Returns Skill-Ladder Tracks usable in Battles:
   * - In Free-Pick Mode (`unlockAllMode === true`): all tracks in `[minGrade, maxGrade]`.
   * - In RPG Tree Progression Mode (`unlockAllMode === false`, default): ONLY tracks with at least
   *   one learned, mastered, or currently freed-up (`practicing`) spell in the Skill Tree — never
   *   locked Grade 6/7 tracks like Fraction Prism before you unlock or learn them!
   */
  getBattleTrackSummaries(allSpells: readonly SpellDef[]): TrackSpellSummary[] {
    const all = this.getTrackSummaries(allSpells);
    if (this.unlockAllMode) return all;

    const visible = allSpells.filter((s) => this.isSpellInGradeRange(s));
    const graph = computeSkillGraphState(
      visible,
      this.learnedSpellIds,
      this.spellRatings,
      this.spellMastery,
    );

    const out: TrackSpellSummary[] = [];
    for (const summary of all) {
      const unlockedInTrack = summary.track.spellIds.filter((id) => {
        const tier = graph.rpgTierById.get(id);
        return tier === 'mastered' || tier === 'practicing' || this.learnedSpellIds.has(id);
      });
      if (unlockedInTrack.length === 0) continue;

      // Prefer the track's current rung if it is unlocked; otherwise pick the highest learned/practicing rung!
      let chosenId = unlockedInTrack.includes(summary.currentSpell.id)
        ? summary.currentSpell.id
        : unlockedInTrack[unlockedInTrack.length - 1];

      // If the player explicitly learned an unmastered spell in this track, keep it handy for mastery!
      const learnedUnmastered = unlockedInTrack.filter(
        (id) => this.learnedSpellIds.has(id) && !graph.coveredIds.has(id),
      );
      if (!unlockedInTrack.includes(summary.currentSpell.id) && learnedUnmastered.length > 0) {
        chosenId = learnedUnmastered[learnedUnmastered.length - 1];
      }

      const idx = findGlobalSpellIndex(allSpells, chosenId);
      if (idx < 0) continue;
      const spell = allSpells[idx];
      const effRung = summary.track.spellIds.indexOf(chosenId);
      out.push({
        ...summary,
        progress: {
          ...summary.progress,
          rungIndex: Math.max(0, effRung),
        },
        currentSpell: spell,
        currentSpellIndex: idx,
        battlePower: computeScaledSpellPower(spell.basePower, summary.progress.intensity),
      });
    }
    return out.length > 0 ? out : all.slice(0, 1);
  }

  addSparks(amount: number): void {
    this.starlightSparks = Math.max(0, this.starlightSparks + amount);
    this.save();
  }

  unlockHat(hatId: string, cost: number): boolean {
    return this.unlockCosmetic('hat', hatId, cost);
  }

  equipHat(hatId: string | null): void {
    this.equipCosmetic('hat', hatId);
  }

  getEquipped(slot: CosmeticSlot): string | null {
    if (slot === 'hat') return this.equippedHat;
    if (slot === 'outfit') return this.equippedOutfit;
    if (slot === 'shoes') return this.equippedShoes;
    return this.equippedFace;
  }

  getAppearance(): {
    hat: string | null;
    outfit: string | null;
    shoes: string | null;
    face: string | null;
  } {
    return {
      hat: this.equippedHat,
      outfit: this.equippedOutfit,
      shoes: this.equippedShoes,
      face: this.equippedFace,
    };
  }

  unlockCosmetic(slot: CosmeticSlot, itemId: string, cost: number): boolean {
    if (cost <= 0 || this.unlockedCosmetics.has(itemId)) {
      this.unlockedCosmetics.add(itemId);
      if (slot === 'hat') this.unlockedHats.add(itemId);
      this.equipCosmetic(slot, itemId);
      return true;
    }
    if (this.starlightSparks < cost) return false;
    this.starlightSparks -= cost;
    this.unlockedCosmetics.add(itemId);
    if (slot === 'hat') this.unlockedHats.add(itemId);
    this.equipCosmetic(slot, itemId);
    return true;
  }

  equipCosmetic(slot: CosmeticSlot, itemId: string | null): void {
    if (slot === 'hat') this.equippedHat = itemId;
    else if (slot === 'outfit') this.equippedOutfit = itemId;
    else if (slot === 'shoes') this.equippedShoes = itemId;
    else this.equippedFace = itemId ?? 'classic';
    this.save();
  }

  /**
   * Skill-Graph-aware 4-Card Spell Picker:
   * - Excludes both explicitly learned AND implicitly trained (`trains` DAG) spells
   *   so mastering big division or algebra skips redundant basic drills automatically!
   * - Mixes orthogonal branches (e.g. fractions vs. decimals vs. geometry vs. units)
   *   across 4 very different difficulty/power tiers!
   */
  getSpellChoices(
    allSpells: readonly SpellDef[],
    preferredBranch?: MathBranch,
    excludeIds?: ReadonlySet<string>,
  ): SpellChoiceOffer[] {
    const graph = computeSkillGraphState(allSpells, this.learnedSpellIds, this.spellRatings);

    // Primary pool: truly uncovered spells inside [minGrade, maxGrade] (neither explicitly learned nor implicitly trained!)
    let candidates = allSpells
      .map((spell, spellIndex) => ({
        spell,
        spellIndex,
        status: graph.statusById.get(spell.id) ?? 'frontier',
      }))
      .filter(({ spell }) => this.isSpellInGradeRange(spell) && !graph.coveredIds.has(spell.id));

    // Fallback if every spell in range is covered directly or implicitly: show unlearned spells in range
    if (candidates.length === 0) {
      candidates = allSpells
        .map((spell, spellIndex) => ({
          spell,
          spellIndex,
          status: graph.statusById.get(spell.id) ?? 'frontier',
        }))
        .filter(({ spell }) => this.isSpellInGradeRange(spell) && !this.learnedSpellIds.has(spell.id));
    }

    if (candidates.length === 0) return [];

    // Respect "🔄 Different Spells" exclusions when enough fresh candidates remain
    if (excludeIds && excludeIds.size > 0) {
      const fresh = candidates.filter(({ spell }) => !excludeIds.has(spell.id));
      if (fresh.length > 0) {
        candidates = fresh;
      }
    }

    const sorted = [...candidates].sort((a, b) => a.spell.basePower - b.spell.basePower);
    const minP = sorted[0].spell.basePower;
    const maxP = sorted[sorted.length - 1].spell.basePower;
    const used = new Set<number>();
    const usedBranches = new Set<MathBranch>();
    const usedTracks = new Set<string>();

    const pickBest = (
      goalPower: number,
      opts: { preferFrontier?: boolean; preferLogicOrFrac?: boolean; preferBranch?: MathBranch; diversify?: boolean } = {},
    ): { spell: SpellDef; spellIndex: number } | null => {
      let best: { spell: SpellDef; spellIndex: number } | null = null;
      let bestScore = Infinity;
      for (const item of sorted) {
        if (used.has(item.spellIndex)) continue;
        const trackId = getTrackForSpellId(item.spell.id)?.track.id ?? item.spell.branch;
        let score = Math.abs(item.spell.basePower - goalPower) + 0.5;
        if (opts.preferBranch && item.spell.branch === opts.preferBranch) score *= 0.65;
        if (opts.preferFrontier && item.status === 'frontier') score *= 0.72;
        if (
          opts.preferLogicOrFrac &&
          (item.spell.branch === 'logic' || item.spell.branch === 'fractions')
        ) {
          score *= 0.75;
        }
        if (opts.diversify && usedTracks.has(trackId)) {
          score *= 1.85;
        } else if (opts.diversify && usedBranches.has(item.spell.branch)) {
          score *= 1.35;
        }
        if (score < bestScore) {
          bestScore = score;
          best = item;
        }
      }
      if (best) {
        used.add(best.spellIndex);
        usedBranches.add(best.spell.branch);
        const tid = getTrackForSpellId(best.spell.id)?.track.id ?? best.spell.branch;
        usedTracks.add(tid);
      }
      return best;
    };

    const p = this.targetPower;
    const clampGoal = (v: number) => Math.max(minP, Math.min(maxP, Math.round(v)));
    const offers: SpellChoiceOffer[] = [];

    // 1. Gentle / Orthogonal Foundation (~0.55x targetPower, frontier-friendly!)
    const gentleGoal =
      p >= maxP * 0.75 ? clampGoal(minP + (maxP - minP) * 0.15) : clampGoal(Math.max(3, p * 0.55));
    const gentle = pickBest(gentleGoal, {
      preferFrontier: true,
      preferBranch: preferredBranch,
    });
    if (gentle) {
      offers.push({
        ...gentle,
        tierKind: 'gentle',
        tierLabel: { de: 'Sanft · Grundlage', en: 'Gentle · Foundation' },
      });
    }

    // 2. Steady Frontier Match (~1.15x targetPower, orthogonal track!)
    const matchGoal =
      p >= maxP * 0.75 ? clampGoal(minP + (maxP - minP) * 0.45) : clampGoal(Math.max(4, p * 1.15));
    const match = pickBest(matchGoal, {
      preferFrontier: true,
      preferBranch: preferredBranch,
      diversify: true,
    });
    if (match) {
      offers.push({
        ...match,
        tierKind: 'match',
        tierLabel: { de: 'Passend · Nächster Schritt', en: 'Steady · Next Step' },
      });
    }

    // 3. Bold Leap (~2.1x targetPower, favoring orthogonal logic/fractions!)
    const boldGoal =
      p >= maxP * 0.75 ? clampGoal(minP + (maxP - minP) * 0.75) : clampGoal(Math.max(12, p * 2.1));
    const bold = pickBest(boldGoal, {
      preferLogicOrFrac: true,
      diversify: true,
    });
    if (bold) {
      offers.push({
        ...bold,
        tierKind: 'bold',
        tierLabel: { de: 'Mutig · Großer Sprung', en: 'Bold · Big Leap' },
      });
    }

    // 4. Master Challenge (~3.8x targetPower, high-power logic/fractions/geometry!)
    const arcaneGoal =
      p >= maxP * 0.75 ? maxP : clampGoal(Math.max(32, p * 3.8));
    const arcane = pickBest(arcaneGoal, {
      preferLogicOrFrac: true,
      diversify: true,
    });
    if (arcane) {
      offers.push({
        ...arcane,
        tierKind: 'arcane',
        tierLabel: { de: 'Meister-Zauber · Hohe Kraft!', en: 'Master Spell · High Power!' },
      });
    }

    offers.sort((a, b) => a.spell.basePower - b.spell.basePower);
    return offers;
  }

  recordTrial(
    currentIndex: number,
    ev: TrialEvent,
    allSpells?: readonly SpellDef[],
  ): PacingDecision {
    const fast = ev.solveSeconds <= ev.expectedSeconds * 0.75 && ev.retries === 0;
    const curBranchVel = this.branchVelocity.get(ev.branch) ?? 1.0;
    const trackInfo = getTrackForSpellId(ev.spellId);
    const curIntensity: IntensityLevel = ev.intensity ?? this.getIntensity(ev.spellId);

    let delta = 1;
    let recIntensity: IntensityLevel = 0;
    let trackNextSpellId: string | null = null;
    let reason: BiText;

    if (ev.rating === 'declined') {
      this.stepVelocity = Math.max(0.45, this.stepVelocity * 0.6);
      this.branchVelocity.set(ev.branch, Math.max(0.45, curBranchVel * 0.55));
      this.targetPower = Math.max(3, Math.round(this.targetPower * 0.8));
      delta = 0;

      if (trackInfo) {
        const prev = this.getTrackProgress(trackInfo.track.id);
        const nextVel = Math.max(0.5, prev.velocity * 0.65);
        if (curIntensity > -1) {
          // Step down intensity first (e.g. Standard 0 -> Calm -1) on this same rung!
          recIntensity = (curIntensity - 1) as IntensityLevel;
          trackNextSpellId = ev.spellId;
          this.trackProgress.set(trackInfo.track.id, {
            ...prev,
            rungIndex: trackInfo.rungIndex,
            intensity: recIntensity,
            velocity: nextVel,
          });
          this.spellIntensities.set(ev.spellId, recIntensity);
          reason = {
            de: `Kein Problem! In „${trackInfo.track.name.de}“ schalten wir eine Stufe sanfter — probier erst diese leichtere Version!`,
            en: `No problem! Stepping down gently inside “${trackInfo.track.name.en}” — try this calmer version first!`,
          };
        } else if (trackInfo.rungIndex > 0) {
          // Already at Calm (-1): step back to the next easier spell IN THIS EXACT TRACK!
          const easierRung = trackInfo.rungIndex - 1;
          trackNextSpellId = trackInfo.track.spellIds[easierRung];
          recIntensity = 0;
          this.trackProgress.set(trackInfo.track.id, {
            ...prev,
            rungIndex: easierRung,
            intensity: recIntensity,
            velocity: nextVel,
          });
          this.spellIntensities.set(trackNextSpellId, recIntensity);
          reason = {
            de: `Kein Problem! Wir gehen in „${trackInfo.track.name.de}“ eine Stufe zurück auf die leichtere Vorstufe!`,
            en: `No problem! Stepping back one rung inside “${trackInfo.track.name.en}” to the easier version!`,
          };
        } else {
          recIntensity = -1;
          trackNextSpellId = ev.spellId;
          this.trackProgress.set(trackInfo.track.id, {
            ...prev,
            rungIndex: 0,
            intensity: -1,
            velocity: nextVel,
          });
          reason = {
            de: `Wir bleiben ganz entspannt am Start von „${trackInfo.track.name.de}“ (Sanft −1)!`,
            en: `Staying relaxed right at the start of “${trackInfo.track.name.en}” (Calm −1)!`,
          };
        }
      } else {
        recIntensity = -1;
        reason = {
          de: 'Kein Problem! Wir schalten einen Gang runter — wähle einfach einen sanfteren Zauber oder probier (-1) Sanft.',
          en: 'No rush! Slowing down — pick a gentler spell or try (-1) Calm intensity.',
        };
      }
    } else {
      this.learnedSpellIds.add(ev.spellId);
      this.spellRatings.set(ev.spellId, ev.rating);

      // Update per-track independent skill estimate!
      if (trackInfo) {
        const prev = this.getTrackProgress(trackInfo.track.id);
        const maxRung = trackInfo.track.spellIds.length - 1;
        let nextRung = trackInfo.rungIndex;
        let nextInt: IntensityLevel = curIntensity;
        let nextVel = prev.velocity;
        const bestRung = Math.max(prev.bestRungIndex, trackInfo.rungIndex);

        if (ev.rating === 0) {
          if (fast) {
            nextVel = Math.min(2.5, prev.velocity * 1.4);
            if (trackInfo.rungIndex < maxRung) {
              nextRung = Math.min(maxRung, trackInfo.rungIndex + (nextVel >= 1.4 ? 2 : 1));
              nextInt = 0;
            } else {
              nextInt = Math.min(2, curIntensity + 1) as IntensityLevel;
            }
          } else {
            nextVel = Math.min(2.2, prev.velocity * 1.18);
            if (trackInfo.rungIndex < maxRung) {
              nextRung = trackInfo.rungIndex + 1;
              nextInt = 0;
            } else {
              nextInt = Math.min(2, curIntensity + 1) as IntensityLevel;
            }
          }
        } else if (ev.rating === 1) {
          nextVel = Math.max(0.85, Math.min(1.4, prev.velocity * 0.9 + 0.1));
          if (curIntensity < 1) {
            nextInt = (curIntensity + 1) as IntensityLevel;
          } else if (trackInfo.rungIndex < maxRung) {
            nextRung = trackInfo.rungIndex + 1;
            nextInt = 0;
          }
        } else {
          // 2 Skulls (Hard): consolidate calmly inside this track without dragging down other tracks!
          nextVel = Math.max(0.55, prev.velocity * 0.72);
          nextInt = Math.max(-1, curIntensity - 1) as IntensityLevel;
        }

        this.trackProgress.set(trackInfo.track.id, {
          rungIndex: nextRung,
          intensity: nextInt,
          velocity: nextVel,
          trials: prev.trials + 1,
          bestRungIndex: bestRung,
        });
        trackNextSpellId = trackInfo.track.spellIds[nextRung];
        recIntensity = nextInt;
        this.spellIntensities.set(trackNextSpellId, nextInt);
      }

      // Also keep global targetPower updated for backward compatibility & 4-card overview
      if (ev.rating === 0) {
        if (fast) {
          this.stepVelocity = Math.min(3.0, this.stepVelocity * 1.45);
          this.branchVelocity.set(ev.branch, Math.min(3.0, curBranchVel * 1.5));
          this.targetPower = Math.min(78, Math.max(this.targetPower, Math.round(ev.basePower * 1.65)));
          delta = Math.max(2, Math.round(2 * this.stepVelocity * 0.85));
          if (!trackInfo) recIntensity = 1;
          reason = trackInfo
            ? {
                de: `0 Schädel + blitzschnell (${ev.solveSeconds.toFixed(1)}s) → „${trackInfo.track.name.de}“ steigt auf Stufe ${this.getTrackProgress(trackInfo.track.id).rungIndex + 1}/${trackInfo.track.spellIds.length}!`,
                en: `0 Skulls + fast (${ev.solveSeconds.toFixed(1)}s) → “${trackInfo.track.name.en}” leaps to Lv. ${this.getTrackProgress(trackInfo.track.id).rungIndex + 1}/${trackInfo.track.spellIds.length}!`,
              }
            : {
                de: `0 Schädel + blitzschnell (${ev.solveSeconds.toFixed(1)}s) → Ziel-Zauberkraft springt auf ⚡ ${this.targetPower}!`,
                en: `0 Skulls + fast (${ev.solveSeconds.toFixed(1)}s) → target Spell Power leaps to ⚡ ${this.targetPower}!`,
              };
        } else {
          this.stepVelocity = Math.min(2.2, this.stepVelocity * 1.18);
          this.targetPower = Math.min(78, Math.max(this.targetPower, Math.round(ev.basePower * 1.35)));
          delta = 2;
          if (!trackInfo) recIntensity = 0;
          reason = trackInfo
            ? {
                de: `0 Schädel (${ev.solveSeconds.toFixed(1)}s) → „${trackInfo.track.name.de}“ geht weiter auf Stufe ${this.getTrackProgress(trackInfo.track.id).rungIndex + 1}/${trackInfo.track.spellIds.length}!`,
                en: `0 Skulls (${ev.solveSeconds.toFixed(1)}s) → “${trackInfo.track.name.en}” advances to Lv. ${this.getTrackProgress(trackInfo.track.id).rungIndex + 1}/${trackInfo.track.spellIds.length}!`,
              }
            : {
                de: `0 Schädel (${ev.solveSeconds.toFixed(1)}s) → Ziel-Zauberkraft steigt auf ⚡ ${this.targetPower}!`,
                en: `0 Skulls (${ev.solveSeconds.toFixed(1)}s) → target Spell Power rises to ⚡ ${this.targetPower}!`,
              };
        }
      } else if (ev.rating === 1) {
        this.stepVelocity = Math.max(0.85, Math.min(1.4, this.stepVelocity * 0.9 + 0.1));
        this.targetPower = Math.min(78, Math.max(this.targetPower, Math.round(ev.basePower * 1.12)));
        delta = 1;
        if (!trackInfo) recIntensity = 0;
        reason = trackInfo
          ? {
              de: `1 Schädel (${ev.solveSeconds.toFixed(1)}s) → perfektes Tempo in „${trackInfo.track.name.de}“ (Stufe ${this.getTrackProgress(trackInfo.track.id).rungIndex + 1}/${trackInfo.track.spellIds.length})!`,
              en: `1 Skull (${ev.solveSeconds.toFixed(1)}s) → ideal pace in “${trackInfo.track.name.en}” (Lv. ${this.getTrackProgress(trackInfo.track.id).rungIndex + 1}/${trackInfo.track.spellIds.length})!`,
            }
          : {
              de: `1 Schädel (${ev.solveSeconds.toFixed(1)}s) → perfektes Tempo (Ziel-Kraft ⚡ ${this.targetPower}).`,
              en: `1 Skull (${ev.solveSeconds.toFixed(1)}s) → ideal pace (target Power ⚡ ${this.targetPower}).`,
            };
      } else {
        this.stepVelocity = Math.max(0.55, this.stepVelocity * 0.72);
        this.branchVelocity.set(ev.branch, Math.max(0.55, curBranchVel * 0.7));
        this.targetPower = Math.max(3, Math.round((this.targetPower + ev.basePower) * 0.5));
        delta = fast ? 1 : 0;
        if (!trackInfo) recIntensity = -1;
        reason = trackInfo
          ? {
              de: `2 Schädel (${ev.solveSeconds.toFixed(1)}s) → wir festigen ruhig in „${trackInfo.track.name.de}“!`,
              en: `2 Skulls (${ev.solveSeconds.toFixed(1)}s) → consolidating steadily in “${trackInfo.track.name.en}”!`,
            }
          : {
              de: `2 Schädel (${ev.solveSeconds.toFixed(1)}s) → wir festigen ruhig um ⚡ ${this.targetPower}!`,
              en: `2 Skulls (${ev.solveSeconds.toFixed(1)}s) → consolidating steadily around ⚡ ${this.targetPower}!`,
            };
      }
    }

    let nextIndex = Math.max(0, Math.min(this.totalSpells - 1, currentIndex + delta));
    if (allSpells && trackNextSpellId) {
      const allowedIds = this.getAllowedSpellIds(allSpells);
      if (!allowedIds.has(trackNextSpellId) && trackInfo) {
        const allowedInTrack = trackInfo.track.spellIds.filter((id) => allowedIds.has(id));
        if (allowedInTrack.length > 0) {
          const targetRung = trackInfo.track.spellIds.indexOf(trackNextSpellId);
          trackNextSpellId = allowedInTrack.reduce((best, id) =>
            Math.abs(trackInfo.track.spellIds.indexOf(id) - targetRung) <
            Math.abs(trackInfo.track.spellIds.indexOf(best) - targetRung)
              ? id
              : best,
          );
        }
      }
      const mapped = findGlobalSpellIndex(allSpells, trackNextSpellId);
      if (mapped >= 0) nextIndex = mapped;
    }
    if (allSpells && allSpells[nextIndex] && !this.isSpellInGradeRange(allSpells[nextIndex])) {
      const nearestInRange = allSpells
        .map((s, idx) => ({ s, idx }))
        .filter(({ s }) => this.isSpellInGradeRange(s))
        .sort((a, b) => Math.abs(a.idx - nextIndex) - Math.abs(b.idx - nextIndex))[0];
      if (nearestInRange) nextIndex = nearestInRange.idx;
    }
    this.cursorIndex = nextIndex;
    this.lastReason = reason;
    this.save();
    return { nextIndex, recommendedIntensity: recIntensity, reason };
  }
}
