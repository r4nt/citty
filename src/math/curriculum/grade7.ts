import type { IntensityLevel, SpellDef } from '../types';
import { pickOne, randInt, TEACHERS } from './helpers';

export const GRADE7_SPELLS: readonly SpellDef[] = [
  {
    id: 'g7-terms',
    grade: 7,
    branch: 'logic',
    lehrplanRef: 'M7 LB 1',
    requires: ['g5-integers', 'g5-brackets'],
    trains: ['g5-integers'],
    name: { de: 'Runen-Bündel', en: 'Rune Bundler' },
    topic: { de: 'Kl. 7 · Terme mit Variablen aufstellen & zusammenfassen', en: 'Gr. 7 · Combining & Evaluating Algebraic Terms' },
    teacherName: TEACHERS.griselda.name,
    teacherShop: TEACHERS.griselda.shop,
    basePower: 62,
    accentColor: '#c578ff',
    explanationCards: [
      {
        text: {
          de: 'Stell dir x einfach als geheimnisvolle Zauberkiste vor! Gleiche Kisten darfst du zusammenbündeln — wie Äpfel mit Äpfeln.',
          en: 'Think of x as a mystery treasure box! You can bundle matching boxes together — just like apples with apples.',
        },
        example: {
          de: '3x + 2x = 5x',
          en: '3x + 2x = 5x',
        },
      },
      {
        text: {
          de: 'Aber Achtung: Blanke Zahlen ohne x bleiben immer für sich! Und wenn du weißt, was in der Kiste steckt (z.B. x = 3), kannst du den ganzen Wert ausrechnen!',
          en: 'Careful though: plain numbers stay separate from x-boxes! And once you know what’s inside the box (say x = 3), you can plug it in to get the exact value!',
        },
        example: {
          de: '4x + 5 + 2x − 1  =  6x + 4   (für x = 3  →  22)',
          en: '4x + 5 + 2x − 1  =  6x + 4   (when x = 3  →  22)',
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
          expectedSeconds: 15,
        };
      }
      if (intensity === 1) {
        const a = randInt(4, 9);
        const b = randInt(1, a - 1);
        const c1 = randInt(3, 9);
        const c2 = randInt(1, c1);
        return {
          prompt: { de: 'Fasse auch Minus-Terme sauber zusammen!', en: 'Combine positive and negative terms cleanly!' },
          expression: `${a}x + ${c1} − ${b}x − ${c2}`,
          expected: { kind: 'term', termExpr: `${a - b}x + ${c1 - c2}` },
          hint: {
            de: `(${a} − ${b})x und (${c1} − ${c2}) getrennt rechnen!`,
            en: `Compute (${a} − ${b})x and (${c1} − ${c2}) separately!`,
          },
          expectedSeconds: 16,
        };
      }
      // Term evaluation with negative x!
      const a = randInt(2, 5);
      const b = randInt(3, 11);
      const xVal = -randInt(2, 5);
      return {
        prompt: {
          de: `Berechne den Termwert T(${xVal}) für x = ${xVal}!`,
          en: `Evaluate the term T(${xVal}) when x = ${xVal}!`,
        },
        expression: `T(x) = ${a}x + ${b}   für x = ${xVal}`,
        expected: { kind: 'integer', numberValue: a * xVal + b, allowNegative: true },
        hint: {
          de: `Setze (${xVal}) ein: ${a} · (${xVal}) + ${b} = ${a * xVal} + ${b}!`,
          en: `Plug in (${xVal}): ${a} × (${xVal}) + ${b} = ${a * xVal} + ${b}!`,
        },
        expectedSeconds: 16,
      };
    },
  },
  {
    id: 'g7-expand-factor',
    grade: 7,
    branch: 'logic',
    lehrplanRef: 'M7 LB 1',
    requires: ['g7-terms', 'g5-int-mult-div'],
    trains: ['g7-terms', 'g5-brackets'],
    name: { de: 'Klammer-Schmiede', en: 'Bracket & Factor Forge' },
    topic: { de: 'Kl. 7 · Minusklammern, Ausmultiplizieren & Ausklammern', en: 'Gr. 7 · Minus-Brackets, Expanding & Factoring' },
    teacherName: TEACHERS.bramble.name,
    teacherShop: TEACHERS.bramble.shop,
    basePower: 66,
    accentColor: '#ff70a6',
    explanationCards: [
      {
        text: {
          de: 'Steht eine Zahl vor einer Klammer, besucht sie JEDES Stück drinnen einmal! Und steht ein MINUS vor der Klammer, dreht es jedes Vorzeichen drinnen um!',
          en: 'A number outside a bracket visits EVERY piece inside! And if a MINUS sits outside, it flips every single sign inside!',
        },
        example: {
          de: '3 · (x + 4) = 3x + 12   |   7x − (2x + 3) = 5x − 3',
          en: '3(x + 4) = 3x + 12   |   7x − (2x + 3) = 5x − 3',
        },
      },
      {
        text: {
          de: 'Rückwärts geht’s genauso schlau — das heißt Ausklammern! Suche einfach die Zahl, die in beiden Stücken steckt, und zieh sie vor die Klammer!',
          en: 'Going backwards is just as clever — that’s called factoring! Spot the shared number hiding in both pieces and pull it outside the bracket!',
        },
        example: {
          de: '6x + 9  →  3 · (2x + 3)',
          en: '6x + 9  →  3(2x + 3)',
        },
      },
    ],
    fairyCheckNote: {
      de: 'Lumia ruft: „Ein Minus vor der Klammer dreht jedes Zeichen um — und Ausklammern ist Ausmultiplizieren rückwärts!“',
      en: 'Lumia calls out: “A minus outside flips every sign — and factoring is expanding in reverse!”',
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
        const k = randInt(2, 5);
        const a = randInt(1, 3);
        const b = randInt(2, 6);
        return {
          prompt: { de: 'Multipliziere die Klammer aus!', en: 'Expand the parentheses!' },
          expression: `${k} · (${a === 1 ? '' : a}x + ${b})`,
          expected: { kind: 'term', termExpr: `${k * a}x + ${k * b}` },
          hint: {
            de: `Multipliziere beide Teile in der Klammer mit ${k}: ${k * a}x + ${k * b}!`,
            en: `Multiply both parts inside by ${k}: ${k * a}x + ${k * b}!`,
          },
          expectedSeconds: 14,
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
        // Factoring out common integer factor!
        const factor = pickOne([2, 3, 4, 5]);
        const p = randInt(2, 4);
        const q = randInt(1, 5);
        return {
          prompt: {
            de: `Klammere den gemeinsamen Faktor ${factor} aus (schreibe als ${factor}(...))!`,
            en: `Factor out ${factor} (or write the equivalent factored term)!`,
          },
          expression: `${factor * p}x + ${factor * q} = ${factor} · (?)`,
          expected: { kind: 'term', termExpr: `${p}x + ${q}` },
          hint: {
            de: `Teile beide Teile durch ${factor}: ${factor * p}x : ${factor} = ${p}x und ${factor * q} : ${factor} = ${q}!`,
            en: `Divide both terms by ${factor}: ${factor * p}x ÷ ${factor} = ${p}x and ${factor * q} ÷ ${factor} = ${q}!`,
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
        expression: `${k1}(x + ${c1}) − ${k2}(x − ${c2})`,
        expected: { kind: 'term', termExpr: `${k1 - k2}x + ${k1 * c1 + k2 * c2}` },
        hint: {
          de: `${k1}x + ${k1 * c1} − ${k2}x + ${k2 * c2} → Minus mal Minus wird Plus!`,
          en: `${k1}x + ${k1 * c1} − ${k2}x + ${k2 * c2} → negative times negative is positive!`,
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
    requires: ['g5-angles-circles'],
    name: { de: 'Winkel-Prisma', en: 'Angle Prism' },
    topic: { de: 'Kl. 7 · Winkelsumme im Dreieck & Gleichschenklige', en: 'Gr. 7 · Triangle Angle Sum (180°)' },
    teacherName: TEACHERS.silas.name,
    teacherShop: TEACHERS.silas.shop,
    basePower: 64,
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
          de: 'In einem gleichschenkligen Dreieck sind die beiden Basiswinkel gleich groß! Ist der Spitzenwinkel 40°, teilen sich die beiden Basiswinkel die restlichen 140° → je 70°!',
          en: 'In an isosceles triangle, the two base angles are equal! If the top angle is 40°, the two base angles split the remaining 140° → 70° each!',
        },
        diagram: { kind: 'angle-triangle', a: 70, b: 70, cLabel: '40°' },
      },
    ],
    fairyCheckNote: {
      de: 'Lumia strahlt: „Dreieck = immer 180°! Und im gleichschenkligen Dreieck sind beide Basiswinkel gleich!“',
      en: 'Lumia beams: “Triangle = always 180°! And in an isosceles triangle both base angles match!”',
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
        expression: askBase ? `γ = ${top}° → α = ?°` : `α = β = ${base}° → γ = ?°`,
        expected: { kind: 'integer', numberValue: askBase ? base : top, unit: '°' },
        hint: askBase
          ? { de: `Erst 180° − ${top}° = ${180 - top}°, dann durch 2 teilen!`, en: `First 180° − ${top}° = ${180 - top}°, then divide by 2!` }
          : { de: `180° − 2 · ${base}° = 180° − ${2 * base}°.`, en: `180° − 2 × ${base}° = 180° − ${2 * base}°.` },
        diagram: { kind: 'angle-triangle', a: base, b: base, cLabel: askBase ? `${top}°` : '?' },
        expectedSeconds: 18,
      };
    },
  },
  {
    id: 'g7-parallel-angles',
    grade: 7,
    branch: 'geometry',
    lehrplanRef: 'M7 LB 2',
    requires: ['g5-angles-circles'],
    name: { de: 'Parallelen-Kreuz', en: 'Parallel-Line Angles' },
    topic: { de: 'Kl. 7 · Scheitel-, Neben-, Stufen- & Wechselwinkel', en: 'Gr. 7 · Vertical, Supplementary & Parallel Angles' },
    teacherName: TEACHERS.silas.name,
    teacherShop: TEACHERS.silas.shop,
    basePower: 67,
    accentColor: '#7eb6ff',
    explanationCards: [
      {
        text: {
          de: 'An einer Geradenkreuzung gilt: SCHEITELWINKEL (gegenüber) sind immer GLEICH groß! NEBENWINKEL (nebeneinander auf einer Geraden) ergeben zusammen 180°!',
          en: 'At an X-intersection: VERTICAL angles (opposite) are always EQUAL! SUPPLEMENTARY angles (side by side on a straight line) always sum to 180°!',
        },
      },
      {
        text: {
          de: 'Schneidet eine Gerade zwei PARALLELE Geraden g ∥ h, sind auch STUFENWINKEL (F-Winkel) und WECHSELWINKEL (Z-Winkel) genau gleich groß!',
          en: 'When a line crosses two PARALLEL lines g ∥ h, CORRESPONDING (F-angles) and ALTERNATE (Z-angles) are also equal!',
        },
      },
    ],
    fairyCheckNote: {
      de: 'Lumia malt ein F und ein Z: „Scheitel-, Stufen- und Wechselwinkel sind gleich groß — Nebenwinkel ergeben 180°!“',
      en: 'Lumia sketches F and Z shapes: “Vertical, F-angles, and Z-angles match — neighbors on a line sum to 180°!”',
    },
    generate(intensity: IntensityLevel) {
      const alpha = randInt(28, 148);
      if (intensity === -1) {
        return {
          prompt: {
            de: `Geradenkreuzung: α = ${alpha}°. Wie groß ist der gegenüberliegende Scheitelwinkel α'?`,
            en: `Intersecting lines: α = ${alpha}°. How big is the opposite vertical angle α'?`,
          },
          expression: `Scheitelwinkel zu ${alpha}° = ?°`,
          expected: { kind: 'integer', numberValue: alpha, unit: '°' },
          hint: { de: 'Scheitelwinkel sind immer genau gleich groß!', en: 'Vertical (opposite) angles are always equal!' },
          expectedSeconds: 9,
        };
      }
      if (intensity === 0) {
        return {
          prompt: {
            de: `Nebenwinkel an einer Geraden: α = ${alpha}°. Wie groß ist sein Nebenwinkel β?`,
            en: `Supplementary angles on a straight line: α = ${alpha}°. Find its neighbor β!`,
          },
          expression: `${alpha}° + β = 180° → β = ?°`,
          expected: { kind: 'integer', numberValue: 180 - alpha, unit: '°' },
          hint: { de: `Nebenwinkel ergeben zusammen 180°: 180° − ${alpha}°!`, en: `Supplementary angles add to 180°: 180° − ${alpha}°!` },
          expectedSeconds: 12,
        };
      }
      // Parallel lines + quadrilateral 360° sum at +2
      if (intensity === 1) {
        const isNeighbor = Math.random() < 0.5;
        return {
          prompt: {
            de: isNeighbor
              ? `Parallele Geraden g ∥ h: Stufenwinkel ist ${alpha}°. Wie groß ist dessen Nebenwinkel β auf h?`
              : `Parallele Geraden g ∥ h: α = ${alpha}°. Wie groß ist der Wechselwinkel (Z-Winkel) γ?`,
            en: isNeighbor
              ? `Parallel lines g ∥ h: corresponding angle is ${alpha}°. Find its supplementary neighbor β on h!`
              : `Parallel lines g ∥ h: α = ${alpha}°. Find the alternate interior (Z-angle) γ!`,
          },
          expression: isNeighbor ? `g ∥ h, α = ${alpha}° → β = ?°` : `g ∥ h, α = ${alpha}° → Z-Winkel γ = ?°`,
          expected: { kind: 'integer', numberValue: isNeighbor ? 180 - alpha : alpha, unit: '°' },
          hint: isNeighbor
            ? { de: `Stufenwinkel = ${alpha}°, Nebenwinkel = 180° − ${alpha}°!`, en: `Corresponding = ${alpha}°, neighbor = 180° − ${alpha}°!` }
            : { de: 'Wechselwinkel an parallelen Geraden sind gleich groß!', en: 'Alternate angles on parallel lines are equal!' },
          expectedSeconds: 14,
        };
      }
      // Quadrilateral 360° angle sum!
      const a = randInt(70, 115);
      const b = randInt(65, 110);
      const c = randInt(60, 105);
      const d = 360 - a - b - c;
      return {
        prompt: {
          de: `In jedem Viereck ist die Winkelsumme 360° (2 Dreiecke!). α=${a}°, β=${b}°, γ=${c}° → δ = ?`,
          en: `Every quadrilateral’s angles sum to 360° (2 triangles!). α=${a}°, β=${b}°, γ=${c}° → δ = ?`,
        },
        expression: `α = ${a}°, β = ${b}°, γ = ${c}° → δ = ?°`,
        expected: { kind: 'integer', numberValue: d, unit: '°' },
        hint: { de: `${a} + ${b} + ${c} = ${a + b + c}. Ziehe das von 360° ab!`, en: `${a} + ${b} + ${c} = ${a + b + c}. Subtract from 360°!` },
        expectedSeconds: 18,
      };
    },
  },
  {
    id: 'g7-equations',
    grade: 7,
    branch: 'logic',
    lehrplanRef: 'M7 LB 3',
    requires: ['g7-terms', 'g5-integers'],
    trains: ['g3-balance-intro', 'g5-integers', 'g2-add-100', 'g2-mult'],
    name: { de: 'Gleichgewichts-Waage', en: 'Balance of X' },
    topic: { de: 'Kl. 7 · Lineare Gleichungen (Schritt-für-Schritt-Waage)', en: 'Gr. 7 · Linear Equations (Interactive Balance Scale)' },
    teacherName: TEACHERS.mortimer.name,
    teacherShop: TEACHERS.mortimer.shop,
    basePower: 74,
    accentColor: '#ff70a6',
    explanationCards: [
      {
        text: {
          de: 'Stell dir eine Gleichung als magische Waage vor — beide Seiten wiegen immer exakt gleich viel! Was du links tust (+, −, ·, :), tust du auch rechts. Danach tippst du passende Kacheln an, um sie wegzukürzen oder auszurechnen!',
          en: 'Picture an equation as a magic balance scale — both pans always weigh the exact same! Whatever move you make on the left (+, −, ×, ÷), do it on the right too. Then tap matching tiles to cancel or combine them!',
        },
        example: {
          de: '2x + 3 = 11  →  beide Seiten − 3  →  2x = 8  →  : 2  →  x = 4',
          en: '2x + 3 = 11  →  both sides − 3  →  2x = 8  →  ÷ 2  →  x = 4',
        },
        diagram: {
          kind: 'balance-scale',
          leftLabel: '2x + 3',
          rightLabel: '11',
          stepNote: { de: 'Schritt 1: Beide Seiten − 3 → +3 & −3 kürzen sich weg!', en: 'Step 1: Both sides − 3 → +3 & −3 cancel out!' },
        },
      },
      {
        text: {
          de: 'Schau dir Schritt für Schritt an, wie man die Waage benutzt! Mortimer führt dich live durch 3x − 5 = 25 — tippe einfach die leuchtenden Knöpfe an (oder klicke „▶ Diesen Klick zeigen“)!',
          en: 'See step-by-step how to use the balance scale! Mortimer guides you live through 3x − 5 = 25 — tap each glowing button (or press “▶ Show This Click”)!',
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
      de: 'Lumia jubelt: „Immer auf beiden Seiten der Waage dasselbe tun, dann Kacheln wegkürzen und zusammenfassen!“',
      en: 'Lumia cheers: “Always apply the same step to both sides of the scale, then click tiles to cancel and combine!”',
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
      // Strictly monotonic 4-tier algebra ladder:
      // -1: 1-step (x ± b = c)
      //  0: 2-step (ax ± b = c)
      // +1: x on both sides (ax + b = cx + d)
      // +2: brackets + x on both sides (k(x + a) = bx + c)
      if (intensity === -1) {
        const x = randInt(4, 18);
        const b = randInt(3, 12);
        const isMinus = Math.random() < 0.5;
        const rhs = isMinus ? x - b : x + b;
        return {
          prompt: { de: 'Löse Schritt für Schritt nach x auf!', en: 'Solve step-by-step for x!' },
          expression: isMinus ? `x − ${b} = ${rhs}` : `x + ${b} = ${rhs}`,
          expected: {
            kind: 'equation',
            equationSpec: {
              left: [
                { kind: 'x', coeff: 1 },
                { kind: 'const', value: isMinus ? -b : b },
              ],
              right: [{ kind: 'const', value: rhs }],
              targetX: x,
            },
          },
          hint: isMinus
            ? { de: `Rechne auf beiden Seiten + ${b} und kürze −${b} mit +${b} weg!`, en: `Apply + ${b} to both sides and click −${b} & +${b} to cancel!` }
            : { de: `Rechne auf beiden Seiten − ${b} und kürze +${b} mit −${b} weg!`, en: `Apply − ${b} to both sides and click +${b} & −${b} to cancel!` },
          expectedSeconds: 18,
        };
      }
      if (intensity === 0) {
        const a = randInt(2, 5);
        const x = randInt(2, 9);
        const isMinus = Math.random() < 0.45;
        const b = isMinus ? randInt(2, Math.min(11, a * x - 1)) : randInt(2, 11);
        const rhs = isMinus ? a * x - b : a * x + b;
        return {
          prompt: { de: 'Halte die Waage im Gleichgewicht und isoliere x!', en: 'Balance the scale step by step to isolate x!' },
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
            ? {
                de: `Erst auf beiden Seiten + ${b} (und zusammenfassen → ${a}x = ${rhs + b}), dann : ${a}!`,
                en: `First apply + ${b} to both sides (and combine → ${a}x = ${rhs + b}), then : ${a}!`,
              }
            : {
                de: `Erst auf beiden Seiten − ${b} (und zusammenfassen → ${a}x = ${rhs - b}), dann : ${a}!`,
                en: `First apply − ${b} to both sides (and combine → ${a}x = ${rhs - b}), then : ${a}!`,
              },
          expectedSeconds: 26,
        };
      }
      if (intensity === 1) {
        const c = randInt(2, 4);
        const diff = randInt(2, 4);
        const a = c + diff;
        const x = randInt(2, 8);
        const b = randInt(2, 9);
        const d = diff * x + b;
        return {
          prompt: { de: 'x steht auf beiden Seiten — sammle alle x auf einer Seite!', en: 'x is on both sides — gather all x-terms onto one side!' },
          expression: `${a}x + ${b} = ${c}x + ${d}`,
          expected: {
            kind: 'equation',
            equationSpec: {
              left: [
                { kind: 'x', coeff: a },
                { kind: 'const', value: b },
              ],
              right: [
                { kind: 'x', coeff: c },
                { kind: 'const', value: d },
              ],
              targetX: x,
            },
          },
          hint: {
            de: `Erst − ${c}x auf beiden Seiten → ${diff}x + ${b} = ${d}, dann − ${b} und : ${diff}!`,
            en: `First apply − ${c}x to both sides → ${diff}x + ${b} = ${d}, then − ${b} and : ${diff}!`,
          },
          expectedSeconds: 34,
        };
      }
      // +2 Overcharged: Bracket expansion + x on both sides!
      const k = randInt(3, 5);
      const diff = randInt(2, k - 1);
      const b = k - diff;
      const a = randInt(2, 6);
      const x = randInt(2, 7);
      const c = diff * x + k * a;
      return {
        prompt: { de: 'Meister-Gleichung: Erst Klammer auflösen, dann x auf beiden Seiten bändigen!', en: 'Master Equation: Expand the bracket first, then isolate x!' },
        expression: `${k}(x + ${a}) = ${b === 1 ? '' : b}x + ${c}`,
        expected: {
          kind: 'equation',
          equationSpec: {
            left: [{ kind: 'bracket', mult: k, xCoeff: 1, constVal: a }],
            right: [
              { kind: 'x', coeff: b },
              { kind: 'const', value: c },
            ],
            targetX: x,
          },
        },
        hint: {
          de: `Klicke erst auf ${k}(x + ${a}) → ${k}x + ${k * a}. Dann − ${b === 1 ? '' : b}x, − ${k * a} und : ${diff}!`,
          en: `Click ${k}(x + ${a}) first → ${k}x + ${k * a}. Then − ${b === 1 ? '' : b}x, − ${k * a}, and : ${diff}!`,
        },
        expectedSeconds: 40,
      };
    },
  },
  {
    id: 'g7-word-equations',
    grade: 7,
    branch: 'logic',
    lehrplanRef: 'M7 LB 3',
    requires: ['g7-equations'],
    trains: ['g7-equations', 'g5-integers', 'g2-mult'],
    name: { de: 'Text-Gleichungs-Schmiede', en: 'Word-Equation Forge' },
    topic: { de: 'Kl. 7 · Textaufgaben → Gleichung aufstellen & lösen', en: 'Gr. 7 · Word Problems → Write & Solve Equations' },
    teacherName: TEACHERS.mortimer.name,
    teacherShop: TEACHERS.mortimer.shop,
    basePower: 78,
    accentColor: '#f472b6',
    explanationCards: [
      {
        text: {
          de: 'Bei Textaufgaben ist das Wichtigste der 1. Schritt: Übersetze den Text Satz für Satz in eine echte Gleichung mit x — erst danach löst du sie auf der Waage!',
          en: 'In algebra word problems, Step 1 is the superpower: translate each sentence into an equation with x — and THEN solve your own equation on the scale!',
        },
        diagram: {
          kind: 'balance-scale',
          leftLabel: '2(x + 2x)',
          rightLabel: '36',
          stepNote: { de: 'Schritt 1: Gleichung schreiben · Schritt 2: Vereinfachen & lösen!', en: 'Step 1: Write the equation · Step 2: Simplify & solve!' },
        },
      },
      {
        text: {
          de: 'Viele Schreibweisen sind richtig! Beim Rechteck mit Breite x und Länge 2x kannst du „2(x + 2x) = 36“ ODER „x + 2x + x + 2x = 36“ schreiben — danach klickst du deine eigenen Terme zusammen!',
          en: 'Multiple valid forms work! For width x and length 2x you can write “2(x + 2x) = 36” OR “x + 2x + x + 2x = 36” — then simplify YOUR OWN tiles step by step!',
        },
      },
    ],
    fairyCheckNote: {
      de: 'Lumia nickt begeistert: „Erst den Text als x-Gleichung aufschreiben, dann Schritt für Schritt vereinfachen!“',
      en: 'Lumia nods excitedly: “First translate the story into an x-equation, then simplify it step by step!”',
    },
    generate(intensity: IntensityLevel) {
      // Dedicated 2-phase Word-Problem Modeling ladder (Write equation -> Simplify & solve!):
      if (intensity === -1) {
        const a = randInt(2, 4);
        const x = randInt(3, 10);
        const b = randInt(3, 12);
        const rhs = a * x + b;
        return {
          riddleStyle: 'word-problem',
          prompt: {
            de: `Ollies Runen-Rätsel: „Ich denke mir eine Geheimzahl x! Wenn du sie mit ${a} malnimmst und ${b} dazuzählst, öffnet sich das Siegel bei ${rhs}.“ Stelle die Gleichung auf und löse sie!`,
            en: `Ollie’s Rune Riddle: “I’m thinking of a mystery number x! Multiply it by ${a} and add ${b}, and the rune seal unlocks at ${rhs}.” Write the equation and solve it!`,
          },
          expression: '✍️  ? = ?   →   ⚖️  x = ?',
          expected: {
            kind: 'equation',
            equationSpec: {
              left: [
                { kind: 'x', coeff: a },
                { kind: 'const', value: b },
              ],
              right: [{ kind: 'const', value: rhs }],
              targetX: x,
              requireWriteFirst: true,
              sampleEquation: `${a}x + ${b} = ${rhs}`,
            },
          },
          hint: {
            de: `„Mit ${a} multiplizieren“ = ${a}x, „${b} dazuzählen“ = + ${b}, „ergibt ${rhs}“ = ${rhs}!`,
            en: `“Multiply by ${a}” = ${a}x, “add ${b}” = + ${b}, “get ${rhs}” → = ${rhs}!`,
          },
          expectedSeconds: 30,
        };
      }
      if (intensity === 0) {
        const x = randInt(5, 14);
        const d = randInt(3, 9);
        const total = 2 * x + d;
        return {
          riddleStyle: 'word-problem',
          prompt: {
            de: `Sternenfunken-Rätsel: Lumia hat ${d} Sternenfunken mehr gesammelt als Toby (Toby hat x Funken). Zusammen besitzen beide genau ${total} Funken! Schreibe die Gleichung auf und löse sie nach x!`,
            en: `Starlight Spark Puzzle: Lumia collected ${d} more Starlight Sparks than Toby (Toby has x sparks). Together they have exactly ${total} sparks! Write the equation and solve for x!`,
          },
          expression: '✍️  ? = ?   →   ⚖️  x = ?',
          expected: {
            kind: 'equation',
            equationSpec: {
              left: [
                { kind: 'x', coeff: 1 },
                { kind: 'x', coeff: 1 },
                { kind: 'const', value: d },
              ],
              right: [{ kind: 'const', value: total }],
              targetX: x,
              requireWriteFirst: true,
              sampleEquation: `x + x + ${d} = ${total}`,
            },
          },
          hint: {
            de: `Toby hat x Funken, Lumia hat x + ${d} Funken. Zusammen: x + x + ${d} = ${total}!`,
            en: `Toby has x sparks, Lumia has x + ${d}. Together: x + x + ${d} = ${total}!`,
          },
          expectedSeconds: 36,
        };
      }
      if (intensity === 1) {
        const width = randInt(4, 11);
        const perim = 6 * width;
        return {
          riddleStyle: 'word-problem',
          prompt: {
            de: `Griseldas Kürbisfeld: Das rechteckige Beet hinter der Hexenhütte ist doppelt so lang wie breit (Breite = x, Länge = 2x). Der Zaun rundherum misst genau ${perim} m! Stelle die Umfangs-Gleichung auf und löse sie!`,
            en: `Griselda’s Pumpkin Patch: The rectangular garden behind the Witch’s Hut is twice as long as it is wide (width = x, length = 2x). The fence around it measures exactly ${perim} m! Write the perimeter equation and solve it!`,
          },
          expression: '✍️  ? = ?   →   ⚖️  x = ?',
          expected: {
            kind: 'equation',
            equationSpec: {
              left: [{ kind: 'bracket', mult: 2, xCoeff: 3, constVal: 0 }],
              right: [{ kind: 'const', value: perim }],
              targetX: width,
              requireWriteFirst: true,
              sampleEquation: `2(x + 2x) = ${perim}`,
            },
          },
          hint: {
            de: `Umfang = 2 · (Breite + Länge) = 2(x + 2x) = ${perim} (oder x + 2x + x + 2x = ${perim})!`,
            en: `Perimeter = 2 × (width + length) = 2(x + 2x) = ${perim} (or x + 2x + x + 2x = ${perim})!`,
          },
          expectedSeconds: 42,
        };
      }
      // +2 Overcharged: Two-sided comparison word problem!
      const c = randInt(2, 3);
      const diff = randInt(2, 3);
      const a = c + diff;
      const x = randInt(3, 8);
      const b = randInt(2, 7);
      const d = diff * x + b;
      return {
        riddleStyle: 'word-problem',
        prompt: {
          de: `Pips Boutique-Vergleich: ${a} Zauberhüte (je x €) plus ${b} € für ein Glitzerband kosten genauso viel wie ${c} Zauberhüte plus ${d} € für eine Mondlaterne! Stelle die Gleichung auf und finde den Preis x!`,
          en: `Pip’s Boutique Deal: ${a} magic hats (x € each) plus ${b} € for a glowing ribbon cost the exact same as ${c} magic hats plus ${d} € for a moon lantern! Write the equation and find hat price x!`,
        },
        expression: '✍️  ? = ?   →   ⚖️  x = ?',
        expected: {
          kind: 'equation',
          equationSpec: {
            left: [
              { kind: 'x', coeff: a },
              { kind: 'const', value: b },
            ],
            right: [
              { kind: 'x', coeff: c },
              { kind: 'const', value: d },
            ],
            targetX: x,
            requireWriteFirst: true,
            sampleEquation: `${a}x + ${b} = ${c}x + ${d}`,
          },
        },
        hint: {
          de: `Links: ${a}x + ${b}. Rechts: ${c}x + ${d}. Beide sind gleich teuer: ${a}x + ${b} = ${c}x + ${d}!`,
          en: `Left side: ${a}x + ${b}. Right side: ${c}x + ${d}. Set them equal: ${a}x + ${b} = ${c}x + ${d}!`,
        },
        expectedSeconds: 46,
      };
    },
  },
  {
    id: 'g7-percent-applied',
    grade: 7,
    branch: 'fractions',
    lehrplanRef: 'M7 LB 3',
    requires: ['g6-percent'],
    trains: ['g6-percent'],
    name: { de: 'Rabatt & Zins-Zauber', en: 'Discount & Interest Charm' },
    topic: { de: 'Kl. 7 · Vertiefte Prozentrechnung (Rabatt, Grundwert & Zinsen)', en: 'Gr. 7 · Applied Percent (Discounts, Base & Interest)' },
    teacherName: TEACHERS.barnabas.name,
    teacherShop: TEACHERS.barnabas.shop,
    basePower: 71,
    accentColor: '#ffd25a',
    explanationCards: [
      {
        text: {
          de: 'Rabatt-Trick: Bei 80 € mit 20 % Rabatt bezahlst du noch 80 % (= 100 % − 20 %)! 20 % von 80 € sind 16 € → neuer Preis: 64 €!',
          en: 'Discount trick: for 80 € with 20% off, you pay 80%! 20% of 80 € is 16 € → new price: 64 €!',
        },
      },
      {
        text: {
          de: 'Zinsrechnung ist Prozentrechnung fürs Sparen: 500 € auf der Bank zu 4 % Jahreszins geben nach 1 Jahr genau 4 % von 500 € = 20 € Zinsen!',
          en: 'Simple interest is percentages for savings: 500 € in a bank at 4% annual interest earns 4% of 500 € = 20 € after 1 year!',
        },
      },
    ],
    fairyCheckNote: {
      de: 'Lumia zählt ihre Zinsen: „Zinsen = Kapital mal Zinssatz — genau dieselbe Formel wie Prozentwert!“',
      en: 'Lumia counts interest: “Interest = Principal × Rate — the exact same formula as percentages!”',
    },
    generate(intensity: IntensityLevel) {
      if (intensity <= 0) {
        const orig = pickOne([40, 60, 80, 100, 120, 150, 200]);
        const disc = pickOne(intensity === -1 ? [10, 50] : [10, 20, 25]);
        const finalPrice = orig - (orig * disc) / 100;
        return {
          prompt: {
            de: 'Berechne den Preis nach dem Rabatt!',
            en: 'Compute the price after the discount!',
          },
          expression: `${orig} €  −  ${disc} %  =  ? €`,
          expected: { kind: 'integer', numberValue: finalPrice, unit: '€' },
          hint: {
            de: `${disc} % von ${orig} € sind ${(orig * disc) / 100} €. Ziehe das von ${orig} € ab!`,
            en: `${disc}% of ${orig} € is ${(orig * disc) / 100} €. Subtract that from ${orig} €!`,
          },
          expectedSeconds: 16,
        };
      }
      if (intensity === 1) {
        // Simple Bank Interest (Zinsrechnung!)
        const capital = pickOne([200, 300, 400, 500, 800, 1000]);
        const rate = pickOne([2, 3, 4, 5]);
        const interest = (capital * rate) / 100;
        return {
          prompt: {
            de: 'Berechne die Jahreszinsen Z = K · p %!',
            en: 'Calculate the 1-year interest I = P × r%!',
          },
          expression: `K = ${capital} €,  p = ${rate} %  →  Z = ? €`,
          expected: { kind: 'integer', numberValue: interest, unit: '€' },
          hint: {
            de: `1 % von ${capital} € sind ${capital / 100} €. Mal ${rate}!`,
            en: `1% of ${capital} € is ${capital / 100} €. Multiply by ${rate}!`,
          },
          expectedSeconds: 16,
        };
      }
      // Reverse Base Value (Grundwert G)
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
    requires: ['g6-data-relfreq'],
    name: { de: 'Daten-Spiegel', en: 'Data Mirror' },
    topic: { de: 'Kl. 7 · Mittelwert, Median & Spannweite', en: 'Gr. 7 · Mean, Median & Range' },
    teacherName: TEACHERS.vander.name,
    teacherShop: TEACHERS.vander.shop,
    basePower: 68,
    accentColor: '#7eb6ff',
    explanationCards: [
      {
        text: {
          de: '1) ARITHMETISCHES MITTEL (Durchschnitt) = alle Werte addieren und durch die Anzahl teilen! 2) SPANNWEITE = größter Wert minus kleinster Wert!',
          en: '1) MEAN (average) = add all values and divide by how many! 2) RANGE = largest value minus smallest value!',
        },
      },
      {
        text: {
          de: '3) MEDIAN (Zentralwert): Erst alle Zahlen DER GRÖSSE NACH sortieren — der Wert genau in der Mitte ist der Median! Bei 2, 5, 9, 12, 30 ist der Median 9.',
          en: '3) MEDIAN: first SORT the numbers smallest to largest — the middle value is the median! For 2, 5, 9, 12, 30, the median is 9.',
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
    id: 'g7-boxplots-mode',
    grade: 7,
    branch: 'logic',
    lehrplanRef: 'M7 LB 4',
    requires: ['g7-stats-median'],
    name: { de: 'Boxplot-Detektiv', en: 'Boxplot & Mode Sleuth' },
    topic: { de: 'Kl. 7 · Modalwert, Quartile & Boxplot', en: 'Gr. 7 · Mode, Quartiles & Boxplots' },
    teacherName: TEACHERS.vander.name,
    teacherShop: TEACHERS.vander.shop,
    basePower: 70,
    accentColor: '#c578ff',
    explanationCards: [
      {
        text: {
          de: 'Der MODALWERT ist der Wert, der in einer Datenliste AM HÄUFIGSTEN vorkommt! In 3, 5, 5, 5, 8, 9 ist der Modalwert 5.',
          en: 'The MODE is the value that appears MOST OFTEN in a dataset! In 3, 5, 5, 5, 8, 9, the mode is 5.',
        },
      },
      {
        text: {
          de: 'Für einen BOXPLOT teilst du sortierte Daten in 4 Viertel: Unteres Quartil (Q₁ = Median der unteren Hälfte), Median (M), Oberes Quartil (Q₃ = Median der oberen Hälfte)! Der Quartilsabstand ist Q₃ − Q₁.',
          en: 'A BOXPLOT splits sorted data into quarters: Lower Quartile (Q₁ = median of lower half), Median (M), Upper Quartile (Q₃ = median of upper half)! Box width (IQR) = Q₃ − Q₁.',
        },
      },
    ],
    fairyCheckNote: {
      de: 'Lumia markiert den Boxplot: „Q₁ ist die linke Box-Kante, Q₃ die rechte — dazwischen liegen genau die mittleren 50 %!“',
      en: 'Lumia labels the boxplot: “Q₁ is the left edge, Q₃ the right edge — the middle 50% sit right inside!”',
    },
    generate(intensity: IntensityLevel) {
      if (intensity <= 0) {
        const modeVal = randInt(4, 15);
        const others = [modeVal - 3, modeVal - 1, modeVal + 2, modeVal + 5];
        const list = [others[0], modeVal, others[1], modeVal, modeVal, others[2], others[3]];
        return {
          prompt: { de: 'Finde den Modalwert (häufigster Wert)!', en: 'Find the Mode (most frequent value)!' },
          expression: `Daten: ${list.join(', ')} → Modalwert = ?`,
          expected: { kind: 'integer', numberValue: modeVal },
          hint: { de: 'Welche Zahl taucht am öftesten in der Liste auf?', en: 'Which number appears the most times?' },
          expectedSeconds: 11,
        };
      }
      // 7 sorted values: [0, Q1=1, 2, Med=3, 4, Q3=5, 6]
      const base = randInt(2, 10);
      const sorted = [base, base + 2, base + 4, base + 7, base + 10, base + 13, base + 17];
      const q1 = sorted[1];
      const q3 = sorted[5];
      if (intensity === 1) {
        return {
          prompt: {
            de: 'Finde das untere Quartil Q₁ (Mitte der unteren 3 Zahlen) für den Boxplot!',
            en: 'Find the Lower Quartile Q₁ (middle of the lower 3 values) for the boxplot!',
          },
          expression: `Sortiert: ${sorted.join(', ')} → Q₁ = ?`,
          expected: { kind: 'integer', numberValue: q1 },
          hint: {
            de: `Untere Hälfte: ${sorted.slice(0, 3).join(', ')} — der mittlere Wert ist Q₁!`,
            en: `Lower half: ${sorted.slice(0, 3).join(', ')} — its middle value is Q₁!`,
          },
          expectedSeconds: 15,
        };
      }
      return {
        prompt: {
          de: 'Berechne den Quartilsabstand (Box-Breite Q₃ − Q₁)!',
          en: 'Calculate the Interquartile Range (box width Q₃ − Q₁)!',
        },
        expression: `Sortiert: ${sorted.join(', ')} → Q₃ − Q₁ = ?`,
        expected: { kind: 'integer', numberValue: q3 - q1 },
        hint: {
          de: `Q₁ = ${q1} (Mitte der unteren 3) und Q₃ = ${q3} (Mitte der oberen 3). Rechne ${q3} − ${q1}!`,
          en: `Q₁ = ${q1} (middle of lower 3) and Q₃ = ${q3} (middle of upper 3). Compute ${q3} − ${q1}!`,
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
    requires: ['g7-angles'],
    name: { de: 'Thales-Halbkreis', en: 'Thales Semicircle' },
    topic: { de: 'Kl. 7 · Satz des Thales & besondere Dreiecke', en: 'Gr. 7 · Thales Theorem & Special Triangles' },
    teacherName: TEACHERS.silas.name,
    teacherShop: TEACHERS.silas.shop,
    basePower: 72,
    accentColor: '#56f5a8',
    explanationCards: [
      {
        text: {
          de: 'Der berühmte SATZ DES THALES: Liegt die Ecke C eines Dreiecks auf dem Halbkreis über dem Durchmesser AB, dann ist der Winkel bei C IMMER ein rechter Winkel (90°)!',
          en: 'The famous THALES THEOREM: if corner C sits on the semicircle above diameter AB, then angle C is ALWAYS a right angle (90°)!',
        },
        diagram: { kind: 'angle-triangle', a: 35, b: 55, cLabel: '90°' },
      },
      {
        text: {
          de: 'Weil γ = 90° feststeht, ergeben die anderen beiden Winkel α + β zusammen immer 90°! Beispiel: α = 32° → β = 90° − 32° = 58°.',
          en: 'Because γ = 90° is guaranteed, α + β always sum to 90°! Example: α = 32° → β = 90° − 32° = 58°.',
        },
      },
    ],
    fairyCheckNote: {
      de: 'Lumia staunt: „Auf dem Thaleskreis ist γ IMMER 90° — also sind α und β zusammen genau 90°!“',
      en: 'Lumia marvels: “On the Thales semicircle, γ is ALWAYS 90° — so α and β always add to 90°!”',
    },
    generate(intensity: IntensityLevel) {
      if (intensity === -1) {
        const side = randInt(5, 16);
        return {
          prompt: {
            de: `Ein gleichseitiges Dreieck hat den Umfang ${side * 3} cm. Wie lang ist eine Seite?`,
            en: `An equilateral triangle has perimeter ${side * 3} cm. How long is each side?`,
          },
          expression: `U = ${side * 3} cm → a = ? cm`,
          expected: { kind: 'integer', numberValue: side, unit: 'cm' },
          hint: { de: 'Alle 3 Seiten sind gleich lang → durch 3 teilen!', en: 'All 3 sides are equal → divide by 3!' },
          expectedSeconds: 11,
        };
      }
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
    id: 'g7-congruence-ineq',
    grade: 7,
    branch: 'geometry',
    lehrplanRef: 'M7 LB 5',
    requires: ['g7-angles'],
    name: { de: 'Dreiecks-Schranke', en: 'Triangle Inequality & SSS' },
    topic: { de: 'Kl. 7 · Dreiecksungleichung & Kongruenz', en: 'Gr. 7 · Triangle Inequality & Congruence' },
    teacherName: TEACHERS.silas.name,
    teacherShop: TEACHERS.silas.shop,
    basePower: 73,
    accentColor: '#ff9f43',
    explanationCards: [
      {
        text: {
          de: 'DREIECKSUNGLEICHUNG: Zwei Seiten eines Dreiecks müssen zusammen IMMER LÄNGER sein als die dritte Seite (a + b > c)! Sonst reichen sie nicht zusammen.',
          en: 'TRIANGLE INEQUALITY: any two sides of a triangle must ALWAYS add up to MORE than the third side (a + b > c), or the corners can’t meet!',
        },
      },
      {
        text: {
          de: 'Zwei Dreiecke sind KONGRUENT (deckungsgleich), wenn sie nach SSS, SWS, WSW oder SsW exakt übereinstimmen — dann sind auch alle entsprechenden Seiten und Winkel gleich!',
          en: 'Two triangles are CONGRUENT (exact twins) when they match by SSS, SAS, ASA, or SsA — meaning every matching side and angle is identical!',
        },
      },
    ],
    fairyCheckNote: {
      de: 'Lumia probiert 3 Stöckchen: „Zwei kurze Stöckchen müssen zusammen länger sein als das längste — sonst gibt’s kein Dreieck!“',
      en: 'Lumia tests 3 sticks: “The two shorter sticks must add up to MORE than the longest — otherwise no triangle!”',
    },
    generate(intensity: IntensityLevel) {
      if (intensity <= 0) {
        const a = randInt(4, 9);
        const b = randInt(4, 9);
        const maxC = a + b - 1;
        return {
          prompt: {
            de: `Ein Dreieck hat die Seiten a = ${a} cm und b = ${b} cm. Was ist die GRÖSSTE ganzzahlige Länge für Seite c?`,
            en: `A triangle has sides a = ${a} cm and b = ${b} cm. What is the LARGEST whole-number length for side c?`,
          },
          expression: `c < ${a} + ${b} → max. c = ? cm`,
          expected: { kind: 'integer', numberValue: maxC, unit: 'cm' },
          hint: {
            de: `c muss echt kleiner als ${a} + ${b} = ${a + b} sein → also höchstens ${maxC}!`,
            en: `c must be strictly less than ${a} + ${b} = ${a + b} → so at most ${maxC}!`,
          },
          expectedSeconds: 14,
        };
      }
      const a = randInt(6, 12);
      const b = randInt(3, a - 2);
      const minC = a - b + 1;
      return {
        prompt: {
          de: `Ein Dreieck hat a = ${a} cm und b = ${b} cm. Was ist die KLEINSTE ganzzahlige Länge für c (damit b + c > a)?`,
          en: `A triangle has a = ${a} cm and b = ${b} cm. What is the SMALLEST whole-number length for c (so b + c > a)?`,
        },
        expression: `${b} + c > ${a} → min. c = ? cm`,
        expected: { kind: 'integer', numberValue: minC, unit: 'cm' },
        hint: {
          de: `${b} + c muss größer als ${a} sein → c > ${a - b}, also mindestens ${minC}!`,
          en: `${b} + c must beat ${a} → c > ${a - b}, so at least ${minC}!`,
        },
        expectedSeconds: 16,
      };
    },
  },
];
