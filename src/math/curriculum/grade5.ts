import type { IntensityLevel, SpellDef } from '../types';
import { pickOne, randInt, TEACHERS } from './helpers';

export const GRADE5_SPELLS: readonly SpellDef[] = [
  {
    id: 'g5-integers',
    grade: 5,
    branch: 'logic',
    lehrplanRef: 'M5 LB 1.2',
    lehrplanSecondaryRefs: ['M5 LB 1.1'],
    requires: ['g2-add-100'],
    trains: ['g1-bridge-10', 'g1-sub-10'],
    name: { de: 'Frost unter Null', en: 'Frost Below Zero' },
    topic: { de: 'Kl. 5 · Ganze Zahlen (+ / − unter Null)', en: 'Gr. 5 · Negative Integers (+ / −)' },
    teacherName: TEACHERS.mortimer.name,
    teacherShop: TEACHERS.mortimer.shop,
    basePower: 32,
    accentColor: '#7eb6ff',
    explanationCards: [
      {
        text: {
          de: 'Stell dir ein Thermometer oder einen Aufzug mit Keller-Stockwerken vor! −5 °C liegt 5 Schritte unter 0. Wenn es 8 Grad wärmer wird (+8), kletterst du erst 5 Schritte bis 0 und dann 3 weiter → +3 °C!',
          en: 'Picture a thermometer or elevator with basement floors! −5 °C is 5 steps below 0. Warming up by +8 climbs 5 steps to 0, then 3 more → +3 °C!',
        },
        diagram: { kind: 'number-line', min: -8, max: 6, start: -5, jump: 8 },
      },
      {
        text: {
          de: 'Doppel-Minus-Geheimnis: Minus einer negativen Zahl ist PLUS! Eine Kälte (−4) wegnehmen macht es wärmer: 3 − (−4) = 3 + 4 = 7!',
          en: 'Double-minus secret: subtracting a negative is PLUS! Removing −4 cold makes it warmer: 3 − (−4) = 3 + 4 = 7!',
        },
      },
    ],
    fairyCheckNote: {
      de: 'Lumia bibbert: „Auf der Zahlengeraden: Plus geht nach rechts, Minus nach links — und −(−) wird zu +!“',
      en: 'Lumia shivers: “On the number line: plus goes right, minus goes left — and −(−) turns into +!”',
    },
    lumiaMistake: {
      wrongAttempt: {
        de: 'Lumia sagt: „Bei −7 + 5 gehe ich von 7 plus 5 gleich −12!“ Hilf ihr mit dem Thermometer!',
        en: 'Lumia says: “For −7 + 5 I do 7 + 5 so −12!” Help her with the thermometer!',
      },
      expression: '−7 + 5 = ?',
      expected: { kind: 'integer', numberValue: -2, allowNegative: true },
      hint: {
        de: 'Starte bei −7 und gehe 5 Schritte nach RECHTS (wärmer Richtung 0): −6, −5, −4, −3, −2!',
        en: 'Start at −7 and step 5 to the RIGHT (warmer toward 0): −6, −5, −4, −3, −2!',
      },
    },
    generate(intensity: IntensityLevel) {
      if (intensity === -1) {
        const a = -randInt(2, 7);
        const b = randInt(2, 9);
        return {
          prompt: { de: 'Bewege dich auf der Zahlengeraden nach rechts!', en: 'Move right along the number line!' },
          expression: `${a} + ${b} = ?`,
          expected: { kind: 'integer', numberValue: a + b, allowNegative: true },
          hint: {
            de: `Starte bei ${a} und gehe ${b} Schritte nach rechts (Richtung Plus).`,
            en: `Start at ${a} and step ${b} units to the right.`,
          },
          diagram: { kind: 'number-line', min: -10, max: 8, start: a, jump: b },
          expectedSeconds: 13,
        };
      }
      if (intensity === 0) {
        const a = randInt(-9, 4);
        const b = randInt(4, 12);
        return {
          prompt: { de: 'Berechne mit ganzen Zahlen!', en: 'Compute with integers!' },
          expression: `${a} − ${b} = ?`,
          expected: { kind: 'integer', numberValue: a - b, allowNegative: true },
          hint: {
            de: `Starte bei ${a} und gehe ${b} Schritte nach links (ins Minus).`,
            en: `Start at ${a} and step ${b} units to the left.`,
          },
          expectedSeconds: 14,
        };
      }
      const a = randInt(-14, 12);
      const b = -randInt(3, intensity === 2 ? 18 : 10);
      const isSub = intensity === 2 || Math.random() < 0.65;
      const ans = isSub ? a - b : a + b;
      return {
        prompt: { de: 'Achte auf das doppelte Vorzeichen!', en: 'Watch the double sign carefully!' },
        expression: isSub ? `${a} − (${b}) = ?` : `${a} + (${b}) = ?`,
        expected: { kind: 'integer', numberValue: ans, allowNegative: true },
        hint: isSub
          ? { de: `− (${b}) wird zu + ${Math.abs(b)}!`, en: `− (${b}) becomes + ${Math.abs(b)}!` }
          : { de: `+ (${b}) ist dasselbe wie − ${Math.abs(b)}!`, en: `+ (${b}) is the same as − ${Math.abs(b)}!` },
        expectedSeconds: 16,
      };
    },
  },
  {
    id: 'g5-int-mult-div',
    grade: 5,
    branch: 'logic',
    lehrplanRef: 'M5 LB 3.1',
    requires: ['g5-integers', 'g2-mult'],
    trains: ['g2-mult'],
    name: { de: 'Vorzeichen-Blitz', en: 'Sign-Flip Bolt' },
    topic: { de: 'Kl. 5 · Ganze Zahlen multiplizieren & dividieren', en: 'Gr. 5 · Multiply & Divide Integers' },
    teacherName: TEACHERS.mortimer.name,
    teacherShop: TEACHERS.mortimer.shop,
    basePower: 35,
    accentColor: '#c578ff',
    explanationCards: [
      {
        text: {
          de: 'Vorzeichen-Regel beim Malnehmen & Teilen: Gleiche Vorzeichen ergeben PLUS! (+ · + = +) und (− · − = +). Beispiel: (−3) · (−4) = +12!',
          en: 'Sign rule for multiplying & dividing: SAME signs give PLUS! (+ × + = +) and (− × − = +). Example: (−3) × (−4) = +12!',
        },
      },
      {
        text: {
          de: 'Verschiedene Vorzeichen ergeben MINUS! (+ · − = −) und (− · + = −). Beispiel: (−24) : 6 = −4!',
          en: 'DIFFERENT signs give MINUS! (+ × − = −) and (− × + = −). Example: (−24) ÷ 6 = −4!',
        },
      },
    ],
    fairyCheckNote: {
      de: 'Lumia reimt: „Gleich macht Plus, verschieden macht Minus — bei Mal UND bei Geteilt!“',
      en: 'Lumia rhymes: “Same signs make Plus, different signs make Minus — for multiply AND divide!”',
    },
    lumiaMistake: {
      wrongAttempt: {
        de: 'Lumia rechnet: „(−4) · (−5) = −20, weil ja zweimal Minus da steht!“ Korrigiere Lumia!',
        en: 'Lumia calculates: “(−4) × (−5) = −20 because there are two minuses!” Help her!',
      },
      expression: '(−4) · (−5) = ?',
      expected: { kind: 'integer', numberValue: 20, allowNegative: true },
      hint: {
        de: 'Minus mal Minus ergibt PLUS! 4 · 5 = +20.',
        en: 'Negative times negative is POSITIVE! 4 × 5 = +20.',
      },
    },
    generate(intensity: IntensityLevel) {
      if (intensity === -1) {
        const a = -randInt(2, 6);
        const b = randInt(2, 6);
        return {
          prompt: { de: 'Berechne mit Vorzeichen-Regel!', en: 'Compute using the sign rule!' },
          expression: `(${a}) · ${b} = ?`,
          expected: { kind: 'integer', numberValue: a * b, allowNegative: true },
          hint: { de: 'Minus mal Plus ergibt Minus!', en: 'Negative times positive gives negative!' },
          expectedSeconds: 12,
        };
      }
      if (intensity === 0) {
        const a = -randInt(2, 8);
        const b = -randInt(2, 8);
        return {
          prompt: { de: 'Gleiche Vorzeichen: Minus mal Minus!', en: 'Same signs: negative times negative!' },
          expression: `(${a}) · (${b}) = ?`,
          expected: { kind: 'integer', numberValue: a * b, allowNegative: true },
          hint: { de: 'Minus mal Minus wird PLUS!', en: 'Negative times negative becomes POSITIVE!' },
          expectedSeconds: 13,
        };
      }
      const d = pickOne([-6, -5, -4, -3, 4, 5, 6]);
      const q = pickOne([-9, -8, -7, -6, -4, 4, 6, 7, 8]);
      const dividend = d * q;
      return {
        prompt: { de: 'Dividiere die ganzen Zahlen!', en: 'Divide the signed integers!' },
        expression: `(${dividend}) : (${d}) = ?`,
        expected: { kind: 'integer', numberValue: q, allowNegative: true },
        hint: {
          de: `Erst Zahlen teilen (${Math.abs(dividend)} : ${Math.abs(d)} = ${Math.abs(q)}), dann Vorzeichen prüfen!`,
          en: `First divide magnitudes (${Math.abs(dividend)} ÷ ${Math.abs(d)} = ${Math.abs(q)}), then check signs!`,
        },
        expectedSeconds: 15,
      };
    },
  },
  {
    id: 'g5-brackets',
    grade: 5,
    branch: 'logic',
    lehrplanRef: 'M5 LB 3.2',
    requires: ['g2-mult', 'g2-add-100'],
    trains: ['g2-mult', 'g2-add-100'],
    name: { de: 'Klammer-Krone', en: 'Bracket Crown' },
    topic: { de: 'Kl. 5 · Punkt-vor-Strich & Klammern', en: 'Gr. 5 · Order of Operations & Brackets' },
    teacherName: TEACHERS.griselda.name,
    teacherShop: TEACHERS.griselda.shop,
    basePower: 36,
    accentColor: '#ff9f43',
    explanationCards: [
      {
        text: {
          de: 'Die magische Reihenfolge-Regel (KlaPoPuStri): 1) KLAMMERN immer zuerst! 2) PUNKTRECHNUNG (· und :) vor 3) STRICHRECHNUNG (+ und −)!',
          en: 'The golden priority rule: 1) PARENTHESES first! 2) MULTIPLY & DIVIDE before 3) ADD & SUBTRACT!',
        },
      },
      {
        text: {
          de: 'Vergleiche: 3 + 4 · 5 = 3 + 20 = 23. Aber mit Klammern: (3 + 4) · 5 = 7 · 5 = 35! Klammern sind der Chef!',
          en: 'Compare: 3 + 4 × 5 = 3 + 20 = 23. With parentheses: (3 + 4) × 5 = 7 × 5 = 35! Brackets are the boss!',
        },
      },
    ],
    fairyCheckNote: {
      de: 'Lumia singt: „Klammern zuerst, dann Punkt vor Strich — so verzaubert man jeden Term!“',
      en: 'Lumia sings: “Brackets first, then multiply before add — that unlocks every expression!”',
    },
    lumiaMistake: {
      wrongAttempt: {
        de: 'Lumia tippt: „3 + 4 · 5 = 7 · 5 = 35!“ Hast du den Fehler entdeckt?',
        en: 'Lumia tries: “3 + 4 × 5 = 7 × 5 = 35!” Can you catch her mistake?',
      },
      expression: '3 + 4 · 5 = ?',
      expected: { kind: 'integer', numberValue: 23 },
      hint: {
        de: 'Punkt vor Strich! Erst 4 · 5 = 20, dann 3 + 20!',
        en: 'Multiply before add! First 4 × 5 = 20, then 3 + 20!',
      },
    },
    generate(intensity: IntensityLevel) {
      if (intensity === -1) {
        const a = randInt(2, 8);
        const b = randInt(2, 5);
        const c = randInt(2, 6);
        return {
          prompt: { de: 'Denk an Punkt vor Strich!', en: 'Remember: multiply before adding!' },
          expression: `${a} + ${b} · ${c} = ?`,
          expected: { kind: 'integer', numberValue: a + b * c },
          hint: {
            de: `Rechne zuerst ${b} · ${c} = ${b * c}, und addiere dann ${a}.`,
            en: `First compute ${b} × ${c} = ${b * c}, then add ${a}.`,
          },
          expectedSeconds: 12,
        };
      }
      if (intensity === 0) {
        const a = randInt(2, 7);
        const b = randInt(2, 6);
        const c = randInt(2, 6);
        return {
          prompt: { de: 'Klammern immer zuerst ausrechnen!', en: 'Always compute inside the brackets first!' },
          expression: `(${a} + ${b}) · ${c} = ?`,
          expected: { kind: 'integer', numberValue: (a + b) * c },
          hint: {
            de: `Erst die Klammer: ${a} + ${b} = ${a + b}, dann mal ${c}.`,
            en: `First the brackets: ${a} + ${b} = ${a + b}, then multiply by ${c}.`,
          },
          expectedSeconds: 13,
        };
      }
      if (intensity === 1) {
        const a = randInt(2, 6);
        const b = randInt(2, 6);
        const c = randInt(3, 7);
        const d = randInt(2, 9);
        return {
          prompt: { de: 'Klammer zuerst, dann Punkt, dann Strich!', en: 'Brackets, then multiply, then subtract!' },
          expression: `${c} · (${a} + ${b}) − ${d} = ?`,
          expected: { kind: 'integer', numberValue: c * (a + b) - d },
          hint: {
            de: `Klammer = ${a + b}. Mal ${c} = ${c * (a + b)}. Dann − ${d}.`,
            en: `Bracket = ${a + b}. Times ${c} = ${c * (a + b)}. Then − ${d}.`,
          },
          expectedSeconds: 16,
        };
      }
      const a = randInt(4, 12);
      const b = randInt(2, 5);
      const c = randInt(2, 4);
      const d = randInt(2, 6);
      const ans = a + b * (c + d);
      return {
        prompt: { de: 'Meister-Term: Klammer → Punkt → Strich!', en: 'Master expression: Brackets → Multiply → Add!' },
        expression: `${a} + ${b} · (${c} + ${d}) = ?`,
        expected: { kind: 'integer', numberValue: ans },
        hint: {
          de: `Erst (${c} + ${d}) = ${c + d}, dann · ${b} = ${b * (c + d)}, dann + ${a}.`,
          en: `First (${c} + ${d}) = ${c + d}, then × ${b} = ${b * (c + d)}, then + ${a}.`,
        },
        expectedSeconds: 18,
      };
    },
  },
  {
    id: 'g5-powers',
    grade: 5,
    branch: 'logic',
    lehrplanRef: 'M5 LB 3.1',
    requires: ['g2-mult'],
    trains: ['g2-mult'],
    name: { de: 'Potenz-Turm', en: 'Power Tower' },
    topic: { de: 'Kl. 5 · Potenzen & Quadratzahlen', en: 'Gr. 5 · Powers & Squares' },
    teacherName: TEACHERS.griselda.name,
    teacherShop: TEACHERS.griselda.shop,
    basePower: 34,
    accentColor: '#c578ff',
    explanationCards: [
      {
        text: {
          de: 'Eine Potenz ist wiederholtes MALNEHMEN! 2³ bedeutet 2 · 2 · 2 = 8 (NICHT 2 · 3!). Die kleine Hochzahl zählt, wie oft die Basis malgenommen wird.',
          en: 'A power is repeated MULTIPLICATION! 2³ means 2 × 2 × 2 = 8 (NOT 2 × 3!). The tiny exponent counts how many times to multiply.',
        },
      },
      {
        text: {
          de: 'Quadratzahlen lohnen sich auswendig: 5² = 25, 7² = 49, 9² = 81, 10² = 100, 12² = 144!',
          en: 'Square numbers are super handy: 5² = 25, 7² = 49, 9² = 81, 10² = 100, 12² = 144!',
        },
      },
    ],
    fairyCheckNote: {
      de: 'Lumia merkt sich: „2³ ist 2 · 2 · 2 = 8 — Hochzahl heißt oft malnehmen!“',
      en: 'Lumia memorizes: “2³ is 2 × 2 × 2 = 8 — exponent means multiply again and again!”',
    },
    lumiaMistake: {
      wrongAttempt: {
        de: 'Lumia rechnet: „2³ ist doch 2 · 3 = 6, oder?“ Zeig Lumia den Unterschied!',
        en: 'Lumia thinks: “2³ is just 2 × 3 = 6, right?” Show Lumia the difference!',
      },
      expression: '2³ = ?',
      expected: { kind: 'integer', numberValue: 8 },
      hint: {
        de: '2³ bedeutet 2 · 2 · 2 (drei Zweien malnehmen)!',
        en: '2³ means 2 × 2 × 2 (three 2s multiplied together)!',
      },
    },
    generate(intensity: IntensityLevel) {
      const sup = (e: number) => (e === 2 ? '²' : e === 3 ? '³' : '⁴');
      if (intensity === -1) {
        const b = randInt(2, 7);
        return {
          prompt: { de: 'Berechne die Quadratzahl!', en: 'Compute the square number!' },
          expression: `${b}² = ?`,
          expected: { kind: 'integer', numberValue: b * b },
          hint: { de: `${b}² = ${b} · ${b}.`, en: `${b}² = ${b} × ${b}.` },
          expectedSeconds: 10,
        };
      }
      if (intensity === 0) {
        const pairs: [number, number][] = [
          [2, 3],
          [3, 3],
          [4, 2],
          [5, 2],
          [8, 2],
          [9, 2],
          [10, 3],
        ];
        const [b, e] = pickOne(pairs);
        return {
          prompt: { de: 'Berechne die Potenz!', en: 'Evaluate the power!' },
          expression: `${b}${sup(e)} = ?`,
          expected: { kind: 'integer', numberValue: Math.pow(b, e) },
          hint: {
            de: `Nimm ${b} genau ${e}-mal mit sich selbst mal.`,
            en: `Multiply ${b} by itself ${e} times.`,
          },
          expectedSeconds: 12,
        };
      }
      const pairs: [number, number][] =
        intensity === 1
          ? [
              [2, 4],
              [3, 3],
              [4, 3],
              [11, 2],
              [12, 2],
            ]
          : [
              [2, 4],
              [5, 3],
              [3, 4],
              [13, 2],
              [15, 2],
            ];
      const [b, e] = pickOne(pairs);
      const add = intensity === 2 ? randInt(3, 12) : 0;
      return {
        prompt: { de: 'Potenzen zuerst ausrechnen!', en: 'Compute powers first!' },
        expression: add ? `${b}${sup(e)} + ${add} = ?` : `${b}${sup(e)} = ?`,
        expected: { kind: 'integer', numberValue: Math.pow(b, e) + add },
        hint: {
          de: `${b}${sup(e)} = ${Math.pow(b, e)}${add ? `, dann + ${add}` : ''}.`,
          en: `${b}${sup(e)} = ${Math.pow(b, e)}${add ? `, then + ${add}` : ''}.`,
        },
        expectedSeconds: 15,
      };
    },
  },
  {
    id: 'g5-primes-counting',
    grade: 5,
    branch: 'logic',
    lehrplanRef: 'M5 LB 3.1',
    requires: ['g4-divisibility', 'g2-mult'],
    name: { de: 'Primzahl-Schloss', en: 'Prime & Combo Lock' },
    topic: { de: 'Kl. 5 · Primzahlen & Zählprinzip', en: 'Gr. 5 · Prime Factors & Counting Principle' },
    teacherName: TEACHERS.bramble.name,
    teacherShop: TEACHERS.bramble.shop,
    basePower: 36,
    accentColor: '#62ffd0',
    explanationCards: [
      {
        text: {
          de: 'Primzahlen sind die Bausteine aller Zahlen — sie sind nur durch 1 und sich selbst teilbar: 2, 3, 5, 7, 11, 13, 17, 19, 23! Jede Zahl lässt sich eindeutig zerlegen, z.B. 12 = 2 · 2 · 3.',
          en: 'Prime numbers are the atoms of math — divisible only by 1 and themselves: 2, 3, 5, 7, 11, 13, 17, 19, 23! Every number breaks into primes, e.g. 12 = 2 × 2 × 3.',
        },
      },
      {
        text: {
          de: 'Das Zählprinzip: Hast du 3 Hüte und 4 Schals, gibt es 3 · 4 = 12 verschiedene Outfits! Bei mehreren Stufen einfach multiplizieren.',
          en: 'The Counting Principle: if you have 3 hats and 4 scarves, there are 3 × 4 = 12 different outfits! Multiply the choices at each stage.',
        },
      },
    ],
    fairyCheckNote: {
      de: 'Lumia probiert Hüte an: „3 Hüte mal 4 Umhänge = 12 Kombinationen — viel schneller als alle aufzuschreiben!“',
      en: 'Lumia tries on hats: “3 hats times 4 cloaks = 12 combos — way faster than listing them all!”',
    },
    generate(intensity: IntensityLevel) {
      if (intensity <= 0) {
        const a = randInt(2, intensity === -1 ? 4 : 6);
        const b = randInt(2, intensity === -1 ? 5 : 7);
        return {
          prompt: {
            de: `Zählprinzip: Pip hat ${a} Zauberhüte und ${b} Halsbänder. Wie viele verschiedene Kombinationen gibt es?`,
            en: `Counting Principle: Pip has ${a} magic hats and ${b} collars. How many different outfits are possible?`,
          },
          expression: `${a} · ${b} = ?`,
          expected: { kind: 'integer', numberValue: a * b },
          hint: {
            de: `Zu jedem der ${a} Hüte passen alle ${b} Halsbänder → ${a} · ${b}!`,
            en: `Each of the ${a} hats pairs with all ${b} collars → ${a} × ${b}!`,
          },
          expectedSeconds: 12,
        };
      }
      if (intensity === 1) {
        const a = randInt(2, 4);
        const b = randInt(2, 5);
        const c = randInt(2, 4);
        return {
          prompt: {
            de: `Ein Zauberschloss hat 3 Räder mit ${a}, ${b} und ${c} Symbolen. Wie viele Codes gibt es insgesamt?`,
            en: `A magic lock has 3 dials with ${a}, ${b}, and ${c} symbols. How many total codes exist?`,
          },
          expression: `${a} · ${b} · ${c} = ?`,
          expected: { kind: 'integer', numberValue: a * b * c },
          hint: {
            de: `Multipliziere alle Stufen: (${a} · ${b}) · ${c}!`,
            en: `Multiply every stage: (${a} × ${b}) × ${c}!`,
          },
          expectedSeconds: 15,
        };
      }
      // Missing prime factor in prime factorization!
      const p1 = pickOne([2, 3]);
      const p2 = pickOne([2, 3, 5]);
      const p3 = pickOne([3, 5, 7, 11]);
      const total = p1 * p2 * p3;
      return {
        prompt: {
          de: 'Finde den fehlenden Primfaktor!',
          en: 'Find the missing prime factor!',
        },
        expression: `${total} = ${p1} · ${p2} · ?`,
        expected: { kind: 'integer', numberValue: p3 },
        hint: {
          de: `${p1} · ${p2} = ${p1 * p2}. Teile ${total} : ${p1 * p2}!`,
          en: `${p1} × ${p2} = ${p1 * p2}. Divide ${total} ÷ ${p1 * p2}!`,
        },
        expectedSeconds: 16,
      };
    },
  },
  {
    id: 'g5-dreisatz',
    grade: 5,
    branch: 'measures',
    lehrplanRef: 'M5 LB 4',
    requires: ['g2-div-rem', 'g2-mult'],
    name: { de: 'Dreisatz-Waage', en: 'Unit-Rate Scale' },
    topic: { de: 'Kl. 5 · Schlussrechnung (Dreisatz)', en: 'Gr. 5 · Proportions (Unit Rate)' },
    teacherName: TEACHERS.barnabas.name,
    teacherShop: TEACHERS.barnabas.shop,
    basePower: 38,
    accentColor: '#ffd25a',
    explanationCards: [
      {
        text: {
          de: 'Dreisatz in 2 logischen Schritten: Wenn 3 Tränke 12 Goldstücke kosten — was kosten 5 Tränke? Schritt 1: Erst Preis für 1 Trank ausrechnen (12 : 3 = 4)!',
          en: 'Unit-rate in 2 logical steps: if 3 potions cost 12 gold, how much are 5 potions? Step 1: find 1 potion first (12 ÷ 3 = 4)!',
        },
      },
      {
        text: {
          de: 'Schritt 2: Mal die neue Anzahl! 5 Tränke kosten 5 · 4 = 20 Goldstücke. Über die 1 geht jeder Dreisatz!',
          en: 'Step 2: multiply by the target amount! 5 potions cost 5 × 4 = 20 gold. Going through 1 solves every proportion!',
        },
      },
    ],
    fairyCheckNote: {
      de: 'Lumia klatscht: „Erst durch die alte Menge teilen (= für 1), dann mal die neue Menge!“',
      en: 'Lumia claps: “First divide to find 1 unit, then multiply by the new amount!”',
    },
    generate(intensity: IntensityLevel) {
      const unitPrice = intensity === -1 ? randInt(2, 5) : intensity === 0 ? randInt(3, 8) : randInt(4, 12);
      const fromQty = intensity === -1 ? pickOne([2, 3]) : randInt(3, 6);
      let toQty = randInt(2, intensity === 2 ? 12 : 8);
      if (toQty === fromQty) toQty += 2;
      const fromTotal = unitPrice * fromQty;
      const toTotal = unitPrice * toQty;
      return {
        prompt: {
          de: `${fromQty} Laternen kosten ${fromTotal} €. Was kosten ${toQty} Laternen?`,
          en: `${fromQty} lanterns cost ${fromTotal} €. How much do ${toQty} lanterns cost?`,
        },
        expression: `${fromQty} → ${fromTotal} €   |   ${toQty} → ? €`,
        expected: { kind: 'integer', numberValue: toTotal, unit: '€' },
        hint: {
          de: `Erst für 1 Laterne: ${fromTotal} : ${fromQty} = ${unitPrice} €. Dann · ${toQty}!`,
          en: `First find 1 lantern: ${fromTotal} ÷ ${fromQty} = ${unitPrice} €. Then × ${toQty}!`,
        },
        expectedSeconds: 18,
      };
    },
  },
  {
    id: 'g5-coords-geom',
    grade: 5,
    branch: 'geometry',
    lehrplanRef: 'M5 LB 2',
    lehrplanSecondaryRefs: ['M5 LB 4'],
    requires: ['g5-integers', 'g4-area-perim'],
    name: { de: 'Sternen-Koordinaten', en: 'Star Coordinates' },
    topic: { de: 'Kl. 5 · Koordinatensystem & Quader-Oberfläche', en: 'Gr. 5 · 4-Quadrant Coords & Surface Area' },
    teacherName: TEACHERS.silas.name,
    teacherShop: TEACHERS.silas.shop,
    basePower: 38,
    accentColor: '#56f5a8',
    explanationCards: [
      {
        text: {
          de: 'Im Koordinatensystem heißt ein Punkt P(x | y): Erst x nach rechts/links, dann y nach oben/unten! Der Abstand auf einer waagrechten Linie von (−3 | 2) bis (5 | 2) ist 5 − (−3) = 8.',
          en: 'In a coordinate grid, P(x | y) moves x left/right first, then y up/down! The horizontal distance from (−3 | 2) to (5 | 2) is 5 − (−3) = 8.',
        },
      },
      {
        text: {
          de: 'Oberflächeninhalt eines Würfels: Ein Würfel hat 6 gleich große Quadrat-Flächen! Bei Kante a ist O = 6 · a². Bei a = 3 cm → O = 6 · 9 = 54 cm².',
          en: 'Surface area of a cube: a cube has 6 identical square faces! For edge a, S = 6 × a². If a = 3 cm → S = 6 × 9 = 54 cm².',
        },
      },
    ],
    fairyCheckNote: {
      de: 'Lumia merkt sich: „Bei P(x | y) erst ins Erdgeschoss (x), dann mit dem Lift hoch oder runter (y)!“',
      en: 'Lumia notes: “For P(x | y), walk along the hall (x) first, then ride the elevator (y)!”',
    },
    generate(intensity: IntensityLevel) {
      if (intensity <= 0) {
        const x1 = intensity === -1 ? randInt(1, 5) : -randInt(2, 6);
        const x2 = randInt(2, 8);
        const y = randInt(-3, 5);
        return {
          prompt: {
            de: `Wie lang ist die waagrechte Strecke von A(${x1} | ${y}) bis B(${x2} | ${y})?`,
            en: `What is the horizontal distance from A(${x1} | ${y}) to B(${x2} | ${y})?`,
          },
          expression: `|AB| = ?`,
          expected: { kind: 'integer', numberValue: Math.abs(x2 - x1) },
          hint: {
            de: `Rechne x₂ − x₁ = ${x2} − (${x1})!`,
            en: `Calculate x₂ − x₁ = ${x2} − (${x1})!`,
          },
          expectedSeconds: 14,
        };
      }
      if (intensity === 1) {
        const a = randInt(2, 6);
        return {
          prompt: {
            de: `Berechne den Oberflächeninhalt eines Würfels mit Kante a = ${a} cm!`,
            en: `Find the total surface area of a cube with edge a = ${a} cm!`,
          },
          expression: `O = 6 · ${a}² = ? cm²`,
          expected: { kind: 'integer', numberValue: 6 * a * a, unit: 'cm²' },
          hint: {
            de: `Eine Seite ist ${a} · ${a} = ${a * a} cm². Mal 6 Seiten!`,
            en: `One face is ${a} × ${a} = ${a * a} cm². Multiply by 6 faces!`,
          },
          expectedSeconds: 15,
        };
      }
      // Cuboid surface area: O = 2(ab + ac + bc)
      const a = randInt(2, 5);
      const b = randInt(2, 5);
      const c = randInt(2, 4);
      const surf = 2 * (a * b + a * c + b * c);
      return {
        prompt: {
          de: `Oberflächeninhalt eines Quaders (${a} cm × ${b} cm × ${c} cm)!`,
          en: `Total surface area of a cuboid (${a} cm × ${b} cm × ${c} cm)!`,
        },
        expression: `O = 2·(${a}·${b} + ${a}·${c} + ${b}·${c}) = ?`,
        expected: { kind: 'integer', numberValue: surf, unit: 'cm²' },
        hint: {
          de: `Add the 3 face pairs: ${a * b} + ${a * c} + ${b * c} = ${a * b + a * c + b * c}, und dann mal 2!`,
          en: `Add the 3 face pairs: ${a * b} + ${a * c} + ${b * c} = ${a * b + a * c + b * c}, then times 2!`,
        },
        expectedSeconds: 20,
      };
    },
  },
  {
    id: 'g5-written-div-multi',
    grade: 5,
    branch: 'arithmetic',
    lehrplanRef: 'M5 LB 3.1',
    requires: ['g4-big-div', 'g4-written-mult'],
    trains: ['g4-big-div', 'g4-written-mult', 'g3-written-sub'],
    name: { de: 'Meister-Divisions-Treppe', en: 'Multi-Digit Long Division' },
    topic: {
      de: 'Kl. 5 · Schriftliches Dividieren (2- & 3-stellige Teiler, auch mit Rest)',
      en: 'Gr. 5 · Long Division (2- & 3-Digit Divisors & Remainders)',
    },
    teacherName: TEACHERS.vander.name,
    teacherShop: TEACHERS.vander.shop,
    basePower: 33,
    accentColor: '#38bdf8',
    explanationCards: [
      {
        text: {
          de: 'In der 5. Klasse (Gymnasium, M5 LB 3) teilst du auch durch 2- und 3-stellige Teiler (z.B. 756 : 21 oder 1345 : 251)! Der Trick ist Überschlagen: Wie oft passt ~250 in ~1300? Ungefähr 5-mal!',
          en: 'In Grade 5 (LehrplanPLUS M5 LB 3), you divide by 2- and 3-digit divisors too (like 756 ÷ 21 or 1345 ÷ 251)! Estimate first: how many ~250s fit in ~1300? About 5!',
        },
      },
      {
        text: {
          de: 'Danach genau wie bei einstelligen Teilern: Rückrechnen (5 · 251 = 1255), abziehen (1345 − 1255 = 90) — bleibt am Ende eine Zahl kleiner als der Teiler übrig, ist das dein Rest (5 Rest 90)!',
          en: 'Then use the exact same staircase: multiply back (5 × 251 = 1255), subtract (1345 − 1255 = 90) — whatever is left smaller than the divisor is your remainder (5 R 90)!',
        },
      },
    ],
    fairyCheckNote: {
      de: 'Lumia staunt: „Mit schlauem Überschlagen knackst du sogar dreistellige Teiler auf der Divisionstreppe!“',
      en: 'Lumia marvels: “With smart estimation, you can conquer even 3-digit divisors on the division staircase!”',
    },
    generate(intensity: IntensityLevel) {
      // Strict monotonic Grade 5 M5 LB 3 ladder:
      // -1: Friendly 2-digit divisors (12, 15, 20, 25), exact 2-digit quotient
      //  0: General 2-digit divisors (13..34), exact 2-digit quotient
      // +1: General 2-digit divisors (14..45) WITH remainder
      // +2: 3-digit divisors (112..295) WITH remainder (e.g. 1345 : 251 = 5 R 90!)
      if (intensity === -1) {
        const d = pickOne([12, 15, 20, 25]);
        const q = randInt(12, 34);
        const dividend = d * q;
        return {
          prompt: { de: 'Dividiere schriftlich durch einen zweistelligen Teiler!', en: 'Solve step-by-step with a 2-digit divisor!' },
          expression: `${dividend} : ${d} = ?`,
          expected: {
            kind: 'written-div',
            writtenDivSpec: { dividend, divisor: d, quotient: q, remainder: 0 },
          },
          hint: {
            de: `Schätze ab, wie oft ${d} hineinpasst, rechne zurück und ziehe ab!`,
            en: `Estimate how many ${d}s fit, multiply back, and subtract!`,
          },
          expectedSeconds: 38,
        };
      }
      if (intensity === 0) {
        const d = randInt(13, 34);
        const q = randInt(14, 48);
        const dividend = d * q;
        return {
          prompt: { de: 'Schriftliche Division mit zweistelligem Teiler!', en: 'Written long division with a 2-digit divisor!' },
          expression: `${dividend} : ${d} = ?`,
          expected: {
            kind: 'written-div',
            writtenDivSpec: { dividend, divisor: d, quotient: q, remainder: 0 },
          },
          hint: {
            de: `Runde ${d} im Kopf zum Schätzen, rechne dann exakt mit · ${d} zurück!`,
            en: `Round ${d} mentally to estimate, then multiply back exactly by ${d}!`,
          },
          expectedSeconds: 45,
        };
      }
      if (intensity === 1) {
        const d = randInt(14, 45);
        const q = randInt(12, 38);
        const rem = randInt(2, d - 1);
        const dividend = d * q + rem;
        return {
          prompt: { de: 'Schriftliche Division mit zweistelligem Teiler & Rest!', en: 'Written long division with 2-digit divisor & remainder!' },
          expression: `${dividend} : ${d} = ?`,
          expected: {
            kind: 'written-div',
            writtenDivSpec: { dividend, divisor: d, quotient: q, remainder: rem },
          },
          hint: {
            de: `Arbeite Schritt für Schritt — am Ende bleibt ein Rest kleiner als ${d} übrig!`,
            en: `Work step by step — the final remainder will be smaller than ${d}!`,
          },
          expectedSeconds: 52,
        };
      }
      // +2 Overcharged: 3-digit divisor with remainder! (e.g. 1345 : 251 or 3842 : 148)
      const d = randInt(112, 295);
      const q = randInt(4, 24);
      const rem = randInt(11, d - 1);
      const dividend = d * q + rem;
      return {
        prompt: { de: 'Meister-Division: Dreistelliger Teiler mit Rest!', en: 'Master Division: 3-digit divisor with remainder!' },
        expression: `${dividend} : ${d} = ?`,
        expected: {
          kind: 'written-div',
          writtenDivSpec: { dividend, divisor: d, quotient: q, remainder: rem },
        },
        hint: {
          de: `Überschlage mit Hunderten (≈ ${Math.round(d / 100) * 100}), rechne exakt mit · ${d} zurück!`,
          en: `Estimate using hundreds (≈ ${Math.round(d / 100) * 100}), then multiply back exactly by ${d}!`,
        },
        expectedSeconds: 60,
      };
    },
  },
  {
    id: 'g5-angles-circles',
    grade: 5,
    branch: 'geometry',
    lehrplanRef: 'M5 LB 2',
    requires: ['g3-symmetry-grid'],
    name: { de: 'Zirkel & Winkel', en: 'Compass & Angles' },
    topic: { de: 'Kl. 5 · Winkelarten & Kreis (Radius / Durchmesser)', en: 'Gr. 5 · Angle Types & Circles (r & d)' },
    teacherName: TEACHERS.silas.name,
    teacherShop: TEACHERS.silas.shop,
    basePower: 34,
    accentColor: '#62ffd0',
    explanationCards: [
      {
        text: {
          de: 'Wichtige Winkel-Marken: Rechter Winkel = 90°, gestreckter Winkel (Gerade) = 180°, Vollwinkel (ganze Drehung) = 360°! Ein spitzer Winkel ist kleiner als 90°, ein stumpfer zwischen 90° und 180°.',
          en: 'Key angle landmarks: Right angle = 90°, Straight angle = 180°, Full turn = 360°! Acute angles are < 90°, obtuse angles are between 90° and 180°.',
        },
      },
      {
        text: {
          de: 'Beim Kreis geht der Durchmesser d einmal komplett durch den Mittelpunkt: d = 2 · r! Ist der Radius r = 7 cm, dann ist d = 14 cm.',
          en: 'In a circle, diameter d goes all the way across the center: d = 2 × r! If radius r = 7 cm, then d = 14 cm.',
        },
      },
    ],
    fairyCheckNote: {
      de: 'Lumia dreht sich einmal im Kreis: „Halbe Drehung 180°, ganze Drehung 360°, und Durchmesser = 2 · Radius!“',
      en: 'Lumia spins around: “Half turn 180°, full turn 360°, and diameter = 2 × radius!”',
    },
    generate(intensity: IntensityLevel) {
      if (intensity === -1) {
        const r = randInt(3, 14);
        return {
          prompt: {
            de: `Ein Zauberkreis hat den Radius r = ${r} cm. Wie groß ist der Durchmesser d?`,
            en: `A magic circle has radius r = ${r} cm. What is its diameter d?`,
          },
          expression: `r = ${r} cm → d = ? cm`,
          expected: { kind: 'integer', numberValue: r * 2, unit: 'cm' },
          hint: { de: `Durchmesser ist das Doppelte vom Radius: 2 · ${r}!`, en: `Diameter is twice the radius: 2 × ${r}!` },
          expectedSeconds: 10,
        };
      }
      if (intensity === 0) {
        const r = randInt(4, 18);
        const d = r * 2;
        return {
          prompt: {
            de: `Ein runder Brunnen hat den Durchmesser d = ${d} cm. Wie lang ist der Radius r?`,
            en: `A round fountain has diameter d = ${d} cm. How long is its radius r?`,
          },
          expression: `d = ${d} cm → r = ? cm`,
          expected: { kind: 'integer', numberValue: r, unit: 'cm' },
          hint: { de: `Radius ist die Hälfte vom Durchmesser: ${d} : 2!`, en: `Radius is half the diameter: ${d} ÷ 2!` },
          expectedSeconds: 11,
        };
      }
      // Clock hand angle or full-turn remainder!
      const hours = intensity === 1 ? pickOne([1, 2, 3, 4, 5, 6]) : randInt(2, 11);
      if (intensity === 1) {
        return {
          prompt: {
            de: `Eine Uhr teilt 360° in 12 Stunden (1 Stunde = 30°). Welchen Winkel überstreicht der Stundenzeiger in ${hours} Stunden?`,
            en: `A clock splits 360° into 12 hours (1 hour = 30°). How many degrees does the hour hand turn in ${hours} hours?`,
          },
          expression: `${hours} h · 30° = ?°`,
          expected: { kind: 'integer', numberValue: hours * 30, unit: '°' },
          hint: { de: `Jede Stunde sind 360° : 12 = 30°. Rechne ${hours} · 30°!`, en: `Each hour is 360° ÷ 12 = 30°. Compute ${hours} × 30°!` },
          expectedSeconds: 14,
          riddleStyle: 'word-problem',
        };
      }
      const a = randInt(45, 220);
      return {
        prompt: {
          de: `Ein Vollwinkel hat 360°. Ein Sektor misst ${a}°. Wie groß ist der Rest-Winkel zum Vollkreis?`,
          en: `A full circle is 360°. One sector measures ${a}°. How large is the remaining reflex angle?`,
        },
        expression: `360° − ${a}° = ?°`,
        expected: { kind: 'integer', numberValue: 360 - a, unit: '°' },
        hint: { de: `Ergänze von ${a}° bis 360°!`, en: `Count up from ${a}° to 360°!` },
        expectedSeconds: 14,
      };
    },
  },
  {
    id: 'g5-area-units',
    grade: 5,
    branch: 'measures',
    lehrplanRef: 'M5 LB 4',
    requires: ['g4-area-perim', 'g3-units'],
    name: { de: 'Flächen-Wandler', en: 'Area Unit Morph' },
    topic: { de: 'Kl. 5 · Flächeneinheiten (m², dm², cm², mm²)', en: 'Gr. 5 · Area Unit Conversions (×100)' },
    teacherName: TEACHERS.morganna.name,
    teacherShop: TEACHERS.morganna.shop,
    basePower: 37,
    accentColor: '#ffd25a',
    explanationCards: [
      {
        text: {
          de: 'Achtung, berühmte Gymnasium-Falle! Bei Längen ist die Umrechnungszahl 10 (1 dm = 10 cm) — aber bei FLÄCHEN ist sie 10 · 10 = 100! 1 dm² = 100 cm², und 1 m² = 100 dm² = 10.000 cm²!',
          en: 'Watch out for the famous trap! For lengths the factor is 10 (1 dm = 10 cm), but for AREAS it is 10 × 10 = 100! 1 dm² = 100 cm², and 1 m² = 100 dm²!',
        },
      },
      {
        text: {
          de: 'Warum 100? Weil ein 1 dm × 1 dm Quadrat genau 10 cm lang UND 10 cm breit ist → 10 · 10 = 100 kleine Quadratzentimeter! Also immer 2 Nullen pro Schritt!',
          en: 'Why 100? Because a 1 dm × 1 dm square is 10 cm wide AND 10 cm tall → 10 × 10 = 100 cm²! Always shift by 2 zeros per step!',
        },
      },
    ],
    fairyCheckNote: {
      de: 'Lumia unterstreicht doppelt: „Die kleine Hoch-2 in cm² erinnert mich an 2 Nullen pro Schritt (×100)!“',
      en: 'Lumia underlines twice: “The tiny exponent 2 in cm² reminds me: 2 zeros per step (×100)!”',
    },
    lumiaMistake: {
      wrongAttempt: {
        de: 'Lumia rechnet: „1 m = 100 cm, also sind 3 m² = 300 cm²!“ Oh oh — hilf ihr mit der Flächen-Regel!',
        en: 'Lumia writes: “1 m = 10 dm, so 4 m² = 40 dm²!” Oops — help her with the area rule!',
      },
      expression: '4 m² = ? dm²',
      expected: { kind: 'integer', numberValue: 400, unit: 'dm²' },
      hint: {
        de: 'Bei Flächeneinheiten gilt der Faktor 100 pro Stufe: 4 · 100 = 400 dm²!',
        en: 'Area units jump by factor 100 per step: 4 × 100 = 400 dm²!',
      },
    },
    generate(intensity: IntensityLevel) {
      if (intensity === -1) {
        const v = randInt(2, 9);
        return {
          prompt: { de: 'Wandle Quadratdezimeter in Quadratzentimeter um!', en: 'Convert dm² into cm²!' },
          expression: `${v} dm² = ? cm²`,
          expected: { kind: 'integer', numberValue: v * 100, unit: 'cm²' },
          hint: { de: '1 dm² = 100 cm² (2 Nullen anhängen)!', en: '1 dm² = 100 cm² (append 2 zeros)!' },
          expectedSeconds: 11,
        };
      }
      if (intensity === 0) {
        const m2 = randInt(2, 8);
        const dm2 = pickOne([15, 25, 40, 50, 75]);
        return {
          prompt: { de: 'Wandle alles in dm² um!', en: 'Convert the whole area into dm²!' },
          expression: `${m2} m² ${dm2} dm² = ? dm²`,
          expected: { kind: 'integer', numberValue: m2 * 100 + dm2, unit: 'dm²' },
          hint: { de: `${m2} m² = ${m2 * 100} dm², dann + ${dm2} dm²!`, en: `${m2} m² = ${m2 * 100} dm², then + ${dm2} dm²!` },
          expectedSeconds: 13,
        };
      }
      if (intensity === 1) {
        const dm2 = randInt(3, 18);
        return {
          prompt: { de: 'Wandle zurück in die größere Einheit dm²!', en: 'Convert back into the larger unit dm²!' },
          expression: `${dm2 * 100} cm² = ? dm²`,
          expected: { kind: 'integer', numberValue: dm2, unit: 'dm²' },
          hint: { de: 'Durch 100 teilen (2 Nullen streichen)!', en: 'Divide by 100 (drop 2 zeros)!' },
          expectedSeconds: 13,
        };
      }
      // 2 steps: m² -> cm² (×10,000) or a -> m² (1 a = 100 m²)
      const a = randInt(2, 7);
      return {
        prompt: {
          de: `Ein Bauerngarten hat ${a} Ar (1 a = 100 m²). Wie viele Quadratmeter (m²) sind das?`,
          en: `A garden measures ${a} Ar (1 a = 100 m²). How many square meters (m²) is that?`,
        },
        expression: `${a} a = ? m²`,
        expected: { kind: 'integer', numberValue: a * 100, unit: 'm²' },
        hint: { de: `1 Ar (a) = 100 m² → ${a} · 100!`, en: `1 Ar (a) = 100 m² → ${a} × 100!` },
        expectedSeconds: 14,
        riddleStyle: 'word-problem',
      };
    },
  },
];
