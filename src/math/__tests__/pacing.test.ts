import { describe, expect, it } from 'vitest';
import { CURRICULUM_SPELLS } from '../curriculum';
import { AdaptivePacingEngine } from '../pacing';

describe('Adaptive Pacing Engine & 4-Card Spell Choice Picker', () => {
  it('offers 4 distinct unlearned spells spanning gentle to high-power tiers right from start', () => {
    const engine = new AdaptivePacingEngine(CURRICULUM_SPELLS.length);
    engine.reset();

    const choices = engine.getSpellChoices(CURRICULUM_SPELLS);
    expect(choices.length).toBe(4);

    const powers = choices.map((c) => c.spell.basePower);
    expect(powers[0]).toBeLessThanOrEqual(5);
    expect(powers[3]).toBeGreaterThanOrEqual(28);
    expect(new Set(choices.map((c) => c.spell.id)).size).toBe(4);
    // Displayed sorted ascending by basePower
    for (let i = 1; i < powers.length; i++) {
      expect(powers[i]).toBeGreaterThanOrEqual(powers[i - 1]);
    }
  });

  it('adapts targetPower quickly when an advanced learner picks a high-power spell', () => {
    const engine = new AdaptivePacingEngine(CURRICULUM_SPELLS.length);
    engine.reset();

    const eqIdx = CURRICULUM_SPELLS.findIndex((s) => s.id === 'g7-equations');
    expect(eqIdx).toBeGreaterThan(0);
    const eqSpell = CURRICULUM_SPELLS[eqIdx];

    engine.recordTrial(eqIdx, {
      spellId: eqSpell.id,
      branch: eqSpell.branch,
      basePower: eqSpell.basePower,
      rating: 0,
      solveSeconds: 6,
      expectedSeconds: 18,
      retries: 0,
    });

    expect(engine.learnedSpellIds.has(eqSpell.id)).toBe(true);
    expect(engine.targetPower).toBeGreaterThanOrEqual(eqSpell.basePower);

    const nextOffers = engine.getSpellChoices(CURRICULUM_SPELLS);
    expect(nextOffers.some((o) => o.spell.id === eqSpell.id)).toBe(false);
    expect(nextOffers.length).toBe(4);
  });

  it('tracks branch velocity independently so declining arithmetic does not slow logic', () => {
    const engine = new AdaptivePacingEngine(CURRICULUM_SPELLS.length);
    engine.reset();

    // Ace a logic spell
    const logicIdx = CURRICULUM_SPELLS.findIndex((s) => s.id === 'g5-integers');
    engine.recordTrial(logicIdx, {
      spellId: 'g5-integers',
      branch: 'logic',
      basePower: 32,
      rating: 0,
      solveSeconds: 5,
      expectedSeconds: 15,
      retries: 0,
    });
    const logicVel = engine.branchVelocity.get('logic') ?? 1;
    expect(logicVel).toBeGreaterThan(1.2);

    // Decline a big arithmetic division spell
    const divIdx = CURRICULUM_SPELLS.findIndex((s) => s.id === 'g4-big-div');
    const dec = engine.recordTrial(divIdx, {
      spellId: 'g4-big-div',
      branch: 'arithmetic',
      basePower: 22,
      rating: 'declined',
      solveSeconds: 0,
      expectedSeconds: 20,
      retries: 0,
    });

    expect(dec.recommendedIntensity).toBe(-1);
    expect(engine.branchVelocity.get('arithmetic')!).toBeLessThan(0.8);
    expect(engine.branchVelocity.get('logic')).toBe(logicVel);
  });

  it('handles Pip’s 3D Hat Shop sparks, unlocks, and equipping cleanly', () => {
    const engine = new AdaptivePacingEngine(CURRICULUM_SPELLS.length);
    engine.reset();

    expect(engine.unlockHat('crown', 4)).toBe(false);
    engine.addSparks(6);
    expect(engine.unlockHat('crown', 4)).toBe(true);
    expect(engine.starlightSparks).toBe(2);
    expect(engine.equippedHat).toBe('crown');

    // Re-equipping an already-owned hat costs 0 sparks
    engine.equipHat(null);
    expect(engine.equippedHat).toBeNull();
    expect(engine.unlockHat('crown', 4)).toBe(true);
    expect(engine.starlightSparks).toBe(2);
  });

  it('persists and restores pacing state via localStorage cleanly', () => {
    const store = new Map<string, string>();
    const prevStorage = globalThis.localStorage;
    Object.defineProperty(globalThis, 'localStorage', {
      configurable: true,
      value: {
        getItem: (k: string) => store.get(k) ?? null,
        setItem: (k: string, v: string) => store.set(k, v),
        removeItem: (k: string) => store.delete(k),
        clear: () => store.clear(),
      },
    });

    try {
      const a = new AdaptivePacingEngine(CURRICULUM_SPELLS.length);
      a.reset();
      a.addSparks(7);
      a.unlockHat('witch-hat', 2);
      a.recordTrial(0, {
        spellId: CURRICULUM_SPELLS[0].id,
        branch: CURRICULUM_SPELLS[0].branch,
        basePower: CURRICULUM_SPELLS[0].basePower,
        rating: 1,
        solveSeconds: 7,
        expectedSeconds: 8,
        retries: 0,
      });

      const b = new AdaptivePacingEngine(CURRICULUM_SPELLS.length);
      expect(b.starlightSparks).toBe(5);
      expect(b.equippedHat).toBe('witch-hat');
      expect(b.unlockedHats.has('witch-hat')).toBe(true);
      expect(b.learnedSpellIds.has(CURRICULUM_SPELLS[0].id)).toBe(true);
    } finally {
      Object.defineProperty(globalThis, 'localStorage', {
        configurable: true,
        value: prevStorage,
      });
    }
  });
});
