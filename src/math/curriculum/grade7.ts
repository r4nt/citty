import type { IntensityLevel, SpellDef } from '../types';
import { pickOne, randInt, TEACHERS } from './helpers';

export const GRADE7_SPELLS: readonly SpellDef[] = [
  {
    id: 'g7-terms',
    grade: 7,
    branch: 'logic',
    lehrplanRef: 'M7 LB 1',
    name: { de: 'Runen-Bündel', en: 'Rune Bundler' },
    topic: { de: 'Kl. 7 · Terme mit Variablen zusammenfassen', en: 'Gr. 7 · Combining Algebraic Terms' },
    teacherName: TEACHERS.griselda.name,
    teacherShop: TEACHERS.griselda.shop,
    basePower: 62,
    accentColor: '#c578ff',
    explanationCards: [
      {
        text: {
          de: 'Eine Variable wie x ist einfach eine Zauberkiste mit einer unbekannten Zahl darin! Gleichartige Kisten darfst du bündeln: 3x + 2x = 5x.',
          en: 'A variable like x is just a mystery box holding a number! You can bundle matching boxes: 3x + 2x = 5x.',
        },
      },
      {
        text: {
          de: 'Zahlen ohne x bleiben getrennt von x-Kisten! Beispiel: 4x + 5 + 2x − 1 = 6x + 4. Auch beim Ausmultiplizieren gilt: 2·(x + 3) = 2x + 6!',
          en: 'Plain numbers stay separate from x-boxes! Example: 4x + 5 + 2x − 1 = 6x + 4. And expanding: 2(x + 3) = 2x + 6!',
        },
      },
    ],
    fairyCheckNote: {
      de: 'Lumia sortiert Runen: „Alle x-Kisten zusammenzählen, alle blanken Zahlen extra — niemals mischen!“',
      en: 'Lumia sorts runes: “Bundle all x-terms together and plain numbers separately — never mix them!”',
    },
    generate(intensity: IntensityLevel) {
      if (intensity === -1) {
        const a = randInt(2, 6);
        const b = randInt(2, 6);
        return {
          prompt: { de: 'Fasse die gleichartigen Terme zusammen!', en: 'Combine the like terms!' },
          expression: `${a}x + ${b}x = ?`,
          expected: { kind: 'term', termExpr: `${a + b}x` },
          hint: {
            de: `${a} Kisten x plus ${b} Kisten x sind zusammen ${a + b}x.`,
            en: `${a} x-boxes plus ${b} x-boxes make ${a + b}x.`,
          },
          expectedSeconds: 12,
        };
      }
      if (intensity === 0) {
        const a = randInt(2, 6);
        const c1 = randInt(2, 7);
        const b = randInt(1, 5);
        const c2 = randInt(1, 6);
        return {
          prompt: { de: 'Vereinfache den Term!', en: 'Simplify the expression!' },
          expression: `${a}x + ${c1} + ${b}x + ${c2}`,
          expected: { kind: 'term', termExpr: `${a + b}x + ${c1 + c2}` },
          hint: {
            de: `Erst die x-Terme (${a}x + ${b}x), dann die Zahlen (${c1} + ${c2})!`,
            en: `First combine x-terms (${a}x + ${b}x), then plain numbers (${c1} + ${c2})!`,
          },
          expectedSeconds: 16,
        };
      }
      if (intensity === 1) {
        const k = randInt(2, 5);
        const a = randInt(1, 4);
        const b = randInt(2, 6);
        return {
          prompt: { de: 'Multipliziere die Klammer aus!', en: 'Expand the parentheses!' },
          expression: `${k} · (${a === 1 ? '' : a}x + ${b})`,
          expected: { kind: 'term', termExpr: `${k * a}x + ${k * b}` },
          hint: {
            de: `Multipliziere JEDEN Teil in der Klammer mit ${k}: ${k}·${a}x + ${k}·${b}!`,
            en: `Multiply EVERY term inside by ${k}: ${k}×${a}x + ${k}×${b}!`,
          },
          expectedSeconds: 18,
        };
      }
      const k = randInt(2, 4);
      const a = randInt(2, 4);
      const b = randInt(2, 5);
      const sub = randInt(1, k * a - 1);
      return {
        prompt: { de: 'Ausmultiplizieren & zusammenfassen!', en: 'Expand and simplify!' },
        expression: `${k} · (${a}x + ${b}) − ${sub}x`,
        expected: { kind: 'term', termExpr: `${k * a - sub}x + ${k * b}` },
        hint: {
          de: `Erst Klammer: ${k * a}x + ${k * b}, dann − ${sub}x abziehen!`,
          en: `First expand: ${k * a}x + ${k * b}, then subtract ${sub}x!`,
        },
        expectedSeconds: 22,
      };
    },
  },
  {
    id: 'g7-expand-factor',
    grade: 7,
    branch: 'logic',
    lehrplanRef: 'M7 LB 1',
    name: { de: 'Klammer-Schmiede', en: 'Bracket Forge' },
    topic: { de: 'Kl. 7 · Minusklammern & Ausmultiplizieren', en: 'Gr. 7 · Minus-Brackets & Term Values' },
    teacherName: TEACHERS.bramble.name,
    teacherShop: TEACHERS.bramble.shop,
    basePower: 66,
    accentColor: '#ff70a6',
    explanationCards: [
      {
        text: {
          de: 'Minus-Klammer-Regel: Steht ein MINUS vor einer Klammer, drehen sich ALLE Vorzeichen in der Klammer um! 8x − (3x + 2) = 8x − 3x − 2 = 5x − 2!',
          en: 'Minus-bracket rule: a MINUS in front of parentheses flips EVERY sign inside! 8x − (3x + 2) = 8x − 3x − 2 = 5x − 2!',
        },
      },
      {
        text: {
          de: 'Und zum Prüfen setzt du einfach eine Zahl für x ein! Für x = 2 ergibt 5·2 − 2 = 8, und 8·2 − (3·2 + 2) = 16 − 8 = 8 — exakt gleich!',
          en: 'Check by plugging in a number for x! At x = 2: 5×2 − 2 = 8, and 8×2 − (3×2 + 2) = 16 − 8 = 8 — exact match!',
        },
      },
    ],
    fairyCheckNote: {
      de: 'Lumia ruft: „Ein Minus vor der Klammer dreht jedes Zeichen drinnen um — aus + wird − und aus − wird +!“',
      en: 'Lumia calls out: “A minus outside flips every sign inside — + turns to − and − turns to +!”',
    },
    lumiaMistake: {
      wrongAttempt: {
        de: 'Lumia vereinfacht: „7x − (2x + 3) = 5x + 3!“ Welches Zeichen hat sie vergessen umzudrehen?',
        en: 'Lumia simplifies: “7x − (2x + 3) = 5x + 3!” Which sign did she forget to flip?',
      },
      expression: '7x − (2x + 3) = ?',
      expected: { kind: 'term', termExpr: '5x - 3' },
      hint: {
        de: 'Das Minus vor der Klammer gilt auch für +3 → wird zu −3! Also 5x − 3.',
        en: 'The minus outside applies to +3 too → becomes −3! So 5x − 3.',
      },
    },
    generate(intensity: IntensityLevel) {
      if (intensity === -1) {
        // Plug in value for x into a term!
        const a = randInt(2, 5);
        const b = randInt(1, 9);
        const xVal = randInt(2, 6);
        return {
          prompt: {
            de: `Setze x = ${xVal} in den Term ein und berechne den Wert!`,
            en: `Substitute x = ${xVal} into the term and evaluate!`,
          },
          expression: `T(x) = ${a}x + ${b}   für x = ${xVal}`,
          expected: { kind: 'integer', numberValue: a * xVal + b },
          hint: {
            de: `Rechne ${a} · ${xVal} + ${b}!`,
            en: `Compute ${a} × ${xVal} + ${b}!`,
          },
          expectedSeconds: 13,
        };
      }
      if (intensity === 0) {
        const a = randInt(5, 9);
        const b = randInt(1, 4);
        const c = randInt(2, 7);
        return {
          prompt: { de: 'Löse die Minusklammer auf und vereinfache!', en: 'Remove the minus-brackets and simplify!' },
          expression: `${a}x − (${b}x + ${c})`,
          expected: { kind: 'term', termExpr: `${a - b}x - ${c}` },
          hint: {
            de: `Minus vor der Klammer dreht +${c} zu −${c}: ${a}x − ${b}x − ${c}!`,
            en: `Minus outside flips +${c} to −${c}: ${a}x − ${b}x − ${c}!`,
          },
          expectedSeconds: 16,
        };
      }
      if (intensity === 1) {
        const a = randInt(5, 9);
        const b = randInt(1, 4);
        const c = randInt(2, 8);
        return {
          prompt: { de: 'Achtung: Minus vor Minus in der Klammer!', en: 'Watch out: minus outside a minus inside!' },
          expression: `${a}x − (${b}x − ${c})`,
          expected: { kind: 'term', termExpr: `${a - b}x + ${c}` },
          hint: {
            de: `−(−${c}) wird zu +${c}! Also ${a - b}x + ${c}.`,
            en: `−(−${c}) becomes +${c}! So ${a - b}x + ${c}.`,
          },
          expectedSeconds: 18,
        };
      }
      const k1 = randInt(2, 4);
      const k2 = randInt(2, 3);
      const c1 = randInt(1, 4);
      const c2 = randInt(1, 4);
      return {
        prompt: { de: 'Multipliziere beide Klammern aus und fasse zusammen!', en: 'Expand both brackets and combine!' },
        expression: `${k1}(x + ${c1}) + ${k2}(x − ${c2})`,
        expected: { kind: 'term', termExpr: `${k1 + k2}x + ${k1 * c1 - k2 * c2}` },
        hint: {
          de: `${k1}x + ${k1 * c1} + ${k2}x − ${k2 * c2} → x-Terme und Zahlen getrennt sammeln!`,
          en: `${k1}x + ${k1 * c1} + ${k2}x − ${k2 * c2} → combine x-terms and constants separately!`,
        },
        expectedSeconds: 24,
      };
    },
  },
  {
    id: 'g7-angles',
    grade: 7,
    branch: 'geometry',
    lehrplanRef: 'M7 LB 2',
    name: { de: 'Winkel-Prisma', en: 'Angle Prism' },
    topic: { de: 'Kl. 7 · Winkelsumme im Dreieck & Geraden', en: 'Gr. 7 · Triangle Angles & Intersecting Lines' },
    teacherName: TEACHERS.silas.name,
    teacherShop: TEACHERS.silas.shop,
    basePower: 66,
    accentColor: '#62ffd0',
    explanationCards: [
      {
        text: {
          de: 'In JEDEM Dreieck der Welt ergeben alle drei Innenwinkel zusammen genau 180°! α + β + γ = 180°.',
          en: 'In EVERY triangle in the universe, the three interior angles add up to exactly 180°! α + β + γ = 180°.',
        },
        diagram: { kind: 'angle-triangle', a: 65, b: 55, cLabel: 'γ = ?' },
      },
      {
        text: {
          de: 'Kennen wir α = 65° und β = 55°, rechnen wir: 65° + 55° = 120°, und dann 180° − 120° = 60°! Auch Nebenwinkel an einer Geraden ergeben 180°.',
          en: 'If α = 65° and β = 55°, add them: 65° + 55° = 120°, then 180° − 120° = 60°! Supplementary angles on a straight line also sum to 180°.',
        },
        diagram: { kind: 'angle-triangle', a: 65, b: 55, cLabel: '60°' },
      },
    ],
    fairyCheckNote: {
      de: 'Lumia strahlt: „Dreieck = immer 180°, Nebenwinkel = auch 180°! Einfach abziehen!“',
      en: 'Lumia beams: “Triangle = always 180°, straight line = also 180°! Just subtract!”',
    },
    generate(intensity: IntensityLevel) {
      if (intensity === -1) {
        const a = pickOne([30, 40, 50, 60, 70, 90]);
        const b = pickOne([30, 40, 50, 60].filter((x) => a + x <= 150));
        const c = 180 - a - b;
        return {
          prompt: { de: 'Berechne den fehlenden Winkel γ im Dreieck!', en: 'Find the missing angle γ in the triangle!' },
          expression: `α = ${a}°, β = ${b}° → γ = ?°`,
          expected: { kind: 'integer', numberValue: c, unit: '°' },
          hint: {
            de: `Alle 3 Winkel zusammen sind 180°: 180 − (${a} + ${b}).`,
            en: `All 3 angles sum to 180°: 180 − (${a} + ${b}).`,
          },
          diagram: { kind: 'angle-triangle', a, b, cLabel: '?' },
          expectedSeconds: 13,
        };
      }
      if (intensity === 0) {
        const a = randInt(32, 85);
        const b = randInt(28, 130 - a);
        const c = 180 - a - b;
        return {
          prompt: { de: 'Bestimme den dritten Winkel γ!', en: 'Find the third triangle angle γ!' },
          expression: `α = ${a}°, β = ${b}° → γ = ?°`,
          expected: { kind: 'integer', numberValue: c, unit: '°' },
          hint: {
            de: `${a} + ${b} = ${a + b}. Wie viel fehlt bis 180°?`,
            en: `${a} + ${b} = ${a + b}. How much more to reach 180°?`,
          },
          diagram: { kind: 'angle-triangle', a, b, cLabel: '?' },
          expectedSeconds: 15,
        };
      }
      const base = randInt(35, 75);
      const top = 180 - 2 * base;
      const askBase = intensity === 2;
      return {
        prompt: {
          de: askBase
            ? `Gleichschenkliges Dreieck: Spitzenwinkel γ = ${top}°. Wie groß ist ein Basiswinkel α?`
            : `Gleichschenkliges Dreieck: Beide Basiswinkel sind ${base}°. Wie groß ist der Spitzenwinkel γ?`,
          en: askBase
            ? `Isosceles triangle: top angle γ = ${top}°. How big is each equal base angle α?`
            : `Isosceles triangle: both equal base angles are ${base}°. Find the top angle γ!`,
        },
        expression: askBase ? `2·α + ${top}° = 180° → α = ?°` : `${base}° + ${base}° + γ = 180°`,
        expected: { kind: 'integer', numberValue: askBase ? base : top, unit: '°' },
        hint: askBase
          ? { de: `Erst 180° − ${top}° = ${180 - top}°, dann durch 2 teilen!`, en: `First 180° − ${top}° = ${180 - top}°, then divide by 2!` }
          : { de: `180° − 2 · ${base}° = 180° − ${2 * base}°.`, en: `180° − 2 × ${base}° = 180° − ${2 * base}°.` },
        diagram: {
          kind: 'angle-triangle',
          a: askBase ? base : base,
          b: base,
          cLabel: askBase ? `${top}°` : '?',
        },
        expectedSeconds: 18,
      };
    },
  },
  {
    id: 'g7-equations',
    grade: 7,
    branch: 'logic',
    lehrplanRef: 'M7 LB 3',
    name: { de: 'Gleichgewichts-Waage', en: 'Balance of X' },
    topic: { de: 'Kl. 7 · Lineare Gleichungen lösen', en: 'Gr. 7 · Solving Linear Equations' },
    teacherName: TEACHERS.mortimer.name,
    teacherShop: TEACHERS.mortimer.shop,
    basePower: 74,
    accentColor: '#ff70a6',
    explanationCards: [
      {
        text: {
          de: 'Eine Gleichung ist eine exakt ausgeglichene Waage! Was du links tust, musst du auch rechts tun, damit sie im Gleichgewicht bleibt!',
          en: 'An equation is a perfectly balanced scale! Whatever you do to the left side, do the EXACT same to the right side!',
        },
        diagram: {
          kind: 'balance-scale',
          leftLabel: '2x + 3',
          rightLabel: '11',
          stepNote: { de: 'Schritt 1: Beide Seiten − 3', en: 'Step 1: Subtract 3 from both sides' },
        },
      },
      {
        text: {
          de: 'Bei 2x + 3 = 11: Erst beide Seiten − 3 → 2x = 8. Dann beide Seiten : 2 → x = 4! Probe: 2 · 4 + 3 = 11 — stimmt!',
          en: 'For 2x + 3 = 11: first subtract 3 → 2x = 8. Then divide both sides by 2 → x = 4! Check: 2 × 4 + 3 = 11 — exact!',
        },
        diagram: {
          kind: 'balance-scale',
          leftLabel: '2x',
          rightLabel: '8',
          stepNote: { de: 'Schritt 2: Beide Seiten : 2 → x = 4', en: 'Step 2: Divide both sides by 2 → x = 4' },
        },
      },
    ],
    fairyCheckNote: {
      de: 'Lumia jubelt: „Immer auf beiden Seiten der Waage dasselbe tun — und am Ende die Probe machen!“',
      en: 'Lumia cheers: “Always do the exact same to both sides of the scale — then plug x back in to check!”',
    },
    lumiaMistake: {
      wrongAttempt: {
        de: 'Lumia knobelt: „Bei x − 5 = 20 ziehe ich 5 von 20 ab, also x = 15!“ Zeig ihr den Waage-Trick!',
        en: 'Lumia guesses: “For x − 5 = 20 I subtract 5 from 20, so x = 15!” Show her the balance trick!',
      },
      expression: 'x − 5 = 20',
      expected: { kind: 'integer', numberValue: 25, prefix: 'x =' },
      hint: {
        de: 'Um − 5 wegzubekommen, rechne auf beiden Seiten + 5! Probe: 25 − 5 = 20!',
        en: 'To undo − 5, ADD 5 to both sides! Check: 25 − 5 = 20!',
      },
    },
    generate(intensity: IntensityLevel) {
      if (intensity === -1) {
        const x = randInt(4, 18);
        const b = randInt(3, 12);
        const isMinus = Math.random() < 0.5;
        return {
          prompt: { de: 'Löse nach x auf!', en: 'Solve for x!' },
          expression: isMinus ? `x − ${b} = ${x - b}` : `x + ${b} = ${x + b}`,
          expected: { kind: 'integer', numberValue: x, prefix: 'x =' },
          hint: isMinus
            ? { de: `Beide Seiten + ${b} rechnen!`, en: `Add ${b} to both sides!` }
            : { de: `Beide Seiten − ${b} rechnen!`, en: `Subtract ${b} from both sides!` },
          diagram: {
            kind: 'balance-scale',
            leftLabel: isMinus ? `x − ${b}` : `x + ${b}`,
            rightLabel: `${isMinus ? x - b : x + b}`,
          },
          expectedSeconds: 12,
        };
      }
      if (intensity === 0) {
        const a = randInt(2, 5);
        const x = randInt(2, 9);
        const b = randInt(2, 11);
        const rhs = a * x + b;
        return {
          prompt: { de: 'Halte die Waage im Gleichgewicht und finde x!', en: 'Balance the scale to find x!' },
          expression: `${a}x + ${b} = ${rhs}`,
          expected: { kind: 'integer', numberValue: x, prefix: 'x =' },
          hint: {
            de: `Erst − ${b} auf beiden Seiten (${a}x = ${rhs - b}), dann : ${a}!`,
            en: `First subtract ${b} from both sides (${a}x = ${rhs - b}), then ÷ ${a}!`,
          },
          diagram: { kind: 'balance-scale', leftLabel: `${a}x + ${b}`, rightLabel: `${rhs}` },
          expectedSeconds: 18,
        };
      }
      if (intensity === 1) {
        const a = randInt(3, 7);
        const x = randInt(2, 9);
        const b = randInt(3, 14);
        const rhs = a * x - b;
        return {
          prompt: { de: 'Löse die lineare Gleichung!', en: 'Solve the linear equation!' },
          expression: `${a}x − ${b} = ${rhs}`,
          expected: { kind: 'integer', numberValue: x, prefix: 'x =' },
          hint: {
            de: `Erst + ${b} auf beiden Seiten (${a}x = ${rhs + b}), dann : ${a}!`,
            en: `First add ${b} to both sides (${a}x = ${rhs + b}), then ÷ ${a}!`,
          },
          diagram: { kind: 'balance-scale', leftLabel: `${a}x − ${b}`, rightLabel: `${rhs}` },
          expectedSeconds: 20,
        };
      }
      const c = randInt(2, 4);
      const diff = randInt(2, 4);
      const a = c + diff;
      const x = randInt(2, 8);
      const b = randInt(2, 9);
      const d = diff * x + b;
      return {
        prompt: { de: 'Meister-Gleichung: x auf beiden Seiten!', en: 'Master Equation: x on both sides!' },
        expression: `${a}x + ${b} = ${c}x + ${d}`,
        expected: { kind: 'integer', numberValue: x, prefix: 'x =' },
        hint: {
          de: `Erst − ${c}x auf beiden Seiten → ${diff}x + ${b} = ${d}, dann − ${b} und : ${diff}!`,
          en: `First subtract ${c}x from both sides → ${diff}x + ${b} = ${d}, then − ${b} and ÷ ${diff}!`,
        },
        diagram: { kind: 'balance-scale', leftLabel: `${a}x + ${b}`, rightLabel: `${c}x + ${d}` },
        expectedSeconds: 24,
      };
    },
  },
  {
    id: 'g7-percent-applied',
    grade: 7,
    branch: 'fractions',
    lehrplanRef: 'M7 LB 3',
    name: { de: 'Rabatt-Zauber', en: 'Discount Charm' },
    topic: { de: 'Kl. 7 · Vertiefte Prozentrechnung (Rabatt & Grundwert)', en: 'Gr. 7 · Applied Percent (Discounts & Base Value)' },
    teacherName: TEACHERS.barnabas.name,
    teacherShop: TEACHERS.barnabas.shop,
    basePower: 70,
    accentColor: '#ffd25a',
    explanationCards: [
      {
        text: {
          de: 'Rabatt-Trick: Wenn ein Umhang 80 € kostet und 20 % Rabatt hat, bezahlst du noch 80 % (= 100 % − 20 %)! 20 % von 80 € sind 16 € → neuer Preis: 80 − 16 = 64 €!',
          en: 'Discount trick: if a cloak costs 80 € with 20% off, you pay 80% (= 100% − 20%)! 20% of 80 € is 16 € → new price: 80 − 16 = 64 €!',
        },
      },
      {
        text: {
          de: 'Grundwert rückwärts: Wenn 25 % eines Tranks genau 15 ml sind, dann ist 100 % viermal so viel: 4 · 15 = 60 ml!',
          en: 'Reverse base value: if 25% of a potion is 15 ml, then 100% is 4 times as much: 4 × 15 = 60 ml!',
        },
      },
    ],
    fairyCheckNote: {
      de: 'Lumia rechnet beim Einkaufen: „20 % Rabatt = einfach 20 % abziehen (oder direkt 80 % berechnen)!“',
      en: 'Lumia shops smartly: “20% off = subtract 20% (or just compute 80% directly)!”',
    },
    generate(intensity: IntensityLevel) {
      if (intensity <= 0) {
        const orig = pickOne([40, 60, 80, 100, 120, 150, 200]);
        const disc = pickOne(intensity === -1 ? [10, 50] : [10, 20, 25]);
        const finalPrice = orig - (orig * disc) / 100;
        return {
          prompt: {
            de: `Ein Zauberumhang kostet ${orig} € und hat ${disc} % Rabatt. Was ist der neue Preis?`,
            en: `A magic cloak costs ${orig} € with ${disc}% off. What is the sale price?`,
          },
          expression: `${orig} € − ${disc} % = ? €`,
          expected: { kind: 'integer', numberValue: finalPrice, unit: '€' },
          hint: {
            de: `${disc} % von ${orig} € sind ${(orig * disc) / 100} €. Ziehe das von ${orig} € ab!`,
            en: `${disc}% of ${orig} € is ${(orig * disc) / 100} €. Subtract that from ${orig} €!`,
          },
          expectedSeconds: 16,
        };
      }
      if (intensity === 1) {
        // Price increase (+p%)
        const orig = pickOne([50, 80, 100, 120, 200]);
        const inc = pickOne([10, 20, 25]);
        const newPrice = orig + (orig * inc) / 100;
        return {
          prompt: {
            de: `Ein Kristall kostet ${orig} € und wird um ${inc} % teurer. Neuer Preis?`,
            en: `A crystal costs ${orig} € and increases by ${inc}%. What is the new price?`,
          },
          expression: `${orig} € + ${inc} % = ? €`,
          expected: { kind: 'integer', numberValue: newPrice, unit: '€' },
          hint: {
            de: `${inc} % von ${orig} € sind ${(orig * inc) / 100} €. Zähle das dazu!`,
            en: `${inc}% of ${orig} € is ${(orig * inc) / 100} €. Add it to ${orig} €!`,
          },
          expectedSeconds: 17,
        };
      }
      // Reverse: find Base Value (Grundwert G) from p% = W
      const pct = pickOne([20, 25, 50]);
      const mult = 100 / pct;
      const part = randInt(4, 18) * 2;
      const base = part * mult;
      return {
        prompt: {
          de: `${pct} % aller Sterne sind ${part} Sterne. Wie viele Sterne sind es insgesamt (100 %)?`,
          en: `${pct}% of all stars is ${part} stars. How many stars are there in total (100%)?`,
        },
        expression: `${pct} % = ${part}  →  100 % = ?`,
        expected: { kind: 'integer', numberValue: base },
        hint: {
          de: `100 % ist ${mult}-mal so viel wie ${pct} % → ${part} · ${mult}!`,
          en: `100% is ${mult} times ${pct}% → ${part} × ${mult}!`,
        },
        expectedSeconds: 18,
      };
    },
  },
  {
    id: 'g7-stats-median',
    grade: 7,
    branch: 'logic',
    lehrplanRef: 'M7 LB 4',
    name: { de: 'Daten-Spiegel', en: 'Data Mirror' },
    topic: { de: 'Kl. 7 · Mittelwert, Median & Spannweite', en: 'Gr. 7 · Mean, Median & Range' },
    teacherName: TEACHERS.vander.name,
    teacherShop: TEACHERS.vander.shop,
    basePower: 68,
    accentColor: '#7eb6ff',
    explanationCards: [
      {
        text: {
          de: 'Drei wichtige Kenngrößen von Daten: 1) ARITHMETISCHES MITTEL (Durchschnitt) = alle Werte addieren und durch die Anzahl teilen! 2) SPANNWEITE = größter Wert minus kleinster Wert!',
          en: 'Three key data stats: 1) MEAN (average) = add all values and divide by how many! 2) RANGE = largest value minus smallest value!',
        },
      },
      {
        text: {
          de: '3) MEDIAN (Zentralwert): Erst alle Zahlen DER GRÖSSE NACH sortieren — der Wert genau in der Mitte ist der Median! Bei 2, 5, 9, 12, 30 ist der Median 9.',
          en: '3) MEDIAN: first SORT the numbers from smallest to largest — the value right in the middle is the median! For 2, 5, 9, 12, 30, the median is 9.',
        },
      },
    ],
    fairyCheckNote: {
      de: 'Lumia sortiert ihre Prüfungsnoten: „Für den Median IMMER erst der Größe nach ordnen!“',
      en: 'Lumia lines up her scores: “For the median, ALWAYS sort from smallest to largest first!”',
    },
    generate(intensity: IntensityLevel) {
      if (intensity === -1) {
        const vals = [randInt(2, 6), randInt(7, 12), randInt(13, 19), randInt(20, 26), randInt(27, 35)];
        const range = vals[vals.length - 1] - vals[0];
        return {
          prompt: { de: 'Berechne die Spannweite (Maximum − Minimum)!', en: 'Find the range (Maximum − Minimum)!' },
          expression: `Daten: ${vals.join(', ')} → Spannweite = ?`,
          expected: { kind: 'integer', numberValue: range },
          hint: {
            de: `Größter Wert (${vals[4]}) minus kleinster Wert (${vals[0]})!`,
            en: `Biggest (${vals[4]}) minus smallest (${vals[0]})!`,
          },
          expectedSeconds: 12,
        };
      }
      if (intensity === 0) {
        const sorted = [randInt(2, 6), randInt(7, 11), randInt(12, 16), randInt(17, 22), randInt(23, 30)];
        const shuffled = [sorted[3], sorted[0], sorted[4], sorted[2], sorted[1]];
        return {
          prompt: { de: 'Sortiere erst und finde den Median (Zentralwert)!', en: 'Sort first, then find the Median (middle value)!' },
          expression: `Daten: ${shuffled.join(', ')} → Median = ?`,
          expected: { kind: 'integer', numberValue: sorted[2] },
          hint: {
            de: `Sortiert: ${sorted.join(', ')}. Welche Zahl steht genau in der Mitte (Platz 3)?`,
            en: `Sorted: ${sorted.join(', ')}. Which number sits right in the middle (3rd)?`,
          },
          expectedSeconds: 15,
        };
      }
      // Arithmetic Mean (clean integer average)
      const count = intensity === 1 ? 4 : 5;
      const mean = randInt(8, 22);
      const offsets = count === 4 ? [-4, -1, 2, 3] : [-6, -2, 0, 3, 5];
      const data = offsets.map((o) => mean + o);
      const sum = data.reduce((acc, v) => acc + v, 0);
      return {
        prompt: { de: 'Berechne das arithmetische Mittel (Durchschnitt)!', en: 'Calculate the arithmetic mean (average)!' },
        expression: `Daten: ${data.join(', ')} → Ø = ?`,
        expected: { kind: 'integer', numberValue: mean },
        hint: {
          de: `Summe = ${sum}, geteilt durch ${count} Werte!`,
          en: `Sum = ${sum}, divided by ${count} values!`,
        },
        expectedSeconds: 18,
      };
    },
  },
  {
    id: 'g7-congruence-thales',
    grade: 7,
    branch: 'geometry',
    lehrplanRef: 'M7 LB 5',
    name: { de: 'Thales-Halbkreis', en: 'Thales Semicircle' },
    topic: { de: 'Kl. 7 · Satz des Thales & Kongruenz', en: 'Gr. 7 · Thales Theorem & Special Triangles' },
    teacherName: TEACHERS.silas.name,
    teacherShop: TEACHERS.silas.shop,
    basePower: 72,
    accentColor: '#56f5a8',
    explanationCards: [
      {
        text: {
          de: 'Der berühmte SATZ DES THALES: Liegt die Ecke C eines Dreiecks auf dem Halbkreis über dem Durchmesser AB, dann ist der Winkel bei C IMMER ein rechter Winkel (90°)!',
          en: 'The famous THALES THEOREM: if corner C of a triangle sits on the semicircle above diameter AB, then angle C is ALWAYS a right angle (90°)!',
        },
        diagram: { kind: 'angle-triangle', a: 35, b: 55, cLabel: '90°' },
      },
      {
        text: {
          de: 'Weil γ = 90° feststeht, ergeben die anderen beiden Winkel α + β zusammen immer 90°! Beispiel: α = 32° → β = 90° − 32° = 58°.',
          en: 'Because γ = 90° is guaranteed, the other two angles α + β always sum to 90°! Example: α = 32° → β = 90° − 32° = 58°.',
        },
      },
    ],
    fairyCheckNote: {
      de: 'Lumia staunt: „Auf dem Thaleskreis ist γ IMMER 90° — also sind α und β zusammen genau 90°!“',
      en: 'Lumia marvels: “On the Thales semicircle, γ is ALWAYS 90° — so α and β always add to 90°!”',
    },
    generate(intensity: IntensityLevel) {
      if (intensity === -1) {
        // Triangle inequality / perimeter of equilateral triangle!
        const side = randInt(5, 16);
        return {
          prompt: {
            de: `Ein gleichseitiges Dreieck hat den Umfang ${side * 3} cm. Wie lang ist eine Seite?`,
            en: `An equilateral triangle has perimeter ${side * 3} cm. How long is each side?`,
          },
          expression: `U = ${side * 3} cm → a = ? cm`,
          expected: { kind: 'integer', numberValue: side, unit: 'cm' },
          hint: {
            de: 'Alle 3 Seiten sind gleich lang → durch 3 teilen!',
            en: 'All 3 sides are equal → divide by 3!',
          },
          expectedSeconds: 11,
        };
      }
      // Thales circle angle computation!
      const alpha = intensity === 0 ? pickOne([20, 30, 35, 40, 45, 50, 60]) : randInt(17, 73);
      const beta = 90 - alpha;
      return {
        prompt: {
          de: `Thaleskreis über AB: Ecke C liegt auf dem Halbkreis (γ = 90°). Wenn α = ${alpha}°, wie groß ist β?`,
          en: `Thales semicircle on AB: C lies on the circle (γ = 90°). If α = ${alpha}°, find β!`,
        },
        expression: `γ = 90°, α = ${alpha}° → β = ?°`,
        expected: { kind: 'integer', numberValue: beta, unit: '°' },
        hint: {
          de: `Nach Thales ist γ = 90°, also gilt α + β = 90° → 90° − ${alpha}°!`,
          en: `By Thales, γ = 90°, so α + β = 90° → 90° − ${alpha}°!`,
        },
        diagram: { kind: 'angle-triangle', a: alpha, b: 90, cLabel: 'β = ?' },
        expectedSeconds: 14,
      };
    },
  },
  {
    id: 'g7-word-equations',
    grade: 7,
    branch: 'logic',
    lehrplanRef: 'M7 LB 3',
    name: { de: 'Rätsel-Gleichung', en: 'Riddle Equation' },
    topic: { de: 'Kl. 7 · Zahlenrätsel mit Gleichungen lösen', en: 'Gr. 7 · Number Riddles with Equations' },
    teacherName: TEACHERS.mortimer.name,
    teacherShop: TEACHERS.mortimer.shop,
    basePower: 78,
    accentColor: '#ff9f43',
    explanationCards: [
      {
        text: {
          de: 'Zahlenrätsel übersetzt du Wort für Wort in eine Gleichung! „Ich denke mir eine Zahl x, verdopple sie (2x) und addiere 7 (+7) — das ergibt 25!“ → 2x + 7 = 25.',
          en: 'Translate number riddles word-for-word into an equation! “I think of a number x, double it (2x) and add 7 (+7) — I get 25!” → 2x + 7 = 25.',
        },
        diagram: {
          kind: 'balance-scale',
          leftLabel: '2x + 7',
          rightLabel: '25',
          stepNote: { de: 'Rückwärts: 25 − 7 = 18, dann : 2 → x = 9', en: 'Undo: 25 − 7 = 18, then ÷ 2 → x = 9' },
        },
      },
      {
        text: {
          de: 'Dann löst du die Gleichung einfach rückwärts mit der Waage: 2x = 18 → x = 9! Probe: 2 · 9 + 7 = 25!',
          en: 'Then solve backwards using the balance scale: 2x = 18 → x = 9! Check: 2 × 9 + 7 = 25!',
        },
      },
    ],
    fairyCheckNote: {
      de: 'Lumia grinst: „Jedes Zahlenrätsel wird einfach zur x-Gleichung — und schon ist das Geheimnis gelöst!“',
      en: 'Lumia grins: “Turn any number riddle into an x-equation — and the secret unlocks itself!”',
    },
    generate(intensity: IntensityLevel) {
      const m = intensity === -1 ? 2 : intensity === 0 ? 3 : randInt(3, 5);
      const x = randInt(3, intensity === 2 ? 14 : 10);
      const b = randInt(3, 15);
      const isSub = intensity >= 1 && Math.random() < 0.5;
      const result = isSub ? m * x - b : m * x + b;
      const mulDe = m === 2 ? 'verdopple' : m === 3 ? 'verdreifache' : `nehme sie mal ${m}`;
      const mulEn = m === 2 ? 'double it' : m === 3 ? 'triple it' : `multiply it by ${m}`;
      return {
        prompt: {
          de: `Ich denke mir eine Zahl x, ${mulDe} sie und ${isSub ? `ziehe ${b} ab` : `addiere ${b}`}. Ergebnis: ${result}! Welche Zahl war es?`,
          en: `I think of a number x, ${mulEn}, and ${isSub ? `subtract ${b}` : `add ${b}`}. Result: ${result}! What was my number?`,
        },
        expression: `${m}x ${isSub ? '−' : '+'} ${b} = ${result}`,
        expected: { kind: 'integer', numberValue: x, prefix: 'x =' },
        hint: {
          de: `Rechne rückwärts: erst ${result} ${isSub ? `+ ${b}` : `− ${b}`} = ${m * x}, dann durch ${m}!`,
          en: `Work backwards: first ${result} ${isSub ? `+ ${b}` : `− ${b}`} = ${m * x}, then divide by ${m}!`,
        },
        diagram: {
          kind: 'balance-scale',
          leftLabel: `${m}x ${isSub ? '−' : '+'} ${b}`,
          rightLabel: `${result}`,
        },
        expectedSeconds: 20,
      };
    },
  },
];
