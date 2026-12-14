import { getLang, pick, UI_STRINGS } from '../i18n/strings';
import {
  computeSkillGraphState,
  hasWordProblem,
  NodeMasteryStatus,
  SkillGraphState,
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
  fromId: string; // lower / prerequisite or trained node
  toId: string; // higher / dependent node
  kind: 'trains' | 'requires';
}

export interface GraphLaneLayout {
  branch: MathBranch;
  y: number;
  height: number;
}

export interface SkillGraphLayout {
  width: number;
  height: number;
  nodes: GraphNodeLayout[];
  nodeById: Map<string, GraphNodeLayout>;
  edges: GraphEdgeLayout[];
  lanes: GraphLaneLayout[];
  colX: Map<number, number>;
}

const BRANCH_ORDER: readonly MathBranch[] = [
  'arithmetic',
  'fractions',
  'logic',
  'geometry',
  'measures',
];

const BRANCH_TITLES: Record<MathBranch, { de: string; en: string; color: string }> = {
  arithmetic: { de: '➕ Zahlen & Algorithmen', en: '➕ Numbers & Algorithms', color: '#ffb347' },
  fractions: { de: '🍕 Brüche, Komma & %', en: '🍕 Fractions, Decimals & %', color: '#56f5a8' },
  logic: { de: '🔮 Algebra, Logik & Daten', en: '🔮 Algebra, Logic & Data', color: '#c578ff' },
  geometry: { de: '📐 Geometrie & Winkel', en: '📐 Geometry & Angles', color: '#62ffd0' },
  measures: { de: '⏰ Größen, Einheiten & Maßstab', en: '⏰ Measures, Units & Scale', color: '#ffd25a' },
};

const NODE_W = 148;
const NODE_H = 44;
const COL_GAP = 188;
const LEFT_MARGIN = 26;
const TOP_HEADER = 44;
const LANE_PAD_Y = 22;
const NODE_GAP_Y = 14;
const LANE_GAP = 16;

/**
 * Computes a deterministic, collision-free layered DAG layout:
 * - Columns (X): Grades 1 → 7
 * - Swimlanes (Y): 5 orthogonal Math Branches
 * - Edges: left-to-right arrows showing `trains` (implicit mastery) & `requires` (prerequisites)
 */
export function computeSkillGraphLayout(spells: readonly SpellDef[]): SkillGraphLayout {
  const indexById = new Map<string, number>();
  spells.forEach((s, idx) => indexById.set(s.id, idx));

  const colX = new Map<number, number>();
  for (let g = 1; g <= 7; g++) {
    colX.set(g, LEFT_MARGIN + (g - 1) * COL_GAP);
  }

  // Group spells by (branch, grade)
  const cellMap = new Map<string, SpellDef[]>();
  for (const s of spells) {
    const key = `${s.branch}:${s.grade}`;
    const arr = cellMap.get(key) ?? [];
    arr.push(s);
    cellMap.set(key, arr);
  }

  const lanes: GraphLaneLayout[] = [];
  const nodes: GraphNodeLayout[] = [];
  const nodeById = new Map<string, GraphNodeLayout>();

  let curY = TOP_HEADER;
  for (const branch of BRANCH_ORDER) {
    let maxInCell = 1;
    for (let g = 1; g <= 7; g++) {
      const count = cellMap.get(`${branch}:${g}`)?.length ?? 0;
      if (count > maxInCell) maxInCell = count;
    }

    const contentH = maxInCell * NODE_H + (maxInCell - 1) * NODE_GAP_Y;
    const laneH = contentH + LANE_PAD_Y * 2 + 18; // extra 18px for swimlane title
    lanes.push({ branch, y: curY, height: laneH });

    for (let g = 1; g <= 7; g++) {
      const rawList = cellMap.get(`${branch}:${g}`) ?? [];
      if (rawList.length === 0) continue;
      // Topological sort within the same (branch, grade) cell so prerequisites always sit ABOVE dependents!
      const cellIds = new Set(rawList.map((s) => s.id));
      const list: SpellDef[] = [];
      const placed = new Set<string>();
      const remaining = [...rawList];
      let guard = remaining.length * remaining.length + 2;
      while (remaining.length > 0 && guard-- > 0) {
        let progressed = false;
        for (let i = 0; i < remaining.length; i++) {
          const cand = remaining[i];
          const deps = [...(cand.requires ?? []), ...(cand.trains ?? [])].filter(
            (d) => cellIds.has(d) && !placed.has(d),
          );
          if (deps.length === 0) {
            list.push(cand);
            placed.add(cand.id);
            remaining.splice(i, 1);
            progressed = true;
            break;
          }
        }
        if (!progressed) {
          const next = remaining.shift()!;
          list.push(next);
          placed.add(next.id);
        }
      }
      const cellTotalH = list.length * NODE_H + (list.length - 1) * NODE_GAP_Y;
      const startY = curY + 22 + LANE_PAD_Y + (contentH - cellTotalH) / 2;
      const x = colX.get(g)!;
      list.forEach((spell, i) => {
        const y = startY + i * (NODE_H + NODE_GAP_Y);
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

    curY += laneH + LANE_GAP;
  }

  // Build deduplicated directed edges (lower skill -> higher skill)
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

  const width = LEFT_MARGIN * 2 + 6 * COL_GAP + NODE_W;
  const height = curY + 12;

  return { width, height, nodes, nodeById, edges, lanes, colX };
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
 * Renders a real interactive SVG Directed Skill Graph with zoom controls,
 * neighborhood edge highlighting, mastery states, and a bottom Node Inspector!
 */
export function renderInteractiveSkillGraph(
  spells: readonly SpellDef[],
  learnedSpellIds: ReadonlySet<string>,
  spellRatings: ReadonlyMap<string, SkullRating>,
  callbacks: SkillGraphViewCallbacks,
): HTMLElement {
  const lang = getLang();
  const layout = computeSkillGraphLayout(spells);
  const graphState: SkillGraphState = computeSkillGraphState(spells, learnedSpellIds, spellRatings);

  const root = document.createElement('div');
  root.className = 'skill-graph-shell';

  let selectedId: string | null = null;
  let edgeFilter: 'all' | 'trains' = 'all';
  let zoom = 0.86;

  // Top summary + toolbar
  const toolbar = document.createElement('div');
  toolbar.className = 'pace-banner';
  const frontierCount = [...graphState.statusById.values()].filter((s) => s === 'frontier').length;
  toolbar.innerHTML = `
    <div class="pace-banner-top">
      <strong>🕸️ ${lang === 'de' ? 'LehrplanPLUS Wissensnetz (Kl. 1–7)' : 'LehrplanPLUS Skill Graph (Grades 1–7)'}</strong>
      <span class="pace-pill">★ ${graphState.masteredDirect.size} · ↪ ${graphState.trainedImplicit.size} · ● ${frontierCount} / ${spells.length}</span>
    </div>
    <div class="graph-toolbar-row">
      <div class="graph-legend-inline">
        <span><i style="background:#ffd25a"></i> ${lang === 'de' ? 'Gemeistert' : 'Mastered'}</span>
        <span><i style="background:#62ffd0"></i> ${lang === 'de' ? 'Mittrainiert' : 'Trained via higher'}</span>
        <span><i style="background:#ff9f43"></i> ${lang === 'de' ? 'Bereit' : 'Frontier'}</span>
        <span><i style="background:#62ffd0;height:3px;border-radius:1px;width:14px"></i> ${lang === 'de' ? 'Trainiert mit' : 'Implicitly trains'}</span>
        <span><i style="background:#818cf8;height:2px;border-radius:1px;width:14px"></i> ${lang === 'de' ? 'Voraussetzung' : 'Requires'}</span>
      </div>
      <div class="graph-zoom-controls">
        <button type="button" class="mini-btn" data-action="edge-toggle">${lang === 'de' ? 'Alle Pfeile' : 'All Arrows'}</button>
        <button type="button" class="mini-btn" data-action="zoom-out">−</button>
        <button type="button" class="mini-btn" data-action="zoom-reset">86%</button>
        <button type="button" class="mini-btn" data-action="zoom-in">+</button>
      </div>
    </div>
  `;
  root.appendChild(toolbar);

  const viewport = document.createElement('div');
  viewport.className = 'skill-graph-viewport';
  root.appendChild(viewport);

  const inspector = document.createElement('div');
  inspector.className = 'graph-inspector';
  root.appendChild(inspector);

  const buildCurvePath = (from: GraphNodeLayout, to: GraphNodeLayout): string => {
    const sameCol = Math.abs(from.x - to.x) < 1;
    if (sameCol) {
      // Connect vertically (bottom -> top if flowing down, or top -> bottom if flowing up)
      // so same-grade arrows point cleanly ↓ / ↑ instead of hooking backwards to the left!
      const goingDown = to.y >= from.y;
      const sx = from.x + from.width / 2;
      const sy = goingDown ? from.y + from.height : from.y;
      const tx = to.x + to.width / 2;
      const ty = goingDown ? to.y : to.y + to.height;
      const dy = Math.abs(ty - sy);
      // Adjacent nodes in the same cell get a straight clean vertical arrow;
      // longer same-column jumps across lanes curve gently right while STILL arriving vertically!
      if (dy <= NODE_GAP_Y + 8) {
        return `M ${sx} ${sy} L ${tx} ${ty}`;
      }
      const bulge = Math.min(42, 16 + dy * 0.08);
      const ctrlY1 = goingDown ? sy + Math.min(36, dy * 0.35) : sy - Math.min(36, dy * 0.35);
      const ctrlY2 = goingDown ? ty - Math.min(36, dy * 0.35) : ty + Math.min(36, dy * 0.35);
      return `M ${sx} ${sy} C ${sx + bulge} ${ctrlY1}, ${tx + bulge} ${ctrlY2}, ${tx} ${ty}`;
    }
    const sx = from.x + from.width;
    const sy = from.y + from.height / 2;
    const tx = to.x;
    const ty = to.y + to.height / 2;
    const dx = Math.max(36, Math.abs(tx - sx) * 0.44);
    return `M ${sx} ${sy} C ${sx + dx} ${sy}, ${tx - dx} ${ty}, ${tx} ${ty}`;
  };

  const getHighlightedIds = (focusId: string | null): Set<string> => {
    const out = new Set<string>();
    if (!focusId) return out;
    out.add(focusId);
    // Include direct prerequisites, trained lower skills (transitively!), and direct dependents!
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

    // 1. Grade column headers & vertical gridlines
    const colsSvg = Array.from({ length: 7 }, (_, idx) => {
      const g = idx + 1;
      const x = layout.colX.get(g)!;
      const cx = x + NODE_W / 2;
      return `
        <line x1="${cx}" y1="30" x2="${cx}" y2="${layout.height - 10}" stroke="rgba(148,163,184,0.12)" stroke-dasharray="4 4" />
        <text x="${cx}" y="22" text-anchor="middle" font-size="13" font-weight="800" fill="#94a3b8">${lang === 'de' ? `Klasse ${g}` : `Grade ${g}`}</text>
      `;
    }).join('');

    // 2. Branch swimlane backgrounds
    const lanesSvg = layout.lanes
      .map((lane) => {
        const meta = BRANCH_TITLES[lane.branch];
        return `
          <rect x="8" y="${lane.y}" width="${layout.width - 16}" height="${lane.height}" rx="12"
            fill="rgba(15, 23, 42, 0.56)" stroke="rgba(255,255,255,0.08)" stroke-width="1" />
          <text x="20" y="${lane.y + 17}" font-size="11.5" font-weight="800" fill="${meta.color}">${escapeXml(pick(meta, lang))}</text>
        `;
      })
      .join('');

    // 3. Directed Bezier Edges
    const edgesSvg = layout.edges
      .filter((e) => edgeFilter === 'all' || e.kind === 'trains')
      .map((e) => {
        const from = layout.nodeById.get(e.fromId);
        const to = layout.nodeById.get(e.toId);
        if (!from || !to) return '';
        const d = buildCurvePath(from, to);
        const isTrains = e.kind === 'trains';
        const isActive = hasSelection && hlNodes.has(e.fromId) && hlNodes.has(e.toId);
        const isTrainedGlow =
          isTrains &&
          (graphState.masteredDirect.has(e.toId) || graphState.trainedImplicit.has(e.toId));

        let stroke = isTrains ? '#5eead4' : '#818cf8';
        let opacity = isTrains ? 0.42 : 0.28;
        let width = isTrains ? 2.0 : 1.3;
        let marker = isTrains ? 'url(#arrow-trains)' : 'url(#arrow-req)';

        if (isTrainedGlow) {
          stroke = '#34d399';
          opacity = 0.8;
          width = 2.5;
        }
        if (hasSelection) {
          if (isActive) {
            stroke = isTrains ? '#62ffd0' : '#fbbf24';
            opacity = 0.96;
            width = isTrains ? 3.0 : 2.2;
            marker = isTrains ? 'url(#arrow-trains-hi)' : 'url(#arrow-req-hi)';
          } else {
            opacity = 0.08;
          }
        }

        const dash = isTrains ? '' : 'stroke-dasharray="5 4"';
        return `<path d="${d}" fill="none" stroke="${stroke}" stroke-opacity="${opacity}" stroke-width="${width}" ${dash} marker-end="${marker}" />`;
      })
      .join('');

    // 4. Interactive Node Cards
    const palette: Record<NodeMasteryStatus, { fill: string; stroke: string; badge: string }> = {
      mastered: { fill: '#453112', stroke: '#ffd25a', badge: '★' },
      trained: { fill: '#0f3b36', stroke: '#62ffd0', badge: '↪' },
      frontier: { fill: '#2c1f2e', stroke: '#ff9f43', badge: '●' },
      locked: { fill: '#141c33', stroke: '#475569', badge: '○' },
    };

    const nodesSvg = layout.nodes
      .map((n) => {
        const status = graphState.statusById.get(n.spell.id) ?? 'locked';
        const p = palette[status];
        const isSel = selectedId === n.spell.id;
        const dimmed = hasSelection && !hlNodes.has(n.spell.id);
        const opacity = dimmed ? 0.28 : 1;
        const strokeWidth = isSel ? 2.8 : 1.5;
        const strokeColor = isSel ? '#ffffff' : p.stroke;
        const title = truncateLabel(pick(n.spell.name, lang), 18);
        const wpMark = hasWordProblem(n.spell.id) ? ' 📝' : '';
        const metaLine = `${p.badge} ${n.spell.lehrplanRef} · ⚡${n.spell.basePower}${wpMark}`;

        return `
          <g class="svg-graph-node" data-spell-id="${n.spell.id}" transform="translate(${n.x}, ${n.y})" opacity="${opacity}" style="cursor:pointer">
            <rect width="${n.width}" height="${n.height}" rx="10" fill="${p.fill}" stroke="${strokeColor}" stroke-width="${strokeWidth}" />
            <text x="9" y="16" font-size="9.5" font-weight="800" fill="${p.stroke}">${escapeXml(metaLine)}</text>
            <text x="9" y="33" font-size="11.5" font-weight="800" fill="#f8fafc">${escapeXml(title)}</text>
          </g>
        `;
      })
      .join('');

    const scaledW = Math.round(layout.width * zoom);
    const scaledH = Math.round(layout.height * zoom);

    viewport.innerHTML = `
      <svg class="skill-graph-svg" width="${scaledW}" height="${scaledH}" viewBox="0 0 ${layout.width} ${layout.height}" role="img" aria-label="Interactive LehrplanPLUS Skill Graph">
        <defs>
          <marker id="arrow-trains" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M 0 1 L 10 5 L 0 9 z" fill="#5eead4" fill-opacity="0.7" />
          </marker>
          <marker id="arrow-trains-hi" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
            <path d="M 0 1 L 10 5 L 0 9 z" fill="#62ffd0" />
          </marker>
          <marker id="arrow-req" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
            <path d="M 0 1 L 10 5 L 0 9 z" fill="#818cf8" fill-opacity="0.55" />
          </marker>
          <marker id="arrow-req-hi" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
            <path d="M 0 1 L 10 5 L 0 9 z" fill="#fbbf24" />
          </marker>
        </defs>
        ${lanesSvg}
        ${colsSvg}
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
          ? 'Tippe auf einen beliebigen Zauber-Knoten im Graphen, um Voraussetzungen, mittrainierte Grundlagen & Aktionen anzuzeigen!'
          : 'Click any spell node in the graph to highlight its prerequisites, implicitly trained skills & launch it!'
      }</div>`;
      return;
    }

    const nl = layout.nodeById.get(selectedId);
    if (!nl) return;
    const s = nl.spell;
    const status = graphState.statusById.get(s.id) ?? 'locked';
    const viaId = graphState.trainedImplicit.get(s.id);
    const viaSpell = viaId ? layout.nodeById.get(viaId)?.spell : null;
    const trainsNames = (s.trains ?? [])
      .map((id) => layout.nodeById.get(id)?.spell)
      .filter((x): x is SpellDef => Boolean(x))
      .map((x) => pick(x.name, lang));
    const reqNames = (s.requires ?? [])
      .map((id) => layout.nodeById.get(id)?.spell)
      .filter((x): x is SpellDef => Boolean(x))
      .map((x) => pick(x.name, lang));

    const statusBadge =
      status === 'mastered'
        ? lang === 'de'
          ? '★ Direkt gemeistert'
          : '★ Mastered Directly'
        : status === 'trained' && viaSpell
          ? lang === 'de'
            ? `↪ Mittrainiert durch ${pick(viaSpell.name, lang)}`
            : `↪ Trained via ${pick(viaSpell.name, lang)}`
          : status === 'frontier'
            ? lang === 'de'
              ? '● Bereit als nächster Schritt'
              : '● Ready on Frontier'
            : lang === 'de'
              ? '○ Fortgeschrittener Zauber'
              : '○ Advanced Spell Ahead';

    const info = document.createElement('div');
    info.className = 'graph-inspector-info';
    info.innerHTML = `
      <div class="graph-inspector-title">
        <strong>${pick(s.name, lang)}</strong>
        <span class="grade-chip">${pick(UI_STRINGS.gradeLabel, lang)} ${s.grade} · ${s.lehrplanRef} · ⚡ ${s.basePower}</span>
        <span class="pace-pill">${statusBadge}</span>
      </div>
      <div class="graph-inspector-topic">${pick(s.topic, lang)}</div>
      ${
        reqNames.length > 0
          ? `<div class="graph-inspector-edges">${lang === 'de' ? 'Voraussetzungen' : 'Requires'}: ${reqNames.join(', ')}</div>`
          : ''
      }
      ${
        trainsNames.length > 0
          ? `<div class="graph-inspector-edges" style="color:#62ffd0">${lang === 'de' ? 'Trainiert automatisch mit' : 'Implicitly trains'}: ${trainsNames.join(', ')}</div>`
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
          ? 'Alle Pfeile'
          : 'All Arrows'
        : lang === 'de'
          ? 'Nur Mittrainiert'
          : 'Trains Only';
    renderSvg();
  });
  zoomOutBtn.addEventListener('click', () => {
    zoom = Math.max(0.5, Math.round((zoom - 0.14) * 100) / 100);
    syncZoomLabel();
    renderSvg();
  });
  zoomInBtn.addEventListener('click', () => {
    zoom = Math.min(1.35, Math.round((zoom + 0.14) * 100) / 100);
    syncZoomLabel();
    renderSvg();
  });
  zoomResetBtn.addEventListener('click', () => {
    zoom = 0.86;
    syncZoomLabel();
    renderSvg();
  });

  renderSvg();
  renderInspector();

  return root;
}
