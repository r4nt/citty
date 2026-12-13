import type { BiText } from '../i18n/strings';
import type { IntensityLevel, SkullRating } from './types';

export interface TrialEvent {
  spellId: string;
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

export class AdaptivePacingEngine {
  cursorIndex = 0;
  stepVelocity = 1.0;
  readonly learnedSpellIds = new Set<string>();
  readonly spellRatings = new Map<string, SkullRating>();
  readonly spellIntensities = new Map<string, IntensityLevel>();
  starlightSparks = 0;
  collarLevel = 1;
  lastReason: BiText = {
    de: 'Start in Klasse 1 — das Tempo passt sich sofort deinem Können an!',
    en: 'Starting at Grade 1 — pacing adapts right away to your math skill!',
  };

  constructor(private readonly totalSpells: number) {}

  reset(): void {
    this.cursorIndex = 0;
    this.stepVelocity = 1.0;
    this.learnedSpellIds.clear();
    this.spellRatings.clear();
    this.spellIntensities.clear();
    this.starlightSparks = 0;
    this.collarLevel = 1;
    this.lastReason = {
      de: 'Pfad zurückgesetzt — starte wieder sanft bei Klasse 1!',
      en: 'Path restarted — beginning gently at Grade 1!',
    };
  }

  getIntensity(spellId: string): IntensityLevel {
    return this.spellIntensities.get(spellId) ?? 0;
  }

  setIntensity(spellId: string, level: IntensityLevel): void {
    this.spellIntensities.set(spellId, level);
  }

  addSparks(amount: number): void {
    this.starlightSparks += amount;
  }

  recordTrial(currentIndex: number, ev: TrialEvent): PacingDecision {
    const fast = ev.solveSeconds <= ev.expectedSeconds * 0.72 && ev.retries === 0;
    const steady = ev.retries <= 1;

    let delta = 1;
    let recIntensity: IntensityLevel = 0;
    let reason: BiText;

    if (ev.rating === 'declined') {
      // Zero penalty: slow velocity down and keep next increment very gentle
      this.stepVelocity = Math.max(0.45, this.stepVelocity * 0.55);
      delta = currentIndex > 0 ? 0 : 0;
      recIntensity = -1;
      reason = {
        de: 'Kein Problem! Tempo verlangsamt — probier erst eine sanftere Stufe (-1) oder einen Zwischenschritt.',
        en: 'No rush! Pace slowed down — try a gentler (-1 Calm) step first.',
      };
    } else {
      this.learnedSpellIds.add(ev.spellId);
      this.spellRatings.set(ev.spellId, ev.rating);

      if (ev.rating === 0) {
        if (fast) {
          this.stepVelocity = Math.min(3.0, this.stepVelocity * 1.55);
          delta = Math.max(2, Math.round(2 * this.stepVelocity * 0.85));
          recIntensity = 1;
          reason = {
            de: `0 Schädel + schnell (${ev.solveSeconds.toFixed(1)}s) → großer Sprung (+${delta} Stufen) & Stärke (+1)!`,
            en: `0 Skulls + fast (${ev.solveSeconds.toFixed(1)}s) → big leap (+${delta} steps) & Charged (+1)!`,
          };
        } else {
          this.stepVelocity = Math.min(2.2, this.stepVelocity * 1.18);
          delta = 2;
          recIntensity = 0;
          reason = {
            de: `0 Schädel (${ev.solveSeconds.toFixed(1)}s) → spürbarer Sprung (+2 Stufen) nach vorn!`,
            en: `0 Skulls (${ev.solveSeconds.toFixed(1)}s) → solid leap (+2 steps) ahead!`,
          };
        }
      } else if (ev.rating === 1) {
        this.stepVelocity = Math.max(0.85, Math.min(1.4, this.stepVelocity * 0.9 + 0.1));
        delta = steady ? 1 : 1;
        recIntensity = 0;
        reason = {
          de: `1 Schädel (${ev.solveSeconds.toFixed(1)}s) → perfektes Lerntempo (+1 Schritt weiter).`,
          en: `1 Skull (${ev.solveSeconds.toFixed(1)}s) → ideal pace (+1 steady step forward).`,
        };
      } else {
        // 2 Skulls (Hard): consolidate gently before jumping ahead
        this.stepVelocity = Math.max(0.55, this.stepVelocity * 0.72);
        delta = fast ? 1 : 0;
        recIntensity = -1;
        reason = {
          de: `2 Schädel (${ev.solveSeconds.toFixed(1)}s) → wir festigen erst ruhig mit kleineren Schritten!`,
          en: `2 Skulls (${ev.solveSeconds.toFixed(1)}s) → consolidating gently before stepping up!`,
        };
      }
    }

    const nextIndex = Math.max(0, Math.min(this.totalSpells - 1, currentIndex + delta));
    this.cursorIndex = nextIndex;
    this.lastReason = reason;
    return { nextIndex, recommendedIntensity: recIntensity, reason };
  }
}
