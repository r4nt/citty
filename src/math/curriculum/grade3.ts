import type { IntensityLevel, SpellDef } from '../types';
import { pickOne, randInt, TEACHERS } from './helpers';

export const GRADE3_SPELLS: readonly SpellDef[] = [
  {
    id: 'g3-round-place',
    grade: 3,
    branch: 'logic',
    lehrplanRef: 'M3/4 LB 1.1',
    name: { de: 'Stellen-Kompass', en: 'Place-Value Compass' },
    topic: { de: 'Kl. 3 · Stellenwerte & Runden bis 1000', en: 'Gr. 3 · Place Value & Rounding to 1000' },
    teacherName: TEACHERS.ollie.name,
    teacherShop: TEACHERS.ollie.shop,
    basePower: 11,
    accentColor: '#ffd25a',
    explanationCards: [
      {
        text: {
          de: 'Jede Ziffer hat ihren Platz: In 473 steht die 4 für 4 Hunderter (400), die 7 für 7 Zehner (70) und die 3 für 3 Einer (3).',
          en: 'Every digit has its place: in 473, 4 means 4 hundreds (400), 7 means 7 tens (70), and 3 means 3 ones (3).',
        },
      },
      {
        text: {
          de: 'Rundungs-Regel: Bei 0, 1, 2, 3, 4 runden wir AB — bei 5, 6, 7, 8, 9 runden wir AUF! 368 auf Hunderter gerundet ist 400 (weil die 6 aufrundet).',
          en: 'Rounding rule: 0–4 rounds DOWN, 5–9 rounds UP! 368 rounded to the nearest hundred is 400 (because 6 rounds up).',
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
          expression: `${h} H + ${t} Z + ${o} E = ?`,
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
          expression: `${n} ≈ ? (Z)`,
          expected: { kind: 'integer', numberValue: rounded },
          hint: {
            de: `Schau auf die Einerziffer ${n % 10}: ab 5 aufrunden, sonst abrunden.`,
            en: `Look at the ones digit ${n % 10}: 5+ rounds up, 0–4 rounds down.`,
          },
          expectedSeconds: 10,
        };
      }
      const n = randInt(115, 949);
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
      },
      {
        text: {
          de: 'Dann die Zehner: 40 + 80 = 120! Alles zusammen: 500 + 120 = 620. Auch beim schriftlichen Addieren merkst du dir einfach den Übertrag!',
          en: 'Then the tens: 40 + 80 = 120! Together: 500 + 120 = 620. Or align columns and carry 1 whenever a column reaches 10!',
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
        a = randInt(268, 689);
        b = randInt(245, 598);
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
          de: 'Bei 542 − 168 schreibst du die Stellen sauber untereinander (H, Z, E) oder gehst schrittweise zurück: −100 (= 442), −60 (= 382), −8 (= 374)!',
          en: 'For 542 − 168, line up H, T, O columns or step down cleanly: −100 (= 442), −60 (= 382), −8 (= 374)!',
        },
      },
      {
        text: {
          de: 'Super-Trick bei glatten Zahlen: Für 500 − 198 rechne erst 500 − 200 = 300, und gib 2 zurück → 302!',
          en: 'Smart trick near round numbers: for 500 − 198, do 500 − 200 = 300 and add 2 back → 302!',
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
      },
      {
        text: {
          de: 'Rechne beide Teile mal 4: 4 · 20 = 80 und 4 · 7 = 28. Zusammen: 80 + 28 = 108! (Das ist schon das Distributivgesetz!)',
          en: 'Multiply each part by 4: 4 × 20 = 80 and 4 × 7 = 28. Add them: 80 + 28 = 108! (That’s the distributive law!)',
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
        expression: `${f} · ${n} = ?`,
        expected: { kind: 'integer', numberValue: f * n },
        hint: {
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
      },
      {
        text: {
          de: 'Beispiel: 2 m 35 cm = 200 cm + 35 cm = 235 cm! Und 3 kg 400 g = 3400 g.',
          en: 'Example: 2 m 35 cm = 200 cm + 35 cm = 235 cm! And 3 kg 400 g = 3400 g.',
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
    requires: ['g1-shapes-patterns'],
    name: { de: 'Spiegel-Plan', en: 'Mirror Blueprint' },
    topic: { de: 'Kl. 3 · Symmetrieachsen & Gitter-Pläne', en: 'Gr. 3 · Symmetry Axes & Grid Moves' },
    teacherName: TEACHERS.silas.name,
    teacherShop: TEACHERS.silas.shop,
    basePower: 15,
    accentColor: '#62ffd0',
    explanationCards: [
      {
        text: {
          de: 'Eine Symmetrieachse ist eine Faltlinie, an der beide Hälften exakt aufeinanderpassen! Ein Quadrat hat 4 Symmetrieachsen, ein Rechteck 2, ein gleichseitiges Dreieck 3.',
          en: 'An axis of symmetry is a fold line where both halves match identically! A square has 4 axes, a rectangle has 2, an equilateral triangle has 3.',
        },
      },
      {
        text: {
          de: 'Auf einem Gitter-Plan zählst du Schritte nach rechts (+x) oder links (−x): Start bei Feld 3, dann 5 Schritte nach rechts → 3 + 5 = 8!',
          en: 'On a grid map, count steps right (+) or left (−): start at tile 3, walk 5 steps right → 3 + 5 = 8!',
        },
      },
    ],
    fairyCheckNote: {
      de: 'Lumia faltet ein Papier-Quadrat: „Senkrecht, waagrecht und beide Diagonalen — genau 4 Achsen!“',
      en: 'Lumia folds a paper square: “Vertical, horizontal, and both diagonals — 4 axes!”',
    },
    generate(intensity: IntensityLevel) {
      if (intensity <= 0) {
        const items = [
          { de: 'Rechteck (kein Quadrat)', en: 'rectangle (not a square)', axes: 2 },
          { de: 'Quadrat', en: 'square', axes: 4 },
          { de: 'gleichseitiges Dreieck', en: 'equilateral triangle', axes: 3 },
          { de: 'gleichschenkliges Dreieck (nicht gleichseitig)', en: 'isosceles triangle', axes: 1 },
          { de: 'regelmäßiges Sechseck', en: 'regular hexagon', axes: 6 },
        ];
        const chosen = pickOne(intensity === -1 ? items.slice(0, 3) : items);
        return {
          prompt: {
            de: `Wie viele Symmetrieachsen hat ein ${chosen.de}?`,
            en: `How many axes of symmetry does a ${chosen.en} have?`,
          },
          expression: `${chosen.de} → ?`,
          expected: { kind: 'integer', numberValue: chosen.axes },
          hint: {
            de: 'Überlege, entlang welcher geraden Linien du die Figur exakt deckungsgleich falten kannst.',
            en: 'Imagine folding the shape along straight lines so both halves match exactly.',
          },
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
        expression: `Spiegel(${px} an ${mirror}) = ?`,
        expected: { kind: 'integer', numberValue: reflected },
        hint: {
          de: `Der Abstand zur Spiegelachse ist ${mirror} − ${px} = ${dist}. Geh auf der anderen Seite genauso weit: ${mirror} + ${dist}!`,
          en: `Distance to the mirror is ${mirror} − ${px} = ${dist}. Step the same distance past it: ${mirror} + ${dist}!`,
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
    requires: ['g1-shapes-patterns'],
    name: { de: 'Körper-Architekt', en: '3D Solid Architect' },
    topic: { de: 'Kl. 3 · Geometrische Körper (Flächen, Kanten, Ecken)', en: 'Gr. 3 · 3D Solids (Faces, Edges, Vertices)' },
    teacherName: TEACHERS.silas.name,
    teacherShop: TEACHERS.silas.shop,
    basePower: 15,
    accentColor: '#ff9f43',
    explanationCards: [
      {
        text: {
          de: '3D-Körper haben Flächen, Kanten und Ecken! Ein WÜRFEL oder QUADER hat immer 6 Flächen, 12 Kanten und 8 Ecken.',
          en: '3D solids have faces, edges, and vertices! A CUBE or CUBOID always has 6 faces, 12 edges, and 8 vertices.',
        },
      },
      {
        text: {
          de: 'Eine quadratische PYRAMIDE hat 5 Flächen (1 Quadrat + 4 Dreiecke), 8 Kanten und 5 Ecken. Ein ZYLINDER hat 3 Flächen (2 Kreise + Mantel) und 0 Ecken!',
          en: 'A square PYRAMID has 5 faces (1 square + 4 triangles), 8 edges, and 5 vertices. A CYLINDER has 3 faces (2 circles + wrap) and 0 vertices!',
        },
      },
    ],
    fairyCheckNote: {
      de: 'Lumia dreht einen Holzwürfel: „6 Flächen, 8 Ecken, 12 Kanten — bei Würfel UND Quader gleich!“',
      en: 'Lumia spins a wooden cube: “6 faces, 8 corners, 12 edges — identical for cube AND cuboid!”',
    },
    generate(intensity: IntensityLevel) {
      const facts = [
        { de: 'Wie viele Flächen hat ein Würfel?', en: 'How many faces does a cube have?', expr: 'Würfel · Flächen = ?', ans: 6, hintDe: 'Oben, unten, vorne, hinten, links, rechts = 6!', hintEn: 'Top, bottom, front, back, left, right = 6!' },
        { de: 'Wie viele Ecken hat ein Quader?', en: 'How many vertices (corners) does a cuboid have?', expr: 'Quader · Ecken = ?', ans: 8, hintDe: '4 Ecken oben + 4 Ecken unten = 8!', hintEn: '4 corners on top + 4 on bottom = 8!' },
        { de: 'Wie viele Kanten hat ein Würfel?', en: 'How many edges does a cube have?', expr: 'Würfel · Kanten = ?', ans: 12, hintDe: '4 oben, 4 unten, 4 senkrecht = 12!', hintEn: '4 on top, 4 on bottom, 4 vertical = 12!' },
        { de: 'Wie viele Ecken hat eine quadratische Pyramide?', en: 'How many vertices does a square pyramid have?', expr: 'Pyramide · Ecken = ?', ans: 5, hintDe: '4 Ecken am Boden + 1 Spitze oben = 5!', hintEn: '4 base corners + 1 apex on top = 5!' },
        { de: 'Wie viele Kanten hat eine quadratische Pyramide?', en: 'How many edges does a square pyramid have?', expr: 'Pyramide · Kanten = ?', ans: 8, hintDe: '4 Bodenkanten + 4 schräge Kanten zur Spitze = 8!', hintEn: '4 base edges + 4 slanted edges to the apex = 8!' },
        { de: 'Wie viele Flächen hat eine quadratische Pyramide?', en: 'How many faces does a square pyramid have?', expr: 'Pyramide · Flächen = ?', ans: 5, hintDe: '1 Quadrat unten + 4 Dreiecke außen = 5!', hintEn: '1 square base + 4 triangle sides = 5!' },
        { de: 'Wie viele Ecken hat ein Zylinder?', en: 'How many vertices (corners) does a cylinder have?', expr: 'Zylinder · Ecken = ?', ans: 0, hintDe: 'Ein Zylinder ist rund und hat keine Spitzen!', hintEn: 'A cylinder is round with zero sharp corners!' },
        { de: 'Wie viele Flächen hat ein dreiseitiges Prisma?', en: 'How many faces does a triangular prism have?', expr: 'Dreiecks-Prisma · Flächen = ?', ans: 5, hintDe: '2 Dreiecke (Deckel & Boden) + 3 Rechtecke = 5!', hintEn: '2 triangles (top & bottom) + 3 rectangles = 5!' },
      ];
      const pool = intensity <= 0 ? facts.slice(0, 4) : facts;
      const f = pickOne(pool);
      return {
        prompt: { de: f.de, en: f.en },
        expression: f.expr,
        expected: { kind: 'integer', numberValue: f.ans },
        hint: { de: f.hintDe, en: f.hintEn },
        expectedSeconds: 12,
      };
    },
  },
  {
    id: 'g3-balance-intro',
    grade: 3,
    branch: 'logic',
    lehrplanRef: 'M3/4 LB 1.2',
    requires: ['g2-add-100', 'g2-mult'],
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
          de: 'Probier die Waage-Knöpfe gemeinsam mit Griselda an einem leichten Beispiel (x + 4 = 11)! Tippe einfach auf die gelb leuchtenden Knöpfe — oder drücke „▶ Diesen Klick zeigen“!',
          en: 'Try the balance controls together with Griselda on an easy example (x + 4 = 11)! Just tap the glowing yellow buttons — or press “▶ Show This Click”!',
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
          de: 'Und jetzt noch ein 2-Schritt-Beispiel (3x − 5 = 25): Erst + 5 auf beiden Seiten, dann : 3! Griselda zeigt dir genau, welche Kacheln du anklickst!',
          en: 'Now try a 2-step example together (3x − 5 = 25): first + 5 on both sides, then : 3! Griselda guides every single click!',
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
