import { describe, expect, it } from 'vitest';
import { CURRICULUM_SPELLS } from '../curriculum';
import { AdaptivePacingEngine } from '../pacing';
import { COSMETIC_CATALOG, CosmeticSlot, getCosmeticsBySlot } from '../wardrobe';

describe("Pip's 4-Slot Style Boutique (Hats, Clothes, Shoes & Face Looks)", () => {
  it('provides unique bilingual items across all 4 cosmetic slots', () => {
    const slots: CosmeticSlot[] = ['hat', 'outfit', 'shoes', 'face'];
    const ids = new Set(COSMETIC_CATALOG.map((c) => c.id));
    expect(ids.size).toBe(COSMETIC_CATALOG.length);

    for (const slot of slots) {
      const items = getCosmeticsBySlot(slot);
      expect(items.length, `Slot ${slot} should have at least 4 options`).toBeGreaterThanOrEqual(4);
      for (const item of items) {
        expect(item.name.de.trim().length).toBeGreaterThan(0);
        expect(item.name.en.trim().length).toBeGreaterThan(0);
        expect(item.cost).toBeGreaterThanOrEqual(0);
      }
    }
  });

  it('supports unlocking, wearing, and combining all 4 slots simultaneously', () => {
    const engine = new AdaptivePacingEngine(CURRICULUM_SPELLS.length);
    engine.reset();
    engine.addSparks(20);

    expect(engine.unlockCosmetic('hat', 'flower-crown', 2)).toBe(true);
    expect(engine.unlockCosmetic('outfit', 'fairy-wings', 4)).toBe(true);
    expect(engine.unlockCosmetic('shoes', 'rainbow-socks', 3)).toBe(true);
    expect(engine.unlockCosmetic('face', 'starry-eyes', 2)).toBe(true);

    expect(engine.starlightSparks).toBe(9);
    expect(engine.getAppearance()).toEqual({
      hat: 'flower-crown',
      outfit: 'fairy-wings',
      shoes: 'rainbow-socks',
      face: 'starry-eyes',
    });

    // Taking off outfit leaves hat, shoes, and face intact
    engine.equipCosmetic('outfit', null);
    expect(engine.getAppearance()).toEqual({
      hat: 'flower-crown',
      outfit: null,
      shoes: 'rainbow-socks',
      face: 'starry-eyes',
    });
  });

  it('persists full 4-slot wardrobe state cleanly in localStorage', () => {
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
      a.addSparks(15);
      a.unlockCosmetic('hat', 'magic-bow', 2);
      a.unlockCosmetic('outfit', 'star-cape', 3);
      a.unlockCosmetic('shoes', 'red-boots', 2);
      a.unlockCosmetic('face', 'cool-shades', 3);

      const b = new AdaptivePacingEngine(CURRICULUM_SPELLS.length);
      expect(b.starlightSparks).toBe(5);
      expect(b.getAppearance()).toEqual({
        hat: 'magic-bow',
        outfit: 'star-cape',
        shoes: 'red-boots',
        face: 'cool-shades',
      });
    } finally {
      Object.defineProperty(globalThis, 'localStorage', {
        configurable: true,
        value: prevStorage,
      });
    }
  });
});
