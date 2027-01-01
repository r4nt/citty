import { describe, expect, it } from 'vitest';
import { renderDiagramSVG } from '../../ui/diagrams';
import { CURRICULUM_SPELLS, generateWordProblem } from '../curriculum';
import type { IntensityLevel, VisualDiagram } from '../types';

describe('Math Visual SVG Diagrams', () => {
  const samples: VisualDiagram[] = [
    { kind: 'ten-frame', filledA: 8, filledB: 2, highlightBridge: true },
    { kind: 'ten-frame', filledA: 9, filledB: 6 },
    { kind: 'array', rows: 3, cols: 4 },
    { kind: 'number-line', min: -8, max: 6, start: -5, jump: 8 },
    { kind: 'fraction-bars', aNum: 1, aDen: 2, bNum: 1, bDen: 3, commonDen: 6 },
    { kind: 'fraction-bars', aNum: 2, aDen: 3, commonDen: 12 },
    { kind: 'rectangle-area', width: 6, height: 4, unit: 'cm', ask: 'area' },
    { kind: 'rectangle-area', width: 6, height: 4, unit: 'cm', ask: 'perimeter' },
    { kind: 'rectangle-area', width: 6, height: 4, unit: '□', ask: 'area', cutoutTiles: 2 },
    { kind: 'rectangle-area', width: 8, height: 6, unit: 'm', ask: 'area', cutoutW: 3, cutoutH: 2 },
    {
      kind: 'balance-scale',
      leftLabel: '2x + 3',
      rightLabel: '11',
      stepNote: { de: 'Beide Seiten − 3', en: 'Subtract 3 from both sides' },
    },
    { kind: 'angle-triangle', a: 65, b: 55, cLabel: 'γ = ?' },
    { kind: 'shape-2d', shape: 'pentagon', highlightCorners: true },
    { kind: 'shape-2d', shape: 'equilateral-triangle', showEqualTicks: true, sideLabel: 'a = ?' },
    { kind: 'clock-span', startH: 14, startM: 40, endH: 15, endM: 15 },
    { kind: 'clock-span', startH: 12, startM: 0, hoursCount: 2 },
    { kind: 'tally-marks', count: 17 },
    {
      kind: 'tally-marks',
      count: 30,
      rows: [
        { label: { de: 'Nordtor', en: 'North Gate' }, count: 17 },
        { label: { de: 'Hafen', en: 'Harbor' }, count: 13 },
      ],
    },
    { kind: 'marble-bag', red: 7, blue: 4 },
    { kind: 'mirror-grid', minCol: 1, maxCol: 9, mirrorCol: 5, pointCol: 3 },
    { kind: 'solid-3d', solid: 'cube', dimA: '4 cm' },
    { kind: 'solid-3d', solid: 'cuboid', dimA: '4 cm', dimB: '3 cm', dimC: '2 cm' },
    { kind: 'solid-3d', solid: 'pyramid' },
    { kind: 'solid-3d', solid: 'cylinder' },
    { kind: 'solid-3d', solid: 'tri-prism' },
    {
      kind: 'data-table',
      title: { de: 'Ollies Laternen-Protokoll', en: 'Ollie’s Lantern Log' },
      colHeaders: [
        { de: 'Tag', en: 'Day' },
        { de: 'Laternen', en: 'Lanterns' },
      ],
      rows: [
        { label: { de: 'Montag', en: 'Monday' }, value: 18 },
        { label: { de: 'Dienstag', en: 'Tuesday' }, value: 24, highlight: true },
        { label: { de: 'Mittwoch', en: 'Wednesday' }, value: 15 },
        { label: { de: 'Donnerstag', en: 'Thursday' }, value: 21 },
      ],
      showBars: true,
    },
    { kind: 'spinner-wheel', total: 8, gold: 3, silver: 2 },
    { kind: 'map-scale', mapCm: 4, scaleMetersPerCm: 5, ask: 'real' },
    { kind: 'coord-plane', x1: -3, y1: 2, x2: 5, y2: 2 },
    { kind: 'coord-plane', x1: 2, y1: -4, x2: 2, y2: 3 },
    { kind: 'circle-measure', show: 'radius', knownLabel: 'r = 7 cm', askLabel: 'd = ? cm' },
    { kind: 'circle-measure', show: 'diameter', knownLabel: 'd = 18 cm', askLabel: 'r = ? cm' },
    { kind: 'angle-arc', total: 90, knownDeg: 35 },
    { kind: 'angle-arc', total: 180, knownDeg: 65 },
    { kind: 'angle-arc', total: 360, knownDeg: 140 },
    { kind: 'polygon-area', shape: 'parallelogram', baseLabel: 'g = 6 cm', heightLabel: 'h = 4 cm' },
    { kind: 'polygon-area', shape: 'triangle', baseLabel: 'g = 8 cm', heightLabel: 'h = 5 cm' },
    { kind: 'polygon-area', shape: 'trapezoid', baseLabel: 'a = 6', topLabel: 'c = 4', heightLabel: 'h = 5' },
    { kind: 'percent-bar', pct: 30, totalLabel: '80', partLabel: '?' },
    { kind: 'percent-bar', pct: 60, totalLabel: '20', partLabel: '12', hidePct: true },
    { kind: 'parallel-angles', mode: 'vertical', alphaDeg: 50, askSymbol: "α'" },
    { kind: 'parallel-angles', mode: 'supplementary', alphaDeg: 50, askSymbol: 'β' },
    { kind: 'parallel-angles', mode: 'z-angle', alphaDeg: 65, askSymbol: 'γ' },
    { kind: 'parallel-angles', mode: 'f-neighbor', alphaDeg: 65, askSymbol: 'β' },
    { kind: 'quad-angles', a: 90, b: 110, c: 80, dLabel: 'δ = ?' },
    { kind: 'thales-semicircle', alphaDeg: 35, askLabel: 'β = ?' },
    { kind: 'triangle-sides', sideA: 'a = 5 cm', sideB: 'b = 7 cm', sideC: 'max. c = ?' },
    { kind: 'data-bars', values: [4, 9, 15, 22, 30], mode: 'bars' },
    { kind: 'data-bars', values: [2, 5, 5, 7, 9], mode: 'dot-plot' },
    { kind: 'boxplot', min: 2, q1: 4, median: 8, q3: 14, max: 18, hideQ1: true },
    { kind: 'boxplot', min: 2, q1: 4, median: 8, q3: 14, max: 18, highlightIqr: true },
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

  it('renders real visual diagrams on every visual-concept spell across all 4 intensity tiers', () => {
    const visualSpellIds = [
      'g1-sub-10',
      'g1-shapes-patterns',
      'g2-time',
      'g2-dice-tally',
      'g2-marble-chance',
      'g2-tiling-area',
      'g3-symmetry-grid',
      'g3-solids-3d',
      'g4-area-perim',
      'g4-scale-map',
      'g4-charts-chance',
      'g4-spinner-chance',
      'g5-integers',
      'g5-coords-geom',
      'g5-surface-area',
      'g5-angles-circles',
      'g5-angle-arc',
      'g6-fractions',
      'g6-area-tri-para',
      'g6-volume',
      'g6-percent',
      'g6-trapezoid-comp',
      'g7-angles',
      'g7-parallel-angles',
      'g7-stats-median',
      'g7-boxplots-mode',
      'g7-congruence-thales',
      'g7-congruence-ineq',
    ];
    const tiers: IntensityLevel[] = [-1, 0, 1, 2];
    for (const id of visualSpellIds) {
      const spell = CURRICULUM_SPELLS.find((s) => s.id === id);
      expect(spell, `Spell ${id} missing`).toBeDefined();
      for (const tier of tiers) {
        const riddle = spell!.generate(tier);
        expect(riddle.diagram, `Spell ${id} at tier ${tier} must include a VisualDiagram`).toBeDefined();
        for (const lang of ['de', 'en'] as const) {
          const svg = renderDiagramSVG(riddle.diagram!, lang);
          expect(svg.startsWith('<svg')).toBe(true);
          expect(svg).not.toContain('NaN');
          expect(svg).not.toContain('undefined');
        }
      }
    }

    // Story puzzles for tally marks, marble bags, data tables, and spinners MUST always draw their diagrams across all 4 tiers!
    for (const id of ['g2-dice-tally', 'g2-marble-chance', 'g4-charts-chance', 'g4-spinner-chance']) {
      for (const tier of tiers) {
        const wp = generateWordProblem(id, tier);
        expect(wp?.diagram, `Story puzzle ${id} at tier ${tier} must include a VisualDiagram`).toBeDefined();
        for (const lang of ['de', 'en'] as const) {
          const svg = renderDiagramSVG(wp!.diagram!, lang);
          expect(svg.startsWith('<svg')).toBe(true);
          expect(svg).not.toContain('NaN');
          expect(svg).not.toContain('undefined');
        }
      }
    }
  });
});
