import { getLang, pick, UI_STRINGS } from '../i18n/strings';
import {
  computeSkillGraphState,
  hasWordProblem,
  MASTERY_CLEAN_SOLVES_REQUIRED,
  RpgSkillTier,
  SkillGraphState,
  SpellMasteryRecord,
} from '../math/curriculum';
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

const NODE_W = 136;
const NODE_H = 54;
const NODE_GAP_X = 12;
const NODE_GAP_Y = 26;
const PILLAR_PAD_X = 14;
const PILLAR_GAP = 14;
const LEFT_TIER_GUTTER = 62;
const RIGHT_MARGIN = 18;
const TOP_HEADER = 56;
const TIER_PAD_Y = 18;
const TIER_GAP_Y = 14;
const MAX_COLS_PER_PILLAR = 2;

/**
 * Computes a deterministic, collision-free TOP-DOWN RPG Skill Tree layout:
 * - Vertical axis (Y): Grades 1 (Top) → 7 (Bottom), with global topological sub-rows within
 *   each grade so EVERY directed edge flows strictly top-to-bottom (`from.y < to.y`)!
 * - Horizontal axis (X): Up to 5 vertical RPG Skill Pillars (Math Branches), dynamically
 *   sized to fit side-by-side sibling nodes with zero overlaps.
 */
export function computeSkillGraphLayout(spells: readonly SpellDef[]): SkillGraphLayout {
  const indexById = new Map<string, number>();
  const byId = new Map<string, SpellDef>();
  spells.forEach((s, idx) => {
    indexById.set(s.id, idx);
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
  const height = Math.max(260, curY + 8);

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
}

/**
 * Renders a Top-Down RPG Skill Tree SVG with 3 unmistakable colors:
 * - Gold: Mastered (>= 3 clean, fast, hint-free solves — or implicitly proven via a higher mastered spell)
 * - Cyan-Blue: Practicing (currently active & ready to choose, with 3 live mastery pips)
 * - Slate: Not yet freed up (locked until prerequisites above are mastered)
 */
export function renderInteractiveSkillGraph(
  spells: readonly SpellDef[],
  learnedSpellIds: ReadonlySet<string>,
  spellRatings: ReadonlyMap<string, SkullRating>,
  callbacks: SkillGraphViewCallbacks,
  spellMastery?: ReadonlyMap<string, SpellMasteryRecord>,
): HTMLElement {
  const lang = getLang();
  const layout = computeSkillGraphLayout(spells);
  const graphState: SkillGraphState = computeSkillGraphState(
    spells,
    learnedSpellIds,
    spellRatings,
    spellMastery,
  );

  const root = document.createElement('div');
  root.className = 'skill-graph-shell';

  let selectedId: string | null = null;
  let edgeFilter: 'all' | 'trains' = 'all';
  let zoom = 0.78;

  // Count the 3 clear RPG tiers
  let masteredCount = 0;
  let practicingCount = 0;
  let lockedCount = 0;
  for (const tier of graphState.rpgTierById.values()) {
    if (tier === 'mastered') masteredCount++;
    else if (tier === 'practicing') practicingCount++;
    else lockedCount++;
  }

  // Top RPG Skill Tree summary + 3-color legend + zoom controls
  const toolbar = document.createElement('div');
  toolbar.className = 'pace-banner rpg-tree-banner';
  toolbar.innerHTML = `
    <div class="pace-banner-top">
      <strong>🌳 ${lang === 'de' ? 'RPG-Talentbaum (Kl. 1–7)' : 'RPG Skill Tree (Grades 1–7)'}</strong>
      <span class="pace-pill">★ ${masteredCount} · ⚔️ ${practicingCount} · 🔒 ${lockedCount}</span>
    </div>
    <div class="graph-toolbar-row">
      <div class="graph-legend-inline rpg-legend-3color">
        <span class="rpg-leg-mastered"><i style="background:#ffd25a"></i> ${lang === 'de' ? 'Gemeistert (≥3× schnell ohne Tipp)' : 'Mastered (≥3× fast, no hints)'}</span>
        <span class="rpg-leg-practicing"><i style="background:#38bdf8"></i> ${lang === 'de' ? 'Am Üben (wählbar)' : 'Practicing (active)'}</span>
        <span class="rpg-leg-locked"><i style="background:#475569"></i> ${lang === 'de' ? 'Noch nicht freigeschaltet' : 'Not yet freed up'}</span>
      </div>
      <div class="graph-zoom-controls">
        <button type="button" class="mini-btn" data-action="edge-toggle">${lang === 'de' ? 'Alle Pfade' : 'All Paths'}</button>
        <button type="button" class="mini-btn" data-action="zoom-out">−</button>
        <button type="button" class="mini-btn" data-action="zoom-reset">78%</button>
        <button type="button" class="mini-btn" data-action="zoom-in">+</button>
      </div>
    </div>
  `;
  root.appendChild(toolbar);

  const viewport = document.createElement('div');
  viewport.className = 'skill-graph-viewport rpg-tree-viewport';
  root.appendChild(viewport);

  const inspector = document.createElement('div');
  inspector.className = 'graph-inspector';
  root.appendChild(inspector);

  /** Smooth top-down RPG skill-tree branch connector (bottom-center of parent -> top-center of child). */
  const buildTopDownPath = (from: GraphNodeLayout, to: GraphNodeLayout): string => {
    const sx = from.x + from.width / 2;
    const sy = from.y + from.height;
    const tx = to.x + to.width / 2;
    const ty = to.y;
    const dy = Math.max(20, ty - sy);
    const cOff = Math.min(72, dy * 0.48);
    if (Math.abs(sx - tx) < 1 && dy <= NODE_GAP_Y + 10) {
      return `M ${sx} ${sy} L ${tx} ${ty}`;
    }
    return `M ${sx} ${sy} C ${sx} ${sy + cOff}, ${tx} ${ty - cOff}, ${tx} ${ty}`;
  };

  const getHighlightedIds = (focusId: string | null): Set<string> => {
    const out = new Set<string>();
    if (!focusId) return out;
    out.add(focusId);
    const byId = new Map(spells.map((s) => [s.id, s]));
    const queue = [...(byId.get(focusId)?.trains ?? []), ...(byId.get(focusId)?.requires ?? [])];
    while (queue.length > 0) {
      const id = queue.shift()!;
      if (out.has(id)) continue;
      out.add(id);
      for (const nxt of byId.get(id)?.trains ?? []) {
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
          <rect x="${pillar.x}" y="42" width="${pillar.width}" height="${layout.height - 50}" rx="14"
            fill="rgba(15, 23, 42, 0.54)" stroke="rgba(148,163,184,0.12)" stroke-width="1" />
          <rect x="${pillar.x + 6}" y="8" width="${pillar.width - 12}" height="30" rx="9"
            fill="rgba(22, 33, 62, 0.92)" stroke="${meta.color}" stroke-opacity="0.55" stroke-width="1.2" />
          <text x="${cx}" y="27" text-anchor="middle" font-size="11.5" font-weight="800" fill="${meta.color}">${escapeXml(`${meta.icon} ${pick(meta, lang)}`)}</text>
        `;
      })
      .join('');

    // 2. Horizontal Grade Tier Bands & Left-Gutter Tier Badges
    const tiersSvg = layout.tierRows
      .map((row) => {
        const midY = row.y + row.height / 2;
        return `
          <line x1="${LEFT_TIER_GUTTER - 4}" y1="${row.y}" x2="${layout.width - RIGHT_MARGIN}" y2="${row.y}"
            stroke="rgba(148,163,184,0.14)" stroke-dasharray="4 5" />
          <rect x="6" y="${midY - 14}" width="48" height="28" rx="8"
            fill="rgba(15, 23, 42, 0.85)" stroke="rgba(148,163,184,0.24)" stroke-width="1" />
          <text x="30" y="${midY + 4}" text-anchor="middle" font-size="11" font-weight="800" fill="#cbd5e1">${lang === 'de' ? `Kl. ${row.grade}` : `Gr. ${row.grade}`}</text>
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
        let width = 1.6;
        let dash = 'stroke-dasharray="4 4"';
        let marker = 'url(#rpg-arrow-locked)';

        if (fromTier === 'mastered' && toTier === 'mastered') {
          stroke = '#ffd25a';
          opacity = 0.82;
          width = 2.6;
          dash = '';
          marker = 'url(#rpg-arrow-mastered)';
        } else if (toTier === 'practicing' || fromTier === 'mastered' || fromTier === 'practicing') {
          stroke = '#38bdf8';
          opacity = toTier === 'practicing' ? 0.72 : 0.35;
          width = toTier === 'practicing' ? 2.2 : 1.6;
          dash = toTier === 'practicing' ? '' : 'stroke-dasharray="4 4"';
          marker = 'url(#rpg-arrow-practicing)';
        }

        if (hasSelection) {
          if (isActive) {
            stroke = toTier === 'mastered' ? '#ffd25a' : '#38bdf8';
            opacity = 0.98;
            width = 3.0;
            dash = '';
            marker = toTier === 'mastered' ? 'url(#rpg-arrow-mastered)' : 'url(#rpg-arrow-practicing)';
          } else {
            opacity = 0.08;
          }
        }

        return `<path d="${d}" fill="none" stroke="${stroke}" stroke-opacity="${opacity}" stroke-width="${width}" ${dash} marker-end="${marker}" />`;
      })
      .join('');

    // 4. Ornate 3-Color RPG Talent Nodes with live 3-gem Mastery Pips!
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
        const opacity = dimmed ? 0.24 : tier === 'locked' ? 0.72 : 1;
        const strokeWidth = isSel ? 3.0 : tier === 'locked' ? 1.3 : 2.0;
        const strokeColor = isSel ? '#ffffff' : st.stroke;
        const title = truncateLabel(pick(n.spell.name, lang), 16);

        const rec = spellMastery?.get(n.spell.id);
        const cleanCount =
          tier === 'mastered'
            ? MASTERY_CLEAN_SOLVES_REQUIRED
            : Math.min(MASTERY_CLEAN_SOLVES_REQUIRED, rec?.cleanFastSolves ?? 0);

        const badgePrefix =
          detailedStatus === 'trained' ? '★↪' : st.icon;
        const metaLine = `${badgePrefix} ⚡${n.spell.basePower}`;

        // 3 RPG Mastery Gems along bottom-right of each node!
        const gemsSvg = Array.from({ length: MASTERY_CLEAN_SOLVES_REQUIRED }, (_, idx) => {
          const lit = idx < cleanCount;
          const cx = n.width - 28 + idx * 9;
          const cy = n.height - 9;
          const fill = lit
            ? tier === 'mastered'
              ? '#ffd25a'
              : '#38bdf8'
            : 'rgba(15, 23, 42, 0.85)';
          const gemStroke = lit ? '#ffffff' : st.stroke;
          return `<circle cx="${cx}" cy="${cy}" r="3.2" fill="${fill}" stroke="${gemStroke}" stroke-width="0.9" />`;
        }).join('');

        return `
          <g class="svg-graph-node rpg-node-${tier}" data-spell-id="${n.spell.id}" data-rpg-tier="${tier}" transform="translate(${n.x}, ${n.y})" opacity="${opacity}" style="cursor:pointer" ${st.filter ? `filter="${st.filter}"` : ''}>
            <rect width="${n.width}" height="${n.height}" rx="12" fill="${st.fill}" stroke="${strokeColor}" stroke-width="${strokeWidth}" />
            <text x="9" y="16" font-size="9.5" font-weight="800" fill="${st.meta}">${escapeXml(metaLine)}</text>
            <text x="${n.width - 8}" y="16" text-anchor="end" font-size="8.5" font-weight="700" fill="${st.meta}" opacity="0.85">${escapeXml(n.spell.lehrplanRef)}</text>
            <text x="9" y="34" font-size="11.5" font-weight="800" fill="${st.text}">${escapeXml(title)}</text>
            <text x="9" y="${n.height - 6}" font-size="8.5" font-weight="700" fill="${st.meta}" opacity="0.85">${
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

    const scaledW = Math.round(layout.width * zoom);
    const scaledH = Math.round(layout.height * zoom);

    viewport.innerHTML = `
      <svg class="skill-graph-svg rpg-skill-tree-svg" width="${scaledW}" height="${scaledH}" viewBox="0 0 ${layout.width} ${layout.height}" role="img" aria-label="Interactive RPG Skill Tree">
        <defs>
          <linearGradient id="rpg-node-mastered" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#5a3f12" />
            <stop offset="100%" stop-color="#2a1d08" />
          </linearGradient>
          <linearGradient id="rpg-node-practicing" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#0f3d61" />
            <stop offset="100%" stop-color="#092138" />
          </linearGradient>
          <linearGradient id="rpg-node-locked" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#192238" />
            <stop offset="100%" stop-color="#0f1626" />
          </linearGradient>
          <filter id="rpg-glow-gold" x="-15%" y="-15%" width="130%" height="130%">
            <feDropShadow dx="0" dy="0" stdDeviation="2.5" flood-color="#ffd25a" flood-opacity="0.38" />
          </filter>
          <filter id="rpg-glow-cyan" x="-15%" y="-15%" width="130%" height="130%">
            <feDropShadow dx="0" dy="0" stdDeviation="2.2" flood-color="#38bdf8" flood-opacity="0.35" />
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

    // Bind node click events!
    viewport.querySelectorAll<SVGGElement>('.svg-graph-node').forEach((gEl) => {
      gEl.addEventListener('click', (ev) => {
        ev.stopPropagation();
        const sid = gEl.dataset.spellId ?? null;
        selectedId = selectedId === sid ? null : sid;
        renderSvg();
        renderInspector();
      });
    });
    viewport.querySelector('svg')?.addEventListener('click', () => {
      if (selectedId !== null) {
        selectedId = null;
        renderSvg();
        renderInspector();
      }
    });
  };

  const renderInspector = (): void => {
    inspector.innerHTML = '';
    if (!selectedId) {
      inspector.innerHTML = `<div class="graph-inspector-hint">${
        lang === 'de'
          ? 'Tippe auf einen Zauber im Talentbaum, um deinen Meister-Fortschritt (3× schnell & ohne Tipp) zu sehen und direkt loszulegen!'
          : 'Click any skill node in the tree to see your mastery progress (3× fast & hint-free) and jump straight in!'
      }</div>`;
      return;
    }

    const nl = layout.nodeById.get(selectedId);
    if (!nl) return;
    const s = nl.spell;
    const tier = graphState.rpgTierById.get(s.id) ?? 'locked';
    const detailedStatus = graphState.statusById.get(s.id) ?? 'locked';
    const viaId = graphState.trainedImplicit.get(s.id);
    const viaSpell = viaId ? layout.nodeById.get(viaId)?.spell : null;
    const rec = spellMastery?.get(s.id);
    const cleanCount = rec?.cleanFastSolves ?? 0;

    const reqNames = (s.requires ?? [])
      .map((id) => layout.nodeById.get(id)?.spell)
      .filter((x): x is SpellDef => Boolean(x))
      .map((x) => pick(x.name, lang));
    const trainsNames = (s.trains ?? [])
      .map((id) => layout.nodeById.get(id)?.spell)
      .filter((x): x is SpellDef => Boolean(x))
      .map((x) => pick(x.name, lang));

    const statusBadge =
      detailedStatus === 'trained' && viaSpell
        ? lang === 'de'
          ? `★ Gemeistert über ${pick(viaSpell.name, lang)}`
          : `★ Mastered via ${pick(viaSpell.name, lang)}`
        : tier === 'mastered'
          ? lang === 'de'
            ? `★ Gemeistert (${Math.max(cleanCount, MASTERY_CLEAN_SOLVES_REQUIRED)}/${MASTERY_CLEAN_SOLVES_REQUIRED})`
            : `★ Mastered (${Math.max(cleanCount, MASTERY_CLEAN_SOLVES_REQUIRED)}/${MASTERY_CLEAN_SOLVES_REQUIRED})`
          : tier === 'practicing'
            ? lang === 'de'
              ? `⚔️ Am Üben · ${cleanCount}/${MASTERY_CLEAN_SOLVES_REQUIRED} schnell ohne Tipp`
              : `⚔️ Practicing · ${cleanCount}/${MASTERY_CLEAN_SOLVES_REQUIRED} fast & hint-free`
            : lang === 'de'
              ? '🔒 Noch nicht freigeschaltet'
              : '🔒 Not yet freed up';

    const info = document.createElement('div');
    info.className = 'graph-inspector-info';
    info.innerHTML = `
      <div class="graph-inspector-title">
        <strong>${pick(s.name, lang)}</strong>
        <span class="grade-chip">${pick(UI_STRINGS.gradeLabel, lang)} ${s.grade} · ${s.lehrplanRef} · ⚡ ${s.basePower}</span>
        <span class="pace-pill rpg-pill-${tier}">${statusBadge}</span>
      </div>
      <div class="graph-inspector-topic">${pick(s.topic, lang)}</div>
      ${
        reqNames.length > 0
          ? `<div class="graph-inspector-edges">${lang === 'de' ? 'Freigeschaltet durch' : 'Unlocked by'}: ${reqNames.join(', ')}</div>`
          : ''
      }
      ${
        trainsNames.length > 0
          ? `<div class="graph-inspector-edges" style="color:#ffd25a">${lang === 'de' ? 'Meistert automatisch mit' : 'Also masters'}: ${trainsNames.join(', ')}</div>`
          : ''
      }
    `;

    const actions = document.createElement('div');
    actions.className = 'graph-inspector-actions';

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

    inspector.append(info, actions);
  };

  // Wire toolbar buttons
  const edgeBtn = toolbar.querySelector<HTMLButtonElement>('[data-action="edge-toggle"]')!;
  const zoomOutBtn = toolbar.querySelector<HTMLButtonElement>('[data-action="zoom-out"]')!;
  const zoomResetBtn = toolbar.querySelector<HTMLButtonElement>('[data-action="zoom-reset"]')!;
  const zoomInBtn = toolbar.querySelector<HTMLButtonElement>('[data-action="zoom-in"]')!;

  const syncZoomLabel = () => {
    zoomResetBtn.textContent = `${Math.round(zoom * 100)}%`;
  };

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
    zoom = Math.max(0.45, Math.round((zoom - 0.12) * 100) / 100);
    syncZoomLabel();
    renderSvg();
  });
  zoomInBtn.addEventListener('click', () => {
    zoom = Math.min(1.3, Math.round((zoom + 0.12) * 100) / 100);
    syncZoomLabel();
    renderSvg();
  });
  zoomResetBtn.addEventListener('click', () => {
    zoom = 0.78;
    syncZoomLabel();
    renderSvg();
  });

  renderSvg();
  renderInspector();

  return root;
}
