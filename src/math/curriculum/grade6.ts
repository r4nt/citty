import type { IntensityLevel, SpellDef } from '../types';
import { gcd, pickOne, randInt, TEACHERS } from './helpers';

export const GRADE6_SPELLS: readonly SpellDef[] = [
  {
    id: 'g6-equiv-frac',
    grade: 6,
    branch: 'fractions',
    lehrplanRef: 'M6 LB 1.1',
    name: { de: 'Bruch-Spiegel', en: 'Fraction Mirror' },
    topic: { de: 'Kl. 6 · Brüche erweitern & kürzen', en: 'Gr. 6 · Equivalent & Simplified Fractions' },
    teacherName: TEACHERS.morganna.name,
    teacherShop: TEACHERS.morganna.shop,
    basePower: 42,
    accentColor: '#62ffd0',
    explanationCards: [
      {
        text: {
          de: 'Erweitern & Kürzen ändern den WERT eines Bruchs gar nicht — nur wie fein die Pizza geschnitten ist! 1/2 = 2/4 = 3/6.',
          en: 'Expanding & simplifying NEVER change a fraction’s value — just how finely the pizza is sliced! 1/2 = 2/4 = 3/6.',
        },
        diagram: { kind: 'fraction-bars', aNum: 1, aDen: 2, bNum: 3, bDen: 6, commonDen: 6 },
      },
      {
        text: {
          de: 'Regel: Multipliziere (Erweitern) oder teile (Kürzen) Zähler UND Nenner immer mit derselben Zahl!',
          en: 'Rule: always multiply (expand) or divide (simplify) BOTH numerator and denominator by the exact same number!',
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
    name: { de: 'Trank-Mischung', en: 'Potion Blend' },
    topic: { de: 'Kl. 6 · Brüche addieren & subtrahieren', en: 'Gr. 6 · Adding & Subtracting Fractions' },
    teacherName: TEACHERS.morganna.name,
    teacherShop: TEACHERS.morganna.shop,
    basePower: 46,
    accentColor: '#56f5a8',
    explanationCards: [
      {
        text: {
          de: 'Man darf nur gleich große Stücke addieren! Um 1/2 + 1/3 zu rechnen, schneiden wir beide Balken in gleich große Sechstel.',
          en: 'You can only add equal-sized pieces! To add 1/2 + 1/3, slice both bars into equal sixths.',
        },
        diagram: { kind: 'fraction-bars', aNum: 1, aDen: 2, bNum: 1, bDen: 3, commonDen: 6 },
      },
      {
        text: {
          de: 'Erweitern: 1/2 = 3/6 und 1/3 = 2/6. Jetzt sind die Nenner gleich — einfach Zähler addieren: 3/6 + 2/6 = 5/6!',
          en: 'Equivalent fractions: 1/2 = 3/6 and 1/3 = 2/6. Now the bottoms match — add the tops: 3/6 + 2/6 = 5/6!',
        },
        diagram: { kind: 'fraction-bars', aNum: 1, aDen: 2, bNum: 1, bDen: 3, commonDen: 6 },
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
            de: `Erweitere ${a}/${ad} auf ${lcm}tel: ${(a * lcm) / ad}/${lcm}.`,
            en: `Convert ${a}/${ad} to ${lcm}ths: ${(a * lcm) / ad}/${lcm}.`,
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
    name: { de: 'Kehrwert-Strudel', en: 'Reciprocal Swirl' },
    topic: { de: 'Kl. 6 · Brüche multiplizieren & dividieren', en: 'Gr. 6 · Multiply & Divide Fractions' },
    teacherName: TEACHERS.mittens.name,
    teacherShop: TEACHERS.mittens.shop,
    basePower: 48,
    accentColor: '#ff70a6',
    explanationCards: [
      {
        text: {
          de: 'Brüche MALNEHMEN ist sogar einfacher als Plus! Einfach Zähler mal Zähler und Nenner mal Nenner: (2/3) · (4/5) = (2·4)/(3·5) = 8/15!',
          en: 'MULTIPLYING fractions is even easier than adding! Just top × top and bottom × bottom: (2/3) × (4/5) = 8/15!',
        },
      },
      {
        text: {
          de: 'Brüche TEILEN = mal den KEHRWERT (Kopfstand-Bruch)! (2/3) : (4/5) = (2/3) · (5/4) = 10/12 = 5/6!',
          en: 'DIVIDING by a fraction = multiply by its RECIPROCAL (flip it upside down)! (2/3) ÷ (4/5) = (2/3) × (5/4) = 10/12 = 5/6!',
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
      expression: '(1/2) : (1/4) = ?',
      expected: { kind: 'fraction', num: 2, den: 1 },
      hint: {
        de: 'Kehrwert von 1/4 ist 4/1! Also (1/2) · (4/1) = 4/2 = 2/1!',
        en: 'Flip 1/4 to 4/1! So (1/2) × (4/1) = 4/2 = 2/1!',
      },
    },
    generate(intensity: IntensityLevel) {
      if (intensity <= 0) {
        const a = randInt(1, 3);
        const ad = pickOne([2, 3, 4, 5].filter((d) => d > a));
        const b = randInt(1, 3);
        const bd = pickOne([3, 4, 5, 6].filter((d) => d > b));
        const num = a * b;
        const den = ad * bd;
        const g = gcd(num, den);
        return {
          prompt: { de: 'Multipliziere die Brüche (Zähler·Zähler, Nenner·Nenner)!', en: 'Multiply the fractions (top×top, bottom×bottom)!' },
          expression: `${a}/${ad} · ${b}/${bd} = ?`,
          expected: { kind: 'fraction', num: num / g, den: den / g },
          hint: {
            de: `Oben: ${a} · ${b} = ${num}. Unten: ${ad} · ${bd} = ${den}.`,
            en: `Top: ${a} × ${b} = ${num}. Bottom: ${ad} × ${bd} = ${den}.`,
          },
          expectedSeconds: 14,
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
        expression: `${a}/${ad} : ${b}/${bd} = ?`,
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
    name: { de: 'Komma-Kristall', en: 'Decimal Crystal' },
    topic: { de: 'Kl. 6 · Rechnen mit Dezimalzahlen', en: 'Gr. 6 · Decimal Arithmetic' },
    teacherName: TEACHERS.morganna.name,
    teacherShop: TEACHERS.morganna.shop,
    basePower: 46,
    accentColor: '#7eb6ff',
    explanationCards: [
      {
        text: {
          de: 'Dezimalzahlen sind Zehntel- und Hundertstel-Brüche! 0,5 = 5/10 = 1/2, und 0,25 = 25/100 = 1/4.',
          en: 'Decimals are tenth and hundredth fractions! 0.5 = 5/10 = 1/2, and 0.25 = 25/100 = 1/4.',
        },
      },
      {
        text: {
          de: 'Bei Plus & Minus gilt: Komma unter Komma! 2,4 + 1,75 = 2,40 + 1,75 = 4,15. Bei · 10 rutscht das Komma einfach 1 Stelle nach rechts!',
          en: 'For + and −, align the decimal points! 2.4 + 1.75 = 2.40 + 1.75 = 4.15. Multiplying by 10 shifts the decimal 1 step right!',
        },
      },
    ],
    fairyCheckNote: {
      de: 'Lumia richtet die Kommas aus: „Erst eine Null anhängen (2,4 → 2,40), dann wie ganze Zahlen rechnen!“',
      en: 'Lumia aligns the dots: “Pad with a zero (2.4 → 2.40), then add just like whole numbers!”',
    },
    generate(intensity: IntensityLevel) {
      if (intensity === -1) {
        const a = randInt(11, 48) / 10;
        const b = randInt(11, 39) / 10;
        const sum = Math.round((a + b) * 10) / 10;
        return {
          prompt: { de: 'Addiere die Dezimalzahlen!', en: 'Add the decimals!' },
          expression: `${a.toFixed(1)} + ${b.toFixed(1)} = ?`,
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
          expression: `${a.toFixed(1)} − ${b.toFixed(1)} = ?`,
          expected: { kind: 'decimal', numberValue: diff },
          hint: { de: 'Komma unter Komma ausrichten!', en: 'Align the decimal points!' },
          expectedSeconds: 14,
        };
      }
      const a = randInt(12, 65) / 10;
      const mult = intensity === 1 ? pickOne([2, 3, 4, 10]) : pickOne([0.5, 1.5, 2.5, 4]);
      const prod = Math.round(a * mult * 100) / 100;
      return {
        prompt: { de: 'Multipliziere die Dezimalzahl!', en: 'Multiply the decimal!' },
        expression: `${a} · ${mult} = ?`,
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
    name: { de: 'Dreiecks-Klinge', en: 'Triangle Blade' },
    topic: { de: 'Kl. 6 · Fläche von Dreieck & Parallelogramm', en: 'Gr. 6 · Triangle & Parallelogram Area' },
    teacherName: TEACHERS.silas.name,
    teacherShop: TEACHERS.silas.shop,
    basePower: 48,
    accentColor: '#ffd25a',
    explanationCards: [
      {
        text: {
          de: 'Ein Parallelogramm lässt sich an einer Ecke abschneiden und drüben ankleben → ein Rechteck! Darum ist die Fläche einfach Grundlinie mal Höhe: A = g · h!',
          en: 'Slice a corner off a parallelogram and slide it to the other side → a rectangle! So area is simply base × height: A = b × h!',
        },
      },
      {
        text: {
          de: 'Ein Dreieck ist genau ein HALBES Parallelogramm! Darum gilt: A = ½ · g · h! Beispiel: g = 8 cm, h = 5 cm → A = ½ · 40 = 20 cm².',
          en: 'A triangle is exactly HALF a parallelogram! So A = ½ × b × h! Example: b = 8 cm, h = 5 cm → A = ½ × 40 = 20 cm².',
        },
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
          expression: `g = ${g} cm, h = ${h} cm → A = ?`,
          expected: { kind: 'integer', numberValue: g * h, unit: 'cm²' },
          hint: { de: `Parallelogramm: einfach g · h = ${g} · ${h}!`, en: `Parallelogram: simply b × h = ${g} × ${h}!` },
          expectedSeconds: 12,
        };
      }
      const g = randInt(2, intensity === 2 ? 9 : 6) * 2; // even so ½*g*h is integer
      const h = randInt(3, intensity === 2 ? 11 : 8);
      const area = (g * h) / 2;
      return {
        prompt: { de: 'Berechne die Fläche des Dreiecks (A = ½ · g · h)!', en: 'Find the area of the triangle (A = ½ × b × h)!' },
        expression: `Dreieck: g = ${g} cm, h = ${h} cm → A = ?`,
        expected: { kind: 'integer', numberValue: area, unit: 'cm²' },
        hint: {
          de: `Erst ${g} · ${h} = ${g * h}, dann halbieren (durch 2 teilen)!`,
          en: `First ${g} × ${h} = ${g * h}, then divide by 2!`,
        },
        expectedSeconds: 15,
      };
    },
  },
  {
    id: 'g6-volume',
    grade: 6,
    branch: 'geometry',
    lehrplanRef: 'M6 LB 2.2',
    name: { de: 'Quader-Tresor', en: 'Cuboid Vault' },
    topic: { de: 'Kl. 6 · Volumen von Würfel & Quader', en: 'Gr. 6 · Volume of Cubes & Cuboids' },
    teacherName: TEACHERS.silas.name,
    teacherShop: TEACHERS.silas.shop,
    basePower: 48,
    accentColor: '#ff9f43',
    explanationCards: [
      {
        text: {
          de: 'Das Volumen V misst, wie viele 1×1×1-Würfel in eine Kiste passen: Länge · Breite · Höhe → V = a · b · c!',
          en: 'Volume V counts how many 1×1×1 unit cubes fit inside a box: length × width × height → V = l × w × h!',
        },
      },
      {
        text: {
          de: 'Bei einem Würfel sind alle Kanten gleich lang (a): V = a · a · a = a³! Beispiel: a = 3 cm → V = 27 cm³.',
          en: 'For a cube, all edges have equal length (a): V = a × a × a = a³! Example: a = 3 cm → V = 27 cm³.',
        },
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
          expression: `Würfel: a = ${a} cm → V = ?`,
          expected: { kind: 'integer', numberValue: a * a * a, unit: 'cm³' },
          hint: { de: `${a} · ${a} · ${a}.`, en: `${a} × ${a} × ${a}.` },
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
        expectedSeconds: 15,
      };
    },
  },
  {
    id: 'g6-percent',
    grade: 6,
    branch: 'fractions',
    lehrplanRef: 'M6 LB 3',
    name: { de: 'Hundertstel-Glanz', en: 'Percent Gleam' },
    topic: { de: 'Kl. 6 · Prozentrechnung Grundlagen', en: 'Gr. 6 · Percentages (Out of 100)' },
    teacherName: TEACHERS.barnabas.name,
    teacherShop: TEACHERS.barnabas.shop,
    basePower: 52,
    accentColor: '#ffd25a',
    explanationCards: [
      {
        text: {
          de: 'Prozent (%) bedeutet einfach „von Hundert“! 25 % = 25/100 = 1/4, 50 % = 1/2, und 10 % = 1/10 (einfach durch 10 teilen)!',
          en: 'Percent (%) literally means “out of 100”! 25% = 25/100 = 1/4, 50% = 1/2, and 10% = 1/10 (just divide by 10)!',
        },
      },
      {
        text: {
          de: 'Mit dem 10%-Trick knackst du fast jede Aufgabe: 10 % von 80 sind 8. Also sind 30 % von 80 genau 3 · 8 = 24!',
          en: 'The 10% trick unlocks almost everything: 10% of 80 is 8. So 30% of 80 is simply 3 × 8 = 24!',
        },
      },
    ],
    fairyCheckNote: {
      de: 'Lumia strahlt: „10 % finden (durch 10) und vervielfachen — Prozentrechnen ist ja kinderleicht!“',
      en: 'Lumia grins: “Find 10% (divide by 10) and multiply — percentages are super clean!”',
    },
    generate(intensity: IntensityLevel) {
      if (intensity === -1) {
        const pct = pickOne([50, 25, 10]);
        const base = pct === 25 ? pickOne([20, 40, 80, 100]) : pickOne([20, 40, 60, 80, 100]);
        return {
          prompt: { de: 'Berechne den Prozentwert!', en: 'Find the percentage value!' },
          expression: `${pct} % von ${base} = ?`,
          expected: { kind: 'integer', numberValue: (base * pct) / 100 },
          hint: {
            de: pct === 50 ? '50 % ist die Hälfte!' : pct === 25 ? '25 % ist ein Viertel (: 4)!' : '10 % heißt durch 10 teilen!',
            en: pct === 50 ? '50% is half!' : pct === 25 ? '25% is one quarter (÷ 4)!' : '10% means divide by 10!',
          },
          expectedSeconds: 12,
        };
      }
      if (intensity === 0) {
        const pct = pickOne([20, 30, 40, 60, 70, 80]);
        const base = pickOne([50, 60, 80, 120, 150, 200]);
        return {
          prompt: { de: 'Nutze den 10%-Trick!', en: 'Use the 10% trick!' },
          expression: `${pct} % von ${base} = ?`,
          expected: { kind: 'integer', numberValue: (base * pct) / 100 },
          hint: {
            de: `10 % von ${base} sind ${base / 10}. Mal ${pct / 10}!`,
            en: `10% of ${base} is ${base / 10}. Multiply by ${pct / 10}!`,
          },
          expectedSeconds: 14,
        };
      }
      if (intensity === 1) {
        const pct = pickOne([15, 25, 35, 75]);
        const base = pickOne([40, 80, 120, 200]);
        return {
          prompt: { de: 'Zerlege geschickt in 10 % + 5 % oder Viertel!', en: 'Split neatly into 10% + 5% or quarters!' },
          expression: `${pct} % von ${base} = ?`,
          expected: { kind: 'integer', numberValue: (base * pct) / 100 },
          hint: {
            de: `5 % ist die Hälfte von 10 % (${base / 20}).`,
            en: `5% is half of 10% (${base / 20}).`,
          },
          expectedSeconds: 18,
        };
      }
      const base = pickOne([20, 25, 40, 50]);
      const part = randInt(1, 4) * (base / 5);
      const pct = Math.round((part / base) * 100);
      return {
        prompt: { de: 'Wie viel Prozent sind das?', en: 'What percentage is this?' },
        expression: `${part} von ${base} = ? %`,
        expected: { kind: 'integer', numberValue: pct, unit: '%' },
        hint: {
          de: `Erweitere ${part}/${base} auf Hundertstel (mal ${100 / base})!`,
          en: `Scale ${part}/${base} up to out of 100 (multiply by ${100 / base})!`,
        },
        expectedSeconds: 18,
      };
    },
  },
  {
    id: 'g6-data-relfreq',
    grade: 6,
    branch: 'logic',
    lehrplanRef: 'M6 LB 3',
    name: { de: 'Häufigkeits-Kompass', en: 'Frequency Compass' },
    topic: { de: 'Kl. 6 · Relative Häufigkeit & Daten', en: 'Gr. 6 · Relative Frequency & Data' },
    teacherName: TEACHERS.vander.name,
    teacherShop: TEACHERS.vander.shop,
    basePower: 50,
    accentColor: '#c578ff',
    explanationCards: [
      {
        text: {
          de: 'Die RELATIVE HÄUFIGKEIT vergleicht Treffer mit allen Versuchen: (Treffer) / (alle Versuche)! 6 Treffer bei 20 Würfen sind 6/20 = 3/10 = 30 %!',
          en: 'RELATIVE FREQUENCY compares hits to total trials: (hits) / (total trials)! 6 hits out of 20 throws is 6/20 = 3/10 = 30%!',
        },
      },
      {
        text: {
          de: 'Um in Prozent umzuwandeln, erweitere den Bruch einfach auf den Nenner 100: 3/25 = 12/100 = 12 %!',
          en: 'To convert to percent, scale the fraction to denominator 100: 3/25 = 12/100 = 12%!',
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
          expression: `${hits} / ${total} = ? %`,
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
          en: `${hits} out of ${total} villagers love pumpkin soup. Give the relative frequency as a fraction!`,
        },
        expression: `h = ${hits} / ${total} = ? / ?`,
        expected: { kind: 'fraction', num: hits / g, den: total / g },
        hint: {
          de: g > 1 ? `Kürze Zähler und Nenner durch ${g}!` : `Schon vollständig gekürzt: ${hits}/${total}.`,
          en: g > 1 ? `Divide both top and bottom by ${g}!` : `Already simplified: ${hits}/${total}.`,
        },
        expectedSeconds: 16,
      };
    },
  },
];
