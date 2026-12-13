import type { IntensityLevel, MathRiddle, SpellDef } from './types';

function randInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function pickOne<T>(arr: readonly T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

export const EXTRA_CURRICULUM_SPELLS: readonly SpellDef[] = [
  // Grade 1: Subtraction within 10
  {
    id: 'g1-sub-10',
    grade: 1,
    branch: 'arithmetic',
    name: { de: 'Schattenhauch', en: 'Shadow Fade' },
    topic: { de: 'Kl. 1 · Subtraktion bis 10', en: 'Gr. 1 · Subtraction within 10' },
    teacherName: { de: 'Ollie die Laterneneule', en: 'Ollie the Lantern Owl' },
    teacherShop: { de: 'Waldrand-Lichtung', en: 'Shadow Woods Clearing' },
    basePower: 3,
    accentColor: '#7eb6ff',
    explanationCards: [
      {
        text: {
          de: 'Minus (−) bedeutet Wegnehmen! Wenn 8 Laternen leuchten und 3 ausgehen, bleiben 5 übrig: 8 − 3 = 5.',
          en: 'Minus (−) means taking away! If 8 lanterns glow and 3 fade out, 5 remain: 8 − 3 = 5.',
        },
        diagram: { kind: 'number-line', min: 0, max: 10, start: 8, jump: -3 },
      },
      {
        text: {
          de: 'Tipp: Du kannst auch die Umkehraufgabe fragen: „3 plus wie viel ergibt 8?“ → 5!',
          en: 'Tip: You can also think backwards: "3 plus what makes 8?" → 5!',
        },
      },
    ],
    fairyCheckNote: {
      de: 'Lumia nickt: „Subtrahieren ist das Gegenteil von Plus — einfach rückwärts springen oder ergänzen!“',
      en: 'Lumia nods: "Subtraction is the opposite of addition — jump backwards or count up!"',
    },
    lumiaMistake: {
      wrongAttempt: {
        de: '„Warte mal… ist 9 − 4 gleich 6? Ich hab irgendwie eins zu viel gezählt!“',
        en: '"Wait… is 9 − 4 equal to 6? I think I miscounted by one!"',
      },
      expression: '9 − 4 = ?',
      expected: { kind: 'integer', numberValue: 5 },
      hint: { de: '4 + 5 = 9!', en: '4 + 5 = 9!' },
    },
    generate(intensity: IntensityLevel): MathRiddle {
      if (intensity === -1) {
        const a = randInt(4, 7);
        const b = randInt(1, a - 1);
        return {
          prompt: { de: 'Wie viele bleiben übrig?', en: 'How many remain?' },
          expression: `${a} − ${b} = ?`,
          expected: { kind: 'integer', numberValue: a - b },
          hint: { de: `Zähle ${b} Schritte von ${a} rückwärts.`, en: `Count ${b} steps back from ${a}.` },
          diagram: { kind: 'number-line', min: 0, max: 10, start: a, jump: -b },
          expectedSeconds: 6,
        };
      }
      if (intensity <= 0) {
        const a = randInt(6, 10);
        const b = randInt(2, a - 1);
        return {
          prompt: { de: 'Subtrahiere:', en: 'Subtract:' },
          expression: `${a} − ${b} = ?`,
          expected: { kind: 'integer', numberValue: a - b },
          hint: { de: `Frage dich: ${b} + ? = ${a}.`, en: `Ask: ${b} + ? = ${a}.` },
          expectedSeconds: 7,
        };
      }
      const a = randInt(7, 10);
      const ans = randInt(2, a - 2);
      const res = a - ans;
      return {
        prompt: { de: 'Welche Zahl wurde abgezogen?', en: 'Which number was subtracted?' },
        expression: `${a} − ? = ${res}`,
        expected: { kind: 'integer', numberValue: ans },
        hint: { de: `Wie weit ist es von ${res} bis ${a}?`, en: `How far is it from ${res} to ${a}?` },
        expectedSeconds: 9,
      };
    },
  },

  // Grade 1: Doubling & Halving
  {
    id: 'g1-double-half',
    grade: 1,
    branch: 'arithmetic',
    name: { de: 'Zwillingslicht', en: 'Twin Gleam' },
    topic: { de: 'Kl. 1 · Verdoppeln & Halbieren', en: 'Gr. 1 · Doubling & Halving' },
    teacherName: { de: 'Barnaby der Geisterwirt', en: 'Barnaby the Ghostly Barkeep' },
    teacherShop: { de: 'Zur Schwarzen Katze', en: 'The Black Cat Tavern' },
    basePower: 4,
    accentColor: '#ffbe55',
    explanationCards: [
      {
        text: {
          de: 'Verdoppeln heißt: die gleiche Zahl noch einmal dazu (z. B. das Doppelte von 6 ist 6 + 6 = 12).',
          en: 'Doubling means adding the exact same number again (double 6 is 6 + 6 = 12).',
        },
        diagram: { kind: 'array', rows: 2, cols: 6 },
      },
      {
        text: {
          de: 'Halbieren ist das Gegenteil: gerecht in 2 gleiche Hälften teilen (die Hälfte von 14 ist 7, denn 7 + 7 = 14!).',
          en: 'Halving is the reverse: split fairly into 2 equal groups (half of 14 is 7, because 7 + 7 = 14!).',
        },
      },
    ],
    fairyCheckNote: {
      de: 'Lumia zwinkert: „Verdoppeln und Halbieren helfen später sogar beim Einmaleins und bei Brüchen!“',
      en: 'Lumia winks: "Doubling and halving even help later with times tables and fractions!"',
    },
    generate(intensity: IntensityLevel): MathRiddle {
      if (intensity <= 0) {
        const half = intensity === -1 ? randInt(2, 5) : randInt(4, 10);
        const askHalf = Math.random() < 0.5;
        return askHalf
          ? {
              prompt: { de: 'Was ist die Hälfte?', en: 'What is half?' },
              expression: `½ von ${half * 2} = ?`,
              expected: { kind: 'integer', numberValue: half },
              hint: { de: `Welche Zahl + sich selbst ergibt ${half * 2}?`, en: `What number + itself makes ${half * 2}?` },
              expectedSeconds: 7,
            }
          : {
              prompt: { de: 'Verdopple die Zahl:', en: 'Double the number:' },
              expression: `${half} + ${half} = ?`,
              expected: { kind: 'integer', numberValue: half * 2 },
              hint: { de: `Zähle ${half} zweimal zusammen.`, en: `Add ${half} twice.` },
              expectedSeconds: 7,
            };
      }
      const n = randInt(11, intensity === 2 ? 25 : 16);
      return {
        prompt: { de: 'Verdopple diese größere Zahl:', en: 'Double this bigger number:' },
        expression: `2 · ${n} = ?`,
        expected: { kind: 'integer', numberValue: n * 2 },
        hint: { de: `Verdopple erst 10 (→ 20), dann die Einer (${n % 10} + ${n % 10}).`, en: `Double the tens first, then double the ones.` },
        expectedSeconds: 10,
      };
    },
  },

  // Grade 2: Addition/Subtraction within 100
  {
    id: 'g2-add-100',
    grade: 2,
    branch: 'arithmetic',
    name: { de: 'Hundertersprung', en: 'Hundred Hop' },
    topic: { de: 'Kl. 2 · Rechnen bis 100', en: 'Gr. 2 · Add & Subtract to 100' },
    teacherName: { de: 'Igel Brombeer', en: 'Bramble the Hedgehog' },
    teacherShop: { de: 'Westliche Altstadt', en: 'West Old Town' },
    basePower: 7,
    accentColor: '#ff9f43',
    explanationCards: [
      {
        text: {
          de: 'Bei 37 + 26 springst du erst die Zehner (+20 → 57) und dann die Einer (+6 → 63)!',
          en: 'For 37 + 26, hop the tens first (+20 → 57), then the ones (+6 → 63)!',
        },
        diagram: { kind: 'number-line', min: 30, max: 70, start: 37, jump: 26 },
      },
      {
        text: {
          de: 'Genauso beim Minus: 82 − 37 → erst −30 (= 52), dann −7 (= 45)!',
          en: 'Same for subtraction: 82 − 37 → first −30 (= 52), then −7 (= 45)!',
        },
      },
    ],
    fairyCheckNote: {
      de: 'Lumia hopsend: „Erst die großen Zehner-Sprünge, dann die kleinen Einer-Hüpfer!“',
      en: 'Lumia hops: "Big ten-jumps first, then little one-hops!"',
    },
    generate(intensity: IntensityLevel): MathRiddle {
      if (intensity === -1) {
        const a = randInt(2, 6) * 10 + randInt(1, 5);
        const b = randInt(1, 3) * 10;
        return {
          prompt: { de: 'Addiere volle Zehner:', en: 'Add full tens:' },
          expression: `${a} + ${b} = ?`,
          expected: { kind: 'integer', numberValue: a + b },
          hint: { de: `Nur die Zehnerstelle ändert sich!`, en: `Only the tens digit changes!` },
          expectedSeconds: 8,
        };
      }
      if (intensity === 0) {
        const a = randInt(24, 58);
        const b = randInt(15, 39);
        return {
          prompt: { de: 'Addiere bis 100:', en: 'Add within 100:' },
          expression: `${a} + ${b} = ?`,
          expected: { kind: 'integer', numberValue: a + b },
          hint: { de: `Erst ${a} + ${Math.floor(b / 10) * 10}, dann + ${b % 10}.`, en: `First ${a} + ${Math.floor(b / 10) * 10}, then + ${b % 10}.` },
          expectedSeconds: 11,
        };
      }
      const a = randInt(52, 95);
      const b = randInt(16, a - 14);
      return {
        prompt: { de: 'Subtrahiere bis 100:', en: 'Subtract within 100:' },
        expression: `${a} − ${b} = ?`,
        expected: { kind: 'integer', numberValue: a - b },
        hint: { de: `Erst ${a} − ${Math.floor(b / 10) * 10}, dann − ${b % 10}.`, en: `First ${a} − ${Math.floor(b / 10) * 10}, then − ${b % 10}.` },
        expectedSeconds: 13,
      };
    },
  },

  // Grade 2: Clock & Time Spans
  {
    id: 'g2-time',
    grade: 2,
    branch: 'measures',
    name: { de: 'Turmuhrschlag', en: 'Clocktower Chime' },
    topic: { de: 'Kl. 2 · Zeitspannen (Minuten)', en: 'Gr. 2 · Time Spans (Minutes)' },
    teacherName: { de: 'Käpt’n Seepocke', en: 'Capt. Barnacle' },
    teacherShop: { de: 'Hafen-Fischhändler', en: 'Harbor Fishmonger' },
    basePower: 9,
    accentColor: '#7eb6ff',
    explanationCards: [
      {
        text: {
          de: 'Eine Stunde hat genau 60 Minuten — keine 100! Darum füllen wir bei Zeitspannen immer bis zur vollen Stunde (60) auf.',
          en: 'One hour has 60 minutes — not 100! So for time spans we bridge up to the next full hour (60).',
        },
      },
      {
        text: {
          de: 'Von 18:45 bis 19:15: Erst 15 min bis 19:00, dann noch 15 min bis 19:15 → zusammen 30 Minuten!',
          en: 'From 18:45 to 19:15: 15 min to reach 19:00, plus 15 min more → 30 minutes total!',
        },
      },
    ],
    fairyCheckNote: {
      de: 'Lumia schaut auf die Turmuhr: „60 Minuten pro Stunde — bis zur vollen Stunde auffüllen wie beim Zehnerübergang!“',
      en: 'Lumia checks the clocktower: "60 minutes per hour — bridge to the next hour just like bridging 10!"',
    },
    generate(intensity: IntensityLevel): MathRiddle {
      if (intensity === -1) {
        const m = pickOne([15, 20, 30, 45]);
        return {
          prompt: { de: 'Wie viele Minuten fehlen bis zur vollen Stunde (60 min)?', en: 'How many minutes until the next full hour (60 min)?' },
          expression: `${m} min + ? = 60 min`,
          expected: { kind: 'integer', numberValue: 60 - m, unit: 'min' },
          hint: { de: `60 − ${m} = ?`, en: `60 − ${m} = ?` },
          expectedSeconds: 8,
        };
      }
      const h = randInt(14, 21);
      const startMin = pickOne([15, 20, 35, 40, 45, 50]);
      const span = intensity === 0 ? pickOne([25, 30, 35, 40]) : pickOne([45, 55, 65, 75, 85]);
      const endTotal = h * 60 + startMin + span;
      const eh = Math.floor(endTotal / 60);
      const em = endTotal % 60;
      const fmt = (hh: number, mm: number) => `${hh}:${String(mm).padStart(2, '0')}`;
      return {
        prompt: { de: 'Wie viele Minuten vergehen?', en: 'How many minutes pass?' },
        expression: `${fmt(h, startMin)}  →  ${fmt(eh, em)}`,
        expected: { kind: 'integer', numberValue: span, unit: 'min' },
        hint: {
          de: `Erst ${60 - startMin} min bis ${h + 1}:00, dann noch ${em} min dazu.`,
          en: `First ${60 - startMin} min to reach ${h + 1}:00, then add ${em} min.`,
        },
        expectedSeconds: 13,
      };
    },
  },

  // Grade 3: Units (m/cm, kg/g, l/ml)
  {
    id: 'g3-units',
    grade: 3,
    branch: 'measures',
    name: { de: 'Ankergewicht', en: 'Anchor Weight' },
    topic: { de: 'Kl. 3 · Größen umrechnen', en: 'Gr. 3 · Converting Units' },
    teacherName: { de: 'Käpt’n Seepocke', en: 'Capt. Barnacle' },
    teacherShop: { de: 'Hafen-Fischhändler', en: 'Harbor Fishmonger' },
    basePower: 14,
    accentColor: '#56f5a8',
    explanationCards: [
      {
        text: {
          de: 'Merke die magischen Umrechnungszahlen: 1 m = 100 cm · 1 kg = 1.000 g · 1 l = 1.000 ml!',
          en: 'Remember the magic metric conversions: 1 m = 100 cm · 1 kg = 1,000 g · 1 l = 1,000 ml!',
        },
      },
      {
        text: {
          de: 'Beispiel: 3 kg 400 g = 3.000 g + 400 g = 3.400 g. Und 2 m 75 cm = 275 cm!',
          en: 'Example: 3 kg 400 g = 3,000 g + 400 g = 3,400 g. And 2 m 75 cm = 275 cm!',
        },
      },
    ],
    fairyCheckNote: {
      de: 'Lumia schreibt auf: „kilo = 1.000 (kg → g), centi = 100 (m → cm)! Die Wörter verraten schon die Zahl!“',
      en: 'Lumia writes: "kilo = 1,000 (kg → g), centi = 100 (m → cm)! The prefixes literally tell you the number!"',
    },
    generate(intensity: IntensityLevel): MathRiddle {
      if (intensity <= 0) {
        const m = randInt(2, 7);
        const cm = intensity === -1 ? 0 : randInt(1, 9) * 10;
        return {
          prompt: { de: 'Rechne in Zentimeter (cm) um:', en: 'Convert to centimeters (cm):' },
          expression: cm ? `${m} m ${cm} cm = ? cm` : `${m} m = ? cm`,
          expected: { kind: 'integer', numberValue: m * 100 + cm, unit: 'cm' },
          hint: { de: `1 m sind 100 cm, also ${m} m = ${m * 100} cm.`, en: `1 m is 100 cm, so ${m} m = ${m * 100} cm.` },
          expectedSeconds: 10,
        };
      }
      const kg = randInt(2, 6);
      const g = randInt(1, 9) * 50;
      const extra = intensity === 2 ? randInt(1, 5) * 100 : 0;
      return {
        prompt: { de: 'Rechne in Gramm (g) um:', en: 'Convert to grams (g):' },
        expression: extra ? `${kg} kg ${g} g + ${extra} g = ? g` : `${kg} kg ${g} g = ? g`,
        expected: { kind: 'integer', numberValue: kg * 1000 + g + extra, unit: 'g' },
        hint: { de: `1 kg = 1.000 g → ${kg} kg = ${kg * 1000} g.`, en: `1 kg = 1,000 g → ${kg} kg = ${kg * 1000} g.` },
        expectedSeconds: 14,
      };
    },
  },

  // Grade 4: Divisibility & Multiples
  {
    id: 'g4-divisibility',
    grade: 4,
    branch: 'logic',
    name: { de: 'Teilbarkeitsrunen', en: 'Rune Keys' },
    topic: { de: 'Kl. 4 · Quersumme, Teiler & Vielfache', en: 'Gr. 4 · Divisibility & Multiples' },
    teacherName: { de: 'Grimelda die Alchemistin', en: 'Grimelda the Hooded Alchemist' },
    teacherShop: { de: 'Trank-Apotheke', en: 'Potion Apothecary' },
    basePower: 21,
    accentColor: '#c578ff',
    explanationCards: [
      {
        text: {
          de: 'Geheimer Zahlentrick: Die Quersumme (alle Ziffern addiert) verrät sofort, ob eine Zahl durch 3 oder 9 teilbar ist!',
          en: 'Secret number trick: the digit sum reveals instantly whether a number is divisible by 3 or 9!',
        },
      },
      {
        text: {
          de: 'Und das kleinste gemeinsame Vielfache (kgV) von 4 und 6? Reihe 6: 6, 12… passt 4 in 12? Ja! kgV(4, 6) = 12!',
          en: 'And the least common multiple (LCM) of 4 and 6? Multiples of 6: 6, 12… does 4 divide 12? Yes! LCM(4, 6) = 12!',
        },
      },
    ],
    fairyCheckNote: {
      de: 'Lumia staunt: „Das kleinste gemeinsame Vielfache brauche ich ja später auch für den Hauptnenner bei Brüchen!“',
      en: 'Lumia amazes: "Least common multiple is the exact same trick needed for common denominators in fractions!"',
    },
    generate(intensity: IntensityLevel): MathRiddle {
      if (intensity === -1) {
        const n = randInt(12, 89);
        const ds = Math.floor(n / 10) + (n % 10);
        return {
          prompt: { de: 'Berechne die Quersumme (Ziffern addieren):', en: 'Find the digit sum (add the digits):' },
          expression: `Quersumme(${n}) = ?`,
          expected: { kind: 'integer', numberValue: ds },
          hint: { de: `Addiere ${Math.floor(n / 10)} + ${n % 10}.`, en: `Add ${Math.floor(n / 10)} + ${n % 10}.` },
          expectedSeconds: 8,
        };
      }
      const pairs: [number, number, number][] =
        intensity === 0
          ? [
              [4, 6, 12],
              [3, 4, 12],
              [6, 9, 18],
              [4, 10, 20],
            ]
          : [
              [6, 8, 24],
              [8, 12, 24],
              [9, 12, 36],
              [6, 15, 30],
            ];
      const [a, b, lcm] = pickOne(pairs);
      return {
        prompt: {
          de: `Finde das kleinste gemeinsame Vielfache (kgV) von ${a} und ${b}:`,
          en: `Find the least common multiple (LCM) of ${a} and ${b}:`,
        },
        expression: `kgV(${a}, ${b}) = ?`,
        expected: { kind: 'integer', numberValue: lcm },
        hint: {
          de: `Gehe die ${b}er-Reihe durch (${b}, ${b * 2}, ${b * 3}…) bis ${a} glatt hineinpasst.`,
          en: `Count multiples of ${b} (${b}, ${b * 2}, ${b * 3}…) until ${a} divides it evenly.`,
        },
        expectedSeconds: 14,
      };
    },
  },

  // Grade 5: Powers (Potenzen)
  {
    id: 'g5-powers',
    grade: 5,
    branch: 'logic',
    name: { de: 'Potenzstoß', en: 'Power Surge' },
    topic: { de: 'Jgst. 5 · Potenzen (2³, 5²)', en: 'Gr. 5 · Powers & Exponents' },
    teacherName: { de: 'Morgana die Mitternachtshexe', en: 'Morgana the Midnight Witch' },
    teacherShop: { de: 'Hexenhütte', en: "Witch's Cottage" },
    basePower: 36,
    accentColor: '#ff70a6',
    explanationCards: [
      {
        text: {
          de: 'Eine Potenz wie 2³ ist eine Abkürzung für wiederholtes Malnehmen: 2³ = 2 · 2 · 2 = 8 (NICHT 2 · 3!).',
          en: 'A power like 2³ is shorthand for repeated multiplication: 2³ = 2 × 2 × 2 = 8 (NOT 2 × 3!).',
        },
      },
      {
        text: {
          de: 'Die kleine Zahl oben (Exponent) zählt, wie oft die Basis mit sich selbst multipliziert wird: 5² = 5 · 5 = 25, 3³ = 3 · 3 · 3 = 27.',
          en: 'The small top number (exponent) tells how many times to multiply the base: 5² = 5 × 5 = 25, 3³ = 3 × 3 × 3 = 27.',
        },
      },
    ],
    fairyCheckNote: {
      de: 'Lumia ruft: „Nicht Basis mal Exponent! 2⁴ heißt 2·2·2·2 = 16 — die Zauberkraft wächst explosionsartig!“',
      en: 'Lumia exclaims: "Never base × exponent! 2⁴ means 2×2×2×2 = 16 — the power grows explosively!"',
    },
    lumiaMistake: {
      wrongAttempt: {
        de: '„Ähm… ist 2³ gleich 6, weil 2 mal 3 gleich 6 ist?“',
        en: '"Umm… is 2³ equal to 6, because 2 times 3 is 6?"',
      },
      expression: '2³ = ?',
      expected: { kind: 'integer', numberValue: 8 },
      hint: { de: '2³ = 2 · 2 · 2 = 8!', en: '2³ = 2 × 2 × 2 = 8!' },
    },
    generate(intensity: IntensityLevel): MathRiddle {
      if (intensity === -1) {
        const b = randInt(2, 9);
        return {
          prompt: { de: 'Berechne die Quadratzahl:', en: 'Calculate the square:' },
          expression: `${b}² = ?`,
          expected: { kind: 'integer', numberValue: b * b },
          hint: { de: `${b}² bedeutet ${b} · ${b}.`, en: `${b}² means ${b} × ${b}.` },
          expectedSeconds: 8,
        };
      }
      if (intensity === 0) {
        const opts: [string, number, string][] = [
          ['2³', 8, '2·2·2'],
          ['2⁴', 16, '2·2·2·2'],
          ['3³', 27, '3·3·3'],
          ['4³', 64, '4·4·4'],
          ['5³', 125, '5·5·5'],
          ['10³', 1000, '10·10·10'],
        ];
        const [expr, val, expand] = pickOne(opts);
        return {
          prompt: { de: 'Berechne die Potenz:', en: 'Evaluate the power:' },
          expression: `${expr} = ?`,
          expected: { kind: 'integer', numberValue: val },
          hint: { de: `Rechne ${expand}.`, en: `Compute ${expand}.` },
          expectedSeconds: 11,
        };
      }
      const pairs: [string, number, string][] =
        intensity === 2
          ? [
              ['3⁴ − 2⁵', 49, '81 − 32'],
              ['2³ · 3²', 72, '8 · 9'],
              ['5² + 4³', 89, '25 + 64'],
            ]
          : [
              ['2⁴ + 3²', 25, '16 + 9'],
              ['5² − 2³', 17, '25 − 8'],
              ['3³ + 2²', 31, '27 + 4'],
            ];
      const [expr, val, expand] = pickOne(pairs);
      return {
        prompt: { de: 'Potenzen zuerst, dann kombinieren:', en: 'Powers first, then combine:' },
        expression: `${expr} = ?`,
        expected: { kind: 'integer', numberValue: val },
        hint: { de: `Erst die Potenzen ausrechnen: ${expand}.`, en: `Evaluate each power first: ${expand}.` },
        expectedSeconds: 15,
      };
    },
  },

  // Grade 5: Dreisatz (Rule of Three)
  {
    id: 'g5-dreisatz',
    grade: 5,
    branch: 'measures',
    name: { de: 'Dreisatz-Pakt', en: "Merchant's Rule" },
    topic: { de: 'Jgst. 5 · Dreisatz (Schlussrechnung)', en: 'Gr. 5 · Rule of Three (Unit Rate)' },
    teacherName: { de: 'Barnaby der Geisterwirt', en: 'Barnaby the Ghostly Barkeep' },
    teacherShop: { de: 'Zur Schwarzen Katze', en: 'The Black Cat Tavern' },
    basePower: 37,
    accentColor: '#ffd25a',
    explanationCards: [
      {
        text: {
          de: 'Der Dreisatz hat immer 3 Schritte: Wenn 4 Zaubertränke 12 € kosten, wie viel kosten 7 Tränke?',
          en: 'The Rule of Three always takes 3 clean steps: if 4 potions cost 12 €, how much do 7 potions cost?',
        },
      },
      {
        text: {
          de: 'Schritt 1: Preis für 1 Stück finden (12 € : 4 = 3 €). Schritt 2: Mal 7 nehmen → 7 · 3 € = 21 €!',
          en: 'Step 1: Find the price of 1 item (12 € ÷ 4 = 3 €). Step 2: Multiply by 7 → 7 × 3 € = 21 €!',
        },
      },
    ],
    fairyCheckNote: {
      de: 'Lumia strahlt: „Immer erst auf 1 herunterrechnen, dann auf die neue Anzahl hochrechnen — das funktioniert überall!“',
      en: 'Lumia beams: "Always find the value for 1 first, then scale up to the target — it works for everything!"',
    },
    generate(intensity: IntensityLevel): MathRiddle {
      const unitPrice = intensity === -1 ? randInt(2, 4) : randInt(3, 8);
      const givenQty = randInt(3, 6);
      const targetQty = randInt(givenQty + 1, intensity === 2 ? 12 : 9);
      const givenCost = unitPrice * givenQty;
      return {
        prompt: {
          de: `${givenQty} Tränke kosten ${givenCost} €. Wie viel kosten ${targetQty} Tränke?`,
          en: `${givenQty} potions cost ${givenCost} €. How much do ${targetQty} potions cost?`,
        },
        expression: `${givenQty} → ${givenCost} €   |   ${targetQty} → ? €`,
        expected: { kind: 'integer', numberValue: unitPrice * targetQty, unit: '€' },
        hint: {
          de: `1 Trank kostet ${givenCost} : ${givenQty} = ${unitPrice} €. Dann ${targetQty} · ${unitPrice} €!`,
          en: `1 potion costs ${givenCost} ÷ ${givenQty} = ${unitPrice} €. Then ${targetQty} × ${unitPrice} €!`,
        },
        expectedSeconds: 15,
      };
    },
  },

  // Grade 6: Simplifying & Equivalent Fractions
  {
    id: 'g6-equiv-frac',
    grade: 6,
    branch: 'fractions',
    name: { de: 'Bruch-Elixier', en: 'Equivalent Vial' },
    topic: { de: 'Jgst. 6 · Brüche kürzen & erweitern', en: 'Gr. 6 · Equivalent Fractions' },
    teacherName: { de: 'Grimelda die Alchemistin', en: 'Grimelda the Hooded Alchemist' },
    teacherShop: { de: 'Trank-Apotheke', en: 'Potion Apothecary' },
    basePower: 46,
    accentColor: '#56f5a8',
    explanationCards: [
      {
        text: {
          de: 'Ein Bruch ändert seinen Wert NICHT, wenn man Zähler und Nenner durch dieselbe Zahl teilt (Kürzen) oder mit derselben Zahl malnimmt (Erweitern)!',
          en: 'A fraction keeps the exact same value if you divide (simplify) or multiply (expand) BOTH top and bottom by the same number!',
        },
        diagram: { kind: 'fraction-bars', aNum: 2, aDen: 3, bNum: 4, bDen: 6, commonDen: 6 },
      },
      {
        text: {
          de: 'Beispiel: 3/4 = ?/20. Von 4 auf 20 wurde mit 5 erweitert (4·5 = 20) → also oben auch mal 5: 3·5 = 15 → 15/20!',
          en: 'Example: 3/4 = ?/20. Bottom multiplied by 5 (4×5 = 20) → multiply top by 5 too: 3×5 = 15 → 15/20!',
        },
      },
    ],
    fairyCheckNote: {
      de: 'Lumia lächelt: „Oben und unten immer gleich behandeln — fair wie auf einer Waage!“',
      en: 'Lumia smiles: "Always do the exact same multiply or divide to top and bottom — fair like a scale!"',
    },
    generate(intensity: IntensityLevel): MathRiddle {
      if (intensity <= 0) {
        const baseN = pickOne([1, 2, 3, 4]);
        const baseD = baseN + pickOne([1, 2, 3]);
        const mult = randInt(2, intensity === -1 ? 4 : 6);
        return {
          prompt: { de: 'Erweitere den Bruch — welche Zahl fehlt oben?', en: 'Expand the fraction — what number belongs on top?' },
          expression: `${baseN}/${baseD} = ?/${baseD * mult}`,
          expected: { kind: 'integer', numberValue: baseN * mult },
          hint: { de: `Unten wurde mit ${mult} malgenommen (${baseD}·${mult} = ${baseD * mult}). Nimm oben auch mal ${mult}!`, en: `Bottom was multiplied by ${mult}. Multiply top (${baseN}) by ${mult} too!` },
          expectedSeconds: 11,
        };
      }
      const baseN = pickOne([2, 3, 4, 5]);
      const baseD = baseN + pickOne([2, 3, 4]);
      const factor = randInt(3, intensity === 2 ? 7 : 5);
      return {
        prompt: { de: 'Kürze den Bruch vollständig:', en: 'Simplify the fraction completely:' },
        expression: `${baseN * factor}/${baseD * factor} = ?`,
        expected: { kind: 'fraction', num: baseN, den: baseD },
        hint: { de: `Teile oben und unten durch ${factor}.`, en: `Divide both top and bottom by ${factor}.` },
        expectedSeconds: 14,
      };
    },
  },

  // Grade 6: Decimals
  {
    id: 'g6-decimals',
    grade: 6,
    branch: 'fractions',
    name: { de: 'Komma-Nebel', en: 'Decimal Drift' },
    topic: { de: 'Jgst. 6 · Dezimalbrüche (+, −, ·)', en: 'Gr. 6 · Decimals (+, −, ×)' },
    teacherName: { de: 'Barnaby der Geisterwirt', en: 'Barnaby the Ghostly Barkeep' },
    teacherShop: { de: 'Zur Schwarzen Katze', en: 'The Black Cat Tavern' },
    basePower: 50,
    accentColor: '#7eb6ff',
    explanationCards: [
      {
        text: {
          de: 'Dezimalzahlen sind einfach Brüche mit 10 oder 100 im Nenner: 0,5 = 5/10 = ½ und 0,25 = 25/100 = ¼!',
          en: 'Decimals are just fractions over 10 or 100: 0.5 = 5/10 = ½ and 0.25 = 25/100 = ¼!',
        },
      },
      {
        text: {
          de: 'Trick beim Malnehmen (0,6 · 0,4): Rechne erst ohne Komma (6 · 4 = 24), zähle alle Nachkommastellen (1 + 1 = 2) → 0,24!',
          en: 'Multiplying trick (0.6 × 0.4): multiply without decimals (6 × 4 = 24), count total decimal places (1 + 1 = 2) → 0.24!',
        },
      },
    ],
    fairyCheckNote: {
      de: 'Lumia jubelt: „Erst ohne Komma malnehmen, dann Nachkommastellen zusammenzählen — genial!“',
      en: 'Lumia cheers: "Multiply without dots first, then count total decimal places — so clean!"',
    },
    generate(intensity: IntensityLevel): MathRiddle {
      if (intensity === -1) {
        const a = randInt(12, 35) / 10;
        const b = randInt(11, 28) / 10;
        return {
          prompt: { de: 'Addiere die Dezimalzahlen:', en: 'Add the decimals:' },
          expression: `${a.toFixed(1).replace('.', ',')} + ${b.toFixed(1).replace('.', ',')} = ?`,
          expected: { kind: 'decimal', numberValue: Math.round((a + b) * 10) / 10 },
          hint: { de: 'Addiere Ganze und Zehntel schön getrennt (Komma unter Komma).', en: 'Add whole parts and tenths carefully.' },
          expectedSeconds: 10,
        };
      }
      const a = randInt(2, 9);
      const b = randInt(2, 9);
      if (intensity === 0) {
        return {
          prompt: { de: 'Multipliziere die Dezimalzahlen:', en: 'Multiply the decimals:' },
          expression: `0,${a} · 0,${b} = ?`,
          expected: { kind: 'decimal', numberValue: (a * b) / 100 },
          hint: { de: `${a} · ${b} = ${a * b}, und insgesamt 2 Nachkommastellen!`, en: `${a} × ${b} = ${a * b}, with 2 decimal places total!` },
          expectedSeconds: 12,
        };
      }
      const whole = randInt(2, 8);
      const frac = pickOne([
        ['1/4', 0.25],
        ['3/4', 0.75],
        ['1/2', 0.5],
        ['1/5', 0.2],
        ['2/5', 0.4],
      ] as const);
      return {
        prompt: { de: 'Schreibe als Dezimalzahl:', en: 'Write as a decimal:' },
        expression: `${whole} + ${frac[0]} = ?`,
        expected: { kind: 'decimal', numberValue: whole + frac[1] },
        hint: { de: `${frac[0]} ist ${String(frac[1]).replace('.', ',')}.`, en: `${frac[0]} equals ${frac[1]}.` },
        expectedSeconds: 12,
      };
    },
  },

  // Grade 6: Box Volume
  {
    id: 'g6-volume',
    grade: 6,
    branch: 'geometry',
    name: { de: 'Laderaum', en: 'Cargo Hold' },
    topic: { de: 'Jgst. 6 · Volumen von Quadern', en: 'Gr. 6 · Volume of Rectangular Prisms' },
    teacherName: { de: 'Käpt’n Seepocke', en: 'Capt. Barnacle' },
    teacherShop: { de: 'Hafen-Fischhändler', en: 'Harbor Fishmonger' },
    basePower: 52,
    accentColor: '#ff8b4d',
    explanationCards: [
      {
        text: {
          de: 'Das Volumen V eines Quaders zählt, wie viele 1×1×1-Würfel hineinpassen: Grundfläche (Länge · Breite) mal Höhe → V = a · b · c!',
          en: 'Volume V of a box counts how many 1×1×1 unit cubes fit inside: base area (length × width) times height → V = l × w × h!',
        },
      },
      {
        text: {
          de: 'Beispiel: Eine Kiste mit 4 m · 3 m · 2 m hat V = 4 · 3 · 2 = 24 m³!',
          en: 'Example: A crate measuring 4 m × 3 m × 2 m has V = 4 × 3 × 2 = 24 m³!',
        },
      },
    ],
    fairyCheckNote: {
      de: 'Lumia nickt: „Länge · Breite ergibt eine Schicht — mal Höhe ergibt den ganzen Stapel!“',
      en: 'Lumia nods: "Length × width gives one layer — times height gives the whole stack!"',
    },
    generate(intensity: IntensityLevel): MathRiddle {
      const a = randInt(2, intensity === -1 ? 4 : 7);
      const b = randInt(2, intensity === -1 ? 4 : 6);
      const c = randInt(2, intensity === 2 ? 6 : 4);
      if (intensity === 2) {
        const vol = a * b * c;
        return {
          prompt: { de: `Eine Kiste hat Volumen ${vol} m³, Länge ${a} m, Breite ${b} m. Wie hoch ist sie?`, en: `A crate has Volume ${vol} m³, length ${a} m, width ${b} m. What is its height?` },
          expression: `${a} · ${b} · ? = ${vol} m³`,
          expected: { kind: 'integer', numberValue: c, unit: 'm' },
          hint: { de: `Grundfläche ist ${a} · ${b} = ${a * b}. Teile ${vol} : ${a * b}.`, en: `Base area is ${a} × ${b} = ${a * b}. Divide ${vol} ÷ ${a * b}.` },
          expectedSeconds: 15,
        };
      }
      return {
        prompt: { de: 'Berechne das Volumen V des Quaders:', en: 'Calculate the volume V of the box:' },
        expression: `V = ${a} m · ${b} m · ${c} m = ?`,
        expected: { kind: 'integer', numberValue: a * b * c, unit: 'm³' },
        hint: { de: `Rechne erst ${a} · ${b} = ${a * b}, dann mal ${c}.`, en: `First ${a} × ${b} = ${a * b}, then multiply by ${c}.` },
        expectedSeconds: 12,
      };
    },
  },
];
