import { describe, expect, it } from 'vitest';
import { CURRICULUM_SPELLS } from '../curriculum';
import {
  extractLumiaSpeech,
  formatLessonCard,
  formatLessonLineHtml,
  formatMathHtml,
  getTeacherProfile,
  preventAwkwardMathBreaks,
  splitChalkboardExamples,
  splitChalkboardSteps,
} from '../../ui/lessonFormatter';

describe('Conversational Character Lesson Formatter', () => {
  it('maps every teacher in the 66-spell curriculum to a distinct character avatar & opener', () => {
    const avatars = new Set<string>();
    for (const spell of CURRICULUM_SPELLS) {
      const p = getTeacherProfile(spell.teacherName);
      expect(p.avatar.length).toBeGreaterThan(0);
      expect(p.opener.de.length).toBeGreaterThan(5);
      expect(p.opener.en.length).toBeGreaterThan(5);
      avatars.add(p.avatar);
    }
    expect(avatars.size).toBeGreaterThanOrEqual(8);
  });

  it('splits dense multi-sentence lesson cards into short lines & extracts chalkboard examples', () => {
    const card = {
      text: {
        de: 'Gleiche Vorzeichen ergeben PLUS! Beispiel: (−3) · (−4) = +12! Merk dir das gut.',
        en: 'Same signs give PLUS! Example: (−3) × (−4) = +12! Keep that in mind.',
      },
    };
    const de = formatLessonCard(card, 'de');
    expect(de.lines.length).toBe(2);
    expect(de.examples).toEqual(['(−3) · (−4) = +12']);

    const en = formatLessonCard(card, 'en');
    expect(en.lines.length).toBe(2);
    expect(en.examples).toEqual(['(−3) × (−4) = +12']);
  });

  it('preserves decimals & thousands separators without breaking sentences mid-number', () => {
    const card = {
      text: {
        de: '1.000 · 1.000 = 1.000.000. Und 3.5 + 2.5 = 6.',
        en: '1,000 × 1,000 = 1,000,000. And 3.5 + 2.5 = 6.',
      },
    };
    const de = formatLessonCard(card, 'de');
    expect(de.lines[0]).toContain('1.000.000');
    expect(de.lines[1]).toContain('3.5');
  });

  it('extracts Lumia direct speech cleanly from fairyCheckNote across all 66 spells', () => {
    for (const spell of CURRICULUM_SPELLS) {
      const de = extractLumiaSpeech(spell.fairyCheckNote, 'de');
      const en = extractLumiaSpeech(spell.fairyCheckNote, 'en');
      expect(de.length).toBeGreaterThan(5);
      expect(en.length).toBeGreaterThan(5);
      expect(de.startsWith('Lumia ')).toBe(false);
      expect(en.startsWith('Lumia ')).toBe(false);
    }
  });

  it('never breaks parentheses, times (15:00), ratios (1 : 200), German division (:), or ordinals (5. Klasse) across ALL 66 spells (DE & EN)', () => {
    const hasBalancedMathParens = (s: string): boolean => {
      let depth = 0;
      for (let i = 0; i < s.length; i++) {
        if (s[i] === '(') {
          depth++;
        } else if (s[i] === ')') {
          // Ignore top-level numbered-list markers like "1) ", "2) ", "3) "
          if (depth === 0 && i > 0 && /[1-9]/.test(s[i - 1]) && (i === 1 || /[\s:]/.test(s[i - 2]))) {
            continue;
          }
          depth--;
          if (depth < 0) return false;
        }
      }
      return depth === 0;
    };

    for (const spell of CURRICULUM_SPELLS) {
      for (const card of spell.explanationCards) {
        for (const lang of ['de', 'en'] as const) {
          const formatted = formatLessonCard(card, lang);
          for (const piece of [...formatted.lines, ...formatted.examples]) {
            expect(
              hasBalancedMathParens(piece),
              `Unbalanced parens in ${spell.id} (${lang}): "${piece}"`,
            ).toBe(true);
            expect(
              /^[=→≈+×·:]/.test(piece),
              `Orphan leading operator in ${spell.id} (${lang}): "${piece}"`,
            ).toBe(false);
            expect(
              /[=→≈+×·−]$/.test(piece),
              `Orphan trailing operator in ${spell.id} (${lang}): "${piece}"`,
            ).toBe(false);
            expect(
              /\(\d+:$/.test(piece),
              `Split inside time/division colon in ${spell.id} (${lang}): "${piece}"`,
            ).toBe(false);
            expect(
              /\b(?:der|die|das|im|am)\s+\d+\.$/.test(piece),
              `Broken German ordinal in ${spell.id} (${lang}): "${piece}"`,
            ).toBe(false);
          }
        }
      }
    }
  });

  it('splits pipe-separated chalkboard formulas into clean rows while keeping coordinate pairs & atomic math chunks intact', () => {
    expect(
      splitChalkboardExamples('3 · (x + 4) = 3x + 12   |   7x − (2x + 3) = 5x − 3'),
    ).toEqual(['3 · (x + 4) = 3x + 12', '7x − (2x + 3) = 5x − 3']);

    // Coordinate pair inside parens must NOT split on |
    expect(splitChalkboardExamples('P(−3 | 2) bis Q(5 | 2)')).toEqual(['P(−3 | 2) bis Q(5 | 2)']);

    // Non-breaking math grouping keeps parens, units, and "= ?" glued
    expect(preventAwkwardMathBreaks('(x + 4) · 3 = ?')).toBe('(x\u00A0+\u00A04)\u00A0·\u00A03\u00A0=\u00A0?');
    const longExpr = preventAwkwardMathBreaks('(18 m × 6 m) − (4 m × 3 m) = ? m²');
    expect(longExpr).toContain('(18\u00A0m\u00A0×\u00A06\u00A0m)');
    expect(longExpr).toContain('=\u00A0?\u00A0m²');

    // Blank comparison square □ renders as a styled [?] box while safely escaping < and >
    const html = formatMathHtml('8 □ 5 (<, =, >)', true);
    expect(html).toContain('<span class="math-blank-box" aria-label="?">?</span>');
    expect(html).toContain('&lt;,');
    expect(html).toContain('&gt;)');

    // Multi-arrow chalkboard chains stack cleanly onto individual steps; short 1-arrow pairs stay 1 line
    expect(splitChalkboardSteps('2/3 = ?/12 → 12 ÷ 3 = 4 → 2 × 4 = 8 → 8/12')).toEqual([
      '2/3 = ?/12',
      '12 ÷ 3 = 4',
      '2 × 4 = 8',
      '8/12',
    ]);
    expect(splitChalkboardSteps('r = 7 cm → d = 14 cm')).toEqual(['r = 7 cm → d = 14 cm']);
    // Parenthesized arrow inside (→ 200 ct) must NOT break open parens
    expect(splitChalkboardSteps('500 ct − 175 ct: +25 ct (→ 200 ct) = 325 ct')).toEqual([
      '500 ct − 175 ct: +25 ct (→ 200 ct) = 325 ct',
    ]);

    // Step/concept prefixes highlight as inline badges
    expect(formatLessonLineHtml('Step 1: Find 10% first!')).toContain(
      '<span class="lesson-step-tag">Step 1:</span>',
    );
  });
});
