import { describe, expect, it } from 'vitest';
import { CURRICULUM_SPELLS } from '../curriculum';
import {
  extractLumiaSpeech,
  formatLessonCard,
  getTeacherProfile,
} from '../../ui/lessonFormatter';

describe('Conversational Character Lesson Formatter', () => {
  it('maps every teacher in the 60-spell curriculum to a distinct character avatar & opener', () => {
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

  it('extracts Lumia direct speech cleanly from fairyCheckNote across all 60 spells', () => {
    for (const spell of CURRICULUM_SPELLS) {
      const de = extractLumiaSpeech(spell.fairyCheckNote, 'de');
      const en = extractLumiaSpeech(spell.fairyCheckNote, 'en');
      expect(de.length).toBeGreaterThan(5);
      expect(en.length).toBeGreaterThan(5);
      expect(de.startsWith('Lumia ')).toBe(false);
      expect(en.startsWith('Lumia ')).toBe(false);
    }
  });
});
