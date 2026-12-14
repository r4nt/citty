import { beforeEach, describe, expect, it } from 'vitest';
import {
  buildPlayLogExport,
  clearPlayLog,
  getPlayEvents,
  MAX_PLAY_LOG_EVENTS,
  recordPlayEvent,
  resetPlayLogCache,
  summarizePlayLog,
} from '../../game/telemetry';

describe('Local Play-Log Telemetry & Friction Aggregator', () => {
  const store = new Map<string, string>();
  const mockStorage = {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => {
      store.set(k, v);
    },
    removeItem: (k: string) => {
      store.delete(k);
    },
    clear: () => {
      store.clear();
    },
  };

  beforeEach(() => {
    store.clear();
    Object.defineProperty(globalThis, 'localStorage', {
      configurable: true,
      value: mockStorage,
    });
    resetPlayLogCache();
  });

  it('records events locally, persists to localStorage, and computes accuracy + friction hotspots', () => {
    recordPlayEvent({
      type: 'session_start',
      lang: 'de',
      isTouch: true,
      viewportW: 390,
      viewportH: 844,
      appVersion: 'test-1',
    });
    recordPlayEvent({
      type: 'lesson_nav',
      action: 'decline',
      fromSpellId: 'g7-equations',
    });
    // First-try wrong, then second-try correct on g7-equations (Story Mode)
    recordPlayEvent({
      type: 'riddle_attempt',
      spellId: 'g7-equations',
      intensity: 1,
      storyMode: true,
      context: 'dummy',
      correct: false,
      attemptNum: 1,
      elapsedMs: 4000,
    });
    recordPlayEvent({
      type: 'riddle_attempt',
      spellId: 'g7-equations',
      intensity: 1,
      storyMode: true,
      context: 'dummy',
      correct: true,
      attemptNum: 2,
      elapsedMs: 12000,
    });
    recordPlayEvent({
      type: 'riddle_rated',
      spellId: 'g7-equations',
      intensity: 1,
      storyMode: true,
      rating: 2,
      solveSec: 12,
      retries: 1,
    });
    // First-try correct on g1-add-10 (Pure Math)
    recordPlayEvent({
      type: 'riddle_attempt',
      spellId: 'g1-add-10',
      intensity: 0,
      storyMode: false,
      context: 'monster',
      correct: true,
      attemptNum: 1,
      elapsedMs: 4000,
    });
    recordPlayEvent({
      type: 'widget_event',
      widget: 'equation',
      action: 'error',
      detail: 'resolve:bracket',
    });
    recordPlayEvent({
      type: 'widget_event',
      widget: 'equation',
      action: 'hint',
    });
    recordPlayEvent({
      type: 'widget_event',
      widget: 'equation',
      action: 'undo',
    });
    recordPlayEvent({
      type: 'story_event',
      event: 'monster_win',
      detail: 'm1:overkill',
    });

    // Reload from localStorage to prove persistence
    resetPlayLogCache();
    const events = getPlayEvents();
    expect(events.length).toBe(10);

    const summary = summarizePlayLog(events);
    expect(summary.sessionCount).toBe(1);
    expect(summary.totalAttempts).toBe(3);
    expect(summary.correctAttempts).toBe(2);
    expect(summary.firstTryAccuracyPct).toBe(50);
    expect(summary.pureMathAttempts).toBe(1);
    expect(summary.storyModeAttempts).toBe(2);
    expect(summary.avgSolveSec).toBe(8);
    expect(summary.declines).toBe(1);
    expect(summary.hintsUsed).toBe(1);
    expect(summary.undosUsed).toBe(1);
    expect(summary.widgetErrors).toBe(1);
    expect(summary.storyMilestones.monster_win).toBe(1);

    // g7-equations must rank #1 friction hotspot (1 wrong + 1 decline*2 + 1 hard-skull*2 = 5)
    expect(summary.frictionHotspots[0].spellId).toBe('g7-equations');
    expect(summary.frictionHotspots[0].frictionScore).toBe(5);
    expect(summary.widgetHotspots.some((w) => w.key === 'equation:error:resolve:bracket')).toBe(true);
    expect(summary.trackStats.some((t) => t.trackId === 'algebra')).toBe(true);

    // Export payload includes schemaVersion, summary, pacingSnapshot & raw events
    const exp = buildPlayLogExport('test-1', { collarLevel: 2 });
    expect(exp.schemaVersion).toBe(1);
    expect(exp.appVersion).toBe('test-1');
    expect(exp.pacingSnapshot).toEqual({ collarLevel: 2 });
    expect(exp.events.length).toBe(10);

    clearPlayLog();
    expect(getPlayEvents().length).toBe(0);
  });

  it('caps the ring buffer at MAX_PLAY_LOG_EVENTS without unbounded storage growth', () => {
    for (let i = 0; i < MAX_PLAY_LOG_EVENTS + 35; i++) {
      recordPlayEvent({
        type: 'widget_event',
        widget: 'written-div',
        action: 'error',
        detail: `step-${i}`,
      });
    }
    const events = getPlayEvents();
    expect(events.length).toBe(MAX_PLAY_LOG_EVENTS);
    const last = events[events.length - 1];
    expect(last.type === 'widget_event' && last.detail).toBe(`step-${MAX_PLAY_LOG_EVENTS + 34}`);
  });
});
