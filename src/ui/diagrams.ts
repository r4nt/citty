import { Lang, pick } from '../i18n/strings';
import type { VisualDiagram } from '../math/types';

export function renderDiagramSVG(diagram: VisualDiagram, lang: Lang): string {
  if (diagram.kind === 'ten-frame') {
    const { filledA, filledB, highlightBridge } = diagram;
    const total = filledA + filledB;
    const cells: string[] = [];
    const cellSize = 30;
    const gap = 4;
    const padX = 12;
    const padY = 10;

    // First 10-frame (0..9)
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

    // Second frame if bridging above 10!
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
    const mapX = (v: number) => pad + ((v - min) / (max - min)) * (w - pad * 2);
    const x1 = mapX(start);
    const x2 = mapX(Math.max(min, Math.min(max, start + jump)));
    const midX = (x1 + x2) / 2;
    const parts: string[] = [
      `<line x1="${pad}" y1="54" x2="${w - pad}" y2="54" stroke="#94a3b8" stroke-width="2.5" stroke-linecap="round"/>`,
    ];

    // Ticks
    const span = max - min;
    const tickStep = span <= 20 ? 2 : span <= 60 ? 10 : 50;
    const firstTick = Math.ceil(min / tickStep) * tickStep;
    for (let v = firstTick; v <= max; v += tickStep) {
      const tx = mapX(v);
      const isZero = v === 0;
      parts.push(
        `<line x1="${tx}" y1="${isZero ? 45 : 49}" x2="${tx}" y2="${isZero ? 63 : 59}" stroke="${isZero ? '#62ffd0' : '#94a3b8'}" stroke-width="${isZero ? 2.5 : 1.5}"/>`,
        `<text x="${tx}" y="76" text-anchor="middle" fill="${isZero ? '#62ffd0' : '#cbd5e1'}" font-size="10" font-weight="700">${v}</text>`,
      );
    }

    // Jump arc
    const signStr = jump >= 0 ? `+${jump}` : `−${Math.abs(jump)}`;
    parts.push(
      `<path d="M ${x1} 48 Q ${midX} 10 ${x2} 48" fill="none" stroke="#ffb347" stroke-width="2.5" stroke-dasharray="4 3"/>`,
      `<circle cx="${x1}" cy="54" r="5" fill="#ffb347"/>`,
      `<circle cx="${x2}" cy="54" r="5" fill="#62ffd0"/>`,
      `<text x="${midX}" y="22" text-anchor="middle" fill="#ffb347" font-size="12" font-weight="800">${signStr}</text>`,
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
      const fillW = (num / den) * barW;
      parts.push(`<rect x="${startX}" y="${y}" width="${fillW}" height="${barH}" rx="5" fill="${color}" opacity="0.85"/>`);
      for (let i = 1; i < den; i++) {
        const lx = startX + (i / den) * barW;
        parts.push(`<line x1="${lx}" y1="${y}" x2="${lx}" y2="${y + barH}" stroke="#0b1020" stroke-width="2"/>`);
      }
      if (commonDen && commonDen > den) {
        for (let i = 1; i < commonDen; i++) {
          const lx = startX + (i / commonDen) * barW;
          parts.push(
            `<line x1="${lx}" y1="${y}" x2="${lx}" y2="${y + barH}" stroke="rgba(255,255,255,0.45)" stroke-width="1" stroke-dasharray="3 2"/>`,
          );
        }
      }
    };

    drawBar(10, aNum, aDen, '#56f5a8');
    drawBar(44, bNum, bDen, '#c578ff');
    return `<svg class="math-diagram-svg" viewBox="0 0 ${w} 78" role="img" aria-label="Fraction bars">${parts.join('')}</svg>`;
  }

  if (diagram.kind === 'rectangle-area') {
    const { width, height, unit, ask } = diagram;
    const svgW = 280;
    const svgH = 112;
    const rw = 140;
    const rh = Math.max(52, Math.min(76, (height / Math.max(width, 1)) * rw));
    const x = (svgW - rw) / 2;
    const y = (svgH - rh) / 2 + 4;
    const stroke = ask === 'perimeter' ? '#ffd25a' : '#7eb6ff';
    const fill = ask === 'area' ? 'rgba(126,182,255,0.24)' : 'rgba(255,210,90,0.08)';
    const gridLines: string[] = [];
    if (ask === 'area' && width <= 10 && height <= 8) {
      for (let i = 1; i < width; i++) {
        const gx = x + (i / width) * rw;
        gridLines.push(`<line x1="${gx}" y1="${y}" x2="${gx}" y2="${y + rh}" stroke="rgba(126,182,255,0.28)" stroke-width="1"/>`);
      }
      for (let j = 1; j < height; j++) {
        const gy = y + (j / height) * rh;
        gridLines.push(`<line x1="${x}" y1="${gy}" x2="${x + rw}" y2="${gy}" stroke="rgba(126,182,255,0.28)" stroke-width="1"/>`);
      }
    }
    return `<svg class="math-diagram-svg" viewBox="0 0 ${svgW} ${svgH}" role="img" aria-label="Rectangle">
      <rect x="${x}" y="${y}" width="${rw}" height="${rh}" rx="3" fill="${fill}" stroke="${stroke}" stroke-width="${ask === 'perimeter' ? 3.5 : 2}"/>
      ${gridLines.join('')}
      <text x="${x + rw / 2}" y="${y - 7}" text-anchor="middle" fill="#f8fafc" font-size="13" font-weight="800">${width} ${unit}</text>
      <text x="${x + rw + 10}" y="${y + rh / 2 + 5}" fill="#f8fafc" font-size="13" font-weight="800">${height} ${unit}</text>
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
      <text x="82" y="47" text-anchor="middle" fill="#f8fafc" font-size="14" font-weight="800">${leftLabel}</text>
      <rect x="190" y="26" width="96" height="32" rx="8" fill="rgba(98,255,208,0.18)" stroke="#62ffd0" stroke-width="2"/>
      <text x="238" y="47" text-anchor="middle" fill="#f8fafc" font-size="14" font-weight="800">${rightLabel}</text>
      <text x="160" y="48" text-anchor="middle" fill="#ffd25a" font-size="18" font-weight="800">=</text>
      ${note ? `<text x="160" y="16" text-anchor="middle" fill="#ffd25a" font-size="11.5" font-weight="700">${note}</text>` : ''}
    </svg>`;
  }

  // angle-triangle
  const { a, b, cLabel, aLabel, bLabel } = diagram;
  const aTxt = aLabel ?? `${a}°`;
  const bTxt = bLabel ?? `${b}°`;
  return `<svg class="math-diagram-svg" viewBox="0 0 280 112" role="img" aria-label="Triangle angles">
    <polygon points="48,96 232,96 156,20" fill="rgba(114,255,208,0.12)" stroke="#72ffd0" stroke-width="2.5"/>
    <text x="74" y="88" fill="#ffb347" font-size="12" font-weight="800">${aTxt}</text>
    <text x="188" y="88" fill="#ffb347" font-size="12" font-weight="800">${bTxt}</text>
    <text x="154" y="46" text-anchor="middle" fill="#62ffd0" font-size="12.5" font-weight="800">${cLabel}</text>
  </svg>`;
}
