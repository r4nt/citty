import { Lang, pick } from '../i18n/strings';
import type { VisualDiagram } from '../math/types';

function esc(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function drawClockFace(cx: number, cy: number, r: number, hour: number, min: number): string {
  const parts: string[] = [
    `<circle cx="${cx}" cy="${cy}" r="${r}" fill="rgba(15,23,42,0.88)" stroke="#ffd25a" stroke-width="2.2"/>`,
  ];
  for (let i = 0; i < 12; i++) {
    const ang = ((i * 30 - 90) * Math.PI) / 180;
    const isMajor = i % 3 === 0;
    const r1 = r - (isMajor ? 6.5 : 4.2);
    const r2 = r - 1.5;
    parts.push(
      `<line x1="${(cx + Math.cos(ang) * r1).toFixed(1)}" y1="${(cy + Math.sin(ang) * r1).toFixed(1)}" x2="${(cx + Math.cos(ang) * r2).toFixed(1)}" y2="${(cy + Math.sin(ang) * r2).toFixed(1)}" stroke="${isMajor ? '#f8fafc' : '#94a3b8'}" stroke-width="${isMajor ? 2 : 1.2}"/>`,
    );
  }
  const labels: [number, string][] = [
    [0, '12'],
    [3, '3'],
    [6, '6'],
    [9, '9'],
  ];
  for (const [idx, txt] of labels) {
    const ang = ((idx * 30 - 90) * Math.PI) / 180;
    const lr = r - 13.5;
    parts.push(
      `<text x="${(cx + Math.cos(ang) * lr).toFixed(1)}" y="${(cy + Math.sin(ang) * lr + 3.2).toFixed(1)}" text-anchor="middle" fill="#cbd5e1" font-size="8.5" font-weight="800">${txt}</text>`,
    );
  }
  const minAng = ((min * 6 - 90) * Math.PI) / 180;
  const hourAng = ((((hour % 12) + min / 60) * 30 - 90) * Math.PI) / 180;
  const hx = cx + Math.cos(hourAng) * (r * 0.5);
  const hy = cy + Math.sin(hourAng) * (r * 0.5);
  const mx = cx + Math.cos(minAng) * (r * 0.72);
  const my = cy + Math.sin(minAng) * (r * 0.72);
  parts.push(
    `<line x1="${cx}" y1="${cy}" x2="${hx.toFixed(1)}" y2="${hy.toFixed(1)}" stroke="#ffb347" stroke-width="3.2" stroke-linecap="round"/>`,
    `<line x1="${cx}" y1="${cy}" x2="${mx.toFixed(1)}" y2="${my.toFixed(1)}" stroke="#62ffd0" stroke-width="2.2" stroke-linecap="round"/>`,
    `<circle cx="${cx}" cy="${cy}" r="3" fill="#f8fafc"/>`,
  );
  return parts.join('');
}

export function renderDiagramSVG(diagram: VisualDiagram, lang: Lang): string {
  if (diagram.kind === 'ten-frame') {
    const { filledA, filledB, highlightBridge } = diagram;
    const total = filledA + filledB;
    const cells: string[] = [];
    const cellSize = 30;
    const gap = 4;
    const padX = 12;
    const padY = 10;

    for (let i = 0; i < 10; i++) {
      const col = i % 5;
      const row = Math.floor(i / 5);
      const x = padX + col * (cellSize + gap);
      const y = padY + row * (cellSize + gap);
      cells.push(
        `<rect x="${x}" y="${y}" width="${cellSize}" height="${cellSize}" rx="6" fill="rgba(255,255,255,0.06)" stroke="rgba(164,194,255,0.35)" stroke-width="1.5"/>`,
      );
      if (i < filledA) {
        cells.push(
          `<circle cx="${x + cellSize / 2}" cy="${y + cellSize / 2}" r="9.5" fill="#ffb347"/>`,
        );
      } else if (i < total) {
        const fill = highlightBridge ? '#62ffd0' : '#c578ff';
        cells.push(
          `<circle cx="${x + cellSize / 2}" cy="${y + cellSize / 2}" r="9.5" fill="${fill}"/>`,
        );
      }
    }

    let width = padX * 2 + 5 * cellSize + 4 * gap;
    if (total > 10) {
      const startX = width + 10;
      const overflow = total - 10;
      for (let i = 0; i < 10; i++) {
        const col = i % 5;
        const row = Math.floor(i / 5);
        const x = startX + col * (cellSize + gap);
        const y = padY + row * (cellSize + gap);
        cells.push(
          `<rect x="${x}" y="${y}" width="${cellSize}" height="${cellSize}" rx="6" fill="rgba(255,255,255,0.04)" stroke="rgba(164,194,255,0.22)" stroke-width="1.2"/>`,
        );
        if (i < overflow) {
          cells.push(
            `<circle cx="${x + cellSize / 2}" cy="${y + cellSize / 2}" r="9.5" fill="#c578ff"/>`,
          );
        }
      }
      width = startX + 5 * cellSize + 4 * gap + padX;
    }

    const height = padY * 2 + 2 * cellSize + gap;
    return `<svg class="math-diagram-svg" viewBox="0 0 ${width} ${height}" role="img" aria-label="Ten frame">${cells.join('')}</svg>`;
  }

  if (diagram.kind === 'array') {
    const { rows, cols } = diagram;
    const step = 24;
    const pad = 16;
    const w = pad * 2 + (cols - 1) * step + 20;
    const h = pad * 2 + (rows - 1) * step + 20;
    const parts: string[] = [];
    for (let r = 0; r < rows; r++) {
      const y = pad + 10 + r * step;
      parts.push(
        `<rect x="${pad - 2}" y="${y - 10}" width="${(cols - 1) * step + 24}" height="20" rx="10" fill="rgba(255,179,71,0.1)" stroke="rgba(255,179,71,0.28)"/>`,
      );
      for (let c = 0; c < cols; c++) {
        const x = pad + 10 + c * step;
        parts.push(`<circle cx="${x}" cy="${y}" r="6.5" fill="#ffb347"/>`);
      }
    }
    return `<svg class="math-diagram-svg" viewBox="0 0 ${w} ${h}" role="img" aria-label="Dot array">${parts.join('')}</svg>`;
  }

  if (diagram.kind === 'number-line') {
    const { min, max, start, jump } = diagram;
    const w = 340;
    const h = 84;
    const pad = 26;
    const span = Math.max(1, max - min);
    const mapX = (v: number) => pad + ((v - min) / span) * (w - pad * 2);
    const endVal = Math.max(min, Math.min(max, start + jump));
    const x1 = mapX(start);
    const x2 = mapX(endVal);
    const midX = (x1 + x2) / 2;
    const parts: string[] = [
      `<line x1="${pad}" y1="54" x2="${w - pad}" y2="54" stroke="#94a3b8" stroke-width="2.5" stroke-linecap="round"/>`,
    ];

    const tickStep = span <= 16 ? 2 : span <= 36 ? 5 : span <= 80 ? 10 : 50;
    const firstTick = Math.ceil(min / tickStep) * tickStep;
    for (let v = firstTick; v <= max; v += tickStep) {
      const tx = mapX(v);
      const isZero = v === 0;
      parts.push(
        `<line x1="${tx.toFixed(1)}" y1="${isZero ? 45 : 49}" x2="${tx.toFixed(1)}" y2="${isZero ? 63 : 59}" stroke="${isZero ? '#62ffd0' : '#94a3b8'}" stroke-width="${isZero ? 2.5 : 1.5}"/>`,
        `<text x="${tx.toFixed(1)}" y="76" text-anchor="middle" fill="${isZero ? '#62ffd0' : '#cbd5e1'}" font-size="10" font-weight="700">${v}</text>`,
      );
    }

    const signStr = jump >= 0 ? `+${jump}` : `−${Math.abs(jump)}`;
    parts.push(
      `<path d="M ${x1.toFixed(1)} 48 Q ${midX.toFixed(1)} 10 ${x2.toFixed(1)} 48" fill="none" stroke="#ffb347" stroke-width="2.5" stroke-dasharray="4 3"/>`,
      `<circle cx="${x1.toFixed(1)}" cy="54" r="5" fill="#ffb347"/>`,
      `<circle cx="${x2.toFixed(1)}" cy="54" r="5" fill="#62ffd0"/>`,
      `<text x="${midX.toFixed(1)}" y="22" text-anchor="middle" fill="#ffb347" font-size="12" font-weight="800">${signStr}</text>`,
    );
    return `<svg class="math-diagram-svg" viewBox="0 0 ${w} ${h}" role="img" aria-label="Number line">${parts.join('')}</svg>`;
  }

  if (diagram.kind === 'fraction-bars') {
    const { aNum, aDen, bNum, bDen, commonDen } = diagram;
    const w = 320;
    const barW = 240;
    const barH = 24;
    const startX = 56;
    const parts: string[] = [];

    const drawBar = (y: number, num: number, den: number, color: string) => {
      parts.push(
        `<text x="12" y="${y + 17}" fill="#f1f5f9" font-size="13" font-weight="800">${num}/${den}</text>`,
        `<rect x="${startX}" y="${y}" width="${barW}" height="${barH}" rx="6" fill="rgba(255,255,255,0.07)" stroke="rgba(255,255,255,0.28)"/>`,
      );
      const fillW = (num / Math.max(1, den)) * barW;
      parts.push(
        `<rect x="${startX}" y="${y}" width="${fillW.toFixed(1)}" height="${barH}" rx="5" fill="${color}" opacity="0.85"/>`,
      );
      for (let i = 1; i < den; i++) {
        const lx = startX + (i / den) * barW;
        parts.push(
          `<line x1="${lx.toFixed(1)}" y1="${y}" x2="${lx.toFixed(1)}" y2="${y + barH}" stroke="#0b1020" stroke-width="2"/>`,
        );
      }
      if (commonDen && commonDen > den) {
        for (let i = 1; i < commonDen; i++) {
          const lx = startX + (i / commonDen) * barW;
          parts.push(
            `<line x1="${lx.toFixed(1)}" y1="${y}" x2="${lx.toFixed(1)}" y2="${y + barH}" stroke="rgba(255,255,255,0.5)" stroke-width="1.2" stroke-dasharray="3 2"/>`,
          );
        }
      }
    };

    drawBar(10, aNum, aDen, '#56f5a8');
    if (bNum !== undefined && bDen !== undefined) {
      drawBar(44, bNum, bDen, '#c578ff');
      return `<svg class="math-diagram-svg" viewBox="0 0 ${w} 78" role="img" aria-label="Fraction bars">${parts.join('')}</svg>`;
    }
    if (commonDen && commonDen > aDen) {
      parts.push(
        `<text x="${startX + barW / 2}" y="51" text-anchor="middle" fill="#fde68a" font-size="11.5" font-weight="800">? / ${commonDen}</text>`,
      );
      return `<svg class="math-diagram-svg" viewBox="0 0 ${w} 58" role="img" aria-label="Fraction bar">${parts.join('')}</svg>`;
    }
    return `<svg class="math-diagram-svg" viewBox="0 0 ${w} 44" role="img" aria-label="Fraction bar">${parts.join('')}</svg>`;
  }

  if (diagram.kind === 'rectangle-area') {
    const { width, height, unit, ask, cutoutTiles, cutoutW, cutoutH } = diagram;
    const svgW = 290;
    const svgH = 122;
    const rw = 148;
    const rh = Math.max(54, Math.min(82, (height / Math.max(width, 1)) * rw));
    const x = (svgW - rw) / 2;
    const y = (svgH - rh) / 2 + 5;
    const stroke = ask === 'perimeter' ? '#ffd25a' : '#7eb6ff';
    const fill = ask === 'area' ? 'rgba(126,182,255,0.24)' : 'rgba(255,210,90,0.08)';
    const gridLines: string[] = [];

    // Composite L-shape corner cutout (e.g. G6 composite area: bigW×bigH minus cutW×cutH)
    if (cutoutW && cutoutH && cutoutW < width && cutoutH < height) {
      const cw = (cutoutW / width) * rw;
      const ch = (cutoutH / height) * rh;
      const cx = x + rw - cw;
      const cy = y;
      const lPath = `M ${x} ${y} H ${cx.toFixed(1)} V ${(cy + ch).toFixed(1)} H ${(x + rw).toFixed(1)} V ${(y + rh).toFixed(1)} H ${x} Z`;
      return `<svg class="math-diagram-svg" viewBox="0 0 ${svgW} ${svgH}" role="img" aria-label="Composite rectangle with cutout">
        <path d="${lPath}" fill="${fill}" stroke="${stroke}" stroke-width="2.2"/>
        <rect x="${cx.toFixed(1)}" y="${cy}" width="${cw.toFixed(1)}" height="${ch.toFixed(1)}" fill="rgba(244,63,94,0.16)" stroke="#fb7185" stroke-width="1.6" stroke-dasharray="4 3"/>
        <text x="${(x + rw / 2).toFixed(1)}" y="${(y + rh + 15).toFixed(1)}" text-anchor="middle" fill="#f8fafc" font-size="12.5" font-weight="800">${width} ${esc(unit)}</text>
        <text x="${(x - 8).toFixed(1)}" y="${(y + rh / 2 + 4).toFixed(1)}" text-anchor="end" fill="#f8fafc" font-size="12.5" font-weight="800">${height} ${esc(unit)}</text>
        <text x="${(cx + cw / 2).toFixed(1)}" y="${(cy + ch / 2 + 4).toFixed(1)}" text-anchor="middle" fill="#fda4af" font-size="11" font-weight="800">−${cutoutW}×${cutoutH}</text>
      </svg>`;
    }

    if (ask === 'area' && width <= 10 && height <= 8) {
      for (let i = 1; i < width; i++) {
        const gx = x + (i / width) * rw;
        gridLines.push(
          `<line x1="${gx.toFixed(1)}" y1="${y}" x2="${gx.toFixed(1)}" y2="${(y + rh).toFixed(1)}" stroke="rgba(126,182,255,0.28)" stroke-width="1"/>`,
        );
      }
      for (let j = 1; j < height; j++) {
        const gy = y + (j / height) * rh;
        gridLines.push(
          `<line x1="${x}" y1="${gy.toFixed(1)}" x2="${(x + rw).toFixed(1)}" y2="${gy.toFixed(1)}" stroke="rgba(126,182,255,0.28)" stroke-width="1"/>`,
        );
      }
      // Highlight missing corner tiles for G2 tiling cutout!
      if (cutoutTiles && cutoutTiles > 0 && cutoutTiles < width) {
        const tileW = rw / width;
        const tileH = rh / height;
        for (let k = 0; k < cutoutTiles; k++) {
          const tx = x + (width - 1 - k) * tileW;
          gridLines.push(
            `<rect x="${tx.toFixed(1)}" y="${y}" width="${tileW.toFixed(1)}" height="${tileH.toFixed(1)}" fill="rgba(15,23,42,0.92)" stroke="#fb7185" stroke-width="1.3" stroke-dasharray="3 2"/>`,
            `<line x1="${(tx + 3).toFixed(1)}" y1="${(y + 3).toFixed(1)}" x2="${(tx + tileW - 3).toFixed(1)}" y2="${(y + tileH - 3).toFixed(1)}" stroke="#fb7185" stroke-width="1.3"/>`,
          );
        }
      }
    }
    return `<svg class="math-diagram-svg" viewBox="0 0 ${svgW} ${svgH}" role="img" aria-label="Rectangle">
      <rect x="${x}" y="${y}" width="${rw}" height="${rh}" rx="3" fill="${fill}" stroke="${stroke}" stroke-width="${ask === 'perimeter' ? 3.5 : 2}"/>
      ${gridLines.join('')}
      <text x="${x + rw / 2}" y="${y - 7}" text-anchor="middle" fill="#f8fafc" font-size="13" font-weight="800">${width} ${esc(unit)}</text>
      <text x="${x + rw + 10}" y="${y + rh / 2 + 5}" fill="#f8fafc" font-size="13" font-weight="800">${height} ${esc(unit)}</text>
    </svg>`;
  }

  if (diagram.kind === 'balance-scale') {
    const { leftLabel, rightLabel, stepNote } = diagram;
    const note = stepNote ? pick(stepNote, lang) : '';
    return `<svg class="math-diagram-svg" viewBox="0 0 320 104" role="img" aria-label="Balance scale">
      <polygon points="160,64 146,92 174,92" fill="#475569"/>
      <line x1="60" y1="62" x2="260" y2="62" stroke="#ffb347" stroke-width="4" stroke-linecap="round"/>
      <circle cx="160" cy="62" r="5.5" fill="#ffd25a"/>
      <rect x="34" y="26" width="96" height="32" rx="8" fill="rgba(197,120,255,0.22)" stroke="#c578ff" stroke-width="2"/>
      <text x="82" y="47" text-anchor="middle" fill="#f8fafc" font-size="14" font-weight="800">${esc(leftLabel)}</text>
      <rect x="190" y="26" width="96" height="32" rx="8" fill="rgba(98,255,208,0.18)" stroke="#62ffd0" stroke-width="2"/>
      <text x="238" y="47" text-anchor="middle" fill="#f8fafc" font-size="14" font-weight="800">${esc(rightLabel)}</text>
      <text x="160" y="48" text-anchor="middle" fill="#ffd25a" font-size="18" font-weight="800">=</text>
      ${note ? `<text x="160" y="16" text-anchor="middle" fill="#ffd25a" font-size="11.5" font-weight="700">${esc(note)}</text>` : ''}
    </svg>`;
  }

  if (diagram.kind === 'angle-triangle') {
    const { a, b, cLabel, aLabel, bLabel } = diagram;
    const aTxt = aLabel ?? `${a}°`;
    const bTxt = bLabel ?? `${b}°`;
    return `<svg class="math-diagram-svg" viewBox="0 0 280 112" role="img" aria-label="Triangle angles">
      <polygon points="48,96 232,96 156,20" fill="rgba(114,255,208,0.12)" stroke="#72ffd0" stroke-width="2.5"/>
      <text x="74" y="88" fill="#ffb347" font-size="12" font-weight="800">${esc(aTxt)}</text>
      <text x="188" y="88" fill="#ffb347" font-size="12" font-weight="800">${esc(bTxt)}</text>
      <text x="154" y="46" text-anchor="middle" fill="#62ffd0" font-size="12.5" font-weight="800">${esc(cLabel)}</text>
    </svg>`;
  }

  if (diagram.kind === 'shape-2d') {
    const { shape, highlightCorners, showEqualTicks, sideLabel } = diagram;
    const cx = 130;
    const cy = 62;
    let pts: [number, number][] = [];
    if (shape === 'triangle' || shape === 'equilateral-triangle') {
      pts = [
        [cx, 16],
        [cx + 54, 104],
        [cx - 54, 104],
      ];
    } else if (shape === 'isosceles-triangle') {
      pts = [
        [cx, 14],
        [cx + 36, 104],
        [cx - 36, 104],
      ];
    } else if (shape === 'square') {
      pts = [
        [cx - 42, cy - 42],
        [cx + 42, cy - 42],
        [cx + 42, cy + 42],
        [cx - 42, cy + 42],
      ];
    } else if (shape === 'rectangle') {
      pts = [
        [cx - 64, cy - 34],
        [cx + 64, cy - 34],
        [cx + 64, cy + 34],
        [cx - 64, cy + 34],
      ];
    } else if (shape === 'pentagon' || shape === 'hexagon') {
      const n = shape === 'pentagon' ? 5 : 6;
      const r = 46;
      for (let i = 0; i < n; i++) {
        const ang = ((i * (360 / n) - 90) * Math.PI) / 180;
        pts.push([cx + Math.cos(ang) * r, cy + Math.sin(ang) * r]);
      }
    }
    const polyPts = pts.map(([px, py]) => `${px.toFixed(1)},${py.toFixed(1)}`).join(' ');
    const extras: string[] = [];
    if (highlightCorners) {
      for (const [px, py] of pts) {
        extras.push(`<circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="4.8" fill="#ffd25a" stroke="#0b1020" stroke-width="1.5"/>`);
      }
    }
    if (showEqualTicks && pts.length === 3) {
      for (let i = 0; i < 3; i++) {
        const [x1, y1] = pts[i];
        const [x2, y2] = pts[(i + 1) % 3];
        const mx = (x1 + x2) / 2;
        const my = (y1 + y2) / 2;
        const dx = x2 - x1;
        const dy = y2 - y1;
        const len = Math.hypot(dx, dy) || 1;
        const nx = (-dy / len) * 6;
        const ny = (dx / len) * 6;
        extras.push(
          `<line x1="${(mx - nx).toFixed(1)}" y1="${(my - ny).toFixed(1)}" x2="${(mx + nx).toFixed(1)}" y2="${(my + ny).toFixed(1)}" stroke="#ffd25a" stroke-width="2.2"/>`,
        );
      }
    }
    if (sideLabel) {
      extras.push(
        `<text x="${cx}" y="119" text-anchor="middle" fill="#fde68a" font-size="12" font-weight="800">${esc(sideLabel)}</text>`,
      );
    }
    return `<svg class="math-diagram-svg" viewBox="0 0 260 124" role="img" aria-label="2D shape">
      <polygon points="${polyPts}" fill="rgba(98,255,208,0.16)" stroke="#62ffd0" stroke-width="2.6" stroke-linejoin="round"/>
      ${extras.join('')}
    </svg>`;
  }

  if (diagram.kind === 'clock-span') {
    const { startH, startM, endH, endM, hoursCount } = diagram;
    const fmt = (h: number, m: number) => `${h}:${String(m).padStart(2, '0')}`;
    if (hoursCount !== undefined) {
      const count = Math.max(1, Math.min(3, hoursCount));
      const spacing = 86;
      const w = count * spacing + 24;
      const clocks: string[] = [];
      for (let i = 0; i < count; i++) {
        const cx = 12 + spacing / 2 + i * spacing;
        clocks.push(
          drawClockFace(cx, 48, 34, 12, 0),
          `<path d="M ${(cx + 4).toFixed(1)} 21 A 27 27 0 1 1 ${(cx - 6).toFixed(1)} 22" fill="none" stroke="rgba(98,255,208,0.55)" stroke-width="2" stroke-dasharray="3 2"/>`,
          `<text x="${cx}" y="96" text-anchor="middle" fill="#fde68a" font-size="11" font-weight="800">1 h</text>`,
        );
      }
      return `<svg class="math-diagram-svg" viewBox="0 0 ${w} 104" role="img" aria-label="Clock hours">${clocks.join('')}</svg>`;
    }
    const eH = endH ?? startH;
    const eM = endM ?? startM;
    return `<svg class="math-diagram-svg" viewBox="0 0 296 108" role="img" aria-label="Time span clocks">
      ${drawClockFace(72, 46, 38, startH, startM)}
      <text x="72" y="100" text-anchor="middle" fill="#f8fafc" font-size="12.5" font-weight="800">${fmt(startH, startM)}</text>
      <text x="148" y="52" text-anchor="middle" fill="#ffd25a" font-size="22" font-weight="900">→</text>
      <text x="148" y="72" text-anchor="middle" fill="#99f6e4" font-size="10.5" font-weight="800">? min</text>
      ${drawClockFace(224, 46, 38, eH, eM)}
      <text x="224" y="100" text-anchor="middle" fill="#f8fafc" font-size="12.5" font-weight="800">${fmt(eH, eM)}</text>
    </svg>`;
  }

  if (diagram.kind === 'tally-marks') {
    const drawTallyRow = (countRaw: number, startX: number, topY: number): string[] => {
      const c = Math.max(1, countRaw);
      const bundles = Math.floor(c / 5);
      const singles = c % 5;
      const groupW = 46;
      const rowParts: string[] = [];
      for (let g = 0; g < bundles; g++) {
        const gx = startX + g * groupW;
        rowParts.push(
          `<rect x="${gx - 5}" y="${topY}" width="38" height="44" rx="7" fill="rgba(197,120,255,0.12)" stroke="rgba(197,120,255,0.35)"/>`,
        );
        for (let i = 0; i < 4; i++) {
          const lx = gx + i * 8;
          rowParts.push(
            `<line x1="${lx}" y1="${topY + 7}" x2="${lx}" y2="${topY + 37}" stroke="#f8fafc" stroke-width="2.8" stroke-linecap="round"/>`,
          );
        }
        rowParts.push(
          `<line x1="${gx - 3}" y1="${topY + 32}" x2="${gx + 27}" y2="${topY + 11}" stroke="#ffd25a" stroke-width="3" stroke-linecap="round"/>`,
        );
      }
      if (singles > 0) {
        const gx = startX + bundles * groupW;
        for (let i = 0; i < singles; i++) {
          const lx = gx + i * 9;
          rowParts.push(
            `<line x1="${lx}" y1="${topY + 7}" x2="${lx}" y2="${topY + 37}" stroke="#62ffd0" stroke-width="2.8" stroke-linecap="round"/>`,
          );
        }
      }
      return rowParts;
    };

    if (diagram.rows && diagram.rows.length > 0) {
      const labelW = 104;
      const groupW = 46;
      const padX = 16;
      const maxGroups = Math.max(
        1,
        ...diagram.rows.map((r) => Math.floor(Math.max(1, r.count) / 5) + (Math.max(1, r.count) % 5 > 0 ? 1 : 0)),
      );
      const w = Math.max(240, padX + labelW + maxGroups * groupW + 12);
      const rowH = 56;
      const h = 14 + diagram.rows.length * rowH;
      const parts: string[] = [
        `<rect x="4" y="4" width="${w - 8}" height="${h - 8}" rx="10" fill="rgba(15,23,42,0.72)" stroke="rgba(197,120,255,0.35)" stroke-width="1.4"/>`,
      ];
      diagram.rows.forEach((row, idx) => {
        const topY = 12 + idx * rowH;
        if (idx > 0) {
          parts.push(
            `<line x1="14" y1="${topY - 6}" x2="${w - 14}" y2="${topY - 6}" stroke="rgba(148,163,184,0.22)" stroke-width="1"/>`,
          );
        }
        parts.push(
          `<text x="${padX}" y="${topY + 26}" fill="#fde68a" font-size="12" font-weight="800">${esc(pick(row.label, lang))}</text>`,
          ...drawTallyRow(row.count, padX + labelW, topY),
        );
      });
      return `<svg class="math-diagram-svg" viewBox="0 0 ${w} ${h}" role="img" aria-label="Tally marks">${parts.join('')}</svg>`;
    }

    const count = Math.max(1, diagram.count);
    const bundles = Math.floor(count / 5);
    const singles = count % 5;
    const groupW = 46;
    const totalGroups = bundles + (singles > 0 ? 1 : 0);
    const padX = 18;
    const w = Math.max(160, padX * 2 + totalGroups * groupW);
    const parts = drawTallyRow(count, padX, 12);
    return `<svg class="math-diagram-svg" viewBox="0 0 ${w} 68" role="img" aria-label="Tally marks">${parts.join('')}</svg>`;
  }

  if (diagram.kind === 'marble-bag') {
    const { red, blue } = diagram;
    const total = red + blue;
    const maxDraw = 24;
    const scale = total > maxDraw ? maxDraw / total : 1;
    const drawRed = Math.max(1, Math.round(red * scale));
    const drawBlue = Math.max(1, Math.round(blue * scale));
    const marbles: string[] = [];
    const items: ('red' | 'blue')[] = [];
    const maxLen = Math.max(drawRed, drawBlue);
    for (let i = 0; i < maxLen; i++) {
      if (i < drawRed) items.push('red');
      if (i < drawBlue) items.push('blue');
    }
    const cols = 6;
    items.forEach((colKind, idx) => {
      const col = idx % cols;
      const row = Math.floor(idx / cols);
      const cx = 78 + col * 21 + (row % 2 === 1 ? 6 : 0);
      const cy = 92 - row * 18;
      const fill = colKind === 'red' ? '#fb7185' : '#38bdf8';
      marbles.push(
        `<circle cx="${cx}" cy="${cy}" r="7.2" fill="${fill}" stroke="#0b1020" stroke-width="1.3"/>`,
        `<circle cx="${cx - 2}" cy="${cy - 2}" r="2" fill="rgba(255,255,255,0.55)"/>`,
      );
    });
    const redLbl = lang === 'de' ? `Rot: ${red}` : `Red: ${red}`;
    const blueLbl = lang === 'de' ? `Blau: ${blue}` : `Blue: ${blue}`;
    return `<svg class="math-diagram-svg" viewBox="0 0 280 120" role="img" aria-label="Marble bag">
      <path d="M 102 18 L 166 18 L 154 32 C 186 38 198 62 194 94 C 192 106 180 112 134 112 C 88 112 76 106 74 94 C 70 62 82 38 114 32 Z" fill="rgba(30,41,74,0.88)" stroke="#c578ff" stroke-width="2.2"/>
      <line x1="106" y1="30" x2="162" y2="30" stroke="#ffd25a" stroke-width="2.6" stroke-linecap="round"/>
      ${marbles.join('')}
      <rect x="206" y="38" width="68" height="22" rx="8" fill="rgba(251,113,133,0.18)" stroke="#fb7185"/>
      <text x="240" y="53" text-anchor="middle" fill="#fecdd3" font-size="11" font-weight="800">${redLbl}</text>
      <rect x="206" y="68" width="68" height="22" rx="8" fill="rgba(56,189,248,0.18)" stroke="#38bdf8"/>
      <text x="240" y="83" text-anchor="middle" fill="#bae6fd" font-size="11" font-weight="800">${blueLbl}</text>
    </svg>`;
  }

  if (diagram.kind === 'mirror-grid') {
    const { minCol, maxCol, mirrorCol, pointCol } = diagram;
    const cols = Math.max(2, maxCol - minCol + 1);
    const w = 340;
    const h = 88;
    const pad = 20;
    const cellW = (w - pad * 2) / cols;
    const colX = (c: number) => pad + (c - minCol + 0.5) * cellW;
    const parts: string[] = [];
    for (let c = minCol; c <= maxCol; c++) {
      const gx = pad + (c - minCol) * cellW;
      parts.push(
        `<rect x="${gx.toFixed(1)}" y="24" width="${cellW.toFixed(1)}" height="38" fill="${c === mirrorCol ? 'rgba(197,120,255,0.14)' : 'rgba(255,255,255,0.04)'}" stroke="rgba(148,163,184,0.28)" stroke-width="1"/>`,
        `<text x="${colX(c).toFixed(1)}" y="77" text-anchor="middle" fill="${c === mirrorCol ? '#e9d5ff' : '#cbd5e1'}" font-size="10" font-weight="800">${c}</text>`,
      );
    }
    const mx = colX(mirrorCol);
    const px = colX(pointCol);
    const reflCol = Math.min(maxCol, mirrorCol + (mirrorCol - pointCol));
    const rx = colX(reflCol);
    parts.push(
      `<line x1="${mx.toFixed(1)}" y1="12" x2="${mx.toFixed(1)}" y2="68" stroke="#c578ff" stroke-width="3" stroke-dasharray="5 3"/>`,
      `<text x="${mx.toFixed(1)}" y="11" text-anchor="middle" fill="#e9d5ff" font-size="9.5" font-weight="800">${lang === 'de' ? 'Spiegel' : 'Mirror'}</text>`,
      `<path d="M ${px.toFixed(1)} 40 Q ${mx.toFixed(1)} 16 ${rx.toFixed(1)} 40" fill="none" stroke="#ffd25a" stroke-width="1.8" stroke-dasharray="3 3"/>`,
      `<circle cx="${px.toFixed(1)}" cy="43" r="6.5" fill="#ffd25a" stroke="#0b1020" stroke-width="1.5"/>`,
      `<circle cx="${rx.toFixed(1)}" cy="43" r="7" fill="rgba(98,255,208,0.22)" stroke="#62ffd0" stroke-width="1.8" stroke-dasharray="2 2"/>`,
      `<text x="${rx.toFixed(1)}" y="47" text-anchor="middle" fill="#62ffd0" font-size="11" font-weight="900">?</text>`,
    );
    return `<svg class="math-diagram-svg" viewBox="0 0 ${w} ${h}" role="img" aria-label="Mirror reflection grid">${parts.join('')}</svg>`;
  }

  if (diagram.kind === 'solid-3d') {
    const { solid, dimA, dimB, dimC } = diagram;
    if (solid === 'cube' || solid === 'cuboid') {
      const fw = solid === 'cube' ? 68 : 96;
      const fh = solid === 'cube' ? 68 : 54;
      const dx = solid === 'cube' ? 28 : 34;
      const dy = solid === 'cube' ? -22 : -22;
      const x = solid === 'cube' ? 88 : 70;
      const y = solid === 'cube' ? 42 : 52;
      const dims: string[] = [];
      if (dimA) dims.push(`<text x="${x + fw / 2}" y="${y + fh + 16}" text-anchor="middle" fill="#fde68a" font-size="12" font-weight="800">${esc(dimA)}</text>`);
      if (dimB) dims.push(`<text x="${x + fw + dx / 2 + 12}" y="${y + fh + dy / 2 + 8}" fill="#99f6e4" font-size="12" font-weight="800">${esc(dimB)}</text>`);
      if (dimC) dims.push(`<text x="${x - 8}" y="${y + fh / 2 + 4}" text-anchor="end" fill="#bae6fd" font-size="12" font-weight="800">${esc(dimC)}</text>`);
      return `<svg class="math-diagram-svg" viewBox="0 0 270 132" role="img" aria-label="3D ${solid}">
        <polygon points="${x},${y} ${x + dx},${y + dy} ${x + fw + dx},${y + dy} ${x + fw},${y}" fill="rgba(126,182,255,0.22)" stroke="#7eb6ff" stroke-width="2"/>
        <polygon points="${x + fw},${y} ${x + fw + dx},${y + dy} ${x + fw + dx},${y + fh + dy} ${x + fw},${y + fh}" fill="rgba(98,255,208,0.14)" stroke="#7eb6ff" stroke-width="2"/>
        <rect x="${x}" y="${y}" width="${fw}" height="${fh}" fill="rgba(197,120,255,0.16)" stroke="#93c5fd" stroke-width="2.2"/>
        <line x1="${x}" y1="${y + fh}" x2="${x + dx}" y2="${y + fh + dy}" stroke="#64748b" stroke-width="1.5" stroke-dasharray="4 3"/>
        <line x1="${x + dx}" y1="${y + dy}" x2="${x + dx}" y2="${y + fh + dy}" stroke="#64748b" stroke-width="1.5" stroke-dasharray="4 3"/>
        <line x1="${x + dx}" y1="${y + fh + dy}" x2="${x + fw + dx}" y2="${y + fh + dy}" stroke="#64748b" stroke-width="1.5" stroke-dasharray="4 3"/>
        ${dims.join('')}
      </svg>`;
    }
    if (solid === 'pyramid') {
      return `<svg class="math-diagram-svg" viewBox="0 0 260 124" role="img" aria-label="3D square pyramid">
        <polygon points="130,16 66,94 148,106" fill="rgba(255,179,71,0.18)" stroke="#ffb347" stroke-width="2.2" stroke-linejoin="round"/>
        <polygon points="130,16 148,106 196,82" fill="rgba(255,179,71,0.1)" stroke="#ffb347" stroke-width="2.2" stroke-linejoin="round"/>
        <line x1="66" y1="94" x2="116" y2="74" stroke="#64748b" stroke-width="1.5" stroke-dasharray="4 3"/>
        <line x1="116" y1="74" x2="196" y2="82" stroke="#64748b" stroke-width="1.5" stroke-dasharray="4 3"/>
        <line x1="130" y1="16" x2="116" y2="74" stroke="#64748b" stroke-width="1.5" stroke-dasharray="4 3"/>
      </svg>`;
    }
    if (solid === 'cylinder') {
      return `<svg class="math-diagram-svg" viewBox="0 0 260 124" role="img" aria-label="3D cylinder">
        <path d="M 88 30 L 88 94 A 42 14 0 0 0 172 94 L 172 30 Z" fill="rgba(98,255,208,0.14)" stroke="#62ffd0" stroke-width="2.2"/>
        <ellipse cx="130" cy="30" rx="42" ry="14" fill="rgba(98,255,208,0.26)" stroke="#62ffd0" stroke-width="2.2"/>
        <path d="M 88 94 A 42 14 0 0 1 172 94" fill="none" stroke="#64748b" stroke-width="1.5" stroke-dasharray="4 3"/>
      </svg>`;
    }
    // triangular prism
    return `<svg class="math-diagram-svg" viewBox="0 0 260 124" role="img" aria-label="3D triangular prism">
      <polygon points="74,98 118,30 154,98" fill="rgba(197,120,255,0.22)" stroke="#c578ff" stroke-width="2.2" stroke-linejoin="round"/>
      <polygon points="118,30 184,22 214,84 154,98" fill="rgba(197,120,255,0.12)" stroke="#c578ff" stroke-width="2.2" stroke-linejoin="round"/>
      <line x1="74" y1="98" x2="144" y2="84" stroke="#64748b" stroke-width="1.5" stroke-dasharray="4 3"/>
      <line x1="144" y1="84" x2="214" y2="84" stroke="#64748b" stroke-width="1.5" stroke-dasharray="4 3"/>
      <line x1="144" y1="84" x2="184" y2="22" stroke="#64748b" stroke-width="1.5" stroke-dasharray="4 3"/>
    </svg>`;
  }

  if (diagram.kind === 'data-table') {
    const { title, colHeaders, rows, unit, showBars } = diagram;
    const rowH = 25;
    const headY = 26;
    const tableY = 50;
    const w = 340;
    const h = tableY + rows.length * rowH + 10;
    const maxVal = Math.max(1, ...rows.map((r) => r.value));
    const parts: string[] = [
      `<rect x="6" y="4" width="${w - 12}" height="${h - 8}" rx="10" fill="rgba(15,23,42,0.88)" stroke="rgba(197,120,255,0.45)" stroke-width="1.5"/>`,
      `<text x="${w / 2}" y="21" text-anchor="middle" fill="#fde68a" font-size="11.5" font-weight="900">${esc(pick(title, lang))}</text>`,
      `<rect x="12" y="${headY}" width="${w - 24}" height="22" rx="5" fill="rgba(197,120,255,0.22)"/>`,
      `<text x="24" y="${headY + 15}" fill="#e9d5ff" font-size="10.5" font-weight="800">${esc(pick(colHeaders[0], lang))}</text>`,
      `<text x="${showBars ? 176 : w - 24}" y="${headY + 15}" text-anchor="end" fill="#e9d5ff" font-size="10.5" font-weight="800">${esc(pick(colHeaders[1], lang))}</text>`,
    ];
    rows.forEach((r, idx) => {
      const y = tableY + idx * rowH;
      const bg = r.highlight
        ? 'rgba(98,255,208,0.12)'
        : idx % 2 === 1
          ? 'rgba(255,255,255,0.035)'
          : 'transparent';
      if (bg !== 'transparent') {
        parts.push(`<rect x="12" y="${y}" width="${w - 24}" height="${rowH - 2}" rx="4" fill="${bg}"/>`);
      }
      const valTxt = unit ? `${r.value} ${unit}` : `${r.value}`;
      parts.push(
        `<text x="24" y="${y + 16}" fill="#f1f5f9" font-size="11.5" font-weight="700">${esc(pick(r.label, lang))}</text>`,
        `<text x="${showBars ? 176 : w - 24}" y="${y + 16}" text-anchor="end" fill="#62ffd0" font-size="12" font-weight="900">${esc(valTxt)}</text>`,
      );
      if (showBars) {
        const barMaxW = 132;
        const bw = Math.max(6, (r.value / maxVal) * barMaxW);
        parts.push(
          `<rect x="188" y="${y + 6}" width="${barMaxW}" height="11" rx="5" fill="rgba(255,255,255,0.06)"/>`,
          `<rect x="188" y="${y + 6}" width="${bw.toFixed(1)}" height="11" rx="5" fill="${r.highlight ? '#ffd25a' : '#7eb6ff'}" opacity="0.9"/>`,
        );
      }
    });
    return `<svg class="math-diagram-svg" viewBox="0 0 ${w} ${h}" role="img" aria-label="Data table">${parts.join('')}</svg>`;
  }

  if (diagram.kind === 'spinner-wheel') {
    const { total, gold, silver = 0 } = diagram;
    const cx = 92;
    const cy = 68;
    const r = 50;
    const wedges: string[] = [];
    for (let i = 0; i < total; i++) {
      const a0 = ((i * 360) / total - 90) * (Math.PI / 180);
      const a1 = (((i + 1) * 360) / total - 90) * (Math.PI / 180);
      const x0 = cx + Math.cos(a0) * r;
      const y0 = cy + Math.sin(a0) * r;
      const x1 = cx + Math.cos(a1) * r;
      const y1 = cy + Math.sin(a1) * r;
      const largeArc = 360 / total > 180 ? 1 : 0;
      const fill = i < gold ? '#fbbf24' : i < gold + silver ? '#cbd5e1' : '#334155';
      wedges.push(
        `<path d="M ${cx} ${cy} L ${x0.toFixed(1)} ${y0.toFixed(1)} A ${r} ${r} 0 ${largeArc} 1 ${x1.toFixed(1)} ${y1.toFixed(1)} Z" fill="${fill}" stroke="#0b1020" stroke-width="1.8"/>`,
      );
    }
    const legend: string[] = [
      `<rect x="164" y="34" width="14" height="14" rx="4" fill="#fbbf24"/>`,
      `<text x="184" y="45" fill="#fde68a" font-size="11.5" font-weight="800">${lang === 'de' ? 'Gold' : 'Gold'}: ${gold}</text>`,
    ];
    if (silver > 0) {
      legend.push(
        `<rect x="164" y="56" width="14" height="14" rx="4" fill="#cbd5e1"/>`,
        `<text x="184" y="67" fill="#e2e8f0" font-size="11.5" font-weight="800">${lang === 'de' ? 'Silber' : 'Silver'}: ${silver}</text>`,
      );
    }
    const other = Math.max(0, total - gold - silver);
    const otherY = silver > 0 ? 78 : 56;
    legend.push(
      `<rect x="164" y="${otherY}" width="14" height="14" rx="4" fill="#334155" stroke="#64748b"/>`,
      `<text x="184" y="${otherY + 11}" fill="#94a3b8" font-size="11.5" font-weight="700">${lang === 'de' ? 'Niete' : 'Blank'}: ${other}</text>`,
    );
    return `<svg class="math-diagram-svg" viewBox="0 0 284 128" role="img" aria-label="Spinner wheel">
      ${wedges.join('')}
      <circle cx="${cx}" cy="${cy}" r="6" fill="#0b1020" stroke="#f8fafc" stroke-width="2"/>
      <polygon points="${cx},18 ${cx - 7},6 ${cx + 7},6" fill="#ff70a6" stroke="#fff" stroke-width="1"/>
      ${legend.join('')}
    </svg>`;
  }

  if (diagram.kind === 'map-scale') {
    const { mapCm, scaleMetersPerCm, ask } = diagram;
    const realM = mapCm * scaleMetersPerCm;
    const scaleDen = scaleMetersPerCm * 100;
    const topTxt = ask === 'real' ? `${mapCm} cm` : `? cm`;
    const botTxt = ask === 'real' ? `? m` : `${realM} m`;
    return `<svg class="math-diagram-svg" viewBox="0 0 320 96" role="img" aria-label="Map scale">
      <rect x="12" y="8" width="296" height="80" rx="10" fill="rgba(30,41,74,0.75)" stroke="rgba(255,179,71,0.45)" stroke-width="1.5"/>
      <text x="160" y="25" text-anchor="middle" fill="#fde68a" font-size="11" font-weight="800">${lang === 'de' ? 'Maßstab' : 'Scale'} 1 : ${scaleDen}  (1 cm = ${scaleMetersPerCm} m)</text>
      <circle cx="48" cy="52" r="5.5" fill="#62ffd0"/>
      <circle cx="272" cy="52" r="5.5" fill="#ff70a6"/>
      <line x1="54" y1="52" x2="266" y2="52" stroke="#ffb347" stroke-width="3" stroke-dasharray="6 4"/>
      <text x="160" y="45" text-anchor="middle" fill="#bae6fd" font-size="12" font-weight="900">${lang === 'de' ? 'Karte' : 'Map'}: ${topTxt}</text>
      <text x="160" y="72" text-anchor="middle" fill="#62ffd0" font-size="12.5" font-weight="900">${lang === 'de' ? 'Echt' : 'Real'}: ${botTxt}</text>
    </svg>`;
  }

  if (diagram.kind === 'coord-plane') {
    const { x1, y1, x2, y2, labelA, labelB } = diagram;
    const minX = Math.min(-1, x1 - 1, x2 - 1);
    const maxX = Math.max(2, x1 + 1, x2 + 1);
    const minY = Math.min(-1, y1 - 1, y2 - 1);
    const maxY = Math.max(2, y1 + 1, y2 + 1);
    const w = 310;
    const h = 136;
    const padL = 28;
    const padR = 22;
    const padT = 16;
    const padB = 22;
    const mapX = (vx: number) => padL + ((vx - minX) / Math.max(1, maxX - minX)) * (w - padL - padR);
    const mapY = (vy: number) => h - padB - ((vy - minY) / Math.max(1, maxY - minY)) * (h - padT - padB);
    const parts: string[] = [];
    for (let gx = Math.ceil(minX); gx <= Math.floor(maxX); gx++) {
      const px = mapX(gx);
      parts.push(`<line x1="${px.toFixed(1)}" y1="${padT}" x2="${px.toFixed(1)}" y2="${h - padB}" stroke="rgba(148,163,184,0.16)" stroke-width="1"/>`);
    }
    for (let gy = Math.ceil(minY); gy <= Math.floor(maxY); gy++) {
      const py = mapY(gy);
      parts.push(`<line x1="${padL}" y1="${py.toFixed(1)}" x2="${w - padR}" y2="${py.toFixed(1)}" stroke="rgba(148,163,184,0.16)" stroke-width="1"/>`);
    }
    const ox = mapX(0);
    const oy = mapY(0);
    parts.push(
      `<line x1="${padL}" y1="${oy.toFixed(1)}" x2="${w - padR + 6}" y2="${oy.toFixed(1)}" stroke="#94a3b8" stroke-width="1.8"/>`,
      `<line x1="${ox.toFixed(1)}" y1="${h - padB}" x2="${ox.toFixed(1)}" y2="${padT - 6}" stroke="#94a3b8" stroke-width="1.8"/>`,
      `<text x="${w - padR + 10}" y="${(oy + 4).toFixed(1)}" fill="#cbd5e1" font-size="10.5" font-weight="800">x</text>`,
      `<text x="${(ox + 6).toFixed(1)}" y="${padT}" fill="#cbd5e1" font-size="10.5" font-weight="800">y</text>`,
    );
    const ax = mapX(x1);
    const ay = mapY(y1);
    const bx = mapX(x2);
    const by = mapY(y2);
    const isVertical = x1 === x2;
    const distLabelX = isVertical ? ax + 28 : (ax + bx) / 2;
    const distLabelY = isVertical ? (ay + by) / 2 + 4 : ay + 15;
    const labelAY = isVertical && y1 < y2 ? ay + 15 : ay - 9;
    const labelBY = isVertical && y2 < y1 ? by + 15 : by - 9;
    parts.push(
      `<line x1="${ax.toFixed(1)}" y1="${ay.toFixed(1)}" x2="${bx.toFixed(1)}" y2="${by.toFixed(1)}" stroke="#62ffd0" stroke-width="3" stroke-dasharray="5 3"/>`,
      `<circle cx="${ax.toFixed(1)}" cy="${ay.toFixed(1)}" r="5" fill="#ffb347"/>`,
      `<circle cx="${bx.toFixed(1)}" cy="${by.toFixed(1)}" r="5" fill="#c578ff"/>`,
      `<text x="${ax.toFixed(1)}" y="${labelAY.toFixed(1)}" text-anchor="middle" fill="#fde68a" font-size="10.5" font-weight="800">${esc(labelA ?? `A(${x1}|${y1})`)}</text>`,
      `<text x="${bx.toFixed(1)}" y="${labelBY.toFixed(1)}" text-anchor="middle" fill="#e9d5ff" font-size="10.5" font-weight="800">${esc(labelB ?? `B(${x2}|${y2})`)}</text>`,
      `<text x="${distLabelX.toFixed(1)}" y="${distLabelY.toFixed(1)}" text-anchor="middle" fill="#62ffd0" font-size="11" font-weight="900">|AB| = ?</text>`,
    );
    return `<svg class="math-diagram-svg" viewBox="0 0 ${w} ${h}" role="img" aria-label="Coordinate plane">${parts.join('')}</svg>`;
  }

  if (diagram.kind === 'circle-measure') {
    const { show, knownLabel, askLabel } = diagram;
    const cx = 135;
    const cy = 62;
    const r = 46;
    const lines =
      show === 'radius'
        ? `
          <line x1="${cx}" y1="${cy}" x2="${cx + r}" y2="${cy}" stroke="#ffb347" stroke-width="3"/>
          <line x1="${cx - r}" y1="${cy}" x2="${cx}" y2="${cy}" stroke="#62ffd0" stroke-width="2" stroke-dasharray="4 3"/>
          <text x="${cx + r / 2}" y="${cy - 8}" text-anchor="middle" fill="#fde68a" font-size="11.5" font-weight="800">${esc(knownLabel)}</text>
          <text x="${cx}" y="${cy + 20}" text-anchor="middle" fill="#62ffd0" font-size="11.5" font-weight="900">${esc(askLabel)}</text>
        `
        : `
          <line x1="${cx - r}" y1="${cy}" x2="${cx + r}" y2="${cy}" stroke="#ffb347" stroke-width="3"/>
          <text x="${cx}" y="${cy - 9}" text-anchor="middle" fill="#fde68a" font-size="11.5" font-weight="800">${esc(knownLabel)}</text>
          <text x="${cx + r / 2}" y="${cy + 18}" text-anchor="middle" fill="#62ffd0" font-size="11.5" font-weight="900">${esc(askLabel)}</text>
        `;
    return `<svg class="math-diagram-svg" viewBox="0 0 270 124" role="img" aria-label="Circle radius and diameter">
      <circle cx="${cx}" cy="${cy}" r="${r}" fill="rgba(98,255,208,0.1)" stroke="#62ffd0" stroke-width="2.4"/>
      ${lines}
      <circle cx="${cx}" cy="${cy}" r="3.8" fill="#f8fafc"/>
      <text x="${cx - 10}" y="${cy - 6}" fill="#cbd5e1" font-size="10" font-weight="800">M</text>
    </svg>`;
  }

  if (diagram.kind === 'angle-arc') {
    const { total, knownDeg } = diagram;
    if (total === 90) {
      const cx = 96;
      const cy = 96;
      const r = 74;
      const rad = (knownDeg * Math.PI) / 180;
      const rx = cx + Math.cos(rad) * r;
      const ry = cy - Math.sin(rad) * r;
      const ar = 40;
      const ax = cx + Math.cos(rad) * ar;
      const ay = cy - Math.sin(rad) * ar;
      return `<svg class="math-diagram-svg" viewBox="0 0 280 116" role="img" aria-label="Right angle 90 degrees">
        <path d="M ${cx} ${cy} L ${cx + ar} ${cy} A ${ar} ${ar} 0 0 0 ${ax.toFixed(1)} ${ay.toFixed(1)} Z" fill="rgba(255,179,71,0.32)" stroke="#ffb347" stroke-width="1.8"/>
        <path d="M ${cx} ${cy} L ${ax.toFixed(1)} ${ay.toFixed(1)} A ${ar} ${ar} 0 0 0 ${cx} ${cy - ar} Z" fill="rgba(98,255,208,0.2)" stroke="#62ffd0" stroke-width="1.8" stroke-dasharray="3 2"/>
        <rect x="${cx}" y="${cy - 14}" width="14" height="14" fill="none" stroke="#94a3b8" stroke-width="1.4"/>
        <line x1="${cx}" y1="${cy}" x2="${cx + r + 16}" y2="${cy}" stroke="#cbd5e1" stroke-width="2.6" stroke-linecap="round"/>
        <line x1="${cx}" y1="${cy}" x2="${cx}" y2="${cy - r - 8}" stroke="#cbd5e1" stroke-width="2.6" stroke-linecap="round"/>
        <line x1="${cx}" y1="${cy}" x2="${rx.toFixed(1)}" y2="${ry.toFixed(1)}" stroke="#ffd25a" stroke-width="2.6" stroke-linecap="round"/>
        <circle cx="${cx}" cy="${cy}" r="3.5" fill="#f8fafc"/>
        <text x="${(cx + Math.cos(rad / 2) * 58).toFixed(1)}" y="${(cy - Math.sin(rad / 2) * 54).toFixed(1)}" text-anchor="middle" fill="#fde68a" font-size="12" font-weight="900">${knownDeg}°</text>
        <text x="${(cx + Math.cos((rad + Math.PI / 2) / 2) * 58).toFixed(1)}" y="${(cy - Math.sin((rad + Math.PI / 2) / 2) * 56).toFixed(1)}" text-anchor="middle" fill="#62ffd0" font-size="12.5" font-weight="900">?°</text>
        <text x="218" y="64" text-anchor="middle" fill="#94a3b8" font-size="11" font-weight="800">90°</text>
      </svg>`;
    }
    if (total === 180) {
      const cx = 140;
      const cy = 92;
      const r = 64;
      const rad = (knownDeg * Math.PI) / 180;
      const rx = cx + Math.cos(rad) * r;
      const ry = cy - Math.sin(rad) * r;
      const ar = 34;
      const ax = cx + Math.cos(rad) * ar;
      const ay = cy - Math.sin(rad) * ar;
      return `<svg class="math-diagram-svg" viewBox="0 0 280 110" role="img" aria-label="Straight angle 180 degrees">
        <path d="M ${cx} ${cy} L ${cx + ar} ${cy} A ${ar} ${ar} 0 0 0 ${ax.toFixed(1)} ${ay.toFixed(1)} Z" fill="rgba(255,179,71,0.32)" stroke="#ffb347" stroke-width="1.8"/>
        <path d="M ${cx} ${cy} L ${ax.toFixed(1)} ${ay.toFixed(1)} A ${ar} ${ar} 0 0 0 ${cx - ar} ${cy} Z" fill="rgba(98,255,208,0.2)" stroke="#62ffd0" stroke-width="1.8" stroke-dasharray="3 2"/>
        <line x1="42" y1="${cy}" x2="238" y2="${cy}" stroke="#cbd5e1" stroke-width="2.6" stroke-linecap="round"/>
        <line x1="${cx}" y1="${cy}" x2="${rx.toFixed(1)}" y2="${ry.toFixed(1)}" stroke="#ffd25a" stroke-width="2.6" stroke-linecap="round"/>
        <circle cx="${cx}" cy="${cy}" r="3.5" fill="#f8fafc"/>
        <text x="${(cx + Math.cos(rad / 2) * 52).toFixed(1)}" y="${(cy - Math.sin(rad / 2) * 48).toFixed(1)}" text-anchor="middle" fill="#fde68a" font-size="12" font-weight="900">${knownDeg}°</text>
        <text x="${(cx + Math.cos((rad + Math.PI) / 2) * 52).toFixed(1)}" y="${(cy - Math.sin((rad + Math.PI) / 2) * 48).toFixed(1)}" text-anchor="middle" fill="#62ffd0" font-size="12.5" font-weight="900">?°</text>
      </svg>`;
    }
    const cx = 140;
    const cy = 62;
    const r = 46;
    const rad = (knownDeg * Math.PI) / 180;
    const x1 = cx + Math.cos(-rad) * r;
    const y1 = cy + Math.sin(-rad) * r;
    const largeArc = knownDeg > 180 ? 1 : 0;
    return `<svg class="math-diagram-svg" viewBox="0 0 280 124" role="img" aria-label="Full circle 360 degrees">
      <circle cx="${cx}" cy="${cy}" r="${r}" fill="rgba(98,255,208,0.16)" stroke="#62ffd0" stroke-width="2" stroke-dasharray="4 3"/>
      <path d="M ${cx} ${cy} L ${cx + r} ${cy} A ${r} ${r} 0 ${largeArc} 0 ${x1.toFixed(1)} ${y1.toFixed(1)} Z" fill="rgba(255,179,71,0.34)" stroke="#ffb347" stroke-width="2.2"/>
      <circle cx="${cx}" cy="${cy}" r="3.5" fill="#f8fafc"/>
      <text x="58" y="34" fill="#fde68a" font-size="12" font-weight="900">${knownDeg}°</text>
      <text x="218" y="96" fill="#62ffd0" font-size="12.5" font-weight="900">?° (360°)</text>
    </svg>`;
  }

  if (diagram.kind === 'polygon-area') {
    const { shape, baseLabel, topLabel, heightLabel } = diagram;
    if (shape === 'parallelogram') {
      return `<svg class="math-diagram-svg" viewBox="0 0 290 116" role="img" aria-label="Parallelogram area">
        <polygon points="56,92 204,92 238,26 90,26" fill="rgba(255,210,90,0.16)" stroke="#ffd25a" stroke-width="2.4" stroke-linejoin="round"/>
        <line x1="112" y1="26" x2="112" y2="92" stroke="#62ffd0" stroke-width="2" stroke-dasharray="4 3"/>
        <rect x="112" y="82" width="10" height="10" fill="none" stroke="#62ffd0" stroke-width="1.5"/>
        <text x="130" y="109" text-anchor="middle" fill="#fde68a" font-size="12.5" font-weight="800">${esc(baseLabel)}</text>
        <text x="122" y="62" fill="#62ffd0" font-size="12" font-weight="800">${esc(heightLabel)}</text>
      </svg>`;
    }
    if (shape === 'triangle') {
      return `<svg class="math-diagram-svg" viewBox="0 0 290 116" role="img" aria-label="Triangle area">
        <polygon points="52,94 238,94 162,22" fill="rgba(255,210,90,0.16)" stroke="#ffd25a" stroke-width="2.4" stroke-linejoin="round"/>
        <line x1="162" y1="22" x2="162" y2="94" stroke="#62ffd0" stroke-width="2" stroke-dasharray="4 3"/>
        <rect x="162" y="84" width="10" height="10" fill="none" stroke="#62ffd0" stroke-width="1.5"/>
        <text x="145" y="110" text-anchor="middle" fill="#fde68a" font-size="12.5" font-weight="800">${esc(baseLabel)}</text>
        <text x="172" y="64" fill="#62ffd0" font-size="12" font-weight="800">${esc(heightLabel)}</text>
      </svg>`;
    }
    // trapezoid
    return `<svg class="math-diagram-svg" viewBox="0 0 290 120" role="img" aria-label="Trapezoid area">
      <polygon points="52,94 238,94 202,28 96,28" fill="rgba(255,159,67,0.18)" stroke="#ff9f43" stroke-width="2.4" stroke-linejoin="round"/>
      <line x1="118" y1="28" x2="118" y2="94" stroke="#62ffd0" stroke-width="2" stroke-dasharray="4 3"/>
      <rect x="118" y="84" width="10" height="10" fill="none" stroke="#62ffd0" stroke-width="1.5"/>
      <text x="145" y="110" text-anchor="middle" fill="#fde68a" font-size="12" font-weight="800">${esc(baseLabel)}</text>
      ${topLabel ? `<text x="149" y="21" text-anchor="middle" fill="#bae6fd" font-size="12" font-weight="800">${esc(topLabel)}</text>` : ''}
      <text x="128" y="65" fill="#62ffd0" font-size="12" font-weight="800">${esc(heightLabel)}</text>
    </svg>`;
  }

  if (diagram.kind === 'percent-bar') {
    const { pct, totalLabel, partLabel, hidePct } = diagram;
    const clamped = Math.max(4, Math.min(100, pct));
    const barX = 24;
    const barW = 272;
    const fillW = (clamped / 100) * barW;
    return `<svg class="math-diagram-svg" viewBox="0 0 320 82" role="img" aria-label="Percentage bar">
      <text x="${barX + barW / 2}" y="18" text-anchor="middle" fill="#cbd5e1" font-size="11.5" font-weight="800">100 % = ${esc(totalLabel)}</text>
      <rect x="${barX}" y="26" width="${barW}" height="28" rx="8" fill="rgba(255,255,255,0.08)" stroke="rgba(255,255,255,0.28)" stroke-width="1.5"/>
      <rect x="${barX}" y="26" width="${fillW.toFixed(1)}" height="28" rx="7" fill="#fbbf24" opacity="0.88"/>
      <text x="${(barX + Math.max(24, fillW / 2)).toFixed(1)}" y="45" text-anchor="middle" fill="#0b1020" font-size="12" font-weight="900">${esc(partLabel)}</text>
      <text x="${(barX + Math.max(24, fillW / 2)).toFixed(1)}" y="71" text-anchor="middle" fill="#fde68a" font-size="11.5" font-weight="800">${hidePct ? '? %' : `${pct} %`}</text>
      <text x="${barX + barW}" y="71" text-anchor="end" fill="#94a3b8" font-size="10.5" font-weight="700">100 %</text>
    </svg>`;
  }

  if (diagram.kind === 'parallel-angles') {
    const { mode, alphaDeg, askSymbol } = diagram;
    if (mode === 'vertical' || mode === 'supplementary') {
      return `<svg class="math-diagram-svg" viewBox="0 0 280 112" role="img" aria-label="Intersecting line angles">
        <line x1="40" y1="78" x2="240" y2="34" stroke="#94a3b8" stroke-width="2.6" stroke-linecap="round"/>
        <line x1="60" y1="24" x2="220" y2="88" stroke="#cbd5e1" stroke-width="2.6" stroke-linecap="round"/>
        <circle cx="140" cy="56" r="4" fill="#f8fafc"/>
        <text x="98" y="61" text-anchor="middle" fill="#fde68a" font-size="12.5" font-weight="900">${alphaDeg}°</text>
        ${
          mode === 'vertical'
            ? `<text x="182" y="61" text-anchor="middle" fill="#62ffd0" font-size="12.5" font-weight="900">${esc(askSymbol)} = ?</text>`
            : `<text x="142" y="34" text-anchor="middle" fill="#62ffd0" font-size="12.5" font-weight="900">${esc(askSymbol)} = ?</text>`
        }
      </svg>`;
    }
    // Parallel lines g || h with transversal!
    return `<svg class="math-diagram-svg" viewBox="0 0 300 120" role="img" aria-label="Parallel lines angles">
      <line x1="28" y1="36" x2="264" y2="36" stroke="#7eb6ff" stroke-width="2.6"/>
      <line x1="28" y1="86" x2="264" y2="86" stroke="#7eb6ff" stroke-width="2.6"/>
      <line x1="186" y1="10" x2="108" y2="112" stroke="#ffd25a" stroke-width="2.6"/>
      <text x="274" y="40" fill="#93c5fd" font-size="11.5" font-weight="800">g</text>
      <text x="274" y="90" fill="#93c5fd" font-size="11.5" font-weight="800">h</text>
      <text x="36" y="64" fill="#93c5fd" font-size="10.5" font-weight="800">g ∥ h</text>
      <text x="190" y="30" fill="#fde68a" font-size="12" font-weight="900">${alphaDeg}°</text>
      ${
        mode === 'z-angle'
          ? `<text x="104" y="102" fill="#62ffd0" font-size="12" font-weight="900">${esc(askSymbol)} = ?</text>`
          : `<text x="102" y="80" fill="#62ffd0" font-size="12" font-weight="900">${esc(askSymbol)} = ?</text>`
      }
    </svg>`;
  }

  if (diagram.kind === 'quad-angles') {
    const { a, b, c, dLabel } = diagram;
    return `<svg class="math-diagram-svg" viewBox="0 0 280 118" role="img" aria-label="Quadrilateral angles">
      <polygon points="56,94 226,96 206,24 84,32" fill="rgba(126,182,255,0.16)" stroke="#7eb6ff" stroke-width="2.4" stroke-linejoin="round"/>
      <text x="74" y="85" fill="#fde68a" font-size="11.5" font-weight="800">${a}°</text>
      <text x="192" y="86" fill="#fde68a" font-size="11.5" font-weight="800">${b}°</text>
      <text x="174" y="42" fill="#fde68a" font-size="11.5" font-weight="800">${c}°</text>
      <text x="95" y="48" fill="#62ffd0" font-size="12" font-weight="900">${esc(dLabel)}</text>
    </svg>`;
  }

  if (diagram.kind === 'thales-semicircle') {
    const { alphaDeg, askLabel } = diagram;
    const cx = 140;
    const cy = 96;
    const r = 74;
    // Place C on the semicircle so triangle angle visually reflects alphaDeg!
    const rad = Math.max(0.45, Math.min(Math.PI - 0.45, ((180 - 2 * alphaDeg) * Math.PI) / 180));
    const tx = cx + Math.cos(rad) * r;
    const ty = cy - Math.sin(rad) * r;
    return `<svg class="math-diagram-svg" viewBox="0 0 280 116" role="img" aria-label="Thales semicircle">
      <path d="M ${cx - r} ${cy} A ${r} ${r} 0 0 1 ${cx + r} ${cy}" fill="rgba(98,255,208,0.08)" stroke="#62ffd0" stroke-width="2" stroke-dasharray="5 3"/>
      <polygon points="${cx - r},${cy} ${cx + r},${cy} ${tx.toFixed(1)},${ty.toFixed(1)}" fill="rgba(255,179,71,0.14)" stroke="#ffb347" stroke-width="2.4" stroke-linejoin="round"/>
      <circle cx="${cx}" cy="${cy}" r="3" fill="#94a3b8"/>
      <circle cx="${tx.toFixed(1)}" cy="${ty.toFixed(1)}" r="4" fill="#62ffd0"/>
      <text x="${cx - r - 10}" y="${cy + 4}" fill="#cbd5e1" font-size="11" font-weight="800">A</text>
      <text x="${cx + r + 8}" y="${cy + 4}" fill="#cbd5e1" font-size="11" font-weight="800">B</text>
      <text x="${tx.toFixed(1)}" y="${(ty - 8).toFixed(1)}" text-anchor="middle" fill="#62ffd0" font-size="11" font-weight="900">C (90°)</text>
      <text x="${cx - r + 26}" y="${cy - 8}" fill="#fde68a" font-size="11.5" font-weight="800">${alphaDeg}°</text>
      <text x="${cx + r - 38}" y="${cy - 8}" fill="#62ffd0" font-size="11.5" font-weight="900">${esc(askLabel)}</text>
    </svg>`;
  }

  if (diagram.kind === 'triangle-sides') {
    const { sideA, sideB, sideC } = diagram;
    return `<svg class="math-diagram-svg" viewBox="0 0 280 116" role="img" aria-label="Triangle side lengths">
      <polygon points="56,94 224,94 148,22" fill="rgba(255,159,67,0.14)" stroke="#ff9f43" stroke-width="2.5" stroke-linejoin="round"/>
      <text x="90" y="54" text-anchor="end" fill="#fde68a" font-size="12" font-weight="800">${esc(sideA)}</text>
      <text x="196" y="54" fill="#bae6fd" font-size="12" font-weight="800">${esc(sideB)}</text>
      <text x="140" y="110" text-anchor="middle" fill="#62ffd0" font-size="12.5" font-weight="900">${esc(sideC)}</text>
    </svg>`;
  }

  if (diagram.kind === 'data-bars') {
    const { values, mode } = diagram;
    if (mode === 'dot-plot') {
      const counts = new Map<number, number>();
      for (const v of values) counts.set(v, (counts.get(v) ?? 0) + 1);
      const uniqueSorted = [...counts.keys()].sort((a, b) => a - b);
      const w = 310;
      const h = 94;
      const pad = 34;
      const step = uniqueSorted.length > 1 ? (w - pad * 2) / (uniqueSorted.length - 1) : 0;
      const parts: string[] = [
        `<line x1="${pad - 14}" y1="72" x2="${w - pad + 14}" y2="72" stroke="#94a3b8" stroke-width="2"/>`,
      ];
      uniqueSorted.forEach((val, idx) => {
        const cx = uniqueSorted.length === 1 ? w / 2 : pad + idx * step;
        const cnt = counts.get(val) ?? 0;
        for (let k = 0; k < cnt; k++) {
          const cy = 60 - k * 15;
          parts.push(`<circle cx="${cx.toFixed(1)}" cy="${cy}" r="5.8" fill="#c578ff" stroke="#f8fafc" stroke-width="1"/>`);
        }
        parts.push(`<text x="${cx.toFixed(1)}" y="87" text-anchor="middle" fill="#cbd5e1" font-size="11" font-weight="800">${val}</text>`);
      });
      return `<svg class="math-diagram-svg" viewBox="0 0 ${w} ${h}" role="img" aria-label="Frequency dot plot">${parts.join('')}</svg>`;
    }
    // Mini vertical bar chart preserving exact value order!
    const w = 310;
    const h = 96;
    const pad = 26;
    const maxV = Math.max(1, ...values);
    const slotW = (w - pad * 2) / Math.max(1, values.length);
    const barW = Math.min(34, slotW * 0.62);
    const parts: string[] = [
      `<line x1="${pad - 6}" y1="76" x2="${w - pad + 6}" y2="76" stroke="#94a3b8" stroke-width="1.8"/>`,
    ];
    values.forEach((v, idx) => {
      const cx = pad + (idx + 0.5) * slotW;
      const bh = Math.max(10, (v / maxV) * 48);
      const y = 76 - bh;
      parts.push(
        `<rect x="${(cx - barW / 2).toFixed(1)}" y="${y.toFixed(1)}" width="${barW.toFixed(1)}" height="${bh.toFixed(1)}" rx="5" fill="#7eb6ff" opacity="0.88"/>`,
        `<text x="${cx.toFixed(1)}" y="${(y - 5).toFixed(1)}" text-anchor="middle" fill="#fde68a" font-size="11" font-weight="800">${v}</text>`,
      );
    });
    return `<svg class="math-diagram-svg" viewBox="0 0 ${w} ${h}" role="img" aria-label="Data bar chart">${parts.join('')}</svg>`;
  }

  // boxplot
  const { min, q1, median, q3, max, hideQ1, highlightIqr } = diagram;
  const w = 330;
  const h = 100;
  const pad = 28;
  const span = Math.max(1, max - min);
  const mapX = (v: number) => pad + ((v - min) / span) * (w - pad * 2);
  const xMin = mapX(min);
  const xQ1 = mapX(q1);
  const xMed = mapX(median);
  const xQ3 = mapX(q3);
  const xMax = mapX(max);
  return `<svg class="math-diagram-svg" viewBox="0 0 ${w} ${h}" role="img" aria-label="Boxplot">
    <line x1="${pad - 8}" y1="74" x2="${w - pad + 8}" y2="74" stroke="#64748b" stroke-width="1.5"/>
    <line x1="${xMin.toFixed(1)}" y1="42" x2="${xQ1.toFixed(1)}" y2="42" stroke="#cbd5e1" stroke-width="2.4"/>
    <line x1="${xQ3.toFixed(1)}" y1="42" x2="${xMax.toFixed(1)}" y2="42" stroke="#cbd5e1" stroke-width="2.4"/>
    <line x1="${xMin.toFixed(1)}" y1="30" x2="${xMin.toFixed(1)}" y2="54" stroke="#cbd5e1" stroke-width="2.6"/>
    <line x1="${xMax.toFixed(1)}" y1="30" x2="${xMax.toFixed(1)}" y2="54" stroke="#cbd5e1" stroke-width="2.6"/>
    <rect x="${xQ1.toFixed(1)}" y="24" width="${Math.max(8, xQ3 - xQ1).toFixed(1)}" height="36" rx="5" fill="${highlightIqr ? 'rgba(98,255,208,0.28)' : 'rgba(197,120,255,0.24)'}" stroke="${highlightIqr ? '#62ffd0' : '#c578ff'}" stroke-width="2.4"/>
    <line x1="${xMed.toFixed(1)}" y1="24" x2="${xMed.toFixed(1)}" y2="60" stroke="#ffd25a" stroke-width="3"/>
    <text x="${xMin.toFixed(1)}" y="90" text-anchor="middle" fill="#94a3b8" font-size="10" font-weight="700">${min}</text>
    <text x="${xQ1.toFixed(1)}" y="90" text-anchor="middle" fill="${hideQ1 ? '#62ffd0' : '#e9d5ff'}" font-size="10.5" font-weight="800">${hideQ1 ? 'Q₁=?' : `Q₁=${q1}`}</text>
    <text x="${xMed.toFixed(1)}" y="16" text-anchor="middle" fill="#fde68a" font-size="10.5" font-weight="800">M=${median}</text>
    <text x="${xQ3.toFixed(1)}" y="90" text-anchor="middle" fill="#e9d5ff" font-size="10.5" font-weight="800">Q₃=${q3}</text>
    <text x="${xMax.toFixed(1)}" y="90" text-anchor="middle" fill="#94a3b8" font-size="10" font-weight="700">${max}</text>
    ${highlightIqr ? `<text x="${((xQ1 + xQ3) / 2).toFixed(1)}" y="46" text-anchor="middle" fill="#62ffd0" font-size="11.5" font-weight="900">IQR = ?</text>` : ''}
  </svg>`;
}
