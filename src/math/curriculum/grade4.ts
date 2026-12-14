import type { IntensityLevel, SpellDef } from '../types';
import { pickOne, randInt, TEACHERS } from './helpers';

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
          de: 'Bis zur Million gruppieren wir immer 3 Ziffern: Tausender-Päckchen + Hunderter/Zehner/Einer! 1000 · 1000 = 1.000.000.',
          en: 'Up to one million, digits group in threes: thousands + hundreds/tens/ones! 1000 × 1000 = 1,000,000.',
        },
      },
      {
        text: {
          de: 'Mit großen runden Zahlen rechnest du wie mit kleinen: 40.000 + 35.000 = 75.000 (einfach 40 + 35 Tausender)!',
          en: 'Round big numbers work just like small ones: 40,000 + 35,000 = 75,000 (just 40 + 35 thousands)!',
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
          expression: `${a} + ${b} = ?`,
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
          expression: `${a} + ${b} = ?`,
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
          de: `Ergänze bis ${target === 100000 ? '100.000' : '1.000.000'}!`,
          en: `Complement up to ${target.toLocaleString('en-US')}!`,
        },
        expression: `${part} + ? = ${target}`,
        expected: { kind: 'integer', numberValue: target - part },
        hint: {
          de: `Wie viel fehlt von ${part / 1000} Tausend bis ${target / 1000} Tausend?`,
          en: `How many thousands from ${part / 1000}k to ${target / 1000}k?`,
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
    requires: ['g2-tiling-area', 'g2-mult'],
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
      expression: 'U = ? cm (a = 6 cm, b = 4 cm)',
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
          expression: `a = ${w} cm, b = ${h} cm → U = ?`,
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
          de: 'Eine riesige Zahl teilen klingt wild — aber mit dem Treppchen-Trick machen wir sie Stück für Stück winzig! Wir wiederholen immer nur 4 Mini-Schritte: Teilen → Malnehmen → Abziehen → nächste Ziffer runterholen.',
          en: 'Dividing a giant number sounds scary — until you use the staircase trick! Just repeat 4 tiny steps over and over: Divide → Multiply back → Subtract → Bring down the next digit.',
        },
        example: {
          de: '744 : 6  →  erst 7 : 6 = 1, Rest 1',
          en: '744 ÷ 6  →  start with 7 ÷ 6 = 1, remainder 1',
        },
      },
      {
        text: {
          de: 'Und was, wenn der Teiler mal gar nicht hineinpasst — wie bei 1 : 4? Keine Panik! Schreib einfach eine 0 ins Ergebnis und hol sofort die nächste Ziffer dazu!',
          en: 'And what if the divisor doesn’t fit at all — like 1 ÷ 4? No panic! Just write a 0 in your answer and bring down the next digit right away!',
        },
        example: {
          de: '816 : 4  →  1 : 4 = 0  →  16 : 4 = 4  →  204',
          en: '816 ÷ 4  →  1 ÷ 4 = 0  →  16 ÷ 4 = 4  →  204',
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
        expression: `${dividend} : ${d} = ?`,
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
    requires: ['g2-div-rem'],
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
          de: 'Der Quersummen-Zauber für 3 und 9: Addiere alle Ziffern! Bei 243 ist 2 + 4 + 3 = 9 → durch 3 UND durch 9 teilbar!',
          en: 'Digit-sum magic for 3 and 9: add all digits! For 243, 2 + 4 + 3 = 9 → divisible by BOTH 3 and 9!',
        },
      },
    ],
    fairyCheckNote: {
      de: 'Lumia staunt: „Die Quersumme verrät sofort, ob 3 oder 9 hineinpasst — wie Zauberei!“',
      en: 'Lumia gasps: “The digit sum instantly tells if 3 or 9 divides it — pure magic!”',
    },
    generate(intensity: IntensityLevel) {
      if (intensity <= 0) {
        const d1 = randInt(1, 9);
        const d2 = randInt(0, 9);
        const d3 = randInt(1, 9);
        const num = d1 * 100 + d2 * 10 + d3;
        return {
          prompt: { de: 'Berechne die Quersumme der Zahl!', en: 'Compute the digit sum of this number!' },
          expression: `Quersumme(${num}) = ?`,
          expected: { kind: 'integer', numberValue: d1 + d2 + d3 },
          hint: {
            de: `Addiere alle Ziffern: ${d1} + ${d2} + ${d3}.`,
            en: `Add every digit: ${d1} + ${d2} + ${d3}.`,
          },
          expectedSeconds: 11,
        };
      }
      const div = intensity === 1 ? 3 : 9;
      const d1 = randInt(1, 8);
      const d2 = randInt(1, 8);
      const rem = (d1 + d2) % div;
      const missing = rem === 0 ? div : div - rem;
      return {
        prompt: {
          de: `Welche Ziffer (1–9) fehlt, damit die Zahl durch ${div} teilbar ist?`,
          en: `Which single digit (1–9) makes this number divisible by ${div}?`,
        },
        expression: `${d1}${d2}_  ist durch ${div} teilbar`,
        expected: { kind: 'integer', numberValue: missing },
        hint: {
          de: `Die Quersumme ${d1} + ${d2} + ? muss durch ${div} teilbar sein!`,
          en: `The digit sum ${d1} + ${d2} + ? must be a multiple of ${div}!`,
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
    requires: ['g3-units', 'g2-mult'],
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
          de: 'Beispiel: Bei Maßstab 1 : 200 sind 3 cm auf dem Plan genau 3 · 200 cm = 600 cm = 6 m in Wirklichkeit!',
          en: 'Example: at scale 1 : 200, 3 cm on the map equals 3 × 200 cm = 600 cm = 6 m in real life!',
        },
      },
    ],
    fairyCheckNote: {
      de: 'Lumia rollt die Stadtkarte aus: „1 : 100 heißt einfach: Karten-Zentimeter mal 100!“',
      en: 'Lumia unrolls the town map: “1 : 100 simply means multiply map cm by 100!”',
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
        expectedSeconds: 16,
      };
    },
  },
  {
    id: 'g4-charts-chance',
    grade: 4,
    branch: 'logic',
    lehrplanRef: 'M3/4 LB 4.1',
    lehrplanSecondaryRefs: ['M3/4 LB 4.2'],
    requires: ['g2-dice-tally'],
    trains: ['g2-dice-tally'],
    name: { de: 'Glücksrad-Tabelle', en: 'Spinner & Table' },
    topic: { de: 'Kl. 4 · Diagramme, Tabellen & Gewinnchancen', en: 'Gr. 4 · Reading Charts & Spinners' },
    teacherName: TEACHERS.griselda.name,
    teacherShop: TEACHERS.griselda.shop,
    basePower: 20,
    accentColor: '#c578ff',
    explanationCards: [
      {
        text: {
          de: 'Aus Tabellen liest du Gesamtwerte und Unterschiede ab: Wenn am Montag 18, Dienstag 24 und Mittwoch 15 Laternen leuchteten, sind das 18 + 24 + 15 = 57 zusammen!',
          en: 'From tables you read totals and differences: if 18 lanterns glowed Monday, 24 Tuesday, and 15 Wednesday, that’s 18 + 24 + 15 = 57 total!',
        },
      },
      {
        text: {
          de: 'Bei einem Glücksrad mit 8 gleich großen Feldern, davon 3 Goldfelder, ist die Gewinnchance 3 von 8 (also 3/8)!',
          en: 'On a spinner with 8 equal slices where 3 are gold, the winning chance is 3 out of 8 (3/8)!',
        },
      },
    ],
    fairyCheckNote: {
      de: 'Lumia dreht das Glücksrad: „Günstige Felder geteilt durch alle Felder — das ist schon ein Bruch!“',
      en: 'Lumia spins the wheel: “Winning slices over total slices — that’s already a fraction!”',
    },
    generate(intensity: IntensityLevel) {
      if (intensity <= 0) {
        const a = randInt(12, 35);
        const b = randInt(15, 40);
        const c = randInt(10, 30);
        const askDiff = intensity === 0 && Math.random() < 0.5;
        if (askDiff) {
          const big = Math.max(a, b);
          const small = Math.min(a, b);
          return {
            prompt: {
              de: `Tabelle: Mo = ${a}, Di = ${b}. Wie viele mehr am stärkeren Tag?`,
              en: `Table: Mon = ${a}, Tue = ${b}. How many more on the busier day?`,
            },
            expression: '',
            expected: { kind: 'integer', numberValue: big - small },
            hint: { de: `Ziehe die kleinere Zahl von der größeren ab.`, en: `Subtract the smaller from the bigger.` },
            expectedSeconds: 12,
            riddleStyle: 'word-problem',
          };
        }
        return {
          prompt: {
            de: `Laternentabelle: Mo = ${a}, Di = ${b}, Mi = ${c}. Wie viele insgesamt?`,
            en: `Lantern table: Mon = ${a}, Tue = ${b}, Wed = ${c}. Total altogether?`,
          },
          expression: '',
          expected: { kind: 'integer', numberValue: a + b + c },
          hint: { de: `Addiere erst ${a} + ${b} = ${a + b}, dann + ${c}.`, en: `Add ${a} + ${b} = ${a + b}, then + ${c}.` },
          expectedSeconds: 15,
          riddleStyle: 'word-problem',
        };
      }
      const total = pickOne(intensity === 1 ? [6, 8, 10] : [8, 10, 12]);
      const good = randInt(1, total - 1);
      return {
        prompt: {
          de: `Ein Glücksrad hat ${total} gleiche Felder, davon ${good} Goldfelder. Gewinnchance als Bruch?`,
          en: `A spinner has ${total} equal slices, with ${good} gold slices. Winning chance as a fraction?`,
        },
        expression: `P(Gold) = ? / ?`,
        expected: { kind: 'fraction', num: good, den: total },
        hint: {
          de: `Zähler = günstige Felder (${good}), Nenner = alle Felder (${total}).`,
          en: `Numerator = winning slices (${good}), denominator = total slices (${total}).`,
        },
        expectedSeconds: 13,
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
          de: 'Zwei große Zahlen malnehmen? In der Schmiede zerlegen wir die zweite Zahl einfach in Zehner und Einer! Zuerst mal die Zehner (darum die 0 hinten!), dann mal die Einer.',
          en: 'Multiplying two big numbers? At my forge, we just split the second number into tens and ones! Multiply by the tens first (that’s why we put a 0 at the end!), then by the ones.',
        },
        example: {
          de: '23 · 14  →  23 · 10 = 230   und   23 · 4 = 92',
          en: '23 × 14  →  23 × 10 = 230   and   23 × 4 = 92',
        },
      },
      {
        text: {
          de: 'Jetzt liegen beide Teil-Ergebnisse schön ordentlich untereinander! Einfach Spalte für Spalte von rechts nach links zusammenzählen — fertig geschmiedet!',
          en: 'Now both partial answers sit neatly stacked in columns! Just add them column by column from right to left — forged and finished!',
        },
        example: {
          de: '230 + 92 = 322',
          en: '230 + 92 = 322',
        },
      },
    ],
    fairyCheckNote: {
      de: 'Lumia rechnet mit: „Erst mal die Zehner mit End-Null, dann mal die Einer, dann sauber Spalte für Spalte addieren!“',
      en: 'Lumia works along: “Tens row with trailing 0 first, then ones row, then add column by column!”',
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
        expression: `${a} · ${b} = ?`,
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
