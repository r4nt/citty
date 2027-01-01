import type { IntensityLevel, SpellDef } from '../types';
import { pickOne, randInt, TEACHERS } from './helpers';

export const GRADE1_SPELLS: readonly SpellDef[] = [
  {
    id: 'g1-add-10',
    grade: 1,
    branch: 'arithmetic',
    lehrplanRef: 'M1/2 LB 1.2',
    name: { de: 'Zehner-Funke', en: 'Spark of Ten' },
    topic: { de: 'Kl. 1 · Plusrechnen bis 10', en: 'Gr. 1 · Addition within 10' },
    teacherName: TEACHERS.ollie.name,
    teacherShop: TEACHERS.ollie.shop,
    basePower: 3,
    accentColor: '#ffb347',
    explanationCards: [
      {
        text: {
          de: 'Addieren bedeutet: Zwei Gruppen kommen zusammen! Schau auf das Zehnerfeld — links sind 4 goldene Funken, rechts 3 türkise.',
          en: 'Adding means putting two groups together! Look at the ten-frame — 4 golden sparks on the left and 3 teal sparks next to them.',
        },
        diagram: { kind: 'ten-frame', filledA: 4, filledB: 3 },
      },
      {
        text: {
          de: 'Zähle ab der größeren Zahl einfach weiter: Starte bei 4 … dann 5, 6, 7! Also ist 4 + 3 = 7.',
          en: 'Count on from the bigger number: start at 4 … then 5, 6, 7! So 4 + 3 = 7.',
        },
        diagram: { kind: 'ten-frame', filledA: 4, filledB: 3 },
      },
    ],
    fairyCheckNote: {
      de: 'Lumia schreibt mit: „Aha! Bei Plus starte ich bei der größeren Zahl und zähle weiter!“',
      en: 'Lumia takes notes: “Aha! For addition I start at the bigger number and count on!”',
    },
    lumiaMistake: {
      wrongAttempt: {
        de: 'Lumia rechnet: „Bei 6 + 3 zähle ich 6, 7, 8 — also 8!“ Hilf Lumia!',
        en: 'Lumia tries: “For 6 + 3 I count 6, 7, 8 — so 8!” Help Lumia fix it!',
      },
      expression: '6 + 3 = ?',
      expected: { kind: 'integer', numberValue: 9 },
      hint: {
        de: 'Die 6 ist schon da! Zähle 3 Schritte weiter: 7, 8, 9.',
        en: '6 is already there! Count 3 steps forward: 7, 8, 9.',
      },
    },
    generate(intensity: IntensityLevel) {
      let a: number;
      let b: number;
      if (intensity === -1) {
        a = randInt(1, 5);
        b = randInt(1, 3);
      } else if (intensity === 0) {
        a = randInt(2, 7);
        b = randInt(1, 10 - a);
      } else if (intensity === 1) {
        a = randInt(4, 9);
        b = randInt(1, Math.min(6, 12 - a));
      } else {
        a = randInt(3, 8);
        b = randInt(2, 9);
      }
      return {
        prompt: { de: 'Wie viele Funken sind es zusammen?', en: 'How many sparks altogether?' },
        expression: `${a} + ${b} = ?`,
        expected: { kind: 'integer', numberValue: a + b },
        hint: {
          de: `Starte bei ${Math.max(a, b)} und zähle ${Math.min(a, b)} Schritte weiter.`,
          en: `Start at ${Math.max(a, b)} and count ${Math.min(a, b)} steps forward.`,
        },
        diagram:
          a + b <= 20 ? { kind: 'ten-frame', filledA: a, filledB: b } : undefined,
        expectedSeconds: 8,
      };
    },
  },
  {
    id: 'g1-sub-10',
    grade: 1,
    branch: 'arithmetic',
    lehrplanRef: 'M1/2 LB 1.2',
    name: { de: 'Schatten-Schwund', en: 'Shadow Vanish' },
    topic: { de: 'Kl. 1 · Minusrechnen bis 10', en: 'Gr. 1 · Subtraction within 10' },
    teacherName: TEACHERS.ollie.name,
    teacherShop: TEACHERS.ollie.shop,
    basePower: 3,
    accentColor: '#ff70a6',
    explanationCards: [
      {
        text: {
          de: 'Minus bedeutet wegnehmen! Wenn 9 Laternen brennen und 4 ausgehen, zählst du rückwärts: 8, 7, 6, 5.',
          en: 'Subtracting means taking away! If 9 lanterns glow and 4 go out, count back: 8, 7, 6, 5.',
        },
        diagram: { kind: 'number-line', min: 0, max: 10, start: 9, jump: -4 },
      },
      {
        text: {
          de: 'Umkehraufgaben-Trick (Plus-Probe): Frage dich bei 9 − 4, welche Zahl plus 4 genau 9 ergibt! Genau: 5 + 4 = 9, also ist 9 − 4 = 5!',
          en: 'Missing-addend check: for 9 − 4, ask what number plus 4 makes 9! Exactly 5 + 4 = 9, so 9 − 4 = 5!',
        },
        example: {
          de: '9 − 4 = 5   |   Probe: 5 + 4 = 9',
          en: '9 − 4 = 5   |   Check: 5 + 4 = 9',
        },
      },
      {
        text: {
          de: 'Bei Zahlen über 10 hüpfst du erst zurück bis zur 10! Zerlege bei 14 − 6 die 6 in 4 + 2: Erst 14 − 4 = 10, dann noch 10 − 2 = 8!',
          en: 'For numbers above 10, hop back to 10 first! For 14 − 6, split 6 into 4 + 2: first 14 − 4 = 10, then 10 − 2 = 8!',
        },
        example: {
          de: '14 − 6  →  14 − 4 = 10   |   10 − 2 = 8',
          en: '14 − 6  →  14 − 4 = 10   |   10 − 2 = 8',
        },
        diagram: { kind: 'number-line', min: 4, max: 16, start: 14, jump: -6 },
      },
    ],
    fairyCheckNote: {
      de: 'Lumia strahlt: „Mit der Plus-Probe kann ich jede Minus-Aufgabe prüfen!“',
      en: 'Lumia beams: “I can double-check every subtraction with addition!”',
    },
    generate(intensity: IntensityLevel) {
      const max = intensity <= 0 ? 10 : intensity === 1 ? 15 : 20;
      const a = randInt(intensity === -1 ? 4 : 6, max);
      const b = randInt(1, Math.min(a - 1, intensity === -1 ? 3 : 9));
      return {
        prompt: { de: 'Wie viele bleiben übrig?', en: 'How many are left?' },
        expression: `${a} − ${b} = ?`,
        expected: { kind: 'integer', numberValue: a - b },
        hint: {
          de: `Was plus ${b} ergibt ${a}?`,
          en: `What number plus ${b} equals ${a}?`,
        },
        diagram: { kind: 'number-line', min: 0, max, start: a, jump: -b },
        expectedSeconds: 8,
      };
    },
  },
  {
    id: 'g1-compare',
    grade: 1,
    branch: 'logic',
    lehrplanRef: 'M1/2 LB 1.1',
    name: { de: 'Krokodil-Waage', en: 'Crocodile Scale' },
    topic: { de: 'Kl. 1 · Zahlen vergleichen (< = >)', en: 'Gr. 1 · Comparing Numbers (< = >)' },
    teacherName: TEACHERS.ollie.name,
    teacherShop: TEACHERS.ollie.shop,
    basePower: 4,
    accentColor: '#62ffd0',
    explanationCards: [
      {
        text: {
          de: 'Das Kästchen □ bedeutet: Wähle <, = oder >! Das hungrige Krokodil-Maul schnappt immer nach der GRÖSSEREN Zahl: 8 > 5 und 3 < 9!',
          en: 'The box □ means: choose <, =, or >! The hungry crocodile mouth ALWAYS opens toward the BIGGER number: 8 > 5 and 3 < 9!',
        },
        example: {
          de: '8 > 5   |   3 < 9',
          en: '8 > 5   |   3 < 9',
        },
      },
      {
        text: {
          de: 'Sind beide Seiten gleich groß (wie 6 und 6, oder 4 + 2 und 6), nutzen wir das Gleichheitszeichen =.',
          en: 'If both sides have the exact same value (like 6 and 6, or 4 + 2 and 6), we use the equals sign =.',
        },
        example: {
          de: '6 = 6   |   4 + 2 = 6',
          en: '6 = 6   |   4 + 2 = 6',
        },
      },
      {
        text: {
          de: 'Steht links eine Aufgabe wie 7 + 4 □ 10, löst du sie in 2 Schritten! Schritt 1: Rechne links aus (7 + 4 = 11). Schritt 2: Vergleiche 11 mit 10 → 11 > 10!',
          en: 'When the left side has a sum like 7 + 4 □ 10, solve it in 2 steps! Step 1: Compute 7 + 4 = 11. Step 2: Compare 11 with 10 → 11 > 10!',
        },
        example: {
          de: '7 + 4 □ 10  →  11 □ 10  →  11 > 10',
          en: '7 + 4 □ 10  →  11 □ 10  →  11 > 10',
        },
      },
    ],
    fairyCheckNote: {
      de: 'Lumia kichert: „Das offene Maul frisst die größere Zahl — das vergesse ich bei der Prüfung nie!“',
      en: 'Lumia giggles: “The open mouth eats the bigger number — I’ll never forget that on my test!”',
    },
    generate(intensity: IntensityLevel) {
      if (intensity <= 0) {
        const max = intensity === -1 ? 10 : 20;
        const a = randInt(1, max);
        const b = Math.random() < 0.25 ? a : randInt(1, max);
        const op = a < b ? '<' : a > b ? '>' : '=';
        return {
          prompt: { de: 'Welches Zeichen gehört in die Mitte?', en: 'Which symbol goes in the middle?' },
          expression: `${a}  □  ${b}`,
          expected: { kind: 'compare', compareOp: op },
          hint: {
            de: 'Die offene Seite zeigt immer zur größeren Zahl.',
            en: 'The wide open mouth always faces the bigger number.',
          },
          expectedSeconds: 7,
        };
      }
      const a1 = randInt(2, 9);
      const a2 = randInt(1, 8);
      const left = a1 + a2;
      const right = intensity === 2 ? randInt(left - 3, left + 3) : randInt(3, 18);
      const op = left < right ? '<' : left > right ? '>' : '=';
      return {
        prompt: { de: 'Rechne links aus und vergleiche!', en: 'Compute the left side and compare!' },
        expression: `${a1} + ${a2}  □  ${right}`,
        expected: { kind: 'compare', compareOp: op },
        hint: {
          de: `Erst links rechnen: ${a1} + ${a2} = ${left}. Vergleiche ${left} mit ${right}!`,
          en: `First compute left: ${a1} + ${a2} = ${left}. Now compare ${left} with ${right}!`,
        },
        expectedSeconds: 10,
      };
    },
  },
  {
    id: 'g1-bridge-10',
    grade: 1,
    branch: 'arithmetic',
    lehrplanRef: 'M1/2 LB 1.2',
    requires: ['g1-add-10'],
    trains: ['g1-add-10'],
    name: { de: 'Laternen-Brücke', en: 'Lantern Bridge' },
    topic: { de: 'Kl. 1 · Zehnerübergang bis 20', en: 'Gr. 1 · Bridging 10 (up to 20)' },
    teacherName: TEACHERS.barnabas.name,
    teacherShop: TEACHERS.barnabas.shop,
    basePower: 5,
    accentColor: '#7eb6ff',
    explanationCards: [
      {
        text: {
          de: 'Bei 8 + 5 machen wir erst die 10 voll! Wie viel fehlt der 8 noch bis zur 10? Genau: 2!',
          en: 'For 8 + 5, first fill up to 10! How much does 8 need to reach 10? Exactly 2!',
        },
        example: {
          de: '8 + 2 = 10',
          en: '8 + 2 = 10',
        },
        diagram: { kind: 'ten-frame', filledA: 8, filledB: 2, highlightBridge: true },
      },
      {
        text: {
          de: 'Wir zerlegen die 5 in 2 + 3. Erst 8 + 2 = 10, und dann 10 + 3 = 13! Blitzschnell ohne Fingerzählen!',
          en: 'Split 5 into 2 + 3. First 8 + 2 = 10, then 10 + 3 = 13! Super fast without counting on fingers!',
        },
        example: {
          de: '8 + 5  →  8 + 2 = 10   |   10 + 3 = 13',
          en: '8 + 5  →  8 + 2 = 10   |   10 + 3 = 13',
        },
        diagram: { kind: 'number-line', min: 6, max: 16, start: 8, jump: 5 },
      },
      {
        text: {
          de: 'Genauso klappt Minus über die 10 zurück! Zerlege bei 15 − 8 die 8 in 5 + 3: Schritt 1 zurück zur 10 (15 − 5 = 10), Schritt 2 den Rest wegnehmen (10 − 3 = 7)!',
          en: 'Subtracting back across 10 works the same way! For 15 − 8, split 8 into 5 + 3: Step 1 hop back to 10 (15 − 5 = 10), Step 2 subtract the rest (10 − 3 = 7)!',
        },
        example: {
          de: '15 − 8  →  15 − 5 = 10   |   10 − 3 = 7',
          en: '15 − 8  →  15 − 5 = 10   |   10 − 3 = 7',
        },
        diagram: { kind: 'number-line', min: 4, max: 16, start: 15, jump: -8 },
      },
    ],
    fairyCheckNote: {
      de: 'Lumia jubelt: „Erst bis zur 10 hüpfen, dann den Rest dazu! Genialer Zauber!“',
      en: 'Lumia cheers: “Hop to 10 first, then add the leftover! Brilliant trick!”',
    },
    lumiaMistake: {
      wrongAttempt: {
        de: 'Lumia überlegt: „8 + 5 ... erst bis 10 sind 2, also 10 + 5 = 15?“ Korrigiere Lumia!',
        en: 'Lumia wonders: “8 + 5 ... 2 more makes 10, so 10 + 5 = 15?” Help Lumia!',
      },
      expression: '8 + 5 = ?',
      expected: { kind: 'integer', numberValue: 13 },
      hint: {
        de: 'Du hast schon 2 von der 5 verbraucht — es bleiben noch 3 übrig: 10 + 3!',
        en: 'You already used 2 from the 5 — only 3 remain: 10 + 3!',
      },
    },
    generate(intensity: IntensityLevel) {
      if (intensity === -1) {
        const a = randInt(7, 9);
        const b = 10 - a + randInt(1, 2);
        return {
          prompt: { de: 'Hüpfe erst bis zur 10!', en: 'Hop to 10 first!' },
          expression: `${a} + ${b} = ?`,
          expected: { kind: 'integer', numberValue: a + b },
          hint: {
            de: `${a} + ${10 - a} = 10, und dann noch + ${b - (10 - a)}.`,
            en: `${a} + ${10 - a} = 10, then add the remaining ${b - (10 - a)}.`,
          },
          diagram: { kind: 'number-line', min: 5, max: 16, start: a, jump: b },
          expectedSeconds: 10,
        };
      }
      if (intensity === 2) {
        const a = randInt(12, 18);
        const b = randInt(a - 9, 9);
        return {
          prompt: { de: 'Minus über die 10 zurück!', en: 'Subtract back across 10!' },
          expression: `${a} − ${b} = ?`,
          expected: { kind: 'integer', numberValue: a - b },
          hint: {
            de: `Erst zurück zur 10 (${a} − ${a - 10} = 10), dann noch − ${b - (a - 10)}.`,
            en: `First hop back to 10 (${a} − ${a - 10} = 10), then subtract ${b - (a - 10)}.`,
          },
          diagram: { kind: 'number-line', min: 2, max: 20, start: a, jump: -b },
          expectedSeconds: 13,
        };
      }
      const a = randInt(6, 9);
      const b = randInt(11 - a, 9);
      return {
        prompt: { de: 'Nutze die Zehner-Brücke!', en: 'Use the Bridge-to-10 trick!' },
        expression: `${a} + ${b} = ?`,
        expected: { kind: 'integer', numberValue: a + b },
        hint: {
          de: `${a} + ${10 - a} = 10, es bleiben ${b - (10 - a)} übrig.`,
          en: `${a} + ${10 - a} = 10, with ${b - (10 - a)} left over.`,
        },
        diagram: { kind: 'number-line', min: 5, max: 20, start: a, jump: b },
        expectedSeconds: 11,
      };
    },
  },
  {
    id: 'g1-double-half',
    grade: 1,
    branch: 'arithmetic',
    lehrplanRef: 'M1/2 LB 1.1',
    requires: ['g1-add-10'],
    trains: ['g1-add-10'],
    name: { de: 'Spiegel-Zwilling', en: 'Mirror Twin' },
    topic: { de: 'Kl. 1 · Verdoppeln & Halbieren', en: 'Gr. 1 · Doubling & Halving' },
    teacherName: TEACHERS.barnabas.name,
    teacherShop: TEACHERS.barnabas.shop,
    basePower: 5,
    accentColor: '#c578ff',
    explanationCards: [
      {
        text: {
          de: 'Verdoppeln heißt: die Zahl zweimal nehmen! Das Doppelte von 6 ist 6 + 6 = 12.',
          en: 'Doubling means taking the number twice! Double of 6 is 6 + 6 = 12.',
        },
        example: {
          de: '6 + 6 = 12',
          en: '6 + 6 = 12',
        },
        diagram: { kind: 'array', rows: 2, cols: 6 },
      },
      {
        text: {
          de: 'Halbieren ist genau umgekehrt: Teile gerecht in 2 gleich große Hälften! Frage dich bei 14, welche Zahl mit sich selbst 14 ergibt: 14 = 7 + 7, also ist die Hälfte von 14 gleich 7!',
          en: 'Halving is the exact reverse: split fairly into 2 equal halves! For 14, ask which number added to itself makes 14: 14 = 7 + 7, so half of 14 is 7!',
        },
        example: {
          de: '14 = 7 + 7  →  Hälfte von 14 = 7',
          en: '14 = 7 + 7  →  Half of 14 = 7',
        },
      },
      {
        text: {
          de: 'Bei zweistelligen Zahlen spalte in Zehner und Einer! Verdoppeln: 15 + 15 = 20 + 10 = 30. Halbieren: Bei 38 ist die Hälfte von 30 gleich 15 und die Hälfte von 8 gleich 4 → 15 + 4 = 19!',
          en: 'For 2-digit numbers, split into tens and ones! Doubling: 15 + 15 = 20 + 10 = 30. Halving 38: half of 30 is 15 plus half of 8 is 4 → 15 + 4 = 19!',
        },
        example: {
          de: '15 + 15 = 20 + 10 = 30   |   Hälfte von 38 = 15 + 4 = 19',
          en: '15 + 15 = 20 + 10 = 30   |   Half of 38 = 15 + 4 = 19',
        },
      },
    ],
    fairyCheckNote: {
      de: 'Lumia lächelt: „Verdoppeln und Halbieren sind Zauber-Geschwister!“',
      en: 'Lumia smiles: “Doubling and halving are magic twin spells!”',
    },
    generate(intensity: IntensityLevel) {
      const askHalf = intensity >= 1 && Math.random() < 0.5;
      const n =
        intensity === -1
          ? randInt(2, 6)
          : intensity === 0
            ? randInt(4, 10)
            : intensity === 1
              ? randInt(6, 15)
              : randInt(11, 25);
      if (askHalf) {
        const total = n * 2;
        const tens = Math.floor(total / 10) * 10;
        const ones = total % 10;
        return {
          prompt: { de: 'Was ist die Hälfte?', en: 'What is half of this number?' },
          expression: { de: `Hälfte von ${total} = ?`, en: `Half of ${total} = ?` },
          expected: { kind: 'integer', numberValue: n },
          hint:
            total >= 20 && ones > 0
              ? {
                  de: `Spalte ${total} in ${tens} + ${ones}: Hälfte von ${tens} (${tens / 2}) plus Hälfte von ${ones} (${ones / 2})!`,
                  en: `Split ${total} into ${tens} + ${ones}: half of ${tens} (${tens / 2}) plus half of ${ones} (${ones / 2})!`,
                }
              : {
                  de: `Welche Zahl ergibt mit sich selbst addiert ${total}?`,
                  en: `Which number added to itself makes ${total}?`,
                },
          expectedSeconds: 9,
        };
      }
      return {
        prompt: { de: 'Verdopple die Zahl!', en: 'Double the number!' },
        expression: `${n} + ${n} = ?`,
        expected: { kind: 'integer', numberValue: n * 2 },
        hint: {
          de: `Zerlege ggf. in Zehner und Einer und verdopple beide!`,
          en: `Split into tens and ones if needed, then double both!`,
        },
        expectedSeconds: 9,
      };
    },
  },
  {
    id: 'g1-shapes-patterns',
    grade: 1,
    branch: 'geometry',
    lehrplanRef: 'M1/2 LB 2.2',
    name: { de: 'Runen-Formen', en: 'Rune Shapes' },
    topic: { de: 'Kl. 1 · Formen, Ecken & Seiten', en: 'Gr. 1 · 2D Shapes, Corners & Sides' },
    teacherName: TEACHERS.ollie.name,
    teacherShop: TEACHERS.ollie.shop,
    basePower: 4,
    accentColor: '#56f5a8',
    explanationCards: [
      {
        text: {
          de: 'Geometrische Figuren erkennt man an ihren spitzen Ecken! Ein Dreieck hat 3 Ecken, ein Quadrat und ein Rechteck haben 4, ein Fünfeck 5 und ein Sechseck 6.',
          en: 'You recognize 2D shapes by their sharp corners! A triangle has 3 corners, a square and a rectangle each have 4, a pentagon 5, and a hexagon 6.',
        },
        example: {
          de: 'Dreieck = 3   |   Quadrat & Rechteck = 4   |   Fünfeck = 5   |   Sechseck = 6',
          en: 'Triangle = 3   |   Square & Rectangle = 4   |   Pentagon = 5   |   Hexagon = 6',
        },
        diagram: { kind: 'shape-2d', shape: 'pentagon', highlightCorners: true },
      },
      {
        text: {
          de: 'Spannender Trick: Jede eckige Figur hat genau so viele SEITEN wie Ecken! Und bei mehreren gleichen Figuren zählst du einfach alle Ecken zusammen — z.B. 2 Dreiecke = 3 + 3 = 6 Ecken!',
          en: 'Cool trick: every polygon has the exact same number of SIDES as corners! And for several identical shapes, simply add their corners together — e.g. 2 triangles = 3 + 3 = 6 corners!',
        },
        example: {
          de: 'Fünfeck: 5 Ecken & 5 Seiten   |   2 Dreiecke = 3 + 3 = 6 Ecken',
          en: 'Pentagon: 5 corners & 5 sides   |   2 triangles = 3 + 3 = 6 corners',
        },
        diagram: { kind: 'shape-2d', shape: 'triangle', highlightCorners: true, sideLabel: '× 2' },
      },
    ],
    fairyCheckNote: {
      de: 'Lumia tippt auf die Ecken: „Dreieck 3, Viereck 4, Fünfeck 5, Sechseck 6 — und genauso viele Seiten!“',
      en: 'Lumia taps the corners: “Triangle 3, square 4, pentagon 5, hexagon 6 — and just as many sides!”',
    },
    generate(intensity: IntensityLevel) {
      const allShapes = [
        { de: 'Dreieck', dePl: 'Dreiecke', en: 'triangle', enPl: 'triangles', corners: 3, shape: 'triangle' as const },
        { de: 'Quadrat', dePl: 'Quadrate', en: 'square', enPl: 'squares', corners: 4, shape: 'square' as const },
        { de: 'Rechteck', dePl: 'Rechtecke', en: 'rectangle', enPl: 'rectangles', corners: 4, shape: 'rectangle' as const },
        { de: 'Fünfeck', dePl: 'Fünfecke', en: 'pentagon', enPl: 'pentagons', corners: 5, shape: 'pentagon' as const },
        { de: 'Sechseck', dePl: 'Sechsecke', en: 'hexagon', enPl: 'hexagons', corners: 6, shape: 'hexagon' as const },
      ];
      if (intensity === -1) {
        const s = pickOne(allShapes.slice(0, 3));
        return {
          prompt: {
            de: `Wie viele Ecken hat ein ${s.de}?`,
            en: `How many corners does a ${s.en} have?`,
          },
          expression: { de: `${s.de} → ?`, en: `${s.en} → ?` },
          expected: { kind: 'integer', numberValue: s.corners },
          hint: {
            de: 'Zähle die leuchtenden Ecken der Figur!',
            en: 'Count the glowing corners of the shape!',
          },
          diagram: { kind: 'shape-2d', shape: s.shape, highlightCorners: true },
          expectedSeconds: 8,
        };
      }
      if (intensity === 0) {
        const s = pickOne(allShapes);
        return {
          prompt: {
            de: `Wie viele Ecken hat ein ${s.de}?`,
            en: `How many corners does a ${s.en} have?`,
          },
          expression: { de: `${s.de} → ?`, en: `${s.en} → ?` },
          expected: { kind: 'integer', numberValue: s.corners },
          hint: {
            de: 'Zähle die Spitzen der Figur (Dreieck = 3, Quadrat & Rechteck = 4, Fünfeck = 5, Sechseck = 6).',
            en: 'Count the corners of the shape (triangle = 3, square & rectangle = 4, pentagon = 5, hexagon = 6).',
          },
          diagram: { kind: 'shape-2d', shape: s.shape, highlightCorners: true },
          expectedSeconds: 9,
        };
      }
      if (intensity === 1) {
        const s = pickOne(allShapes);
        return {
          prompt: {
            de: `Wie viele gerade Seiten hat ein ${s.de}?`,
            en: `How many straight sides does a ${s.en} have?`,
          },
          expression: { de: `${s.de} → ?`, en: `${s.en} → ?` },
          expected: { kind: 'integer', numberValue: s.corners },
          hint: {
            de: 'Jede eckige Form hat genauso viele Seiten wie Ecken!',
            en: 'Every polygon has the exact same number of sides as corners!',
          },
          diagram: { kind: 'shape-2d', shape: s.shape, highlightCorners: false },
          expectedSeconds: 9,
        };
      }
      // +2: Multiple identical shapes -> total corners!
      const s = pickOne(allShapes);
      const count = s.corners <= 4 ? pickOne([2, 3]) : 2;
      return {
        prompt: {
          de: `Wie viele Ecken haben ${count} ${s.dePl} zusammen?`,
          en: `How many corners do ${count} ${s.enPl} have altogether?`,
        },
        expression: { de: `${count} × ${s.de} → ?`, en: `${count} × ${s.en} → ?` },
        expected: { kind: 'integer', numberValue: count * s.corners },
        hint: {
          de: `Ein ${s.de} hat ${s.corners} Ecken → rechne ${Array(count).fill(s.corners).join(' + ')}!`,
          en: `One ${s.en} has ${s.corners} corners → add ${Array(count).fill(s.corners).join(' + ')}!`,
        },
        diagram: { kind: 'shape-2d', shape: s.shape, highlightCorners: true, sideLabel: `× ${count}` },
        expectedSeconds: 12,
      };
    },
  },
  {
    id: 'g1-number-patterns',
    grade: 1,
    branch: 'arithmetic',
    lehrplanRef: 'M1/2 LB 2.4',
    requires: ['g1-add-10'],
    trains: ['g1-add-10'],
    name: { de: 'Zahlen-Spur', en: 'Number Trail' },
    topic: { de: 'Kl. 1 · Zahlenmuster & Folgen fortsetzen', en: 'Gr. 1 · Number Patterns & Sequences' },
    teacherName: TEACHERS.ollie.name,
    teacherShop: TEACHERS.ollie.shop,
    basePower: 5,
    accentColor: '#56f5a8',
    explanationCards: [
      {
        text: {
          de: 'In einer Zahlenfolge wiederholt sich bei jedem Schritt dieselbe Sprung-Regel! Zum Beispiel: 2, 4, 6, 8, … — immer +2, also kommt 10!',
          en: 'In a number trail, the exact same step rule repeats every hop! For example: 2, 4, 6, 8, … — always +2, so next is 10!',
        },
        example: {
          de: '2, 4, 6, 8, ?   →   immer +2   →   10',
          en: '2, 4, 6, 8, ?   →   always +2   →   10',
        },
      },
      {
        text: {
          de: 'Wie entdeckst du die Sprung-Größe? Ziehe zwei Nachbarzahlen voneinander ab! Bei 12, 19, 26 rechnest du 19 − 12 = 7 → immer +7, also 26 + 7 = 33. Und werden die Zahlen kleiner, hüpfst du einfach rückwärts (z.B. immer −2)!',
          en: 'How do you spot the step size? Subtract two neighboring numbers! For 12, 19, 26 compute 19 − 12 = 7 → always +7, so 26 + 7 = 33. If numbers shrink, simply hop backward (e.g. always −2)!',
        },
        example: {
          de: '12, 19, 26, ?  →  +7  →  33   |   18, 16, 14, 12, ?  →  −2  →  10',
          en: '12, 19, 26, ?  →  +7  →  33   |   18, 16, 14, 12, ?  →  −2  →  10',
        },
      },
    ],
    fairyCheckNote: {
      de: 'Lumia hüpft von Stein zu Stein: „Erst die Sprung-Regel entdecken, dann einfach weiterhüpfen!“',
      en: 'Lumia hops from stone to stone: “Spot the step rule first, then hop to the next number!”',
    },
    generate(intensity: IntensityLevel) {
      if (intensity === -1) {
        const step = pickOne([1, 2]);
        const start = randInt(1, 6);
        const seq = [start, start + step, start + 2 * step, start + 3 * step];
        return {
          prompt: { de: 'Setze die Zahlen-Spur fort! Welche Zahl fehlt?', en: 'Continue the number trail! What comes next?' },
          expression: `${seq.join(', ')}, ?`,
          expected: { kind: 'integer', numberValue: start + 4 * step },
          hint: {
            de: `Wie viel kommt bei jedem Schritt dazu? Immer +${step}!`,
            en: `How much is added each step? Always +${step}!`,
          },
          expectedSeconds: 9,
        };
      }
      if (intensity === 0) {
        const step = pickOne([2, 3, 5]);
        const start = randInt(1, 6);
        const seq = [start, start + step, start + 2 * step, start + 3 * step];
        return {
          prompt: { de: 'Entdecke den Sprung und setze fort!', en: 'Spot the step and continue the pattern!' },
          expression: `${seq.join(', ')}, ?`,
          expected: { kind: 'integer', numberValue: start + 4 * step },
          hint: {
            de: `Immer +${step} weiterzählen!`,
            en: `Keep adding +${step}!`,
          },
          expectedSeconds: 10,
        };
      }
      if (intensity === 1) {
        const step = pickOne([3, 4, 5, 6]);
        const start = randInt(2, 10);
        const seq = [start, start + step, start + 2 * step, start + 3 * step];
        return {
          prompt: { de: 'Welche Zahl gehört als Nächstes in die Reihe?', en: 'Which number comes next in the sequence?' },
          expression: `${seq.join(', ')}, ?`,
          expected: { kind: 'integer', numberValue: start + 4 * step },
          hint: {
            de: `Vergleiche zwei Nachbarn: Es wird immer +${step} größer!`,
            en: `Compare two neighbors: each step adds +${step}!`,
          },
          expectedSeconds: 11,
        };
      }
      // +2: Larger upward steps OR backward countdown patterns!
      if (Math.random() < 0.5) {
        const step = pickOne([2, 3, 4]);
        const end = randInt(2, 8);
        const start = end + 4 * step;
        const seq = [start, start - step, start - 2 * step, start - 3 * step];
        return {
          prompt: { de: 'Rückwärts-Spur! Welche Zahl kommt als Nächstes?', en: 'Countdown trail! What number comes next?' },
          expression: `${seq.join(', ')}, ?`,
          expected: { kind: 'integer', numberValue: end },
          hint: {
            de: `Die Zahlen werden kleiner — ziehe immer ${step} ab!`,
            en: `The numbers go down — keep subtracting ${step}!`,
          },
          expectedSeconds: 12,
        };
      }
      const step = pickOne([4, 6, 7]);
      const start = randInt(3, 12);
      const seq = [start, start + step, start + 2 * step, start + 3 * step];
      return {
        prompt: { de: 'Knacke das Zahlenmuster! Welche Zahl fehlt?', en: 'Crack the number pattern! What comes next?' },
        expression: `${seq.join(', ')}, ?`,
        expected: { kind: 'integer', numberValue: start + 4 * step },
        hint: {
          de: `Bei jedem Schritt kommt +${step} dazu!`,
          en: `Each step adds +${step}!`,
        },
        expectedSeconds: 12,
      };
    },
  },
];
