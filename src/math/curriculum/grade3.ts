import type { IntensityLevel, SpellDef } from '../types';
import { pickOne, randInt, TEACHERS } from './helpers';

export const GRADE3_SPELLS: readonly SpellDef[] = [
  {
    id: 'g3-round-place',
    grade: 3,
    branch: 'logic',
    lehrplanRef: 'M3/4 LB 1.1',
    requires: ['g2-add-100'],
    name: { de: 'Stellen-Kompass', en: 'Place-Value Compass' },
    topic: { de: 'Kl. 3 · Stellenwerte & Runden bis 1000', en: 'Gr. 3 · Place Value & Rounding to 1000' },
    teacherName: TEACHERS.ollie.name,
    teacherShop: TEACHERS.ollie.shop,
    basePower: 11,
    accentColor: '#ffd25a',
    explanationCards: [
      {
        text: {
          de: 'Jede Ziffer hat ihren Stellenwert: H = Hunderter, Z = Zehner, E = Einer! In 473 stehen 4 H + 7 Z + 3 E = 400 + 70 + 3. Das Zeichen ≈ bedeutet „ungefähr“ (gerundet).',
          en: 'Every digit has its place value: H = hundreds, T = tens, O = ones! In 473 you have 4 H + 7 T + 3 O = 400 + 70 + 3. The symbol ≈ means “approximately” (rounded).',
        },
        example: {
          de: '4 H + 7 Z + 3 E = 473   |   Zeichen ≈ bedeutet „ungefähr“',
          en: '4 H + 7 T + 3 O = 473   |   Symbol ≈ means “approximately”',
        },
      },
      {
        text: {
          de: 'Beim Runden schaust du immer auf die Nachbarziffer RECHTS daneben! Für Zehner (Z) prüfst du die Einerziffer: 0–4 rundet AB (62 ≈ 60), 5–9 rundet AUF (47 ≈ 50). Ziffern rechts werden zu 0!',
          en: 'When rounding, always inspect the neighbor digit to the RIGHT! For tens (T), check the ones digit: 0–4 rounds DOWN (62 ≈ 60), 5–9 rounds UP (47 ≈ 50). Digits to the right become 0!',
        },
        example: {
          de: '62 ≈ 60 (Einer 2 → ab)   |   47 ≈ 50 (Einer 7 → auf)',
          en: '62 ≈ 60 (ones 2 → down)   |   47 ≈ 50 (ones 7 → up)',
        },
      },
      {
        text: {
          de: 'Für Hunderter (H) prüfst du die Zehnerziffer! Bei 324 ist die Zehnerziffer 2 → abrunden auf 300 (Zehner und Einer werden 0). Bei 368 ist die Zehnerziffer 6 → aufrunden auf 400!',
          en: 'For hundreds (H), check the tens digit! In 324, the tens digit is 2 → round down to 300 (tens and ones become 0). In 368, the tens digit is 6 → round up to 400!',
        },
        example: {
          de: '324 ≈ 300 (Zehner 2 → ab)   |   368 ≈ 400 (Zehner 6 → auf)',
          en: '324 ≈ 300 (tens 2 → down)   |   368 ≈ 400 (tens 6 → up)',
        },
      },
    ],
    fairyCheckNote: {
      de: 'Lumia merkt sich: „Ab der 5 wird aufgerundet — darunter bleibt es unten!“',
      en: 'Lumia remembers: “5 or more, raise the score — 4 or less, let it rest!”',
    },
    generate(intensity: IntensityLevel) {
      if (intensity === -1) {
        const h = randInt(1, 9);
        const t = randInt(1, 9);
        const o = randInt(1, 9);
        return {
          prompt: { de: 'Setze die Zahl aus H, Z, E zusammen!', en: 'Build the number from H, T, O!' },
          expression: { de: `${h} H + ${t} Z + ${o} E = ?`, en: `${h} H + ${t} T + ${o} O = ?` },
          expected: { kind: 'integer', numberValue: h * 100 + t * 10 + o },
          hint: {
            de: `${h * 100} + ${t * 10} + ${o}.`,
            en: `${h * 100} + ${t * 10} + ${o}.`,
          },
          expectedSeconds: 10,
        };
      }
      if (intensity === 0) {
        const n = randInt(12, 98);
        const rounded = Math.round(n / 10) * 10;
        return {
          prompt: { de: 'Runde auf volle Zehner!', en: 'Round to the nearest ten!' },
          expression: { de: `${n} ≈ ? (Z)`, en: `${n} ≈ ? (T)` },
          expected: { kind: 'integer', numberValue: rounded },
          hint: {
            de: `Schau auf die Einerziffer ${n % 10}: ab 5 aufrunden, sonst abrunden.`,
            en: `Look at the ones digit ${n % 10}: 5+ rounds up, 0–4 rounds down.`,
          },
          expectedSeconds: 10,
        };
      }
      const n =
        intensity === 2
          ? pickOne([randInt(105, 149), randInt(150, 195), randInt(850, 899), randInt(945, 995)])
          : randInt(2, 7) * 100 + randInt(1, 9) * 10 + randInt(1, 9);
      const rounded = Math.round(n / 100) * 100;
      return {
        prompt: { de: 'Runde auf volle Hunderter!', en: 'Round to the nearest hundred!' },
        expression: `${n} ≈ ? (H)`,
        expected: { kind: 'integer', numberValue: rounded },
        hint: {
          de: `Schau auf die Zehnerziffer ${Math.floor((n % 100) / 10)}: ab 5 aufrunden!`,
          en: `Look at the tens digit ${Math.floor((n % 100) / 10)}: 5 or higher rounds up!`,
        },
        expectedSeconds: 12,
      };
    },
  },
  {
    id: 'g3-add-1000',
    grade: 3,
    branch: 'arithmetic',
    lehrplanRef: 'M3/4 LB 1.2',
    requires: ['g2-add-100'],
    trains: ['g2-add-100'],
    name: { de: 'Tausender-Strahl', en: 'Thousand Ray' },
    topic: { de: 'Kl. 3 · Addieren bis 1000', en: 'Gr. 3 · Addition up to 1000' },
    teacherName: TEACHERS.morganna.name,
    teacherShop: TEACHERS.morganna.shop,
    basePower: 13,
    accentColor: '#c578ff',
    explanationCards: [
      {
        text: {
          de: 'Große Zahlen zerlegen wir nach Stellenwerten: Hunderter, Zehner, Einer! Bei 340 + 280 rechnest du erst 300 + 200 = 500.',
          en: 'Split big numbers by place value: hundreds, tens, ones! For 340 + 280, first add 300 + 200 = 500.',
        },
        example: {
          de: '340 + 280:  300 + 200 = 500',
          en: '340 + 280:  300 + 200 = 500',
        },
      },
      {
        text: {
          de: 'Dann die Zehner: 40 + 80 = 120! Alles zusammen: 500 + 120 = 620. Für beliebige dreistellige Zahlen nutzt du das schriftliche Addieren mit Übertrag!',
          en: 'Then the tens: 40 + 80 = 120! Together: 500 + 120 = 620. For full 3-digit numbers, line up columns and carry 1 whenever a column reaches 10!',
        },
        example: {
          de: '40 + 80 = 120   |   500 + 120 = 620',
          en: '40 + 80 = 120   |   500 + 120 = 620',
        },
      },
      {
        text: {
          de: 'Schriftlich von rechts nach links bei 478 + 367: Einer 8 + 7 = 15 (schreibe 5, merke 1). Zehner 7 + 6 + 1 = 14 (schreibe 4, merke 1). Hunderter 4 + 3 + 1 = 8 → 845!',
          en: 'Column addition right to left for 478 + 367: ones 8 + 7 = 15 (write 5, carry 1). Tens 7 + 6 + 1 = 14 (write 4, carry 1). Hundreds 4 + 3 + 1 = 8 → 845!',
        },
        example: {
          de: '478 + 367:  8+7=15 (Ü1)   |   7+6+1=14 (Ü1)   |   4+3+1=8 → 845',
          en: '478 + 367:  8+7=15 (c1)   |   7+6+1=14 (c1)   |   4+3+1=8 → 845',
        },
      },
    ],
    fairyCheckNote: {
      de: 'Lumia nickt eifrig: „Hunderter zu Hundertern, Zehner zu Zehnern — und Übertrag nicht vergessen!“',
      en: 'Lumia nods eagerly: “Hundreds with hundreds, tens with tens — and don’t forget the carry!”',
    },
    generate(intensity: IntensityLevel) {
      let a: number;
      let b: number;
      if (intensity === -1) {
        a = randInt(1, 5) * 100 + randInt(1, 4) * 10;
        b = randInt(1, 3) * 100 + randInt(1, 4) * 10;
      } else if (intensity === 0) {
        a = randInt(12, 48) * 10;
        b = randInt(12, 45) * 10;
      } else if (intensity === 1) {
        a = randInt(135, 560);
        b = randInt(125, 380);
      } else {
        a = randInt(268, 685);
        b = randInt(245, Math.min(598, 999 - a));
      }
      return {
        prompt: { de: 'Addiere im Zahlenraum bis 1000!', en: 'Add up to 1000!' },
        expression: `${a} + ${b} = ?`,
        expected: { kind: 'integer', numberValue: a + b },
        hint: {
          de: `Rechne erst die Hunderter, dann die Zehner, dann die Einer zusammen.`,
          en: `Add hundreds first, then tens, then ones.`,
        },
        expectedSeconds: 16,
      };
    },
  },
  {
    id: 'g3-written-sub',
    grade: 3,
    branch: 'arithmetic',
    lehrplanRef: 'M3/4 LB 1.2',
    requires: ['g2-add-100'],
    trains: ['g1-sub-10', 'g2-add-100'],
    name: { de: 'Kessel-Abzug', en: 'Cauldron Subtraction' },
    topic: { de: 'Kl. 3 · Schriftliches Subtrahieren bis 1000', en: 'Gr. 3 · Written Subtraction up to 1000' },
    teacherName: TEACHERS.morganna.name,
    teacherShop: TEACHERS.morganna.shop,
    basePower: 14,
    accentColor: '#ff70a6',
    explanationCards: [
      {
        text: {
          de: 'Schreibe beim schriftlichen Subtrahieren H, Z und E genau untereinander und rechne von rechts nach links! Ohne Entbündeln bei 568 − 234: Einer 8 − 4 = 4, Zehner 6 − 3 = 3, Hunderter 5 − 2 = 3 → 334!',
          en: 'For written subtraction, line up H, T, and O columns and subtract right to left! Without borrowing for 568 − 234: ones 8 − 4 = 4, tens 6 − 3 = 3, hundreds 5 − 2 = 3 → 334!',
        },
        example: {
          de: '568 − 234:  8−4=4   |   6−3=3   |   5−2=3 → 334',
          en: '568 − 234:  8−4=4   |   6−3=3   |   5−2=3 → 334',
        },
      },
      {
        text: {
          de: 'Ist oben eine Ziffer zu klein, musst du entbündeln (borgen)! Bei 542 − 168: Einer 2 − 8 braucht 1 Zehner (12 − 8 = 4, übrig bleiben 3 Zehner). Zehner 3 − 6 braucht 1 Hunderter (13 − 6 = 7, übrig bleiben 4 Hunderter). Hunderter 4 − 1 = 3 → 374!',
          en: 'When a top digit is too small, borrow from the next column! For 542 − 168: ones 2 − 8 needs 1 ten (12 − 8 = 4, leaving 3 tens). Tens 3 − 6 needs 1 hundred (13 − 6 = 7, leaving 4 hundreds). Hundreds 4 − 1 = 3 → 374!',
        },
        example: {
          de: '542 − 168:  12−8=4   |   13−6=7   |   4−1=3 → 374',
          en: '542 − 168:  12−8=4   |   13−6=7   |   4−1=3 → 374',
        },
      },
      {
        text: {
          de: 'Kopfrechen-Abkürzung & Probe: Bei 500 − 198 rechne erst 500 − 200 = 300 und gib 2 zurück → 302! Du kannst auch schrittweise abziehen (−100, −60, −8) oder mit Plus prüfen: 374 + 168 = 542!',
          en: 'Mental shortcut & check: for 500 − 198, do 500 − 200 = 300 and add 2 back → 302! You can also step down (−100, −60, −8) or verify by adding up: 374 + 168 = 542!',
        },
        example: {
          de: '500 − 198 = 500 − 200 + 2 = 302   |   Probe: 374 + 168 = 542',
          en: '500 − 198 = 500 − 200 + 2 = 302   |   Check: 374 + 168 = 542',
        },
      },
    ],
    fairyCheckNote: {
      de: 'Lumia rechnet nach: „374 + 168 = 542 — die Plus-Probe passt immer!“',
      en: 'Lumia checks: “374 + 168 = 542 — the addition reverse check always works!”',
    },
    generate(intensity: IntensityLevel) {
      let a: number;
      let b: number;
      if (intensity === -1) {
        a = randInt(4, 9) * 100 + randInt(5, 9) * 10;
        b = randInt(1, 3) * 100 + randInt(1, 4) * 10;
      } else if (intensity === 0) {
        a = randInt(350, 890);
        b = randInt(110, Math.min(340, a - 50));
      } else if (intensity === 1) {
        a = randInt(420, 950);
        b = randInt(145, a - 80);
      } else {
        a = randInt(600, 999);
        b = randInt(237, a - 120);
      }
      return {
        prompt: { de: 'Subtrahiere im Zahlenraum bis 1000!', en: 'Subtract within 1000!' },
        expression: `${a} − ${b} = ?`,
        expected: { kind: 'integer', numberValue: a - b },
        hint: {
          de: `Ziehe schrittweise Hunderter, Zehner und Einer ab (oder ergänze von ${b} bis ${a}).`,
          en: `Subtract hundreds, tens, then ones step-by-step (or count up from ${b} to ${a}).`,
        },
        expectedSeconds: 18,
      };
    },
  },
  {
    id: 'g3-semi-mult',
    grade: 3,
    branch: 'arithmetic',
    lehrplanRef: 'M3/4 LB 1.2',
    requires: ['g2-mult', 'g2-add-100'],
    trains: ['g2-mult'],
    name: { de: 'Amboss-Spalter', en: 'Anvil Splitter' },
    topic: { de: 'Kl. 3 · Halbschriftliches Multiplizieren', en: 'Gr. 3 · Distributive Split-Multiplication' },
    teacherName: TEACHERS.silas.name,
    teacherShop: TEACHERS.silas.shop,
    basePower: 16,
    accentColor: '#ff70a6',
    explanationCards: [
      {
        text: {
          de: 'Wie rechnet man 4 · 27 ganz leicht im Kopf? Spalte die 27 in Zehner und Einer: 27 = 20 + 7!',
          en: 'How do you solve 4 × 27 easily in your head? Split 27 into tens and ones: 27 = 20 + 7!',
        },
        example: {
          de: '27 = 20 + 7',
          en: '27 = 20 + 7',
        },
      },
      {
        text: {
          de: 'Nullen-Trick für Zehner: 4 · 20 = 80 (denke 4 · 2 = 8 und hänge die 0 an)! Dann noch 4 · 7 = 28. Zusammen: 80 + 28 = 108! (Das ist schon das Distributivgesetz!)',
          en: 'Trailing-zero trick for tens: 4 × 20 = 80 (think 4 × 2 = 8 and attach the 0)! Then 4 × 7 = 28. Add them: 80 + 28 = 108! (That’s the distributive law!)',
        },
        example: {
          de: '4 · 20 = 80   |   4 · 7 = 28   |   80 + 28 = 108',
          en: '4 × 20 = 80   |   4 × 7 = 28   |   80 + 28 = 108',
        },
      },
    ],
    fairyCheckNote: {
      de: 'Lumia staunt: „Große Zahl in Zehner + Einer spalten, beide malnehmen, addieren — genial!“',
      en: 'Lumia marvels: “Split into tens + ones, multiply both, then add — genius!”',
    },
    generate(intensity: IntensityLevel) {
      const f = intensity === -1 ? randInt(2, 4) : intensity === 0 ? randInt(3, 6) : intensity === 1 ? randInt(4, 8) : randInt(6, 9);
      const n = intensity === -1 ? randInt(12, 19) : intensity === 0 ? randInt(14, 38) : intensity === 1 ? randInt(23, 68) : randInt(42, 96);
      const tens = Math.floor(n / 10) * 10;
      const ones = n % 10;
      return {
        prompt: { de: 'Spalte die Zahl in Zehner und Einer!', en: 'Split into tens and ones!' },
        expression: { de: `${f} · ${n} = ?`, en: `${f} × ${n} = ?` },
        expected: { kind: 'integer', numberValue: f * n },
        hint:
          ones === 0
            ? {
                de: `Nullen-Trick: Rechne ${f} · ${n / 10} = ${f * (n / 10)} und hänge eine 0 an!`,
                en: `Trailing-zero trick: compute ${f} × ${n / 10} = ${f * (n / 10)} and attach a 0!`,
              }
            : {
                de: `${f} · ${tens} = ${f * tens} und ${f} · ${ones} = ${f * ones}. Jetzt zusammenzählen!`,
                en: `${f} × ${tens} = ${f * tens} and ${f} × ${ones} = ${f * ones}. Now add them!`,
              },
        expectedSeconds: 16,
      };
    },
  },
  {
    id: 'g3-units',
    grade: 3,
    branch: 'measures',
    lehrplanRef: 'M3/4 LB 3.2',
    requires: ['g3-add-1000'],
    name: { de: 'Einheiten-Wandler', en: 'Unit Alchemist' },
    topic: { de: 'Kl. 3 · Längen & Gewichte (m, cm, kg, g)', en: 'Gr. 3 · Metric Units (m, cm, kg, g)' },
    teacherName: TEACHERS.morganna.name,
    teacherShop: TEACHERS.morganna.shop,
    basePower: 14,
    accentColor: '#56f5a8',
    explanationCards: [
      {
        text: {
          de: 'Merke dir die Zauber-Schlüssel der Maßeinheiten: 1 m = 100 cm, 1 km = 1000 m, und 1 kg = 1000 g!',
          en: 'Remember the magic conversion keys: 1 m = 100 cm, 1 km = 1000 m, and 1 kg = 1000 g!',
        },
        example: {
          de: '1 m = 100 cm   |   1 km = 1000 m   |   1 kg = 1000 g',
          en: '1 m = 100 cm   |   1 km = 1000 m   |   1 kg = 1000 g',
        },
      },
      {
        text: {
          de: 'Wandle immer erst die große Einheit um und addiere dann: 2 m 35 cm = 200 cm + 35 cm = 235 cm! Und 3 kg 400 g = 3000 g + 400 g = 3400 g.',
          en: 'Always convert the bigger unit first, then add: 2 m 35 cm = 200 cm + 35 cm = 235 cm! And 3 kg 400 g = 3000 g + 400 g = 3400 g.',
        },
        example: {
          de: '2 m 35 cm = 200 cm + 35 cm = 235 cm   |   3 kg 400 g = 3000 g + 400 g = 3400 g',
          en: '2 m 35 cm = 200 cm + 35 cm = 235 cm   |   3 kg 400 g = 3000 g + 400 g = 3400 g',
        },
      },
      {
        text: {
          de: 'Achtung, Null-Falle! Vergiss bei kleinen Zahlen nie die Null als Platzhalter: 3 m 7 cm = 300 cm + 7 cm = 307 cm (NICHT 37 cm!). Genauso: 2 kg 50 g = 2000 g + 50 g = 2050 g!',
          en: 'Watch out for the zero-placeholder trap! Never drop the zero: 3 m 7 cm = 300 cm + 7 cm = 307 cm (NOT 37 cm!). Same for grams: 2 kg 50 g = 2000 g + 50 g = 2050 g!',
        },
        example: {
          de: '3 m 7 cm = 300 cm + 7 cm = 307 cm   |   2 kg 50 g = 2000 g + 50 g = 2050 g',
          en: '3 m 7 cm = 300 cm + 7 cm = 307 cm   |   2 kg 50 g = 2000 g + 50 g = 2050 g',
        },
      },
    ],
    fairyCheckNote: {
      de: 'Lumia reimt: „Zenti heißt 100, Kilo heißt 1000 — so verwechsle ich sie nie!“',
      en: 'Lumia rhymes: “Centi means 100, Kilo means 1000 — I’ll never mix them up!”',
    },
    generate(intensity: IntensityLevel) {
      if (intensity <= 0) {
        const m = randInt(1, intensity === -1 ? 4 : 8);
        const cm = intensity === -1 ? pickOne([10, 20, 50]) : randInt(5, 95);
        return {
          prompt: { de: 'Wandle alles in Zentimeter (cm) um!', en: 'Convert everything into centimeters (cm)!' },
          expression: `${m} m ${cm} cm = ? cm`,
          expected: { kind: 'integer', numberValue: m * 100 + cm, unit: 'cm' },
          hint: {
            de: `${m} m = ${m * 100} cm. Zähle ${cm} cm dazu!`,
            en: `${m} m = ${m * 100} cm. Add ${cm} cm!`,
          },
          expectedSeconds: 12,
        };
      }
      const kg = randInt(1, 6);
      const g = intensity === 1 ? pickOne([250, 500, 750]) : randInt(50, 950);
      return {
        prompt: { de: 'Wandle alles in Gramm (g) um!', en: 'Convert everything into grams (g)!' },
        expression: `${kg} kg ${g} g = ? g`,
        expected: { kind: 'integer', numberValue: kg * 1000 + g, unit: 'g' },
        hint: {
          de: `1 kg = 1000 g, also ${kg} kg = ${kg * 1000} g!`,
          en: `1 kg = 1000 g, so ${kg} kg = ${kg * 1000} g!`,
        },
        expectedSeconds: 13,
      };
    },
  },
  {
    id: 'g3-symmetry-grid',
    grade: 3,
    branch: 'geometry',
    lehrplanRef: 'M3/4 LB 2.3',
    lehrplanSecondaryRefs: ['M3/4 LB 2.1'],
    requires: ['g2-tiling-area'],
    name: { de: 'Spiegel-Plan', en: 'Mirror Blueprint' },
    topic: { de: 'Kl. 3 · Symmetrieachsen & Gitter-Pläne', en: 'Gr. 3 · Symmetry Axes & Grid Moves' },
    teacherName: TEACHERS.silas.name,
    teacherShop: TEACHERS.silas.shop,
    basePower: 15,
    accentColor: '#62ffd0',
    explanationCards: [
      {
        text: {
          de: 'Eine Symmetrieachse ist eine Faltlinie, an der beide Hälften exakt aufeinanderpassen! Quadrat = 4 Achsen, Rechteck (kein Quadrat) = 2, gleichseitiges Dreieck = 3. Ein gleichschenkliges Dreieck (2 gleiche Seiten, nicht gleichseitig) hat 1 Achse, ein regelmäßiges Sechseck (6 gleiche Seiten) hat 6!',
          en: 'An axis of symmetry is a fold line where both halves match identically! Square = 4 axes, rectangle (not a square) = 2, equilateral triangle = 3. An isosceles triangle (2 equal sides, not equilateral) has 1 axis, and a regular hexagon (6 equal sides) has 6!',
        },
        example: {
          de: 'Quadrat = 4   |   Rechteck = 2   |   gleichschenkl. Dreieck = 1   |   regelm. Sechseck = 6',
          en: 'Square = 4   |   Rectangle = 2   |   Isosceles triangle = 1   |   Regular hexagon = 6',
        },
      },
      {
        text: {
          de: 'Spiegeln an einer senkrechten Spiegelachse klappt in 2 Schritten! Liegt der Spiegel bei Spalte 5 und der Punkt bei Spalte 3, ist der Abstand 5 − 3 = 2 Schritte links. Gehe genauso weit nach rechts: 5 + 2 = 7!',
          en: 'Reflecting across a vertical mirror line takes 2 steps! If the mirror is at column 5 and the point is at column 3, the distance is 5 − 3 = 2 steps left. Step 2 spaces right of the mirror: 5 + 2 = 7!',
        },
        example: {
          de: 'Spiegel bei 5, Punkt bei 3:  Abstand 5 − 3 = 2   |   Spiegelpunkt: 5 + 2 = 7',
          en: 'Mirror at 5, point at 3:  distance 5 − 3 = 2   |   Mirror point: 5 + 2 = 7',
        },
        diagram: { kind: 'mirror-grid', minCol: 1, maxCol: 9, mirrorCol: 5, pointCol: 3 },
      },
    ],
    fairyCheckNote: {
      de: 'Lumia faltet ein Papier-Quadrat: „Senkrecht, waagrecht und beide Diagonalen — genau 4 Achsen!“',
      en: 'Lumia folds a paper square: “Vertical, horizontal, and both diagonals — 4 axes!”',
    },
    generate(intensity: IntensityLevel) {
      if (intensity <= 0) {
        const items = [
          { de: 'Rechteck (kein Quadrat)', en: 'rectangle (not a square)', axes: 2, shape: 'rectangle' as const },
          { de: 'Quadrat', en: 'square', axes: 4, shape: 'square' as const },
          { de: 'gleichseitiges Dreieck', en: 'equilateral triangle', axes: 3, shape: 'equilateral-triangle' as const },
          { de: 'gleichschenkliges Dreieck (nicht gleichseitig)', en: 'isosceles triangle (not equilateral)', axes: 1, shape: 'isosceles-triangle' as const },
          { de: 'regelmäßiges Sechseck', en: 'regular hexagon', axes: 6, shape: 'hexagon' as const },
        ];
        const chosen = pickOne(intensity === -1 ? items.slice(0, 3) : items);
        const enArt = /^[aeiou]/i.test(chosen.en) ? 'an' : 'a';
        return {
          prompt: {
            de: `Wie viele Symmetrieachsen hat ein ${chosen.de}?`,
            en: `How many axes of symmetry does ${enArt} ${chosen.en} have?`,
          },
          expression: { de: `${chosen.de} → ?`, en: `${chosen.en} → ?` },
          expected: { kind: 'integer', numberValue: chosen.axes },
          hint: {
            de: 'Überlege, entlang welcher geraden Linien du die Figur exakt deckungsgleich falten kannst.',
            en: 'Imagine folding the shape along straight lines so both halves match exactly.',
          },
          diagram: { kind: 'shape-2d', shape: chosen.shape },
          expectedSeconds: 12,
        };
      }
      // Reflection across a vertical mirror line x = m on a grid!
      const mirror = randInt(5, 10);
      const dist = randInt(1, intensity === 2 ? 5 : 4);
      const px = mirror - dist;
      const reflected = mirror + dist;
      return {
        prompt: {
          de: `Ein Punkt liegt auf Spalte ${px}. Die Spiegelachse liegt bei Spalte ${mirror}. Wo liegt der Spiegelpunkt?`,
          en: `A point sits at column ${px}. The mirror line is at column ${mirror}. Which column is its reflection?`,
        },
        expression: {
          de: `Spiegel(${px} an ${mirror}) = ?`,
          en: `Mirror(${px} across ${mirror}) = ?`,
        },
        expected: { kind: 'integer', numberValue: reflected },
        hint: {
          de: `Der Abstand zur Spiegelachse ist ${mirror} − ${px} = ${dist}. Geh auf der anderen Seite genauso weit: ${mirror} + ${dist}!`,
          en: `Distance to the mirror is ${mirror} − ${px} = ${dist}. Step the same distance past it: ${mirror} + ${dist}!`,
        },
        diagram: {
          kind: 'mirror-grid',
          minCol: Math.max(0, px - 1),
          maxCol: reflected + 1,
          mirrorCol: mirror,
          pointCol: px,
        },
        expectedSeconds: 14,
      };
    },
  },
  {
    id: 'g3-solids-3d',
    grade: 3,
    branch: 'geometry',
    lehrplanRef: 'M3/4 LB 2.2',
    requires: ['g3-symmetry-grid'],
    name: { de: 'Körper-Architekt', en: '3D Solid Architect' },
    topic: { de: 'Kl. 3 · Geometrische Körper (Flächen, Kanten, Ecken)', en: 'Gr. 3 · 3D Solids (Faces, Edges, Vertices)' },
    teacherName: TEACHERS.silas.name,
    teacherShop: TEACHERS.silas.shop,
    basePower: 15,
    accentColor: '#ff9f43',
    explanationCards: [
      {
        text: {
          de: '3D-Körper haben Flächen (flache Seiten), Kanten (gerade Linien zwischen 2 Flächen) und Ecken (Spitzen)! Zähle immer systematisch (oben + unten + seitlich): Ein WÜRFEL oder QUADER hat 6 Flächen, 12 Kanten (4 + 4 + 4) und 8 Ecken (4 oben + 4 unten)!',
          en: '3D solids have faces (flat sides), edges (lines where 2 faces meet), and vertices (sharp corners)! Count systematically (top + bottom + sides): a CUBE or CUBOID has 6 faces, 12 edges (4 + 4 + 4), and 8 vertices (4 top + 4 bottom)!',
        },
        example: {
          de: 'Würfel & Quader:  6 Flächen   |   12 Kanten   |   8 Ecken',
          en: 'Cube & Cuboid:  6 faces   |   12 edges   |   8 vertices',
        },
        diagram: { kind: 'solid-3d', solid: 'cube' },
      },
      {
        text: {
          de: 'Eine quadratische PYRAMIDE hat 5 Flächen (1 Quadrat unten + 4 Dreiecke außen), 8 Kanten (4 Boden + 4 schräge) und 5 Ecken (4 unten + 1 Spitze). Ein ZYLINDER hat 3 Flächen (2 Kreise + gekrümmter Mantel) und 0 Ecken!',
          en: 'A square PYRAMID has 5 faces (1 square base + 4 side triangles), 8 edges (4 base + 4 slanted), and 5 vertices (4 base + 1 apex). A CYLINDER has 3 faces (2 circles + 1 curved surface) and 0 vertices!',
        },
        example: {
          de: 'Pyramide: 5 Flächen, 8 Kanten, 5 Ecken   |   Zylinder: 3 Flächen, 0 Ecken',
          en: 'Pyramid: 5 faces, 8 edges, 5 vertices   |   Cylinder: 3 faces, 0 vertices',
        },
        diagram: { kind: 'solid-3d', solid: 'pyramid' },
      },
      {
        text: {
          de: 'Auch ein dreiseitiges PRISMA (Dreiecks-Prisma, wie ein Zelt) zählst du systematisch: 2 Dreiecke (Deckel & Boden) + 3 Rechtecke an den Seiten = 5 Flächen! Dazu hat es 9 Kanten und 6 Ecken.',
          en: 'Count a TRIANGULAR PRISM (shaped like a tent) systematically too: 2 triangles (top & bottom) + 3 rectangles around the sides = 5 faces! It also has 9 edges and 6 vertices.',
        },
        example: {
          de: 'Dreiecks-Prisma:  2 Dreiecke + 3 Rechtecke = 5 Flächen',
          en: 'Triangular prism:  2 triangles + 3 rectangles = 5 faces',
        },
        diagram: { kind: 'solid-3d', solid: 'tri-prism' },
      },
    ],
    fairyCheckNote: {
      de: 'Lumia dreht einen Holzwürfel: „6 Flächen, 8 Ecken, 12 Kanten — bei Würfel UND Quader gleich!“',
      en: 'Lumia spins a wooden cube: “6 faces, 8 corners, 12 edges — identical for cube AND cuboid!”',
    },
    generate(intensity: IntensityLevel) {
      const facts = [
        {
          de: 'Wie viele Flächen hat ein Würfel?',
          en: 'How many faces does a cube have?',
          expr: { de: 'Würfel — Flächen = ?', en: 'Cube — Faces = ?' },
          ans: 6,
          solid: 'cube' as const,
          hintDe: 'Oben, unten, vorne, hinten, links, rechts = 6!',
          hintEn: 'Top, bottom, front, back, left, right = 6!',
        },
        {
          de: 'Wie viele Ecken hat ein Quader?',
          en: 'How many vertices (corners) does a cuboid have?',
          expr: { de: 'Quader — Ecken = ?', en: 'Cuboid — Vertices = ?' },
          ans: 8,
          solid: 'cuboid' as const,
          hintDe: '4 Ecken oben + 4 Ecken unten = 8!',
          hintEn: '4 corners on top + 4 on bottom = 8!',
        },
        {
          de: 'Wie viele Kanten hat ein Würfel?',
          en: 'How many edges does a cube have?',
          expr: { de: 'Würfel — Kanten = ?', en: 'Cube — Edges = ?' },
          ans: 12,
          solid: 'cube' as const,
          hintDe: '4 oben, 4 unten, 4 senkrecht = 12!',
          hintEn: '4 on top, 4 on bottom, 4 vertical = 12!',
        },
        {
          de: 'Wie viele Ecken hat eine quadratische Pyramide?',
          en: 'How many vertices does a square pyramid have?',
          expr: { de: 'Pyramide — Ecken = ?', en: 'Pyramid — Vertices = ?' },
          ans: 5,
          solid: 'pyramid' as const,
          hintDe: '4 Ecken am Boden + 1 Spitze oben = 5!',
          hintEn: '4 base corners + 1 apex on top = 5!',
        },
        {
          de: 'Wie viele Kanten hat eine quadratische Pyramide?',
          en: 'How many edges does a square pyramid have?',
          expr: { de: 'Pyramide — Kanten = ?', en: 'Pyramid — Edges = ?' },
          ans: 8,
          solid: 'pyramid' as const,
          hintDe: '4 Bodenkanten + 4 schräge Kanten zur Spitze = 8!',
          hintEn: '4 base edges + 4 slanted edges to the apex = 8!',
        },
        {
          de: 'Wie viele Flächen hat eine quadratische Pyramide?',
          en: 'How many faces does a square pyramid have?',
          expr: { de: 'Pyramide — Flächen = ?', en: 'Pyramid — Faces = ?' },
          ans: 5,
          solid: 'pyramid' as const,
          hintDe: '1 Quadrat unten + 4 Dreiecke außen = 5!',
          hintEn: '1 square base + 4 triangle sides = 5!',
        },
        {
          de: 'Wie viele Ecken hat ein Zylinder?',
          en: 'How many vertices (corners) does a cylinder have?',
          expr: { de: 'Zylinder — Ecken = ?', en: 'Cylinder — Vertices = ?' },
          ans: 0,
          solid: 'cylinder' as const,
          hintDe: 'Ein Zylinder ist rund und hat keine Spitzen!',
          hintEn: 'A cylinder is round with zero sharp corners!',
        },
        {
          de: 'Wie viele Flächen hat ein dreiseitiges Prisma?',
          en: 'How many faces does a triangular prism have?',
          expr: { de: 'Dreiecks-Prisma — Flächen = ?', en: 'Triangular prism — Faces = ?' },
          ans: 5,
          solid: 'tri-prism' as const,
          hintDe: '2 Dreiecke (Deckel & Boden) + 3 Rechtecke = 5!',
          hintEn: '2 triangles (top & bottom) + 3 rectangles = 5!',
        },
      ];
      const pool = intensity <= 0 ? facts.slice(0, 4) : facts;
      const f = pickOne(pool);
      return {
        prompt: { de: f.de, en: f.en },
        expression: f.expr,
        expected: { kind: 'integer', numberValue: f.ans },
        hint: { de: f.hintDe, en: f.hintEn },
        diagram: { kind: 'solid-3d', solid: f.solid },
        expectedSeconds: 12,
      };
    },
  },
  {
    id: 'g3-balance-intro',
    grade: 3,
    branch: 'logic',
    lehrplanRef: 'M3/4 LB 1.2',
    requires: ['g3-add-1000', 'g2-mult'],
    trains: ['g2-add-100'],
    name: { de: 'Geheimzahl-Waage', en: 'Mystery Number Scale' },
    topic: {
      de: 'Kl. 3 · Platzhalter & Umkehraufgaben auf der Waage (x-Start!)',
      en: 'Gr. 3 · Mystery Box & Inverse Balance Intro (First Equations!)',
    },
    teacherName: TEACHERS.griselda.name,
    teacherShop: TEACHERS.griselda.shop,
    basePower: 16,
    accentColor: '#f472b6',
    explanationCards: [
      {
        text: {
          de: 'Eine Geheimzahl x versteckt sich auf einer Waage! Wenn du links und rechts GENAU dasselbe machst (+, −, :), bleibt die Waage im Gleichgewicht — bis x ganz allein steht!',
          en: 'A mystery number x is hiding on a balanced scale! If you do the EXACT same move (+, −, :) to BOTH sides, the scale stays balanced until x stands all alone!',
        },
        diagram: {
          kind: 'balance-scale',
          leftLabel: 'x + 4',
          rightLabel: '11',
          stepNote: { de: 'Auf beiden Seiten − 4 → x = 7!', en: 'Subtract 4 from both sides → x = 7!' },
        },
      },
      {
        text: {
          de: 'Probier die Waage-Knöpfe gemeinsam mit Griselda an einem leichten Beispiel (x + 4 = 11)! Tippe einfach auf die gelb leuchtenden Knöpfe — oder drücke „▶ Diesen Klick zeigen“! Übrigens: Wenn gleich 3x steht, bedeutet das einfach 3 · x (dreimal x)!',
          en: 'Try the balance controls together with Griselda on an easy example (x + 4 = 11)! Just tap the glowing yellow buttons — or press “▶ Show This Click”! By the way: when you see 3x next, it simply means 3 × x (three times x)!',
        },
        equationDemo: {
          left: [
            { kind: 'x', coeff: 1 },
            { kind: 'const', value: 4 },
          ],
          right: [{ kind: 'const', value: 11 }],
          targetX: 7,
        },
      },
      {
        text: {
          de: 'Und jetzt ein 2-Schritt-Beispiel (3x − 5 = 25, wobei 3x = 3 · x): Erst + 5 auf beiden Seiten, dann : 3! Griselda zeigt dir genau, welche Kacheln du anklickst!',
          en: 'Now try a 2-step example together (3x − 5 = 25, where 3x = 3 × x): first + 5 on both sides, then : 3! Griselda guides every single click!',
        },
        equationDemo: {
          left: [
            { kind: 'x', coeff: 3 },
            { kind: 'const', value: -5 },
          ],
          right: [{ kind: 'const', value: 25 }],
          targetX: 10,
        },
      },
    ],
    fairyCheckNote: {
      de: 'Lumia jubelt: „Erst auf beiden Seiten umformen, dann zwei Kacheln anklicken zum Kürzen oder Zusammenrechnen — ich hab’s kapiert!“',
      en: 'Lumia cheers: “First apply a move to both sides, then tap two tiles to cancel or combine — I totally get how the scale works now!”',
    },
    generate(intensity: IntensityLevel) {
      // Gentle Grade 3 progression into the interactive balance scale UX:
      // -1: Tiny 1-step addition (x + b = c, numbers <= 20, autoGuided UX ON!)
      //  0: Tiny 1-step subtraction (x − b = c, numbers <= 25, autoGuided UX ON!)
      // +1: Simple 1-step multiplication (a·x = c, small times tables)
      // +2: Friendly 2-step bridge (a·x ± b = c, like 3x − 5 = 25!)
      if (intensity === -1) {
        const x = randInt(3, 11);
        const b = randInt(2, 8);
        return {
          prompt: { de: 'Finde die Geheimzahl x auf der Waage!', en: 'Find the mystery number x on the scale!' },
          expression: `x + ${b} = ${x + b}`,
          expected: {
            kind: 'equation',
            equationSpec: {
              left: [
                { kind: 'x', coeff: 1 },
                { kind: 'const', value: b },
              ],
              right: [{ kind: 'const', value: x + b }],
              targetX: x,
              autoGuided: true,
            },
          },
          hint: {
            de: `Wähle − ${b} auf beiden Seiten, kürze +${b} & −${b} zu 0 weg und rechne rechts aus!`,
            en: `Apply − ${b} to both sides, cancel +${b} & −${b} to 0, and compute the right side!`,
          },
          expectedSeconds: 22,
        };
      }
      if (intensity === 0) {
        const x = randInt(6, 16);
        const b = randInt(2, Math.min(8, x - 2));
        return {
          prompt: { de: 'Finde die Geheimzahl x — nutze die Umkehraufgabe (+)!', en: 'Find mystery x — use the inverse move (+)!' },
          expression: `x − ${b} = ${x - b}`,
          expected: {
            kind: 'equation',
            equationSpec: {
              left: [
                { kind: 'x', coeff: 1 },
                { kind: 'const', value: -b },
              ],
              right: [{ kind: 'const', value: x - b }],
              targetX: x,
              autoGuided: true,
            },
          },
          hint: {
            de: `Wähle + ${b} auf beiden Seiten, kürze −${b} & +${b} zu 0 weg!`,
            en: `Apply + ${b} to both sides and cancel −${b} & +${b} to 0!`,
          },
          expectedSeconds: 22,
        };
      }
      if (intensity === 1) {
        const a = randInt(2, 5);
        const x = randInt(3, 10);
        return {
          prompt: { de: 'Wie groß ist ein einzelnes x? Teile beide Seiten!', en: 'How much is one x? Divide both sides!' },
          expression: `${a}x = ${a * x}`,
          expected: {
            kind: 'equation',
            equationSpec: {
              left: [{ kind: 'x', coeff: a }],
              right: [{ kind: 'const', value: a * x }],
              targetX: x,
            },
          },
          hint: {
            de: `Teile beide Seiten durch ${a} (: ${a}), dann klicke beide grünen Kacheln an!`,
            en: `Divide both sides by ${a} (: ${a}), then tap both green tiles!`,
          },
          expectedSeconds: 24,
        };
      }
      // +2 Overcharged: friendly 2-step bridge (e.g. 3x − 5 = 25 or 2x + 4 = 16)
      const a = randInt(2, 4);
      const x = randInt(3, 10);
      const isMinus = Math.random() < 0.5;
      const b = randInt(2, 7);
      const rhs = isMinus ? a * x - b : a * x + b;
      return {
        prompt: { de: '2-Schritt-Waage: Erst +/− wegkürzen, dann teilen!', en: '2-step scale: first cancel +/−, then divide!' },
        expression: isMinus ? `${a}x − ${b} = ${rhs}` : `${a}x + ${b} = ${rhs}`,
        expected: {
          kind: 'equation',
          equationSpec: {
            left: [
              { kind: 'x', coeff: a },
              { kind: 'const', value: isMinus ? -b : b },
            ],
            right: [{ kind: 'const', value: rhs }],
            targetX: x,
          },
        },
        hint: isMinus
          ? { de: `Erst + ${b} auf beiden Seiten, dann : ${a}!`, en: `First apply + ${b} to both sides, then : ${a}!` }
          : { de: `Erst − ${b} auf beiden Seiten, dann : ${a}!`, en: `First apply − ${b} to both sides, then : ${a}!` },
        expectedSeconds: 30,
      };
    },
  },
];
