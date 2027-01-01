import type { IntensityLevel, SpellDef } from '../types';
import { pickOne, randInt, TEACHERS } from './helpers';

const fmtDe = (n: number) => n.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
const fmtEn = (n: number) => n.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');

export const GRADE4_SPELLS: readonly SpellDef[] = [
  {
    id: 'g4-million-place',
    grade: 4,
    branch: 'arithmetic',
    lehrplanRef: 'M3/4 LB 1.1',
    requires: ['g3-round-place', 'g3-add-1000'],
    trains: ['g3-round-place', 'g3-add-1000'],
    name: { de: 'Millionen-Stern', en: 'Million Star' },
    topic: { de: 'Kl. 4 · Zahlen bis 1.000.000 & Überschlag', en: 'Gr. 4 · Numbers up to 1,000,000' },
    teacherName: TEACHERS.ollie.name,
    teacherShop: TEACHERS.ollie.shop,
    basePower: 18,
    accentColor: '#7eb6ff',
    explanationCards: [
      {
        text: {
          de: 'Bis zur Million gruppieren wir immer 3 Ziffern: Tausender-Päckchen plus Hunderter, Zehner und Einer! Tausend mal Tausend ergibt genau eine Million.',
          en: 'Up to one million, digits group in threes: thousands plus hundreds, tens, and ones! A thousand times a thousand equals one million.',
        },
        example: {
          de: '1.000 · 1.000 = 1.000.000',
          en: '1,000 × 1,000 = 1,000,000',
        },
      },
      {
        text: {
          de: 'Mit großen runden Zahlen rechnest du genauso leicht wie mit kleinen — denke einfach in Tausendern!',
          en: 'Round big numbers work just like small ones — just think in thousands!',
        },
        example: {
          de: '40.000 + 35.000 = 75.000  (40 + 35 Tausender)',
          en: '40,000 + 35,000 = 75,000  (40 + 35 thousands)',
        },
      },
      {
        text: {
          de: 'Beim Ergänzen bis 100.000 oder 1.000.000 hilft derselbe Tausender-Trick! Ziehe die Tausender einfach von 100 oder 1.000 ab und hänge drei Nullen an.',
          en: 'When complementing up to 100,000 or 1,000,000, use the exact same thousands trick! Subtract the thousands from 100 or 1,000, then attach three zeros.',
        },
        example: {
          de: '35.000 + ? = 100.000 → 100 − 35 = 65 → 65.000 | 450.000 + ? = 1.000.000 → 1000 − 450 = 550 → 550.000',
          en: '35,000 + ? = 100,000 → 100 − 35 = 65 → 65,000 | 450,000 + ? = 1,000,000 → 1,000 − 450 = 550 → 550,000',
        },
      },
    ],
    fairyCheckNote: {
      de: 'Lumia zählt die Nullen: „Tausend hat 3 Nullen, eine Million hat 6 Nullen!“',
      en: 'Lumia counts zeros: “A thousand has 3 zeros, a million has 6 zeros!”',
    },
    generate(intensity: IntensityLevel) {
      if (intensity === -1) {
        const a = randInt(2, 6) * 1000;
        const b = randInt(1, 5) * 1000;
        return {
          prompt: { de: 'Addiere die Tausender!', en: 'Add the thousands!' },
          expression: {
            de: `${fmtDe(a)} + ${fmtDe(b)} = ?`,
            en: `${fmtEn(a)} + ${fmtEn(b)} = ?`,
          },
          expected: { kind: 'integer', numberValue: a + b },
          hint: {
            de: `Rechne ${a / 1000} + ${b / 1000} und hänge drei Nullen an!`,
            en: `Add ${a / 1000} + ${b / 1000} and attach three zeros!`,
          },
          expectedSeconds: 12,
        };
      }
      if (intensity === 0) {
        const a = randInt(12, 48) * 1000;
        const b = randInt(15, 45) * 1000;
        return {
          prompt: { de: 'Rechne mit Zehntausendern!', en: 'Add ten-thousands!' },
          expression: {
            de: `${fmtDe(a)} + ${fmtDe(b)} = ?`,
            en: `${fmtEn(a)} + ${fmtEn(b)} = ?`,
          },
          expected: { kind: 'integer', numberValue: a + b },
          hint: {
            de: `${a / 1000} Tausender + ${b / 1000} Tausender!`,
            en: `${a / 1000} thousand + ${b / 1000} thousand!`,
          },
          expectedSeconds: 14,
        };
      }
      const target = intensity === 1 ? 100000 : 1000000;
      const step = intensity === 1 ? 5000 : 50000;
      const part = randInt(2, target / step - 2) * step;
      return {
        prompt: {
          de: `Ergänze bis ${fmtDe(target)}!`,
          en: `Complement up to ${fmtEn(target)}!`,
        },
        expression: {
          de: `${fmtDe(part)} + ? = ${fmtDe(target)}`,
          en: `${fmtEn(part)} + ? = ${fmtEn(target)}`,
        },
        expected: { kind: 'integer', numberValue: target - part },
        hint: {
          de: `Wie viel fehlt von ${part / 1000} Tausend bis ${fmtDe(target / 1000)} Tausend?`,
          en: `How many thousands from ${part / 1000}k to ${fmtEn(target / 1000)}k?`,
        },
        expectedSeconds: 15,
      };
    },
  },
  {
    id: 'g4-area-perim',
    grade: 4,
    branch: 'geometry',
    lehrplanRef: 'M3/4 LB 2.5',
    requires: ['g3-symmetry-grid', 'g3-semi-mult'],
    trains: ['g2-tiling-area'],
    name: { de: 'Schmiede-Quadrat', en: 'Forge Blueprint' },
    topic: { de: 'Kl. 4 · Fläche & Umfang von Rechtecken', en: 'Gr. 4 · Rectangle Area & Perimeter' },
    teacherName: TEACHERS.silas.name,
    teacherShop: TEACHERS.silas.shop,
    basePower: 20,
    accentColor: '#ffd25a',
    explanationCards: [
      {
        text: {
          de: 'Der FLÄCHENINHALT A zählt, wie viele 1×1-Quadrate innen hineinpassen: Länge mal Breite → A = a · b! Bei 6 cm × 4 cm sind das 24 cm².',
          en: 'AREA (A) counts how many 1×1 unit squares fit INSIDE: length × width → A = a × b! For 6 cm × 4 cm, that is 24 cm².',
        },
        diagram: { kind: 'rectangle-area', width: 6, height: 4, unit: 'cm', ask: 'area' },
      },
      {
        text: {
          de: 'Der UMFANG U ist der Zaun einmal rundherum: U = 2 · (a + b) = a + b + a + b! Bei 6 cm und 4 cm ist U = 2 · 10 = 20 cm.',
          en: 'PERIMETER (P) is the fence ALL AROUND the outside: P = 2 × (a + b)! For 6 cm and 4 cm, P = 2 × 10 = 20 cm.',
        },
        diagram: { kind: 'rectangle-area', width: 6, height: 4, unit: 'cm', ask: 'perimeter' },
      },
    ],
    fairyCheckNote: {
      de: 'Lumia zeichnet ein Rechteck: „Fläche = innen (a · b), Umfang = Zaun rundherum (2 · (a + b))!“',
      en: 'Lumia sketches a rectangle: “Area = inside (a × b), Perimeter = fence around (2 × (a + b))!”',
    },
    lumiaMistake: {
      wrongAttempt: {
        de: 'Lumia sagt: „Ein Rechteck ist 6 cm lang und 4 cm breit — dann ist der Umfang 6 + 4 = 10 cm!“ Was hat sie vergessen?',
        en: 'Lumia says: “A 6 cm by 4 cm rectangle has perimeter 6 + 4 = 10 cm!” What did she forget?',
      },
      expression: {
        de: 'U = ? cm (a = 6 cm, b = 4 cm)',
        en: 'P = ? cm (a = 6 cm, b = 4 cm)',
      },
      expected: { kind: 'integer', numberValue: 20, unit: 'cm' },
      hint: {
        de: 'Ein Rechteck hat 4 Seiten (zweimal 6 und zweimal 4): 2 · (6 + 4)!',
        en: 'A rectangle has 4 sides (two 6s and two 4s): 2 × (6 + 4)!',
      },
    },
    generate(intensity: IntensityLevel) {
      const askPerim = intensity === 1 || (intensity === 2 && Math.random() < 0.5);
      const w = intensity === -1 ? randInt(3, 6) : intensity === 0 ? randInt(4, 9) : randInt(6, 14);
      const h = intensity === -1 ? randInt(2, 4) : intensity === 0 ? randInt(3, 7) : randInt(4, 11);
      if (askPerim) {
        return {
          prompt: { de: 'Berechne den UMFANG (einmal rundherum)!', en: 'Calculate the PERIMETER (all around)!' },
          expression: {
            de: `a = ${w} cm, b = ${h} cm → U = ?`,
            en: `a = ${w} cm, b = ${h} cm → P = ?`,
          },
          expected: { kind: 'integer', numberValue: 2 * (w + h), unit: 'cm' },
          hint: {
            de: `Umfang = ${w} + ${h} + ${w} + ${h} = 2 · (${w} + ${h}).`,
            en: `Perimeter = ${w} + ${h} + ${w} + ${h} = 2 × (${w} + ${h}).`,
          },
          diagram: { kind: 'rectangle-area', width: w, height: h, unit: 'cm', ask: 'perimeter' },
          expectedSeconds: 14,
        };
      }
      return {
        prompt: { de: 'Berechne den FLÄCHENINHALT!', en: 'Calculate the AREA!' },
        expression: `a = ${w} cm, b = ${h} cm → A = ?`,
        expected: { kind: 'integer', numberValue: w * h, unit: 'cm²' },
        hint: {
          de: `Fläche = Länge · Breite = ${w} · ${h}.`,
          en: `Area = length × width = ${w} × ${h}.`,
        },
        diagram: { kind: 'rectangle-area', width: w, height: h, unit: 'cm', ask: 'area' },
        expectedSeconds: 14,
      };
    },
  },
  {
    id: 'g4-big-div',
    grade: 4,
    branch: 'arithmetic',
    lehrplanRef: 'M3/4 LB 1.2',
    requires: ['g2-div-rem', 'g3-semi-mult', 'g3-written-sub'],
    trains: ['g2-div-rem', 'g2-mult', 'g3-written-sub', 'g3-add-1000'],
    name: { de: 'Tausender-Teiler', en: 'Grand Divider' },
    topic: { de: 'Kl. 4 · Schriftliches Dividieren & Umkehr-Logik', en: 'Gr. 4 · Multi-Digit Division & Inverse Logic' },
    teacherName: TEACHERS.vander.name,
    teacherShop: TEACHERS.vander.shop,
    basePower: 22,
    accentColor: '#7eb6ff',
    explanationCards: [
      {
        text: {
          de: 'Mit der Divisionstreppe teilst du jede Riesenzahl Stück für Stück! Wiederhole einfach 4 Mini-Schritte: Teilen → Malnehmen → Abziehen → nächste Ziffer runterholen.',
          en: 'With the division staircase, you break any giant number into tiny pieces! Just repeat 4 mini-steps: Divide → Multiply back → Subtract → Bring down the next digit.',
        },
        example: {
          de: '744 : 6 → 7 : 6 = 1, 1 · 6 = 6, 7 − 6 = 1 | 4 runter → 14 : 6 = 2, 2 · 6 = 12, Rest 2 | 4 runter → 24 : 6 = 4 → Ergebnis 124',
          en: '744 ÷ 6 → 7 ÷ 6 = 1, 1 × 6 = 6, 7 − 6 = 1 | bring down 4 → 14 ÷ 6 = 2, 2 × 6 = 12, rem 2 | bring down 4 → 24 ÷ 6 = 4 → Answer 124',
        },
      },
      {
        text: {
          de: 'Zwei wichtige Sonderfälle: Ist die allererste Ziffer kleiner als der Teiler (wie bei 204 : 6), nimm sofort die ersten zwei Ziffern (20 : 6 = 3) — KEINE Null vorne! Passiert es mitten in der Zahl (wie bei 816 : 4), schreibst du eine 0 ins Ergebnis und holst die nächste Ziffer dazu.',
          en: 'Two key special cases: if the very first digit is smaller than the divisor (like 204 ÷ 6), grab the first two digits (20 ÷ 6 = 3) — NO leading zero! If it happens in the middle (like 816 ÷ 4), write a 0 in your answer and bring down the next digit.',
        },
        example: {
          de: '204 : 6 → 20 : 6 = 3, Rest 2 → 24 : 6 = 4 → 34 | 816 : 4 → 8 : 4 = 2, 1 : 4 = 0, 16 : 4 = 4 → 204',
          en: '204 ÷ 6 → 20 ÷ 6 = 3, rem 2 → 24 ÷ 6 = 4 → 34 | 816 ÷ 4 → 8 ÷ 4 = 2, 1 ÷ 4 = 0, 16 ÷ 4 = 4 → 204',
        },
      },
      {
        text: {
          de: 'Bleibt nach der allerletzten Subtraktion noch etwas übrig, das kleiner als der Teiler ist? Keine Sorge — das ist einfach dein Rest (R)!',
          en: 'Still have a number left after the very last subtraction that is smaller than the divisor? No worries — that is simply your remainder (R)!',
        },
        example: {
          de: '25 : 4 = 6 R 1 (weil 6 · 4 = 24 und 25 − 24 = 1) | 749 : 6 = 124 R 5 (weil 29 − 24 = 5)',
          en: '25 ÷ 4 = 6 R 1 (since 6 × 4 = 24 and 25 − 24 = 1) | 749 ÷ 6 = 124 R 5 (since 29 − 24 = 5)',
        },
      },
    ],
    fairyCheckNote: {
      de: 'Lumia klatscht begeistert: „Teilen, malnehmen, abziehen, Ziffer herunterholen — Schritt für Schritt klappt jede Riesenzahl!“',
      en: 'Lumia claps excitedly: “Divide, multiply, subtract, bring down — step by step, even giant numbers are easy!”',
    },
    generate(intensity: IntensityLevel) {
      // Clean monotonic 4-tier written division ladder:
      // -1: 2-digit / small 3-digit ÷ {2,3,4} (2 quotient digits)
      //  0: 3-digit ÷ {3..6} (2–3 quotient digits)
      // +1: 3-digit / 4-digit ÷ {4..8} (3 quotient digits, occasional 0 in middle!)
      // +2: 4-digit ÷ {5..9} (3–4 quotient digits!)
      const d =
        intensity === -1
          ? pickOne([2, 3, 4])
          : intensity === 0
            ? randInt(3, 6)
            : intensity === 1
              ? randInt(4, 8)
              : randInt(5, 9);
      const q =
        intensity === -1
          ? randInt(13, 28)
          : intensity === 0
            ? randInt(34, 96)
            : intensity === 1
              ? Math.random() < 0.35
                ? randInt(1, 3) * 100 + randInt(2, 9) // e.g. 204, 307 (trains middle zero!)
                : randInt(112, 248)
              : randInt(234, 648);
      const rem = intensity === 2 && Math.random() < 0.55 ? randInt(1, d - 1) : 0;
      const dividend = d * q + rem;
      return {
        prompt: {
          de: rem > 0
            ? 'Dividiere schriftlich Schritt für Schritt (hier bleibt ein Rest übrig)!'
            : 'Dividiere schriftlich Schritt für Schritt!',
          en: rem > 0
            ? 'Solve step-by-step with written long division (watch for the remainder)!'
            : 'Solve step-by-step with written long division!',
        },
        expression: {
          de: `${dividend} : ${d} = ?`,
          en: `${dividend} ÷ ${d} = ?`,
        },
        expected: {
          kind: 'written-div',
          writtenDivSpec: { dividend, divisor: d, quotient: q, remainder: rem },
        },
        hint: {
          de: `Starte links: Teilen → Rückrechnen (· ${d}) → Abziehen → nächste Ziffer herunterholen!`,
          en: `Start on the left: Divide → Multiply back (× ${d}) → Subtract → Bring down next digit!`,
        },
        expectedSeconds: intensity <= 0 ? 30 : 45,
      };
    },
  },
  {
    id: 'g4-divisibility',
    grade: 4,
    branch: 'logic',
    lehrplanRef: 'M3/4 LB 1.1',
    requires: ['g4-big-div'],
    name: { de: 'Quersummen-Spürhund', en: 'Divisibility Sleuth' },
    topic: { de: 'Kl. 4 · Teilbarkeitsregeln (2, 3, 5, 9, 10)', en: 'Gr. 4 · Divisibility Rules (2, 3, 5, 9, 10)' },
    teacherName: TEACHERS.vander.name,
    teacherShop: TEACHERS.vander.shop,
    basePower: 22,
    accentColor: '#62ffd0',
    explanationCards: [
      {
        text: {
          de: 'Ohne zu rechnen erkennst du Teiler! Durch 2: letzte Ziffer gerade. Durch 5: endet auf 0 oder 5. Durch 10: endet auf 0.',
          en: 'Spot divisors without dividing! By 2: even last digit. By 5: ends in 0 or 5. By 10: ends in 0.',
        },
      },
      {
        text: {
          de: 'Der Quersummen-Zauber für 3 und 9: Addiere alle Ziffern! Ist die Quersumme durch 3 oder 9 teilbar, dann ist es die ganze Zahl auch!',
          en: 'Digit-sum magic for 3 and 9: add every digit! If the digit sum is divisible by 3 or 9, then the whole number is too!',
        },
        example: {
          de: 'Quersumme(243) = 2 + 4 + 3 = 9 → durch 3 UND durch 9 teilbar',
          en: 'Digit sum(243) = 2 + 4 + 3 = 9 → divisible by BOTH 3 and 9',
        },
      },
      {
        text: {
          de: 'Fehlt eine Ziffer wie bei 24_ durch 9? Addiere erst die bekannten Ziffern und suche ein Vielfaches von 9! Ist die Summe schon teilbar (wie 36_ → 3 + 6 = 9), passen sowohl 0 als auch 9!',
          en: 'Missing a digit like 24_ divisible by 9? First add the known digits and reach a multiple of 9! If the sum is already divisible (like 36_ → 3 + 6 = 9), BOTH 0 and 9 work!',
        },
        example: {
          de: '24_ durch 9 → 2 + 4 = 6 → 3 (243) | 36_ durch 9 → 3 + 6 = 9 → 0 oder 9 (360, 369) | 24_ durch 3 → 0, 3, 6 oder 9',
          en: '24_ by 9 → 2 + 4 = 6 → 3 (243) | 36_ by 9 → 3 + 6 = 9 → 0 or 9 (360, 369) | 24_ by 3 → 0, 3, 6, or 9',
        },
      },
    ],
    fairyCheckNote: {
      de: 'Lumia staunt: „Die Quersumme verrät sofort, ob 3 oder 9 hineinpasst — wie Zauberei!“',
      en: 'Lumia gasps: “The digit sum instantly tells if 3 or 9 divides it — pure magic!”',
    },
    generate(intensity: IntensityLevel) {
      if (intensity === -1) {
        const d1 = randInt(1, 9);
        const d2 = randInt(0, 9);
        const d3 = randInt(1, 9);
        const num = d1 * 100 + d2 * 10 + d3;
        return {
          prompt: { de: 'Berechne die Quersumme der 3-stelligen Zahl!', en: 'Compute the digit sum of this 3-digit number!' },
          expression: {
            de: `Quersumme(${num}) = ?`,
            en: `Digit sum(${num}) = ?`,
          },
          expected: { kind: 'integer', numberValue: d1 + d2 + d3 },
          hint: {
            de: `Addiere alle 3 Ziffern: ${d1} + ${d2} + ${d3}.`,
            en: `Add all 3 digits: ${d1} + ${d2} + ${d3}.`,
          },
          expectedSeconds: 11,
        };
      }
      if (intensity === 0) {
        const d1 = randInt(1, 9);
        const d2 = randInt(0, 9);
        const d3 = randInt(0, 9);
        const d4 = randInt(1, 9);
        const num = d1 * 1000 + d2 * 100 + d3 * 10 + d4;
        return {
          prompt: { de: 'Berechne die Quersumme der 4-stelligen Zahl!', en: 'Compute the digit sum of this 4-digit number!' },
          expression: {
            de: `Quersumme(${fmtDe(num)}) = ?`,
            en: `Digit sum(${fmtEn(num)}) = ?`,
          },
          expected: { kind: 'integer', numberValue: d1 + d2 + d3 + d4 },
          hint: {
            de: `Addiere alle 4 Ziffern: ${d1} + ${d2} + ${d3} + ${d4}.`,
            en: `Add all 4 digits: ${d1} + ${d2} + ${d3} + ${d4}.`,
          },
          expectedSeconds: 13,
        };
      }
      const div = intensity === 1 ? 3 : 9;
      const d1 = randInt(1, 8);
      const d2 = randInt(1, 8);
      const validDigits = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].filter((d) => (d1 + d2 + d) % div === 0);
      return {
        prompt: {
          de: `Welche Ziffer (0–9) fehlt, damit die Zahl durch ${div} teilbar ist?`,
          en: `Which single digit (0–9) makes this number divisible by ${div}?`,
        },
        expression: {
          de: `${d1}${d2}_ ist durch ${div} teilbar`,
          en: `${d1}${d2}_ is divisible by ${div}`,
        },
        expected: {
          kind: 'integer',
          numberValue: validDigits[0],
          acceptedNumbers: validDigits,
        },
        hint: {
          de: `Bisher: ${d1} + ${d2} = ${d1 + d2}. Für die ${div}er-Reihe passt: ${validDigits.join(' oder ')}!`,
          en: `So far: ${d1} + ${d2} = ${d1 + d2}. To reach a multiple of ${div}, try: ${validDigits.join(' or ')}!`,
        },
        expectedSeconds: 15,
      };
    },
  },
  {
    id: 'g4-scale-map',
    grade: 4,
    branch: 'measures',
    lehrplanRef: 'M3/4 LB 3.3',
    lehrplanSecondaryRefs: ['M3/4 LB 1.3'],
    requires: ['g4-written-mult', 'g3-units'],
    name: { de: 'Karten-Maßstab', en: 'Map Scale' },
    topic: { de: 'Kl. 4 · Maßstab & Sachaufgaben', en: 'Gr. 4 · Map Scale (1 : n)' },
    teacherName: TEACHERS.vander.name,
    teacherShop: TEACHERS.vander.shop,
    basePower: 21,
    accentColor: '#ff9f43',
    explanationCards: [
      {
        text: {
          de: 'Der Maßstab 1 : 100 bedeutet: 1 cm auf der Karte sind in Wirklichkeit 100 cm (= 1 m)! Alles ist 100-mal größer in echt.',
          en: 'Scale 1 : 100 means: 1 cm on the map equals 100 cm (= 1 m) in real life! Everything real is 100× bigger.',
        },
      },
      {
        text: {
          de: 'Der Meter-Trick macht es blitzschnell: Bei 1 : 200 entspricht 1 cm auf dem Plan genau 200 cm = 2 m in echt! Für 3 cm rechnest du einfach 3 · 2 m = 6 m.',
          en: 'The meter shortcut makes it super fast: at scale 1 : 200, 1 cm on the map equals 200 cm = 2 m in real life! So 3 cm is simply 3 × 2 m = 6 m.',
        },
        example: {
          de: '1 : 200 → 1 cm = 200 cm = 2 m | 3 cm auf der Karte → 3 · 2 m = 6 m in echt',
          en: '1 : 200 → 1 cm = 200 cm = 2 m | 3 cm on the map → 3 × 2 m = 6 m in real life',
        },
        diagram: { kind: 'map-scale', mapCm: 3, scaleMetersPerCm: 2, ask: 'real' },
      },
      {
        text: {
          de: 'Andersherum (echte Meter → Karte in cm) teilst du! Bei 1 : 200 ist wieder 1 cm = 2 m — also teilst du die echten Meter einfach durch 2.',
          en: 'Going the reverse way (real meters → map cm), you DIVIDE! At 1 : 200, 1 cm still equals 2 m — so just divide the real meters by 2.',
        },
        example: {
          de: '1 : 200 (1 cm = 2 m) → 10 m in echt = 10 : 2 = 5 cm auf der Karte',
          en: '1 : 200 (1 cm = 2 m) → 10 m real = 10 ÷ 2 = 5 cm on the map',
        },
      },
    ],
    fairyCheckNote: {
      de: 'Lumia rollt die Stadtkarte aus: „Karte zu echt = malnehmen, echt zu Karte = teilen!“',
      en: 'Lumia unrolls the town map: “Map to real = multiply, real to map = divide!”',
    },
    generate(intensity: IntensityLevel) {
      if (intensity <= 0) {
        const scaleM = intensity === -1 ? 1 : pickOne([2, 5]); // 1:100, 1:200, 1:500 -> 1cm = scaleM meters
        const mapCm = randInt(2, 9);
        const realM = mapCm * scaleM;
        return {
          prompt: {
            de: `Maßstab 1 : ${scaleM * 100} (1 cm = ${scaleM} m). Wie viele Meter sind ${mapCm} cm auf der Karte?`,
            en: `Scale 1 : ${scaleM * 100} (1 cm = ${scaleM} m). How many real meters is ${mapCm} cm on the map?`,
          },
          expression: `${mapCm} cm  (1 : ${scaleM * 100})  =  ? m`,
          expected: { kind: 'integer', numberValue: realM, unit: 'm' },
          hint: {
            de: `1 cm entspricht ${scaleM} m → rechne ${mapCm} · ${scaleM} m!`,
            en: `1 cm equals ${scaleM} m → compute ${mapCm} × ${scaleM} m!`,
          },
          diagram: { kind: 'map-scale', mapCm, scaleMetersPerCm: scaleM, ask: 'real' },
          expectedSeconds: 14,
        };
      }
      // Reverse: real meters -> map cm!
      const scaleM = intensity === 1 ? pickOne([2, 5]) : pickOne([10, 20]);
      const mapCm = randInt(3, 12);
      const realM = mapCm * scaleM;
      return {
        prompt: {
          de: `Maßstab 1 : ${scaleM * 100} (1 cm = ${scaleM} m). Wie viele cm sind ${realM} m auf der Karte?`,
          en: `Scale 1 : ${scaleM * 100} (1 cm = ${scaleM} m). How many cm on the map represent ${realM} m?`,
        },
        expression: `${realM} m  (1 : ${scaleM * 100})  =  ? cm`,
        expected: { kind: 'integer', numberValue: mapCm, unit: 'cm' },
        hint: {
          de: `Teile die echten Meter durch ${scaleM}: ${realM} : ${scaleM}!`,
          en: `Divide the real meters by ${scaleM}: ${realM} ÷ ${scaleM}!`,
        },
        diagram: { kind: 'map-scale', mapCm, scaleMetersPerCm: scaleM, ask: 'map' },
        expectedSeconds: 16,
      };
    },
  },
  {
    id: 'g4-charts-chance',
    grade: 4,
    branch: 'logic',
    lehrplanRef: 'M3/4 LB 4.1',
    requires: ['g3-round-place', 'g2-dice-tally'],
    trains: ['g2-dice-tally'],
    name: { de: 'Laternen-Tabelle', en: 'Lantern Table' },
    topic: { de: 'Kl. 4 · Datentabellen & Balken auslesen', en: 'Gr. 4 · Reading Data Tables & Charts' },
    teacherName: TEACHERS.griselda.name,
    teacherShop: TEACHERS.griselda.shop,
    basePower: 20,
    accentColor: '#c578ff',
    explanationCards: [
      {
        text: {
          de: 'In einer Datentabelle suchst du zuerst genau die gefragten Zeilen heraus! Für Gesamtwerte zählst du sie zusammen, für Unterschiede ziehst du den kleineren vom größeren Wert ab.',
          en: 'In a data table, look up the exact rows asked for first! Add them for a total, or subtract the smaller from the bigger for a difference.',
        },
        example: {
          de: 'Dienstag (24) vs. Mittwoch (15) → Unterschied: 24 − 15 = 9 Laternen',
          en: 'Tuesday (24) vs. Wednesday (15) → Difference: 24 − 15 = 9 lanterns',
        },
        diagram: {
          kind: 'data-table',
          title: { de: 'Ollies Laternen-Protokoll', en: 'Ollie’s Lantern Log' },
          colHeaders: [
            { de: 'Tag', en: 'Day' },
            { de: 'Laternen', en: 'Lanterns' },
          ],
          rows: [
            { label: { de: 'Montag', en: 'Monday' }, value: 18 },
            { label: { de: 'Dienstag', en: 'Tuesday' }, value: 24, highlight: true },
            { label: { de: 'Mittwoch', en: 'Wednesday' }, value: 15, highlight: true },
            { label: { de: 'Donnerstag', en: 'Thursday' }, value: 21 },
          ],
          showBars: true,
        },
      },
      {
        text: {
          de: 'Die Balken neben den Zahlen zeigen dir sofort, wo der höchste und wo der niedrigste Wert steht! So findest du die Spannweite (Höchstwert − Tiefstwert) auf einen Blick.',
          en: 'The bars next to the numbers show the highest and lowest values right away! That makes finding the spread (highest − lowest) super fast.',
        },
        example: {
          de: 'Höchster Wert (24) − niedrigster Wert (15) = 9',
          en: 'Highest value (24) − lowest value (15) = 9',
        },
      },
    ],
    fairyCheckNote: {
      de: 'Lumia fährt mit dem Finger die Zeile entlang: „Erst genau die richtigen Zeilen finden, dann addieren oder abziehen!“',
      en: 'Lumia traces the row with her finger: “Spot the exact rows first, then add or subtract!”',
    },
    generate(intensity: IntensityLevel) {
      const themes = [
        {
          title: { de: 'Ollies Laternen-Protokoll', en: 'Ollie’s Lantern Log' },
          col0: { de: 'Tag', en: 'Day' },
          col1: { de: 'Laternen', en: 'Lanterns' },
          itemDe: 'Laternen',
          itemEn: 'lanterns',
          rowLabels: [
            { de: 'Montag', en: 'Monday' },
            { de: 'Dienstag', en: 'Tuesday' },
            { de: 'Mittwoch', en: 'Wednesday' },
            { de: 'Donnerstag', en: 'Thursday' },
            { de: 'Freitag', en: 'Friday' },
          ],
        },
        {
          title: { de: 'Barnabas’ Mondkeks-Verkauf', en: 'Barnabas’s Moon-Cookie Sales' },
          col0: { de: 'Tag', en: 'Day' },
          col1: { de: 'Kekse', en: 'Cookies' },
          itemDe: 'Mondkekse',
          itemEn: 'moon cookies',
          rowLabels: [
            { de: 'Montag', en: 'Monday' },
            { de: 'Dienstag', en: 'Tuesday' },
            { de: 'Mittwoch', en: 'Wednesday' },
            { de: 'Donnerstag', en: 'Thursday' },
            { de: 'Freitag', en: 'Friday' },
          ],
        },
        {
          title: { de: 'Citty-Läden: Zauberfunken', en: 'Citty Shops: Magic Sparks' },
          col0: { de: 'Laden', en: 'Shop' },
          col1: { de: 'Funken', en: 'Sparks' },
          itemDe: 'Funken',
          itemEn: 'sparks',
          rowLabels: [
            { de: 'Bäckerei', en: 'Bakery' },
            { de: 'Schmiede', en: 'Forge' },
            { de: 'Hexenladen', en: 'Potions' },
            { de: 'Hut-Boutique', en: 'Hat Shop' },
            { de: 'Laternen-Turm', en: 'Tower' },
          ],
        },
      ];
      const theme = pickOne(themes);
      const rowCount = intensity === -1 ? 4 : 5;
      const rows = theme.rowLabels.slice(0, rowCount).map((label) => ({
        label,
        value: randInt(11, intensity === 2 ? 48 : 38),
      }));

      if (intensity === -1) {
        const pickIndices = pickOne([[0, 2], [1, 3], [0, 3]]);
        const chosen = pickIndices.map((idx) => rows[idx]);
        const sum = chosen[0].value + chosen[1].value;
        return {
          prompt: {
            de: `Lies aus der Tabelle ab: Wie viele ${theme.itemDe} sind es zusammen bei ${chosen[0].label.de} und ${chosen[1].label.de}?`,
            en: `Read the table: how many ${theme.itemEn} altogether for ${chosen[0].label.en} and ${chosen[1].label.en}?`,
          },
          expression: {
            de: `${chosen[0].label.de} + ${chosen[1].label.de} = ?`,
            en: `${chosen[0].label.en} + ${chosen[1].label.en} = ?`,
          },
          expected: { kind: 'integer', numberValue: sum },
          hint: {
            de: `Lies beide Werte ab und addiere: ${chosen[0].value} + ${chosen[1].value}!`,
            en: `Read both rows from the table and add: ${chosen[0].value} + ${chosen[1].value}!`,
          },
          diagram: {
            kind: 'data-table',
            title: theme.title,
            colHeaders: [theme.col0, theme.col1],
            rows,
            showBars: true,
          },
          expectedSeconds: 14,
        };
      }
      if (intensity === 0) {
        const iA = randInt(0, rowCount - 1);
        let iB = randInt(0, rowCount - 2);
        if (iB >= iA) iB += 1;
        const rowA = rows[iA];
        const rowB = rows[iB];
        const big = Math.max(rowA.value, rowB.value);
        const small = Math.min(rowA.value, rowB.value);
        return {
          prompt: {
            de: `Lies aus der Tabelle ab: Wie groß ist der Unterschied (${theme.itemDe}) zwischen ${rowA.label.de} und ${rowB.label.de}?`,
            en: `Read the table: what is the difference in ${theme.itemEn} between ${rowA.label.en} and ${rowB.label.en}?`,
          },
          expression: {
            de: `${rowA.label.de} vs. ${rowB.label.de} → Unterschied = ?`,
            en: `${rowA.label.en} vs. ${rowB.label.en} → Difference = ?`,
          },
          expected: { kind: 'integer', numberValue: big - small },
          hint: {
            de: `Lies beide Werte ab (${rowA.label.de}: ${rowA.value}, ${rowB.label.de}: ${rowB.value}) und rechne ${big} − ${small}!`,
            en: `Read both rows (${rowA.label.en}: ${rowA.value}, ${rowB.label.en}: ${rowB.value}) and subtract ${big} − ${small}!`,
          },
          diagram: {
            kind: 'data-table',
            title: theme.title,
            colHeaders: [theme.col0, theme.col1],
            rows,
            showBars: true,
          },
          expectedSeconds: 15,
        };
      }
      if (intensity === 1) {
        const pickIndices = pickOne([[0, 2, 4], [1, 2, 3], [0, 1, 4]]);
        const chosen = pickIndices.map((idx) => rows[idx]);
        const sum = chosen.reduce((acc, r) => acc + r.value, 0);
        const namesDe = chosen.map((r) => r.label.de).join(' + ');
        const namesEn = chosen.map((r) => r.label.en).join(' + ');
        const valsExpr = chosen.map((r) => r.value).join(' + ');
        return {
          prompt: {
            de: `Lies aus der Tabelle ab: Wie viele ${theme.itemDe} sind es zusammen bei ${namesDe}?`,
            en: `Read the table: how many ${theme.itemEn} in total for ${namesEn}?`,
          },
          expression: {
            de: `${namesDe} = ?`,
            en: `${namesEn} = ?`,
          },
          expected: { kind: 'integer', numberValue: sum },
          hint: {
            de: `Lies die Werte aus der Tabelle ab und addiere: ${valsExpr}!`,
            en: `Look up each row in the table and add: ${valsExpr}!`,
          },
          diagram: {
            kind: 'data-table',
            title: theme.title,
            colHeaders: [theme.col0, theme.col1],
            rows,
            showBars: true,
          },
          expectedSeconds: 17,
        };
      }
      // +2: Scan entire 5-row table for highest vs. lowest value!
      const vals = rows.map((r) => r.value);
      const hi = Math.max(...vals);
      const lo = Math.min(...vals);
      return {
        prompt: {
          de: `Untersuche die ganze Tabelle: Wie groß ist der Unterschied zwischen dem höchsten und dem niedrigsten Wert?`,
          en: `Scan the whole table: what is the difference between the highest and lowest value?`,
        },
        expression: {
          de: 'Höchster − Niedrigster = ?',
          en: 'Highest − Lowest = ?',
        },
        expected: { kind: 'integer', numberValue: hi - lo },
        hint: {
          de: `Höchster Balken = ${hi}, niedrigster Balken = ${lo} → rechne ${hi} − ${lo}!`,
          en: `Tallest bar = ${hi}, shortest bar = ${lo} → subtract ${hi} − ${lo}!`,
        },
        diagram: {
          kind: 'data-table',
          title: theme.title,
          colHeaders: [theme.col0, theme.col1],
          rows,
          showBars: true,
        },
        expectedSeconds: 17,
      };
    },
  },
  {
    id: 'g4-spinner-chance',
    grade: 4,
    branch: 'logic',
    lehrplanRef: 'M3/4 LB 4.2',
    requires: ['g4-charts-chance', 'g2-marble-chance'],
    trains: ['g2-marble-chance'],
    name: { de: 'Glücksrad-Zauber', en: 'Wheel of Chance' },
    topic: { de: 'Kl. 4 · Gewinnchancen am Glücksrad als Bruch', en: 'Gr. 4 · Spinner Probabilities as Fractions' },
    teacherName: TEACHERS.griselda.name,
    teacherShop: TEACHERS.griselda.shop,
    basePower: 22,
    accentColor: '#c578ff',
    explanationCards: [
      {
        text: {
          de: 'Bei einem Glücksrad mit gleich großen Feldern schreibst du die Gewinnchance als Bruch: günstige Gewinnfelder oben (Zähler), ALLE Felder unten (Nenner)!',
          en: 'On a spinner wheel with equal slices, write the winning chance as a fraction: winning slices on top (numerator), ALL slices on the bottom (denominator)!',
        },
        example: {
          de: '3 goldene von 8 Feldern → 3/8',
          en: '3 gold out of 8 slices → 3/8',
        },
        diagram: { kind: 'spinner-wheel', total: 8, gold: 3 },
      },
      {
        text: {
          de: 'Gewinnen ZWEI Farben gleichzeitig (z.B. Gold UND Silber), zählst du einfach alle Gewinnfelder oben zusammen — der Nenner unten bleibt die Gesamtzahl aller Felder!',
          en: 'If TWO colors win (like Gold AND Silver), simply add both winning slice counts on top — the bottom stays the total number of slices!',
        },
        example: {
          de: '3 Gold + 2 Silber von 8 Feldern → (3 + 2)/8 = 5/8',
          en: '3 gold + 2 silver out of 8 slices → (3 + 2)/8 = 5/8',
        },
        diagram: { kind: 'spinner-wheel', total: 8, gold: 3, silver: 2 },
      },
    ],
    fairyCheckNote: {
      de: 'Lumia dreht das Glücksrad: „Gewinnfelder oben, alle Felder unten — schon steht dein Wahrscheinlichkeits-Bruch!“',
      en: 'Lumia spins the wheel: “Winning slices on top, total slices on the bottom — instant probability fraction!”',
    },
    generate(intensity: IntensityLevel) {
      if (intensity === -1) {
        const total = pickOne([4, 6]);
        const good = randInt(1, total - 1);
        return {
          prompt: {
            de: 'Schau auf das Glücksrad: Wie groß ist die Gewinnchance auf Gold als Bruch?',
            en: 'Look at the spinner wheel: what is the winning chance for Gold as a fraction?',
          },
          expression: { de: 'Chance(Gold) = ? / ?', en: 'Chance(Gold) = ? / ?' },
          expected: { kind: 'fraction', num: good, den: total },
          hint: {
            de: `Zähler = goldene Felder (${good}), Nenner = alle Felder (${total}).`,
            en: `Numerator = gold slices (${good}), denominator = all slices (${total}).`,
          },
          diagram: { kind: 'spinner-wheel', total, gold: good },
          expectedSeconds: 12,
        };
      }
      if (intensity === 0) {
        const total = pickOne([6, 8, 10]);
        const good = randInt(1, total - 1);
        return {
          prompt: {
            de: 'Wie groß ist die Gewinnchance auf Gold als Bruch?',
            en: 'What is the winning chance for Gold as a fraction?',
          },
          expression: { de: 'Chance(Gold) = ? / ?', en: 'Chance(Gold) = ? / ?' },
          expected: { kind: 'fraction', num: good, den: total },
          hint: {
            de: `Zähle ${good} goldene Felder von insgesamt ${total} Feldern → ${good}/${total}.`,
            en: `Count ${good} gold slices out of ${total} total slices → ${good}/${total}.`,
          },
          diagram: { kind: 'spinner-wheel', total, gold: good },
          expectedSeconds: 13,
        };
      }
      const total = intensity === 1 ? pickOne([8, 10]) : pickOne([10, 12]);
      const gold = randInt(1, Math.floor(total / 2) - 1);
      const silver = randInt(1, Math.floor(total / 2) - 1);
      const good = gold + silver;
      return {
        prompt: {
          de: 'Gold UND Silber gewinnen! Wie groß ist die Gewinnchance als Bruch?',
          en: 'Both Gold AND Silver win! What is the winning chance as a fraction?',
        },
        expression: {
          de: 'Chance(Gold oder Silber) = ? / ?',
          en: 'Chance(Gold or Silver) = ? / ?',
        },
        expected: { kind: 'fraction', num: good, den: total },
        hint: {
          de: `Zähle beide Gewinnfarben zusammen: ${gold} + ${silver} = ${good} von ${total} Feldern!`,
          en: `Add both winning colors: ${gold} + ${silver} = ${good} out of ${total} slices!`,
        },
        diagram: { kind: 'spinner-wheel', total, gold, silver },
        expectedSeconds: 15,
      };
    },
  },
  {
    id: 'g4-written-mult',
    grade: 4,
    branch: 'arithmetic',
    lehrplanRef: 'M3/4 LB 1.2',
    requires: ['g3-semi-mult', 'g3-add-1000'],
    trains: ['g3-semi-mult', 'g3-add-1000', 'g2-mult'],
    name: { de: 'Doppel-Schmiede', en: 'Two-Digit Forge' },
    topic: { de: 'Kl. 4 · Schriftliches Multiplizieren (2-stellig)', en: 'Gr. 4 · Multi-Digit Written Multiplication' },
    teacherName: TEACHERS.silas.name,
    teacherShop: TEACHERS.silas.shop,
    basePower: 23,
    accentColor: '#ff70a6',
    explanationCards: [
      {
        text: {
          de: 'Bei 23 · 14 schmieden wir zuerst die Zehner-Zeile! Weil die 1 ein Zehner ist, steht ganz rechts eine 0 — dann rechnest du Ziffer für Ziffer: 1 · 3 = 3 und 1 · 2 = 2.',
          en: 'For 23 × 14, we forge the tens row first! Because the 1 stands for ten, put a 0 on the right — then multiply digit by digit: 1 × 3 = 3 and 1 × 2 = 2.',
        },
        example: {
          de: '23 · 14 → Zehner-Zeile: 1 · 3 = 3, 1 · 2 = 2, End-Null dazu → 230',
          en: '23 × 14 → Tens row: 1 × 3 = 3, 1 × 2 = 2, trailing 0 → 230',
        },
      },
      {
        text: {
          de: 'Jetzt die Einer-Zeile (mal 4) mit Übertrag: 4 · 3 = 12 (schreibe 2, merke 1), dann 4 · 2 + 1 = 9 → 92! Zuletzt addierst du beide Zeilen Spalte für Spalte von rechts nach links.',
          en: 'Next is the ones row (times 4) with a carry: 4 × 3 = 12 (write 2, carry 1), then 4 × 2 + 1 = 9 → 92! Finally add both rows column by column from right to left.',
        },
        example: {
          de: 'Einer: 4 · 3 = 12 (2, merke 1), 4 · 2 + 1 = 9 → 92 | 230 + 92 → 0+2=2, 3+9=12 (2, merke 1), 2+1=3 → 322',
          en: 'Ones: 4 × 3 = 12 (2, carry 1), 4 × 2 + 1 = 9 → 92 | 230 + 92 → 0+2=2, 3+9=12 (2, carry 1), 2+1=3 → 322',
        },
      },
      {
        text: {
          de: 'Und bei 3-stellig mal 2-stellig (wie 124 · 13)? Genau dieselben zwei Zeilen plus Spalten-Addition — nur eine Ziffer mehr vorne!',
          en: 'What about 3-digit × 2-digit (like 124 × 13)? Exact same two rows plus column addition — just one extra digit in front!',
        },
        example: {
          de: '124 · 13 → 124 · 10 = 1240 | 124 · 3 = 372 | 1240 + 372 = 1612',
          en: '124 × 13 → 124 × 10 = 1,240 | 124 × 3 = 372 | 1,240 + 372 = 1,612',
        },
      },
    ],
    fairyCheckNote: {
      de: 'Lumia rechnet mit: „Erst mal die Zehner mit End-Null, dann mal die Einer mit Übertrag, dann sauber Spalte für Spalte addieren!“',
      en: 'Lumia works along: “Tens row with trailing 0 first, then ones row with carries, then add column by column!”',
    },
    generate(intensity: IntensityLevel) {
      // Clean monotonic 4-tier written multiplication ladder:
      // -1: 2-digit × 11..15 (gentle carries)
      //  0: 2-digit × 12..29
      // +1: 2-digit × 23..58 (rich carries)
      // +2: 3-digit × 2-digit (full Grade 4 exam level!)
      const a =
        intensity === -1
          ? randInt(12, 24)
          : intensity === 0
            ? randInt(16, 39)
            : intensity === 1
              ? randInt(34, 86)
              : randInt(124, 348);
      const b =
        intensity === -1
          ? randInt(11, 15)
          : intensity === 0
            ? randInt(12, 29)
            : intensity === 1
              ? randInt(23, 58)
              : randInt(13, 46);
      return {
        prompt: { de: 'Multipliziere schriftlich Schritt für Schritt!', en: 'Multiply step-by-step in written columns!' },
        expression: {
          de: `${a} · ${b} = ?`,
          en: `${a} × ${b} = ?`,
        },
        expected: {
          kind: 'written-mult',
          writtenMultSpec: { a, b, product: a * b },
        },
        hint: {
          de: `Rechne erst ${a} · ${Math.floor(b / 10)} (Zehnerreihe mit 0), dann ${a} · ${b % 10}, und addiere beide Zeilen!`,
          en: `Compute ${a} × ${Math.floor(b / 10)} (tens row with 0), then ${a} × ${b % 10}, then add both rows!`,
        },
        expectedSeconds: intensity <= 0 ? 32 : 48,
      };
    },
  },
];
