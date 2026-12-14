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

  it('covers slow 0-skull, 1-skull rung promotion, 2-skull consolidation, rung-0 decline, wardrobe slots, and fallback choices', () => {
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
      const engine = new AdaptivePacingEngine(CURRICULUM_SPELLS.length);
      engine.reset();

      // Intensity getter/setter fallback for non-track spell + track default
      expect(engine.getIntensity('g1-add-10')).toBe(0);
      expect(engine.getIntensity('custom-spell')).toBe(0);
      engine.setIntensity('custom-spell', 1);
      expect(engine.getIntensity('custom-spell')).toBe(1);

      // Wardrobe getEquipped across all 4 slots
      expect(engine.getEquipped('hat')).toBeNull();
      expect(engine.getEquipped('outfit')).toBeNull();
      expect(engine.getEquipped('shoes')).toBeNull();
      expect(engine.getEquipped('face')).toBe('classic');

      // Decline at rung 0 of add-sub track -> stays at rung 0 with Calm (-1)
      const dec0 = engine.recordTrial(0, {
        spellId: 'g1-add-10',
        branch: 'arithmetic',
        basePower: 3,
        rating: 'declined',
        solveSeconds: 0,
        expectedSeconds: 10,
        retries: 0,
      });
      expect(dec0.recommendedIntensity).toBe(-1);
      expect(dec0.reason.en.toLowerCase()).toContain('calm');

      // Decline on unknown spell (no trackInfo fallback)
      const decUnknown = engine.recordTrial(0, {
        spellId: 'non-existent-spell',
        branch: 'arithmetic',
        basePower: 5,
        rating: 'declined',
        solveSeconds: 0,
        expectedSeconds: 10,
        retries: 0,
      });
      expect(decUnknown.recommendedIntensity).toBe(-1);

      // Slow 0-skull on rung 0 -> advances 1 rung
      const slow0 = engine.recordTrial(0, {
        spellId: 'g1-add-10',
        branch: 'arithmetic',
        basePower: 3,
        rating: 0,
        solveSeconds: 18,
        expectedSeconds: 10,
        retries: 0,
      });
      expect(slow0.reason.en).toContain('0 Skulls');

      // 1-skull twice on rung 1: first raises intensity 0 -> +1, second promotes to rung 2!
      const rung1Id = 'g1-sub-10';
      const r1Idx = CURRICULUM_SPELLS.findIndex((s) => s.id === rung1Id);
      const med1 = engine.recordTrial(r1Idx, {
        spellId: rung1Id,
        branch: 'arithmetic',
        basePower: 4,
        rating: 1,
        solveSeconds: 10,
        expectedSeconds: 10,
        retries: 0,
      });
      expect(med1.recommendedIntensity).toBe(1);
      const med2 = engine.recordTrial(r1Idx, {
        spellId: rung1Id,
        branch: 'arithmetic',
        basePower: 4,
        rating: 1,
        solveSeconds: 10,
        expectedSeconds: 10,
        retries: 0,
      });
      expect(med2.reason.en).toContain('1 Skull');
      expect(med2.recommendedIntensity).toBe(0);

      // 2-skull (Hard) -> consolidates steadily & reduces intensity
      const hard = engine.recordTrial(r1Idx, {
        spellId: rung1Id,
        branch: 'arithmetic',
        basePower: 4,
        rating: 2,
        solveSeconds: 25,
        expectedSeconds: 10,
        retries: 2,
      });
      expect(hard.reason.en).toContain('2 Skulls');
      expect(hard.recommendedIntensity).toBe(-1);

      // Reload from localStorage -> restores branchVelocity too
      const reloaded = new AdaptivePacingEngine(CURRICULUM_SPELLS.length);
      expect(reloaded.branchVelocity.get('arithmetic')).toBeDefined();

      // Mark almost all spells learned so getSpellChoices exercises fallback pool
      for (const sp of CURRICULUM_SPELLS.slice(0, CURRICULUM_SPELLS.length - 2)) {
        reloaded.learnedSpellIds.add(sp.id);
      }
      const remaining = reloaded.getSpellChoices(CURRICULUM_SPELLS);
      expect(remaining.length).toBe(2);
    } finally {
      Object.defineProperty(globalThis, 'localStorage', {
        configurable: true,
        value: prevStorage,
      });
    }
  });
});
