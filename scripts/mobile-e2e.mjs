#!/usr/bin/env node
/**
 * Simulated Mobile E2E Playtest & Screenshot Harness for Citty
 *
 * Plays through the real game inside headless Chromium with mobile touch emulation
 * (Portrait 390x660 and Landscape 844x390 by default), asserts critical mobile UX
 * invariants (zero clipping, non-collapsed bodies, zoom behavior, zero console errors),
 * and saves numbered PNG screenshots + manifest.json + judge-prompt.md to
 * `artifacts/mobile-e2e/<timestamp>/` (with `artifacts/mobile-e2e/latest` symlink)
 * for multimodal LLM visual judging.
 *
 * Usage:
 *   npm run test:e2e:mobile
 *   node scripts/mobile-e2e.mjs --build --viewport portrait
 *   node scripts/mobile-e2e.mjs --viewport both --out artifacts/mobile-e2e/my-run
 */
import { execSync, spawn } from 'node:child_process';
import { existsSync, mkdirSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:net';
import path from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');

function parseArgs(argv) {
  const opts = {
    build: false,
    viewport: 'both', // 'portrait' | 'landscape' | 'both'
    outDir: '',
    strict: true,
  };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--build') opts.build = true;
    else if (a === '--no-strict') opts.strict = false;
    else if (a === '--viewport' && argv[i + 1]) opts.viewport = argv[++i];
    else if (a === '--out' && argv[i + 1]) opts.outDir = argv[++i];
  }
  return opts;
}

function getFreePort() {
  return new Promise((resolve, reject) => {
    const srv = createServer();
    srv.unref();
    srv.on('error', reject);
    srv.listen(0, '127.0.0.1', () => {
      const addr = srv.address();
      const port = typeof addr === 'object' && addr ? addr.port : 0;
      srv.close(() => resolve(port));
    });
  });
}

function findChromeBinary() {
  const candidates = [
    process.env.CHROME_BIN,
    '/usr/bin/chromium',
    '/usr/sbin/chromium',
    '/usr/bin/chromium-browser',
    '/usr/bin/google-chrome',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  ].filter(Boolean);
  for (const c of candidates) {
    if (existsSync(c)) return c;
  }
  throw new Error(
    `Could not find Chromium/Chrome binary. Set CHROME_BIN or install chromium. Checked: ${candidates.join(', ')}`,
  );
}

async function waitForHttp(url, timeoutMs = 15000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    try {
      const res = await fetch(url);
      if (res.ok) return res;
    } catch {
      // retry
    }
    await delay(150);
  }
  throw new Error(`Timed out waiting for ${url}`);
}

class CdpClient {
  constructor(ws) {
    this.ws = ws;
    this.nextId = 1;
    this.pending = new Map();
    this.listeners = new Map();
    ws.addEventListener('message', (ev) => {
      const msg = JSON.parse(String(ev.data));
      if (msg.id && this.pending.has(msg.id)) {
        const { resolve, reject } = this.pending.get(msg.id);
        this.pending.delete(msg.id);
        if (msg.error) reject(new Error(`${msg.error.message} (code ${msg.error.code})`));
        else resolve(msg.result);
      } else if (msg.method) {
        const set = this.listeners.get(msg.method);
        if (set) {
          for (const fn of set) fn(msg.params);
        }
      }
    });
  }

  on(method, fn) {
    let set = this.listeners.get(method);
    if (!set) {
      set = new Set();
      this.listeners.set(method, set);
    }
    set.add(fn);
  }

  send(method, params = {}) {
    return new Promise((resolve, reject) => {
      const id = this.nextId++;
      this.pending.set(id, { resolve, reject });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }

  async evalJs(expression) {
    const res = await this.send('Runtime.evaluate', {
      expression,
      returnByValue: true,
      awaitPromise: true,
    });
    if (res.exceptionDetails) {
      const msg =
        res.exceptionDetails.exception?.description ||
        res.exceptionDetails.text ||
        'JS evaluation error';
      throw new Error(msg);
    }
    return res.result?.value;
  }

  async screenshot(filePath) {
    const { data } = await this.send('Page.captureScreenshot', { format: 'png' });
    writeFileSync(filePath, Buffer.from(data, 'base64'));
  }

  close() {
    this.ws.close();
  }
}

const VIEWPORT_PRESETS = {
  portrait: {
    name: 'portrait',
    label: 'Mobile Portrait (390x660, iPhone-class with browser chrome)',
    width: 390,
    height: 660,
    deviceScaleFactor: 2,
  },
  landscape: {
    name: 'landscape',
    label: 'Mobile Landscape (844x390, iPhone-class landscape)',
    width: 844,
    height: 390,
    deviceScaleFactor: 2,
  },
};

function makeTimestampId() {
  const d = new Date();
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getUTCFullYear()}${p(d.getUTCMonth() + 1)}${p(d.getUTCDate())}-${p(d.getUTCHours())}${p(d.getUTCMinutes())}${p(d.getUTCSeconds())}`;
}

async function runViewportSuite(cdp, baseUrl, preset, outDir, consoleErrors) {
  const steps = [];
  const assertions = [];

  const check = (stepId, name, ok, detail = '') => {
    assertions.push({ viewport: preset.name, stepId, name, ok: Boolean(ok), detail });
    const icon = ok ? '✓' : '✗';
    console.log(`  [${preset.name}] ${icon} ${stepId}: ${name}${detail ? ` (${detail})` : ''}`);
  };

  const capture = async (stepId, title, focusQuestion, extraMetricsExpr = 'null') => {
    await delay(260);
    const filename = `${preset.name}_${stepId}.png`;
    const filePath = path.join(outDir, filename);
    const metrics = await cdp.evalJs(`(() => {
      const visOverlay = [...document.querySelectorAll('.overlay:not(.hidden)')].at(-1) || null;
      const rectOf = (el) => {
        if (!el) return null;
        const r = el.getBoundingClientRect();
        if (r.width === 0 && r.height === 0) return null;
        return {
          x: Math.round(r.left),
          y: Math.round(r.top),
          w: Math.round(r.width),
          h: Math.round(r.height),
          bottom: Math.round(r.bottom),
          right: Math.round(r.right),
          inViewport: r.top >= -1 && r.left >= -1 && r.bottom <= window.innerHeight + 1 && r.right <= window.innerWidth + 1,
        };
      };
      const panel = visOverlay?.querySelector('.grimoire-panel, .card') || null;
      const header = visOverlay?.querySelector('.grimoire-header') || null;
      const body = visOverlay?.querySelector('.grimoire-body') || null;
      const inspector = visOverlay?.querySelector('.graph-inspector:not(.is-empty)') || null;
      const primaryBtn = visOverlay?.querySelector('.graph-inspector:not(.is-empty) .mini-btn-primary, .primary-btn, .math-check-btn') || null;
      const extra = (${extraMetricsExpr});
      return {
        win: { w: window.innerWidth, h: window.innerHeight },
        overlayId: visOverlay?.id || visOverlay?.className || null,
        panel: rectOf(panel),
        header: rectOf(header),
        body: rectOf(body),
        inspector: rectOf(inspector),
        primaryBtn: rectOf(primaryBtn),
        extra,
      };
    })()`);
    await cdp.screenshot(filePath);
    steps.push({
      viewport: preset.name,
      stepId,
      title,
      focusQuestion,
      screenshot: filename,
      metrics,
    });
    return metrics;
  };

  // Configure realistic mobile device emulation with touch support
  await cdp.send('Emulation.setDeviceMetricsOverride', {
    width: preset.width,
    height: preset.height,
    deviceScaleFactor: preset.deviceScaleFactor,
    mobile: true,
    screenWidth: preset.width,
    screenHeight: preset.height,
  });
  await cdp.send('Emulation.setTouchEmulationEnabled', {
    enabled: true,
    maxTouchPoints: 5,
  });
  await cdp.send('Emulation.setUserAgentOverride', {
    userAgent:
      'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1',
    platform: 'iPhone',
  });

  // Navigate fresh and clear localStorage so every run plays from a deterministic clean state
  await cdp.send('Page.navigate', { url: `${baseUrl}/` });
  await delay(300);
  await cdp.evalJs(`(() => { try { localStorage.clear(); } catch {} })()`);
  await cdp.send('Page.navigate', { url: `${baseUrl}/` });

  // Wait for 3D scene & Prologue modal to finish booting
  let booted = false;
  for (let i = 0; i < 80; i++) {
    const state = await cdp.evalJs(`(() => ({
      hasGrimoire: Boolean(document.getElementById('grimoire-overlay')),
      loadingHidden: document.getElementById('loading-overlay')?.classList.contains('hidden') ?? false,
      storyOpen: Boolean(document.querySelector('.story-overlay:not(.hidden) .story-dialogue-box')),
    }))()`);
    if (state.hasGrimoire && state.loadingHidden && state.storyOpen) {
      booted = true;
      break;
    }
    await delay(250);
  }
  check('00_boot', '3D town + Prologue loaded cleanly', booted);

  // Trigger mobile touch mode naturally via a light touch tap
  await cdp.send('Input.dispatchTouchEvent', {
    type: 'touchStart',
    touchPoints: [{ x: 10, y: 10 }],
  });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await delay(150);

  // ── Step 1: Prologue Step 1 (Lumia + Grade Range picker) ──
  const m1 = await capture(
    '01_prologue',
    'Prologue Intro & Grade Range Selector',
    'Is Lumia’s intro readable, the Grade Range selector usable, and the Next button cleanly visible without clipping?',
  );
  check(
    '01_prologue',
    'Prologue modal fits within viewport',
    m1.panel && m1.panel.inViewport,
    m1.panel ? `${m1.panel.w}x${m1.panel.h}` : 'missing',
  );
  check(
    '01_prologue',
    'Prologue body not collapsed',
    m1.body && m1.body.h >= (preset.name === 'portrait' ? 220 : 160),
    m1.body ? `bodyH=${m1.body.h}` : 'missing',
  );

  // Step through all Prologue cards into Town!
  for (let step = 0; step < 6; step++) {
    const clicked = await cdp.evalJs(`(() => {
      const btn = document.querySelector('.story-overlay:not(.hidden) .primary-btn');
      if (!btn) return false;
      btn.click();
      return true;
    })()`);
    if (!clicked) break;
    await delay(220);
  }
  await delay(450);

  // ── Step 2: 3D Town HUD + Touch Controls (walk briefly & jump!) ──
  // Simulate dragging the virtual joystick forward for 450ms and pressing Jump
  const joyBox = await cdp.evalJs(`(() => {
    const r = document.querySelector('.joystick-base')?.getBoundingClientRect();
    return r ? { cx: r.left + r.width / 2, cy: r.top + r.height / 2 } : null;
  })()`);
  if (joyBox) {
    await cdp.send('Input.dispatchTouchEvent', {
      type: 'touchStart',
      touchPoints: [{ x: Math.round(joyBox.cx), y: Math.round(joyBox.cy), id: 1 }],
    });
    await delay(80);
    await cdp.send('Input.dispatchTouchEvent', {
      type: 'touchMove',
      touchPoints: [{ x: Math.round(joyBox.cx), y: Math.round(joyBox.cy - 42), id: 1 }],
    });
    await delay(420);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  }
  await delay(200);

  const m2 = await capture(
    '02_town_hud_touch',
    '3D Town Gameplay with Mobile HUD & Touch Controls',
    'Do the 3D world, top HUD, quest banner, virtual joystick, and Jump/Sprint/Meow buttons look clean without crowding or overlap?',
    `(() => {
      const overlaps = (a, b) =>
        Boolean(a && b && a.width > 0 && b.width > 0 && a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top);
      const hud = document.getElementById('hud')?.getBoundingClientRect();
      const spellbook = document.getElementById('btn-grimoire')?.getBoundingClientRect();
      const quest = document.getElementById('quest-banner')?.getBoundingClientRect();
      const joy = document.querySelector('.joystick-base')?.getBoundingClientRect();
      const jump = document.querySelector('.touch-btn-jump')?.getBoundingClientRect();
      const sprint = document.querySelector('.touch-btn-sprint')?.getBoundingClientRect();
      const interactEl = document.getElementById('interact-btn');
      const interact = interactEl && !interactEl.classList.contains('hidden') ? interactEl.getBoundingClientRect() : null;
      const touchMode = document.getElementById('app')?.classList.contains('touch-mode');
      return {
        touchMode,
        hudH: hud ? Math.round(hud.height) : 0,
        questTop: quest ? Math.round(quest.top) : 0,
        spellbookVisible: Boolean(spellbook && spellbook.width > 40 && !overlaps(spellbook, quest)),
        interactClearOfTouch: !interact || (!overlaps(interact, sprint) && !overlaps(interact, joy)),
        joyVisible: Boolean(joy && joy.width > 50),
        jumpVisible: Boolean(jump && jump.width > 50),
      };
    })()`,
  );
  check(
    '02_town_hud_touch',
    'Touch controls, Spellbook button & interact button clear with zero overlap',
    Boolean(
      m2.extra?.touchMode &&
        m2.extra?.joyVisible &&
        m2.extra?.jumpVisible &&
        m2.extra?.spellbookVisible &&
        m2.extra?.interactClearOfTouch,
    ),
    JSON.stringify(m2.extra),
  );

  // ── Step 3a: First-Time Spell Tree Welcome Card (Ollie explains the 3 colors) ──
  await cdp.evalJs(`document.getElementById('btn-grimoire')?.click()`);
  await delay(350);

  const m3a = await capture(
    '03a_skill_tree_welcome',
    'First-Time Ollie Spell Tree Welcome Card',
    'Does Ollie’s one-time welcome card clearly explain blue/gold/locked spells and fit cleanly with its "Got it!" button visible?',
    `(() => {
      const card = document.querySelector('#grimoire-overlay .tree-welcome-card')?.getBoundingClientRect();
      const cta = document.querySelector('#grimoire-overlay .tree-welcome-cta')?.getBoundingClientRect();
      return {
        hasCard: Boolean(card && card.height > 100),
        cardInViewport: Boolean(card && card.top >= 0 && card.bottom <= window.innerHeight + 1),
        ctaInViewport: Boolean(cta && cta.top >= 0 && cta.bottom <= window.innerHeight + 1),
      };
    })()`,
  );
  check(
    '03a_skill_tree_welcome',
    'First-time Ollie Welcome Card & CTA fit cleanly inside viewport',
    Boolean(m3a.extra?.hasCard && m3a.extra?.cardInViewport && m3a.extra?.ctaInViewport),
    JSON.stringify(m3a.extra),
  );

  // Dismiss Ollie's one-time welcome card -> enters the live Spell Tree!
  await cdp.evalJs(`document.querySelector('#grimoire-overlay .tree-welcome-cta')?.click()`);
  await delay(220);

  // ── Step 3b: Spellbook → RPG Skill Tree (Idle) ──

  const m3 = await capture(
    '03_skill_tree_idle',
    'RPG Skill Tree (Full-Bleed Idle)',
    'Is top/bottom chrome minimal, are the skill tree nodes crisp and readable, and is the floating zoom pill unobtrusive?',
    `(() => {
      const svg = document.querySelector('#grimoire-overlay .rpg-skill-tree-svg')?.getBoundingClientRect();
      const fab = document.querySelector('#grimoire-overlay .rpg-zoom-fab')?.getBoundingClientRect();
      const stage = document.querySelector('#grimoire-overlay .skill-graph-stage')?.getBoundingClientRect();
      const closeBtn = document.querySelector('#grimoire-overlay .grimoire-header [aria-label="Close"]')?.getBoundingClientRect();
      const startNodes = [...document.querySelectorAll('#grimoire-overlay g.svg-graph-node.rpg-node-practicing')];
      const filteredNodes = startNodes.filter((g) => g.hasAttribute('filter')).length;
      const firstStartRect = startNodes[0]?.getBoundingClientRect();
      return {
        svgW: svg ? Math.round(svg.width) : 0,
        svgH: svg ? Math.round(svg.height) : 0,
        stageH: stage ? Math.round(stage.height) : 0,
        closeInViewport: Boolean(closeBtn && closeBtn.left >= 0 && closeBtn.right <= window.innerWidth + 1 && closeBtn.width >= 20),
        startNodeCount: startNodes.length,
        filteredNodes,
        firstStartBox: firstStartRect ? { w: Math.round(firstStartRect.width), h: Math.round(firstStartRect.height) } : null,
        fabInViewport: Boolean(fab && fab.bottom <= window.innerHeight && fab.right <= window.innerWidth),
      };
    })()`,
  );
  check(
    '03_skill_tree_idle',
    'Slim top header (<= 52px) & Close (X) button 100% inside viewport',
    Boolean(m3.header && m3.header.h <= 52 && m3.extra?.closeInViewport),
    m3.header ? `headerH=${m3.header.h}px, closeInViewport=${m3.extra?.closeInViewport}` : 'missing',
  );
  check(
    '03_skill_tree_idle',
    'Starter spell boxes rendered without SVG filter bugs',
    Boolean(
      (m3.extra?.startNodeCount ?? 0) >= 4 &&
        m3.extra?.filteredNodes === 0 &&
        (m3.extra?.firstStartBox?.w ?? 0) > 40,
    ),
    JSON.stringify({
      startNodeCount: m3.extra?.startNodeCount,
      filteredNodes: m3.extra?.filteredNodes,
      firstStartBox: m3.extra?.firstStartBox,
    }),
  );
  check(
    '03_skill_tree_idle',
    'Zero bottom waste when idle (inspector hidden)',
    !m3.inspector,
    m3.inspector ? `inspectorH=${m3.inspector.h}` : 'hidden',
  );
  check(
    '03_skill_tree_idle',
    'Floating zoom controls visible inside viewport',
    Boolean(m3.extra?.fabInViewport),
  );

  // ── Step 4: Skill Tree Zoom In (+) & Select Practicing Node ──
  const svgWidthBefore = m3.extra?.svgW ?? 0;
  await cdp.evalJs(`(() => {
    document.querySelector('#grimoire-overlay [data-zoom="in"]')?.click();
    document.querySelector('#grimoire-overlay [data-zoom="in"]')?.click();
    document.querySelector('#grimoire-overlay g.svg-graph-node.rpg-node-practicing')?.dispatchEvent(new MouseEvent('click', { bubbles: true }));
  })()`);
  await delay(350);

  const m4 = await capture(
    '04_skill_tree_zoom_selected',
    'RPG Skill Tree Zoomed In + Node Selected',
    'Did the tree zoom in crisply, and is the bottom action sheet (Learn / Master Now / Practice) 100% visible and easy to tap?',
    `(() => {
      const svg = document.querySelector('#grimoire-overlay .rpg-skill-tree-svg')?.getBoundingClientRect();
      const zoomLbl = document.querySelector('#grimoire-overlay [data-zoom="fit"]')?.textContent?.trim();
      return { svgW: svg ? Math.round(svg.width) : 0, zoomLbl };
    })()`,
  );
  check(
    '04_skill_tree_zoom_selected',
    'Zoom-in enlarges vector SVG',
    (m4.extra?.svgW ?? 0) > svgWidthBefore * 1.2,
    `${svgWidthBefore}px -> ${m4.extra?.svgW}px (${m4.extra?.zoomLbl})`,
  );
  check(
    '04_skill_tree_zoom_selected',
    'Bottom inspector & Learn button 100% inside viewport',
    Boolean(m4.inspector?.inViewport && m4.primaryBtn?.inViewport),
    m4.inspector
      ? `inspector bottom=${m4.inspector.bottom}/${m4.win.h}, btn bottom=${m4.primaryBtn?.bottom}`
      : 'missing inspector',
  );

  // ── Step 5: Learn Spell Lesson Card ──
  await cdp.evalJs(`document.querySelector('#grimoire-overlay .graph-inspector .mini-btn-primary')?.click()`);
  await delay(320);

  const m5 = await capture(
    '05_learn_lesson',
    'Spell Lesson Card (Character Explanation + Diagram)',
    'Is the lesson text, teacher portrait, math diagram, and Next button spacious, crisp, and immediately readable on mobile?',
    `(() => {
      const card = document.querySelector('#grimoire-overlay .spell-stage-card')?.getBoundingClientRect();
      const diag = document.querySelector('#grimoire-overlay .diagram-box svg')?.getBoundingClientRect();
      const nextBtn = document.querySelector('#grimoire-overlay .primary-btn')?.getBoundingClientRect();
      return {
        cardH: card ? Math.round(card.height) : 0,
        hasDiagram: Boolean(diag && diag.width > 40 && diag.height > 30),
        nextBtnBottom: nextBtn ? Math.round(nextBtn.bottom) : null,
      };
    })()`,
  );
  check(
    '05_learn_lesson',
    'Lesson body spacious (not collapsed)',
    m5.body && m5.body.h >= (preset.name === 'portrait' ? 300 : 200),
    m5.body ? `bodyH=${m5.body.h}px` : 'missing',
  );
  check(
    '05_learn_lesson',
    'Lesson modal fits inside viewport',
    Boolean(m5.panel?.inViewport),
    m5.panel ? `${m5.panel.w}x${m5.panel.h}` : 'missing',
  );

  // Advance to the final Lesson card, capture it, then launch Mastery Trial!
  for (let i = 0; i < 4; i++) {
    const state = await cdp.evalJs(`(() => {
      if (document.querySelector('#grimoire-overlay .rpg-practice-cta')) return 'final';
      const nextBtn = document.querySelector('#grimoire-overlay .lesson-actions .primary-btn');
      if (nextBtn) { nextBtn.click(); return 'next'; }
      return 'none';
    })()`);
    await delay(240);
    if (state === 'final' || state === 'none') break;
  }

  const m5b = await capture(
    '05b_learn_lesson_final',
    'Final Lesson Card (Try the Spell Primary + Master Now Secondary)',
    'Is "Try the Spell!" clearly the primary default button, "Master Now" secondary, and the 1-line guidance hint crisp and readable?',
    `(() => ({
      hasPrimaryPractice: Boolean(document.querySelector('#grimoire-overlay .rpg-practice-cta.primary-btn')),
      hasSecondaryMaster: Boolean(document.querySelector('#grimoire-overlay .rpg-master-cta.icon-btn')),
      hasHint: Boolean(document.querySelector('#grimoire-overlay .lesson-cta-hint')),
    }))()`,
  );
  check(
    '05b_learn_lesson_final',
    'Try the Spell is primary CTA & Master Now is secondary',
    Boolean(m5b.extra?.hasPrimaryPractice && m5b.extra?.hasSecondaryMaster && m5b.extra?.hasHint),
    JSON.stringify(m5b.extra),
  );

  await cdp.evalJs(`document.querySelector('#grimoire-overlay .rpg-master-cta')?.click()`);
  await delay(280);

  // ── Step 6: Live Practice / Mastery Trial + Touch Keypad ──
  const m6 = await capture(
    '06_mastery_trial_keypad',
    'Mastery Trial Exercise & Touch Keypad',
    'Are the 3-gem progress bar, math question/diagram, answer slot, and touch number keypad clearly visible and usable?',
    `(() => {
      const gems = document.querySelectorAll('#grimoire-overlay .rpg-challenge-gem').length;
      const keys = document.querySelectorAll('#grimoire-overlay .math-key').length;
      return { gems, keys };
    })()`,
  );
  check(
    '06_mastery_trial_keypad',
    '3-gem Mastery Trial rendered with interactive input',
    m6.body && m6.body.h >= (preset.name === 'portrait' ? 280 : 200) && (m6.extra?.gems ?? 0) === 3,
    JSON.stringify(m6.extra),
  );

  // ── Step 7: Locked Algebra Node -> Challenge to Skip Ahead (Equation Scale UX!) ──
  await cdp.evalJs(`document.querySelector('#grimoire-overlay .rpg-subview-bar .mini-btn')?.click()`);
  await delay(260);
  const lockedInfo = await cdp.evalJs(`(() => {
    const node =
      document.querySelector('#grimoire-overlay g.svg-graph-node[data-spell-id="g7-equations"]') ||
      document.querySelector('#grimoire-overlay g.svg-graph-node.rpg-node-locked');
    node?.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    const insp = document.querySelector('#grimoire-overlay .graph-inspector');
    const hasChallenge = Boolean(insp?.querySelector('.rpg-challenge-btn'));
    const hasLearn = Boolean(insp?.textContent?.includes('Learn Spell') || insp?.textContent?.includes('Zauber lernen'));
    return { spellId: node?.getAttribute('data-spell-id'), hasChallenge, hasLearn };
  })()`);
  check(
    '07_locked_algebra_challenge',
    'Locked node offers ONLY Challenge to Skip Ahead (never Learn)',
    Boolean(lockedInfo?.hasChallenge && !lockedInfo?.hasLearn),
    JSON.stringify(lockedInfo),
  );

  await cdp.evalJs(`document.querySelector('#grimoire-overlay .rpg-challenge-btn')?.click()`);
  await delay(350);

  const m7 = await capture(
    '07_locked_algebra_scale',
    'Algebra Step-by-Step Balance Scale on Mobile',
    'Does the interactive equation scale, draggable term tiles, and mode switch fit cleanly and feel usable on a mobile screen?',
    `(() => {
      const hasScale = Boolean(document.querySelector('#grimoire-overlay .eq-scale-board'));
      const tiles = document.querySelectorAll('#grimoire-overlay .eq-tray-tile, #grimoire-overlay .eq-tile').length;
      return { hasScale, tiles };
    })()`,
  );
  check(
    '07_locked_algebra_scale',
    'Algebra balance-scale UI rendered cleanly',
    Boolean(m7.panel?.inViewport && m7.body && m7.body.h >= 200),
    JSON.stringify(m7.extra),
  );

  // ── Step 8: Town Map Tab ──
  await cdp.evalJs(`document.querySelectorAll('#grimoire-overlay .grimoire-tab')[1]?.click()`);
  await delay(300);

  const m8 = await capture(
    '08_town_map',
    'Spellbook Town Map Tab',
    'Is the Town Map SVG sharp, centered, and cleanly visible with its legend on mobile?',
    `(() => {
      const svg = document.querySelector('#grimoire-overlay .town-map-svg')?.getBoundingClientRect();
      return { mapW: svg ? Math.round(svg.width) : 0, mapH: svg ? Math.round(svg.height) : 0 };
    })()`,
  );
  check(
    '08_town_map',
    'Town Map SVG rendered inside viewport',
    Boolean(m8.panel?.inViewport && (m8.extra?.mapW ?? 0) >= 180),
    JSON.stringify(m8.extra),
  );

  // ── Step 9: Settings & Play Insights Drawer ──
  await cdp.evalJs(`document.querySelector('#grimoire-overlay .grimoire-settings-btn')?.click()`);
  await delay(300);

  const m9 = await capture(
    '09_settings_drawer',
    'Settings Drawer (Grade Range + Play Insights)',
    'Are the Grade Range selector, Story jump buttons, and Play Insights summary clean, centered, legible, and scrollable on mobile?',
    `(() => {
      const hasFreePick = Boolean(document.querySelector('[data-action="settings-progression-mode"]'));
      const kpis = document.querySelectorAll('#grimoire-overlay .insights-kpi').length;
      const p = document.querySelector('#grimoire-overlay .grimoire-panel')?.getBoundingClientRect();
      const leftGap = p ? Math.round(p.left) : -1;
      const rightGap = p ? Math.round(window.innerWidth - p.right) : -1;
      const centered = Boolean(p && Math.abs(leftGap - rightGap) <= 2);
      return { hasFreePick, kpis, leftGap, rightGap, centered };
    })()`,
  );
  check(
    '09_settings_drawer',
    'Settings drawer clean, centered, no Free-Pick mode, 4 insights KPIs',
    Boolean(m9.panel?.inViewport && m9.extra?.centered && !m9.extra?.hasFreePick && m9.extra?.kpis === 4),
    JSON.stringify(m9.extra),
  );

  // ── Step 10: Zoom Out to Fit-All Overview on Skill Tree ──
  await cdp.evalJs(`document.querySelectorAll('#grimoire-overlay .grimoire-tab')[0]?.click()`);
  await delay(250);
  await cdp.evalJs(`(() => {
    const fitBtn = document.querySelector('#grimoire-overlay [data-zoom="fit"]');
    fitBtn?.click();
    if (fitBtn && fitBtn.textContent?.trim() !== 'Fit') fitBtn.click();
  })()`);
  await delay(280);

  const m10 = await capture(
    '10_skill_tree_fit_overview',
    'RPG Skill Tree Zoomed Out to Fit Full Width',
    'When tapping Fit, can the player see all 5 math pillars across the screen as a full-tree overview?',
    `(() => {
      const svg = document.querySelector('#grimoire-overlay .rpg-skill-tree-svg')?.getBoundingClientRect();
      const stage = document.querySelector('#grimoire-overlay .skill-graph-stage')?.getBoundingClientRect();
      const zoomLbl = document.querySelector('#grimoire-overlay [data-zoom="fit"]')?.textContent?.trim();
      return {
        svgW: svg ? Math.round(svg.width) : 0,
        stageW: stage ? Math.round(stage.width) : 0,
        zoomLbl,
      };
    })()`,
  );
  check(
    '10_skill_tree_fit_overview',
    'Fit button shows full width of all pillars',
    Boolean(
      m10.extra?.zoomLbl === 'Fit' &&
        (m10.extra?.svgW ?? 9999) <= (m10.extra?.stageW ?? 0) + 12,
    ),
    JSON.stringify(m10.extra),
  );

  check(
    '99_console',
    'Zero uncaught runtime / console errors',
    consoleErrors.length === 0,
    consoleErrors.length > 0 ? consoleErrors.slice(0, 3).join(' | ') : 'clean',
  );

  return { steps, assertions };
}

function buildJudgePrompt(runId, outDir, allSteps, allAssertions) {
  const failed = allAssertions.filter((a) => !a.ok);
  const lines = [
    `# Mobile E2E Visual UX Judge Prompt (${runId})`,
    '',
    `Inspect the screenshots in \`${outDir}\` captured from a simulated mobile playtest of **Citty** (Portrait \`390x660\` and Landscape \`844x390\`).`,
    '',
    '## Automated Assertion Summary',
    `- Total checks: ${allAssertions.length} (${allAssertions.length - failed.length} passed, ${failed.length} failed)`,
    ...(failed.length > 0
      ? failed.map((f) => `- **FAIL** [${f.viewport}] \`${f.stepId}\`: ${f.name} (${f.detail})`)
      : ['- All hard layout/runtime assertions passed.']),
    '',
    '## Judging Rubric (Score each screen 1-5 and list concrete fixes)',
    '1. **Visibility & Clipping:** Are all buttons, text, diagrams, and bottom controls 100% visible without cut-offs or hidden scroll traps?',
    '2. **Chrome & Space Efficiency:** Is top/bottom padding & header chrome minimal so the actual math/game content gets maximum space?',
    '3. **Touch Ergonomics & Legibility:** Are font sizes, diagrams, touch keypad keys, zoom controls, and node tap targets comfortable on a phone?',
    '4. **Clarity & Flow:** Would an elementary/middle-school child immediately understand what to tap next without clutter or confusion?',
    '',
    '## Captured Screens',
  ];

  for (const s of allSteps) {
    lines.push(
      `- \`${s.screenshot}\` — **${s.viewport.toUpperCase()} · ${s.title}**`,
      `  - Question: ${s.focusQuestion}`,
      `  - Metrics: \`panel=${s.metrics.panel ? `${s.metrics.panel.w}x${s.metrics.panel.h}` : 'none'}\`, \`header=${s.metrics.header ? `${s.metrics.header.h}px` : 'none'}\`, \`body=${s.metrics.body ? `${s.metrics.body.h}px` : 'none'}\`, \`extra=${JSON.stringify(s.metrics.extra)}\``,
    );
  }
  lines.push('');
  return lines.join('\n');
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  const distIndex = path.join(ROOT_DIR, 'dist', 'index.html');
  if (opts.build || !existsSync(distIndex)) {
    console.log('Building production bundle first...');
    execSync('npm run build', { cwd: ROOT_DIR, stdio: 'inherit' });
  }

  const runId = makeTimestampId();
  const baseArtifacts = path.join(ROOT_DIR, 'artifacts', 'mobile-e2e');
  const outDir = opts.outDir ? path.resolve(ROOT_DIR, opts.outDir) : path.join(baseArtifacts, runId);
  mkdirSync(outDir, { recursive: true });

  const previewPort = await getFreePort();
  const cdpPort = await getFreePort();
  const chromeBin = findChromeBinary();

  const server = spawn(
    'npx',
    ['vite', 'preview', '--port', String(previewPort), '--host', '127.0.0.1', '--strictPort'],
    { cwd: ROOT_DIR, stdio: 'ignore' },
  );

  const chrome = spawn(
    chromeBin,
    [
      '--headless=new',
      '--no-sandbox',
      '--disable-dev-shm-usage',
      '--use-gl=angle',
      '--use-angle=swiftshader',
      '--enable-unsafe-swiftshader',
      `--remote-debugging-port=${cdpPort}`,
      '--window-size=390,660',
      'about:blank',
    ],
    { stdio: 'ignore' },
  );

  try {
    const baseUrl = `http://127.0.0.1:${previewPort}`;
    await waitForHttp(`${baseUrl}/`);
    const listRes = await waitForHttp(`http://127.0.0.1:${cdpPort}/json/list`);
    const targets = await listRes.json();
    const pageTarget = targets.find((t) => t.type === 'page') ?? targets[0];

    const ws = new WebSocket(pageTarget.webSocketDebuggerUrl);
    await new Promise((resolve, reject) => {
      ws.addEventListener('open', resolve, { once: true });
      ws.addEventListener('error', reject, { once: true });
    });

    const cdp = new CdpClient(ws);
    await cdp.send('Page.enable');
    await cdp.send('Runtime.enable');
    await cdp.send('Log.enable');

    const presets =
      opts.viewport === 'portrait'
        ? [VIEWPORT_PRESETS.portrait]
        : opts.viewport === 'landscape'
          ? [VIEWPORT_PRESETS.landscape]
          : [VIEWPORT_PRESETS.portrait, VIEWPORT_PRESETS.landscape];

    const allSteps = [];
    const allAssertions = [];

    for (const preset of presets) {
      console.log(`\n=== Running Mobile E2E: ${preset.label} ===`);
      const consoleErrors = [];
      cdp.on('Runtime.exceptionThrown', (params) => {
        const desc =
          params.exceptionDetails?.exception?.description ||
          params.exceptionDetails?.text ||
          'Uncaught exception';
        consoleErrors.push(desc);
      });
      cdp.on('Log.entryAdded', (params) => {
        if (params.entry?.level === 'error') {
          consoleErrors.push(params.entry.text || 'Browser error');
        }
      });

      const { steps, assertions } = await runViewportSuite(
        cdp,
        baseUrl,
        preset,
        outDir,
        consoleErrors,
      );
      allSteps.push(...steps);
      allAssertions.push(...assertions);
    }

    cdp.close();

    const manifest = {
      runId,
      createdAt: new Date().toISOString(),
      outDir,
      summary: {
        totalScreenshots: allSteps.length,
        totalAssertions: allAssertions.length,
        passed: allAssertions.filter((a) => a.ok).length,
        failed: allAssertions.filter((a) => !a.ok).length,
      },
      assertions: allAssertions,
      steps: allSteps,
    };
    writeFileSync(path.join(outDir, 'manifest.json'), JSON.stringify(manifest, null, 2));
    writeFileSync(
      path.join(outDir, 'judge-prompt.md'),
      buildJudgePrompt(runId, outDir, allSteps, allAssertions),
    );

    // Maintain a convenient `artifacts/mobile-e2e/latest` symlink
    if (!opts.outDir) {
      const latestLink = path.join(baseArtifacts, 'latest');
      try {
        rmSync(latestLink, { force: true, recursive: true });
        symlinkSync(runId, latestLink);
      } catch {
        // Ignore symlink errors on filesystems without symlink support
      }
    }

    console.log(`\nSaved ${allSteps.length} screenshots + manifest.json + judge-prompt.md to:\n  ${outDir}`);
    console.log(
      `Assertions: ${manifest.summary.passed}/${manifest.summary.totalAssertions} passed (${manifest.summary.failed} failed).`,
    );

    if (opts.strict && manifest.summary.failed > 0) {
      process.exitCode = 1;
    }
  } finally {
    chrome.kill('SIGKILL');
    server.kill('SIGKILL');
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
