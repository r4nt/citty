import type { IntensityLevel, SpellDef } from '../types';
import { pickOne, randInt, TEACHERS } from './helpers';

export const GRADE7_SPELLS: readonly SpellDef[] = [
  {
    id: 'g7-terms',
    grade: 7,
    branch: 'logic',
    lehrplanRef: 'M7 LB 1',
    requires: ['g6-fractions', 'g5-int-mult-div', 'g5-brackets'],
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
          de: 'Stell dir x als geheimnisvolle Zauberkiste vor! Wichtig: Zwischen einer Zahl und x steht immer ein unsichtbares Malzeichen — 6x bedeutet also 6 · x! Gleiche x-Kisten darfst du zusammenbündeln.',
          en: 'Think of x as a mystery treasure box! Important: between a number and x hides an invisible multiplication dot — so 6x means 6 · x! You can bundle matching x-boxes together.',
        },
        example: {
          de: '6x = 6 · x   |   3x + 2x = 5x',
          en: '6x = 6 · x   |   3x + 2x = 5x',
        },
      },
      {
        text: {
          de: 'Blanke Zahlen ohne x bleiben immer für sich! Erst die x-Terme bündeln (4x + 2x = 6x), dann die Zahlen (5 − 1 = 4). Die Schreibweise T(x) bedeutet einfach: nimm die Formel T und setze deine Zahl für x ein!',
          en: 'Plain numbers stay separate from x-boxes! Combine x-terms first (4x + 2x = 6x), then numbers (5 − 1 = 4). The notation T(x) just means: take formula T and plug your number in for x!',
        },
        example: {
          de: 'T(x) = 4x + 5 + 2x − 1 = 6x + 4   |   T(3) = 6 · 3 + 4 = 18 + 4 = 22',
          en: 'T(x) = 4x + 5 + 2x − 1 = 6x + 4   |   T(3) = 6 · 3 + 4 = 18 + 4 = 22',
        },
      },
      {
        text: {
          de: 'Wenn du eine NEGATIVE Zahl für x einsetzt, pack sie immer in Klammern, damit Plus und Minus nicht zusammenstoßen! Erst multiplizieren, dann addieren.',
          en: 'When plugging a NEGATIVE number in for x, always wrap it in parentheses so the signs stay clear! Multiply first, then add.',
        },
        example: {
          de: 'T(x) = 4x + 7 für x = −3   →   T(−3) = 4 · (−3) + 7 = −12 + 7 = −5',
          en: 'T(x) = 4x + 7 for x = −3   →   T(−3) = 4 · (−3) + 7 = −12 + 7 = −5',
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
          expected: {
            kind: 'term',
            termExpr: `${a + b}x`,
            termTiles: [
              { kind: 'x', coeff: a },
              { kind: 'x', coeff: b },
            ],
          },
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
          expected: {
            kind: 'term',
            termExpr: `${a + b}x + ${c1 + c2}`,
            termTiles: [
              { kind: 'x', coeff: a },
              { kind: 'const', value: c1 },
              { kind: 'x', coeff: b },
              { kind: 'const', value: c2 },
            ],
          },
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
          expected: {
            kind: 'term',
            termExpr: `${a - b}x + ${c1 - c2}`,
            termTiles: [
              { kind: 'x', coeff: a },
              { kind: 'const', value: c1 },
              { kind: 'x', coeff: -b },
              { kind: 'const', value: -c2 },
            ],
          },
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
      const xStr = String(xVal).replace('-', '−');
      const prodStr = String(a * xVal).replace('-', '−');
      return {
        prompt: {
          de: `Berechne den Termwert T(${xStr}) für x = ${xStr}!`,
          en: `Evaluate the term T(${xStr}) when x = ${xStr}!`,
        },
        expression: {
          de: `T(x) = ${a}x + ${b}   für x = ${xStr}`,
          en: `T(x) = ${a}x + ${b}   for x = ${xStr}`,
        },
        expected: { kind: 'integer', numberValue: a * xVal + b, allowNegative: true },
        hint: {
          de: `Setze (${xStr}) ein: ${a} · (${xStr}) + ${b} = ${prodStr} + ${b}!`,
          en: `Plug in (${xStr}): ${a} · (${xStr}) + ${b} = ${prodStr} + ${b}!`,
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
          de: 'Steht eine Zahl vor einer Klammer, besucht sie JEDES Stück drinnen einmal (Ausmultiplizieren)! Und steht ein MINUS vor der Klammer, dreht es jedes Vorzeichen drinnen um!',
          en: 'A number outside a bracket visits EVERY term inside (expanding)! And if a MINUS sits in front of a bracket, it flips every single sign inside!',
        },
        example: {
          de: '3 · (x + 4) = 3 · x + 3 · 4 = 3x + 12   |   7x − (2x + 3) = 7x − 2x − 3 = 5x − 3',
          en: '3 · (x + 4) = 3 · x + 3 · 4 = 3x + 12   |   7x − (2x + 3) = 7x − 2x − 3 = 5x − 3',
        },
      },
      {
        text: {
          de: 'AUSKLAMMERN (Faktorisieren) ist der Rückwärtsgang: Finde den größten gemeinsamen Faktor und teile JEDES Stück dadurch — das Ergebnis kommt in die Klammer!',
          en: 'FACTORING is expanding in reverse: find the greatest common factor (GCF) and divide EACH term by it — the results go inside the brackets!',
        },
        example: {
          de: '6x + 9: durch 3 teilen → 6x : 3 = 2x, 9 : 3 = 3   →   3 · (2x + 3)',
          en: '6x + 9: divide by 3 → 6x ÷ 3 = 2x, 9 ÷ 3 = 3   →   3 · (2x + 3)',
        },
      },
      {
        text: {
          de: 'Achtung bei ZWEI Klammern mit Minus davor: Minus mal Minus ergibt PLUS! Bei −2 · (x − 3) wird (−2) · (−3) zu +6 — erst beide Klammern auflösen, dann zusammenfassen.',
          en: 'Watch out when subtracting a second bracket: negative times negative makes POSITIVE! In −2 · (x − 3), (−2) · (−3) becomes +6 — expand both brackets first, then combine like terms.',
        },
        example: {
          de: '4(x + 2) − 2(x − 3) = 4x + 8 − 2x + 6 = 2x + 14',
          en: '4(x + 2) − 2(x − 3) = 4x + 8 − 2x + 6 = 2x + 14',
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
          expected: {
            kind: 'term',
            termExpr: `${k * a}x + ${k * b}`,
            termTiles: [{ kind: 'bracket', mult: k, xCoeff: a, constVal: b }],
          },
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
          expected: {
            kind: 'term',
            termExpr: `${a - b}x - ${c}`,
            termTiles: [
              { kind: 'x', coeff: a },
              { kind: 'bracket', mult: -1, xCoeff: b, constVal: c },
            ],
          },
          hint: {
            de: `Minus vor der Klammer dreht +${c} zu −${c}: ${a}x − ${b}x − ${c}!`,
            en: `Minus outside flips +${c} to −${c}: ${a}x − ${b}x − ${c}!`,
          },
          expectedSeconds: 16,
        };
      }
      if (intensity === 1) {
        // Factoring out common integer factor — ask clearly ONLY for bracket contents (?)
        const factor = pickOne([2, 3, 4, 5]);
        const p = randInt(2, 4);
        const q = randInt(1, 5);
        return {
          prompt: {
            de: 'Faktorisiere: Was gehört in die Klammer (?)?',
            en: 'Factor out: what goes inside the brackets (?)?',
          },
          expression: `${factor * p}x + ${factor * q} = ${factor} · (?)`,
          expected: { kind: 'term', termExpr: `${p}x + ${q}` },
          hint: {
            de: `Teile beide Teile durch ${factor}: ${factor * p}x : ${factor} = ${p}x und ${factor * q} : ${factor} = ${q} → in die Klammer gehört ${p}x + ${q}!`,
            en: `Divide both terms by ${factor}: ${factor * p}x ÷ ${factor} = ${p}x and ${factor * q} ÷ ${factor} = ${q} → inside the brackets goes ${p}x + ${q}!`,
          },
          expectedSeconds: 18,
        };
      }
      const k2 = randInt(2, 3);
      const k1 = k2 + randInt(1, 3); // strictly k1 > k2 so x never vanishes!
      const c1 = randInt(1, 4);
      const c2 = randInt(1, 4);
      const xCoeff = k1 - k2;
      return {
        prompt: { de: 'Multipliziere beide Klammern aus und fasse zusammen!', en: 'Expand both brackets and combine!' },
        expression: `${k1}(x + ${c1}) − ${k2}(x − ${c2})`,
        expected: {
          kind: 'term',
          termExpr: `${xCoeff === 1 ? '' : xCoeff}x + ${k1 * c1 + k2 * c2}`,
          termTiles: [
            { kind: 'bracket', mult: k1, xCoeff: 1, constVal: c1 },
            { kind: 'bracket', mult: -k2, xCoeff: 1, constVal: -c2 },
          ],
        },
        hint: {
          de: `${k1}x + ${k1 * c1} − ${k2}x + ${k2 * c2} → (−${k2}) · (−${c2}) = +${k2 * c2}!`,
          en: `${k1}x + ${k1 * c1} − ${k2}x + ${k2 * c2} → (−${k2}) · (−${c2}) = +${k2 * c2}!`,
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
    requires: ['g6-area-tri-para', 'g5-angles-circles'],
    name: { de: 'Winkel-Prisma', en: 'Angle Prism' },
    topic: { de: 'Kl. 7 · Winkelsumme im Dreieck & Gleichschenklige', en: 'Gr. 7 · Triangle Angle Sum (180°)' },
    teacherName: TEACHERS.silas.name,
    teacherShop: TEACHERS.silas.shop,
    basePower: 64,
    accentColor: '#62ffd0',
    explanationCards: [
      {
        text: {
          de: 'In JEDEM Dreieck der Welt ergeben alle drei Innenwinkel zusammen genau 180° (α + β + γ = 180°)! Zähle die beiden bekannten Winkel zusammen und zieh sie von 180° ab.',
          en: 'In EVERY triangle in the universe, the three interior angles add up to exactly 180° (α + β + γ = 180°)! Add the two known angles and subtract from 180°.',
        },
        example: {
          de: '65° + 55° = 120°   →   γ = 180° − 120° = 60°',
          en: '65° + 55° = 120°   →   γ = 180° − 120° = 60°',
        },
        diagram: { kind: 'angle-triangle', a: 65, b: 55, cLabel: 'γ = ?' },
      },
      {
        text: {
          de: 'In einem gleichschenkligen Dreieck sind die beiden Basiswinkel gleich groß! Ist der Spitzenwinkel 40°, teilen sich die beiden Basiswinkel die restlichen 140° → je 70°!',
          en: 'In an isosceles triangle, the two base angles are equal! If the top angle is 40°, the two base angles split the remaining 140° → 70° each!',
        },
        example: {
          de: '180° − 40° = 140°   →   140° : 2 = 70°',
          en: '180° − 40° = 140°   →   140° ÷ 2 = 70°',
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
        diagram: askBase
          ? { kind: 'angle-triangle', a: base, b: base, aLabel: 'α = ?', bLabel: 'β = α', cLabel: `${top}°` }
          : { kind: 'angle-triangle', a: base, b: base, cLabel: 'γ = ?' },
        expectedSeconds: 18,
      };
    },
  },
  {
    id: 'g7-parallel-angles',
    grade: 7,
    branch: 'geometry',
    lehrplanRef: 'M7 LB 2',
    requires: ['g7-angles'],
    name: { de: 'Parallelen-Kreuz', en: 'Parallel-Line Angles' },
    topic: { de: 'Kl. 7 · Scheitel-, Neben-, Stufen- & Wechselwinkel', en: 'Gr. 7 · Vertical, Supplementary & Parallel Angles' },
    teacherName: TEACHERS.silas.name,
    teacherShop: TEACHERS.silas.shop,
    basePower: 67,
    accentColor: '#7eb6ff',
    explanationCards: [
      {
        text: {
          de: 'An einer Geradenkreuzung gilt: SCHEITELWINKEL (gegenüber) sind immer GLEICH groß! NEBENWINKEL (nebeneinander auf einer Geraden) ergeben zusammen immer 180°!',
          en: 'At an X-intersection: VERTICAL angles (opposite each other) are always EQUAL! SUPPLEMENTARY angles (side by side on a straight line) always add to 180°!',
        },
        example: {
          de: 'α = 50° → Scheitelwinkel γ = 50°   |   Nebenwinkel β = 180° − 50° = 130°',
          en: 'α = 50° → vertical angle γ = 50°   |   neighbor β = 180° − 50° = 130°',
        },
        diagram: { kind: 'parallel-angles', mode: 'supplementary', alphaDeg: 50, askSymbol: 'β' },
      },
      {
        text: {
          de: 'Schneidet eine Gerade zwei PARALLELE Geraden g ∥ h, sind auch STUFENWINKEL (F-Winkel) und WECHSELWINKEL (Z-Winkel) gleich groß — und ihre Nachbarn ergänzen sie wieder zu 180°!',
          en: 'When a line crosses two PARALLEL lines g ∥ h, CORRESPONDING (F-angles) and ALTERNATE (Z-angles) are equal too — and their straight-line neighbors add to 180°!',
        },
        example: {
          de: 'g ∥ h, α = 65° → Z-Winkel = 65°   |   Nebenwinkel = 180° − 65° = 115°',
          en: 'g ∥ h, α = 65° → Z-angle = 65°   |   neighbor = 180° − 65° = 115°',
        },
        diagram: { kind: 'parallel-angles', mode: 'z-angle', alphaDeg: 65, askSymbol: 'γ' },
      },
      {
        text: {
          de: 'Und in JEDEM VIERECK beträgt die Winkelsumme genau 360° — denn eine Diagonale teilt jedes Viereck in 2 Dreiecke (2 · 180° = 360°)!',
          en: 'And in EVERY QUADRILATERAL the four angles add up to 360° — because one diagonal splits any quadrilateral into 2 triangles (2 × 180° = 360°)!',
        },
        example: {
          de: '90° + 110° + 80° = 280°   →   δ = 360° − 280° = 80°',
          en: '90° + 110° + 80° = 280°   →   δ = 360° − 280° = 80°',
        },
        diagram: { kind: 'quad-angles', a: 90, b: 110, c: 80, dLabel: 'δ = 80°' },
      },
    ],
    fairyCheckNote: {
      de: 'Lumia malt ein F und ein Z: „Scheitel-, F- und Z-Winkel sind gleich groß, Nebenwinkel geben 180° und Vierecke 360°!“',
      en: 'Lumia sketches F and Z shapes: “Vertical, F-angles, and Z-angles match, neighbors sum to 180°, and quadrilaterals sum to 360°!”',
    },
    generate(intensity: IntensityLevel) {
      const alpha = randInt(28, 148);
      if (intensity === -1) {
        return {
          prompt: {
            de: `Geradenkreuzung: α = ${alpha}°. Wie groß ist der gegenüberliegende Scheitelwinkel α'?`,
            en: `Intersecting lines: α = ${alpha}°. How big is the opposite vertical angle α'?`,
          },
          expression: {
            de: `Scheitelwinkel zu ${alpha}° = ?°`,
            en: `Vertical angle to ${alpha}° = ?°`,
          },
          expected: { kind: 'integer', numberValue: alpha, unit: '°' },
          hint: { de: 'Scheitelwinkel sind immer genau gleich groß!', en: 'Vertical (opposite) angles are always equal!' },
          diagram: { kind: 'parallel-angles', mode: 'vertical', alphaDeg: alpha, askSymbol: "α'" },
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
          diagram: { kind: 'parallel-angles', mode: 'supplementary', alphaDeg: alpha, askSymbol: 'β' },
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
          expression: isNeighbor
            ? `g ∥ h, α = ${alpha}° → β = ?°`
            : {
                de: `g ∥ h, α = ${alpha}° → Z-Winkel γ = ?°`,
                en: `g ∥ h, α = ${alpha}° → Z-angle γ = ?°`,
              },
          expected: { kind: 'integer', numberValue: isNeighbor ? 180 - alpha : alpha, unit: '°' },
          hint: isNeighbor
            ? { de: `Stufenwinkel = ${alpha}°, Nebenwinkel = 180° − ${alpha}°!`, en: `Corresponding = ${alpha}°, neighbor = 180° − ${alpha}°!` }
            : { de: 'Wechselwinkel an parallelen Geraden sind gleich groß!', en: 'Alternate angles on parallel lines are equal!' },
          diagram: {
            kind: 'parallel-angles',
            mode: isNeighbor ? 'f-neighbor' : 'z-angle',
            alphaDeg: alpha,
            askSymbol: isNeighbor ? 'β' : 'γ',
          },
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
        diagram: { kind: 'quad-angles', a, b, c, dLabel: 'δ = ?' },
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
      {
        text: {
          de: 'Steht x auf BEIDEN Seiten, ziehst du zuerst das kleinere x auf beiden Seiten ab! Und bei einer KLAMMER tippst du einfach auf die goldene Klammer-Kachel, um sie auszumultiplizieren!',
          en: 'When x appears on BOTH sides, subtract the smaller x-term from both sides first! And for a BRACKET, tap the glowing amber bracket tile to expand it first!',
        },
        example: {
          de: '5x − 2 = 2x + 7  →  −2x  →  3x − 2 = 7  →  +2  →  3x = 9  →  x = 3   |   3(x + 2) = x + 14  →  3x + 6 = x + 14  →  2x = 8  →  x = 4',
          en: '5x − 2 = 2x + 7  →  −2x  →  3x − 2 = 7  →  +2  →  3x = 9  →  x = 3   |   3(x + 2) = x + 14  →  3x + 6 = x + 14  →  2x = 8  →  x = 4',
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
                en: `First apply + ${b} to both sides (and combine → ${a}x = ${rhs + b}), then ÷ ${a}!`,
              }
            : {
                de: `Erst auf beiden Seiten − ${b} (und zusammenfassen → ${a}x = ${rhs - b}), dann : ${a}!`,
                en: `First apply − ${b} to both sides (and combine → ${a}x = ${rhs - b}), then ÷ ${a}!`,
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
            en: `First apply − ${c}x to both sides → ${diff}x + ${b} = ${d}, then − ${b} and ÷ ${diff}!`,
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
          en: `Click ${k}(x + ${a}) first → ${k}x + ${k * a}. Then − ${b === 1 ? '' : b}x, − ${k * a}, and ÷ ${diff}!`,
        },
        expectedSeconds: 40,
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
          de: 'RABATT & AUFSCHLAG: Bei 80 € mit 20 % Rabatt hast du zwei Wege — berechne erst 20 % (= 16 €) und zieh sie ab, ODER rechne direkt die restlichen 80 % von 80 €!',
          en: 'DISCOUNTS & SURCHARGES: For 80 € with 20% off, you have two paths — find 20% (= 16 €) and subtract, OR compute the remaining 80% of 80 € directly!',
        },
        example: {
          de: '20 % von 80 € = 16 € → 80 − 16 = 64 €   |   80 % von 80 € = 64 €',
          en: '20% of 80 € = 16 € → 80 − 16 = 64 €   |   80% of 80 € = 64 €',
        },
      },
      {
        text: {
          de: 'JAHRESZINSEN sind Prozentrechnung fürs Sparen! K ist das Kapital (dein Spargeld), p der Zinssatz in % und Z die Zinsen nach 1 Jahr. Am einfachsten erst 1 % finden (durch 100), dann mal p!',
          en: 'ANNUAL INTEREST is percentages for savings! P is the principal (saved money), r is the interest rate in %, and I is the 1-year interest. Easiest way: find 1% first (divide by 100), then multiply by r!',
        },
        example: {
          de: 'K = 500 €, p = 4 %   →   1 % = 500 : 100 = 5 €   →   Z = 4 · 5 = 20 €',
          en: 'P = 500 €, r = 4%   →   1% = 500 ÷ 100 = 5 €   →   I = 4 × 5 = 20 €',
        },
      },
      {
        text: {
          de: 'RÜCKWÄRTS zum GRUNDWERT (100 %): Kennst du einen Teil in Prozent (z.B. 25 % = 15 €), überlege, wie oft dieser Prozentteil in 100 % passt, und vervielfache genauso!',
          en: 'REVERSE to the BASE VALUE (100%): If you know one percentage chunk (like 25% = 15 €), ask how many times that chunk fits into 100% and multiply by the same factor!',
        },
        example: {
          de: '25 % = 15 €   →   100 % ist 4 · 25 %   →   15 · 4 = 60 €',
          en: '25% = 15 €   →   100% is 4 × 25%   →   15 × 4 = 60 €',
        },
      },
    ],
    fairyCheckNote: {
      de: 'Lumia zählt ihre Zinsen: „1 % finden und mal p für Zinsen — und für 100 % einfach hochrechnen!“',
      en: 'Lumia counts interest: “Find 1% and multiply by r for interest — and scale up to 100% for the base!”',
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
          expression: {
            de: `${orig} €  −  ${disc} %  =  ? €`,
            en: `${orig} €  −  ${disc}%  =  ? €`,
          },
          expected: { kind: 'integer', numberValue: finalPrice, unit: '€' },
          hint: {
            de: `${disc} % von ${orig} € sind ${(orig * disc) / 100} €. Ziehe das von ${orig} € ab!`,
            en: `${disc}% of ${orig} € is ${(orig * disc) / 100} €. Subtract that from ${orig} €!`,
          },
          diagram: { kind: 'percent-bar', pct: 100 - disc, totalLabel: `${orig} €`, partLabel: '? €' },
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
          expression: {
            de: `K = ${capital} €,  p = ${rate} %  →  Z = ? €`,
            en: `P = ${capital} €,  r = ${rate}%  →  I = ? €`,
          },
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
        expression: {
          de: `${pct} % = ${part}  →  100 % = ?`,
          en: `${pct}% = ${part}  →  100% = ?`,
        },
        expected: { kind: 'integer', numberValue: base },
        hint: {
          de: `100 % ist ${mult}-mal so viel wie ${pct} % → ${part} · ${mult}!`,
          en: `100% is ${mult} times ${pct}% → ${part} × ${mult}!`,
        },
        diagram: { kind: 'percent-bar', pct, totalLabel: '?', partLabel: `${part}` },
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
          de: 'Die SPANNWEITE misst, wie weit die Daten auseinanderliegen: einfach größter Wert (Maximum) minus kleinster Wert (Minimum)!',
          en: 'The RANGE measures how spread out the data is: simply largest value (Maximum) minus smallest value (Minimum)!',
        },
        example: {
          de: '4, 9, 15, 22, 30   →   Spannweite = 30 − 4 = 26',
          en: '4, 9, 15, 22, 30   →   Range = 30 − 4 = 26',
        },
      },
      {
        text: {
          de: 'Der MEDIAN (Zentralwert) ist die Zahl genau in der Mitte — aber ACHTUNG: Du musst die Liste IMMER zuerst von klein nach groß sortieren!',
          en: 'The MEDIAN is the number right in the middle — WATCH OUT: you must ALWAYS sort the list from smallest to largest first!',
        },
        example: {
          de: '12, 2, 30, 5, 9  →  sortiert: 2, 5, 9, 12, 30  →  Median = 9',
          en: '12, 2, 30, 5, 9  →  sorted: 2, 5, 9, 12, 30  →  Median = 9',
        },
      },
      {
        text: {
          de: 'Das ARITHMETISCHE MITTEL (Durchschnitt Ø) bekommst du, indem du ALLE Werte zusammenzählst und durch die Anzahl der Werte teilst!',
          en: 'To find the MEAN (average), ADD all the values together and divide by how many values there are!',
        },
        example: {
          de: '4, 6, 8, 10   →   Summe = 28   →   28 : 4 = 7',
          en: '4, 6, 8, 10   →   sum = 28   →   28 ÷ 4 = 7',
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
          expression: {
            de: `Daten: ${vals.join(', ')} → Spannweite = ?`,
            en: `Data: ${vals.join(', ')} → Range = ?`,
          },
          expected: { kind: 'integer', numberValue: range },
          hint: {
            de: `Größter Wert (${vals[4]}) minus kleinster Wert (${vals[0]})!`,
            en: `Biggest (${vals[4]}) minus smallest (${vals[0]})!`,
          },
          diagram: { kind: 'data-bars', values: vals, mode: 'bars' },
          expectedSeconds: 12,
        };
      }
      if (intensity === 0) {
        const sorted = [randInt(2, 6), randInt(7, 11), randInt(12, 16), randInt(17, 22), randInt(23, 30)];
        const shuffled = [sorted[3], sorted[0], sorted[4], sorted[2], sorted[1]];
        return {
          prompt: { de: 'Sortiere erst und finde den Median (Zentralwert)!', en: 'Sort first, then find the Median (middle value)!' },
          expression: {
            de: `Daten: ${shuffled.join(', ')} → Median = ?`,
            en: `Data: ${shuffled.join(', ')} → Median = ?`,
          },
          expected: { kind: 'integer', numberValue: sorted[2] },
          hint: {
            de: `Sortiert: ${sorted.join(', ')}. Welche Zahl steht genau in der Mitte (Platz 3)?`,
            en: `Sorted: ${sorted.join(', ')}. Which number sits right in the middle (3rd)?`,
          },
          diagram: { kind: 'data-bars', values: shuffled, mode: 'bars' },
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
        expression: {
          de: `Daten: ${data.join(', ')} → Ø = ?`,
          en: `Data: ${data.join(', ')} → Mean = ?`,
        },
        expected: { kind: 'integer', numberValue: mean },
        hint: {
          de: `Summe = ${sum}, geteilt durch ${count} Werte!`,
          en: `Sum = ${sum}, divided by ${count} values!`,
        },
        diagram: { kind: 'data-bars', values: data, mode: 'bars' },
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
          de: 'Der MODALWERT ist einfach der Wert, der in einer Datenliste AM HÄUFIGSTEN vorkommt!',
          en: 'The MODE is simply the value that appears MOST OFTEN in a dataset!',
        },
        example: {
          de: '2, 5, 5, 7, 9   →   Modalwert = 5',
          en: '2, 5, 5, 7, 9   →   Mode = 5',
        },
        diagram: { kind: 'data-bars', values: [2, 5, 5, 7, 9], mode: 'dot-plot' },
      },
      {
        text: {
          de: 'Für einen BOXPLOT teilst du sortierte Daten in Viertel: Finde zuerst die Mitte M (bei 7 Werten ist es der 4. Wert). Lass M dann weg: Die Mitte der unteren 3 Zahlen ist Q₁, die Mitte der oberen 3 ist Q₃!',
          en: 'For a BOXPLOT, split sorted data into quarters: find the middle M first (for 7 values, the 4th). Then exclude M: the middle of the lower 3 values is Q₁, and the middle of the upper 3 is Q₃!',
        },
        example: {
          de: '2, 4, 5, [8], 10, 14, 18   →   M = 8   |   unten (2, 4, 5): Q₁ = 4   |   oben (10, 14, 18): Q₃ = 14',
          en: '2, 4, 5, [8], 10, 14, 18   →   M = 8   |   lower (2, 4, 5): Q₁ = 4   |   upper (10, 14, 18): Q₃ = 14',
        },
        diagram: { kind: 'boxplot', min: 2, q1: 4, median: 8, q3: 14, max: 18 },
      },
      {
        text: {
          de: 'Der QUARTILSABSTAND (IQR = Q₃ − Q₁) zeigt, wie breit die Box der mittleren 50 % der Daten ist! Im selben Beispiel ziehst du einfach Q₁ von Q₃ ab.',
          en: 'The INTERQUARTILE RANGE (IQR = Q₃ − Q₁) measures the width of the middle 50% box! Continuing the exact same example, simply subtract Q₁ from Q₃.',
        },
        example: {
          de: 'Q₁ = 4, Q₃ = 14   →   IQR = Q₃ − Q₁ = 14 − 4 = 10',
          en: 'Q₁ = 4, Q₃ = 14   →   IQR = Q₃ − Q₁ = 14 − 4 = 10',
        },
        diagram: { kind: 'boxplot', min: 2, q1: 4, median: 8, q3: 14, max: 18, highlightIqr: true },
      },
    ],
    fairyCheckNote: {
      de: 'Lumia markiert den Boxplot: „Q₁ ist die linke Box-Kante, Q₃ die rechte — dazwischen liegen genau die mittleren 50 %!“',
      en: 'Lumia labels the boxplot: “Q₁ is the left edge, Q₃ the right edge — the middle 50% sit right inside!”',
    },
    generate(intensity: IntensityLevel) {
      if (intensity <= 0) {
        const modeVal = randInt(4, 15);
        const list =
          intensity === -1
            ? [modeVal - 2, modeVal, modeVal + 1, modeVal, modeVal + 4]
            : [modeVal - 3, modeVal, modeVal - 1, modeVal, modeVal, modeVal + 2, modeVal + 5];
        return {
          prompt: { de: 'Finde den Modalwert (häufigster Wert)!', en: 'Find the Mode (most frequent value)!' },
          expression: {
            de: `Daten: ${list.join(', ')} → Modalwert = ?`,
            en: `Data: ${list.join(', ')} → Mode = ?`,
          },
          expected: { kind: 'integer', numberValue: modeVal },
          hint: { de: 'Welche Zahl taucht am öftesten in der Liste auf?', en: 'Which number appears the most times?' },
          diagram: { kind: 'data-bars', values: list, mode: 'dot-plot' },
          expectedSeconds: intensity === -1 ? 10 : 12,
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
          expression: {
            de: `Sortiert: ${sorted.join(', ')} → Q₁ = ?`,
            en: `Sorted: ${sorted.join(', ')} → Q₁ = ?`,
          },
          expected: { kind: 'integer', numberValue: q1 },
          hint: {
            de: `Untere Hälfte: ${sorted.slice(0, 3).join(', ')} — der mittlere Wert ist Q₁!`,
            en: `Lower half: ${sorted.slice(0, 3).join(', ')} — its middle value is Q₁!`,
          },
          diagram: {
            kind: 'boxplot',
            min: sorted[0],
            q1,
            median: sorted[3],
            q3,
            max: sorted[6],
            hideQ1: true,
          },
          expectedSeconds: 15,
        };
      }
      return {
        prompt: {
          de: 'Berechne den Quartilsabstand (Box-Breite Q₃ − Q₁)!',
          en: 'Calculate the Interquartile Range (box width Q₃ − Q₁)!',
        },
        expression: {
          de: `Sortiert: ${sorted.join(', ')} → Q₃ − Q₁ = ?`,
          en: `Sorted: ${sorted.join(', ')} → Q₃ − Q₁ = ?`,
        },
        expected: { kind: 'integer', numberValue: q3 - q1 },
        hint: {
          de: `Q₁ = ${q1} (Mitte der unteren 3) und Q₃ = ${q3} (Mitte der oberen 3). Rechne ${q3} − ${q1}!`,
          en: `Q₁ = ${q1} (middle of lower 3) and Q₃ = ${q3} (middle of upper 3). Compute ${q3} − ${q1}!`,
        },
        diagram: {
          kind: 'boxplot',
          min: sorted[0],
          q1,
          median: sorted[3],
          q3,
          max: sorted[6],
          highlightIqr: true,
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
          de: 'In einem GLEICHSEITIGEN DREIECK sind alle 3 Seiten exakt gleich lang (a)! Darum gilt für den Umfang U = 3 · a — und umgekehrt teilst du den Umfang einfach durch 3, um eine Seite zu finden!',
          en: 'In an EQUILATERAL TRIANGLE all 3 sides have the exact same length (a)! So its perimeter is P = 3 × a — and in reverse, just divide the perimeter by 3 to find one side!',
        },
        example: {
          de: 'U = 24 cm   →   a = 24 : 3 = 8 cm',
          en: 'P = 24 cm   →   a = 24 ÷ 3 = 8 cm',
        },
        diagram: { kind: 'shape-2d', shape: 'equilateral-triangle', showEqualTicks: true, sideLabel: 'a = 8 cm' },
      },
      {
        text: {
          de: 'Der berühmte SATZ DES THALES: Ist AB der Durchmesser eines Halbkreises und liegt Ecke C irgendwo auf dem Halbkreisbogen, dann ist der Winkel γ bei C IMMER genau 90° (ein rechter Winkel)!',
          en: 'The famous THALES THEOREM: when AB is the diameter of a semicircle and corner C sits anywhere on the arc, angle γ at C is ALWAYS exactly 90° (a right angle)!',
        },
        diagram: { kind: 'thales-semicircle', alphaDeg: 35, askLabel: '55°' },
      },
      {
        text: {
          de: 'Da alle drei Winkel zusammen 180° ergeben (α + β + 90° = 180°), bleiben für α und β zusammen immer genau 90° übrig — also β = 90° − α!',
          en: 'Since all three angles sum to 180° (α + β + 90° = 180°), the remaining two angles α and β always add up to exactly 90° — so β = 90° − α!',
        },
        example: {
          de: 'γ = 90°, α = 32°   →   β = 90° − 32° = 58°',
          en: 'γ = 90°, α = 32°   →   β = 90° − 32° = 58°',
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
          expression: {
            de: `U = ${side * 3} cm → a = ? cm`,
            en: `P = ${side * 3} cm → a = ? cm`,
          },
          expected: { kind: 'integer', numberValue: side, unit: 'cm' },
          hint: { de: 'Alle 3 Seiten sind gleich lang → durch 3 teilen!', en: 'All 3 sides are equal → divide by 3!' },
          diagram: { kind: 'shape-2d', shape: 'equilateral-triangle', showEqualTicks: true, sideLabel: 'a = ?' },
          expectedSeconds: 11,
        };
      }
      const alpha =
        intensity === 0
          ? pickOne([20, 30, 35, 40, 45, 50, 60])
          : intensity === 1
            ? pickOne([15, 25, 35, 55, 65, 75, 22, 34, 48, 62])
            : pickOne([17, 19, 23, 27, 29, 33, 37, 38, 43, 47, 53, 58, 64, 67, 73]);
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
        diagram: { kind: 'thales-semicircle', alphaDeg: alpha, askLabel: 'β = ?' },
        expectedSeconds: intensity === 2 ? 15 : 13,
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
          de: 'DREIECKSUNGLEICHUNG (Obergrenze): Zwei Seiten müssen zusammen IMMER länger sein als die dritte Seite (a + b > c)! Für die GRÖSSTE ganze Zahl für c ziehst du also 1 von a + b ab.',
          en: 'TRIANGLE INEQUALITY (Upper Bound): Any two sides must ALWAYS add up to MORE than the third side (a + b > c)! So the LARGEST whole number for c is a + b − 1.',
        },
        example: {
          de: 'a = 5, b = 7   →   c < 12   →   max. c = 5 + 7 − 1 = 11 cm',
          en: 'a = 5, b = 7   →   c < 12   →   max. c = 5 + 7 − 1 = 11 cm',
        },
        diagram: { kind: 'triangle-sides', sideA: 'a = 5 cm', sideB: 'b = 7 cm', sideC: 'c < 12 cm' },
      },
      {
        text: {
          de: 'UNTERGRENZE: Genauso muss b + c größer als a sein — also c > a − b! Für die KLEINSTE ganze Zahl für c rechnest du einfach a − b + 1.',
          en: 'LOWER BOUND: Likewise, b + c must beat a — so c > a − b! For the SMALLEST whole number for c, simply compute a − b + 1.',
        },
        example: {
          de: 'a = 9, b = 4   →   c > 5   →   min. c = 9 − 4 + 1 = 6 cm',
          en: 'a = 9, b = 4   →   c > 5   →   min. c = 9 − 4 + 1 = 6 cm',
        },
      },
      {
        text: {
          de: 'KONGRUENZ (deckungsgleich): Zwei Dreiecke sind exakte Zwillinge, wenn sie in bestimmten Seiten (S) und Winkeln (W) übereinstimmen — etwa 3 Seiten (SSS), Seite-Winkel-Seite (SWS) oder Winkel-Seite-Winkel (WSW)!',
          en: 'CONGRUENCE (exact twins): Two triangles are identical when they match in key Sides (S) and Angles (A) — such as 3 sides (SSS), Side-Angle-Side (SAS), or Angle-Side-Angle (ASA)!',
        },
        example: {
          de: 'S = Seite, W = Winkel   |   SSS · SWS · WSW',
          en: 'S = Side, A = Angle   |   SSS · SAS · ASA',
        },
      },
    ],
    fairyCheckNote: {
      de: 'Lumia probiert 3 Stöckchen: „Zwei kurze Stöckchen müssen zusammen länger sein als das längste — sonst gibt’s kein Dreieck!“',
      en: 'Lumia tests 3 sticks: “The two shorter sticks must add up to MORE than the longest — otherwise no triangle!”',
    },
    generate(intensity: IntensityLevel) {
      if (intensity <= 0) {
        const a = intensity === -1 ? randInt(3, 6) : randInt(7, 14);
        const b = intensity === -1 ? randInt(3, 6) : randInt(6, 13);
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
          diagram: { kind: 'triangle-sides', sideA: `a = ${a} cm`, sideB: `b = ${b} cm`, sideC: 'max. c = ?' },
          expectedSeconds: intensity === -1 ? 13 : 15,
        };
      }
      const a = intensity === 1 ? randInt(6, 10) : randInt(11, 20);
      const b = intensity === 1 ? randInt(2, a - 2) : randInt(4, a - 3);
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
        diagram: { kind: 'triangle-sides', sideA: `a = ${a} cm`, sideB: `b = ${b} cm`, sideC: 'min. c = ?' },
        expectedSeconds: intensity === 1 ? 15 : 17,
      };
    },
  },
];
