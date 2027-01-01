import type { IntensityLevel, SpellDef } from '../types';
import { pickOne, randInt, TEACHERS } from './helpers';

export const GRADE5_SPELLS: readonly SpellDef[] = [
  {
    id: 'g5-integers',
    grade: 5,
    branch: 'logic',
    lehrplanRef: 'M5 LB 1.2',
    lehrplanSecondaryRefs: ['M5 LB 1.1'],
    requires: ['g4-million-place'],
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
          de: 'Stell dir ein Thermometer oder einen Aufzug mit Keller-Stockwerken vor! Plus geht nach RECHTS (wärmer), Minus geht nach LINKS (kälter — auch unter 0 oder noch tiefer ins Minus)!',
          en: 'Picture a thermometer or elevator with basement floors! Plus moves RIGHT (warmer), and minus moves LEFT (colder — even past zero or deeper below zero)!',
        },
        example: {
          de: '−5 + 8 = +3 | 3 − 10 = −7 | −6 − 9 = −15',
          en: '−5 + 8 = +3 | 3 − 10 = −7 | −6 − 9 = −15',
        },
        diagram: { kind: 'number-line', min: -8, max: 6, start: -5, jump: 8 },
      },
      {
        text: {
          de: 'Eine negative Zahl addieren heißt: Du packst Kälte oder Schulden dazu — es geht nach LINKS! Darum wird a + (−b) einfach zu a − b.',
          en: 'Adding a negative number means adding cold or debt — you move LEFT! That is why a + (−b) simply turns into a − b.',
        },
        example: {
          de: '−5 + (−8) = −5 − 8 = −13 | 4 + (−9) = 4 − 9 = −5',
          en: '−5 + (−8) = −5 − 8 = −13 | 4 + (−9) = 4 − 9 = −5',
        },
      },
      {
        text: {
          de: 'Doppel-Minus-Geheimnis: Eine negative Zahl abziehen heißt, Kälte oder Schulden wegnehmen — es wird wärmer und geht nach RECHTS! Darum wird a − (−b) zu a + b.',
          en: 'Double-minus secret: subtracting a negative means taking away cold or debt — it gets warmer and moves RIGHT! That is why a − (−b) becomes a + b.',
        },
        example: {
          de: '3 − (−4) = 3 + 4 = 7 | −12 − (−7) = −12 + 7 = −5',
          en: '3 − (−4) = 3 + 4 = 7 | −12 − (−7) = −12 + 7 = −5',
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
        const minLine = Math.min(-12, a - b - 2);
        const maxLine = Math.max(6, a + 2);
        return {
          prompt: { de: 'Berechne mit ganzen Zahlen!', en: 'Compute with integers!' },
          expression: `${a} − ${b} = ?`,
          expected: { kind: 'integer', numberValue: a - b, allowNegative: true },
          hint: {
            de: `Starte bei ${a} und gehe ${b} Schritte nach links (ins Minus).`,
            en: `Start at ${a} and step ${b} units to the left.`,
          },
          diagram: { kind: 'number-line', min: minLine, max: maxLine, start: a, jump: -b },
          expectedSeconds: 14,
        };
      }
      const a = randInt(-14, 12);
      const b = -randInt(3, intensity === 2 ? 18 : 10);
      const isSub = intensity === 2 || Math.random() < 0.65;
      const ans = isSub ? a - b : a + b;
      const effectiveJump = isSub ? Math.abs(b) : b;
      const minLine = Math.min(-10, a, ans) - 2;
      const maxLine = Math.max(10, a, ans) + 2;
      return {
        prompt: { de: 'Achte auf das doppelte Vorzeichen!', en: 'Watch the double sign carefully!' },
        expression: isSub ? `${a} − (${b}) = ?` : `${a} + (${b}) = ?`,
        expected: { kind: 'integer', numberValue: ans, allowNegative: true },
        hint: isSub
          ? { de: `− (${b}) wird zu + ${Math.abs(b)}!`, en: `− (${b}) becomes + ${Math.abs(b)}!` }
          : { de: `+ (${b}) ist dasselbe wie − ${Math.abs(b)}!`, en: `+ (${b}) is the same as − ${Math.abs(b)}!` },
        diagram: { kind: 'number-line', min: minLine, max: maxLine, start: a, jump: effectiveJump },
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
          de: 'Der 2-Schritte-Trick beim Malnehmen und Teilen: Erst rechnest du einfach mit den Zahlen ohne Vorzeichen, danach wendest du die Vorzeichen-Regel an! Gleiche Vorzeichen ergeben PLUS: (+) · (+) = (+) und (−) · (−) = (+).',
          en: 'The 2-step workflow for multiplying and dividing: first compute the plain numbers without signs, then apply the sign rule! SAME signs give PLUS: (+) · (+) = (+) and (−) · (−) = (+).',
        },
        example: {
          de: '(−3) · (−4) = +12 (erst 3 · 4 = 12, Minus mal Minus = Plus)',
          en: '(−3) · (−4) = +12 (first 3 · 4 = 12, same signs = Plus)',
        },
      },
      {
        text: {
          de: 'Verschiedene Vorzeichen ergeben MINUS! (+) · (−) = (−) und (−) · (+) = (−). Genau dasselbe gilt beim Teilen — auch dort entscheiden die Vorzeichen!',
          en: 'DIFFERENT signs give MINUS! (+) · (−) = (−) and (−) · (+) = (−). The exact same sign rule works for division too!',
        },
        example: {
          de: '(−4) · 5 = −20 | 24 : (−6) = −4 | (−24) : 6 = −4',
          en: '(−4) · 5 = −20 | 24 ÷ (−6) = −4 | (−24) ÷ 6 = −4',
        },
      },
      {
        text: {
          de: 'Beim Dividieren mit zwei Minus-Zeichen gilt natürlich wieder: Gleiche Vorzeichen ergeben PLUS! (−) : (−) = (+), und (+) : (−) = (−).',
          en: 'When dividing two negative numbers, same signs give PLUS again! (−) ÷ (−) = (+), while (+) ÷ (−) = (−).',
        },
        example: {
          de: '(−24) : (−6) = +4 | 30 : (−5) = −6',
          en: '(−24) ÷ (−6) = +4 | 30 ÷ (−5) = −6',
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
        en: 'Lumia calculates: “(−4) · (−5) = −20 because there are two minuses!” Help her!',
      },
      expression: '(−4) · (−5) = ?',
      expected: { kind: 'integer', numberValue: 20, allowNegative: true },
      hint: {
        de: 'Minus mal Minus ergibt PLUS! 4 · 5 = +20.',
        en: 'Negative times negative is POSITIVE! 4 · 5 = +20.',
      },
    },
    generate(intensity: IntensityLevel) {
      const fmtFactor = (n: number) => (n < 0 ? `(−${Math.abs(n)})` : `${n}`);
      const signHint = (sameSign: boolean, op: 'mul' | 'div') =>
        sameSign
          ? {
              de:
                op === 'mul'
                  ? '1. Zahlen ohne Vorzeichen malnehmen. 2. Gleiche Vorzeichen (− · −) → PLUS!'
                  : '1. Zahlen ohne Vorzeichen teilen. 2. Gleiche Vorzeichen (− : −) → PLUS!',
              en:
                op === 'mul'
                  ? '1. Multiply plain numbers. 2. Same signs (− · −) → PLUS!'
                  : '1. Divide plain numbers. 2. Same signs (− ÷ −) → PLUS!',
            }
          : {
              de:
                op === 'mul'
                  ? '1. Zahlen ohne Vorzeichen malnehmen. 2. Verschiedene Vorzeichen → MINUS!'
                  : '1. Zahlen ohne Vorzeichen teilen. 2. Verschiedene Vorzeichen → MINUS!',
              en:
                op === 'mul'
                  ? '1. Multiply plain numbers. 2. Different signs → MINUS!'
                  : '1. Divide plain numbers. 2. Different signs → MINUS!',
            };

      if (intensity === -1 || intensity === 0) {
        // Mix ALL 3 signed multiplication patterns: (−)·(+), (+)·(−), and (−)·(−)!
        const maxVal = intensity === -1 ? 6 : 9;
        const absA = randInt(2, maxVal);
        const absB = randInt(2, maxVal);
        const pattern = pickOne(['neg-pos', 'pos-neg', 'neg-neg'] as const);
        const a = pattern === 'pos-neg' ? absA : -absA;
        const b = pattern === 'neg-pos' ? absB : -absB;
        const sameSign = a < 0 && b < 0;
        return {
          prompt: {
            de: 'Berechne mit der Vorzeichen-Regel!',
            en: 'Compute using the sign rule!',
          },
          expression: `${fmtFactor(a)} · ${fmtFactor(b)} = ?`,
          expected: { kind: 'integer', numberValue: a * b, allowNegative: true },
          hint: signHint(sameSign, 'mul'),
          expectedSeconds: intensity === -1 ? 12 : 13,
        };
      }

      if (intensity === 1) {
        // Mix ALL 3 signed division patterns: (−):(+), (+):(−), and (−):(−)!
        const absD = pickOne([3, 4, 5, 6, 7]);
        const absQ = pickOne([3, 4, 5, 6, 7, 8, 9]);
        const pattern = pickOne(['neg-pos', 'pos-neg', 'neg-neg'] as const);
        const d = pattern === 'neg-pos' ? absD : -absD;
        const q = pattern === 'neg-neg' ? absQ : -absQ;
        const dividend = d * q;
        const sameSign = dividend < 0 && d < 0;
        return {
          prompt: {
            de: 'Dividiere mit der Vorzeichen-Regel!',
            en: 'Divide using the sign rule!',
          },
          expression: {
            de: `${fmtFactor(dividend)} : ${fmtFactor(d)} = ?`,
            en: `${fmtFactor(dividend)} ÷ ${fmtFactor(d)} = ?`,
          },
          expected: { kind: 'integer', numberValue: q, allowNegative: true },
          hint: signHint(sameSign, 'div'),
          expectedSeconds: 15,
        };
      }

      // +2 Overcharged: either a 3-factor signed product OR larger mixed-sign division!
      if (Math.random() < 0.5) {
        const absA = randInt(2, 5);
        const absB = randInt(2, 5);
        const absC = randInt(2, 4);
        const negCount = pickOne([1, 2, 3] as const);
        const signs =
          negCount === 1
            ? pickOne([[-1, 1, 1], [1, -1, 1], [1, 1, -1]] as const)
            : negCount === 2
              ? pickOne([[-1, -1, 1], [-1, 1, -1], [1, -1, -1]] as const)
              : ([-1, -1, -1] as const);
        const a = absA * signs[0];
        const b = absB * signs[1];
        const c = absC * signs[2];
        const product = a * b * c;
        return {
          prompt: {
            de: 'Multipliziere alle 3 Faktoren mit der Vorzeichen-Regel!',
            en: 'Multiply all 3 factors using the sign rule!',
          },
          expression: `${fmtFactor(a)} · ${fmtFactor(b)} · ${fmtFactor(c)} = ?`,
          expected: { kind: 'integer', numberValue: product, allowNegative: true },
          hint: {
            de: `Zähle die Minus-Zeichen (${negCount}): gerade Anzahl → PLUS, ungerade Anzahl → MINUS!`,
            en: `Count the minus signs (${negCount}): even count → PLUS, odd count → MINUS!`,
          },
          expectedSeconds: 17,
        };
      }

      const absD = pickOne([4, 5, 6, 7, 8, 9]);
      const absQ = pickOne([5, 6, 7, 8, 9, 11, 12]);
      const pattern = pickOne(['neg-pos', 'pos-neg', 'neg-neg'] as const);
      const d = pattern === 'neg-pos' ? absD : -absD;
      const q = pattern === 'neg-neg' ? absQ : -absQ;
      const dividend = d * q;
      const sameSign = dividend < 0 && d < 0;
      return {
        prompt: {
          de: 'Dividiere mit der Vorzeichen-Regel!',
          en: 'Divide using the sign rule!',
        },
        expression: {
          de: `${fmtFactor(dividend)} : ${fmtFactor(d)} = ?`,
          en: `${fmtFactor(dividend)} ÷ ${fmtFactor(d)} = ?`,
        },
        expected: { kind: 'integer', numberValue: q, allowNegative: true },
        hint: signHint(sameSign, 'div'),
        expectedSeconds: 16,
      };
    },
  },
  {
    id: 'g5-brackets',
    grade: 5,
    branch: 'logic',
    lehrplanRef: 'M5 LB 3.2',
    requires: ['g4-written-mult', 'g3-balance-intro'],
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
          de: 'Die magische Reihenfolge-Regel heißt KlaPoPuStri: Erst KLAMMERN, dann POTENZEN (falls dabei), dann PUNKTRECHNUNG (· und :), und erst zuletzt STRICHRECHNUNG (+ und −)!',
          en: 'The golden order of operations: first BRACKETS (parentheses), then POWERS (if any), then MULTIPLY & DIVIDE, and ADD & SUBTRACT last!',
        },
      },
      {
        text: {
          de: 'Vergleiche beide Terme — Klammern sind immer der Chef und ändern das Ergebnis komplett!',
          en: 'Compare these two expressions — brackets are always the boss and change the answer completely!',
        },
        example: {
          de: '3 + 4 · 5 = 3 + 20 = 23 | (3 + 4) · 5 = 7 · 5 = 35',
          en: '3 + 4 × 5 = 3 + 20 = 23 | (3 + 4) × 5 = 7 × 5 = 35',
        },
      },
      {
        text: {
          de: 'Bei längeren 3-Schritt-Termen bleibst du ganz ruhig und löst eine Stufe nach der anderen: erst die Klammer, dann malnehmen, erst ganz zum Schluss plus oder minus!',
          en: 'For longer 3-step expressions, stay calm and solve one layer at a time: brackets first, then multiply, and add or subtract last!',
        },
        example: {
          de: '5 + 3 · (2 + 4) = 5 + 3 · 6 = 5 + 18 = 23',
          en: '5 + 3 × (2 + 4) = 5 + 3 × 6 = 5 + 18 = 23',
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
      expression: {
        de: '3 + 4 · 5 = ?',
        en: '3 + 4 × 5 = ?',
      },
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
          expression: {
            de: `${a} + ${b} · ${c} = ?`,
            en: `${a} + ${b} × ${c} = ?`,
          },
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
          expression: {
            de: `(${a} + ${b}) · ${c} = ?`,
            en: `(${a} + ${b}) × ${c} = ?`,
          },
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
          expression: {
            de: `${c} · (${a} + ${b}) − ${d} = ?`,
            en: `${c} × (${a} + ${b}) − ${d} = ?`,
          },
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
        expression: {
          de: `${a} + ${b} · (${c} + ${d}) = ?`,
          en: `${a} + ${b} × (${c} + ${d}) = ?`,
        },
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
    requires: ['g5-brackets'],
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
      {
        text: {
          de: 'Bei höheren Potenzen wie 2⁴ bündelst du schlau zu Paaren (2 · 2 = 4, also 4 · 4 = 16)! Und denk dran: Potenzen kommen IMMER vor Plus und Minus!',
          en: 'For higher powers like 2⁴, group them into handy pairs (2 × 2 = 4, so 4 × 4 = 16)! And remember: powers ALWAYS come before addition and subtraction!',
        },
        example: {
          de: '2⁴ = 2 · 2 · 2 · 2 = 4 · 4 = 16 | 3² + 5 = 9 + 5 = 14',
          en: '2⁴ = 2 × 2 × 2 × 2 = 4 × 4 = 16 | 3² + 5 = 9 + 5 = 14',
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
    requires: ['g5-written-div-multi', 'g4-divisibility'],
    name: { de: 'Kombi-Schloss', en: 'Combo Lock' },
    topic: { de: 'Kl. 5 · Zählprinzip & Kombinationen', en: 'Gr. 5 · Counting Principle & Combos' },
    teacherName: TEACHERS.bramble.name,
    teacherShop: TEACHERS.bramble.shop,
    basePower: 35,
    accentColor: '#62ffd0',
    explanationCards: [
      {
        text: {
          de: 'Das Zählprinzip bei 2 Stufen: Hast du 3 Hüte und 4 Schals, passt zu jedem der 3 Hüte jeder der 4 Schals — das sind 4 + 4 + 4 = 3 · 4 = 12 Outfits!',
          en: 'The 2-stage Counting Principle: with 3 hats and 4 scarves, each of the 3 hats pairs with all 4 scarves — that makes 4 + 4 + 4 = 3 × 4 = 12 outfits!',
        },
        example: {
          de: '3 Hüte und 4 Schals → 3 · 4 = 12 Kombinationen',
          en: '3 hats and 4 scarves → 3 × 4 = 12 outfits',
        },
      },
      {
        text: {
          de: 'Bei 3 Stufen (wie einem Zahlenschloss mit 3 Rädern) multiplizierst du einfach alle drei Anzahlen nacheinander!',
          en: 'With 3 stages (like a 3-dial combination lock), simply multiply all three choice counts one after another!',
        },
        example: {
          de: '2 · 3 · 4 = 6 · 4 = 24 Codes',
          en: '2 × 3 × 4 = 6 × 4 = 24 codes',
        },
      },
    ],
    fairyCheckNote: {
      de: 'Lumia probiert Hüte an: „3 Hüte mal 4 Umhänge = 12 Kombinationen — viel schneller als alle aufzuschreiben!“',
      en: 'Lumia tries on hats: “3 hats times 4 cloaks = 12 combos — way faster than listing them all!”',
    },
    generate(intensity: IntensityLevel) {
      if (intensity <= 0) {
        const a = randInt(intensity === -1 ? 2 : 4, intensity === -1 ? 4 : 7);
        const b = randInt(intensity === -1 ? 2 : 3, intensity === -1 ? 5 : 8);
        return {
          prompt: {
            de: `Zählprinzip: Pip hat ${a} Zauberhüte und ${b} Halsbänder. Wie viele verschiedene Kombinationen gibt es?`,
            en: `Counting Principle: Pip has ${a} magic hats and ${b} collars. How many different outfits are possible?`,
          },
          expression: { de: `${a} · ${b} = ?`, en: `${a} × ${b} = ?` },
          expected: { kind: 'integer', numberValue: a * b },
          hint: {
            de: `Zu jedem der ${a} Hüte passen alle ${b} Halsbänder → ${a} · ${b}!`,
            en: `Each of the ${a} hats pairs with all ${b} collars → ${a} × ${b}!`,
          },
          expectedSeconds: 12,
        };
      }
      const a = intensity === 1 ? randInt(2, 4) : randInt(3, 6);
      const b = intensity === 1 ? randInt(2, 5) : randInt(3, 5);
      const c = intensity === 1 ? randInt(2, 4) : randInt(2, 5);
      return {
        prompt: {
          de: `Ein Zauberschloss hat 3 Räder mit ${a}, ${b} und ${c} Symbolen. Wie viele Codes gibt es insgesamt?`,
          en: `A magic lock has 3 dials with ${a}, ${b}, and ${c} symbols. How many total codes exist?`,
        },
        expression: { de: `${a} · ${b} · ${c} = ?`, en: `${a} × ${b} × ${c} = ?` },
        expected: { kind: 'integer', numberValue: a * b * c },
        hint: {
          de: `Multipliziere alle Stufen: (${a} · ${b}) · ${c}!`,
          en: `Multiply every stage: (${a} × ${b}) × ${c}!`,
        },
        expectedSeconds: 15,
      };
    },
  },
  {
    id: 'g5-prime-factors',
    grade: 5,
    branch: 'logic',
    lehrplanRef: 'M5 LB 3.1',
    requires: ['g5-primes-counting'],
    trains: ['g4-divisibility'],
    name: { de: 'Primzahl-Schmiede', en: 'Prime Forge' },
    topic: { de: 'Kl. 5 · Primzahlen & Primfaktorzerlegung', en: 'Gr. 5 · Prime Numbers & Factorization' },
    teacherName: TEACHERS.bramble.name,
    teacherShop: TEACHERS.bramble.shop,
    basePower: 37,
    accentColor: '#62ffd0',
    explanationCards: [
      {
        text: {
          de: 'Primzahlen sind die unteilbaren Bausteine der Zahlenwelt! Sie haben genau zwei Teiler (1 und sich selbst): 2, 3, 5, 7, 11, 13, 17, 19, 23 — Achtung: 1 ist KEINE Primzahl!',
          en: 'Prime numbers are the indivisible building blocks of math! They have exactly two divisors (1 and themselves): 2, 3, 5, 7, 11, 13, 17, 19, 23 — note that 1 is NOT prime!',
        },
        example: {
          de: 'Primzahlen: 2, 3, 5, 7, 11, 13, 17, 19, 23',
          en: 'Primes: 2, 3, 5, 7, 11, 13, 17, 19, 23',
        },
      },
      {
        text: {
          de: 'Jede größere Zahl lässt sich eindeutig als Produkt aus Primfaktoren schreiben! Fehlt dir ein Primfaktor, multipliziere erst die bekannten Faktoren und teile dann die Gesamtzahl dadurch.',
          en: 'Every larger number splits uniquely into a product of prime factors! To find a missing prime factor, multiply the known factors first, then divide the total by that product.',
        },
        example: {
          de: '70 = 2 · 5 · ?   →   2 · 5 = 10   →   70 : 10 = 7',
          en: '70 = 2 × 5 × ?   →   2 × 5 = 10   →   70 ÷ 10 = 7',
        },
      },
    ],
    fairyCheckNote: {
      de: 'Lumia sortiert Prim-Kristalle: „Erst die bekannten Primfaktoren malnehmen, dann teilen — schon ploppt der letzte heraus!“',
      en: 'Lumia sorts prime crystals: “Multiply the known primes first, then divide — the missing prime pops right out!”',
    },
    generate(intensity: IntensityLevel) {
      if (intensity === -1) {
        const p1 = pickOne([2, 3, 5]);
        const p2 = pickOne(p1 === 2 ? [3, 5, 7, 11] : p1 === 3 ? [3, 5, 7, 11] : [5, 7, 11]);
        const total = p1 * p2;
        return {
          prompt: { de: 'Finde den fehlenden Primfaktor!', en: 'Find the missing prime factor!' },
          expression: { de: `${total} = ${p1} · ?`, en: `${total} = ${p1} × ?` },
          expected: { kind: 'integer', numberValue: p2 },
          hint: {
            de: `Teile ${total} durch ${p1}!`,
            en: `Divide ${total} by ${p1}!`,
          },
          expectedSeconds: 11,
        };
      }
      if (intensity === 0) {
        const [p1, p2] = pickOne<[number, number]>([
          [2, 2],
          [2, 3],
          [2, 5],
          [3, 3],
        ]);
        const p3 = p1 * p2 === 10 ? pickOne([3, 5, 7]) : pickOne([3, 5, 7]);
        const total = p1 * p2 * p3;
        return {
          prompt: { de: 'Finde den dritten Primfaktor!', en: 'Find the third prime factor!' },
          expression: { de: `${total} = ${p1} · ${p2} · ?`, en: `${total} = ${p1} × ${p2} × ?` },
          expected: { kind: 'integer', numberValue: p3 },
          hint: {
            de: `Erst ${p1} · ${p2} = ${p1 * p2}, dann teile ${total} : ${p1 * p2}!`,
            en: `First ${p1} × ${p2} = ${p1 * p2}, then divide ${total} ÷ ${p1 * p2}!`,
          },
          expectedSeconds: 14,
        };
      }
      if (intensity === 1) {
        const [p1, p2] = pickOne<[number, number]>([
          [2, 3],
          [2, 5],
          [3, 3],
          [3, 5],
        ]);
        const p3 = pickOne([5, 7, 11, 13]);
        const total = p1 * p2 * p3;
        return {
          prompt: { de: 'Knacke den fehlenden Primfaktor!', en: 'Crack the missing prime factor!' },
          expression: { de: `${total} = ${p1} · ${p2} · ?`, en: `${total} = ${p1} × ${p2} × ?` },
          expected: { kind: 'integer', numberValue: p3 },
          hint: {
            de: `Erst ${p1} · ${p2} = ${p1 * p2}, dann rechne ${total} : ${p1 * p2}!`,
            en: `First ${p1} × ${p2} = ${p1 * p2}, then compute ${total} ÷ ${p1 * p2}!`,
          },
          expectedSeconds: 16,
        };
      }
      // +2: 4-factor prime decomposition!
      const [p1, p2, p3, p4] = pickOne<[number, number, number, number]>([
        [2, 2, 2, 5],
        [2, 2, 2, 7],
        [2, 2, 2, 11],
        [2, 2, 3, 5],
        [2, 2, 3, 7],
        [2, 2, 3, 11],
        [2, 3, 3, 5],
        [2, 3, 3, 7],
        [2, 2, 5, 7],
      ]);
      const prefix = p1 * p2 * p3;
      const total = prefix * p4;
      return {
        prompt: { de: 'Meister-Zerlegung: Finde den 4. Primfaktor!', en: 'Master Factorization: find the 4th prime factor!' },
        expression: {
          de: `${total} = ${p1} · ${p2} · ${p3} · ?`,
          en: `${total} = ${p1} × ${p2} × ${p3} × ?`,
        },
        expected: { kind: 'integer', numberValue: p4 },
        hint: {
          de: `Erst ${p1} · ${p2} · ${p3} = ${prefix}, dann teile ${total} : ${prefix}!`,
          en: `First ${p1} × ${p2} × ${p3} = ${prefix}, then divide ${total} ÷ ${prefix}!`,
        },
        expectedSeconds: 18,
      };
    },
  },
  {
    id: 'g5-dreisatz',
    grade: 5,
    branch: 'measures',
    lehrplanRef: 'M5 LB 4',
    requires: ['g5-written-div-multi', 'g4-scale-map'],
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
    requires: ['g5-integers', 'g4-area-perim'],
    name: { de: 'Sternen-Koordinaten', en: 'Star Coordinates' },
    topic: { de: 'Kl. 5 · Koordinatensystem (4 Quadranten)', en: 'Gr. 5 · 4-Quadrant Coordinate Distances' },
    teacherName: TEACHERS.silas.name,
    teacherShop: TEACHERS.silas.shop,
    basePower: 37,
    accentColor: '#56f5a8',
    explanationCards: [
      {
        text: {
          de: 'Im Koordinatensystem heißt ein Punkt P(x | y): erst x nach links oder rechts, dann y nach oben oder unten! Das Zeichen |AB| bedeutet den Abstand zwischen A und B.',
          en: 'In a coordinate grid, P(x | y) moves x left or right first, then y up or down! The notation |AB| means the distance between A and B.',
        },
        example: {
          de: 'A(−3 | 2) bis B(5 | 2) → |AB| = 5 − (−3) = 8',
          en: 'A(−3 | 2) to B(5 | 2) → |AB| = 5 − (−3) = 8',
        },
        diagram: { kind: 'coord-plane', x1: -3, y1: 2, x2: 5, y2: 2 },
      },
      {
        text: {
          de: 'Auf einer waagrechten Linie haben beide Punkte dasselbe y — rechne größeres x minus kleineres x! Auf einer senkrechten Linie haben beide dasselbe x — rechne größeres y minus kleineres y!',
          en: 'On a horizontal line both points share the same y — subtract smaller x from larger x! On a vertical line both share the same x — subtract smaller y from larger y!',
        },
        example: {
          de: 'Senkrecht: A(2 | −4) bis B(2 | 3) → |AB| = 3 − (−4) = 7',
          en: 'Vertical: A(2 | −4) to B(2 | 3) → |AB| = 3 − (−4) = 7',
        },
        diagram: { kind: 'coord-plane', x1: 2, y1: -4, x2: 2, y2: 3 },
      },
    ],
    fairyCheckNote: {
      de: 'Lumia merkt sich: „Bei P(x | y) erst waagrecht (x), dann senkrecht (y) — und Abstände sind immer positiv!“',
      en: 'Lumia notes: “For P(x | y), walk across (x) first, then up or down (y) — and distance is always positive!”',
    },
    generate(intensity: IntensityLevel) {
      if (intensity === -1) {
        const x1 = randInt(1, 4);
        const x2 = x1 + randInt(2, 6);
        const y = randInt(1, 5);
        return {
          prompt: {
            de: `Wie lang ist die waagrechte Strecke von A(${x1} | ${y}) bis B(${x2} | ${y})?`,
            en: `What is the horizontal distance from A(${x1} | ${y}) to B(${x2} | ${y})?`,
          },
          expression: '|AB| = ?',
          expected: { kind: 'integer', numberValue: x2 - x1 },
          hint: {
            de: `Beide haben dasselbe y — rechne x₂ − x₁ = ${x2} − ${x1}!`,
            en: `Both share the same y — calculate x₂ − x₁ = ${x2} − ${x1}!`,
          },
          diagram: { kind: 'coord-plane', x1, y1: y, x2, y2: y },
          expectedSeconds: 12,
        };
      }
      if (intensity === 0) {
        const x1 = -randInt(2, 6);
        const x2 = randInt(2, 7);
        const y = randInt(-3, 5);
        return {
          prompt: {
            de: `Wie lang ist die waagrechte Strecke von A(${x1} | ${y}) bis B(${x2} | ${y})?`,
            en: `What is the horizontal distance from A(${x1} | ${y}) to B(${x2} | ${y})?`,
          },
          expression: '|AB| = ?',
          expected: { kind: 'integer', numberValue: x2 - x1 },
          hint: {
            de: `Von ${x1} bis 0 sind es ${Math.abs(x1)}, dann noch +${x2} bis B!`,
            en: `From ${x1} to 0 is ${Math.abs(x1)}, then +${x2} more to B!`,
          },
          diagram: { kind: 'coord-plane', x1, y1: y, x2, y2: y },
          expectedSeconds: 14,
        };
      }
      if (intensity === 1) {
        const x = randInt(-4, 5);
        const y1 = -randInt(2, 5);
        const y2 = randInt(2, 6);
        return {
          prompt: {
            de: `Wie lang ist die senkrechte Strecke von A(${x} | ${y1}) bis B(${x} | ${y2})?`,
            en: `What is the vertical distance from A(${x} | ${y1}) to B(${x} | ${y2})?`,
          },
          expression: '|AB| = ?',
          expected: { kind: 'integer', numberValue: y2 - y1 },
          hint: {
            de: `Beide haben dasselbe x — rechne y₂ − y₁ = ${y2} − (${y1}) = ${y2} + ${Math.abs(y1)}!`,
            en: `Both share the same x — calculate y₂ − y₁ = ${y2} − (${y1}) = ${y2} + ${Math.abs(y1)}!`,
          },
          diagram: { kind: 'coord-plane', x1: x, y1, x2: x, y2 },
          expectedSeconds: 15,
        };
      }
      // +2: Both coordinates negative OR wide span (horizontal or vertical)
      if (Math.random() < 0.5) {
        const x1 = -randInt(7, 10);
        const x2 = x1 + randInt(3, 6); // still negative or near 0
        const y = -randInt(1, 5);
        return {
          prompt: {
            de: `Beide Punkte im Minus-Bereich! Wie groß ist der Abstand von A(${x1} | ${y}) bis B(${x2} | ${y})?`,
            en: `Both points in negative territory! What is the distance from A(${x1} | ${y}) to B(${x2} | ${y})?`,
          },
          expression: '|AB| = ?',
          expected: { kind: 'integer', numberValue: x2 - x1 },
          hint: {
            de: `Zähle die Schritte von ${x1} bis ${x2}: ${x2} − (${x1}) = ${x2 - x1}!`,
            en: `Count the steps from ${x1} to ${x2}: ${x2} − (${x1}) = ${x2 - x1}!`,
          },
          diagram: { kind: 'coord-plane', x1, y1: y, x2, y2: y },
          expectedSeconds: 16,
        };
      }
      const x = -randInt(2, 6);
      const y1 = -randInt(5, 8);
      const y2 = randInt(3, 7);
      return {
        prompt: {
          de: `Wie lang ist die senkrechte Strecke von A(${x} | ${y1}) bis B(${x} | ${y2})?`,
          en: `What is the vertical distance from A(${x} | ${y1}) to B(${x} | ${y2})?`,
        },
        expression: '|AB| = ?',
        expected: { kind: 'integer', numberValue: y2 - y1 },
        hint: {
          de: `Rechne y₂ − y₁ = ${y2} − (${y1}) = ${y2} + ${Math.abs(y1)}!`,
          en: `Calculate y₂ − y₁ = ${y2} − (${y1}) = ${y2} + ${Math.abs(y1)}!`,
        },
        diagram: { kind: 'coord-plane', x1: x, y1, x2: x, y2 },
        expectedSeconds: 16,
      };
    },
  },
  {
    id: 'g5-surface-area',
    grade: 5,
    branch: 'geometry',
    lehrplanRef: 'M5 LB 4',
    lehrplanSecondaryRefs: ['M5 LB 2'],
    requires: ['g5-area-units', 'g3-solids-3d'],
    trains: ['g4-area-perim', 'g3-solids-3d'],
    name: { de: 'Quader-Hülle', en: 'Box Wrapper' },
    topic: { de: 'Kl. 5 · Oberflächeninhalt von Würfel & Quader', en: 'Gr. 5 · Surface Area of Cubes & Cuboids' },
    teacherName: TEACHERS.silas.name,
    teacherShop: TEACHERS.silas.shop,
    basePower: 39,
    accentColor: '#56f5a8',
    explanationCards: [
      {
        text: {
          de: 'Der Oberflächeninhalt O ist die gesamte Außenhaut eines Körpers (wie Geschenkpapier)! Ein Würfel hat 6 genau gleich große Quadrat-Flächen: erst eine Seite (a · a), dann mal 6!',
          en: 'Surface area S is the entire outer skin of a 3D box (like wrapping paper)! A cube has 6 identical square faces: find one face (a × a), then multiply by 6!',
        },
        example: {
          de: 'Würfel a = 3 cm → 1 Seite = 3 · 3 = 9 cm² → O = 6 · 9 = 54 cm²',
          en: 'Cube a = 3 cm → 1 face = 3 × 3 = 9 cm² → S = 6 × 9 = 54 cm²',
        },
        diagram: { kind: 'solid-3d', solid: 'cube', dimA: '3 cm' },
      },
      {
        text: {
          de: 'Ein Quader hat 3 Paare aus gegenüberliegenden Rechtecken (vorne/hinten a · b, links/rechts a · c, oben/unten b · c)! Zähle alle 3 Flächen zusammen und nimm das Ergebnis mal 2.',
          en: 'A cuboid has 3 pairs of opposite rectangles (front/back a × b, left/right a × c, top/bottom b × c)! Add those 3 face areas and multiply by 2.',
        },
        example: {
          de: 'Quader 2 × 3 × 4 cm → O = 2 · (6 + 8 + 12) = 2 · 26 = 52 cm²',
          en: 'Cuboid 2 × 3 × 4 cm → S = 2 × (6 + 8 + 12) = 2 × 26 = 52 cm²',
        },
        diagram: { kind: 'solid-3d', solid: 'cuboid', dimA: '2 cm', dimB: '3 cm', dimC: '4 cm' },
      },
    ],
    fairyCheckNote: {
      de: 'Lumia wickelt eine Geschenkbox ein: „Beim Würfel 6 mal eine Seite — beim Quader die 3 verschiedenen Seiten addieren und verdoppeln!“',
      en: 'Lumia wraps a gift box: “For a cube, 6 times one face — for a cuboid, add the 3 unique faces and double it!”',
    },
    generate(intensity: IntensityLevel) {
      if (intensity <= 0) {
        const a = intensity === -1 ? randInt(1, 4) : randInt(4, 7);
        return {
          prompt: {
            de: `Berechne den Oberflächeninhalt eines Würfels mit Kante a = ${a} cm!`,
            en: `Find the total surface area of a cube with edge a = ${a} cm!`,
          },
          expression: { de: `a = ${a} cm  →  O = ? cm²`, en: `a = ${a} cm  →  S = ? cm²` },
          expected: { kind: 'integer', numberValue: 6 * a * a, unit: 'cm²' },
          hint: {
            de: `Eine Seite ist ${a} · ${a} = ${a * a} cm². Mal 6 Seiten!`,
            en: `One face is ${a} × ${a} = ${a * a} cm². Multiply by 6 faces!`,
          },
          diagram: { kind: 'solid-3d', solid: 'cube', dimA: `${a} cm` },
          expectedSeconds: intensity === -1 ? 13 : 15,
        };
      }
      const a = intensity === 1 ? randInt(2, 4) : randInt(3, 6);
      const b = intensity === 1 ? randInt(2, 4) : randInt(2, 5);
      const c = intensity === 1 ? randInt(2, 3) : randInt(2, 5);
      const surf = 2 * (a * b + a * c + b * c);
      return {
        prompt: {
          de: `Oberflächeninhalt eines Quaders (${a} cm × ${b} cm × ${c} cm)!`,
          en: `Total surface area of a cuboid (${a} cm × ${b} cm × ${c} cm)!`,
        },
        expression: {
          de: `${a} cm × ${b} cm × ${c} cm  →  O = ? cm²`,
          en: `${a} cm × ${b} cm × ${c} cm  →  S = ? cm²`,
        },
        expected: { kind: 'integer', numberValue: surf, unit: 'cm²' },
        hint: {
          de: `Addiere die 3 Flächenpaare: ${a * b} + ${a * c} + ${b * c} = ${a * b + a * c + b * c}, und dann mal 2!`,
          en: `Add the 3 face pairs: ${a * b} + ${a * c} + ${b * c} = ${a * b + a * c + b * c}, then times 2!`,
        },
        diagram: { kind: 'solid-3d', solid: 'cuboid', dimA: `${a} cm`, dimB: `${b} cm`, dimC: `${c} cm` },
        expectedSeconds: intensity === 1 ? 18 : 21,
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
          de: 'Auch zweistellige Teiler schaffst du auf der Divisionstreppe! Runde den Teiler im Kopf zum Schätzen, rechne exakt zurück, ziehe ab und hole die nächste Ziffer herunter.',
          en: 'You can conquer 2-digit divisors on the exact same staircase! Round the divisor mentally to estimate, multiply back exactly, subtract, and bring down the next digit.',
        },
        example: {
          de: '756 : 21 → 75 : 21 ≈ 75 : 20 → 3, 3 · 21 = 63, 75 − 63 = 12 | 6 runter → 126 : 21 = 6, 6 · 21 = 126, Rest 0 → 36',
          en: '756 ÷ 21 → 75 ÷ 21 ≈ 75 ÷ 20 → 3, 3 × 21 = 63, 75 − 63 = 12 | bring down 6 → 126 ÷ 21 = 6, 6 × 21 = 126, rem 0 → 36',
        },
      },
      {
        text: {
          de: 'Schätzung knapp daneben? Kein Problem! Ist das Produkt beim Rückrechnen größer als dein Teilstück, war die Ziffer 1 zu groß (nimm 1 kleiner). Ist der Rest noch größer oder gleich dem Teiler, war sie 1 zu klein (nimm 1 größer)!',
          en: 'Estimate slightly off? No problem! If your multiply-back product is bigger than the chunk, the digit was 1 too big (try 1 smaller). If the remainder is still greater than or equal to the divisor, it was 1 too small (try 1 bigger)!',
        },
        example: {
          de: 'Produkt > Teilstück → 1 kleiner probieren | Rest ≥ Teiler → 1 größer probieren',
          en: 'Product > chunk → try 1 smaller | Remainder ≥ divisor → try 1 bigger',
        },
      },
      {
        text: {
          de: 'Selbst dreistellige Teiler und Reste funktionieren genau gleich! Überschlage mit glatten Hunderten, rechne exakt zurück und lies am Ende den Rest ab.',
          en: 'Even 3-digit divisors and remainders work the exact same way! Estimate with round hundreds, multiply back exactly, and read off whatever remainder is left.',
        },
        example: {
          de: '1345 : 251 → ~1300 : ~250 ≈ 5 | 5 · 251 = 1255, 1345 − 1255 = 90 → 5 R 90',
          en: '1345 ÷ 251 → ~1300 ÷ ~250 ≈ 5 | 5 × 251 = 1255, 1345 − 1255 = 90 → 5 R 90',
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
          expression: {
            de: `${dividend} : ${d} = ?`,
            en: `${dividend} ÷ ${d} = ?`,
          },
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
          expression: {
            de: `${dividend} : ${d} = ?`,
            en: `${dividend} ÷ ${d} = ?`,
          },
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
          expression: {
            de: `${dividend} : ${d} = ?`,
            en: `${dividend} ÷ ${d} = ?`,
          },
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
        expression: {
          de: `${dividend} : ${d} = ?`,
          en: `${dividend} ÷ ${d} = ?`,
        },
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
    requires: ['g4-area-perim'],
    name: { de: 'Kreis-Zirkel', en: 'Circle Compass' },
    topic: { de: 'Kl. 5 · Kreis: Radius (r) & Durchmesser (d)', en: 'Gr. 5 · Circles: Radius (r) & Diameter (d)' },
    teacherName: TEACHERS.silas.name,
    teacherShop: TEACHERS.silas.shop,
    basePower: 34,
    accentColor: '#62ffd0',
    explanationCards: [
      {
        text: {
          de: 'Der Radius r geht vom Mittelpunkt M bis zum Rand des Kreises! Der Durchmesser d geht einmal komplett quer durch M bis zur anderen Seite — darum gilt immer: d = 2 · r!',
          en: 'The radius r goes from the center M to the edge of the circle! The diameter d stretches all the way across through M to the opposite edge — so always: d = 2 × r!',
        },
        example: {
          de: 'r = 7 cm   →   d = 2 · 7 = 14 cm',
          en: 'r = 7 cm   →   d = 2 × 7 = 14 cm',
        },
        diagram: { kind: 'circle-measure', show: 'radius', knownLabel: 'r = 7 cm', askLabel: 'd = 14 cm' },
      },
      {
        text: {
          de: 'Andersherum ist der Radius immer genau die Hälfte vom Durchmesser: r = d : 2! Bei großen Zahlen zerlegst du einfach in Zehner und Einer (wie 86 : 2 = 40 + 3 = 43).',
          en: 'Going in reverse, the radius is always exactly half the diameter: r = d ÷ 2! For bigger numbers, split into tens and ones (like 86 ÷ 2 = 40 + 3 = 43).',
        },
        example: {
          de: 'd = 18 cm → r = 9 cm   |   d = 86 cm → r = 43 cm',
          en: 'd = 18 cm → r = 9 cm   |   d = 86 cm → r = 43 cm',
        },
        diagram: { kind: 'circle-measure', show: 'diameter', knownLabel: 'd = 18 cm', askLabel: 'r = 9 cm' },
      },
    ],
    fairyCheckNote: {
      de: 'Lumia zieht einen Kreis mit dem Zirkel: „Durchmesser = 2 · Radius, und Radius = Durchmesser : 2!“',
      en: 'Lumia draws a circle with her compass: “Diameter = 2 × radius, and radius = diameter ÷ 2!”',
    },
    generate(intensity: IntensityLevel) {
      if (intensity === -1) {
        const r = randInt(3, 12);
        return {
          prompt: {
            de: `Ein Zauberkreis hat den Radius r = ${r} cm. Wie groß ist der Durchmesser d?`,
            en: `A magic circle has radius r = ${r} cm. What is its diameter d?`,
          },
          expression: `r = ${r} cm → d = ? cm`,
          expected: { kind: 'integer', numberValue: r * 2, unit: 'cm' },
          hint: { de: `Durchmesser ist das Doppelte vom Radius: 2 · ${r}!`, en: `Diameter is twice the radius: 2 × ${r}!` },
          diagram: { kind: 'circle-measure', show: 'radius', knownLabel: `r = ${r} cm`, askLabel: 'd = ? cm' },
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
          diagram: { kind: 'circle-measure', show: 'diameter', knownLabel: `d = ${d} cm`, askLabel: 'r = ? cm' },
          expectedSeconds: 11,
        };
      }
      const askDiameter = Math.random() < 0.5;
      const r = intensity === 1 ? randInt(14, 34) : randInt(28, 68);
      const d = r * 2;
      if (askDiameter) {
        return {
          prompt: {
            de: `Großer Sternenkreis mit Radius r = ${r} cm. Wie breit ist der Durchmesser d?`,
            en: `Grand star-circle with radius r = ${r} cm. What is its diameter d?`,
          },
          expression: `r = ${r} cm → d = ? cm`,
          expected: { kind: 'integer', numberValue: d, unit: 'cm' },
          hint: { de: `Verdopple den Radius: 2 · ${r}!`, en: `Double the radius: 2 × ${r}!` },
          diagram: { kind: 'circle-measure', show: 'radius', knownLabel: `r = ${r} cm`, askLabel: 'd = ? cm' },
          expectedSeconds: 12,
        };
      }
      return {
        prompt: {
          de: `Großes Rundfenster mit Durchmesser d = ${d} cm. Wie lang ist der Radius r?`,
          en: `Large round window with diameter d = ${d} cm. How long is its radius r?`,
        },
        expression: `d = ${d} cm → r = ? cm`,
        expected: { kind: 'integer', numberValue: r, unit: 'cm' },
        hint: { de: `Halbiere den Durchmesser: ${d} : 2!`, en: `Halve the diameter: ${d} ÷ 2!` },
        diagram: { kind: 'circle-measure', show: 'diameter', knownLabel: `d = ${d} cm`, askLabel: 'r = ? cm' },
        expectedSeconds: 13,
      };
    },
  },
  {
    id: 'g5-angle-arc',
    grade: 5,
    branch: 'geometry',
    lehrplanRef: 'M5 LB 2',
    requires: ['g5-angles-circles'],
    name: { de: 'Winkel-Bogen', en: 'Angle Compass' },
    topic: { de: 'Kl. 5 · Winkel ergänzen (90°, 180°, 360°)', en: 'Gr. 5 · Complementary, Straight & Full Angles' },
    teacherName: TEACHERS.silas.name,
    teacherShop: TEACHERS.silas.shop,
    basePower: 36,
    accentColor: '#62ffd0',
    explanationCards: [
      {
        text: {
          de: 'Die drei wichtigsten Winkel-Marken im Kopf: Rechter Winkel = 90° (Vierteldrehung), gestreckter Winkel = 180° (halbe Drehung auf einer Geraden), Vollwinkel = 360° (ganzer Kreis)!',
          en: 'Three key angle landmarks to know by heart: Right angle = 90° (quarter turn), Straight angle = 180° (half turn along a line), Full turn = 360° (whole circle)!',
        },
        example: {
          de: 'Recht = 90°   |   Gestreckt = 180°   |   Vollkreis = 360°',
          en: 'Right = 90°   |   Straight = 180°   |   Full circle = 360°',
        },
        diagram: { kind: 'angle-arc', total: 90, knownDeg: 35 },
      },
      {
        text: {
          de: 'Fehlende Winkel findest du durch Abziehen (oder Hochzählen bis zur Zielmarke): beim rechten Winkel 90° − α, auf einer Geraden 180° − α, und im Vollkreis 360° − α!',
          en: 'Find missing angles by subtracting (or counting up to the target): for a right angle 90° − α, on a straight line 180° − α, and in a full circle 360° − α!',
        },
        example: {
          de: '90° − 35° = 55°   |   180° − 65° = 115°   |   360° − 140° = 220°',
          en: '90° − 35° = 55°   |   180° − 65° = 115°   |   360° − 140° = 220°',
        },
        diagram: { kind: 'angle-arc', total: 180, knownDeg: 65 },
      },
    ],
    fairyCheckNote: {
      de: 'Lumia dreht sich im Kreis: „Viertel 90°, halbe Drehung 180°, ganze Drehung 360° — einfach ergänzen!“',
      en: 'Lumia spins around: “Quarter turn 90°, half turn 180°, full turn 360° — just count up to the mark!”',
    },
    generate(intensity: IntensityLevel) {
      if (intensity === -1) {
        const a = randInt(3, 15) * 5; // 15°..75°
        return {
          prompt: {
            de: 'Ergänze zum rechten Winkel (90°)!',
            en: 'Find the complementary angle to 90°!',
          },
          expression: `${a}° + ?° = 90°`,
          expected: { kind: 'integer', numberValue: 90 - a, unit: '°' },
          hint: { de: `Rechne 90° − ${a}°!`, en: `Compute 90° − ${a}°!` },
          diagram: { kind: 'angle-arc', total: 90, knownDeg: a },
          expectedSeconds: 11,
        };
      }
      if (intensity === 0) {
        const a = randInt(5, 31) * 5; // 25°..155°
        return {
          prompt: {
            de: 'Ergänze zum gestreckten Winkel (180°)!',
            en: 'Find the supplementary angle to 180°!',
          },
          expression: `${a}° + ?° = 180°`,
          expected: { kind: 'integer', numberValue: 180 - a, unit: '°' },
          hint: { de: `Rechne 180° − ${a}°!`, en: `Compute 180° − ${a}°!` },
          diagram: { kind: 'angle-arc', total: 180, knownDeg: a },
          expectedSeconds: 12,
        };
      }
      if (intensity === 1) {
        const a = randInt(5, 26) * 10; // 50°..260°
        return {
          prompt: {
            de: 'Ergänze zum Vollwinkel (360°)!',
            en: 'Find the remaining angle to a full 360° circle!',
          },
          expression: `${a}° + ?° = 360°`,
          expected: { kind: 'integer', numberValue: 360 - a, unit: '°' },
          hint: { de: `Ergänze von ${a}° bis 360°!`, en: `Count up from ${a}° to 360°!` },
          diagram: { kind: 'angle-arc', total: 360, knownDeg: a },
          expectedSeconds: 13,
        };
      }
      // +2: Non-round angles in a full 360° circle!
      const a = randInt(47, 283);
      return {
        prompt: {
          de: 'Exakter Vollwinkel: Wie viel Grad fehlen bis 360°?',
          en: 'Exact full circle: how many degrees complete 360°?',
        },
        expression: `${a}° + ?° = 360°`,
        expected: { kind: 'integer', numberValue: 360 - a, unit: '°' },
        hint: { de: `Ergänze von ${a}° erst zum nächsten Zehner, dann bis 360°!`, en: `Count up from ${a}° to the next ten, then up to 360°!` },
        diagram: { kind: 'angle-arc', total: 360, knownDeg: a },
        expectedSeconds: 15,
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
          de: 'Achtung, berühmte Flächen-Falle! Bei Längen ist die Umrechnungszahl 10, aber bei FLÄCHEN ist sie 10 · 10 = 100 — weil ein 1 dm × 1 dm Quadrat genau 10 cm breit UND 10 cm hoch ist! Pro Stufe hängst du also 2 Nullen an.',
          en: 'Watch out for the famous area trap! For lengths the step factor is 10, but for AREAS it is 10 × 10 = 100 — because a 1 dm × 1 dm square is 10 cm wide AND 10 cm tall! Always shift by 2 zeros per step.',
        },
        example: {
          de: '1 m² = 100 dm², 1 dm² = 100 cm², 1 cm² = 100 mm² | 3 m² 40 dm² = 300 + 40 = 340 dm²',
          en: '1 m² = 100 dm², 1 dm² = 100 cm², 1 cm² = 100 mm² | 3 m² 40 dm² = 300 + 40 = 340 dm²',
        },
      },
      {
        text: {
          de: 'Geht es andersherum von der kleineren in die größere Flächeneinheit? Dann teilst du durch 100 — also einfach 2 Nullen wegstreichen!',
          en: 'Converting in reverse from a smaller area unit to a larger one? Divide by 100 — simply drop 2 zeros!',
        },
        example: {
          de: '600 cm² = 600 : 100 = 6 dm² | 1200 dm² = 12 m²',
          en: '600 cm² = 600 ÷ 100 = 6 dm² | 1,200 dm² = 12 m²',
        },
      },
      {
        text: {
          de: 'Für Gärten und Felder gibt es eine noch größere Einheit: 1 Ar (a) ist ein Quadrat mit 10 m Seitenlänge — also genau 10 m · 10 m = 100 m²! Auch hier gilt Faktor 100.',
          en: 'For gardens and fields, there is an even larger unit called 1 Ar (a): a 10 m × 10 m square, which is exactly 100 m²! Once again, the jump factor is 100.',
        },
        example: {
          de: '1 a = 10 m · 10 m = 100 m² | 5 a = 5 · 100 = 500 m²',
          en: '1 a = 10 m × 10 m = 100 m² | 5 a = 5 × 100 = 500 m²',
        },
      },
    ],
    fairyCheckNote: {
      de: 'Lumia unterstreicht doppelt: „Die kleine Hoch-2 in cm² erinnert mich an 2 Nullen pro Schritt (×100)!“',
      en: 'Lumia underlines twice: “The tiny exponent 2 in cm² reminds me: 2 zeros per step (×100)!”',
    },
    lumiaMistake: {
      wrongAttempt: {
        de: 'Lumia rechnet: „4 m² = 40 dm², weil ein Meter doch 10 Dezimeter sind!“ Oh oh — hilf ihr mit der Flächen-Regel!',
        en: 'Lumia writes: “4 m² = 40 dm², because 1 meter is 10 decimeters!” Oops — help her with the area rule!',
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
      // 2 steps: Ar (a) -> m² (1 a = 100 m²)
      const a = randInt(2, 9);
      return {
        prompt: {
          de: 'Wandle Ar (a) in Quadratmeter (m²) um! (1 a = 100 m²)',
          en: 'Convert Ar (a) into square meters (m²)! (1 a = 100 m²)',
        },
        expression: `${a} a = ? m²`,
        expected: { kind: 'integer', numberValue: a * 100, unit: 'm²' },
        hint: { de: `1 Ar (a) = 100 m² → ${a} · 100!`, en: `1 Ar (a) = 100 m² → ${a} × 100!` },
        expectedSeconds: 13,
      };
    },
  },
];
