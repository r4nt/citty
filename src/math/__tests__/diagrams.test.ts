import { describe, expect, it } from 'vitest';
import { renderDiagramSVG } from '../../ui/diagrams';
import type { VisualDiagram } from '../types';

describe('Math Visual SVG Diagrams', () => {
  const samples: VisualDiagram[] = [
    { kind: 'ten-frame', filledA: 8, filledB: 2, highlightBridge: true },
    { kind: 'array', rows: 3, cols: 4 },
    { kind: 'number-line', min: -8, max: 6, start: -5, jump: 8 },
    { kind: 'fraction-bars', aNum: 1, aDen: 2, bNum: 1, bDen: 3, commonDen: 6 },
    { kind: 'rectangle-area', width: 6, height: 4, unit: 'cm', ask: 'area' },
    { kind: 'rectangle-area', width: 6, height: 4, unit: 'cm', ask: 'perimeter' },
    {
      kind: 'balance-scale',
      leftLabel: '2x + 3',
      rightLabel: '11',
      stepNote: { de: 'Beide Seiten − 3', en: 'Subtract 3 from both sides' },
    },
    { kind: 'angle-triangle', a: 65, b: 55, cLabel: 'γ = ?' },
  ];

  it('renders clean, NaN-free SVG markup for every VisualDiagram variant in DE and EN', () => {
    for (const diagram of samples) {
      for (const lang of ['de', 'en'] as const) {
        const svg = renderDiagramSVG(diagram, lang);
        expect(svg.trim().startsWith('<svg')).toBe(true);
        expect(svg.trim().endsWith('</svg>')).toBe(true);
        expect(svg).not.toContain('NaN');
        expect(svg).not.toContain('undefined');
      }
    }
  });
});
