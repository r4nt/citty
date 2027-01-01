import type { BiText, Lang } from '../i18n/strings';
import { pick } from '../i18n/strings';
import type { TeachingCard } from '../math/types';

export interface TeacherProfile {
  id: string;
  avatar: string;
  accent: string;
  opener: BiText;
  followUp: BiText;
}

const TEACHER_PROFILES: readonly { match: RegExp; profile: TeacherProfile }[] = [
  {
    match: /ollie/i,
    profile: {
      id: 'ollie',
      avatar: '🦉',
      accent: '#ffd25a',
      opener: {
        de: '„Schuhu! Komm mal her, kleines Kätzchen — schau dir diesen Trick an:“',
        en: '“Hoo-hoo! Come closer, little kitten — look at this neat trick:”',
      },
      followUp: {
        de: '„Und jetzt der nächste Schritt — ganz in Ruhe:“',
        en: '“And now for the next step — nice and easy:”',
      },
    },
  },
  {
    match: /barnabas/i,
    profile: {
      id: 'barnabas',
      avatar: '👻',
      accent: '#7ee8fa',
      opener: {
        de: '„Huhu! Ein alter Tavernen-Trick, den ich jede Nacht benutze:“',
        en: '“Oooooh! Here’s an old tavern trick I use every night:”',
      },
      followUp: {
        de: '„Siehst du das Muster? Pass auf, es geht noch weiter:“',
        en: '“Spot the pattern? Watch what happens next:”',
      },
    },
  },
  {
    match: /morganna/i,
    profile: {
      id: 'morganna',
      avatar: '🧙‍♀️',
      accent: '#c578ff',
      opener: {
        de: '„Hehe! Schau in meinen Zauberkessel — so funktioniert dieser Zauber:“',
        en: '“Hehe! Peek into my cauldron — here’s how this spell works:”',
      },
      followUp: {
        de: '„Eine Prise Magie dazu — jetzt wird es noch klarer:“',
        en: '“Add a pinch of magic — watch how clean this is:”',
      },
    },
  },
  {
    match: /griselda/i,
    profile: {
      id: 'griselda',
      avatar: '🎃',
      accent: '#ff9f43',
      opener: {
        de: '„Kicher! Setz dich ans Kürbisfeuer, ich verrate dir das Geheimnis:“',
        en: '“Hee-hee! Pull up a pumpkin — I’ll tell you the secret:”',
      },
      followUp: {
        de: '„Bleib dran, kleines Kätzchen — genau hier liegt der Kniff:“',
        en: '“Stay with me, little kitten — here’s the clever twist:”',
      },
    },
  },
  {
    match: /silas/i,
    profile: {
      id: 'silas',
      avatar: '💀',
      accent: '#93c5fd',
      opener: {
        de: '„KLONG! In meiner Schmiede zählt genaue Arbeit — schau her:“',
        en: '“CLANG! In my forge, precision is everything — look here:”',
      },
      followUp: {
        de: '„Noch ein sauberer Hammerschlag — und schon passt es:“',
        en: '“One more clean hammer strike — and it clicks into place:”',
      },
    },
  },
  {
    match: /vander/i,
    profile: {
      id: 'vander',
      avatar: '⚓',
      accent: '#38bdf8',
      opener: {
        de: '„Ahoi, kleines Kätzchen! Auf hoher See rechnen wir genau so:“',
        en: '“Ahoy, little kitten! Out at sea, here’s how we figure it out:”',
      },
      followUp: {
        de: '„Kurs halten — jetzt kommt der beste Teil:“',
        en: '“Steady on course — now for the best part:”',
      },
    },
  },
  {
    match: /mortimer/i,
    profile: {
      id: 'mortimer',
      avatar: '🕯️',
      accent: '#a78bfa',
      opener: {
        de: '„Psst… im Laternenlicht sieht man diese Regel glasklar:“',
        en: '“Psst… by lantern light, this rule is crystal clear:”',
      },
      followUp: {
        de: '„Und merk dir auch diesen zweiten Schritt:“',
        en: '“And keep this second step close to your lantern:”',
      },
    },
  },
  {
    match: /mittens/i,
    profile: {
      id: 'mittens',
      avatar: '🐱',
      accent: '#f472b6',
      opener: {
        de: '„Miau! Von Katze zu Katze — das ist viel leichter als es aussieht:“',
        en: '“Meow! From one cat to another — this is way easier than it looks:”',
      },
      followUp: {
        de: '„Schnurr… schau mal, wie schön das zusammenpasst:“',
        en: '“Purrr… look how nicely the next piece fits:”',
      },
    },
  },
  {
    match: /bramble/i,
    profile: {
      id: 'bramble',
      avatar: '🦔',
      accent: '#4ade80',
      opener: {
        de: '„Raschel! Ein kleiner Igel-Trick, den man nie wieder vergisst:“',
        en: '“Rustle! Here’s a tiny hedgehog trick you’ll never forget:”',
      },
      followUp: {
        de: '„Und jetzt drehen wir den Trick noch einmal um:“',
        en: '“And now let’s see the next neat move:”',
      },
    },
  },
];

const DEFAULT_PROFILE: TeacherProfile = {
  id: 'default',
  avatar: '🦉',
  accent: '#ffb347',
  opener: {
    de: '„Schau mal her, kleines Kätzchen — das zeigen wir dir Schritt für Schritt:“',
    en: '“Look closely, little kitten — let’s go step by step:”',
  },
  followUp: {
    de: '„Und weiter geht’s:“',
    en: '“Now for the next step:”',
  },
};

export function getTeacherProfile(teacherName: BiText): TeacherProfile {
  const combined = `${teacherName.de} ${teacherName.en}`;
  for (const entry of TEACHER_PROFILES) {
    if (entry.match.test(combined)) return entry.profile;
  }
  return DEFAULT_PROFILE;
}

export interface FormattedLessonCard {
  /** Short, conversational spoken lines for the teacher's speech bubble */
  lines: string[];
  /** Extracted or explicit math examples displayed on the Magic Chalkboard */
  examples: string[];
}

function hasBalancedParens(s: string): boolean {
  let depth = 0;
  for (const ch of s) {
    if (ch === '(') depth++;
    else if (ch === ')') {
      depth--;
      if (depth < 0) return false;
    }
  }
  return depth === 0;
}

/**
 * Splits a true numbered list ("1) ...! 2) ...! 3) ...") into separate beats
 * WITHOUT ever breaking math parentheses like "(3 + 4) · 5", "(−3 | 2)", or "(M5 LB 3)",
 * and without breaking inline clauses like "2) MULTIPLY before 3) ADD".
 */
function splitNumberedList(raw: string): string {
  if (!/(?:^|[:.!?]\s+)1\)\s/.test(raw)) return raw;
  let out = '';
  let depth = 0;
  for (let i = 0; i < raw.length; i++) {
    const ch = raw[i];
    if (ch === '(') depth++;
    else if (ch === ')' && depth > 0) depth--;

    if (depth === 0 && /\s/.test(ch)) {
      const rest = raw.slice(i + 1);
      const prevNonSpace = out.trimEnd().slice(-1);
      if (/^[2-9]\)\s/.test(rest) && /[.!?:;]/.test(prevNonSpace)) {
        out = `${out.trimEnd()}\n`;
        continue;
      }
    }
    out += ch;
  }
  return out.replace(/^1\)\s+/, '');
}

/**
 * Finds the last top-level prose colon ("word: <formula>") at parenthesis depth 0
 * that has NO space before `:` and AT LEAST ONE space after `:`.
 * This naturally ignores times ("15:00"), ratios ("1 : 200"), and German division ("12 : 3 = 4").
 */
function splitTrailingProseColonMath(
  sentence: string,
): { spoken: string; formula: string } | null {
  let depth = 0;
  let candidateIdx = -1;
  for (let i = 0; i < sentence.length; i++) {
    const ch = sentence[i];
    if (ch === '(') depth++;
    else if (ch === ')' && depth > 0) depth--;
    else if (
      ch === ':' &&
      depth === 0 &&
      i >= 12 &&
      !/\s/.test(sentence[i - 1]) &&
      /\s/.test(sentence[i + 1] ?? '')
    ) {
      candidateIdx = i;
    }
  }
  if (candidateIdx < 0) return null;

  const spoken = sentence.slice(0, candidateIdx).trim();
  const formula = sentence
    .slice(candidateIdx + 1)
    .trim()
    .replace(/[.!]$/, '');

  if (formula.length < 3 || formula.length > 72) return null;
  if (!/[=→≈]/.test(formula)) return null;
  if (!hasBalancedParens(spoken) || !hasBalancedParens(formula)) return null;
  // Don't extract full prose sentences (e.g. "Wenn ein Zaubertrank...") as a chalkboard formula
  if (/^(?:Wenn|If|Weil|Because|Erst|First|Dann|Then|Bei|At|Von|From|In|Der|Die|Das|The)\b/i.test(formula)) {
    return null;
  }
  return { spoken, formula };
}

/**
 * Splits multi-example chalkboard strings separated by top-level ` | ` (outside parentheses,
 * so coordinate pairs like `P(x | y)` or `(−3 | 2)` stay intact) into clean individual rows.
 */
export function splitChalkboardExamples(example: string): string[] {
  const rows: string[] = [];
  let cur = '';
  let depth = 0;
  for (let i = 0; i < example.length; i++) {
    const ch = example[i];
    if (ch === '(') depth++;
    else if (ch === ')' && depth > 0) depth--;

    if (
      depth === 0 &&
      ch === '|' &&
      /\s/.test(example[i - 1] ?? '') &&
      /\s/.test(example[i + 1] ?? '')
    ) {
      const piece = cur.trim();
      if (piece) rows.push(piece);
      cur = '';
      continue;
    }
    cur += ch;
  }
  const tail = cur.trim();
  if (tail) rows.push(tail);
  return rows.length > 0 ? rows : [example.trim()];
}

/**
 * Splits a multi-step chalkboard chain ("A → B → C" or a long "A → B" > 34 chars)
 * on top-level `→` arrows (outside parentheses) so complex worked examples render as
 * a clean vertical step stack instead of one cramped running line.
 */
export function splitChalkboardSteps(example: string): string[] {
  const trimmed = example.trim();
  const steps: string[] = [];
  let cur = '';
  let depth = 0;

  for (let i = 0; i < trimmed.length; i++) {
    const ch = trimmed[i];
    if (ch === '(') depth++;
    else if (ch === ')' && depth > 0) depth--;

    if (depth === 0 && ch === '→') {
      const piece = cur.trim();
      if (piece) steps.push(piece);
      cur = '';
      continue;
    }
    cur += ch;
  }
  const tail = cur.trim();
  if (tail) steps.push(tail);

  if (steps.length >= 3) return steps;
  if (steps.length === 2 && trimmed.length > 34) return steps;
  return [trimmed];
}

/**
 * Inserts non-breaking spaces inside atomic math chunks so narrow screens never break
 * inside parentheses `(x + 4)`, orphan `= ?`, or split a number from its unit (`12 cm`, `4 €`).
 */
export function preventAwkwardMathBreaks(expr: string): string {
  const NBSP = '\u00A0';
  // 1. Keep everything inside (...) on one line (only for compact math parens up to 24 chars)
  let out = expr.replace(/\([^()]{1,24}\)/g, (m) => m.replace(/ /g, NBSP));
  // 2. Keep numbers glued to their units/symbols (e.g. "12 cm", "4 €", "15 %", "35 min")
  out = out.replace(
    /([\d?]) +(cm²|mm²|dm²|m²|km²|cm³|dm³|m³|cm|mm|dm|km|kg|ml|min|m|g|l|h|€|%)/g,
    `$1${NBSP}$2`,
  );
  // 3. Keep "= ?", "= ? €", "→ ?" glued so "?" is never orphaned alone on a new line
  out = out.replace(/([=→≈□]) +\?/g, `$1${NBSP}?`);
  // 4. Keep leading unary/binary signs glued to the following token inside short equations
  if (out.length <= 26) {
    out = out.replace(/ /g, NBSP);
  }
  return out;
}

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Safely renders math expressions or lesson/prompt text as HTML, turning every blank
 * comparison/placeholder square (`□`) into a crisp `[ ? ]` box (`<span class="math-blank-box">?</span>`).
 */
export function formatMathHtml(text: string, applyMathBreaks = false): string {
  const prepared = applyMathBreaks ? preventAwkwardMathBreaks(text) : text;
  return escapeHtml(prepared).replace(
    /□/g,
    '<span class="math-blank-box" aria-label="?">?</span>',
  );
}

/**
 * Formats a teacher's spoken beat line, highlighting short leading step/concept labels
 * (e.g. "Step 1:", "Schritt 2:", "ERWEITERN:", "Cool trick:") as a crisp inline tag.
 */
export function formatLessonLineHtml(line: string): string {
  const m = line.match(/^([A-ZÄÖÜ][^:]{1,26}:)\s+(.+)$/);
  if (m && !/[=→≈+×·÷<>]/.test(m[1]) && !/\s:$/.test(m[1])) {
    return `<span class="lesson-step-tag">${escapeHtml(m[1])}</span> ${formatMathHtml(m[2], false)}`;
  }
  return formatMathHtml(line, false);
}

/**
 * Breaks a very long single beat (> 115 chars) at a top-level " — " em-dash pivot or
 * inline "Schritt 2:" / "Step 2:" marker so children never face a dense running line.
 */
function splitLongRunningBeat(line: string): string[] {
  // 1. Split inline "Step 2:" / "Schritt 2:" markers preceded by comma/semicolon
  const stepSplit = line.replace(
    /([,;])\s+((?:Schritt|Step)\s+[2-9]\b)/gi,
    '\n$2',
  );
  if (stepSplit.includes('\n')) {
    const parts = stepSplit
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean);
    if (parts.length > 1 && parts.every((p) => hasBalancedParens(p))) {
      return parts.flatMap((p) => splitLongRunningBeat(p));
    }
  }

  if (line.length <= 115) return [line];

  // 2. Find a balanced top-level " — " pivot near the middle of a long sentence
  let depth = 0;
  let bestIdx = -1;
  let bestDist = Infinity;
  const mid = line.length / 2;
  for (let i = 0; i < line.length - 2; i++) {
    const ch = line[i];
    if (ch === '(') depth++;
    else if (ch === ')' && depth > 0) depth--;
    if (depth === 0 && line.slice(i, i + 3) === ' — ') {
      const left = line.slice(0, i).trim();
      const right = line.slice(i + 3).trim();
      if (
        left.length >= 32 &&
        right.length >= 32 &&
        hasBalancedParens(left) &&
        hasBalancedParens(right) &&
        !/[=→≈+×·−:]$/.test(left) &&
        !/^[=→≈+×·:]/.test(right)
      ) {
        const dist = Math.abs(i - mid);
        if (dist < bestDist) {
          bestDist = dist;
          bestIdx = i;
        }
      }
    }
  }
  if (bestIdx >= 0) {
    const left = line.slice(0, bestIdx).trim();
    const right = line.slice(bestIdx + 3).trim();
    const rightCap = right.charAt(0).toUpperCase() + right.slice(1);
    return [left, rightCap];
  }
  return [line];
}

/**
 * Splits a dense textbook-style paragraph into short, airy conversational lines
 * and extracts explicit worked examples (like "Beispiel: 3x + 2x = 5x" or "Example: ...")
 * onto a clean Magic Chalkboard callout.
 */
export function formatLessonCard(card: TeachingCard, lang: Lang): FormattedLessonCard {
  const raw = pick(card.text, lang).trim();
  const examples: string[] = [];

  if (card.example) {
    const ex = pick(card.example, lang).trim();
    if (ex) examples.push(...splitChalkboardExamples(ex));
  }

  // First split true numbered lists ("1) ...! 2) ...!") without breaking math parens like "(3 + 4)"
  const preSplit = splitNumberedList(raw);

  // Split into sentences without breaking decimals (3.5), thousands (1.000), ordinals (5. Klasse), or abbreviations
  const rawSentences: string[] = [];
  for (const block of preSplit.split('\n')) {
    const trimmed = block.trim();
    if (!trimmed) continue;

    // Protect decimals, thousands, abbreviations, and German ordinals ("in der 5. Klasse", "1. Schritt")
    const protectedText = trimmed
      .replace(/(\d)\.(\d)/g, '$1§$2')
      .replace(/\b(z\.B|Kl|Gr|Nr|ca|usw|bzw)\./gi, '$1§')
      .replace(
        /\b(der|die|das|den|dem|des|im|am|vom|zum|zur|ab|bis)\s+(\d+)\./gi,
        '$1 $2§',
      )
      .replace(
        /\b(\d+)\.(?=\s+(?:Klasse|Schritt|Stelle|Teil|Mal|Stufe|Seite|Ziffer|Zeile|Spalte|Winkel|Bruch|Zahl|Tag|Stunde|Minute)\b)/gi,
        '$1§',
      );

    const parts = protectedText.split(/(?<=[.!?])\s+(?=[A-ZÄÖÜ0-9„"(−-])|(?<=[!?])\s+/);
    for (const p of parts) {
      const restored = p.replace(/§/g, '.').trim();
      if (restored) rawSentences.push(restored);
    }
  }

  const lines: string[] = [];
  for (const sentence of rawSentences) {
    // Pull out explicit "Beispiel: ..." / "Example: ..." / "z.B. ..." sentences onto the chalkboard
    const exMatch = sentence.match(/^(?:Beispiel|Example|z\.B\.?)\s*:?\s*(.+)$/i);
    if (
      exMatch &&
      exMatch[1].trim().length > 0 &&
      exMatch[1].trim().length <= 68 &&
      hasBalancedParens(exMatch[1].trim())
    ) {
      examples.push(...splitChalkboardExamples(exMatch[1].trim().replace(/[.!]$/, '')));
      continue;
    }

    // If a sentence ends with a prose colon ": <math formula>" (outside parens, not time/division/ratio), move formula to chalkboard!
    if (examples.length < 2) {
      const colonMath = splitTrailingProseColonMath(sentence);
      if (colonMath) {
        if (colonMath.spoken) {
          lines.push(
            colonMath.spoken.endsWith('!') || colonMath.spoken.endsWith('?')
              ? colonMath.spoken
              : `${colonMath.spoken}:`,
          );
        }
        examples.push(...splitChalkboardExamples(colonMath.formula));
        continue;
      }
    }

    lines.push(...splitLongRunningBeat(sentence));
  }

  // Fallback: never return zero lines
  if (lines.length === 0 && raw) {
    lines.push(raw);
  }

  return { lines, examples };
}

/**
 * Turns a narrator-style fairyCheckNote like:
 *   `Lumia merkt sich: „Ab der 5 wird aufgerundet!“`
 * into direct spoken dialogue for Lumia's own fairy speech bubble:
 *   `„Ab der 5 wird aufgerundet!“`
 */
export function extractLumiaSpeech(note: BiText, lang: Lang): string {
  const raw = pick(note, lang).trim();
  const quoted = raw.match(/[„"“]([^„"“”]+)[“"”]/);
  if (quoted && quoted[1].trim().length > 0) {
    return lang === 'de' ? `„${quoted[1].trim()}“` : `“${quoted[1].trim()}”`;
  }
  // Strip leading "Lumia ...: " prefix if present
  const stripped = raw.replace(/^Lumia[^:]{0,36}:\s*/i, '').trim();
  return stripped || raw;
}
