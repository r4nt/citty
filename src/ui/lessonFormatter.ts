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
    if (ex) examples.push(ex);
  }

  // First split numbered lists like "1) ... 2) ... 3) ..." into separate beats
  const preSplit = raw
    .replace(/\s+(?=[2-9]\)\s)/g, '\n')
    .replace(/^1\)\s+/, '');

  // Split into sentences without breaking decimals (3.5), thousands (1.000), or abbreviations (z.B., Kl., Nr.)
  const rawSentences: string[] = [];
  for (const block of preSplit.split('\n')) {
    const trimmed = block.trim();
    if (!trimmed) continue;

    // Protect common abbreviations and numbers like 1.000 / 3.5 / z.B. / Kl. 3
    const protectedText = trimmed
      .replace(/(\d)\.(\d)/g, '$1§$2')
      .replace(/\b(z\.B|Kl|Gr|Nr|ca|usw|bzw)\./gi, '$1§');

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
    if (exMatch && exMatch[1].trim().length > 0 && exMatch[1].trim().length <= 64) {
      examples.push(exMatch[1].trim().replace(/[.!]$/, ''));
      continue;
    }

    // If a sentence ends with ": <math formula>" where the formula has "=" or "→", split the math onto the chalkboard!
    const colonMath = sentence.match(/^(.{12,}?):\s*([^:]{3,56}[=→≈][^:]{1,40})[.!]?$/);
    if (colonMath && examples.length < 2) {
      const spoken = colonMath[1].trim();
      const formula = colonMath[2].trim().replace(/[.!]$/, '');
      if (spoken) lines.push(spoken.endsWith('!') || spoken.endsWith('?') ? spoken : `${spoken}:`);
      examples.push(formula);
      continue;
    }

    lines.push(sentence);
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
