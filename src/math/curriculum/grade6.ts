import type { IntensityLevel, SpellDef } from '../types';
import { gcd, pickOne, randInt, TEACHERS } from './helpers';

const deDec = (n: number, fixed?: number): string => {
  const s = fixed !== undefined ? n.toFixed(fixed) : String(n);
  return s.replace('-', '−').replace('.', ',');
};

const enDec = (n: number, fixed?: number): string => {
  const s = fixed !== undefined ? n.toFixed(fixed) : String(n);
  return s.replace('-', '−');
};

export const GRADE6_SPELLS: readonly SpellDef[] = [
  {
    id: 'g6-equiv-frac',
    grade: 6,
    branch: 'fractions',
    lehrplanRef: 'M6 LB 1.1',
    requires: ['g5-prime-factors', 'g4-big-div'],
    name: { de: 'Bruch-Spiegel', en: 'Fraction Mirror' },
    topic: { de: 'Kl. 6 · Brüche erweitern & kürzen', en: 'Gr. 6 · Equivalent & Simplified Fractions' },
    teacherName: TEACHERS.morganna.name,
    teacherShop: TEACHERS.morganna.shop,
    basePower: 42,
    accentColor: '#62ffd0',
    explanationCards: [
      {
        text: {
          de: 'Bei einem Bruch steht der ZÄHLER oben (wie viele Stücke) und der NENNER unten (in wie viele gleich große Stücke das Ganze geteilt ist). Erweitern & Kürzen ändern den WERT des Bruchs gar nicht!',
          en: 'In a fraction, the NUMERATOR sits on top (how many slices) and the DENOMINATOR sits on the bottom (how many equal slices make 1 whole). Expanding & simplifying NEVER change the fraction’s value!',
        },
        example: {
          de: '1/2 = 2/4 = 3/6',
          en: '1/2 = 2/4 = 3/6',
        },
        diagram: { kind: 'fraction-bars', aNum: 1, aDen: 2, bNum: 3, bDen: 6, commonDen: 6 },
      },
      {
        text: {
          de: 'ERWEITERN: Multipliziere Zähler (oben) UND Nenner (unten) mit derselben Zahl! Willst du 2/3 auf Zwölftel bringen, prüfe erst 12 : 3 = 4, und rechne dann auch oben 2 · 4 = 8.',
          en: 'EXPANDING: multiply BOTH numerator (top) and denominator (bottom) by the same number! To rewrite 2/3 over 12, check 12 ÷ 3 = 4, then multiply top by 4 too: 2 × 4 = 8.',
        },
        example: {
          de: '2/3 = ?/12   →   12 : 3 = 4   →   2 · 4 = 8   →   8/12',
          en: '2/3 = ?/12   →   12 ÷ 3 = 4   →   2 × 4 = 8   →   8/12',
        },
      },
      {
        text: {
          de: 'KÜRZEN ist genau umgekehrt: Teile Zähler UND Nenner durch dieselbe Zahl, bis nichts mehr gemeinsam passt!',
          en: 'SIMPLIFYING is the exact reverse: divide BOTH top and bottom by the same shared factor until nothing else divides both!',
        },
        example: {
          de: '12/18   →   (12 : 6) / (18 : 6) = 2/3',
          en: '12/18   →   (12 ÷ 6) / (18 ÷ 6) = 2/3',
        },
      },
    ],
    fairyCheckNote: {
      de: 'Lumia strahlt: „Oben und unten mit derselben Zahl — schon bleibt der Bruch gleich groß!“',
      en: 'Lumia beams: “Do the exact same to top and bottom — the fraction stays equal!”',
    },
    generate(intensity: IntensityLevel) {
      if (intensity <= 0) {
        const baseNum = pickOne([1, 2, 3]);
        const baseDen = baseNum === 1 ? pickOne([2, 3, 4, 5]) : baseNum === 2 ? pickOne([3, 5]) : pickOne([4, 5]);
        const factor = intensity === -1 ? pickOne([2, 3]) : randInt(2, 5);
        return {
          prompt: { de: 'Erweitere den Bruch — welche Zahl fehlt oben?', en: 'Expand the fraction — what number goes on top?' },
          expression: `${baseNum}/${baseDen} = ? / ${baseDen * factor}`,
          expected: { kind: 'integer', numberValue: baseNum * factor },
          hint: {
            de: `Unten wurde mal ${factor} gerechnet — rechne oben auch ${baseNum} · ${factor}!`,
            en: `Bottom was multiplied by ${factor} — multiply top by ${factor} too: ${baseNum} × ${factor}!`,
          },
          diagram: { kind: 'fraction-bars', aNum: baseNum, aDen: baseDen, commonDen: baseDen * factor },
          expectedSeconds: 12,
        };
      }
      const baseNum = pickOne([1, 2, 3, 4, 5]);
      const baseDen = pickOne([3, 4, 5, 6, 7, 8].filter((d) => d > baseNum && gcd(baseNum, d) === 1));
      const factor = intensity === 1 ? pickOne([2, 3, 4]) : randInt(3, 6);
      return {
        prompt: { de: 'Kürze den Bruch vollständig!', en: 'Simplify the fraction completely!' },
        expression: `${baseNum * factor}/${baseDen * factor} = ? / ?`,
        expected: { kind: 'fraction', num: baseNum, den: baseDen },
        hint: {
          de: `Teile Zähler und Nenner beide durch ${factor}!`,
          en: `Divide both top and bottom by ${factor}!`,
        },
        expectedSeconds: 14,
      };
    },
  },
  {
    id: 'g6-fractions',
    grade: 6,
    branch: 'fractions',
    lehrplanRef: 'M6 LB 1.3',
    requires: ['g6-equiv-frac'],
    trains: ['g6-equiv-frac'],
    name: { de: 'Trank-Mischung', en: 'Potion Blend' },
    topic: { de: 'Kl. 6 · Brüche addieren & subtrahieren', en: 'Gr. 6 · Adding & Subtracting Fractions' },
    teacherName: TEACHERS.morganna.name,
    teacherShop: TEACHERS.morganna.shop,
    basePower: 46,
    accentColor: '#56f5a8',
    explanationCards: [
      {
        text: {
          de: 'Man darf nur gleich große Stücke addieren oder subtrahieren! Um 1/2 + 1/3 zu rechnen, schneiden wir beide Balken in gleich große Sechstel.',
          en: 'You can only add or subtract equal-sized slices! To compute 1/2 + 1/3, slice both bars into equal sixths.',
        },
        diagram: { kind: 'fraction-bars', aNum: 1, aDen: 2, bNum: 1, bDen: 3, commonDen: 6 },
      },
      {
        text: {
          de: 'So findest du den HAUPTNENNER: Geh die Vielfachen des größeren Nenners durch, bis der kleinere hineinpasst! Bei 2 und 3: 3 (passt 2 nicht), 6 (passt 2!) — also 6. Dann erweitern und Zähler addieren!',
          en: 'How to find the COMMON DENOMINATOR: list multiples of the bigger bottom until the smaller one fits! For 2 and 3: 3 (no), 6 (yes!) — so 6. Then expand both and add the tops!',
        },
        example: {
          de: '1/2 + 1/3 = 3/6 + 2/6 = 5/6',
          en: '1/2 + 1/3 = 3/6 + 2/6 = 5/6',
        },
        diagram: { kind: 'fraction-bars', aNum: 1, aDen: 2, bNum: 1, bDen: 3, commonDen: 6 },
      },
      {
        text: {
          de: 'Beim SUBTRAHIEREN geht es ganz genauso! Für 5/6 − 1/4: Vielfache von 6 sind 6, 12 (hier passt die 4!). Beide auf Zwölftel bringen und Zähler abziehen!',
          en: 'SUBTRACTING works the exact same way! For 5/6 − 1/4: multiples of 6 are 6, 12 (4 fits into 12!). Rewrite both over 12 and subtract the tops!',
        },
        example: {
          de: '5/6 − 1/4 = 10/12 − 3/12 = 7/12',
          en: '5/6 − 1/4 = 10/12 − 3/12 = 7/12',
        },
      },
    ],
    fairyCheckNote: {
      de: 'Lumia ruft: „Erst gleicher Nenner (gleich große Stücke), dann nur die Zähler addieren!“',
      en: 'Lumia exclaims: “Common denominator first (equal slices), then add only the tops!”',
    },
    lumiaMistake: {
      wrongAttempt: {
        de: 'Lumia mischt einen Trank: „1/3 + 1/4 = 2/7 — ich hab oben und unten addiert!“ Korrigiere Lumia!',
        en: 'Lumia mixes a potion: “1/3 + 1/4 = 2/7 — I added top + top and bottom + bottom!” Fix it!',
      },
      expression: '1/3 + 1/4 = ?',
      expected: { kind: 'fraction', num: 7, den: 12 },
      hint: {
        de: 'Bring beide auf Zwölftel: 1/3 = 4/12 und 1/4 = 3/12!',
        en: 'Convert both to twelfths: 1/3 = 4/12 and 1/4 = 3/12!',
      },
    },
    generate(intensity: IntensityLevel) {
      if (intensity === -1) {
        const den = pickOne([4, 5, 6, 8]);
        const a = randInt(1, den - 2);
        const b = randInt(1, den - a);
        const g = gcd(a + b, den);
        return {
          prompt: { de: 'Addiere die gleichnamigen Brüche!', en: 'Add the like-denominator fractions!' },
          expression: `${a}/${den} + ${b}/${den} = ?`,
          expected: { kind: 'fraction', num: (a + b) / g, den: den / g },
          hint: {
            de: `Der Nenner bleibt ${den}! Addiere nur ${a} + ${b}.`,
            en: `Keep the denominator ${den}! Just add ${a} + ${b}.`,
          },
          diagram: { kind: 'fraction-bars', aNum: a, aDen: den, bNum: b, bDen: den, commonDen: den },
          expectedSeconds: 12,
        };
      }
      if (intensity === 0) {
        const pairs: [number, number, number, number][] = [
          [1, 2, 1, 4],
          [1, 2, 1, 6],
          [1, 3, 1, 6],
          [2, 3, 1, 6],
          [1, 4, 3, 8],
        ];
        const [a, ad, b, bd] = pickOne(pairs);
        const lcm = (ad * bd) / gcd(ad, bd);
        const num = a * (lcm / ad) + b * (lcm / bd);
        const g = gcd(num, lcm);
        return {
          prompt: { de: 'Bringe auf den gemeinsamen Nenner und addiere!', en: 'Find a common denominator and add!' },
          expression: `${a}/${ad} + ${b}/${bd} = ?`,
          expected: { kind: 'fraction', num: num / g, den: lcm / g },
          hint: {
            de: `Erweitere ${a}/${ad} auf den Nenner ${lcm}: ${(a * lcm) / ad}/${lcm}.`,
            en: `Convert ${a}/${ad} to denominator ${lcm}: ${(a * lcm) / ad}/${lcm}.`,
          },
          diagram: { kind: 'fraction-bars', aNum: a, aDen: ad, bNum: b, bDen: bd, commonDen: lcm },
          expectedSeconds: 16,
        };
      }
      const pairs: [number, number, number, number][] =
        intensity === 1
          ? [
              [1, 2, 1, 3],
              [1, 3, 1, 4],
              [2, 3, 1, 4],
              [1, 2, 2, 5],
            ]
          : [
              [3, 4, 1, 6],
              [5, 6, 1, 4],
              [2, 3, 2, 5],
              [4, 5, 1, 3],
            ];
      const [a, ad, b, bd] = pickOne(pairs);
      const isSub = intensity === 2;
      const lcm = (ad * bd) / gcd(ad, bd);
      const num = isSub ? a * (lcm / ad) - b * (lcm / bd) : a * (lcm / ad) + b * (lcm / bd);
      const g = gcd(num, lcm);
      return {
        prompt: {
          de: isSub ? 'Subtrahiere die Brüche!' : 'Addiere die Brüche!',
          en: isSub ? 'Subtract the fractions!' : 'Add the fractions!',
        },
        expression: isSub ? `${a}/${ad} − ${b}/${bd} = ?` : `${a}/${ad} + ${b}/${bd} = ?`,
        expected: { kind: 'fraction', num: num / g, den: lcm / g },
        hint: {
          de: `Hauptnenner ist ${lcm}: ${(a * lcm) / ad}/${lcm} ${isSub ? '−' : '+'} ${(b * lcm) / bd}/${lcm}.`,
          en: `Common denominator is ${lcm}: ${(a * lcm) / ad}/${lcm} ${isSub ? '−' : '+'} ${(b * lcm) / bd}/${lcm}.`,
        },
        diagram: { kind: 'fraction-bars', aNum: a, aDen: ad, bNum: b, bDen: bd, commonDen: lcm },
        expectedSeconds: 20,
      };
    },
  },
  {
    id: 'g6-frac-mult-div',
    grade: 6,
    branch: 'fractions',
    lehrplanRef: 'M6 LB 1.4',
    requires: ['g6-equiv-frac', 'g2-mult'],
    trains: ['g6-equiv-frac', 'g2-mult'],
    name: { de: 'Kehrwert-Strudel', en: 'Reciprocal Swirl' },
    topic: { de: 'Kl. 6 · Brüche multiplizieren & dividieren', en: 'Gr. 6 · Multiply & Divide Fractions' },
    teacherName: TEACHERS.mittens.name,
    teacherShop: TEACHERS.mittens.shop,
    basePower: 48,
    accentColor: '#ff70a6',
    explanationCards: [
      {
        text: {
          de: 'Brüche MALNEHMEN bedeutet „ein Teil von einem Teil“ (z.B. die Hälfte von 2/3 ist 1/3)! Und die Regel ist super leicht: einfach Zähler mal Zähler und Nenner mal Nenner!',
          en: 'MULTIPLYING fractions means “a part of a part” (for example, 1/2 of 2/3 is 1/3)! And the rule is super simple: just top × top and bottom × bottom!',
        },
        example: {
          de: '(2/3) · (4/5) = (2 · 4) / (3 · 5) = 8/15',
          en: '(2/3) × (4/5) = (2 × 4) / (3 × 5) = 8/15',
        },
      },
      {
        text: {
          de: 'Brüche TEILEN = mal den KEHRWERT (den zweiten Bruch auf den Kopf stellen)! Danach wie gewohnt multiplizieren und am Ende noch kürzen (10/12 durch 2 teilen → 5/6)!',
          en: 'DIVIDING by a fraction = multiply by its RECIPROCAL (flip the second fraction upside down)! Then multiply as usual and simplify at the end (divide 10/12 by 2 → 5/6)!',
        },
        example: {
          de: '(2/3) : (4/5) = (2/3) · (5/4) = 10/12 = 5/6',
          en: '(2/3) ÷ (4/5) = (2/3) × (5/4) = 10/12 = 5/6',
        },
      },
    ],
    fairyCheckNote: {
      de: 'Lumia macht einen Handstand: „Durch einen Bruch teilen heißt: mit dem Kopfstand-Bruch malnehmen!“',
      en: 'Lumia does a handstand: “Dividing by a fraction means multiplying by the flipped fraction!”',
    },
    lumiaMistake: {
      wrongAttempt: {
        de: 'Lumia rechnet: „(1/2) : (1/4) = 1/8!“ Wie viele Viertel passen wirklich in ein Halbes?',
        en: 'Lumia tries: “(1/2) ÷ (1/4) = 1/8!” How many quarters actually fit in a half?',
      },
      expression: { de: '(1/2) : (1/4) = ?', en: '(1/2) ÷ (1/4) = ?' },
      expected: { kind: 'fraction', num: 2, den: 1 },
      hint: {
        de: 'Kehrwert von 1/4 ist 4/1! Also (1/2) · (4/1) = 4/2 = 2/1!',
        en: 'Flip 1/4 to 4/1! So (1/2) × (4/1) = 4/2 = 2/1!',
      },
    },
    generate(intensity: IntensityLevel) {
      if (intensity <= 0) {
        const a = intensity === -1 ? randInt(1, 2) : randInt(2, 4);
        const ad = pickOne((intensity === -1 ? [2, 3, 4, 5] : [3, 4, 5, 6, 7]).filter((d) => d > a));
        const b = intensity === -1 ? 1 : randInt(2, 4);
        const bd = pickOne((intensity === -1 ? [3, 4, 5] : [3, 4, 5, 6, 7]).filter((d) => d > b));
        const num = a * b;
        const den = ad * bd;
        const g = gcd(num, den);
        return {
          prompt: { de: 'Multipliziere die Brüche (Zähler·Zähler, Nenner·Nenner)!', en: 'Multiply the fractions (top×top, bottom×bottom)!' },
          expression: { de: `${a}/${ad} · ${b}/${bd} = ?`, en: `${a}/${ad} × ${b}/${bd} = ?` },
          expected: { kind: 'fraction', num: num / g, den: den / g },
          hint: {
            de: g > 1
              ? `Oben: ${a} · ${b} = ${num}. Unten: ${ad} · ${bd} = ${den}. Dann noch durch ${g} kürzen!`
              : `Oben: ${a} · ${b} = ${num}. Unten: ${ad} · ${bd} = ${den}.`,
            en: g > 1
              ? `Top: ${a} × ${b} = ${num}. Bottom: ${ad} × ${bd} = ${den}. Then simplify by ${g}!`
              : `Top: ${a} × ${b} = ${num}. Bottom: ${ad} × ${bd} = ${den}.`,
          },
          expectedSeconds: intensity === -1 ? 12 : 15,
        };
      }
      // Fraction division (flip second fraction!)
      const pairs: [number, number, number, number][] =
        intensity === 1
          ? [
              [1, 2, 1, 3],
              [2, 3, 1, 2],
              [3, 4, 1, 2],
              [2, 5, 1, 3],
            ]
          : [
              [3, 4, 2, 5],
              [2, 3, 4, 5],
              [5, 6, 2, 3],
              [3, 5, 2, 7],
            ];
      const [a, ad, b, bd] = pickOne(pairs);
      const num = a * bd;
      const den = ad * b;
      const g = gcd(num, den);
      return {
        prompt: { de: 'Teile die Brüche (mal den Kehrwert)!', en: 'Divide the fractions (multiply by the reciprocal)!' },
        expression: { de: `${a}/${ad} : ${b}/${bd} = ?`, en: `${a}/${ad} ÷ ${b}/${bd} = ?` },
        expected: { kind: 'fraction', num: num / g, den: den / g },
        hint: {
          de: `Drehe ${b}/${bd} um zu ${bd}/${b} und rechne ${a}/${ad} · ${bd}/${b}!`,
          en: `Flip ${b}/${bd} into ${bd}/${b} and compute ${a}/${ad} × ${bd}/${b}!`,
        },
        expectedSeconds: 18,
      };
    },
  },
  {
    id: 'g6-decimals',
    grade: 6,
    branch: 'fractions',
    lehrplanRef: 'M6 LB 1.2',
    lehrplanSecondaryRefs: ['M6 LB 1.3'],
    requires: ['g5-written-div-multi', 'g5-area-units'],
    name: { de: 'Komma-Kristall', en: 'Decimal Crystal' },
    topic: { de: 'Kl. 6 · Rechnen mit Dezimalzahlen', en: 'Gr. 6 · Decimal Arithmetic' },
    teacherName: TEACHERS.morganna.name,
    teacherShop: TEACHERS.morganna.shop,
    basePower: 46,
    accentColor: '#7eb6ff',
    explanationCards: [
      {
        text: {
          de: 'Dezimalzahlen sind Zehntel- und Hundertstel-Brüche! Die erste Stelle nach dem Komma sind Zehntel, die zweite Hundertstel.',
          en: 'Decimals are tenth and hundredth fractions! The first digit after the dot is tenths, the second is hundredths.',
        },
        example: {
          de: '0,5 = 5/10 = 1/2   |   0,25 = 25/100 = 1/4',
          en: '0.5 = 5/10 = 1/2   |   0.25 = 25/100 = 1/4',
        },
      },
      {
        text: {
          de: 'Bei PLUS & MINUS gilt immer: Komma unter Komma! Fehlen Stellen, hängst du einfach eine Null an — beim Addieren genauso wie beim Subtrahieren.',
          en: 'For PLUS & MINUS, always line up the decimal points! Pad any shorter decimal with a trailing zero — for both adding and subtracting.',
        },
        example: {
          de: '2,4 + 1,75 = 2,40 + 1,75 = 4,15   |   4,5 − 1,25 = 4,50 − 1,25 = 3,25',
          en: '2.4 + 1.75 = 2.40 + 1.75 = 4.15   |   4.5 − 1.25 = 4.50 − 1.25 = 3.25',
        },
      },
      {
        text: {
          de: 'Bei MALNEHMEN: Rechne erst ganz ohne Komma! Zähle dann ALLE Nachkommastellen beider Zahlen zusammen und setze das Komma von rechts ab. (Bei · 10 rutscht das Komma einfach 1 Stelle nach rechts!)',
          en: 'For MULTIPLYING: ignore the decimal points and multiply as whole numbers first! Then count the TOTAL decimal places across both numbers and place the dot from the right. (For × 10, just shift 1 step right!)',
        },
        example: {
          de: '2,4 · 3 → 24 · 3 = 72 → 7,2   |   1,2 · 1,5 → 12 · 15 = 180 → 2 Stellen → 1,8',
          en: '2.4 × 3 → 24 × 3 = 72 → 7.2   |   1.2 × 1.5 → 12 × 15 = 180 → 2 places → 1.8',
        },
      },
    ],
    fairyCheckNote: {
      de: 'Lumia richtet die Kommas aus: „Bei Plus & Minus Komma unter Komma — bei Mal erst ohne Komma rechnen und Nachkommastellen zählen!“',
      en: 'Lumia aligns the dots: “Line up dots for + and − — for ×, multiply without dots first, then count total decimal places!”',
    },
    generate(intensity: IntensityLevel) {
      if (intensity === -1) {
        const a = randInt(11, 48) / 10;
        const b = randInt(11, 39) / 10;
        const sum = Math.round((a + b) * 10) / 10;
        return {
          prompt: { de: 'Addiere die Dezimalzahlen!', en: 'Add the decimals!' },
          expression: {
            de: `${deDec(a, 1)} + ${deDec(b, 1)} = ?`,
            en: `${enDec(a, 1)} + ${enDec(b, 1)} = ?`,
          },
          expected: { kind: 'decimal', numberValue: sum },
          hint: {
            de: 'Addiere erst die Ganzen, dann die Zehntel!',
            en: 'Add the whole parts first, then the tenths!',
          },
          expectedSeconds: 13,
        };
      }
      if (intensity === 0) {
        const a = randInt(35, 85) / 10;
        const b = randInt(12, Math.round(a * 10) - 8) / 10;
        const diff = Math.round((a - b) * 10) / 10;
        return {
          prompt: { de: 'Subtrahiere die Dezimalzahlen!', en: 'Subtract the decimals!' },
          expression: {
            de: `${deDec(a, 1)} − ${deDec(b, 1)} = ?`,
            en: `${enDec(a, 1)} − ${enDec(b, 1)} = ?`,
          },
          expected: { kind: 'decimal', numberValue: diff },
          hint: { de: 'Komma unter Komma ausrichten!', en: 'Align the decimal points!' },
          expectedSeconds: 14,
        };
      }
      const a = randInt(12, 65) / 10;
      const mult = intensity === 1 ? pickOne([2, 3, 4, 10]) : pickOne([0.5, 1.5, 2.5, 3.5]);
      const prod = Math.round(a * mult * 100) / 100;
      return {
        prompt: { de: 'Multipliziere die Dezimalzahl!', en: 'Multiply the decimal!' },
        expression: {
          de: `${deDec(a)} · ${deDec(mult)} = ?`,
          en: `${enDec(a)} × ${enDec(mult)} = ?`,
        },
        expected: { kind: 'decimal', numberValue: prod },
        hint: {
          de: 'Rechne erst ohne Komma, zähle dann alle Nachkommastellen zusammen!',
          en: 'Multiply ignoring decimals first, then count total decimal places!',
        },
        expectedSeconds: 17,
      };
    },
  },
  {
    id: 'g6-area-tri-para',
    grade: 6,
    branch: 'geometry',
    lehrplanRef: 'M6 LB 2.1',
    requires: ['g5-area-units', 'g5-angle-arc'],
    name: { de: 'Dreiecks-Klinge', en: 'Triangle Blade' },
    topic: { de: 'Kl. 6 · Fläche von Dreieck & Parallelogramm', en: 'Gr. 6 · Triangle & Parallelogram Area' },
    teacherName: TEACHERS.silas.name,
    teacherShop: TEACHERS.silas.shop,
    basePower: 48,
    accentColor: '#ffd25a',
    explanationCards: [
      {
        text: {
          de: 'Ein Parallelogramm lässt sich an einer Ecke abschneiden und drüben ankleben → ein Rechteck! Darum ist die Fläche Grundlinie g mal SENKRECHTE Höhe h (nicht die schräge Seite): A = g · h!',
          en: 'Slice a corner off a parallelogram and slide it to the other side → a rectangle! So area is base b times PERPENDICULAR height h (straight up at 90°, not the slanted edge): A = b × h!',
        },
        example: {
          de: 'g = 6 cm, h = 4 cm   →   A = 6 · 4 = 24 cm²',
          en: 'b = 6 cm, h = 4 cm   →   A = 6 × 4 = 24 cm²',
        },
        diagram: { kind: 'polygon-area', shape: 'parallelogram', baseLabel: 'g = 6 cm', heightLabel: 'h = 4 cm' },
      },
      {
        text: {
          de: 'Ein Dreieck ist genau ein HALBES Parallelogramm! Darum gilt mit Grundlinie g und senkrechter Höhe h: A = ½ · g · h — erst malnehmen, dann durch 2 teilen!',
          en: 'A triangle is exactly HALF a parallelogram! So with base b and perpendicular height h: A = ½ × b × h — multiply first, then divide by 2!',
        },
        example: {
          de: 'g = 8 cm, h = 5 cm   →   8 · 5 = 40   →   40 : 2 = 20 cm²',
          en: 'b = 8 cm, h = 5 cm   →   8 × 5 = 40   →   40 ÷ 2 = 20 cm²',
        },
        diagram: { kind: 'polygon-area', shape: 'triangle', baseLabel: 'g = 8 cm', heightLabel: 'h = 5 cm' },
      },
    ],
    fairyCheckNote: {
      de: 'Lumia halbiert ein Papier-Rechteck diagonal: „Jedes Dreieck ist genau die Hälfte von g · h!“',
      en: 'Lumia cuts a paper rectangle diagonally: “Every triangle is exactly half of b × h!”',
    },
    generate(intensity: IntensityLevel) {
      if (intensity === -1) {
        const g = randInt(4, 10);
        const h = randInt(3, 8);
        return {
          prompt: { de: 'Berechne die Fläche des Parallelogramms (A = g · h)!', en: 'Find the area of the parallelogram (A = b × h)!' },
          expression: {
            de: `g = ${g} cm, h = ${h} cm → A = ?`,
            en: `b = ${g} cm, h = ${h} cm → A = ?`,
          },
          expected: { kind: 'integer', numberValue: g * h, unit: 'cm²' },
          hint: { de: `Parallelogramm: einfach g · h = ${g} · ${h}!`, en: `Parallelogram: simply b × h = ${g} × ${h}!` },
          diagram: { kind: 'polygon-area', shape: 'parallelogram', baseLabel: `g = ${g} cm`, heightLabel: `h = ${h} cm` },
          expectedSeconds: 12,
        };
      }
      const g = randInt(2, intensity === 2 ? 9 : 6) * 2; // even so ½*g*h is integer
      const h = randInt(3, intensity === 2 ? 11 : 8);
      const area = (g * h) / 2;
      return {
        prompt: { de: 'Berechne die Fläche des Dreiecks (A = ½ · g · h)!', en: 'Find the area of the triangle (A = ½ × b × h)!' },
        expression: {
          de: `Dreieck: g = ${g} cm, h = ${h} cm → A = ?`,
          en: `Triangle: b = ${g} cm, h = ${h} cm → A = ?`,
        },
        expected: { kind: 'integer', numberValue: area, unit: 'cm²' },
        hint: {
          de: `Erst ${g} · ${h} = ${g * h}, dann halbieren (durch 2 teilen)!`,
          en: `First ${g} × ${h} = ${g * h}, then divide by 2!`,
        },
        diagram: { kind: 'polygon-area', shape: 'triangle', baseLabel: `g = ${g} cm`, heightLabel: `h = ${h} cm` },
        expectedSeconds: 15,
      };
    },
  },
  {
    id: 'g6-volume',
    grade: 6,
    branch: 'geometry',
    lehrplanRef: 'M6 LB 2.2',
    requires: ['g5-surface-area'],
    name: { de: 'Quader-Tresor', en: 'Cuboid Vault' },
    topic: { de: 'Kl. 6 · Volumen von Würfel & Quader', en: 'Gr. 6 · Volume of Cubes & Cuboids' },
    teacherName: TEACHERS.silas.name,
    teacherShop: TEACHERS.silas.shop,
    basePower: 48,
    accentColor: '#ff9f43',
    explanationCards: [
      {
        text: {
          de: 'Das Volumen V misst, wie viele 1×1×1-Würfel in eine Kiste (Quader) passen: Länge · Breite · Höhe → V = a · b · c!',
          en: 'Volume V counts how many 1×1×1 unit cubes fit inside a box (cuboid): length × width × height → V = l × w × h!',
        },
        example: {
          de: '4 cm · 3 cm · 2 cm = 12 · 2 = 24 cm³',
          en: '4 cm × 3 cm × 2 cm = 12 × 2 = 24 cm³',
        },
        diagram: { kind: 'solid-3d', solid: 'cuboid', dimA: '4 cm', dimB: '3 cm', dimC: '2 cm' },
      },
      {
        text: {
          de: 'Bei einem Würfel sind alle drei Kanten gleich lang (a): V = a · a · a = a³!',
          en: 'For a cube, all three edges have the same length (a): V = a × a × a = a³!',
        },
        example: {
          de: 'a = 3 cm   →   V = 3 · 3 · 3 = 27 cm³',
          en: 'a = 3 cm   →   V = 3 × 3 × 3 = 27 cm³',
        },
        diagram: { kind: 'solid-3d', solid: 'cube', dimA: '3 cm' },
      },
    ],
    fairyCheckNote: {
      de: 'Lumia stapelt Zauberwürfel: „Erst die Grundfläche (a · b), dann mal die Höhe c — fertig ist das Volumen!“',
      en: 'Lumia stacks magic cubes: “Base area (l × w) first, then multiply by height h — that’s volume!”',
    },
    generate(intensity: IntensityLevel) {
      if (intensity === -1) {
        const a = randInt(2, 5);
        return {
          prompt: { de: 'Berechne das Volumen des Würfels (V = a³)!', en: 'Find the volume of the cube (V = a³)!' },
          expression: { de: `Würfel: a = ${a} cm → V = ?`, en: `Cube: a = ${a} cm → V = ?` },
          expected: { kind: 'integer', numberValue: a * a * a, unit: 'cm³' },
          hint: { de: `${a} · ${a} · ${a}.`, en: `${a} × ${a} × ${a}.` },
          diagram: { kind: 'solid-3d', solid: 'cube', dimA: `${a} cm` },
          expectedSeconds: 13,
        };
      }
      const a = randInt(2, intensity === 2 ? 9 : 6);
      const b = randInt(2, intensity === 2 ? 7 : 5);
      const c = randInt(2, intensity === 2 ? 6 : 5);
      return {
        prompt: { de: 'Berechne das Volumen des Quaders (V = a · b · c)!', en: 'Calculate the cuboid volume (V = l × w × h)!' },
        expression: `${a} cm × ${b} cm × ${c} cm → V = ?`,
        expected: { kind: 'integer', numberValue: a * b * c, unit: 'cm³' },
        hint: {
          de: `Erst Grundfläche ${a} · ${b} = ${a * b}, dann mal Höhe ${c}!`,
          en: `First base area ${a} × ${b} = ${a * b}, then × height ${c}!`,
        },
        diagram: { kind: 'solid-3d', solid: 'cuboid', dimA: `${a} cm`, dimB: `${b} cm`, dimC: `${c} cm` },
        expectedSeconds: 15,
      };
    },
  },
  {
    id: 'g6-percent',
    grade: 6,
    branch: 'fractions',
    lehrplanRef: 'M6 LB 3',
    requires: ['g6-equiv-frac'],
    name: { de: 'Hundertstel-Glanz', en: 'Percent Gleam' },
    topic: { de: 'Kl. 6 · Prozentrechnung Grundlagen', en: 'Gr. 6 · Percentages (Out of 100)' },
    teacherName: TEACHERS.barnabas.name,
    teacherShop: TEACHERS.barnabas.shop,
    basePower: 52,
    accentColor: '#ffd25a',
    explanationCards: [
      {
        text: {
          de: 'Prozent (%) bedeutet einfach „von Hundert“! Die wichtigsten Merksätze sparst du dir im Kopf: 50 % ist die Hälfte, 25 % ist ein Viertel und 10 % heißt einfach durch 10 teilen!',
          en: 'Percent (%) literally means “out of 100”! Keep these mental shortcuts handy: 50% is half, 25% is a quarter, and 10% just means divide by 10!',
        },
        example: {
          de: '50 % = 1/2   |   25 % = 1/4   |   10 % = 1/10',
          en: '50% = 1/2   |   25% = 1/4   |   10% = 1/10',
        },
      },
      {
        text: {
          de: 'Mit dem 10%-Trick knackst du fast jede Aufgabe! Finde erst 10 % (durch 10 teilen) und vervielfache das Ergebnis.',
          en: 'The 10% trick unlocks almost any percentage! Find 10% first (divide by 10) and multiply up.',
        },
        example: {
          de: '10 % von 80 = 8   →   30 % von 80 = 3 · 8 = 24',
          en: '10% of 80 = 8   →   30% of 80 = 3 × 8 = 24',
        },
        diagram: { kind: 'percent-bar', pct: 30, totalLabel: '80', partLabel: '24' },
      },
      {
        text: {
          de: 'Für 15 % oder 75 % zerlegst du geschickt: 5 % ist genau die Hälfte von 10 %, und 75 % sind 3/4! Und willst du den PROZENTSATZ p % finden, erweitere den Bruch einfach auf Hundertstel!',
          en: 'For 15% or 75%, split smartly: 5% is half of 10%, and 75% is 3/4! And to find the PERCENTAGE RATE p%, simply scale the fraction up to out of 100!',
        },
        example: {
          de: '15 % von 60 = 6 + 3 = 9   |   12 von 20 = 12/20 = 60/100 = 60 %',
          en: '15% of 60 = 6 + 3 = 9   |   12 of 20 = 12/20 = 60/100 = 60%',
        },
      },
    ],
    fairyCheckNote: {
      de: 'Lumia strahlt: „10 % finden (durch 10), 5 % halbieren, oder auf Hundertstel erweitern — Prozentrechnen ist kinderleicht!“',
      en: 'Lumia grins: “Find 10% (divide by 10), halve for 5%, or scale to 100 — percentages are super clean!”',
    },
    generate(intensity: IntensityLevel) {
      if (intensity === -1) {
        const pct = pickOne([50, 25, 10]);
        const base = pct === 25 ? pickOne([20, 40, 80, 100]) : pickOne([20, 40, 60, 80, 100]);
        return {
          prompt: { de: 'Berechne den Prozentwert!', en: 'Find the percentage value!' },
          expression: { de: `${pct} % von ${base} = ?`, en: `${pct}% of ${base} = ?` },
          expected: { kind: 'integer', numberValue: (base * pct) / 100 },
          hint: {
            de: pct === 50 ? '50 % ist die Hälfte!' : pct === 25 ? '25 % ist ein Viertel (: 4)!' : '10 % heißt durch 10 teilen!',
            en: pct === 50 ? '50% is half!' : pct === 25 ? '25% is one quarter (÷ 4)!' : '10% means divide by 10!',
          },
          diagram: { kind: 'percent-bar', pct, totalLabel: `${base}`, partLabel: '?' },
          expectedSeconds: 12,
        };
      }
      if (intensity === 0) {
        const pct = pickOne([20, 30, 40, 60, 70, 80]);
        const base = pickOne([50, 60, 80, 120, 150, 200]);
        return {
          prompt: { de: 'Nutze den 10%-Trick!', en: 'Use the 10% trick!' },
          expression: { de: `${pct} % von ${base} = ?`, en: `${pct}% of ${base} = ?` },
          expected: { kind: 'integer', numberValue: (base * pct) / 100 },
          hint: {
            de: `10 % von ${base} sind ${base / 10}. Mal ${pct / 10}!`,
            en: `10% of ${base} is ${base / 10}. Multiply by ${pct / 10}!`,
          },
          diagram: { kind: 'percent-bar', pct, totalLabel: `${base}`, partLabel: '?' },
          expectedSeconds: 14,
        };
      }
      if (intensity === 1) {
        const pct = pickOne([15, 25, 35, 75]);
        const base = pickOne([40, 80, 120, 200]);
        return {
          prompt: { de: 'Zerlege geschickt in 10 % + 5 % oder Viertel!', en: 'Split neatly into 10% + 5% or quarters!' },
          expression: { de: `${pct} % von ${base} = ?`, en: `${pct}% of ${base} = ?` },
          expected: { kind: 'integer', numberValue: (base * pct) / 100 },
          hint:
            pct === 75
              ? {
                  de: `75 % = 3/4: Erst durch 4 (= ${base / 4}), dann mal 3!`,
                  en: `75% = 3/4: divide by 4 (= ${base / 4}), then multiply by 3!`,
                }
              : pct === 25
                ? { de: `25 % = 1/4: Teile ${base} durch 4!`, en: `25% = 1/4: divide ${base} by 4!` }
                : {
                    de: `10 % sind ${base / 10} und 5 % sind die Hälfte (${base / 20}).`,
                    en: `10% is ${base / 10} and 5% is half of that (${base / 20}).`,
                  },
          diagram: { kind: 'percent-bar', pct, totalLabel: `${base}`, partLabel: '?' },
          expectedSeconds: 18,
        };
      }
      const base = pickOne([20, 25, 40, 50]);
      const part = randInt(1, 4) * (base / 5);
      const pct = Math.round((part / base) * 100);
      return {
        prompt: { de: 'Wie viel Prozent sind das?', en: 'What percentage is this?' },
        expression: { de: `${part} von ${base} = ? %`, en: `${part} of ${base} = ?%` },
        expected: { kind: 'integer', numberValue: pct, unit: '%' },
        hint: {
          de: `Erweitere ${part}/${base} auf Hundertstel (mal ${100 / base})!`,
          en: `Scale ${part}/${base} up to out of 100 (multiply by ${100 / base})!`,
        },
        diagram: { kind: 'percent-bar', pct, totalLabel: `${base}`, partLabel: `${part}`, hidePct: true },
        expectedSeconds: 18,
      };
    },
  },
  {
    id: 'g6-data-relfreq',
    grade: 6,
    branch: 'logic',
    lehrplanRef: 'M6 LB 3',
    requires: ['g6-equiv-frac', 'g4-spinner-chance'],
    trains: ['g4-spinner-chance'],
    name: { de: 'Häufigkeits-Kompass', en: 'Frequency Compass' },
    topic: { de: 'Kl. 6 · Relative Häufigkeit & Daten', en: 'Gr. 6 · Relative Frequency & Data' },
    teacherName: TEACHERS.vander.name,
    teacherShop: TEACHERS.vander.shop,
    basePower: 50,
    accentColor: '#c578ff',
    explanationCards: [
      {
        text: {
          de: 'Die RELATIVE HÄUFIGKEIT (kurz h) vergleicht Treffer mit allen Versuchen: h = Treffer / alle Versuche! Du kannst sie als gekürzten Bruch oder in Prozent schreiben.',
          en: 'RELATIVE FREQUENCY (written h) compares hits to total trials: h = hits / total trials! You can write it as a simplified fraction or as a percentage.',
        },
        example: {
          de: '6 Treffer bei 20 Würfen   →   h = 6/20 = 3/10 = 30 %',
          en: '6 hits out of 20 throws   →   h = 6/20 = 3/10 = 30%',
        },
      },
      {
        text: {
          de: 'Um in Prozent umzuwandeln, erweitere Zähler und Nenner so, dass unten 100 steht!',
          en: 'To convert to percent, multiply top and bottom by the same factor so the denominator becomes 100!',
        },
        example: {
          de: '3/25 = (3 · 4) / (25 · 4) = 12/100 = 12 %',
          en: '3/25 = (3 × 4) / (25 × 4) = 12/100 = 12%',
        },
      },
    ],
    fairyCheckNote: {
      de: 'Lumia notiert: „Relative Häufigkeit = Treffer durch Gesamtanzahl — und auf Hundertstel für Prozent!“',
      en: 'Lumia jots down: “Relative frequency = hits divided by total — scale to 100 for percent!”',
    },
    generate(intensity: IntensityLevel) {
      if (intensity <= 0) {
        const total = pickOne([10, 20, 25, 50]);
        const hits = randInt(2, Math.min(total - 2, intensity === -1 ? total / 2 : total - 3));
        const pct = Math.round((hits / total) * 100);
        return {
          prompt: {
            de: `Bei ${total} Zauberwürfen gab es ${hits} Treffer. Relative Häufigkeit in %?`,
            en: `Out of ${total} magic casts, ${hits} were critical hits. Relative frequency in %?`,
          },
          expression: { de: `${hits} / ${total} = ? %`, en: `${hits} / ${total} = ?%` },
          expected: { kind: 'integer', numberValue: pct, unit: '%' },
          hint: {
            de: `Erweitere auf 100: mal ${100 / total} → ${hits} · ${100 / total} %!`,
            en: `Scale denominator to 100: multiply by ${100 / total} → ${hits} × ${100 / total}%!`,
          },
          expectedSeconds: 14,
        };
      }
      // Return simplified fraction for non-100-friendly denominators!
      const total = pickOne(intensity === 1 ? [12, 15, 16, 18] : [24, 30, 36]);
      const hits = randInt(3, total - 3);
      const g = gcd(hits, total);
      return {
        prompt: {
          de: `${hits} von ${total} Dorfbewohnern mögen Kürbissuppe. Gib die relative Häufigkeit als gekürzten Bruch an!`,
          en: `${hits} out of ${total} villagers love pumpkin soup. Give the relative frequency as a simplified fraction!`,
        },
        expression: { de: `h = ${hits} / ${total} = ? / ?`, en: `Rel. freq. h = ${hits} / ${total} = ? / ?` },
        expected: { kind: 'fraction', num: hits / g, den: total / g },
        hint: {
          de: g > 1 ? `Kürze Zähler und Nenner durch ${g}!` : `Schon vollständig gekürzt: ${hits}/${total}.`,
          en: g > 1 ? `Divide both top and bottom by ${g}!` : `Already simplified: ${hits}/${total}.`,
        },
        expectedSeconds: 16,
      };
    },
  },
  {
    id: 'g6-frac-decimal',
    grade: 6,
    branch: 'fractions',
    lehrplanRef: 'M6 LB 1.2',
    lehrplanSecondaryRefs: ['M6 LB 1.1'],
    requires: ['g6-equiv-frac', 'g6-decimals'],
    trains: ['g6-decimals'],
    name: { de: 'Bruch-Komma-Brücke', en: 'Fraction-Decimal Bridge' },
    topic: { de: 'Kl. 6 · Brüche in Dezimalzahlen umwandeln', en: 'Gr. 6 · Converting Fractions to Decimals' },
    teacherName: TEACHERS.morganna.name,
    teacherShop: TEACHERS.morganna.shop,
    basePower: 49,
    accentColor: '#c578ff',
    explanationCards: [
      {
        text: {
          de: 'Brüche und Dezimalzahlen sind zwei Sprachen für dieselbe Zahl! Erweitere einfach auf den Nenner 10, 100 oder 1000 — dann liest du die Dezimalzahl direkt ab.',
          en: 'Fractions and decimals are two languages for the same number! Scale the denominator to 10, 100, or 1000 — then read the decimal straight off.',
        },
        example: {
          de: '1/4 = 25/100 = 0,25   |   3/20 = 15/100 = 0,15',
          en: '1/4 = 25/100 = 0.25   |   3/20 = 15/100 = 0.15',
        },
      },
      {
        text: {
          de: 'Merke dir die schnellen Achtel-Brücken (1/8 = 0,125 → 3/8 = 0,375 → 5/8 = 0,625)! Und bei unechten Brüchen (Zähler > Nenner) ziehst du erst die Ganzen heraus: 5/4 = 1 + 1/4 = 1,25.',
          en: 'Keep the handy eighth-bridges in mind (1/8 = 0.125 → 3/8 = 0.375 → 5/8 = 0.625)! And for improper fractions (top > bottom), pull out the whole first: 5/4 = 1 + 1/4 = 1.25.',
        },
        example: {
          de: '3/8 = 0,375   |   5/4 = 1 + 1/4 = 1,25',
          en: '3/8 = 0.375   |   5/4 = 1 + 1/4 = 1.25',
        },
      },
    ],
    fairyCheckNote: {
      de: 'Lumia baut Zahlenbrücken: „Auf 10, 100 oder 1000 erweitern — schon verwandelt sich jeder Bruch in eine Kommazahl!“',
      en: 'Lumia builds number bridges: “Scale the bottom to 10, 100, or 1000 — every fraction turns cleanly into a decimal!”',
    },
    generate(intensity: IntensityLevel) {
      const table: [string, number][] =
        intensity === -1
          ? [
              ['1/2', 0.5],
              ['1/4', 0.25],
              ['3/4', 0.75],
              ['1/5', 0.2],
              ['3/5', 0.6],
            ]
          : intensity === 0
            ? [
                ['2/5', 0.4],
                ['4/5', 0.8],
                ['3/10', 0.3],
                ['7/10', 0.7],
                ['3/20', 0.15],
                ['7/20', 0.35],
                ['9/20', 0.45],
              ]
            : intensity === 1
              ? [
                  ['1/8', 0.125],
                  ['3/8', 0.375],
                  ['5/8', 0.625],
                  ['7/8', 0.875],
                  ['3/25', 0.12],
                  ['7/25', 0.28],
                ]
              : [
                  ['3/2', 1.5],
                  ['5/4', 1.25],
                  ['7/4', 1.75],
                  ['6/5', 1.2],
                  ['7/5', 1.4],
                  ['9/8', 1.125],
                  ['11/8', 1.375],
                  ['23/20', 1.15],
                ];
      const [frac, dec] = pickOne(table);
      return {
        prompt: {
          de: intensity === 2 ? 'Schreibe den unechten Bruch als Dezimalzahl!' : 'Schreibe den Bruch als Dezimalzahl!',
          en: intensity === 2 ? 'Write the improper fraction as a decimal!' : 'Write the fraction as a decimal!',
        },
        expression: `${frac} = ?`,
        expected: { kind: 'decimal', numberValue: dec },
        hint: {
          de:
            intensity === 2
              ? 'Spalte erst das Ganze ab (z.B. 5/4 = 1 + 1/4) und wandle den Restbruch um!'
              : 'Erweitere auf Zehntel (10), Hundertstel (100) oder Tausendstel (1000)!',
          en:
            intensity === 2
              ? 'Pull out the whole first (e.g. 5/4 = 1 + 1/4), then convert the remaining fraction!'
              : 'Scale the denominator up to 10, 100, or 1000!',
        },
        expectedSeconds: intensity <= 0 ? 13 : 16,
      };
    },
  },
  {
    id: 'g6-signed-decimals',
    grade: 6,
    branch: 'fractions',
    lehrplanRef: 'M6 LB 1.3',
    lehrplanSecondaryRefs: ['M6 LB 1.2'],
    requires: ['g6-decimals', 'g5-integers'],
    trains: ['g5-integers', 'g6-decimals'],
    name: { de: 'Frost-Dezimalen', en: 'Frost Decimals' },
    topic: { de: 'Kl. 6 · Negative Dezimalzahlen (+ & −)', en: 'Gr. 6 · Negative Decimals (+ & −)' },
    teacherName: TEACHERS.morganna.name,
    teacherShop: TEACHERS.morganna.shop,
    basePower: 51,
    accentColor: '#7eb6ff',
    explanationCards: [
      {
        text: {
          de: 'Auch Dezimalzahlen liegen auf der Zahlengeraden — links von 0 im Minus! Springst du mit Plus über die 0 hinweg, machst du erst den Schritt bis zur 0 und gehst dann den Rest ins Plus weiter.',
          en: 'Decimals sit on the number line too — negative to the left of 0! When adding crosses zero, hop up to 0 first, then keep going the remaining distance into positive territory.',
        },
        example: {
          de: '−0,5 + 1,25   →   erst +0,5 bis 0, dann +0,75   →   +0,75',
          en: '−0.5 + 1.25   →   +0.5 to 0, then +0.75 more   →   +0.75',
        },
      },
      {
        text: {
          de: 'Reicht dein Plus-Sprung nicht bis zur 0, bleibst du negativ — zieh die kleinere Zahl von der größeren ab und behalte das Minus! Und bei Minus gehst du auf der Zahlengeraden noch weiter nach links.',
          en: 'If your plus hop doesn’t reach 0, you stay negative — subtract the smaller distance from the larger and keep the minus! And subtracting moves even farther left.',
        },
        example: {
          de: '−2,25 + 0,75 = −1,5   |   −1,5 − 0,75 = −2,25',
          en: '−2.25 + 0.75 = −1.5   |   −1.5 − 0.75 = −2.25',
        },
      },
    ],
    fairyCheckNote: {
      de: 'Lumia hüpft über Eis-Zahlen: „Bei negativen Kommazahlen immer erst bis zur 0 denken — Plus geht rechts, Minus geht links!“',
      en: 'Lumia hops across ice decimals: “Use 0 as your stepping stone — plus moves right, minus moves left!”',
    },
    generate(intensity: IntensityLevel) {
      if (intensity === -1) {
        const a = -pickOne([0.5, 1.0, 1.5]);
        const b = pickOne([1.5, 2.0, 2.5, 3.0]);
        const ans = Math.round((a + b) * 100) / 100;
        return {
          prompt: { de: 'Springe mit Plus über die 0!', en: 'Hop across zero with decimals!' },
          expression: { de: `${deDec(a)} + ${deDec(b)} = ?`, en: `${enDec(a)} + ${enDec(b)} = ?` },
          expected: { kind: 'decimal', numberValue: ans, allowNegative: true },
          hint: {
            de: `Starte bei ${deDec(a)}: Erst ${deDec(-a)} bis zur 0, dann den Rest nach rechts!`,
            en: `Start at ${enDec(a)}: hop ${enDec(-a)} to 0, then continue right!`,
          },
          expectedSeconds: 13,
        };
      }
      if (intensity === 0) {
        const a = -pickOne([0.5, 0.75, 1.25, 1.5]);
        const b = pickOne([1.75, 2.0, 2.25, 2.5, 3.25]);
        const ans = Math.round((a + b) * 100) / 100;
        return {
          prompt: { de: 'Rechne mit negativen Dezimalzahlen (über die 0)!', en: 'Add across zero with negative decimals!' },
          expression: { de: `${deDec(a)} + ${deDec(b)} = ?`, en: `${enDec(a)} + ${enDec(b)} = ?` },
          expected: { kind: 'decimal', numberValue: ans, allowNegative: true },
          hint: {
            de: `Starte bei ${deDec(a)}: Erst ${deDec(-a)} bis zur 0, dann den Rest nach rechts!`,
            en: `Start at ${enDec(a)}: hop ${enDec(-a)} to 0, then continue right!`,
          },
          expectedSeconds: 15,
        };
      }
      if (intensity === 1) {
        const a = -pickOne([2.25, 2.5, 3.25, 3.5]);
        const b = pickOne([0.5, 0.75, 1.25, 1.5]);
        const ans = Math.round((a + b) * 100) / 100;
        return {
          prompt: { de: 'Addiere — das Ergebnis bleibt im Minus!', en: 'Add — the result stays negative!' },
          expression: { de: `${deDec(a)} + ${deDec(b)} = ?`, en: `${enDec(a)} + ${enDec(b)} = ?` },
          expected: { kind: 'decimal', numberValue: ans, allowNegative: true },
          hint: {
            de: `Starte bei ${deDec(a)} und geh ${deDec(b)} nach rechts — du bleibst links von 0!`,
            en: `Start at ${enDec(a)} and move ${enDec(b)} right — you still stay left of 0!`,
          },
          expectedSeconds: 16,
        };
      }
      const a = pickOne([-0.5, -1.25, -1.5, 0.5, 0.75]);
      const b = pickOne([1.25, 1.5, 2.25]);
      const ans = Math.round((a - b) * 100) / 100;
      return {
        prompt: { de: 'Subtrahiere die rationalen Dezimalzahlen!', en: 'Subtract the signed decimals!' },
        expression: { de: `${deDec(a)} − ${deDec(b)} = ?`, en: `${enDec(a)} − ${enDec(b)} = ?` },
        expected: { kind: 'decimal', numberValue: ans, allowNegative: true },
        hint: {
          de: `Starte bei ${deDec(a)} auf der Zahlengeraden und geh ${deDec(b)} nach links!`,
          en: `Start at ${enDec(a)} on the number line and move ${enDec(b)} to the left!`,
        },
        expectedSeconds: 18,
      };
    },
  },
  {
    id: 'g6-trapezoid-comp',
    grade: 6,
    branch: 'geometry',
    lehrplanRef: 'M6 LB 2.1',
    requires: ['g6-area-tri-para'],
    trains: ['g6-area-tri-para', 'g4-area-perim'],
    name: { de: 'Trapez-Baumeister', en: 'Trapezoid Builder' },
    topic: { de: 'Kl. 6 · Trapez & zusammengesetzte Flächen', en: 'Gr. 6 · Trapezoid & Composite Areas' },
    teacherName: TEACHERS.silas.name,
    teacherShop: TEACHERS.silas.shop,
    basePower: 51,
    accentColor: '#ff9f43',
    explanationCards: [
      {
        text: {
          de: 'Ein TRAPEZ hat zwei parallele Seiten a und c im senkrechten Abstand h. Nimm die mittlere Breite ½ · (a + c) — also genau den Durchschnitt von a und c — und multipliziere mit der Höhe h!',
          en: 'A TRAPEZOID has two parallel sides a and c separated by perpendicular height h. Take the average width ½ × (a + c) and multiply by height h!',
        },
        example: {
          de: 'a = 6, c = 4, h = 5   →   ½ · (6 + 4) · 5 = 5 · 5 = 25 cm²',
          en: 'a = 6, c = 4, h = 5   →   ½ × (6 + 4) × 5 = 5 × 5 = 25 cm²',
        },
        diagram: { kind: 'polygon-area', shape: 'trapezoid', baseLabel: 'a = 6', topLabel: 'c = 4', heightLabel: 'h = 5' },
      },
      {
        text: {
          de: 'Zusammengesetzte Flächen (z.B. ein L-förmiger Raum) zerlegst du einfach in 2 Rechtecke — oder nimmst das große Rechteck minus die ausgeschnittene Ecke!',
          en: 'For composite L-shaped rooms, split into 2 rectangles — or take the big rectangle minus the cutout corner!',
        },
        example: {
          de: '(8 m · 6 m) − (3 m · 2 m) = 48 − 6 = 42 m²',
          en: '(8 m × 6 m) − (3 m × 2 m) = 48 − 6 = 42 m²',
        },
        diagram: { kind: 'rectangle-area', width: 8, height: 6, unit: 'm', ask: 'area', cutoutW: 3, cutoutH: 2 },
      },
    ],
    fairyCheckNote: {
      de: 'Lumia zeichnet ein Trapez: „Die parallelen Seiten a + c addieren, mal Höhe h, und durch 2 teilen!“',
      en: 'Lumia draws a trapezoid: “Add parallel sides a + c, multiply by height h, and divide by 2!”',
    },
    generate(intensity: IntensityLevel) {
      if (intensity <= 1) {
        const a = randInt(5, 11);
        const c = a % 2 === 0 ? randInt(2, 4) * 2 : randInt(1, 4) * 2 + 1; // ensure a+c is even!
        const h = randInt(3, intensity === -1 ? 5 : 8);
        const area = ((a + c) / 2) * h;
        return {
          prompt: {
            de: 'Berechne den Flächeninhalt des Trapezes: A = ½ · (a + c) · h!',
            en: 'Calculate the trapezoid area: A = ½ × (a + c) × h!',
          },
          expression: `a = ${a} cm, c = ${c} cm, h = ${h} cm → A = ?`,
          expected: { kind: 'integer', numberValue: area, unit: 'cm²' },
          hint: {
            de: `Erst a + c = ${a + c}, halbieren = ${(a + c) / 2}, dann mal h (${h})!`,
            en: `First a + c = ${a + c}, halve it = ${(a + c) / 2}, then multiply by h (${h})!`,
          },
          diagram: { kind: 'polygon-area', shape: 'trapezoid', baseLabel: `a = ${a} cm`, topLabel: `c = ${c} cm`, heightLabel: `h = ${h} cm` },
          expectedSeconds: 17,
        };
      }
      // Composite shape (big rectangle minus cutout!)
      const bigW = randInt(8, 12);
      const bigH = randInt(6, 10);
      const cutW = randInt(2, 4);
      const cutH = randInt(2, 4);
      const area = bigW * bigH - cutW * cutH;
      return {
        prompt: {
          de: 'Zusammengesetzte Fläche: Großes Rechteck minus ausgeschnittene Ecke!',
          en: 'Composite area: big rectangle minus corner cutout!',
        },
        expression: `(${bigW} m × ${bigH} m) − (${cutW} m × ${cutH} m) = ? m²`,
        expected: { kind: 'integer', numberValue: area, unit: 'm²' },
        hint: {
          de: `Großes Rechteck = ${bigW * bigH} m², Ecke = ${cutW * cutH} m². Jetzt abziehen!`,
          en: `Big rectangle = ${bigW * bigH} m², cutout = ${cutW * cutH} m². Subtract!`,
        },
        diagram: { kind: 'rectangle-area', width: bigW, height: bigH, unit: 'm', ask: 'area', cutoutW: cutW, cutoutH: cutH },
        expectedSeconds: 18,
      };
    },
  },
  {
    id: 'g6-volume-units',
    grade: 6,
    branch: 'measures',
    lehrplanRef: 'M6 LB 2.2',
    requires: ['g6-volume', 'g5-area-units'],
    name: { de: 'Liter-Kessel', en: 'Liter Cauldron' },
    topic: { de: 'Kl. 6 · Volumeneinheiten & Liter (m³, dm³ = L, cm³ = ml)', en: 'Gr. 6 · Volume Units & Liters (×1000)' },
    teacherName: TEACHERS.morganna.name,
    teacherShop: TEACHERS.morganna.shop,
    basePower: 50,
    accentColor: '#62ffd0',
    explanationCards: [
      {
        text: {
          de: 'Bei VOLUMEN ist die Hochzahl 3 — darum ist die Umrechnungszahl 10 · 10 · 10 = 1000 (3 Nullen pro Schritt)!',
          en: 'For VOLUME the exponent is 3 — so the conversion factor is 10 × 10 × 10 = 1000 (3 zeros per step)!',
        },
        example: {
          de: '1 m³ = 1000 dm³   |   1 dm³ = 1000 cm³',
          en: '1 m³ = 1000 dm³   |   1 dm³ = 1000 cm³',
        },
      },
      {
        text: {
          de: 'Der wichtigste Alltags-Zauber: 1 dm³ ist genau 1 Liter (1 L) und 1 cm³ ist 1 Milliliter (1 ml) — also hat 1 L genau 1000 ml! Ein Aquarium von 5 dm × 3 dm × 4 dm fasst 60 dm³ = 60 L.',
          en: 'The best everyday bridge: 1 dm³ is exactly 1 Liter (1 L) and 1 cm³ is 1 milliliter (1 ml) — so 1 L = 1000 ml! A 5 dm × 3 dm × 4 dm aquarium holds 60 dm³ = 60 L.',
        },
        example: {
          de: '1 dm³ = 1 L = 1000 ml   |   1 cm³ = 1 ml',
          en: '1 dm³ = 1 L = 1000 ml   |   1 cm³ = 1 ml',
        },
      },
      {
        text: {
          de: 'Zurück von cm³ zu Litern streichst du einfach 3 Nullen (geteilt durch 1000). Und bei gemischten Einheiten verwandelst du zuerst m³ in Liter und addierst dann die dm³ dazu!',
          en: 'Going backwards from cm³ to Liters, just drop 3 zeros (divide by 1000). And for mixed units, convert m³ to Liters first, then add the dm³!',
        },
        example: {
          de: '4000 cm³ = 4 L   |   2 m³ 350 dm³ = 2000 L + 350 L = 2350 L',
          en: '4000 cm³ = 4 L   |   2 m³ 350 dm³ = 2000 L + 350 L = 2350 L',
        },
      },
    ],
    fairyCheckNote: {
      de: 'Lumia gießt Wasser in einen 1-dm-Würfel: „1 dm³ ist genau 1 Liter — und jede Stufe springt mal 1000!“',
      en: 'Lumia pours water into a 1 dm cube: “1 dm³ is exactly 1 Liter — and every step jumps ×1000!”',
    },
    generate(intensity: IntensityLevel) {
      if (intensity === -1) {
        const l = randInt(2, 9);
        return {
          prompt: { de: 'Wie viele Milliliter (cm³) passen in den Kessel?', en: 'How many milliliters (cm³) fit in the cauldron?' },
          expression: `${l} L = ? ml`,
          expected: { kind: 'integer', numberValue: l * 1000, unit: 'ml' },
          hint: { de: '1 L = 1 dm³ = 1000 ml (3 Nullen anhängen)!', en: '1 L = 1 dm³ = 1000 ml (append 3 zeros)!' },
          expectedSeconds: 11,
        };
      }
      if (intensity === 0) {
        const m3 = randInt(2, 7);
        return {
          prompt: { de: 'Wandle Kubikmeter in Liter (dm³) um!', en: 'Convert cubic meters (m³) into Liters (dm³)!' },
          expression: `${m3} m³ = ? L`,
          expected: { kind: 'integer', numberValue: m3 * 1000, unit: 'L' },
          hint: { de: '1 m³ = 1000 dm³ = 1000 Liter!', en: '1 m³ = 1000 dm³ = 1000 Liters!' },
          expectedSeconds: 12,
        };
      }
      if (intensity === 1) {
        const liters = randInt(3, 18);
        return {
          prompt: { de: 'Wandle Kubikzentimeter (cm³) in Liter (dm³) um!', en: 'Convert cm³ into Liters (dm³)!' },
          expression: `${liters * 1000} cm³ = ? L`,
          expected: { kind: 'integer', numberValue: liters, unit: 'L' },
          hint: { de: '1000 cm³ = 1 dm³ = 1 L (3 Nullen streichen)!', en: '1000 cm³ = 1 dm³ = 1 L (drop 3 zeros)!' },
          expectedSeconds: 13,
        };
      }
      const m3 = randInt(1, 5);
      const dm3 = pickOne([150, 250, 400, 500, 750]);
      return {
        prompt: { de: 'Wandle alles zusammen in Liter (dm³) um!', en: 'Convert the combined volume into Liters (dm³)!' },
        expression: `${m3} m³ ${dm3} dm³ = ? L`,
        expected: { kind: 'integer', numberValue: m3 * 1000 + dm3, unit: 'L' },
        hint: {
          de: `${m3} m³ = ${m3 * 1000} L, dann + ${dm3} L!`,
          en: `${m3} m³ = ${m3 * 1000} L, then + ${dm3} L!`,
        },
        expectedSeconds: 15,
      };
    },
  },
];
