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
  formatLessonLineHtml,
  formatMathHtml,
  getTeacherProfile,
  splitChalkboardSteps,
} from './lessonFormatter';
import type { StructuredInputWidget } from './mathInput';

/** True for interactive widgets that render the equation/problem themselves (avoid duplicate `.riddle-expression`). */
export function isInteractiveMathKind(kind: InputKind): boolean {
  return kind === 'equation' || kind === 'written-div' || kind === 'written-mult';
}

/** True when an ExpectedAnswer renders its own interactive tile/equation board (including step-by-step terms). */
export function isInteractiveExpected(expected: { kind: InputKind; termTiles?: readonly unknown[] }): boolean {
  return isInteractiveMathKind(expected.kind) || Boolean(expected.kind === 'term' && expected.termTiles?.length);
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

  const summaries =
    opts.mode === 'spell'
      ? opts.pacing.getBattleTrackSummaries(CURRICULUM_SPELLS)
      : opts.pacing.getTrackSummaries(CURRICULUM_SPELLS);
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
      const spellTitle = pick(s.currentSpell.name, lang);
      let meta: string;
      if (opts.mode === 'spell') {
        if (chipAff === 'immune') {
          meta = `🛡️ ${lang === 'de' ? 'Immun' : 'Immune'}`;
        } else if (chipAff === 'weak') {
          const weakPower = computeScaledSpellPower(s.currentSpell.basePower, s.progress.intensity, {
            affinity: 'weak',
            isBoss: opts.isBoss,
          });
          meta = `${spellTitle} · 💥 ⚡ ${weakPower} (${opts.isBoss ? '2×' : '1.5×'})`;
        } else {
          meta = `${spellTitle} · ⚡ ${s.battlePower}`;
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

  const summaries = opts.pacing.getBattleTrackSummaries(CURRICULUM_SPELLS);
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
  onJumpToRung?: (nextGlobalSpellIndex: number) => void;
  /** Called when user clicks "Too hard, smaller steps" */
  onDecline?: () => void;
  /** Called when user finishes the last card and clicks "Try on Training Dummy!" */
  onTryDummy: () => void;
  /** Optional primary CTA on final lesson card: launch 3-gem Mastery Trial straight away! */
  onStartMasteryTrial?: () => void;
  /** Number of clean fast solves remaining to master this spell (1..3). */
  masteryRemaining?: number;
  /** Pure RPG Skill Tree mode: hide track-jumping ← Easier / Harder → buttons inside lessons */
  hideRungJump?: boolean;
  learnedSpellIds?: ReadonlySet<string>;
  /** Optional active Grade Range allowed spell IDs so Easier/Harder & Next Paths never leave the chosen grades. */
  allowedSpellIds?: ReadonlySet<string>;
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

  if (trackInfo && !opts.hideRungJump && opts.onJumpToRung) {
    const { track } = trackInfo;
    const effectiveIds = opts.allowedSpellIds
      ? track.spellIds.filter((id) => opts.allowedSpellIds!.has(id))
      : track.spellIds;
    const rungIndex = effectiveIds.indexOf(spell.id);
    const easierId = rungIndex > 0 ? effectiveIds[rungIndex - 1] : null;
    const harderId =
      rungIndex >= 0 && rungIndex < effectiveIds.length - 1 ? effectiveIds[rungIndex + 1] : null;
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
        opts.onJumpToRung?.(easierIdx);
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
        opts.onJumpToRung?.(harderIdx);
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

  // Bite-sized spoken lines with crisp visual lead + step beats instead of one running wall of text
  const formatted = formatLessonCard(card, lang);
  const beatsWrap = document.createElement('div');
  beatsWrap.className = 'lesson-beats';
  const multiBeats = formatted.lines.length >= 2;
  formatted.lines.forEach((line, idx) => {
    const p = document.createElement('p');
    p.className = multiBeats
      ? idx === 0
        ? 'lesson-beat-line lesson-beat-lead'
        : 'lesson-beat-line lesson-beat-step'
      : 'lesson-beat-line';
    p.innerHTML = formatLessonLineHtml(line);
    beatsWrap.appendChild(p);
  });
  bubble.appendChild(beatsWrap);

  // Magic Chalkboard callout: separate example cards + vertical step stacks for multi-arrow chains!
  if (formatted.examples.length > 0) {
    const board = document.createElement('div');
    board.className = 'lesson-chalkboard';
    const boardLabel = document.createElement('div');
    boardLabel.className = 'lesson-chalkboard-label';
    boardLabel.textContent = lang === 'de' ? '✨ Zaubertafel' : '✨ Magic Chalkboard';
    board.appendChild(boardLabel);

    const cardsWrap = document.createElement('div');
    cardsWrap.className = 'lesson-chalk-cards';
    for (const ex of formatted.examples) {
      const cardEl = document.createElement('div');
      cardEl.className = 'lesson-chalk-card';
      const steps = splitChalkboardSteps(ex);
      if (steps.length >= 2) {
        const stepsList = document.createElement('div');
        stepsList.className = 'lesson-chalk-steps';
        steps.forEach((stepText, stepIdx) => {
          const rowEl = document.createElement('div');
          const isFirst = stepIdx === 0;
          const isFinal = stepIdx === steps.length - 1 && steps.length >= 3;
          rowEl.className = `lesson-chalk-step ${
            isFirst ? 'lesson-chalk-step-start' : isFinal ? 'lesson-chalk-step-final' : ''
          }`;
          rowEl.innerHTML = isFirst
            ? `<span class="lesson-chalk-text">${formatMathHtml(stepText, true)}</span>`
            : `<span class="lesson-chalk-arrow" aria-hidden="true">→</span><span class="lesson-chalk-text">${formatMathHtml(stepText, true)}</span>`;
          stepsList.appendChild(rowEl);
        });
        cardEl.appendChild(stepsList);
      } else {
        const exEl = document.createElement('div');
        exEl.className = 'lesson-chalkboard-expr';
        exEl.innerHTML = formatMathHtml(ex, true);
        cardEl.appendChild(exEl);
      }
      cardsWrap.appendChild(cardEl);
    }
    board.appendChild(cardsWrap);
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

  if (opts.onPickAnother && !opts.hideRungJump) {
    const backToChoose = document.createElement('button');
    backToChoose.type = 'button';
    backToChoose.className = 'ghost-link-btn';
    backToChoose.textContent = lang === 'de' ? '← Andere Wahl' : '← Pick Another';
    backToChoose.addEventListener('click', () => opts.onPickAnother?.());
    actions.appendChild(backToChoose);
  }

  if (opts.onDecline && !opts.hideRungJump) {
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
      opts.onDecline?.();
    });
    actions.appendChild(declineBtn);
  }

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
  } else if (opts.onStartMasteryTrial) {
    const isAlreadyLearned = opts.learnedSpellIds?.has(spell.id) ?? false;
    const left = Math.max(1, Math.min(3, opts.masteryRemaining ?? 3));

    const hintEl = document.createElement('div');
    hintEl.className = 'lesson-cta-hint';
    hintEl.textContent =
      lang === 'de'
        ? '🎯 Probier es erst ganz in Ruhe aus (Tipps sind immer okay!) · ⚡ Kannst du das schon gut? Die 3× Meister-Prüfung schaltet direkt die nächsten Zauber frei!'
        : '🎯 Try it calmly first (hints are always okay!) · ⚡ Already know this well? Take the 3× Mastery Trial to unlock the next spells!';
    container.appendChild(hintEl);

    const masterBtn = document.createElement('button');
    masterBtn.type = 'button';
    masterBtn.className = 'icon-btn rpg-master-cta';
    masterBtn.textContent =
      left === 3
        ? lang === 'de'
          ? '⚡ Jetzt meistern (3× schnell)'
          : '⚡ Master Now (3× fast)'
        : lang === 'de'
          ? `⚡ Jetzt meistern (${left} übrig)`
          : `⚡ Master Now (${left} left)`;
    masterBtn.addEventListener('click', () => opts.onStartMasteryTrial?.());

    const practiceBtn = document.createElement('button');
    practiceBtn.type = 'button';
    practiceBtn.className = 'primary-btn rpg-practice-cta';
    practiceBtn.textContent = isAlreadyLearned
      ? lang === 'de'
        ? '🎯 Entspannt üben'
        : '🎯 Practice Spell'
      : lang === 'de'
        ? '🎯 Zauber ausprobieren!'
        : '🎯 Try the Spell!';
    practiceBtn.addEventListener('click', () => opts.onTryDummy());

    actions.append(practiceBtn, masterBtn);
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
  if (trackInfo && !opts.hideRungJump && opts.onJumpToRung && ceilingHarderIdx < 0 && safeIdx === totalCards - 1) {
    const branchBar = renderBranchingPathsStrip(
      spell.id,
      opts.learnedSpellIds,
      (nextIdx) => opts.onJumpToRung?.(nextIdx),
      opts.allowedSpellIds,
    );
    if (branchBar) container.appendChild(branchBar);
  }
}

export interface GradeRangeControlOptions {
  minGrade: number;
  maxGrade: number;
  variant: 'card' | 'inline';
  onChange: (minGrade: number, maxGrade: number) => void;
}

const GRADE_PRESETS: readonly { min: number; max: number; label: { de: string; en: string } }[] = [
  { min: 1, max: 2, label: { de: 'Kl. 1–2', en: 'Gr. 1–2' } },
  { min: 1, max: 4, label: { de: 'Grundschule (1–4)', en: 'Primary (1–4)' } },
  { min: 3, max: 5, label: { de: 'Kl. 3–5', en: 'Gr. 3–5' } },
  { min: 5, max: 7, label: { de: 'Kl. 5–7', en: 'Gr. 5–7' } },
  { min: 1, max: 7, label: { de: 'Alle (1–7)', en: 'All (1–7)' } },
];

/**
 * Bilingual Grade Range selector (From Grade 1..7 -> To Grade 1..7) used on both the
 * Prologue Start Screen and inside the Spellbook so players/parents/teachers can limit
 * spells to any lower & upper grade at any time!
 */
export function renderGradeRangeControl(opts: GradeRangeControlOptions): HTMLElement {
  const lang = getLang();
  const minG = Math.max(1, Math.min(7, opts.minGrade));
  const maxG = Math.max(minG, Math.min(7, opts.maxGrade));
  const count = CURRICULUM_SPELLS.filter((s) => s.grade >= minG && s.grade <= maxG).length;

  const wrap = document.createElement('div');
  wrap.className =
    opts.variant === 'card' ? 'grade-range-card' : 'grade-range-bar';

  if (opts.variant === 'card') {
    const head = document.createElement('div');
    head.className = 'grade-range-card-head';
    head.innerHTML = `
      <div class="grade-range-title">🎓 ${lang === 'de' ? 'Klassenstufen begrenzen' : 'Limit Spell Grade Range'}</div>
      <div class="grade-range-sub">${
        lang === 'de'
          ? 'Wähle die niedrigste und höchste Klasse — jederzeit im Zauberbuch änderbar!'
          : 'Pick the lowest and highest grade — you can change this anytime in the Spellbook!'
      }</div>
    `;
    wrap.appendChild(head);
  }

  const controlsRow = document.createElement('div');
  controlsRow.className = 'grade-range-row';

  const lbl = document.createElement('span');
  lbl.className = 'grade-range-label';
  lbl.textContent = lang === 'de' ? '🎓 Klassen:' : '🎓 Grades:';

  const makeSelect = (role: 'min' | 'max', value: number): HTMLSelectElement => {
    const sel = document.createElement('select');
    sel.className = 'grade-range-select';
    sel.dataset.gradeBound = role;
    sel.setAttribute(
      'aria-label',
      role === 'min'
        ? lang === 'de'
          ? 'Ab Klasse'
          : 'From grade'
        : lang === 'de'
          ? 'Bis Klasse'
          : 'To grade',
    );
    for (let g = 1; g <= 7; g++) {
      const opt = document.createElement('option');
      opt.value = String(g);
      opt.textContent = `${pick(UI_STRINGS.gradeLabel, lang)} ${g}`;
      if (g === value) opt.selected = true;
      sel.appendChild(opt);
    }
    return sel;
  };

  const minSel = makeSelect('min', minG);
  const dash = document.createElement('span');
  dash.className = 'grade-range-dash';
  dash.textContent = '–';
  const maxSel = makeSelect('max', maxG);

  minSel.addEventListener('change', () => {
    const nextMin = Number(minSel.value);
    const nextMax = Math.max(nextMin, maxG);
    opts.onChange(nextMin, nextMax);
  });
  maxSel.addEventListener('change', () => {
    const nextMax = Number(maxSel.value);
    const nextMin = Math.min(minG, nextMax);
    opts.onChange(nextMin, nextMax);
  });

  const badge = document.createElement('span');
  badge.className = 'grade-range-count';
  badge.textContent =
    lang === 'de'
      ? `${count}/${CURRICULUM_SPELLS.length} Zauber`
      : `${count}/${CURRICULUM_SPELLS.length} spells`;

  controlsRow.append(lbl, minSel, dash, maxSel, badge);
  wrap.appendChild(controlsRow);

  if (opts.variant === 'card') {
    const presetRow = document.createElement('div');
    presetRow.className = 'grade-preset-row';
    for (const p of GRADE_PRESETS) {
      const active = p.min === minG && p.max === maxG;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `grade-preset-pill ${active ? 'active' : ''}`;
      btn.textContent = pick(p.label, lang);
      btn.addEventListener('click', () => opts.onChange(p.min, p.max));
      presetRow.appendChild(btn);
    }
    wrap.appendChild(presetRow);
  }

  return wrap;
}

/**
 * Clean 2-pill segmented toggle separating pure numeric/algebra drills from
 * exam-style Story Puzzles (Sachaufgaben) on the Training Dummy!
 */
export function renderPracticeModeToggle(
  storyMode: boolean,
  onChange: (nextStoryMode: boolean) => void,
  showPowerBoost = true,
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
  storyBtn.textContent = showPowerBoost
    ? lang === 'de'
      ? '📖 Textaufgabe (+30% ⚡)'
      : '📖 Story Puzzle (+30% ⚡)'
    : lang === 'de'
      ? '📖 Textaufgabe'
      : '📖 Story Puzzle';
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
  allowedSpellIds?: ReadonlySet<string>,
): HTMLElement | null {
  const paths = getBranchingNextPaths(
    spellId,
    CURRICULUM_SPELLS,
    learnedSpellIds,
    4,
    allowedSpellIds,
  );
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
