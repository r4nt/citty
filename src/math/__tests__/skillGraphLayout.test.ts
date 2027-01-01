import { describe, expect, it } from 'vitest';
import { CURRICULUM_SPELLS } from '../curriculum';
import { computeSkillGraphLayout } from '../../ui/skillGraphView';

describe('Top-Down RPG Skill Tree Layout', () => {
  it('places all 66 spells top-down (Grade 1 -> Grade 7) inside canvas bounds with ZERO overlaps and strictly downward edges', () => {
    const layout = computeSkillGraphLayout(CURRICULUM_SPELLS);
    expect(layout.nodes.length).toBe(CURRICULUM_SPELLS.length);
    expect(layout.edges.length).toBeGreaterThan(40);
    expect(layout.pillars.length).toBe(5);
    expect(layout.tierRows.length).toBe(7);
    expect(layout.width).toBeGreaterThan(800);
    expect(layout.height).toBeGreaterThan(700);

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

    // Top-down RPG Skill Tree invariant: EVERY directed edge flows strictly TOP-TO-BOTTOM (from.y < to.y)!
    for (const e of layout.edges) {
      const from = layout.nodeById.get(e.fromId);
      const to = layout.nodeById.get(e.toId);
      expect(from).toBeDefined();
      expect(to).toBeDefined();
      expect(
        from!.y,
        `Top-down edge ${e.fromId} -> ${e.toId} must flow strictly downward (from.y < to.y)!`,
      ).toBeLessThan(to!.y);
    }
  });
});
