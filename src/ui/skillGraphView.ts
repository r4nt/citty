import { getLang, pick, UI_STRINGS } from '../i18n/strings';
import {
  computeSkillGraphState,
  getTrackForSpellId,
  hasWordProblem,
  MASTERY_CLEAN_SOLVES_REQUIRED,
  RpgSkillTier,
  SkillGraphState,
  SpellMasteryRecord,
} from '../math/curriculum';
import type { ReadyToLearnSpell } from '../math/pacing';
import type { MathBranch, SkullRating, SpellDef } from '../math/types';

export interface GraphNodeLayout {
  spell: SpellDef;
  spellIndex: number;
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface GraphEdgeLayout {
  fromId: string; // parent / prerequisite or trained node (strictly ABOVE child!)
  toId: string; // child / dependent node (strictly BELOW parent!)
  kind: 'trains' | 'requires';
}

export interface GraphPillarLayout {
  branch: MathBranch;
  x: number;
  width: number;
}

export interface GraphTierRowLayout {
  grade: number;
  y: number;
  height: number;
}

export interface SkillGraphLayout {
  width: number;
  height: number;
  nodes: GraphNodeLayout[];
  nodeById: Map<string, GraphNodeLayout>;
  edges: GraphEdgeLayout[];
  pillars: GraphPillarLayout[];
  tierRows: GraphTierRowLayout[];
}

const BRANCH_ORDER: readonly MathBranch[] = [
  'arithmetic',
  'fractions',
  'logic',
  'geometry',
  'measures',
];

const BRANCH_TITLES: Record<MathBranch, { de: string; en: string; color: string; icon: string }> = {
  arithmetic: { de: 'Zahlen & Rechnen', en: 'Numbers & Ops', color: '#ffb347', icon: '➕' },
  fractions: { de: 'Brüche & Prozent', en: 'Fractions & %', color: '#56f5a8', icon: '🍕' },
  logic: { de: 'Algebra & Logik', en: 'Algebra & Logic', color: '#c578ff', icon: '🔮' },
  geometry: { de: 'Geometrie & Winkel', en: 'Geometry', color: '#62ffd0', icon: '📐' },
  measures: { de: 'Größen & Maßstab', en: 'Measures', color: '#ffd25a', icon: '⏰' },
};

const NODE_W = 132;
const NODE_H = 56;
const NODE_GAP_X = 8;
const NODE_GAP_Y = 24;
const PILLAR_PAD_X = 10;
const PILLAR_GAP = 10;
const LEFT_TIER_GUTTER = 48;
const RIGHT_MARGIN = 10;
const TOP_HEADER = 54;
const TIER_PAD_Y = 16;
const TIER_GAP_Y = 12;
const MAX_COLS_PER_PILLAR = 2;

/**
 * Computes a deterministic, collision-free TOP-DOWN RPG Skill Tree layout:
 * - Vertical axis (Y): Grades 1 (Top) → 7 (Bottom), with global topological sub-rows within
 *   each grade so EVERY directed edge flows strictly top-to-bottom (`from.y < to.y`)!
 * - Horizontal axis (X): Up to 5 vertical RPG Skill Pillars (Math Branches), dynamically
 *   sized to fit side-by-side sibling nodes with zero overlaps.
 */
export function computeSkillGraphLayout(
  spells: readonly SpellDef[],
  globalIndexById?: ReadonlyMap<string, number>,
): SkillGraphLayout {
  const indexById = new Map<string, number>();
  const byId = new Map<string, SpellDef>();
  spells.forEach((s, idx) => {
    indexById.set(s.id, globalIndexById?.get(s.id) ?? idx);
    byId.set(s.id, s);
  });

  // 1. Active branches & active grades present in the visible spell set
  const activeBranches = BRANCH_ORDER.filter((b) => spells.some((s) => s.branch === b));
  const activeGrades = [...new Set(spells.map((s) => s.grade))].sort((a, b) => a - b);

  // 2. Global topological sub-depth within each grade (guarantees `from.y < to.y` for ALL same-grade edges!)
  const subDepthById = new Map<string, number>();
  const visiting = new Set<string>();
  const getSubDepth = (id: string): number => {
    const cached = subDepthById.get(id);
    if (cached !== undefined) return cached;
    if (visiting.has(id)) return 0;
    visiting.add(id);
    const spell = byId.get(id);
    if (!spell) return 0;
    let maxParent = -1;
    for (const depId of [...(spell.requires ?? []), ...(spell.trains ?? [])]) {
      const dep = byId.get(depId);
      if (dep && dep.grade === spell.grade) {
        const d = getSubDepth(depId);
        if (d > maxParent) maxParent = d;
      }
    }
    visiting.delete(id);
    const depth = maxParent + 1;
    subDepthById.set(id, depth);
    return depth;
  };
  for (const s of spells) getSubDepth(s.id);

  // Group spells by (grade, subDepth, branch)
  const slotMap = new Map<string, SpellDef[]>();
  const slotKey = (g: number, d: number, b: MathBranch) => `${g}:${d}:${b}`;
  for (const s of spells) {
    const d = subDepthById.get(s.id) ?? 0;
    const key = slotKey(s.grade, d, s.branch);
    const arr = slotMap.get(key) ?? [];
    arr.push(s);
    slotMap.set(key, arr);
  }

  // 3. Size each branch pillar horizontally based on its widest sibling group (1 or 2 nodes wide)
  const pillars: GraphPillarLayout[] = [];
  const pillarByBranch = new Map<MathBranch, GraphPillarLayout>();
  let curX = LEFT_TIER_GUTTER;
  for (const branch of activeBranches) {
    let maxSibs = 1;
    for (const [k, list] of slotMap.entries()) {
      if (k.endsWith(`:${branch}`)) {
        maxSibs = Math.max(maxSibs, Math.min(MAX_COLS_PER_PILLAR, list.length));
      }
    }
    const pillarW =
      PILLAR_PAD_X * 2 + maxSibs * NODE_W + Math.max(0, maxSibs - 1) * NODE_GAP_X;
    const p: GraphPillarLayout = { branch, x: curX, width: pillarW };
    pillars.push(p);
    pillarByBranch.set(branch, p);
    curX += pillarW + PILLAR_GAP;
  }

  // 4. Place each Grade Tier Row top-to-bottom!
  const tierRows: GraphTierRowLayout[] = [];
  const nodes: GraphNodeLayout[] = [];
  const nodeById = new Map<string, GraphNodeLayout>();

  let curY = TOP_HEADER;
  for (const grade of activeGrades) {
    const gradeSpells = spells.filter((s) => s.grade === grade);
    const maxDepth = gradeSpells.reduce((m, s) => Math.max(m, subDepthById.get(s.id) ?? 0), 0);

    // Measure how many wrapped sub-lines each topological subDepth needs across all branches
    const depthLineCounts: number[] = [];
    for (let d = 0; d <= maxDepth; d++) {
      let maxLines = 1;
      for (const b of activeBranches) {
        const list = slotMap.get(slotKey(grade, d, b)) ?? [];
        const lines = Math.max(1, Math.ceil(list.length / MAX_COLS_PER_PILLAR));
        if (lines > maxLines) maxLines = lines;
      }
      depthLineCounts.push(maxLines);
    }

    const totalLines = depthLineCounts.reduce((a, b) => a + b, 0);
    const contentH = totalLines * NODE_H + Math.max(0, totalLines - 1) * NODE_GAP_Y;
    const tierH = contentH + TIER_PAD_Y * 2;
    tierRows.push({ grade, y: curY, height: tierH });

    let subY = curY + TIER_PAD_Y;
    for (let d = 0; d <= maxDepth; d++) {
      const linesAtDepth = depthLineCounts[d];
      for (const b of activeBranches) {
        const list = slotMap.get(slotKey(grade, d, b)) ?? [];
        if (list.length === 0) continue;
        const pillar = pillarByBranch.get(b)!;
        for (let line = 0; line < linesAtDepth; line++) {
          const slice = list.slice(line * MAX_COLS_PER_PILLAR, (line + 1) * MAX_COLS_PER_PILLAR);
          if (slice.length === 0) continue;
          const rowW = slice.length * NODE_W + (slice.length - 1) * NODE_GAP_X;
          const startX = pillar.x + (pillar.width - rowW) / 2;
          const y = subY + line * (NODE_H + NODE_GAP_Y);
          slice.forEach((spell, colIdx) => {
            const x = startX + colIdx * (NODE_W + NODE_GAP_X);
            const nl: GraphNodeLayout = {
              spell,
              spellIndex: indexById.get(spell.id) ?? 0,
              x,
              y,
              width: NODE_W,
              height: NODE_H,
            };
            nodes.push(nl);
            nodeById.set(spell.id, nl);
          });
        }
      }
      subY += linesAtDepth * (NODE_H + NODE_GAP_Y);
    }

    curY += tierH + TIER_GAP_Y;
  }

  // 5. Build deduplicated top-down directed edges (parent skill -> child skill)
  const edges: GraphEdgeLayout[] = [];
  const seenEdge = new Set<string>();

  for (const spell of spells) {
    const trainsSet = new Set(spell.trains ?? []);
    for (const tId of trainsSet) {
      if (!nodeById.has(tId)) continue;
      const key = `${tId}->${spell.id}`;
      if (seenEdge.has(key)) continue;
      seenEdge.add(key);
      edges.push({ fromId: tId, toId: spell.id, kind: 'trains' });
    }
    for (const rId of spell.requires ?? []) {
      if (!nodeById.has(rId)) continue;
      const key = `${rId}->${spell.id}`;
      if (seenEdge.has(key)) continue;
      seenEdge.add(key);
      edges.push({ fromId: rId, toId: spell.id, kind: 'requires' });
    }
  }

  const width = Math.max(400, curX - PILLAR_GAP + RIGHT_MARGIN);
  const height = Math.max(260, curY + 12);

  return { width, height, nodes, nodeById, edges, pillars, tierRows };
}

function escapeXml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function truncateLabel(s: string, maxChars: number): string {
  return s.length > maxChars ? `${s.slice(0, maxChars - 1)}…` : s;
}

export interface SkillGraphViewCallbacks {
  onLearnSpell: (spellIndex: number) => void;
  onPracticeDummy: (spellIndex: number, wordProblemOnly?: boolean) => void;
  onChallengeSkip?: (spellIndex: number) => void;
  onToggleUnlockAllMode?: (next: boolean) => void;
}

export interface SkillGraphProgressionOptions {
  unlockAllMode?: boolean;
  readyToLearn?: readonly ReadyToLearnSpell[];
  allLearnedMastered?: boolean;
  /** True when opened via a Teacher in Town ("Pick a next available spell to learn!"). */
  learnMode?: boolean;
}

/**
 * Renders a spacious, interactive Top-Down RPG Skill Tree SVG with:
 * - 3 clear colors: Gold (Mastered ≥3× fast & hint-free), Cyan-Blue (Practicing / active), Slate (Not yet freed up)
 * - Battle Spell Track names displayed directly on every node & inspector (e.g. `🍕 Fraction Prism`)
 * - "✨ Ready to Learn Next" panel showing all spells whose prerequisites are fulfilled
 * - Progression Mode (`🌳 Tree Mode`) vs Sandbox (`🔓 Free-Pick`) toggle
 */
export function renderInteractiveSkillGraph(
  spells: readonly SpellDef[],
  learnedSpellIds: ReadonlySet<string>,
  spellRatings: ReadonlyMap<string, SkullRating>,
  callbacks: SkillGraphViewCallbacks,
  spellMastery?: ReadonlyMap<string, SpellMasteryRecord>,
  progression?: SkillGraphProgressionOptions,
): HTMLElement {
  const lang = getLang();
  const globalIndexById = new Map<string, number>();
  const allById = new Map<string, SpellDef>();
  spells.forEach((s, idx) => {
    globalIndexById.set(s.id, idx);
    allById.set(s.id, s);
  });

  const graphState: SkillGraphState = computeSkillGraphState(
    spells,
    learnedSpellIds,
    spellRatings,
    spellMastery,
  );

  const root = document.createElement('div');
  root.className = 'skill-graph-shell';

  let branchFilter: MathBranch | 'all' = 'all';
  let selectedId: string | null = null;
  let edgeFilter: 'all' | 'trains' = 'all';
  let fitMode = true;
  let zoom = 1.0;

  // Ready-to-learn spells whose prerequisites are 100% fulfilled!
  const readyList: ReadyToLearnSpell[] = progression?.readyToLearn
    ? [...progression.readyToLearn]
    : spells
        .map((s, idx) => {
          if (graphState.coveredIds.has(s.id)) return null;
          const reqs = s.requires ?? [];
          if (!reqs.every((r) => !allById.has(r) || graphState.coveredIds.has(r))) return null;
          const tInfo = getTrackForSpellId(s.id);
          const rec = spellMastery?.get(s.id);
          return {
            spell: s,
            spellIndex: idx,
            isNew: !learnedSpellIds.has(s.id) && (rec?.totalSolves ?? 0) === 0,
            cleanFastSolves: rec?.cleanFastSolves ?? 0,
            trackId: tInfo?.track.id ?? null,
            trackIcon: tInfo?.track.icon ?? '✨',
            trackSpellName: tInfo?.track.spellName ?? null,
            trackRungLabel: tInfo ? `${tInfo.rungIndex + 1}/${tInfo.track.spellIds.length}` : null,
            unlockedByIds: reqs.filter((r) => allById.has(r)),
          } satisfies ReadyToLearnSpell;
        })
        .filter((x): x is ReadyToLearnSpell => Boolean(x))
        .sort((a, b) => (a.isNew !== b.isNew ? (a.isNew ? -1 : 1) : a.spell.grade - b.spell.grade));

  const newReadyCount = readyList.filter((r) => r.isNew).length;
  const allLearnedMastered = Boolean(progression?.allLearnedMastered);
  const learnMode = Boolean(progression?.learnMode);
  let unlockAllMode = Boolean(progression?.unlockAllMode);
  // Auto-open the Ready-to-Learn strip when in Teacher Learn Mode or when all learned spells are mastered!
  let showReadyPanel = (learnMode || allLearnedMastered) && readyList.length > 0;

  const getFilteredSpells = (): readonly SpellDef[] =>
    branchFilter === 'all' ? spells : spells.filter((s) => s.branch === branchFilter);

  let layout: SkillGraphLayout = computeSkillGraphLayout(getFilteredSpells(), globalIndexById);

  // Count the 3 clear RPG tiers across the full visible set
  let masteredCount = 0;
  let practicingCount = 0;
  let lockedCount = 0;
  for (const tier of graphState.rpgTierById.values()) {
    if (tier === 'mastered') masteredCount++;
    else if (tier === 'practicing') practicingCount++;
    else lockedCount++;
  }

  const getEffectiveZoom = (): number => {
    if (!fitMode) return zoom;
    const svg = viewport.querySelector<SVGSVGElement>('svg');
    if (svg && svg.clientWidth > 0) return svg.clientWidth / Math.max(1, layout.width);
    const availW = viewport.clientWidth > 80 ? viewport.clientWidth - 20 : layout.width;
    return Math.min(1.15, availW / Math.max(1, layout.width));
  };

  // Compact RPG Toolbar: 3-color legend + zoom controls on row 1, Branch filter pills + Next Active on row 2
  const toolbar = document.createElement('div');
  toolbar.className = 'rpg-tree-toolbar';

  const topRow = document.createElement('div');
  topRow.className = 'graph-toolbar-row';
  topRow.style.marginTop = '0';
  const readyBtnLabel =
    newReadyCount > 0
      ? lang === 'de'
        ? `✨ Neu lernbar (${newReadyCount})`
        : `✨ Ready to Learn (${newReadyCount})`
      : lang === 'de'
        ? `✨ Lernbar (${readyList.length})`
        : `✨ Ready (${readyList.length})`;
  topRow.innerHTML = `
    <div class="graph-legend-inline rpg-legend-3color">
      <span class="rpg-leg-chip rpg-leg-mastered"><i style="background:#ffd25a"></i> ${lang === 'de' ? 'Gemeistert (≥3× schnell ohne Tipp)' : 'Mastered (≥3× fast, no hints)'} <strong>${masteredCount}</strong></span>
      <span class="rpg-leg-chip rpg-leg-practicing"><i style="background:#38bdf8"></i> ${lang === 'de' ? 'Am Üben' : 'Practicing'} <strong>${practicingCount}</strong></span>
      <span class="rpg-leg-chip rpg-leg-locked"><i style="background:#475569"></i> ${lang === 'de' ? 'Gesperrt' : 'Not yet freed'} <strong>${lockedCount}</strong></span>
    </div>
    <div class="graph-zoom-controls">
      <button type="button" class="mini-btn rpg-ready-toggle ${showReadyPanel ? 'active' : ''} ${allLearnedMastered ? 'rpg-ready-pulse' : ''}" data-action="ready-toggle">${readyBtnLabel}</button>
      ${
        callbacks.onToggleUnlockAllMode
          ? `<button type="button" class="mini-btn rpg-mode-toggle ${unlockAllMode ? 'free-pick' : ''}" data-action="progression-mode" title="${
              lang === 'de'
                ? 'Umschalten zwischen Talentbaum-Fortschritt und Freier Auswahl aller Zauber'
                : 'Switch between Skill Tree Progression and Free-Pick All Spells'
            }">${
              unlockAllMode
                ? lang === 'de'
                  ? '🔓 Frei wählbar'
                  : '🔓 Free-Pick'
                : lang === 'de'
                  ? '🌳 Baum-Modus'
                  : '🌳 Tree Mode'
            }</button>`
          : ''
      }
      <button type="button" class="mini-btn" data-action="jump-active">🎯 ${lang === 'de' ? 'Nächster' : 'Next Active'}</button>
      <button type="button" class="mini-btn" data-action="edge-toggle">${lang === 'de' ? 'Alle Pfade' : 'All Paths'}</button>
      <button type="button" class="mini-btn" data-action="zoom-out" title="Zoom out">−</button>
      <button type="button" class="mini-btn" data-action="zoom-fit" title="Fit width">⤢ Fit</button>
      <button type="button" class="mini-btn" data-action="zoom-in" title="Zoom in">+</button>
    </div>
  `;

  const branchRow = document.createElement('div');
  branchRow.className = 'rpg-branch-filter-row';

  const renderBranchPills = (): void => {
    branchRow.innerHTML = '';
    const availableBranches = BRANCH_ORDER.filter((b) => spells.some((s) => s.branch === b));
    const entries: { id: MathBranch | 'all'; label: string; color?: string }[] = [
      { id: 'all', label: lang === 'de' ? `🌳 Alle Zweige (${spells.length})` : `🌳 All Branches (${spells.length})` },
      ...availableBranches.map((b) => ({
        id: b,
        label: `${BRANCH_TITLES[b].icon} ${pick(BRANCH_TITLES[b], lang)}`,
        color: BRANCH_TITLES[b].color,
      })),
    ];
    for (const entry of entries) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `rpg-branch-pill ${branchFilter === entry.id ? 'active' : ''}`;
      btn.dataset.branchFilter = entry.id;
      btn.textContent = entry.label;
      if (entry.color && branchFilter === entry.id) {
        btn.style.borderColor = entry.color;
        btn.style.color = entry.color;
      }
      btn.addEventListener('click', () => {
        if (branchFilter === entry.id) return;
        branchFilter = entry.id;
        layout = computeSkillGraphLayout(getFilteredSpells(), globalIndexById);
        if (selectedId && !layout.nodeById.has(selectedId)) {
          selectedId = null;
        }
        fitMode = true;
        syncZoomLabel();
        renderBranchPills();
        renderSvg();
        renderInspector();
        viewport.scrollTo({ left: 0, top: 0 });
      });
      branchRow.appendChild(btn);
    }
  };

  toolbar.append(topRow, branchRow);
  root.appendChild(toolbar);

  // Collapsible "✨ Ready to Learn Next" panel showing all spells whose prerequisites are fulfilled!
  const readyStrip = document.createElement('div');
  readyStrip.className = 'rpg-ready-strip';
  const renderReadyStrip = (): void => {
    readyStrip.innerHTML = '';
    readyStrip.classList.toggle('hidden', !showReadyPanel);
    if (!showReadyPanel) return;

    const head = document.createElement('div');
    head.className = 'rpg-ready-head';
    head.innerHTML = allLearnedMastered
      ? `<strong>🌟 ${
          lang === 'de'
            ? 'Alle deine bisherigen Zauber sind gemeistert! Wähle deinen nächsten Zauber:'
            : 'All your active spells are Mastered! Pick your next spell to learn:'
        }</strong>`
      : `<strong>✨ ${
          lang === 'de'
            ? 'Voraussetzungen erfüllt — bereit zum Lernen oder Meistern:'
            : 'Requirements fulfilled — ready to learn or master next:'
        }</strong>`;
    readyStrip.appendChild(head);

    if (readyList.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'graph-inspector-hint';
      empty.textContent =
        lang === 'de'
          ? '🎉 Du hast bereits alle sichtbaren Zauber gemeistert!'
          : '🎉 You have mastered every visible spell in this range!';
      readyStrip.appendChild(empty);
      return;
    }

    const cards = document.createElement('div');
    cards.className = 'rpg-ready-cards';
    for (const item of readyList.slice(0, 12)) {
      const card = document.createElement('div');
      card.className = `rpg-ready-card ${item.isNew ? 'is-new' : ''}`;

      const top = document.createElement('div');
      top.className = 'rpg-ready-card-top';
      const trackLbl = item.trackSpellName
        ? `${item.trackIcon} ${pick(item.trackSpellName, lang)}`
        : item.trackIcon;
      top.innerHTML = `
        <span class="rpg-ready-track">${escapeXml(trackLbl)}</span>
        ${
          item.isNew
            ? `<span class="rpg-new-badge">${lang === 'de' ? 'NEU' : 'NEW'}</span>`
            : `<span class="rpg-prog-badge">${item.cleanFastSolves}/${MASTERY_CLEAN_SOLVES_REQUIRED}</span>`
        }
      `;

      const name = document.createElement('div');
      name.className = 'rpg-ready-card-name';
      name.textContent = `${pick(item.spell.name, lang)} · ⚡${item.spell.basePower}`;

      const sub = document.createElement('div');
      sub.className = 'rpg-ready-card-sub';
      const reqNames = item.unlockedByIds
        .map((id) => allById.get(id))
        .filter((x): x is SpellDef => Boolean(x))
        .map((x) => pick(x.name, lang));
      sub.textContent =
        reqNames.length > 0
          ? `${lang === 'de' ? 'Freigeschaltet durch' : 'Unlocked via'}: ${reqNames.join(', ')}`
          : lang === 'de'
            ? `Kl. ${item.spell.grade} · Start-Zauber`
            : `Gr. ${item.spell.grade} · Starter Spell`;

      const btnRow = document.createElement('div');
      btnRow.className = 'rpg-ready-card-actions';

      const learnBtn = document.createElement('button');
      learnBtn.type = 'button';
      learnBtn.className = 'mini-btn mini-btn-primary';
      learnBtn.textContent = item.isNew
        ? `✨ ${lang === 'de' ? 'Lernen' : 'Learn'}`
        : `🎯 ${lang === 'de' ? 'Üben' : 'Practice'}`;
      learnBtn.addEventListener('click', () => {
        const localIdx = globalIndexById.get(item.spell.id) ?? item.spellIndex;
        if (item.isNew) callbacks.onLearnSpell(localIdx);
        else callbacks.onPracticeDummy(localIdx, false);
      });

      const locateBtn = document.createElement('button');
      locateBtn.type = 'button';
      locateBtn.className = 'mini-btn';
      locateBtn.textContent = '🔍';
      locateBtn.title = lang === 'de' ? 'Im Baum zeigen' : 'Locate on tree';
      locateBtn.addEventListener('click', () => {
        if (!layout.nodeById.has(item.spell.id)) {
          branchFilter = 'all';
          layout = computeSkillGraphLayout(getFilteredSpells(), globalIndexById);
          renderBranchPills();
        }
        selectedId = item.spell.id;
        renderSvg();
        renderInspector();
        scrollNodeIntoView(item.spell.id);
      });

      btnRow.append(learnBtn, locateBtn);
      card.append(top, name, sub, btnRow);
      cards.appendChild(card);
    }
    readyStrip.appendChild(cards);
  };
  root.appendChild(readyStrip);

  const viewport = document.createElement('div');
  viewport.className = 'skill-graph-viewport rpg-tree-viewport';
  root.appendChild(viewport);

  const inspector = document.createElement('div');
  inspector.className = 'graph-inspector';
  root.appendChild(inspector);

  // Smooth click-and-drag panning on the skill tree viewport!
  let panActive = false;
  let panMoved = false;
  let panStartX = 0;
  let panStartY = 0;
  let panScrollLeft = 0;
  let panScrollTop = 0;

  viewport.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 || e.pointerType !== 'mouse') return;
    panActive = true;
    panMoved = false;
    panStartX = e.clientX;
    panStartY = e.clientY;
    panScrollLeft = viewport.scrollLeft;
    panScrollTop = viewport.scrollTop;
    viewport.classList.add('panning');
  });
  viewport.addEventListener('pointermove', (e) => {
    if (!panActive) return;
    const dx = e.clientX - panStartX;
    const dy = e.clientY - panStartY;
    if (!panMoved && Math.hypot(dx, dy) > 6) {
      panMoved = true;
    }
    if (panMoved) {
      viewport.scrollLeft = panScrollLeft - dx;
      viewport.scrollTop = panScrollTop - dy;
    }
  });
  const endPan = () => {
    if (!panActive) return;
    panActive = false;
    viewport.classList.remove('panning');
  };
  viewport.addEventListener('pointerup', endPan);
  viewport.addEventListener('pointerleave', endPan);

  const scrollNodeIntoView = (spellId: string): void => {
    const nl = layout.nodeById.get(spellId);
    if (!nl) return;
    const effZoom = getEffectiveZoom();
    const cx = (nl.x + nl.width / 2) * effZoom;
    const cy = (nl.y + nl.height / 2) * effZoom;
    const targetLeft = Math.max(0, cx - viewport.clientWidth / 2);
    const targetTop = Math.max(0, cy - viewport.clientHeight / 2);
    viewport.scrollTo({ left: targetLeft, top: targetTop, behavior: 'smooth' });
  };

  /** Smooth top-down RPG skill-tree branch connector (bottom-center of parent -> top-center of child). */
  const buildTopDownPath = (from: GraphNodeLayout, to: GraphNodeLayout): string => {
    const sx = from.x + from.width / 2;
    const sy = from.y + from.height;
    const tx = to.x + to.width / 2;
    const ty = to.y;
    const dy = Math.max(20, ty - sy);
    const cOff = Math.min(76, dy * 0.48);
    if (Math.abs(sx - tx) < 1 && dy <= NODE_GAP_Y + 10) {
      return `M ${sx} ${sy} L ${tx} ${ty}`;
    }
    return `M ${sx} ${sy} C ${sx} ${sy + cOff}, ${tx} ${ty - cOff}, ${tx} ${ty}`;
  };

  const getHighlightedIds = (focusId: string | null): Set<string> => {
    const out = new Set<string>();
    if (!focusId) return out;
    out.add(focusId);
    const queue = [...(allById.get(focusId)?.trains ?? []), ...(allById.get(focusId)?.requires ?? [])];
    while (queue.length > 0) {
      const id = queue.shift()!;
      if (out.has(id)) continue;
      out.add(id);
      for (const nxt of allById.get(id)?.trains ?? []) {
        if (!out.has(nxt)) queue.push(nxt);
      }
    }
    for (const e of layout.edges) {
      if (e.fromId === focusId) out.add(e.toId);
    }
    return out;
  };

  const renderSvg = (): void => {
    const hlNodes = getHighlightedIds(selectedId);
    const hasSelection = selectedId !== null;

    // 1. Vertical RPG Skill Pillar Columns + Top Header Banners
    const pillarsSvg = layout.pillars
      .map((pillar) => {
        const meta = BRANCH_TITLES[pillar.branch];
        const cx = pillar.x + pillar.width / 2;
        return `
          <rect x="${pillar.x}" y="40" width="${pillar.width}" height="${layout.height - 46}" rx="14"
            fill="rgba(15, 23, 42, 0.56)" stroke="rgba(148,163,184,0.14)" stroke-width="1" />
          <rect x="${pillar.x + 6}" y="6" width="${pillar.width - 12}" height="30" rx="9"
            fill="rgba(22, 33, 62, 0.94)" stroke="${meta.color}" stroke-opacity="0.6" stroke-width="1.3" />
          <text x="${cx}" y="25" text-anchor="middle" font-size="12" font-weight="800" fill="${meta.color}">${escapeXml(`${meta.icon} ${pick(meta, lang)}`)}</text>
        `;
      })
      .join('');

    // 2. Horizontal Grade Tier Bands & Left-Gutter Tier Badges
    const tiersSvg = layout.tierRows
      .map((row) => {
        const midY = row.y + row.height / 2;
        return `
          <line x1="${LEFT_TIER_GUTTER - 3}" y1="${row.y}" x2="${layout.width - RIGHT_MARGIN}" y2="${row.y}"
            stroke="rgba(148,163,184,0.15)" stroke-dasharray="4 5" />
          <rect x="4" y="${midY - 13}" width="40" height="26" rx="8"
            fill="rgba(15, 23, 42, 0.9)" stroke="rgba(148,163,184,0.28)" stroke-width="1" />
          <text x="24" y="${midY + 4}" text-anchor="middle" font-size="10.5" font-weight="800" fill="#e2e8f0">${lang === 'de' ? `Kl.${row.grade}` : `Gr.${row.grade}`}</text>
        `;
      })
      .join('');

    // 3. Top-Down RPG Skill Tree Branches (colored cleanly by the 3 states!)
    const edgesSvg = layout.edges
      .filter((e) => edgeFilter === 'all' || e.kind === 'trains')
      .map((e) => {
        const from = layout.nodeById.get(e.fromId);
        const to = layout.nodeById.get(e.toId);
        if (!from || !to) return '';
        const d = buildTopDownPath(from, to);
        const fromTier = graphState.rpgTierById.get(e.fromId) ?? 'locked';
        const toTier = graphState.rpgTierById.get(e.toId) ?? 'locked';
        const isActive = hasSelection && hlNodes.has(e.fromId) && hlNodes.has(e.toId);

        let stroke = '#475569';
        let opacity = 0.34;
        let width = 1.8;
        let dash = 'stroke-dasharray="4 4"';
        let marker = 'url(#rpg-arrow-locked)';

        if (fromTier === 'mastered' && toTier === 'mastered') {
          stroke = '#ffd25a';
          opacity = 0.85;
          width = 2.8;
          dash = '';
          marker = 'url(#rpg-arrow-mastered)';
        } else if (toTier === 'practicing' || fromTier === 'mastered' || fromTier === 'practicing') {
          stroke = '#38bdf8';
          opacity = toTier === 'practicing' ? 0.76 : 0.35;
          width = toTier === 'practicing' ? 2.4 : 1.7;
          dash = toTier === 'practicing' ? '' : 'stroke-dasharray="4 4"';
          marker = 'url(#rpg-arrow-practicing)';
        }

        if (hasSelection) {
          if (isActive) {
            stroke = toTier === 'mastered' ? '#ffd25a' : '#38bdf8';
            opacity = 0.98;
            width = 3.2;
            dash = '';
            marker = toTier === 'mastered' ? 'url(#rpg-arrow-mastered)' : 'url(#rpg-arrow-practicing)';
          } else {
            opacity = 0.08;
          }
        }

        return `<path d="${d}" fill="none" stroke="${stroke}" stroke-opacity="${opacity}" stroke-width="${width}" ${dash} marker-end="${marker}" />`;
      })
      .join('');

    // 4. Ornate 3-Color RPG Talent Nodes with larger legible typography & live 3-gem Mastery Pips!
    const tierStyle: Record<
      RpgSkillTier,
      { fill: string; stroke: string; text: string; meta: string; icon: string; filter: string }
    > = {
      mastered: {
        fill: 'url(#rpg-node-mastered)',
        stroke: '#ffd25a',
        text: '#fef9c3',
        meta: '#ffd25a',
        icon: '★',
        filter: 'url(#rpg-glow-gold)',
      },
      practicing: {
        fill: 'url(#rpg-node-practicing)',
        stroke: '#38bdf8',
        text: '#f0f9ff',
        meta: '#7dd3fc',
        icon: '⚔',
        filter: 'url(#rpg-glow-cyan)',
      },
      locked: {
        fill: 'url(#rpg-node-locked)',
        stroke: '#475569',
        text: '#94a3b8',
        meta: '#64748b',
        icon: '🔒',
        filter: '',
      },
    };

    const nodesSvg = layout.nodes
      .map((n) => {
        const tier = graphState.rpgTierById.get(n.spell.id) ?? 'locked';
        const detailedStatus = graphState.statusById.get(n.spell.id) ?? 'locked';
        const st = tierStyle[tier];
        const isSel = selectedId === n.spell.id;
        const dimmed = hasSelection && !hlNodes.has(n.spell.id);
        const opacity = dimmed ? 0.24 : tier === 'locked' ? 0.76 : 1;
        const strokeWidth = isSel ? 3.2 : tier === 'locked' ? 1.4 : 2.1;
        const strokeColor = isSel ? '#ffffff' : st.stroke;
        const title = truncateLabel(pick(n.spell.name, lang), 16);

        const rec = spellMastery?.get(n.spell.id);
        const cleanCount =
          tier === 'mastered'
            ? MASTERY_CLEAN_SOLVES_REQUIRED
            : Math.min(MASTERY_CLEAN_SOLVES_REQUIRED, rec?.cleanFastSolves ?? 0);

        const badgePrefix = detailedStatus === 'trained' ? '★↪' : st.icon;
        const metaLine = `${badgePrefix} ⚡${n.spell.basePower}`;
        const tInfo = getTrackForSpellId(n.spell.id);
        const trackTag = tInfo
          ? `${tInfo.track.icon} ${truncateLabel(pick(tInfo.track.spellName, lang), 11)}`
          : n.spell.lehrplanRef;

        // 3 RPG Mastery Gems along bottom-right of each node!
        const gemsSvg = Array.from({ length: MASTERY_CLEAN_SOLVES_REQUIRED }, (_, idx) => {
          const lit = idx < cleanCount;
          const cx = n.width - 28 + idx * 9.5;
          const cy = n.height - 9;
          const fill = lit
            ? tier === 'mastered'
              ? '#ffd25a'
              : '#38bdf8'
            : 'rgba(15, 23, 42, 0.88)';
          const gemStroke = lit ? '#ffffff' : st.stroke;
          return `<circle cx="${cx}" cy="${cy}" r="3.3" fill="${fill}" stroke="${gemStroke}" stroke-width="0.95" />`;
        }).join('');

        return `
          <g class="svg-graph-node rpg-node-${tier}" data-spell-id="${n.spell.id}" data-rpg-tier="${tier}" transform="translate(${n.x}, ${n.y})" opacity="${opacity}" style="cursor:pointer" ${st.filter ? `filter="${st.filter}"` : ''}>
            <rect width="${n.width}" height="${n.height}" rx="12" fill="${st.fill}" stroke="${strokeColor}" stroke-width="${strokeWidth}" />
            <text x="8" y="16" font-size="9.5" font-weight="800" fill="${st.meta}">${escapeXml(metaLine)}</text>
            <text x="${n.width - 7}" y="16" text-anchor="end" font-size="8.2" font-weight="700" fill="${st.meta}" opacity="0.9">${escapeXml(trackTag)}</text>
            <text x="8" y="34" font-size="11.5" font-weight="800" fill="${st.text}">${escapeXml(title)}</text>
            <text x="8" y="${n.height - 6}" font-size="8.8" font-weight="700" fill="${st.meta}" opacity="0.9">${
              tier === 'mastered'
                ? lang === 'de'
                  ? 'Gemeistert'
                  : 'Mastered'
                : tier === 'practicing'
                  ? `${cleanCount}/${MASTERY_CLEAN_SOLVES_REQUIRED}`
                  : lang === 'de'
                    ? 'Gesperrt'
                    : 'Locked'
            }</text>
            ${gemsSvg}
          </g>
        `;
      })
      .join('');

    viewport.classList.toggle('fit-mode', fitMode);
    const maxFitW = Math.round(layout.width * 1.15);
    const multiCls = layout.pillars.length > 2 ? 'multi-pillar' : '';
    const svgSizeAttrs = fitMode
      ? `class="skill-graph-svg rpg-skill-tree-svg fit-width ${multiCls}" style="width:100%;max-width:${maxFitW}px;height:auto;"`
      : `class="skill-graph-svg rpg-skill-tree-svg ${multiCls}" width="${Math.round(layout.width * zoom)}" height="${Math.round(layout.height * zoom)}"`;

    viewport.innerHTML = `
      <svg ${svgSizeAttrs} viewBox="0 0 ${layout.width} ${layout.height}" role="img" aria-label="Interactive RPG Skill Tree">
        <defs>
          <linearGradient id="rpg-node-mastered" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#5e4213" />
            <stop offset="100%" stop-color="#2a1d08" />
          </linearGradient>
          <linearGradient id="rpg-node-practicing" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#10426a" />
            <stop offset="100%" stop-color="#092138" />
          </linearGradient>
          <linearGradient id="rpg-node-locked" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#192238" />
            <stop offset="100%" stop-color="#0f1626" />
          </linearGradient>
          <filter id="rpg-glow-gold" x="-15%" y="-15%" width="130%" height="130%">
            <feDropShadow dx="0" dy="0" stdDeviation="2.6" flood-color="#ffd25a" flood-opacity="0.4" />
          </filter>
          <filter id="rpg-glow-cyan" x="-15%" y="-15%" width="130%" height="130%">
            <feDropShadow dx="0" dy="0" stdDeviation="2.4" flood-color="#38bdf8" flood-opacity="0.38" />
          </filter>
          <marker id="rpg-arrow-mastered" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto">
            <path d="M 0 1 L 10 5 L 0 9 z" fill="#ffd25a" />
          </marker>
          <marker id="rpg-arrow-practicing" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto">
            <path d="M 0 1 L 10 5 L 0 9 z" fill="#38bdf8" />
          </marker>
          <marker id="rpg-arrow-locked" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="5" markerHeight="5" orient="auto">
            <path d="M 0 1 L 10 5 L 0 9 z" fill="#64748b" fill-opacity="0.7" />
          </marker>
        </defs>
        ${pillarsSvg}
        ${tiersSvg}
        <g class="svg-edges-layer">${edgesSvg}</g>
        <g class="svg-nodes-layer">${nodesSvg}</g>
      </svg>
    `;

    // Bind node click & double-click events!
    viewport.querySelectorAll<SVGGElement>('.svg-graph-node').forEach((gEl) => {
      gEl.addEventListener('click', (ev) => {
        if (panMoved) return;
        ev.stopPropagation();
        const sid = gEl.dataset.spellId ?? null;
        selectedId = selectedId === sid ? null : sid;
        renderSvg();
        renderInspector();
      });
      gEl.addEventListener('dblclick', (ev) => {
        ev.stopPropagation();
        const sid = gEl.dataset.spellId;
        const nl = sid ? layout.nodeById.get(sid) : undefined;
        if (!nl) return;
        const tier = graphState.rpgTierById.get(nl.spell.id) ?? 'locked';
        if (tier === 'locked' && !unlockAllMode && callbacks.onChallengeSkip) {
          callbacks.onChallengeSkip(nl.spellIndex);
        } else {
          callbacks.onLearnSpell(nl.spellIndex);
        }
      });
    });
    viewport.querySelector('svg')?.addEventListener('click', () => {
      if (panMoved) return;
      if (selectedId !== null) {
        selectedId = null;
        renderSvg();
        renderInspector();
      }
    });
  };

  const renderInspector = (): void => {
    inspector.innerHTML = '';
    inspector.classList.toggle('compact', !selectedId);
    if (!selectedId) {
      inspector.innerHTML = `<div class="graph-inspector-hint">${
        lang === 'de'
          ? '👆 Tippe einen Zauber an für Details & Start · Doppelklick startet sofort · Ziehen verschiebt den Baum'
          : '👆 Click any skill node for details & actions · Double-click to launch · Drag background to pan'
      }</div>`;
      return;
    }

    const nl = layout.nodeById.get(selectedId);
    if (!nl) return;
    const s = nl.spell;
    const tier = graphState.rpgTierById.get(s.id) ?? 'locked';
    const detailedStatus = graphState.statusById.get(s.id) ?? 'locked';
    const viaId = graphState.trainedImplicit.get(s.id);
    const viaSpell = viaId ? allById.get(viaId) : null;
    const rec = spellMastery?.get(s.id);
    const cleanCount =
      tier === 'mastered'
        ? MASTERY_CLEAN_SOLVES_REQUIRED
        : Math.min(MASTERY_CLEAN_SOLVES_REQUIRED, rec?.cleanFastSolves ?? 0);

    const statusBadge =
      detailedStatus === 'trained' && viaSpell
        ? lang === 'de'
          ? `★ Gemeistert über ${pick(viaSpell.name, lang)}`
          : `★ Mastered via ${pick(viaSpell.name, lang)}`
        : tier === 'mastered'
          ? lang === 'de'
            ? `★ Gemeistert (${MASTERY_CLEAN_SOLVES_REQUIRED}/${MASTERY_CLEAN_SOLVES_REQUIRED})`
            : `★ Mastered (${MASTERY_CLEAN_SOLVES_REQUIRED}/${MASTERY_CLEAN_SOLVES_REQUIRED})`
          : tier === 'practicing'
            ? lang === 'de'
              ? `⚔️ Am Üben · ${cleanCount}/${MASTERY_CLEAN_SOLVES_REQUIRED} schnell ohne Tipp`
              : `⚔️ Practicing · ${cleanCount}/${MASTERY_CLEAN_SOLVES_REQUIRED} fast & hint-free`
            : lang === 'de'
              ? '🔒 Noch nicht freigeschaltet'
              : '🔒 Not yet freed up';

    const info = document.createElement('div');
    info.className = 'graph-inspector-info';

    const titleEl = document.createElement('div');
    titleEl.className = 'graph-inspector-title';
    const trackInfo = getTrackForSpellId(s.id);
    const trackPill = trackInfo
      ? `<span class="rpg-track-badge" style="border-color:${trackInfo.track.color};color:${trackInfo.track.color}">${trackInfo.track.icon} ${escapeXml(pick(trackInfo.track.spellName, lang))} · ${lang === 'de' ? 'St.' : 'Lv.'} ${trackInfo.rungIndex + 1}/${trackInfo.track.spellIds.length}</span>`
      : '';
    titleEl.innerHTML = `
      <strong>${pick(s.name, lang)}</strong>
      ${trackPill}
      <span class="grade-chip">${pick(UI_STRINGS.gradeLabel, lang)} ${s.grade} · ${s.lehrplanRef} · ⚡ ${s.basePower}</span>
      <span class="pace-pill rpg-pill-${tier}">${statusBadge}</span>
    `;
    info.appendChild(titleEl);

    const topicEl = document.createElement('div');
    topicEl.className = 'graph-inspector-topic';
    topicEl.textContent = pick(s.topic, lang);
    info.appendChild(topicEl);

    // Clickable Prerequisite Chips (jump straight to prerequisite node on the tree!)
    const reqSpells = (s.requires ?? [])
      .map((id) => allById.get(id))
      .filter((x): x is SpellDef => Boolean(x));
    if (reqSpells.length > 0) {
      const reqRow = document.createElement('div');
      reqRow.className = 'graph-inspector-edges';
      const lbl = document.createElement('span');
      lbl.textContent = `${lang === 'de' ? 'Freigeschaltet durch' : 'Unlocked by'}: `;
      reqRow.appendChild(lbl);
      for (const req of reqSpells) {
        const chip = document.createElement('button');
        chip.type = 'button';
        const reqTier = graphState.rpgTierById.get(req.id) ?? 'locked';
        chip.className = `rpg-req-chip rpg-pill-${reqTier}`;
        chip.textContent = `${reqTier === 'mastered' ? '★' : reqTier === 'practicing' ? '⚔' : '🔒'} ${pick(req.name, lang)}`;
        chip.addEventListener('click', () => {
          if (!layout.nodeById.has(req.id)) {
            branchFilter = 'all';
            layout = computeSkillGraphLayout(getFilteredSpells(), globalIndexById);
            syncZoomLabel();
            renderBranchPills();
          }
          selectedId = req.id;
          renderSvg();
          renderInspector();
          scrollNodeIntoView(req.id);
        });
        reqRow.appendChild(chip);
      }
      info.appendChild(reqRow);
    }

    const actions = document.createElement('div');
    actions.className = 'graph-inspector-actions';

    if (tier === 'locked' && !unlockAllMode && callbacks.onChallengeSkip) {
      const challengeBtn = document.createElement('button');
      challengeBtn.type = 'button';
      challengeBtn.className = 'mini-btn mini-btn-primary rpg-challenge-btn';
      challengeBtn.textContent =
        lang === 'de'
          ? '⚡ Prüfung zum Überspringen (3× schnell)'
          : '⚡ Challenge to Skip Ahead (3× fast)';
      challengeBtn.addEventListener('click', () => callbacks.onChallengeSkip?.(nl.spellIndex));
      actions.appendChild(challengeBtn);
    } else {
      const learnBtn = document.createElement('button');
      learnBtn.type = 'button';
      learnBtn.className = 'mini-btn mini-btn-primary';
      learnBtn.textContent = `✨ ${pick(UI_STRINGS.learnSpell, lang)}`;
      learnBtn.addEventListener('click', () => callbacks.onLearnSpell(nl.spellIndex));
      actions.appendChild(learnBtn);

      const dummyBtn = document.createElement('button');
      dummyBtn.type = 'button';
      dummyBtn.className = 'mini-btn';
      dummyBtn.textContent = `🎯 ${pick(UI_STRINGS.practiceAgain, lang)}`;
      dummyBtn.addEventListener('click', () => callbacks.onPracticeDummy(nl.spellIndex, false));
      actions.appendChild(dummyBtn);

      if (hasWordProblem(s.id)) {
        const wpBtn = document.createElement('button');
        wpBtn.type = 'button';
        wpBtn.className = 'mini-btn';
        wpBtn.textContent = pick(UI_STRINGS.tryWordProblemBtn, lang);
        wpBtn.addEventListener('click', () => callbacks.onPracticeDummy(nl.spellIndex, true));
        actions.appendChild(wpBtn);
      }
    }

    const closeSelBtn = document.createElement('button');
    closeSelBtn.type = 'button';
    closeSelBtn.className = 'mini-btn';
    closeSelBtn.textContent = '✕';
    closeSelBtn.title = lang === 'de' ? 'Auswahl schließen' : 'Clear selection';
    closeSelBtn.addEventListener('click', () => {
      selectedId = null;
      renderSvg();
      renderInspector();
    });
    actions.appendChild(closeSelBtn);

    inspector.append(info, actions);
  };

  // Wire toolbar buttons
  const readyToggleBtn = topRow.querySelector<HTMLButtonElement>('[data-action="ready-toggle"]')!;
  const progModeBtn = topRow.querySelector<HTMLButtonElement>('[data-action="progression-mode"]');
  const jumpActiveBtn = topRow.querySelector<HTMLButtonElement>('[data-action="jump-active"]')!;
  const edgeBtn = topRow.querySelector<HTMLButtonElement>('[data-action="edge-toggle"]')!;
  const zoomOutBtn = topRow.querySelector<HTMLButtonElement>('[data-action="zoom-out"]')!;
  const zoomFitBtn = topRow.querySelector<HTMLButtonElement>('[data-action="zoom-fit"]')!;
  const zoomInBtn = topRow.querySelector<HTMLButtonElement>('[data-action="zoom-in"]')!;

  readyToggleBtn.addEventListener('click', () => {
    showReadyPanel = !showReadyPanel;
    readyToggleBtn.classList.toggle('active', showReadyPanel);
    renderReadyStrip();
  });

  progModeBtn?.addEventListener('click', () => {
    unlockAllMode = !unlockAllMode;
    callbacks.onToggleUnlockAllMode?.(unlockAllMode);
  });

  const syncZoomLabel = () => {
    zoomFitBtn.textContent = fitMode
      ? lang === 'de'
        ? '⤢ Passend'
        : '⤢ Fit'
      : `⤢ ${Math.round(zoom * 100)}%`;
  };

  jumpActiveBtn.addEventListener('click', () => {
    // Jump to the next practicing node (preferring one already in progress, else first frontier node)
    const practicingNodes = layout.nodes.filter(
      (n) => graphState.rpgTierById.get(n.spell.id) === 'practicing',
    );
    const inProgress = practicingNodes.find(
      (n) => (spellMastery?.get(n.spell.id)?.totalSolves ?? 0) > 0,
    );
    const target = inProgress ?? practicingNodes[0];
    if (!target) return;
    selectedId = target.spell.id;
    renderSvg();
    renderInspector();
    scrollNodeIntoView(target.spell.id);
  });

  edgeBtn.addEventListener('click', () => {
    edgeFilter = edgeFilter === 'all' ? 'trains' : 'all';
    edgeBtn.textContent =
      edgeFilter === 'all'
        ? lang === 'de'
          ? 'Alle Pfade'
          : 'All Paths'
        : lang === 'de'
          ? 'Nur Mittrainiert'
          : 'Trains Only';
    renderSvg();
  });
  zoomOutBtn.addEventListener('click', () => {
    const base = getEffectiveZoom();
    fitMode = false;
    zoom = Math.max(0.45, Math.round((base - 0.14) * 100) / 100);
    syncZoomLabel();
    renderSvg();
  });
  zoomInBtn.addEventListener('click', () => {
    const base = getEffectiveZoom();
    fitMode = false;
    zoom = Math.min(1.45, Math.round((base + 0.14) * 100) / 100);
    syncZoomLabel();
    renderSvg();
  });
  zoomFitBtn.addEventListener('click', () => {
    fitMode = true;
    zoom = 1.0;
    syncZoomLabel();
    renderSvg();
  });

  renderBranchPills();
  renderReadyStrip();
  syncZoomLabel();
  renderSvg();
  renderInspector();

  return root;
}
