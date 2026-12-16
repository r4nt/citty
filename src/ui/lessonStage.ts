import { recordPlayEvent } from '../game/telemetry';
import { getLang, pick, UI_STRINGS } from '../i18n/strings';
import {
  CURRICULUM_SPELLS,
  findGlobalSpellIndex,
  getBranchingNextPaths,
  getTrackForSpellId,
  SKILL_TRACKS,
  SkillTrackId,
} from '../math/curriculum';
import type { AdaptivePacingEngine } from '../math/pacing';
import {
  BOSS_WEAKNESS_MULT,
  computeScaledSpellPower,
  getSpellAffinity,
  MONSTER_WEAKNESS_MULT,
  MonsterAffinityProfile,
} from '../math/scaling';
import type { InputKind, SpellDef } from '../math/types';
import { renderDiagramSVG } from './diagrams';
import { createEquationSolverWidget } from './equationSolver';
import {
  extractLumiaSpeech,
  formatLessonCard,
  getTeacherProfile,
  preventAwkwardMathBreaks,
} from './lessonFormatter';
import type { StructuredInputWidget } from './mathInput';

/** True for interactive widgets that render the equation/problem themselves (avoid duplicate `.riddle-expression`). */
export function isInteractiveMathKind(kind: InputKind): boolean {
  return kind === 'equation' || kind === 'written-div' || kind === 'written-mult';
}

export interface TrackPickerOptions {
  pacing: AdaptivePacingEngine;
  activeSpellId: string;
  expanded: boolean;
  mode: 'topic' | 'spell';
  onToggleExpanded: (next: boolean) => void;
  onSelectTrack: (spellIndex: number, intensity: -1 | 0 | 1 | 2) => void;
  trailingEl?: HTMLElement;
  /** Optional active battle affinity so chips highlight 💥 Weak and dim 🛡️ Immune tracks! */
  affinity?: MonsterAffinityProfile;
  isBoss?: boolean;
}

/**
 * Compact 1-line Track Selector pill that expands the 11-track drawer on demand,
 * keeping Learn, Dummy, and Battle screens calm and above-the-fold on mobile!
 */
export function renderCollapsibleTrackPicker(opts: TrackPickerOptions): HTMLElement {
  const lang = getLang();
  const wrap = document.createElement('div');
  wrap.className = 'track-picker-wrap';

  const summaries = opts.pacing.getTrackSummaries(CURRICULUM_SPELLS);
  const activeTrack = getTrackForSpellId(opts.activeSpellId);
  const activeSummary = summaries.find((s) => s.track.id === activeTrack?.track.id) ?? summaries[0];
  const activeAff = getSpellAffinity(opts.activeSpellId, opts.affinity);
  const activeAffBadge =
    activeAff === 'weak'
      ? ` <span class="track-aff-badge weak">💥 ${opts.isBoss ? '2×' : '1.5×'}</span>`
      : activeAff === 'immune'
        ? ` <span class="track-aff-badge immune">🛡️ ${lang === 'de' ? 'Immun' : 'Immune'}</span>`
        : '';

  const bar = document.createElement('div');
  bar.className = 'track-picker-bar';

  const toggleBtn = document.createElement('button');
  toggleBtn.type = 'button';
  toggleBtn.className = `track-picker-trigger ${opts.expanded ? 'open' : ''}`;
  toggleBtn.style.setProperty('--track-color', activeSummary.track.color);
  const label =
    opts.mode === 'spell'
      ? pick(activeSummary.track.spellName, lang)
      : pick(activeSummary.track.name, lang);
  const switchLabel =
    opts.mode === 'spell'
      ? lang === 'de'
        ? 'Zauber'
        : 'Spell'
      : lang === 'de'
        ? 'Thema'
        : 'Topic';
  toggleBtn.innerHTML = `
    <span class="track-picker-current">${activeSummary.track.icon} <strong>${label}</strong> <span class="track-picker-lv">${lang === 'de' ? 'St.' : 'Lv.'} ${activeSummary.progress.rungIndex + 1}/${activeSummary.track.spellIds.length}</span>${activeAffBadge}</span>
    <span class="track-picker-caret">${switchLabel} ${opts.expanded ? '▴' : '▾'}</span>
  `;
  toggleBtn.addEventListener('click', () => opts.onToggleExpanded(!opts.expanded));
  bar.appendChild(toggleBtn);

  if (opts.trailingEl) {
    bar.appendChild(opts.trailingEl);
  }
  wrap.appendChild(bar);

  if (opts.expanded) {
    const grid = document.createElement('div');
    grid.className =
      opts.mode === 'spell' ? 'track-dashboard track-dashboard-compact' : 'track-dashboard';
    for (const s of summaries) {
      const isCurrent = activeTrack?.track.id === s.track.id;
      const chipAff = opts.affinity
        ? opts.affinity.immuneTracks.includes(s.track.id)
          ? 'immune'
          : opts.affinity.weakTracks.includes(s.track.id)
            ? 'weak'
            : 'neutral'
        : 'neutral';
      const chip = document.createElement('button');
      chip.type = 'button';
      chip.className = `track-chip ${isCurrent ? 'active' : ''} ${chipAff === 'weak' ? 'track-chip-weak' : chipAff === 'immune' ? 'track-chip-immune' : ''}`;
      chip.style.setProperty('--track-color', s.track.color);
      const chipName = opts.mode === 'spell' ? pick(s.track.spellName, lang) : pick(s.track.name, lang);
      let meta: string;
      if (opts.mode === 'spell') {
        if (chipAff === 'immune') {
          meta = `🛡️ ${lang === 'de' ? 'Immun' : 'Immune'}`;
        } else if (chipAff === 'weak') {
          const weakPower = computeScaledSpellPower(s.currentSpell.basePower, s.progress.intensity, {
            affinity: 'weak',
            isBoss: opts.isBoss,
          });
          meta = `💥 ⚡ ${weakPower} (${opts.isBoss ? '2×' : '1.5×'})`;
        } else {
          meta = `${lang === 'de' ? 'St.' : 'Lv.'} ${s.progress.rungIndex + 1}/${s.track.spellIds.length} · ⚡ ${s.battlePower}`;
        }
      } else {
        meta = `${lang === 'de' ? 'St.' : 'Lv.'} ${s.progress.rungIndex + 1}/${s.track.spellIds.length} · ${pick(UI_STRINGS.gradeLabel, lang)} ${s.currentSpell.grade}`;
      }
      chip.innerHTML = `
        <span class="track-chip-top">${s.track.icon} <strong>${chipName}</strong></span>
        <span class="track-chip-meta">${meta}</span>
      `;
      chip.addEventListener('click', () => {
        opts.onToggleExpanded(false);
        opts.onSelectTrack(s.currentSpellIndex, s.progress.intensity);
      });
      grid.appendChild(chip);
    }
    wrap.appendChild(grid);
  }

  return wrap;
}

/**
 * Compact 1-line Monster/Boss Affinity Strip showing 💥 Weaknesses & 🛡️ Immunities/Shields!
 */
export function renderBattleAffinityStrip(
  affinity: MonsterAffinityProfile,
  isBoss = false,
): HTMLElement {
  const lang = getLang();
  const strip = document.createElement('div');
  strip.className = 'affinity-strip';

  const trackLabel = (id: SkillTrackId) => {
    const t = SKILL_TRACKS.find((x) => x.id === id);
    return t ? `${t.icon} ${pick(t.spellName, lang)}` : id;
  };

  if (affinity.weakTracks.length > 0) {
    const mult = isBoss ? BOSS_WEAKNESS_MULT : MONSTER_WEAKNESS_MULT;
    const multTxt = lang === 'de' ? `${String(mult).replace('.', ',')}×` : `${mult}×`;
    const weakEl = document.createElement('span');
    weakEl.className = 'affinity-pill affinity-pill-weak';
    weakEl.textContent = `💥 ${lang === 'de' ? 'Schwach' : 'Weak'} (${multTxt}): ${affinity.weakTracks.map(trackLabel).join(', ')}`;
    strip.appendChild(weakEl);
  }

  if (affinity.immuneTracks.length > 0) {
    const immEl = document.createElement('span');
    immEl.className = 'affinity-pill affinity-pill-immune';
    const label = isBoss
      ? lang === 'de'
        ? 'Schild'
        : 'Shielded'
      : lang === 'de'
        ? 'Immun'
        : 'Immune';
    immEl.textContent = `🛡️ ${label}: ${affinity.immuneTracks.map(trackLabel).join(', ')}`;
    strip.appendChild(immEl);
  }

  return strip;
}

/**
 * Shown when the player selects a spell that the current monster/boss is 🛡️ IMMUNE to,
 * offering 1-tap quick switches to 💥 Weak (or unshielded) spells!
 */
export function renderImmuneGate(opts: {
  enemyName: string;
  spellId: string;
  affinity: MonsterAffinityProfile;
  pacing: AdaptivePacingEngine;
  isBoss?: boolean;
  onSelectTrack: (spellIndex: number, intensity: -1 | 0 | 1 | 2) => void;
}): HTMLElement {
  const lang = getLang();
  const box = document.createElement('div');
  box.className = 'immune-gate-card';

  const activeTrack = getTrackForSpellId(opts.spellId);
  const activeName = activeTrack
    ? `${activeTrack.track.icon} ${pick(activeTrack.track.spellName, lang)}`
    : '';

  const title = document.createElement('div');
  title.className = 'immune-gate-title';
  title.textContent = opts.isBoss
    ? lang === 'de'
      ? `🛡️ ${opts.enemyName} hat einen Schild gegen ${activeName} gebildet!`
      : `🛡️ ${opts.enemyName} raised a shield against ${activeName}!`
    : lang === 'de'
      ? `🛡️ ${opts.enemyName} ist immun gegen ${activeName}!`
      : `🛡️ ${opts.enemyName} is immune to ${activeName}!`;
  box.appendChild(title);

  const sub = document.createElement('div');
  sub.className = 'immune-gate-sub';
  sub.textContent =
    lang === 'de'
      ? 'Wechsle zu einem Zauber, der durch den Schild bricht:'
      : 'Switch to a spell that breaks through the shield:';
  box.appendChild(sub);

  const summaries = opts.pacing.getTrackSummaries(CURRICULUM_SPELLS);
  const weakOptions = summaries.filter(
    (s) =>
      opts.affinity.weakTracks.includes(s.track.id) &&
      !opts.affinity.immuneTracks.includes(s.track.id),
  );
  const fallbackOptions =
    weakOptions.length > 0
      ? weakOptions
      : summaries.filter((s) => !opts.affinity.immuneTracks.includes(s.track.id)).slice(0, 3);

  const row = document.createElement('div');
  row.className = 'immune-switch-row';
  for (const s of fallbackOptions) {
    const isWeak = opts.affinity.weakTracks.includes(s.track.id);
    const dmg = computeScaledSpellPower(s.currentSpell.basePower, s.progress.intensity, {
      affinity: isWeak ? 'weak' : 'neutral',
      isBoss: opts.isBoss,
    });
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'primary-btn immune-switch-btn';
    btn.textContent = `${isWeak ? '💥 ' : ''}${s.track.icon} ${pick(s.track.spellName, lang)} (⚡ ${dmg})`;
    btn.addEventListener('click', () => opts.onSelectTrack(s.currentSpellIndex, s.progress.intensity));
    row.appendChild(btn);
  }
  box.appendChild(row);
  return box;
}

export interface CharacterLessonOptions {
  spell: SpellDef;
  cardIndex: number;
  container: HTMLElement;
  /** Optional "← Pick Another" button (used in Story Mode when picking from teacher cards) */
  onPickAnother?: () => void;
  onCardIndexChange: (nextCardIndex: number) => void;
  /** Called when user clicks "← Easier Lesson" or "Harder Lesson →" on the track bar */
  onJumpToRung: (nextGlobalSpellIndex: number) => void;
  /** Called when user clicks "Too hard, smaller steps" */
  onDecline: () => void;
  /** Called when user finishes the last card and clicks "Try on Training Dummy!" */
  onTryDummy: () => void;
  learnedSpellIds?: ReadonlySet<string>;
  onSoundSuccess?: () => void;
  /** Returns any active interactive widget (e.g. teacher-demo equation solver) so caller can dispose it */
  onRegisterInput?: (handle: StructuredInputWidget) => void;
  /** Optional feedback banner (e.g. "Stepped down to an easier step!") */
  feedback?: { kind: 'info' | 'error' | 'success'; text: string } | null;
}

/**
 * Shared conversational character lesson view used by both Story Mode and the Spellbook.
 * Features:
 *  - Track Ladder Bar at the top to jump directly to an Easier or Harder Lesson in this track
 *  - Teacher character portrait + warm conversational speech bubble (bite-sized lines, never a wall of text)
 *  - Magic Chalkboard callout for worked math examples + diagrams / live Teacher Walkthroughs
 *  - Lumia the Fairy's own speech bubble reacting & taking notes for her Fairy Mathmagic Test
 */
export function renderCharacterLessonStage(opts: CharacterLessonOptions): void {
  const lang = getLang();
  const { spell, cardIndex, container } = opts;
  const totalCards = spell.explanationCards.length;
  const safeIdx = Math.max(0, Math.min(totalCards - 1, cardIndex));
  recordPlayEvent({
    type: 'lesson_view',
    spellId: spell.id,
    cardIndex: safeIdx,
    totalCards,
  });
  const card = spell.explanationCards[safeIdx];
  const profile = getTeacherProfile(spell.teacherName);
  const trackInfo = getTrackForSpellId(spell.id);

  // 1. Unified compact Lesson Top Bar: ← Easier | Step dots & Track | Harder →
  let ceilingHarderIdx = -1;
  const dotsHtml = Array.from({ length: totalCards }, (_, i) => {
    const cls = i === safeIdx ? 'active' : i < safeIdx ? 'done' : '';
    return `<span class="lesson-dot ${cls}"></span>`;
  }).join('');

  if (trackInfo) {
    const { track, rungIndex } = trackInfo;
    const easierId = rungIndex > 0 ? track.spellIds[rungIndex - 1] : null;
    const harderId = rungIndex < track.spellIds.length - 1 ? track.spellIds[rungIndex + 1] : null;
    const easierIdx = easierId ? findGlobalSpellIndex(CURRICULUM_SPELLS, easierId) : -1;
    const harderIdx = harderId ? findGlobalSpellIndex(CURRICULUM_SPELLS, harderId) : -1;
    ceilingHarderIdx = harderIdx;

    const navBar = document.createElement('div');
    navBar.className = 'lesson-rung-nav';
    navBar.style.setProperty('--track-color', track.color);

    const easierBtn = document.createElement('button');
    easierBtn.type = 'button';
    easierBtn.className = 'lesson-rung-btn';
    easierBtn.disabled = easierIdx < 0;
    if (easierIdx >= 0) {
      const prevName = pick(CURRICULUM_SPELLS[easierIdx].name, lang);
      easierBtn.title = prevName;
      easierBtn.innerHTML = `<span class="lesson-rung-dir">← ${lang === 'de' ? 'Leichter' : 'Easier'}</span><span class="lesson-rung-sub">${prevName}</span>`;
      easierBtn.addEventListener('click', () => {
        recordPlayEvent({
          type: 'lesson_nav',
          action: 'easier',
          fromSpellId: spell.id,
          toSpellId: easierId ?? undefined,
        });
        opts.onJumpToRung(easierIdx);
      });
    } else {
      easierBtn.innerHTML = `<span class="lesson-rung-dir">← ${lang === 'de' ? 'Start' : 'Start'}</span>`;
    }

    const levelBadge = document.createElement('div');
    levelBadge.className = 'lesson-rung-center';
    levelBadge.innerHTML = `
      <span class="lesson-rung-cat">${track.icon} ${pick(track.name, lang)}</span>
      <div class="lesson-dots-inline">${dotsHtml}<span class="lesson-rung-meta">${safeIdx + 1}/${totalCards}</span></div>
    `;

    const harderBtn = document.createElement('button');
    harderBtn.type = 'button';
    harderBtn.className = 'lesson-rung-btn lesson-rung-btn-up';
    harderBtn.disabled = harderIdx < 0;
    if (harderIdx >= 0) {
      const nextName = pick(CURRICULUM_SPELLS[harderIdx].name, lang);
      harderBtn.title = nextName;
      harderBtn.innerHTML = `<span class="lesson-rung-dir">${lang === 'de' ? 'Schwerer' : 'Harder'} →</span><span class="lesson-rung-sub">${nextName}</span>`;
      harderBtn.addEventListener('click', () => {
        recordPlayEvent({
          type: 'lesson_nav',
          action: 'harder',
          fromSpellId: spell.id,
          toSpellId: harderId ?? undefined,
        });
        opts.onJumpToRung(harderIdx);
      });
    } else {
      harderBtn.innerHTML = `<span class="lesson-rung-dir">${lang === 'de' ? 'Max.' : 'Top'} ✓</span>`;
    }

    navBar.append(easierBtn, levelBadge, harderBtn);
    container.appendChild(navBar);
  } else {
    const stepRow = document.createElement('div');
    stepRow.className = 'lesson-step-row';
    stepRow.innerHTML = `
      <div class="lesson-step-badge">${pick(UI_STRINGS.stepOf, lang)} ${safeIdx + 1} / ${totalCards}</div>
      <div class="lesson-dots">${dotsHtml}</div>
    `;
    container.appendChild(stepRow);
  }

  // 3. Teacher Character Dialogue Row (Portrait + Speech Bubble)
  const dialogueRow = document.createElement('div');
  dialogueRow.className = 'lesson-character-row';
  dialogueRow.style.setProperty('--char-accent', profile.accent);

  const portraitWrap = document.createElement('div');
  portraitWrap.className = 'lesson-avatar-col';
  portraitWrap.innerHTML = `
    <div class="lesson-avatar" aria-hidden="true">${profile.avatar}</div>
    <div class="lesson-speaker-tag">${pick(spell.teacherName, lang).split('(')[0].trim()}</div>
  `;

  const bubble = document.createElement('div');
  bubble.className = 'lesson-speech-bubble';

  // Character personality opener on card 0 (or gentle bridge on later cards without equationDemo)
  if (!card.equationDemo) {
    const cue = document.createElement('div');
    cue.className = 'lesson-voice-cue';
    cue.textContent = pick(safeIdx === 0 ? profile.opener : profile.followUp, lang);
    bubble.appendChild(cue);
  }

  // Bite-sized spoken lines instead of one dense paragraph
  const formatted = formatLessonCard(card, lang);
  const beatsWrap = document.createElement('div');
  beatsWrap.className = 'lesson-beats';
  for (const line of formatted.lines) {
    const p = document.createElement('p');
    p.className = 'lesson-beat-line';
    p.textContent = line;
    beatsWrap.appendChild(p);
  }
  bubble.appendChild(beatsWrap);

  // Magic Chalkboard callout for worked math examples!
  if (formatted.examples.length > 0) {
    const board = document.createElement('div');
    board.className = 'lesson-chalkboard';
    const boardLabel = document.createElement('div');
    boardLabel.className = 'lesson-chalkboard-label';
    boardLabel.textContent = lang === 'de' ? '✨ Zaubertafel' : '✨ Magic Chalkboard';
    board.appendChild(boardLabel);
    for (const ex of formatted.examples) {
      const exEl = document.createElement('div');
      exEl.className = 'lesson-chalkboard-expr';
      exEl.textContent = preventAwkwardMathBreaks(ex);
      board.appendChild(exEl);
    }
    bubble.appendChild(board);
  }

  dialogueRow.append(portraitWrap, bubble);
  container.appendChild(dialogueRow);

  // 4. Visual Diagram (if present)
  if (card.diagram) {
    const diagWrap = document.createElement('div');
    diagWrap.className = 'diagram-box';
    diagWrap.innerHTML = renderDiagramSVG(card.diagram, lang);
    container.appendChild(diagWrap);
  }

  // 5. Interactive Teacher Walkthrough Equation Demo (if present)
  if (card.equationDemo) {
    const handle = createEquationSolverWidget(
      card.equationDemo,
      lang,
      () => {
        opts.onSoundSuccess?.();
      },
      {
        mode: 'teacher-demo',
        teacherName: pick(spell.teacherName, lang),
      },
    );
    opts.onRegisterInput?.(handle);
    container.appendChild(handle.element);
  }

  // 6. Lumia the Fairy's reaction bubble (explicit reaction on any card, or fairyCheckNote on final card!)
  const lumiaSource = card.lumiaReaction ?? (safeIdx === totalCards - 1 ? spell.fairyCheckNote : null);
  if (lumiaSource) {
    const lumiaRow = document.createElement('div');
    lumiaRow.className = 'lesson-lumia-row';
    lumiaRow.innerHTML = `
      <div class="lesson-lumia-bubble">
        <div class="lesson-lumia-name">✨ ${lang === 'de' ? 'Lumia (notiert es für ihren Feen-Test)' : 'Lumia (jotting notes for her Fairy Test)'}</div>
        <div class="lesson-lumia-text">${extractLumiaSpeech(lumiaSource, lang)}</div>
      </div>
      <div class="lesson-lumia-avatar" aria-hidden="true">🧚</div>
    `;
    container.appendChild(lumiaRow);
  }

  if (opts.feedback) {
    const fb = document.createElement('div');
    fb.className = `math-feedback ${opts.feedback.kind}`;
    fb.textContent = opts.feedback.text;
    container.appendChild(fb);
  }

  // 7. Lesson Action Footer (primary CTA prominent, decline tucked cleanly as quiet ghost button)
  const actions = document.createElement('div');
  actions.className = 'lesson-actions';

  if (opts.onPickAnother) {
    const backToChoose = document.createElement('button');
    backToChoose.type = 'button';
    backToChoose.className = 'ghost-link-btn';
    backToChoose.textContent = lang === 'de' ? '← Andere Wahl' : '← Pick Another';
    backToChoose.addEventListener('click', () => opts.onPickAnother?.());
    actions.appendChild(backToChoose);
  }

  const declineBtn = document.createElement('button');
  declineBtn.type = 'button';
  declineBtn.className = 'ghost-link-btn decline-btn';
  declineBtn.textContent = pick(UI_STRINGS.declineSpell, lang);
  declineBtn.addEventListener('click', () => {
    recordPlayEvent({
      type: 'lesson_nav',
      action: 'decline',
      fromSpellId: spell.id,
    });
    opts.onDecline();
  });
  actions.appendChild(declineBtn);

  if (safeIdx > 0) {
    const prevBtn = document.createElement('button');
    prevBtn.type = 'button';
    prevBtn.className = 'icon-btn';
    prevBtn.textContent = pick(UI_STRINGS.prevStep, lang);
    prevBtn.addEventListener('click', () => opts.onCardIndexChange(safeIdx - 1));
    actions.appendChild(prevBtn);
  }

  if (safeIdx < totalCards - 1) {
    const nextBtn = document.createElement('button');
    nextBtn.type = 'button';
    nextBtn.className = 'primary-btn';
    nextBtn.textContent = pick(UI_STRINGS.nextStep, lang);
    nextBtn.addEventListener('click', () => opts.onCardIndexChange(safeIdx + 1));
    actions.appendChild(nextBtn);
  } else {
    const tryBtn = document.createElement('button');
    tryBtn.type = 'button';
    tryBtn.className = 'primary-btn';
    tryBtn.textContent = pick(UI_STRINGS.tryOnDummy, lang);
    tryBtn.addEventListener('click', () => opts.onTryDummy());
    actions.appendChild(tryBtn);
  }

  container.appendChild(actions);

  // At a track ceiling, place branching Next Paths AFTER the lesson content (on the final card) so it never pushes the teacher down!
  if (trackInfo && ceilingHarderIdx < 0 && safeIdx === totalCards - 1) {
    const branchBar = renderBranchingPathsStrip(
      spell.id,
      opts.learnedSpellIds,
      (nextIdx) => opts.onJumpToRung(nextIdx),
    );
    if (branchBar) container.appendChild(branchBar);
  }
}

/**
 * Clean 2-pill segmented toggle separating pure numeric/algebra drills from
 * exam-style Story Puzzles (Sachaufgaben) on the Training Dummy!
 */
export function renderPracticeModeToggle(
  storyMode: boolean,
  onChange: (nextStoryMode: boolean) => void,
): HTMLElement {
  const lang = getLang();
  const wrap = document.createElement('div');
  wrap.className = 'practice-mode-toggle';
  wrap.setAttribute('role', 'group');

  const mathBtn = document.createElement('button');
  mathBtn.type = 'button';
  mathBtn.className = `practice-mode-pill ${!storyMode ? 'active' : ''}`;
  mathBtn.textContent = lang === 'de' ? '🔢 Rechnen' : '🔢 Pure Math';
  mathBtn.addEventListener('click', () => {
    if (storyMode) onChange(false);
  });

  const storyBtn = document.createElement('button');
  storyBtn.type = 'button';
  storyBtn.className = `practice-mode-pill ${storyMode ? 'active active-story' : ''}`;
  storyBtn.textContent = lang === 'de' ? '📖 Textaufgabe (+30% ⚡)' : '📖 Story Puzzle (+30% ⚡)';
  storyBtn.addEventListener('click', () => {
    if (!storyMode) onChange(true);
  });

  wrap.append(mathBtn, storyBtn);
  return wrap;
}

/**
 * Shown whenever the player hits the ceiling (top rung/step) of a Skill Track,
 * offering 1-tap branching paths into connected tracks from the Skill Graph!
 */
export function renderBranchingPathsStrip(
  spellId: string,
  learnedSpellIds: ReadonlySet<string> | undefined,
  onSelectSpell: (nextGlobalSpellIndex: number) => void,
): HTMLElement | null {
  const paths = getBranchingNextPaths(spellId, CURRICULUM_SPELLS, learnedSpellIds, 4);
  if (paths.length === 0) return null;

  const lang = getLang();
  const box = document.createElement('div');
  box.className = 'next-paths-strip';

  const title = document.createElement('div');
  title.className = 'next-paths-title';
  title.textContent =
    lang === 'de'
      ? '✨ Ende dieses Pfads erreicht — weiter auf einem neuen Pfad:'
      : '✨ Track ceiling reached — branch into a next path:';
  box.appendChild(title);

  const row = document.createElement('div');
  row.className = 'next-paths-row';

  for (const p of paths) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'next-path-chip';
    btn.style.setProperty('--path-color', p.track.color);
    btn.innerHTML = `
      <span class="next-path-track">${p.track.icon} ${pick(p.track.name, lang)}</span>
      <span class="next-path-spell">${pick(p.spell.name, lang)} · ${pick(UI_STRINGS.gradeLabel, lang)} ${p.spell.grade} →</span>
    `;
    btn.addEventListener('click', () => {
      recordPlayEvent({
        type: 'lesson_nav',
        action: 'branch',
        fromSpellId: spellId,
        toSpellId: p.spell.id,
      });
      onSelectSpell(p.spellIndex);
    });
    row.appendChild(btn);
  }

  box.appendChild(row);
  return box;
}
