import { describe, expect, it } from 'vitest';
import { CURRICULUM_SPELLS } from '../curriculum';
import { computeSkillGraphLayout } from '../../ui/skillGraphView';

describe('Interactive SVG Skill Graph Layout', () => {
  it('places all 57 spells inside canvas bounds with ZERO overlapping nodes', () => {
    const layout = computeSkillGraphLayout(CURRICULUM_SPELLS);
    expect(layout.nodes.length).toBe(CURRICULUM_SPELLS.length);
    expect(layout.edges.length).toBeGreaterThan(40);
    expect(layout.width).toBeGreaterThan(1000);
    expect(layout.height).toBeGreaterThan(500);

    for (const n of layout.nodes) {
      expect(Number.isFinite(n.x)).toBe(true);
      expect(Number.isFinite(n.y)).toBe(true);
      expect(n.x).toBeGreaterThanOrEqual(0);
      expect(n.y).toBeGreaterThanOrEqual(0);
      expect(n.x + n.width).toBeLessThanOrEqual(layout.width);
      expect(n.y + n.height).toBeLessThanOrEqual(layout.height);
    }

    // Strict pairwise AABB collision check — zero overlapping nodes allowed!
    for (let i = 0; i < layout.nodes.length; i++) {
      for (let j = i + 1; j < layout.nodes.length; j++) {
        const a = layout.nodes[i];
        const b = layout.nodes[j];
        const overlapsX = a.x < b.x + b.width && a.x + a.width > b.x;
        const overlapsY = a.y < b.y + b.height && a.y + a.height > b.y;
        expect(
          overlapsX && overlapsY,
          `Overlap between ${a.spell.id} and ${b.spell.id}`,
        ).toBe(false);
      }
    }

    // Every edge must connect two valid laid-out nodes and NEVER go backwards to the left!
    for (const e of layout.edges) {
      const from = layout.nodeById.get(e.fromId);
      const to = layout.nodeById.get(e.toId);
      expect(from).toBeDefined();
      expect(to).toBeDefined();
      expect(
        from!.x,
        `Edge ${e.fromId} -> ${e.toId} points backwards to the left!`,
      ).toBeLessThanOrEqual(to!.x);

      // Same-branch, same-grade prerequisites must sit cleanly ABOVE dependents (flowing ↓)
      if (from!.x === to!.x && from!.spell.branch === to!.spell.branch) {
        expect(
          from!.y,
          `Same-cell edge ${e.fromId} -> ${e.toId} should flow top-to-bottom`,
        ).toBeLessThan(to!.y);
      }
    }
  });
});
