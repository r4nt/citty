import { getTrackForSpellId } from '../math/curriculum';
import type { IntensityLevel, SkullRating } from '../math/types';

export const PLAY_LOG_STORAGE_KEY = 'citty_play_log_v1';
export const MAX_PLAY_LOG_EVENTS = 1000;

export type RiddleContext =
  | 'dummy'
  | 'monster'
  | 'miniboss'
  | 'boss1'
  | 'boss2'
  | 'codelock'
  | 'sandbox';

export type PlayEventPayload =
  | {
      type: 'session_start';
      lang: 'de' | 'en';
      isTouch: boolean;
      viewportW: number;
      viewportH: number;
      appVersion: string;
    }
  | {
      type: 'lesson_view';
      spellId: string;
      cardIndex: number;
      totalCards: number;
    }
  | {
      type: 'lesson_nav';
      action: 'easier' | 'harder' | 'branch' | 'decline';
      fromSpellId: string;
      toSpellId?: string;
    }
  | {
      type: 'riddle_attempt';
      spellId: string;
      intensity: IntensityLevel;
      storyMode: boolean;
      context: RiddleContext;
      correct: boolean;
      attemptNum: number;
      elapsedMs: number;
      note?: string;
    }
  | {
      type: 'riddle_rated';
      spellId: string;
      intensity: IntensityLevel;
      storyMode: boolean;
      rating: SkullRating | 'declined';
      solveSec: number;
      retries: number;
    }
  | {
      type: 'widget_event';
      widget: 'equation' | 'written-div' | 'written-mult';
      action:
        | 'error'
        | 'hint'
        | 'undo'
        | 'guide_toggle'
        | 'demo_step'
        | 'write_error'
        | 'write_ok'
        | 'mode_switch'
        | 'direct_ok'
        | 'direct_error';
      detail?: string;
    }
  | {
      type: 'story_event';
      event:
        | 'collar_enchanted'
        | 'monster_win'
        | 'miniboss_win'
        | 'boss1_win'
        | 'boss1_fail'
        | 'chapter2_start'
        | 'codelock_broken'
        | 'boss2_win'
        | 'boss2_fail'
        | 'cosmetic_bought'
        | 'story_reset';
      detail?: string;
    };

export type PlayEvent = PlayEventPayload & {
  /** ISO-8601 UTC timestamp */
  ts: string;
  /** Random anonymous ID generated fresh per browser tab load (no PII) */
  sid: string;
};

export interface SpellFrictionStat {
  spellId: string;
  attempts: number;
  correct: number;
  wrong: number;
  declines: number;
  avgSolveSec: number | null;
  storyAttempts: number;
  skullCounts: [number, number, number];
  frictionScore: number;
}

export interface WidgetFrictionStat {
  key: string;
  widget: 'equation' | 'written-div' | 'written-mult';
  action: string;
  detail: string;
  count: number;
}

export interface TrackSummaryStat {
  trackId: string;
  attempts: number;
  correct: number;
  accuracyPct: number;
  avgSolveSec: number | null;
}

export interface PlayLogSummary {
  totalEvents: number;
  sessionCount: number;
  firstEventAt: string | null;
  lastEventAt: string | null;
  totalAttempts: number;
  correctAttempts: number;
  firstTryAttempts: number;
  firstTryCorrect: number;
  firstTryAccuracyPct: number | null;
  pureMathAttempts: number;
  storyModeAttempts: number;
  avgSolveSec: number | null;
  declines: number;
  hintsUsed: number;
  undosUsed: number;
  widgetErrors: number;
  storyMilestones: Record<string, number>;
  frictionHotspots: SpellFrictionStat[];
  widgetHotspots: WidgetFrictionStat[];
  trackStats: TrackSummaryStat[];
}

export interface PlayLogExport {
  schemaVersion: 1;
  exportedAt: string;
  appVersion: string;
  summary: PlayLogSummary;
  pacingSnapshot?: Record<string, unknown>;
  events: PlayEvent[];
}

function makeSessionId(): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `s_${Date.now().toString(36)}_${rand}`;
}

let currentSessionId = makeSessionId();
let memoryCache: PlayEvent[] | null = null;

function readStorage(): PlayEvent[] {
  if (memoryCache !== null) return memoryCache;
  try {
    const raw =
      typeof localStorage !== 'undefined' && typeof localStorage.getItem === 'function'
        ? localStorage.getItem(PLAY_LOG_STORAGE_KEY)
        : null;
    if (!raw) {
      memoryCache = [];
      return memoryCache;
    }
    const parsed = JSON.parse(raw);
    memoryCache = Array.isArray(parsed) ? (parsed as PlayEvent[]) : [];
    return memoryCache;
  } catch {
    memoryCache = [];
    return memoryCache;
  }
}

function writeStorage(events: PlayEvent[]): void {
  memoryCache = events;
  try {
    if (typeof localStorage !== 'undefined' && typeof localStorage.setItem === 'function') {
      localStorage.setItem(PLAY_LOG_STORAGE_KEY, JSON.stringify(events));
    }
  } catch {
    // Ignore storage quota or private-mode errors gracefully
  }
}

/** Records a strictly local, privacy-safe gameplay event into the ring buffer. */
export function recordPlayEvent(payload: PlayEventPayload): PlayEvent {
  const ev: PlayEvent = {
    ...payload,
    ts: new Date().toISOString(),
    sid: currentSessionId,
  };
  const existing = readStorage();
  const next =
    existing.length >= MAX_PLAY_LOG_EVENTS
      ? [...existing.slice(existing.length - MAX_PLAY_LOG_EVENTS + 1), ev]
      : [...existing, ev];
  writeStorage(next);
  return ev;
}

export function getPlayEvents(): PlayEvent[] {
  return [...readStorage()];
}

export function clearPlayLog(): void {
  currentSessionId = makeSessionId();
  writeStorage([]);
}

/** Resets in-memory cache (useful in unit tests when localStorage is swapped/cleared). */
export function resetPlayLogCache(): void {
  memoryCache = null;
  currentSessionId = makeSessionId();
}

/** Computes an actionable summary of pacing, accuracy, and UX friction from logged events. */
export function summarizePlayLog(events: readonly PlayEvent[]): PlayLogSummary {
  const sessions = new Set<string>();
  let totalAttempts = 0;
  let correctAttempts = 0;
  let firstTryAttempts = 0;
  let firstTryCorrect = 0;
  let pureMathAttempts = 0;
  let storyModeAttempts = 0;
  let solveSumSec = 0;
  let solveCount = 0;
  let declines = 0;
  let hintsUsed = 0;
  let undosUsed = 0;
  let widgetErrors = 0;

  const storyMilestones: Record<string, number> = {};
  const spellMap = new Map<
    string,
    {
      attempts: number;
      correct: number;
      wrong: number;
      declines: number;
      solveSum: number;
      solveCount: number;
      storyAttempts: number;
      skullCounts: [number, number, number];
    }
  >();
  const widgetMap = new Map<
    string,
    { widget: 'equation' | 'written-div' | 'written-mult'; action: string; detail: string; count: number }
  >();
  const trackMap = new Map<
    string,
    { attempts: number; correct: number; solveSum: number; solveCount: number }
  >();

  const ensureSpell = (spellId: string) => {
    let entry = spellMap.get(spellId);
    if (!entry) {
      entry = {
        attempts: 0,
        correct: 0,
        wrong: 0,
        declines: 0,
        solveSum: 0,
        solveCount: 0,
        storyAttempts: 0,
        skullCounts: [0, 0, 0],
      };
      spellMap.set(spellId, entry);
    }
    return entry;
  };

  for (const ev of events) {
    sessions.add(ev.sid);

    if (ev.type === 'lesson_nav' && ev.action === 'decline') {
      declines++;
      ensureSpell(ev.fromSpellId).declines++;
    } else if (ev.type === 'riddle_attempt') {
      totalAttempts++;
      if (ev.correct) correctAttempts++;
      if (ev.attemptNum <= 1) {
        firstTryAttempts++;
        if (ev.correct) firstTryCorrect++;
      }
      if (ev.storyMode) storyModeAttempts++;
      else pureMathAttempts++;

      const sp = ensureSpell(ev.spellId);
      sp.attempts++;
      if (ev.storyMode) sp.storyAttempts++;
      if (ev.correct) {
        sp.correct++;
        const sec = Math.max(0.2, ev.elapsedMs / 1000);
        sp.solveSum += sec;
        sp.solveCount++;
        solveSumSec += sec;
        solveCount++;
      } else {
        sp.wrong++;
      }

      const trackInfo = getTrackForSpellId(ev.spellId);
      if (trackInfo) {
        const tid = trackInfo.track.id;
        let tr = trackMap.get(tid);
        if (!tr) {
          tr = { attempts: 0, correct: 0, solveSum: 0, solveCount: 0 };
          trackMap.set(tid, tr);
        }
        tr.attempts++;
        if (ev.correct) {
          tr.correct++;
          tr.solveSum += Math.max(0.2, ev.elapsedMs / 1000);
          tr.solveCount++;
        }
      }
    } else if (ev.type === 'riddle_rated') {
      const sp = ensureSpell(ev.spellId);
      if (ev.rating === 'declined') {
        // Counted here only if not already logged via lesson_nav decline
      } else {
        sp.skullCounts[ev.rating]++;
      }
    } else if (ev.type === 'widget_event') {
      if (ev.action === 'hint') hintsUsed++;
      else if (ev.action === 'undo') undosUsed++;
      else if (ev.action === 'error' || ev.action === 'write_error' || ev.action === 'direct_error') widgetErrors++;

      const detail = ev.detail ?? '';
      const key = `${ev.widget}:${ev.action}${detail ? `:${detail}` : ''}`;
      const existing = widgetMap.get(key);
      if (existing) existing.count++;
      else widgetMap.set(key, { widget: ev.widget, action: ev.action, detail, count: 1 });
    } else if (ev.type === 'story_event') {
      storyMilestones[ev.event] = (storyMilestones[ev.event] ?? 0) + 1;
    }
  }

  const frictionHotspots: SpellFrictionStat[] = [...spellMap.entries()]
    .map(([spellId, s]) => ({
      spellId,
      attempts: s.attempts,
      correct: s.correct,
      wrong: s.wrong,
      declines: s.declines,
      avgSolveSec: s.solveCount > 0 ? Math.round((s.solveSum / s.solveCount) * 10) / 10 : null,
      storyAttempts: s.storyAttempts,
      skullCounts: s.skullCounts,
      frictionScore: s.wrong + s.declines * 2 + s.skullCounts[2] * 2,
    }))
    .sort((a, b) => b.frictionScore - a.frictionScore || b.attempts - a.attempts);

  const widgetHotspots: WidgetFrictionStat[] = [...widgetMap.entries()]
    .map(([key, w]) => ({ key, ...w }))
    .sort((a, b) => b.count - a.count);

  const trackStats: TrackSummaryStat[] = [...trackMap.entries()]
    .map(([trackId, t]) => ({
      trackId,
      attempts: t.attempts,
      correct: t.correct,
      accuracyPct: t.attempts > 0 ? Math.round((t.correct / t.attempts) * 100) : 0,
      avgSolveSec: t.solveCount > 0 ? Math.round((t.solveSum / t.solveCount) * 10) / 10 : null,
    }))
    .sort((a, b) => b.attempts - a.attempts);

  return {
    totalEvents: events.length,
    sessionCount: sessions.size,
    firstEventAt: events.length > 0 ? events[0].ts : null,
    lastEventAt: events.length > 0 ? events[events.length - 1].ts : null,
    totalAttempts,
    correctAttempts,
    firstTryAttempts,
    firstTryCorrect,
    firstTryAccuracyPct:
      firstTryAttempts > 0 ? Math.round((firstTryCorrect / firstTryAttempts) * 100) : null,
    pureMathAttempts,
    storyModeAttempts,
    avgSolveSec: solveCount > 0 ? Math.round((solveSumSec / solveCount) * 10) / 10 : null,
    declines,
    hintsUsed,
    undosUsed,
    widgetErrors,
    storyMilestones,
    frictionHotspots,
    widgetHotspots,
    trackStats,
  };
}

/** Builds a clean, self-contained JSON export payload ready for download or clipboard sharing. */
export function buildPlayLogExport(
  appVersion: string,
  pacingSnapshot?: Record<string, unknown>,
): PlayLogExport {
  const events = getPlayEvents();
  return {
    schemaVersion: 1,
    exportedAt: new Date().toISOString(),
    appVersion,
    summary: summarizePlayLog(events),
    pacingSnapshot,
    events,
  };
}

/** Triggers a browser file download of the serialized play log JSON (100% client-side). */
export function downloadPlayLogJson(exportObj: PlayLogExport): string {
  const json = JSON.stringify(exportObj, null, 2);
  const stamp = exportObj.exportedAt.slice(0, 16).replace(/[:T]/g, '-');
  const filename = `citty-play-log-${stamp}.json`;

  if (typeof document !== 'undefined' && typeof URL !== 'undefined' && typeof URL.createObjectURL === 'function') {
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  return filename;
}
