import { getLang, pick, UI_STRINGS } from '../i18n/strings';
import {
  computeSkillGraphState,
  getTrackForSpellId,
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

const TREE_INTRO_STORAGE_KEY = 'citty_spell_tree_intro_seen_v1';

function hasSeenSpellTreeIntro(): boolean {
  try {
    return typeof localStorage !== 'undefined' && localStorage.getItem(TREE_INTRO_STORAGE_KEY) === '1';
  } catch {
    return true;
  }
}

function markSpellTreeIntroSeen(): void {
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(TREE_INTRO_STORAGE_KEY, '1');
    }
  } catch {
    // ignore storage errors
  }
}

export function resetSpellTreeIntroSeen(): void {
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.removeItem(TREE_INTRO_STORAGE_KEY);
    }
  } catch {
    // ignore storage errors
  }
}

export interface SkillGraphViewCallbacks {
  onLearnSpell: (spellIndex: number) => void;
  onPracticeDummy: (spellIndex: number, wordProblemOnly?: boolean) => void;
  /** Launch the 3-gem Mastery Trial on an unlocked/practicing node! */
  onMasteryTrial?: (spellIndex: number) => void;
  /** Launch 3-in-a-row Challenge to Skip Ahead on a locked node! */
  onChallengeSkip?: (spellIndex: number) => void;
}

export interface SkillGraphProgressionOptions {
  readyToLearn?: readonly ReadyToLearnSpell[];
  allLearnedMastered?: boolean;
  /** True when opened via a Teacher in Town ("Pick a next available spell to learn!"). */
  learnMode?: boolean;
}

/**
 * Renders a spacious, interactive Top-Down RPG Skill Tree SVG with:
 * - 3 clear colors: Gold (Mastered ≥3× fast & hint-free), Cyan-Blue (Practicing / active), Slate (Not yet freed up)
 * - Battle Spell Track names displayed directly on every node & inspector (e.g. `🍕 Fraction Prism`)
 */
export function renderInteractiveSkillGraph(
  spells: readonly SpellDef[],
  learnedSpellIds: ReadonlySet<string>,
  spellRatings: ReadonlyMap<string, SkullRating>,
  callbacks: SkillGraphViewCallbacks,
  spellMastery?: ReadonlyMap<string, SpellMasteryRecord>,
  _progression?: SkillGraphProgressionOptions,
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

  let selectedId: string | null = null;

  const getDisplayTier = (spellId: string): RpgSkillTier =>
    graphState.rpgTierById.get(spellId) ?? 'locked';

  const layout: SkillGraphLayout = computeSkillGraphLayout(spells, globalIndexById);

  const stage = document.createElement('div');
  stage.className = 'skill-graph-stage';

  const viewport = document.createElement('div');
  viewport.className = 'skill-graph-viewport rpg-tree-viewport';
  stage.appendChild(viewport);

  // Floating translucent zoom pill overlaid inside the canvas corner (0px top/bottom chrome waste!)
  const zoomFab = document.createElement('div');
  zoomFab.className = 'rpg-zoom-fab';
  zoomFab.setAttribute('role', 'group');
  zoomFab.setAttribute('aria-label', lang === 'de' ? 'Zoom-Steuerung' : 'Zoom controls');

  const zoomOutBtn = document.createElement('button');
  zoomOutBtn.type = 'button';
  zoomOutBtn.className = 'rpg-zoom-btn';
  zoomOutBtn.dataset.zoom = 'out';
  zoomOutBtn.textContent = '−';
  zoomOutBtn.setAttribute('aria-label', lang === 'de' ? 'Verkleinern' : 'Zoom out');

  const zoomFitBtn = document.createElement('button');
  zoomFitBtn.type = 'button';
  zoomFitBtn.className = 'rpg-zoom-btn rpg-zoom-fit-btn';
  zoomFitBtn.dataset.zoom = 'fit';
  zoomFitBtn.textContent = 'Fit';
  zoomFitBtn.setAttribute('aria-label', lang === 'de' ? 'Ansicht anpassen' : 'Fit or reset zoom');

  const zoomInBtn = document.createElement('button');
  zoomInBtn.type = 'button';
  zoomInBtn.className = 'rpg-zoom-btn';
  zoomInBtn.dataset.zoom = 'in';
  zoomInBtn.textContent = '+';
  zoomInBtn.setAttribute('aria-label', lang === 'de' ? 'Vergrößern' : 'Zoom in');

  zoomFab.append(zoomOutBtn, zoomFitBtn, zoomInBtn);
  stage.appendChild(zoomFab);

  // One-time gentle onboarding nudge ONLY before the player has learned their very first spell!
  let starterNudgeDismissed = learnedSpellIds.size > 0;
  let starterNudgeEl: HTMLDivElement | null = null;
  if (!starterNudgeDismissed) {
    starterNudgeEl = document.createElement('div');
    starterNudgeEl.className = 'rpg-starter-nudge';
    const textSpan = document.createElement('span');
    textSpan.textContent =
      lang === 'de'
        ? '🦉 Tippe einen leuchtend blauen Zauber an für deinen 1. Zauber!'
        : '🦉 Tap any glowing blue spell to learn your 1st spell!';
    const dismissBtn = document.createElement('button');
    dismissBtn.type = 'button';
    dismissBtn.className = 'rpg-starter-nudge-close';
    dismissBtn.textContent = '✕';
    dismissBtn.setAttribute('aria-label', lang === 'de' ? 'Hinweis schließen' : 'Dismiss tip');
    dismissBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      starterNudgeDismissed = true;
      starterNudgeEl?.classList.add('hidden');
    });
    starterNudgeEl.append(textSpan, dismissBtn);
    stage.appendChild(starterNudgeEl);
  }

  // One-time Ollie Welcome Card on the very first visit to the Spell Tree (remembered in localStorage)
  if (learnedSpellIds.size === 0 && !hasSeenSpellTreeIntro()) {
    const backdrop = document.createElement('div');
    backdrop.className = 'tree-welcome-backdrop';
    backdrop.setAttribute('role', 'dialog');
    backdrop.setAttribute(
      'aria-label',
      lang === 'de' ? 'Willkommen im Zauberbaum' : 'Welcome to your Spell Tree',
    );

    const card = document.createElement('div');
    card.className = 'tree-welcome-card';
    card.innerHTML = `
      <div class="tree-welcome-head">
        <span class="tree-welcome-owl" aria-hidden="true">🦉</span>
        <div>
          <div class="tree-welcome-speaker">${lang === 'de' ? 'Ollie die Laterneneule' : 'Ollie the Lantern Owl'}</div>
          <h3 class="tree-welcome-title">${lang === 'de' ? 'Willkommen in deinem Zauberbaum!' : 'Welcome to your Spell Tree!'}</h3>
        </div>
      </div>
      <div class="tree-welcome-list">
        <div class="tree-welcome-row tree-welcome-blue">
          <span class="tree-welcome-badge">⚔️</span>
          <span><strong>${lang === 'de' ? 'Leuchtend Blau' : 'Glowing Blue'}:</strong> ${
            lang === 'de'
              ? 'Bereit zum Lernen! Tippe einen blauen Zauber an, um die Lektion zu öffnen und ihn auszuprobieren.'
              : 'Ready to learn! Tap any blue spell to open its lesson and try it out.'
          }</span>
        </div>
        <div class="tree-welcome-row tree-welcome-gold">
          <span class="tree-welcome-badge">★</span>
          <span><strong>${lang === 'de' ? 'Gold' : 'Gold'}:</strong> ${
            lang === 'de'
              ? 'Gemeistert! Wenn alle 3 Edelsteine eines Zaubers leuchten, öffnen sich die Pfeile zu neuen Zaubern darunter.'
              : 'Mastered! When a spell’s 3 gems light up Gold, the arrows open new spells below it.'
          }</span>
        </div>
        <div class="tree-welcome-row tree-welcome-locked">
          <span class="tree-welcome-badge">🔒</span>
          <span><strong>${lang === 'de' ? 'Gesperrt' : 'Locked'}:</strong> ${
            lang === 'de'
              ? 'Schalte sie frei, indem du die Zauber darüber meisterst — oder tippe sie an, falls du das Thema schon gut kannst.'
              : 'Unlock these by mastering the spells above — or tap one if you already know the topic and want to test out.'
          }</span>
        </div>
      </div>
      <div class="tree-welcome-navtip">${
        lang === 'de'
          ? '👆 Ziehen zum Verschieben · Mit 2 Fingern oder − / Fit / + zoomen'
          : '👆 Drag to move around · Pinch or tap − / Fit / + to zoom'
      }</div>
    `;

    const okBtn = document.createElement('button');
    okBtn.type = 'button';
    okBtn.className = 'primary-btn tree-welcome-cta';
    okBtn.textContent =
      lang === 'de' ? '🦉 Verstanden, los geht’s!' : '🦉 Got it, let’s explore!';
    if (starterNudgeEl) starterNudgeEl.classList.add('hidden');
    const dismissWelcome = (e: Event) => {
      e.stopPropagation();
      markSpellTreeIntroSeen();
      backdrop.remove();
      if (starterNudgeEl && !starterNudgeDismissed && !selectedId) {
        starterNudgeEl.classList.remove('hidden');
      }
    };
    okBtn.addEventListener('click', dismissWelcome);
    backdrop.addEventListener('click', (e) => {
      if (e.target === backdrop) dismissWelcome(e);
    });
    card.appendChild(okBtn);
    backdrop.appendChild(card);
    stage.appendChild(backdrop);
  }

  root.appendChild(stage);

  const inspector = document.createElement('div');
  inspector.className = 'graph-inspector is-empty';
  root.appendChild(inspector);

  const MAX_ZOOM = 2.4;
  const getFitZoom = (): number => {
    const availW = viewport.clientWidth > 80 ? viewport.clientWidth - 12 : Math.min(window.innerWidth || layout.width, layout.width) - 16;
    return Math.min(1.15, Math.max(0.18, availW / Math.max(1, layout.width)));
  };
  const getMinZoom = (): number => Math.min(0.22, getFitZoom());

  // Desktop starts at fit-width; narrow mobile screens start at a comfortable readable zoom (and can pinch out to Fit or in to 2.4x!)
  const isNarrowViewport = (): boolean => {
    const w = viewport.clientWidth > 80 ? viewport.clientWidth : window.innerWidth || 1024;
    return w < 720;
  };

  let currentZoom = isNarrowViewport() ? Math.max(getFitZoom(), 0.78) : getFitZoom();

  const updateZoomLabel = (): void => {
    const fitZ = getFitZoom();
    const isAtFit = Math.abs(currentZoom - fitZ) < 0.04;
    zoomFitBtn.textContent = isAtFit ? 'Fit' : `${Math.round(currentZoom * 100)}%`;
    zoomFitBtn.classList.toggle('is-fit', isAtFit);
  };

  const applySvgZoomSize = (): void => {
    const svg = viewport.querySelector<SVGSVGElement>('svg');
    if (!svg) return;
    const w = Math.max(160, Math.round(layout.width * currentZoom));
    const h = Math.max(120, Math.round(layout.height * currentZoom));
    svg.style.width = `${w}px`;
    svg.style.height = `${h}px`;
    svg.style.maxWidth = 'none';
    updateZoomLabel();
  };

  const setZoom = (nextZoom: number, anchorClientX?: number, anchorClientY?: number): void => {
    const clamped = Math.max(getMinZoom(), Math.min(MAX_ZOOM, nextZoom));
    const prevZoom = currentZoom;
    if (Math.abs(clamped - prevZoom) < 0.002) {
      applySvgZoomSize();
      return;
    }

    const rect = viewport.getBoundingClientRect();
    const localX =
      anchorClientX !== undefined && rect.width > 0
        ? anchorClientX - rect.left
        : viewport.clientWidth / 2;
    const localY =
      anchorClientY !== undefined && rect.height > 0
        ? anchorClientY - rect.top
        : viewport.clientHeight / 2;

    const treeX = (viewport.scrollLeft + localX) / Math.max(0.01, prevZoom);
    const treeY = (viewport.scrollTop + localY) / Math.max(0.01, prevZoom);

    currentZoom = clamped;
    applySvgZoomSize();

    viewport.scrollLeft = Math.max(0, treeX * currentZoom - localX);
    viewport.scrollTop = Math.max(0, treeY * currentZoom - localY);
  };

  zoomOutBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    setZoom(currentZoom / 1.25);
  });
  zoomInBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    setZoom(currentZoom * 1.25);
  });
  zoomFitBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    const fitZ = getFitZoom();
    if (Math.abs(currentZoom - fitZ) < 0.04) {
      setZoom(Math.max(1.0, fitZ * 1.8));
    } else {
      setZoom(fitZ);
      if (typeof viewport.scrollTo === 'function') {
        viewport.scrollTo({ left: 0, top: viewport.scrollTop, behavior: 'smooth' });
      } else {
        viewport.scrollLeft = 0;
      }
    }
  });

  // Two-finger pinch-to-zoom on touchscreens!
  let pinchActive = false;
  let pinchStartDist = 0;
  let pinchStartZoom = currentZoom;
  let pinchAnchorTreeX = 0;
  let pinchAnchorTreeY = 0;
  let justPinchedUntil = 0;

  const touchDist = (t1: Touch, t2: Touch): number =>
    Math.hypot(t2.clientX - t1.clientX, t2.clientY - t1.clientY);

  viewport.addEventListener(
    'touchstart',
    (e) => {
      if (e.touches.length === 2) {
        pinchActive = true;
        const [t1, t2] = [e.touches[0], e.touches[1]];
        pinchStartDist = Math.max(10, touchDist(t1, t2));
        pinchStartZoom = currentZoom;
        const rect = viewport.getBoundingClientRect();
        const midX = (t1.clientX + t2.clientX) / 2 - rect.left;
        const midY = (t1.clientY + t2.clientY) / 2 - rect.top;
        pinchAnchorTreeX = (viewport.scrollLeft + midX) / Math.max(0.01, currentZoom);
        pinchAnchorTreeY = (viewport.scrollTop + midY) / Math.max(0.01, currentZoom);
      }
    },
    { passive: true },
  );

  viewport.addEventListener(
    'touchmove',
    (e) => {
      if (!pinchActive || e.touches.length !== 2) return;
      e.preventDefault();
      const [t1, t2] = [e.touches[0], e.touches[1]];
      const dist = Math.max(10, touchDist(t1, t2));
      const scale = dist / pinchStartDist;
      const nextZoom = Math.max(getMinZoom(), Math.min(MAX_ZOOM, pinchStartZoom * scale));
      currentZoom = nextZoom;
      applySvgZoomSize();
      const rect = viewport.getBoundingClientRect();
      const midX = (t1.clientX + t2.clientX) / 2 - rect.left;
      const midY = (t1.clientY + t2.clientY) / 2 - rect.top;
      viewport.scrollLeft = Math.max(0, pinchAnchorTreeX * currentZoom - midX);
      viewport.scrollTop = Math.max(0, pinchAnchorTreeY * currentZoom - midY);
      justPinchedUntil = performance.now() + 260;
    },
    { passive: false },
  );

  const endPinch = (e: TouchEvent) => {
    if (pinchActive && e.touches.length < 2) {
      pinchActive = false;
      justPinchedUntil = performance.now() + 260;
    }
  };
  viewport.addEventListener('touchend', endPinch, { passive: true });
  viewport.addEventListener('touchcancel', endPinch, { passive: true });

  // Ctrl/Cmd + Mouse Wheel / Trackpad pinch zoom on desktop!
  viewport.addEventListener(
    'wheel',
    (e) => {
      if (!e.ctrlKey && !e.metaKey) return;
      e.preventDefault();
      const factor = Math.exp(-e.deltaY * 0.004);
      setZoom(currentZoom * factor, e.clientX, e.clientY);
    },
    { passive: false },
  );

  const getEffectiveZoom = (): number => currentZoom;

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
    if (typeof viewport.scrollTo === 'function') {
      viewport.scrollTo({ left: targetLeft, top: targetTop, behavior: 'smooth' });
    } else {
      viewport.scrollLeft = targetLeft;
      viewport.scrollTop = targetTop;
    }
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
      .map((e) => {
        const from = layout.nodeById.get(e.fromId);
        const to = layout.nodeById.get(e.toId);
        if (!from || !to) return '';
        const d = buildTopDownPath(from, to);
        const fromTier = getDisplayTier(e.fromId);
        const toTier = getDisplayTier(e.toId);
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
        const tier = getDisplayTier(n.spell.id);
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

    const prevScrollLeft = viewport.scrollLeft;
    const prevScrollTop = viewport.scrollTop;

    const multiCls = layout.pillars.length > 2 ? 'multi-pillar' : '';
    const initW = Math.max(160, Math.round(layout.width * currentZoom));
    const initH = Math.max(120, Math.round(layout.height * currentZoom));
    const svgSizeAttrs = `class="skill-graph-svg rpg-skill-tree-svg ${multiCls}" style="width:${initW}px;height:${initH}px;max-width:none;"`;

    viewport.innerHTML = `
      <svg ${svgSizeAttrs} viewBox="0 0 ${layout.width} ${layout.height}" role="img" aria-label="Interactive Spell Tree">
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

    viewport.scrollLeft = prevScrollLeft;
    viewport.scrollTop = prevScrollTop;

    updateZoomLabel();

    // Bind node click & double-click events!
    viewport.querySelectorAll<SVGGElement>('.svg-graph-node').forEach((gEl) => {
      gEl.addEventListener('click', (ev) => {
        if (panMoved || performance.now() < justPinchedUntil) return;
        ev.stopPropagation();
        const sid = gEl.dataset.spellId ?? null;
        selectedId = selectedId === sid ? null : sid;
        renderSvg();
        renderInspector();
        if (selectedId) {
          requestAnimationFrame(() => scrollNodeIntoView(selectedId!));
        }
      });
      gEl.addEventListener('dblclick', (ev) => {
        ev.stopPropagation();
        const sid = gEl.dataset.spellId;
        const nl = sid ? layout.nodeById.get(sid) : undefined;
        if (!nl) return;
        const tier = getDisplayTier(nl.spell.id);
        if (tier === 'locked' && callbacks.onChallengeSkip) {
          callbacks.onChallengeSkip(nl.spellIndex);
        } else {
          callbacks.onLearnSpell(nl.spellIndex);
        }
      });
    });
    viewport.querySelector('svg')?.addEventListener('click', () => {
      if (panMoved || performance.now() < justPinchedUntil) return;
      if (selectedId !== null) {
        selectedId = null;
        renderSvg();
        renderInspector();
      }
    });
  };

  const renderInspector = (): void => {
    inspector.innerHTML = '';
    const isEmpty = !selectedId;
    inspector.classList.toggle('is-empty', isEmpty);
    inspector.classList.toggle('compact', isEmpty);
    if (starterNudgeEl) {
      const welcomeOpen = Boolean(stage.querySelector('.tree-welcome-backdrop'));
      starterNudgeEl.classList.toggle('hidden', welcomeOpen || starterNudgeDismissed || !isEmpty);
    }
    if (!selectedId) {
      return;
    }

    const nl = layout.nodeById.get(selectedId);
    if (!nl) return;
    const s = nl.spell;
    const tier = getDisplayTier(s.id);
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
              ? `⚔️ Lernbar · ${cleanCount}/${MASTERY_CLEAN_SOLVES_REQUIRED} gemeistert`
              : `⚔️ Ready · ${cleanCount}/${MASTERY_CLEAN_SOLVES_REQUIRED} mastered`
            : lang === 'de'
              ? '🔒 Gesperrt · Überspringbar mit 3× Prüfung'
              : '🔒 Locked · Skip ahead with 3× challenge';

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
        const reqTier = getDisplayTier(req.id);
        chip.className = `rpg-req-chip rpg-pill-${reqTier}`;
        chip.textContent = `${reqTier === 'mastered' ? '★' : reqTier === 'practicing' ? '⚔' : '🔒'} ${pick(req.name, lang)}`;
        chip.addEventListener('click', () => {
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

    if (tier === 'locked') {
      if (callbacks.onChallengeSkip) {
        const challengeBtn = document.createElement('button');
        challengeBtn.type = 'button';
        challengeBtn.className = 'mini-btn mini-btn-primary rpg-challenge-btn';
        challengeBtn.textContent =
          lang === 'de'
            ? '⚡ Prüfung zum Überspringen (3× schnell)'
            : '⚡ Challenge to Skip Ahead (3× fast)';
        challengeBtn.addEventListener('click', () => callbacks.onChallengeSkip?.(nl.spellIndex));
        actions.appendChild(challengeBtn);
      }
    } else if (tier !== 'mastered') {
      const learnBtn = document.createElement('button');
      learnBtn.type = 'button';
      learnBtn.className = 'mini-btn mini-btn-primary';
      learnBtn.textContent = `📖 ${pick(UI_STRINGS.learnSpell, lang)}`;
      learnBtn.addEventListener('click', () => callbacks.onLearnSpell(nl.spellIndex));
      actions.appendChild(learnBtn);

      if (callbacks.onMasteryTrial) {
        const left = Math.max(1, MASTERY_CLEAN_SOLVES_REQUIRED - cleanCount);
        const masterBtn = document.createElement('button');
        masterBtn.type = 'button';
        masterBtn.className = 'mini-btn rpg-challenge-btn rpg-master-now-btn';
        masterBtn.textContent =
          left === MASTERY_CLEAN_SOLVES_REQUIRED
            ? lang === 'de'
              ? '⚡ Jetzt meistern (3× schnell)'
              : '⚡ Master Now (3× fast)'
            : lang === 'de'
              ? `⚡ Jetzt meistern (${left} übrig)`
              : `⚡ Master Now (${left} left)`;
        masterBtn.addEventListener('click', () => callbacks.onMasteryTrial?.(nl.spellIndex));
        actions.appendChild(masterBtn);
      }

      const dummyBtn = document.createElement('button');
      dummyBtn.type = 'button';
      dummyBtn.className = 'mini-btn';
      dummyBtn.textContent = `🎯 ${lang === 'de' ? 'Üben' : 'Practice'}`;
      dummyBtn.addEventListener('click', () => callbacks.onPracticeDummy(nl.spellIndex, false));
      actions.appendChild(dummyBtn);
    } else {
      const dummyBtn = document.createElement('button');
      dummyBtn.type = 'button';
      dummyBtn.className = 'mini-btn mini-btn-primary';
      dummyBtn.textContent = `🎯 ${pick(UI_STRINGS.practiceAgain, lang)}`;
      dummyBtn.addEventListener('click', () => callbacks.onPracticeDummy(nl.spellIndex, false));
      actions.appendChild(dummyBtn);

      const learnBtn = document.createElement('button');
      learnBtn.type = 'button';
      learnBtn.className = 'mini-btn';
      learnBtn.textContent = `📖 ${lang === 'de' ? 'Lektion' : 'Lesson'}`;
      learnBtn.addEventListener('click', () => callbacks.onLearnSpell(nl.spellIndex));
      actions.appendChild(learnBtn);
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

  renderSvg();
  renderInspector();

  // After DOM mount, calibrate exact fit/readable zoom from real viewport width!
  if (typeof requestAnimationFrame === 'function') {
    requestAnimationFrame(() => {
      if (viewport.clientWidth <= 80) return;
      const fitZ = getFitZoom();
      currentZoom = isNarrowViewport() ? Math.max(fitZ, 0.78) : fitZ;
      applySvgZoomSize();
    });
  }

  return root;
}
