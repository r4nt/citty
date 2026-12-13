import { EXTRA_CURRICULUM_SPELLS } from './curriculumExtra';
import type { IntensityLevel, MathRiddle, SpellDef } from './types';

function randInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function pickOne<T>(arr: readonly T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function gcd(a: number, b: number): number {
  let x = Math.abs(a);
  let y = Math.abs(b);
  while (y !== 0) {
    const t = x % y;
    x = y;
    y = t;
  }
  return x || 1;
}

const TEACHERS = {
  ollie: {
    name: { de: 'Ollie die Laterneneule', en: 'Ollie the Lantern Owl' },
    shop: { de: 'Waldrand-Lichtung', en: 'Shadow Woods Clearing' },
  },
  barnaby: {
    name: { de: 'Barnaby der Geisterwirt', en: 'Barnaby the Ghostly Barkeep' },
    shop: { de: 'Zur Schwarzen Katze', en: 'The Black Cat Tavern' },
  },
  grimelda: {
    name: { de: 'Grimelda die Alchemistin', en: 'Grimelda the Hooded Alchemist' },
    shop: { de: 'Trank-Apotheke', en: 'Potion Apothecary' },
  },
  morgana: {
    name: { de: 'Morgana die Mitternachtshexe', en: 'Morgana the Midnight Witch' },
    shop: { de: 'Hexenhütte', en: "Witch's Cottage" },
  },
  rattles: {
    name: { de: 'Herr Klapper (Skelett)', en: 'Mr. Rattles the Skeleton' },
    shop: { de: 'Kuriositätenladen', en: 'Old Curiosity Shop' },
  },
  barnacle: {
    name: { de: 'Käpt’n Seepocke', en: 'Capt. Barnacle' },
    shop: { de: 'Hafen-Fischhändler', en: 'Harbor Fishmonger' },
  },
  jack: {
    name: { de: 'Kürbis-Jack', en: 'Hollow Jack' },
    shop: { de: 'Hausmeister-Hütte', en: "Caretaker's House" },
  },
} as const;

const CORE_SPELLS: readonly SpellDef[] = [
  // ===================== GRADE 1 (Grundschule Kl. 1) =====================
  {
    id: 'g1-add-10',
    grade: 1,
    branch: 'arithmetic',
    name: { de: 'Zehnerfunke', en: 'Spark of Ten' },
    topic: { de: 'Kl. 1 · Addition bis 10', en: 'Gr. 1 · Addition within 10' },
    teacherName: TEACHERS.ollie.name,
    teacherShop: TEACHERS.ollie.shop,
    basePower: 3,
    accentColor: '#ffb347',
    explanationCards: [
      {
        text: {
          de: 'Schau dir die leuchtenden Laternen im Zehnerfeld an: 4 Laternen links und 3 Laternen rechts.',
          en: 'Look at the glowing lanterns in the Ten-Frame: 4 lanterns on the left and 3 more.',
        },
        diagram: { kind: 'ten-frame', filledA: 4, filledB: 3 },
      },
      {
        text: {
          de: 'Wenn wir sie zusammenzählen, starten wir direkt bei der größeren Zahl (4) und zählen nur 3 weiter: 5, 6, 7!',
          en: 'To add them fast, start from the bigger number (4) and count up just 3 more: 5, 6, 7!',
        },
        diagram: { kind: 'ten-frame', filledA: 4, filledB: 3 },
      },
    ],
    fairyCheckNote: {
      de: 'Lumia schreibt mit: „Aha! Immer bei der größeren Zahl starten und nur die kleinere weiterzählen — das merk ich mir für meine Feen-Prüfung!“',
      en: 'Lumia takes notes: "Ooh! Start at the bigger number and count up the smaller one — I’ll remember that for my Fairy Mathmagic Test!"',
    },
    generate(intensity: IntensityLevel): MathRiddle {
      if (intensity === -1) {
        const a = randInt(1, 4);
        const b = randInt(1, 5 - a);
        return {
          prompt: { de: 'Zähle die Laternen zusammen:', en: 'Add the lanterns together:' },
          expression: `${a} + ${b} = ?`,
          expected: { kind: 'integer', numberValue: a + b },
          hint: {
            de: `Starte bei ${Math.max(a, b)} und zähle ${Math.min(a, b)} weiter.`,
            en: `Start at ${Math.max(a, b)} and count up ${Math.min(a, b)}.`,
          },
          diagram: { kind: 'ten-frame', filledA: a, filledB: b },
          expectedSeconds: 6,
        };
      }
      if (intensity === 0) {
        const a = randInt(2, 7);
        const b = randInt(1, 10 - a);
        return {
          prompt: { de: 'Wie viele sind es zusammen?', en: 'How many are there altogether?' },
          expression: `${a} + ${b} = ?`,
          expected: { kind: 'integer', numberValue: a + b },
          hint: {
            de: `Nimm die größere Zahl (${Math.max(a, b)}) und zähle ${Math.min(a, b)} dazu.`,
            en: `Start from ${Math.max(a, b)} and add ${Math.min(a, b)}.`,
          },
          diagram: { kind: 'ten-frame', filledA: a, filledB: b },
          expectedSeconds: 7,
        };
      }
      if (intensity === 1) {
        const sum = randInt(6, 10);
        const a = randInt(2, sum - 2);
        const missing = sum - a;
        return {
          prompt: { de: 'Welche Zahl fehlt?', en: 'Which number is missing?' },
          expression: `${a} + ? = ${sum}`,
          expected: { kind: 'integer', numberValue: missing },
          hint: {
            de: `Zähle von ${a} bis ${sum} hoch.`,
            en: `Count up from ${a} until you reach ${sum}.`,
          },
          expectedSeconds: 9,
        };
      }
      const a = randInt(2, 4);
      const b = randInt(2, 4);
      const c = randInt(1, 10 - a - b + 2);
      return {
        prompt: { de: 'Addiere alle drei Zahlen:', en: 'Add all three numbers:' },
        expression: `${a} + ${b} + ${c} = ?`,
        expected: { kind: 'integer', numberValue: a + b + c },
        hint: {
          de: `Rechne erst ${a} + ${b} = ${a + b}, dann + ${c}.`,
          en: `First add ${a} + ${b} = ${a + b}, then add ${c}.`,
        },
        expectedSeconds: 11,
      };
    },
  },
  {
    id: 'g1-compare',
    grade: 1,
    branch: 'logic',
    name: { de: 'Mondwaage', en: 'Moon Scale' },
    topic: { de: 'Kl. 1 · Vergleichen (<, =, >)', en: 'Gr. 1 · Comparing (<, =, >)' },
    teacherName: TEACHERS.barnaby.name,
    teacherShop: TEACHERS.barnaby.shop,
    basePower: 4,
    accentColor: '#ffd25a',
    explanationCards: [
      {
        text: {
          de: 'Das Zeichen < oder > ist wie ein hungriges Krokodilmaul: Es öffnet sich IMMER zur größeren Zahl!',
          en: 'Think of < and > like a hungry crocodile mouth: it ALWAYS opens toward the bigger number!',
        },
      },
      {
        text: {
          de: 'Beispiel: 8 > 5 (8 ist größer). Wenn beide Seiten gleich schwer sind (z. B. 3 + 4 und 7), nutzen wir =.',
          en: 'Example: 8 > 5 (8 is bigger). When both sides have the exact same value (like 3 + 4 and 7), we use =.',
        },
      },
    ],
    fairyCheckNote: {
      de: 'Lumia kichert: „Das offene Maul frisst immer die größere Seite — und bei Gleichstand kommt das =! So leicht zu merken!“',
      en: 'Lumia giggles: "The wide mouth always eats the bigger side — and equals = when both balance! Easy to remember!"',
    },
    generate(intensity: IntensityLevel): MathRiddle {
      if (intensity === -1) {
        const a = randInt(1, 10);
        const b = randInt(1, 10);
        const op = a < b ? '<' : a > b ? '>' : '=';
        return {
          prompt: { de: 'Setze <, = oder > ein:', en: 'Choose <, =, or >:' },
          expression: `${a}  □  ${b}`,
          expected: { kind: 'compare', compareOp: op },
          hint: {
            de: 'Die Öffnung zeigt immer auf die größere Zahl.',
            en: 'The wide opening always points to the bigger number.',
          },
          expectedSeconds: 5,
        };
      }
      const a1 = randInt(2, 7);
      const a2 = randInt(1, 6);
      const leftVal = a1 + a2;
      const rightVal =
        intensity >= 1
          ? leftVal + pickOne([-2, -1, 0, 1, 2])
          : randInt(4, 13);
      const op = leftVal < rightVal ? '<' : leftVal > rightVal ? '>' : '=';
      const rightExpr =
        intensity === 2
          ? `${rightVal + 3} − 3`
          : `${rightVal}`;
      return {
        prompt: { de: 'Vergleiche beide Seiten:', en: 'Compare both sides:' },
        expression: `${a1} + ${a2}  □  ${rightExpr}`,
        expected: { kind: 'compare', compareOp: op },
        hint: {
          de: `Rechne zuerst die linke Seite aus: ${a1} + ${a2} = ${leftVal}.`,
          en: `Compute the left side first: ${a1} + ${a2} = ${leftVal}.`,
        },
        expectedSeconds: 9,
      };
    },
  },
  {
    id: 'g1-bridge-10',
    grade: 1,
    branch: 'arithmetic',
    name: { de: 'Laternenbrücke', en: 'Lantern Bridge' },
    topic: { de: 'Kl. 1 · Zehnerübergang bis 20', en: 'Gr. 1 · Bridging 10 (up to 20)' },
    teacherName: TEACHERS.morgana.name,
    teacherShop: TEACHERS.morgana.shop,
    basePower: 5,
    accentColor: '#c578ff',
    explanationCards: [
      {
        text: {
          de: 'Bei 8 + 5 machen wir einen schlauen Zwischenstopp bei der 10!',
          en: 'For 8 + 5, we make a clever pit stop at 10 first!',
        },
        diagram: { kind: 'ten-frame', filledA: 8, filledB: 5, highlightBridge: true },
      },
      {
        text: {
          de: 'Von 8 bis 10 fehlen genau 2. Also zerlegen wir die 5 in 2 + 3: Erst 8 + 2 = 10, dann 10 + 3 = 13!',
          en: '8 needs just 2 to fill 10. So we split 5 into 2 + 3: first 8 + 2 = 10, then 10 + 3 = 13!',
        },
        diagram: { kind: 'ten-frame', filledA: 8, filledB: 5, highlightBridge: true },
      },
    ],
    fairyCheckNote: {
      de: 'Lumia staunt: „Erst die 10 voll machen, dann den Rest dazu! Hilfst du mir bei der Prüfung, wenn ich mal hänge?“',
      en: 'Lumia gasps: "Fill up to 10 first, then add the leftover! That makes crossing 10 super logical!"',
    },
    lumiaMistake: {
      wrongAttempt: {
        de: '„Hilfe! Ich hab 8 + 5 gerechnet und bin bei 12 gelandet — wo ist mein Fehler?“',
        en: '"Help! I tried 8 + 5 and got 12 — what should it really be?"',
      },
      expression: '8 + 5 = ?',
      expected: { kind: 'integer', numberValue: 13 },
      hint: { de: 'Erst 8 + 2 = 10, dann noch + 3 = 13!', en: 'First 8 + 2 = 10, then + 3 = 13!' },
    },
    generate(intensity: IntensityLevel): MathRiddle {
      const a = randInt(6, 9);
      const need = 10 - a;
      const rest = randInt(1, 6);
      const b = need + rest;
      if (intensity === -1) {
        return {
          prompt: { de: 'Erst bis 10, dann der Rest:', en: 'Fill 10 first, then add the rest:' },
          expression: `${a} + ${need} + ${rest} = ?`,
          expected: { kind: 'integer', numberValue: 10 + rest },
          hint: {
            de: `${a} + ${need} ergibt 10. Und 10 + ${rest} ist?`,
            en: `${a} + ${need} makes 10. Now add ${rest}!`,
          },
          diagram: { kind: 'ten-frame', filledA: a, filledB: b, highlightBridge: true },
          expectedSeconds: 8,
        };
      }
      if (intensity === 0) {
        return {
          prompt: { de: 'Rechne über den Zehner:', en: 'Bridge across 10:' },
          expression: `${a} + ${b} = ?`,
          expected: { kind: 'integer', numberValue: a + b },
          hint: {
            de: `Zerlege ${b} in ${need} + ${rest}: erst ${a} + ${need} = 10, dann + ${rest}.`,
            en: `Split ${b} into ${need} + ${rest}: ${a} + ${need} = 10, then + ${rest}.`,
          },
          diagram: { kind: 'ten-frame', filledA: a, filledB: b, highlightBridge: true },
          expectedSeconds: 10,
        };
      }
      if (intensity === 1) {
        // Subtraction bridging 10
        const start = randInt(12, 18);
        const toTen = start - 10;
        const extra = randInt(1, 5);
        const sub = toTen + extra;
        return {
          prompt: { de: 'Rückwärts über den Zehner:', en: 'Subtract back across 10:' },
          expression: `${start} − ${sub} = ?`,
          expected: { kind: 'integer', numberValue: start - sub },
          hint: {
            de: `Erst zurück zur 10 (${start} − ${toTen} = 10), dann noch − ${extra}.`,
            en: `Drop to 10 first (${start} − ${toTen} = 10), then subtract ${extra} more.`,
          },
          expectedSeconds: 12,
        };
      }
      const total = a + b;
      return {
        prompt: { de: 'Finde die fehlende Zahl:', en: 'Find the missing number:' },
        expression: `${a} + ? = ${total}`,
        expected: { kind: 'integer', numberValue: b },
        hint: {
          de: `Von ${a} bis 10 sind es ${need}, und von 10 bis ${total} noch ${rest}.`,
          en: `It takes ${need} from ${a} to 10, plus ${rest} more to reach ${total}.`,
        },
        expectedSeconds: 12,
      };
    },
  },

  // ===================== GRADE 2 (Grundschule Kl. 2) =====================
  {
    id: 'g2-mult',
    grade: 2,
    branch: 'arithmetic',
    name: { de: 'Einmaleins-Echo', en: 'Echo of Times' },
    topic: { de: 'Kl. 2 · Kleines Einmaleins', en: 'Gr. 2 · Multiplication Tables' },
    teacherName: TEACHERS.barnaby.name,
    teacherShop: TEACHERS.barnaby.shop,
    basePower: 9,
    accentColor: '#ff9f43',
    explanationCards: [
      {
        text: {
          de: 'Malnehmen ist schnelles Zusammenzählen gleicher Reihen: 3 · 4 bedeutet 3 Reihen mit je 4 Punkten.',
          en: 'Multiplication is fast adding of equal rows: 3 × 4 means 3 rows of 4 dots each.',
        },
        diagram: { kind: 'array', rows: 3, cols: 4 },
      },
      {
        text: {
          de: 'Trick für schwere Aufgaben wie 7 · 6: Zerlege in 5 · 6 (30) + 2 · 6 (12) = 42!',
          en: 'Smart trick for tough facts like 7 × 6: split into 5 × 6 (30) + 2 × 6 (12) = 42!',
        },
        diagram: { kind: 'array', rows: 3, cols: 4 },
      },
    ],
    fairyCheckNote: {
      de: 'Lumia jubelt: „Wenn ich 7 · 6 vergesse, baue ich es einfach aus 5 · 6 und 2 · 6 zusammen! Genial!“',
      en: 'Lumia cheers: "If I forget 7 × 6 during my test, I can just build it from 5 × 6 + 2 × 6! Genius!"',
    },
    generate(intensity: IntensityLevel): MathRiddle {
      if (intensity === -1) {
        const a = pickOne([2, 5, 10]);
        const b = randInt(2, 6);
        return {
          prompt: { de: 'Berechne das Produkt:', en: 'Find the product:' },
          expression: `${a} · ${b} = ?`,
          expected: { kind: 'integer', numberValue: a * b },
          hint: {
            de: `Zähle ${b}-mal in ${a}er-Schritten.`,
            en: `Skip-count by ${a}s, ${b} times.`,
          },
          diagram: { kind: 'array', rows: Math.min(a, 5), cols: b },
          expectedSeconds: 8,
        };
      }
      if (intensity === 0) {
        const a = pickOne([3, 4, 6, 7, 8]);
        const b = randInt(3, 8);
        return {
          prompt: { de: 'Kleines Einmaleins:', en: 'Times table challenge:' },
          expression: `${a} · ${b} = ?`,
          expected: { kind: 'integer', numberValue: a * b },
          hint: {
            de: `Zerlege ${a} in einfachere Schritte (z. B. erst 5 · ${b} oder 2 · ${b}).`,
            en: `Try splitting ${a} into easier chunks (like 5 × ${b} or 2 × ${b}).`,
          },
          expectedSeconds: 10,
        };
      }
      if (intensity === 1) {
        const a = randInt(6, 9);
        const b = randInt(6, 9);
        return {
          prompt: { de: 'Welche Zahl fehlt?', en: 'Which factor is missing?' },
          expression: `? · ${b} = ${a * b}`,
          expected: { kind: 'integer', numberValue: a },
          hint: {
            de: `Wie oft passt die ${b} in ${a * b}?`,
            en: `How many ${b}s make ${a * b}?`,
          },
          expectedSeconds: 12,
        };
      }
      const a = randInt(7, 9);
      const b = randInt(6, 9);
      const add = randInt(3, 9);
      return {
        prompt: { de: 'Überladener Einmaleins-Zauber:', en: 'Overcharged multiplication:' },
        expression: `${a} · ${b} + ${add} = ?`,
        expected: { kind: 'integer', numberValue: a * b + add },
        hint: {
          de: `Rechne zuerst ${a} · ${b} = ${a * b}, dann + ${add}.`,
          en: `Multiply ${a} × ${b} = ${a * b} first, then add ${add}.`,
        },
        expectedSeconds: 15,
      };
    },
  },
  {
    id: 'g2-div-rem',
    grade: 2,
    branch: 'arithmetic',
    name: { de: 'Gerechte Beute', en: 'Fair Share' },
    topic: { de: 'Kl. 2 · Division (mit Rest)', en: 'Gr. 2 · Division (with Remainder)' },
    teacherName: TEACHERS.grimelda.name,
    teacherShop: TEACHERS.grimelda.shop,
    basePower: 10,
    accentColor: '#56f5a8',
    explanationCards: [
      {
        text: {
          de: 'Teilen ist das Gegenteil von Malnehmen: Bei 14 : 4 fragen wir: „Wie oft passt die 4 ganz in die 14?“',
          en: 'Division is the reverse of multiplication: for 14 ÷ 4, ask "How many full 4s fit into 14?"',
        },
        diagram: { kind: 'array', rows: 3, cols: 4, groupSize: 4 },
      },
      {
        text: {
          de: '3 · 4 = 12 passt hinein! Bis zur 14 bleiben 2 übrig — das ist der Rest (R 2). Ergebnis: 3 Rest 2.',
          en: '3 × 4 = 12 fits! There are 2 left over to reach 14 — that is the remainder (R 2). Answer: 3 R 2.',
        },
      },
    ],
    fairyCheckNote: {
      de: 'Lumia notiert: „Der Rest muss immer kleiner sein als die Zahl, durch die wir teilen — sonst passt noch eine Gruppe rein!“',
      en: 'Lumia jots down: "The remainder must always be smaller than the divisor — otherwise another full group fits!"',
    },
    generate(intensity: IntensityLevel): MathRiddle {
      if (intensity === -1) {
        const d = pickOne([2, 3, 4, 5]);
        const q = randInt(2, 6);
        return {
          prompt: { de: 'Teile gerecht auf:', en: 'Divide evenly:' },
          expression: `${d * q} : ${d} = ?`,
          expected: { kind: 'integer', numberValue: q },
          hint: {
            de: `Welche Zahl mal ${d} ergibt ${d * q}?`,
            en: `What number times ${d} equals ${d * q}?`,
          },
          expectedSeconds: 8,
        };
      }
      const d = intensity === 0 ? pickOne([3, 4, 5]) : pickOne([6, 7, 8, 9]);
      const q = randInt(3, intensity === 2 ? 9 : 7);
      const r = intensity === 0 ? 0 : randInt(1, d - 1);
      const dividend = d * q + r;
      if (r === 0) {
        return {
          prompt: { de: 'Berechne den Quotienten:', en: 'Find the quotient:' },
          expression: `${dividend} : ${d} = ?`,
          expected: { kind: 'integer', numberValue: q },
          hint: {
            de: `Denke an die ${d}er-Reihe: ? · ${d} = ${dividend}.`,
            en: `Use the ${d} times table: ? × ${d} = ${dividend}.`,
          },
          expectedSeconds: 10,
        };
      }
      return {
        prompt: { de: 'Teile mit Rest (Ergebnis und Rest):', en: 'Divide with remainder:' },
        expression: `${dividend} : ${d} = ?  R  ?`,
        expected: { kind: 'remainder', quotient: q, remainder: r },
        hint: {
          de: `Suche das größte Vielfache von ${d} unter ${dividend}: ${q} · ${d} = ${q * d}.`,
          en: `Find the largest multiple of ${d} below ${dividend}: ${q} × ${d} = ${q * d}.`,
        },
        expectedSeconds: 14,
      };
    },
  },

  // ===================== GRADE 3 (Grundschule Kl. 3) =====================
  {
    id: 'g3-add-1000',
    grade: 3,
    branch: 'arithmetic',
    name: { de: 'Steinturm', en: 'Stacked Stones' },
    topic: { de: 'Kl. 3 · Rechnen bis 1.000', en: 'Gr. 3 · Arithmetic up to 1,000' },
    teacherName: TEACHERS.ollie.name,
    teacherShop: TEACHERS.ollie.shop,
    basePower: 15,
    accentColor: '#7eb6ff',
    explanationCards: [
      {
        text: {
          de: 'Große Zahlen bis 1.000 zerlegen wir in Hunderter, Zehner und Einer — wie Stockwerke eines Turms!',
          en: 'We split numbers up to 1,000 into hundreds, tens, and ones — just like floors of a tower!',
        },
        diagram: { kind: 'number-line', min: 200, max: 500, start: 240, jump: 180 },
      },
      {
        text: {
          de: 'Für 240 + 180 springen wir erst +100 (→ 340), dann +60 zur nächsten Hundertermarke (→ 400), dann +20 = 420!',
          en: 'For 240 + 180: jump +100 (→ 340), then +60 to the next hundred (→ 400), then +20 = 420!',
        },
        diagram: { kind: 'number-line', min: 200, max: 500, start: 240, jump: 180 },
      },
    ],
    fairyCheckNote: {
      de: 'Lumia strahlt: „Schritt für Schritt springen — erst Hunderter, dann Zehner, dann Einer! Da verrechne ich mich nicht!“',
      en: 'Lumia beams: "Jump step by step — hundreds, then tens, then ones! Much cleaner for my test!"',
    },
    generate(intensity: IntensityLevel): MathRiddle {
      if (intensity === -1) {
        const a = randInt(1, 5) * 100 + randInt(1, 4) * 10;
        const b = randInt(1, 3) * 100 + randInt(1, 4) * 10;
        return {
          prompt: { de: 'Addiere schrittweise:', en: 'Add step by step:' },
          expression: `${a} + ${b} = ?`,
          expected: { kind: 'integer', numberValue: a + b },
          hint: {
            de: `Erst die Hunderter, dann die Zehner addieren.`,
            en: `Add the hundreds first, then the tens.`,
          },
          expectedSeconds: 12,
        };
      }
      if (intensity === 0) {
        const a = randInt(145, 580);
        const b = randInt(125, 390);
        return {
          prompt: { de: 'Addiere bis 1.000:', en: 'Add within 1,000:' },
          expression: `${a} + ${b} = ?`,
          expected: { kind: 'integer', numberValue: a + b },
          hint: {
            de: `Addiere Hunderter (${Math.floor(b / 100) * 100}), Zehner (${Math.floor((b % 100) / 10) * 10}) und Einer (${b % 10}) nacheinander.`,
            en: `Add hundreds (${Math.floor(b / 100) * 100}), tens (${Math.floor((b % 100) / 10) * 10}), and ones (${b % 10}) one by one.`,
          },
          expectedSeconds: 16,
        };
      }
      const a = intensity === 2 ? randInt(602, 905) : randInt(420, 860);
      const b = randInt(168, a - 115);
      return {
        prompt: { de: 'Subtrahiere bis 1.000:', en: 'Subtract within 1,000:' },
        expression: `${a} − ${b} = ?`,
        expected: { kind: 'integer', numberValue: a - b },
        hint: {
          de: `Ziehe zuerst ${Math.floor(b / 100) * 100} ab, dann den Rest (${b % 100}).`,
          en: `Subtract ${Math.floor(b / 100) * 100} first, then subtract the remaining ${b % 100}.`,
        },
        expectedSeconds: 18,
      };
    },
  },
  {
    id: 'g3-semi-mult',
    grade: 3,
    branch: 'arithmetic',
    name: { de: 'Hafenfracht', en: 'Harbor Cargo' },
    topic: { de: 'Kl. 3 · Halbschriftliches Multiplizieren', en: 'Gr. 3 · Splitting Multiplication' },
    teacherName: TEACHERS.barnacle.name,
    teacherShop: TEACHERS.barnacle.shop,
    basePower: 16,
    accentColor: '#ff8b4d',
    explanationCards: [
      {
        text: {
          de: 'Wie berechnet man 4 · 26 im Kopf? Zerlege die 26 einfach in Zehner und Einer: 20 und 6!',
          en: 'How do you multiply 4 × 26 in your head? Split 26 into tens and ones: 20 and 6!',
        },
      },
      {
        text: {
          de: 'Rechne beide Teile getrennt: 4 · 20 = 80 und 4 · 6 = 24. Dann zusammenfügen: 80 + 24 = 104!',
          en: 'Multiply each part: 4 × 20 = 80 and 4 × 6 = 24. Combine them: 80 + 24 = 104!',
        },
      },
    ],
    fairyCheckNote: {
      de: 'Lumia klatscht: „Die große Zahl in Zehner und Einer spalten — das macht jede große Malaufgabe winzig!“',
      en: 'Lumia claps: "Splitting the big number into tens and ones turns a giant product into two tiny ones!"',
    },
    generate(intensity: IntensityLevel): MathRiddle {
      if (intensity === -1) {
        const a = randInt(2, 6);
        const tens = randInt(2, 7) * 10;
        return {
          prompt: { de: 'Multipliziere mit einer Zehnerzahl:', en: 'Multiply by a ten:' },
          expression: `${a} · ${tens} = ?`,
          expected: { kind: 'integer', numberValue: a * tens },
          hint: {
            de: `Rechne ${a} · ${tens / 10} = ${(a * tens) / 10} und hänge eine 0 an.`,
            en: `Multiply ${a} × ${tens / 10} = ${(a * tens) / 10}, then attach a zero.`,
          },
          expectedSeconds: 9,
        };
      }
      const a = intensity === 0 ? randInt(3, 6) : randInt(6, 9);
      const b = intensity === 2 ? randInt(42, 89) : randInt(13, 38);
      const tens = Math.floor(b / 10) * 10;
      const ones = b % 10;
      return {
        prompt: { de: 'Zerlege und multipliziere:', en: 'Split and multiply:' },
        expression: `${a} · ${b} = ?`,
        expected: { kind: 'integer', numberValue: a * b },
        hint: {
          de: `Rechne ${a} · ${tens} = ${a * tens} plus ${a} · ${ones} = ${a * ones}.`,
          en: `Compute ${a} × ${tens} = ${a * tens} plus ${a} × ${ones} = ${a * ones}.`,
        },
        expectedSeconds: 16,
      };
    },
  },

  // ===================== GRADE 4 (Grundschule Kl. 4) =====================
  {
    id: 'g4-area-perim',
    grade: 4,
    branch: 'geometry',
    name: { de: 'Burghof-Maß', en: 'Courtyard Frame' },
    topic: { de: 'Kl. 4 · Flächeninhalt & Umfang', en: 'Gr. 4 · Area & Perimeter' },
    teacherName: TEACHERS.rattles.name,
    teacherShop: TEACHERS.rattles.shop,
    basePower: 23,
    accentColor: '#ffd25a',
    explanationCards: [
      {
        text: {
          de: 'Der Umfang U ist der Zaun rund um das Rechteck: alle 4 Seiten addieren → U = 2 · a + 2 · b.',
          en: 'Perimeter (U) is the fence all the way around: add all 4 sides → P = 2a + 2b.',
        },
        diagram: { kind: 'rectangle-area', width: 6, height: 4, unit: 'm', ask: 'perimeter' },
      },
      {
        text: {
          de: 'Der Flächeninhalt A ist der Boden innen (wie viele 1×1-Quadrate hineinpassen): A = a · b (hier 6 · 4 = 24 m²).',
          en: 'Area (A) is the floor inside (how many 1×1 squares fit): A = width × height (here 6 × 4 = 24 m²).',
        },
        diagram: { kind: 'rectangle-area', width: 6, height: 4, unit: 'm', ask: 'area' },
      },
    ],
    fairyCheckNote: {
      de: 'Lumia merkt sich: „Umfang = außen herum laufen (Plus!), Fläche = innen auslegen (Mal!). Jetzt verwechsle ich die nie wieder!“',
      en: 'Lumia notes: "Perimeter = walking around the outside (add!), Area = tiling the inside (multiply!). Never mixing those up again!"',
    },
    generate(intensity: IntensityLevel): MathRiddle {
      const w = randInt(intensity === -1 ? 3 : 4, intensity === 2 ? 14 : 9);
      const h = randInt(2, intensity === 2 ? 9 : 7);
      if (intensity === 2) {
        const area = w * h;
        return {
          prompt: {
            de: `Ein Rechteck hat Fläche A = ${area} m² und Breite ${w} m. Wie hoch ist es?`,
            en: `A rectangle has Area A = ${area} m² and width ${w} m. What is its height?`,
          },
          expression: `${w} m · ? = ${area} m²`,
          expected: { kind: 'integer', numberValue: h, unit: 'm' },
          hint: {
            de: `Teile die Fläche durch die bekannte Seite: ${area} : ${w}.`,
            en: `Divide the area by the known side: ${area} ÷ ${w}.`,
          },
          expectedSeconds: 14,
        };
      }
      const askPerim = intensity === 1;
      return {
        prompt: askPerim
          ? { de: 'Berechne den Umfang U des Burghofs:', en: 'Calculate the perimeter of the courtyard:' }
          : { de: 'Berechne den Flächeninhalt A:', en: 'Calculate the area A:' },
        expression: askPerim
          ? `U = ? m   (${w} m × ${h} m)`
          : `A = ? m²   (${w} m × ${h} m)`,
        expected: {
          kind: 'integer',
          numberValue: askPerim ? 2 * (w + h) : w * h,
          unit: askPerim ? 'm' : 'm²',
        },
        hint: askPerim
          ? {
              de: `Gehe einmal rundherum: ${w} + ${h} + ${w} + ${h}.`,
              en: `Walk all 4 sides: ${w} + ${h} + ${w} + ${h}.`,
            }
          : {
              de: `Multipliziere Breite mal Höhe: ${w} · ${h}.`,
              en: `Multiply width times height: ${w} × ${h}.`,
            },
        diagram: { kind: 'rectangle-area', width: w, height: h, unit: 'm', ask: askPerim ? 'perimeter' : 'area' },
        expectedSeconds: 12,
      };
    },
  },
  {
    id: 'g4-big-div',
    grade: 4,
    branch: 'arithmetic',
    name: { de: 'Spaltblitz', en: 'Cleaving Bolt' },
    topic: { de: 'Kl. 4 · Division großer Zahlen', en: 'Gr. 4 · Long Division' },
    teacherName: TEACHERS.ollie.name,
    teacherShop: TEACHERS.ollie.shop,
    basePower: 25,
    accentColor: '#66d9ff',
    explanationCards: [
      {
        text: {
          de: 'Bei großen Divisionen wie 735 : 5 zerlegen wir in glatte Stücke aus der 5er-Reihe!',
          en: 'For big divisions like 735 ÷ 5, break the number into clean chunks from the 5 times table!',
        },
      },
      {
        text: {
          de: '500 : 5 = 100 · Rest 235 → 200 : 5 = 40 · Rest 35 → 35 : 5 = 7. Alles zusammen: 100 + 40 + 7 = 147!',
          en: '500 ÷ 5 = 100 · left 235 → 200 ÷ 5 = 40 · left 35 → 35 ÷ 5 = 7. Total: 100 + 40 + 7 = 147!',
        },
      },
    ],
    fairyCheckNote: {
      de: 'Lumia flüstert: „Immer die größten glatten Stücke abspalten und die Ergebnisse addieren — so zähmt man jede Riesenzahl!“',
      en: 'Lumia whispers: "Chop off the biggest friendly multiples first, then add the pieces — giant numbers aren’t scary anymore!"',
    },
    generate(intensity: IntensityLevel): MathRiddle {
      const d = intensity === -1 ? pickOne([2, 3, 4]) : pickOne([4, 5, 6, 7, 8]);
      const q =
        intensity === -1
          ? randInt(32, 85)
          : intensity === 0
            ? randInt(112, 245)
            : randInt(230, 520);
      const dividend = d * q;
      const bigChunk = Math.floor(q / 100) * 100 * d;
      return {
        prompt: { de: 'Dividiere schrittweise:', en: 'Divide step by step:' },
        expression: `${dividend} : ${d} = ?`,
        expected: { kind: 'integer', numberValue: q },
        hint: {
          de:
            bigChunk > 0
              ? `Starte mit ${bigChunk} : ${d} = ${bigChunk / d}, dann teile den Rest ${dividend - bigChunk} durch ${d}.`
              : `Zerlege ${dividend} in Zehner-Stücke aus der ${d}er-Reihe.`,
          en:
            bigChunk > 0
              ? `Start with ${bigChunk} ÷ ${d} = ${bigChunk / d}, then divide the leftover ${dividend - bigChunk} by ${d}.`
              : `Split ${dividend} into clean tens multiples of ${d}.`,
        },
        expectedSeconds: 20,
      };
    },
  },

  // ===================== GRADE 5 (Gymnasium Jgst. 5) =====================
  {
    id: 'g5-integers',
    grade: 5,
    branch: 'logic',
    name: { de: 'Frost unter Null', en: 'Frost Below Zero' },
    topic: { de: 'Jgst. 5 · Ganze Zahlen (+ / −)', en: 'Gr. 5 · Negative Integers (+ / −)' },
    teacherName: TEACHERS.jack.name,
    teacherShop: TEACHERS.jack.shop,
    basePower: 32,
    accentColor: '#62ffd0',
    explanationCards: [
      {
        text: {
          de: 'Stell dir ein Thermometer oder einen Zahlenstrahl vor: Plus (+) geht nach rechts (wärmer), Minus (−) geht nach links (kälter)!',
          en: 'Picture a thermometer or number line: Plus (+) moves right (warmer), Minus (−) moves left (colder)!',
        },
        diagram: { kind: 'number-line', min: -10, max: 6, start: -7, jump: 5 },
      },
      {
        text: {
          de: 'Beispiel −7 + 5: Du startest bei −7 und gehst 5 Schritte nach rechts → du landest bei −2. Und −(−a) wird zu +a (Schulden wegnehmen macht reicher)!',
          en: 'Example −7 + 5: start at −7 and step 5 right → you land at −2. And subtracting a negative −(−a) turns into +a!',
        },
        diagram: { kind: 'number-line', min: -10, max: 6, start: -7, jump: 5 },
      },
    ],
    fairyCheckNote: {
      de: 'Lumia zittert vor Freude: „Minus mal/minus Minus wird Plus — Schulden wegnehmen ist wie Geld bekommen! Super logisch!“',
      en: 'Lumia shivers happily: "Taking away debt −(−a) makes you richer (+a), and the number line never lies!"',
    },
    lumiaMistake: {
      wrongAttempt: {
        de: '„Hmm… bei −7 + 5 bin ich auf −12 gekommen! Bin ich in die falsche Richtung gehüpft?“',
        en: '"Hmm… for −7 + 5 I got −12! Did I hop the wrong way on the number line?"',
      },
      expression: '−7 + 5 = ?',
      expected: { kind: 'integer', numberValue: -2, allowNegative: true },
      hint: { de: 'Plus geht nach RECHTS Richtung 0: von −7 um 5 nach rechts → −2!', en: 'Plus moves RIGHT toward 0: 5 steps right from −7 lands on −2!' },
    },
    generate(intensity: IntensityLevel): MathRiddle {
      if (intensity === -1) {
        const start = -randInt(2, 7);
        const jump = randInt(3, 9);
        return {
          prompt: { de: 'Rechne mit ganzen Zahlen:', en: 'Calculate with integers:' },
          expression: `${start} + ${jump} = ?`,
          expected: { kind: 'integer', numberValue: start + jump, allowNegative: true },
          hint: {
            de: `Starte bei ${start} auf dem Zahlenstrahl und gehe ${jump} nach rechts.`,
            en: `Start at ${start} on the number line and move ${jump} steps right.`,
          },
          diagram: { kind: 'number-line', min: -10, max: 8, start, jump },
          expectedSeconds: 10,
        };
      }
      if (intensity === 0) {
        const a = randInt(-12, 6);
        const b = randInt(5, 14);
        const ans = a - b;
        return {
          prompt: { de: 'Berechne:', en: 'Calculate:' },
          expression: `${a} − ${b} = ?`,
          expected: { kind: 'integer', numberValue: ans, allowNegative: true },
          hint: {
            de: `Gehe von ${a} um ${b} Schritte nach links (ins Minus).`,
            en: `Move ${b} steps left from ${a} into the negatives.`,
          },
          expectedSeconds: 12,
        };
      }
      if (intensity === 1) {
        const a = -randInt(5, 16);
        const b = -randInt(4, 14);
        return {
          prompt: { de: 'Achtung auf die doppelten Vorzeichen:', en: 'Watch the double negative:' },
          expression: `${a} − (${b}) = ?`,
          expected: { kind: 'integer', numberValue: a - b, allowNegative: true },
          hint: {
            de: `−(${b}) wird zu + ${Math.abs(b)}. Rechne also ${a} + ${Math.abs(b)}.`,
            en: `−(${b}) becomes + ${Math.abs(b)}, so compute ${a} + ${Math.abs(b)}.`,
          },
          expectedSeconds: 14,
        };
      }
      const a = -randInt(4, 9);
      const b = -randInt(3, 8);
      const c = randInt(-9, -2);
      return {
        prompt: { de: 'Multipliziere und addiere ganze Zahlen:', en: 'Multiply & add integers:' },
        expression: `(${a}) · (${b}) + (${c}) = ?`,
        expected: { kind: 'integer', numberValue: a * b + c, allowNegative: true },
        hint: {
          de: `Minus mal Minus ergibt Plus: (${a}) · (${b}) = ${a * b}. Dann ${c}.`,
          en: `Negative × Negative is Positive: (${a}) × (${b}) = ${a * b}, then add ${c}.`,
        },
        expectedSeconds: 16,
      };
    },
  },
  {
    id: 'g5-brackets',
    grade: 5,
    branch: 'logic',
    name: { de: 'Klammerbann', en: 'Law of Brackets' },
    topic: { de: 'Jgst. 5 · Punkt-vor-Strich & Klammern', en: 'Gr. 5 · Order of Operations' },
    teacherName: TEACHERS.morgana.name,
    teacherShop: TEACHERS.morgana.shop,
    basePower: 38,
    accentColor: '#b56cff',
    explanationCards: [
      {
        text: {
          de: 'In der Mathe-Magie gilt eine feste Reihenfolge: 1. Klammern zuerst · 2. Punkt (· und :) vor Strich (+ und −)!',
          en: 'Math magic follows a strict order: 1. Parentheses first · 2. Multiply/Divide before Add/Subtract!',
        },
      },
      {
        text: {
          de: 'Beispiel: 3 + 4 · 5 ist NICHT 7 · 5, sondern 3 + 20 = 23! Und bei (12 − 5) · 6 kommt die Klammer zuerst: 7 · 6 = 42.',
          en: 'Example: 3 + 4 × 5 is NOT 7 × 5 — it’s 3 + 20 = 23! And in (12 − 5) × 6, do brackets first: 7 × 6 = 42.',
        },
      },
    ],
    fairyCheckNote: {
      de: 'Lumia malt ein kleines Schild: „1. (Klammer) → 2. Punkt (· / :) → 3. Strich (+ / −)! Das rettet meine Prüfungsnote!“',
      en: 'Lumia draws a tiny reminder card: "1. (Brackets) → 2. Multiply/Divide → 3. Add/Subtract! Saved my test!"',
    },
    lumiaMistake: {
      wrongAttempt: {
        de: '„Warte! Ist 3 + 4 · 5 gleich 35, weil 3 + 4 = 7 und 7 · 5 = 35?“',
        en: '"Wait! Is 3 + 4 × 5 equal to 35, since 3 + 4 = 7 and 7 × 5 = 35?"',
      },
      expression: '3 + 4 · 5 = ?',
      expected: { kind: 'integer', numberValue: 23 },
      hint: { de: 'Punkt-vor-Strich! Erst 4 · 5 = 20, dann 3 + 20 = 23!', en: 'Multiply before Add! First 4 × 5 = 20, then 3 + 20 = 23!' },
    },
    generate(intensity: IntensityLevel): MathRiddle {
      if (intensity === -1) {
        const a = randInt(2, 9);
        const b = randInt(2, 6);
        const c = randInt(2, 6);
        return {
          prompt: { de: 'Denke an Punkt-vor-Strich:', en: 'Remember Multiply before Add:' },
          expression: `${a} + ${b} · ${c} = ?`,
          expected: { kind: 'integer', numberValue: a + b * c },
          hint: {
            de: `Rechne zuerst ${b} · ${c} = ${b * c}, dann ${a} + ${b * c}.`,
            en: `First multiply ${b} × ${c} = ${b * c}, then add ${a}.`,
          },
          expectedSeconds: 10,
        };
      }
      if (intensity === 0) {
        const a = randInt(9, 16);
        const b = randInt(3, 7);
        const c = randInt(3, 7);
        const d = randInt(2, 9);
        return {
          prompt: { de: 'Löse Schritt für Schritt:', en: 'Evaluate step by step:' },
          expression: `(${a} − ${b}) · ${c} − ${d} = ?`,
          expected: { kind: 'integer', numberValue: (a - b) * c - d },
          hint: {
            de: `Klammer zuerst: ${a} − ${b} = ${a - b}. Dann · ${c}, dann − ${d}.`,
            en: `Brackets first: ${a} − ${b} = ${a - b}. Then × ${c}, then − ${d}.`,
          },
          expectedSeconds: 15,
        };
      }
      // Distributivgesetz / clever factoring!
      const f = randInt(4, 9);
      const x = randInt(13, 37);
      const y = (intensity === 2 ? 100 : 50) - x;
      return {
        prompt: {
          de: 'Nutze das Distributivgesetz (Ausklammern macht’s blitzschnell!):',
          en: 'Use the distributive law (factoring makes it super fast!):',
        },
        expression: `${f} · ${x} + ${f} · ${y} = ?`,
        expected: { kind: 'integer', numberValue: f * (x + y) },
        hint: {
          de: `Klammere ${f} aus: ${f} · (${x} + ${y}) = ${f} · ${x + y}!`,
          en: `Factor out ${f}: ${f} × (${x} + ${y}) = ${f} × ${x + y}!`,
        },
        expectedSeconds: 16,
      };
    },
  },

  // ===================== GRADE 6 (Gymnasium Jgst. 6) =====================
  {
    id: 'g6-fractions',
    grade: 6,
    branch: 'fractions',
    name: { de: 'Trankmischung', en: 'Potion Blend' },
    topic: { de: 'Jgst. 6 · Brüche addieren & kürzen', en: 'Gr. 6 · Adding Fractions' },
    teacherName: TEACHERS.grimelda.name,
    teacherShop: TEACHERS.grimelda.shop,
    basePower: 52,
    accentColor: '#4fff9e',
    explanationCards: [
      {
        text: {
          de: 'Bei 1/3 + 1/4 sind die Bruchstücke verschieden groß — man darf die Zähler noch NICHT einfach addieren!',
          en: 'In 1/3 + 1/4, the potion slices are different sizes — we CANNOT just add the top numbers yet!',
        },
        diagram: { kind: 'fraction-bars', aNum: 1, aDen: 3, bNum: 1, bDen: 4 },
      },
      {
        text: {
          de: 'Wir machen beide gleichnamig (Hauptnenner 12): 1/3 = 4/12 und 1/4 = 3/12. Jetzt passen die Stücke: 4/12 + 3/12 = 7/12!',
          en: 'Give both a shared denominator (12): 1/3 = 4/12 and 1/4 = 3/12. Same slice size! Now 4/12 + 3/12 = 7/12!',
        },
        diagram: { kind: 'fraction-bars', aNum: 1, aDen: 3, bNum: 1, bDen: 4, commonDen: 12 },
      },
    ],
    fairyCheckNote: {
      de: 'Lumia rührt im Kessel: „Gleicher Nenner = gleiche Stückgröße! Erst dann die Zähler zusammenzählen — jetzt kapiere ich Brüche!“',
      en: 'Lumia stirs excitedly: "Same denominator = same slice size! Only then add the numerators — fractions finally click!"',
    },
    lumiaMistake: {
      wrongAttempt: {
        de: '„Oh nein! Ich habe bei 1/3 + 1/4 einfach oben und unten addiert und 2/7 rausbekommen! Was ist richtig?“',
        en: '"Oh no! For 1/3 + 1/4 I added tops and bottoms and got 2/7! What is it really?"',
      },
      expression: '1/3 + 1/4 = ?',
      expected: { kind: 'fraction', num: 7, den: 12 },
      hint: { de: 'Hauptnenner 12: 4/12 + 3/12 = 7/12!', en: 'Common denominator 12: 4/12 + 3/12 = 7/12!' },
    },
    generate(intensity: IntensityLevel): MathRiddle {
      if (intensity === -1) {
        const den = pickOne([5, 7, 8, 9]);
        const a = randInt(1, Math.floor(den / 2));
        const b = randInt(1, den - a - 1);
        const g = gcd(a + b, den);
        return {
          prompt: { de: 'Addiere die gleichnamigen Brüche:', en: 'Add the like fractions:' },
          expression: `${a}/${den} + ${b}/${den} = ?`,
          expected: { kind: 'fraction', num: (a + b) / g, den: den / g },
          hint: {
            de: `Der Nenner bleibt ${den}. Addiere oben: ${a} + ${b}.`,
            en: `Keep denominator ${den}, and add the tops: ${a} + ${b}.`,
          },
          diagram: { kind: 'fraction-bars', aNum: a, aDen: den, bNum: b, bDen: den, commonDen: den },
          expectedSeconds: 10,
        };
      }
      if (intensity === 0) {
        const pairs: [number, number, number, number][] = [
          [1, 2, 1, 4],
          [1, 3, 1, 6],
          [1, 3, 1, 4],
          [2, 5, 1, 2],
          [1, 4, 2, 3],
        ];
        const [aN, aD, bN, bD] = pickOne(pairs);
        const lcm = (aD * bD) / gcd(aD, bD);
        const resN = aN * (lcm / aD) + bN * (lcm / bD);
        const g = gcd(resN, lcm);
        return {
          prompt: { de: 'Mache gleichnamig und addiere:', en: 'Find a common denominator and add:' },
          expression: `${aN}/${aD} + ${bN}/${bD} = ?`,
          expected: { kind: 'fraction', num: resN / g, den: lcm / g },
          hint: {
            de: `Hauptnenner ist ${lcm}: ${aN}/${aD} = ${aN * (lcm / aD)}/${lcm} und ${bN}/${bD} = ${bN * (lcm / bD)}/${lcm}.`,
            en: `Common denominator is ${lcm}: ${aN * (lcm / aD)}/${lcm} + ${bN * (lcm / bD)}/${lcm}.`,
          },
          diagram: { kind: 'fraction-bars', aNum: aN, aDen: aD, bNum: bN, bDen: bD, commonDen: lcm },
          expectedSeconds: 18,
        };
      }
      // Charged / Overcharged: subtraction or fraction multiplication
      if (intensity === 1) {
        const pairs: [number, number, number, number][] = [
          [5, 6, 1, 4],
          [3, 4, 1, 6],
          [4, 5, 1, 2],
          [7, 8, 1, 3],
        ];
        const [aN, aD, bN, bD] = pickOne(pairs);
        const lcm = (aD * bD) / gcd(aD, bD);
        const resN = aN * (lcm / aD) - bN * (lcm / bD);
        const g = gcd(resN, lcm);
        return {
          prompt: { de: 'Subtrahiere die Brüche:', en: 'Subtract the fractions:' },
          expression: `${aN}/${aD} − ${bN}/${bD} = ?`,
          expected: { kind: 'fraction', num: resN / g, den: lcm / g },
          hint: {
            de: `Erweitere auf ${lcm}: ${aN * (lcm / aD)}/${lcm} − ${bN * (lcm / bD)}/${lcm}.`,
            en: `Convert to /${lcm}: ${aN * (lcm / aD)}/${lcm} − ${bN * (lcm / bD)}/${lcm}.`,
          },
          expectedSeconds: 20,
        };
      }
      // Fraction division (Kehrwert!)
      const pairs: [number, number, number, number][] = [
        [2, 3, 4, 9],
        [5, 6, 10, 9],
        [3, 4, 9, 8],
      ];
      const [aN, aD, bN, bD] = pickOne(pairs);
      const resN = aN * bD;
      const resD = aD * bN;
      const g = gcd(resN, resD);
      return {
        prompt: { de: 'Dividiere durch den Bruch (mit Kehrwert!):', en: 'Divide fractions (multiply by reciprocal!):' },
        expression: `${aN}/${aD} : ${bN}/${bD} = ?`,
        expected: { kind: 'fraction', num: resN / g, den: resD / g },
        hint: {
          de: `Multipliziere mit dem Kehrwert: ${aN}/${aD} · ${bD}/${bN} und kürze!`,
          en: `Multiply by the flipped fraction: ${aN}/${aD} × ${bD}/${bN}, then simplify!`,
        },
        expectedSeconds: 22,
      };
    },
  },
  {
    id: 'g6-percent',
    grade: 6,
    branch: 'fractions',
    name: { de: 'Mondprozent', en: 'Lunar Percent' },
    topic: { de: 'Jgst. 6 · Prozentrechnung', en: 'Gr. 6 · Percentages' },
    teacherName: TEACHERS.grimelda.name,
    teacherShop: TEACHERS.grimelda.shop,
    basePower: 56,
    accentColor: '#ff70a6',
    explanationCards: [
      {
        text: {
          de: '„Prozent“ (%) bedeutet wörtlich „von Hundert“! Also ist 10% genau 1/10 (durch 10 teilen) und 25% genau 1/4 (durch 4 teilen).',
          en: '"Percent" (%) literally means "out of 100"! So 10% is 1/10 (divide by 10) and 25% is 1/4 (divide by 4).',
        },
      },
      {
        text: {
          de: 'Beispiel: 20% von 85? Erst 10% von 85 = 8,5 — und 20% ist einfach das Doppelte: 17!',
          en: 'Example: 20% of 85? First find 10% of 85 = 8.5 — then double it for 20% = 17!',
        },
      },
    ],
    fairyCheckNote: {
      de: 'Lumia grinst: „Über 10% oder 1% als Baustein kriege ich jeden Prozentsatz im Kopf hin!“',
      en: 'Lumia grins: "Using 10% or 1% as building blocks lets me solve any percentage in my head!"',
    },
    generate(intensity: IntensityLevel): MathRiddle {
      if (intensity === -1) {
        const p = pickOne([50, 25, 10]);
        const base = p === 25 ? randInt(2, 12) * 4 : randInt(2, 12) * 10;
        return {
          prompt: { de: 'Berechne den Prozentwert:', en: 'Find the percentage:' },
          expression: `${p}% von ${base} = ?`,
          expected: { kind: 'decimal', numberValue: (p * base) / 100 },
          hint: {
            de:
              p === 50
                ? '50% ist genau die Hälfte!'
                : p === 25
                  ? '25% ist genau ein Viertel (durch 4 teilen).'
                  : '10% ist ein Zehntel (durch 10 teilen).',
            en:
              p === 50
                ? '50% is exactly half!'
                : p === 25
                  ? '25% is one quarter (divide by 4).'
                  : '10% is one tenth (divide by 10).',
          },
          expectedSeconds: 10,
        };
      }
      if (intensity === 0) {
        const p = pickOne([20, 30, 15, 75]);
        const base = pickOne([40, 60, 80, 120, 200]);
        return {
          prompt: { de: 'Berechne den Prozentwert:', en: 'Calculate the percentage value:' },
          expression: `${p}% von ${base} = ?`,
          expected: { kind: 'decimal', numberValue: (p * base) / 100 },
          hint: {
            de: `10% von ${base} sind ${base / 10}. Baue damit ${p}% zusammen!`,
            en: `10% of ${base} is ${base / 10}. Build ${p}% from that!`,
          },
          expectedSeconds: 15,
        };
      }
      // Charged / Overcharged: find percentage rate p%
      const pairs: [number, number][] =
        intensity === 2
          ? [
              [18, 75],
              [21, 60],
              [27, 90],
              [36, 80],
            ]
          : [
              [12, 40],
              [15, 60],
              [24, 80],
              [9, 30],
            ];
      const [part, whole] = pickOne(pairs);
      const pct = (part / whole) * 100;
      return {
        prompt: { de: 'Wie viel Prozent sind das?', en: 'What percentage is this?' },
        expression: `${part} von ${whole} = ? %`,
        expected: { kind: 'decimal', numberValue: pct, unit: '%' },
        hint: {
          de: `Kürze den Bruch ${part}/${whole} und erweitere auf Hundertstel!`,
          en: `Simplify the fraction ${part}/${whole} and convert to out of 100!`,
        },
        expectedSeconds: 18,
      };
    },
  },

  // ===================== GRADE 7 (Gymnasium Jgst. 7) =====================
  {
    id: 'g7-terms',
    grade: 7,
    branch: 'logic',
    name: { de: 'Siegel des X', en: 'Sigil of X' },
    topic: { de: 'Jgst. 7 · Terme mit Variablen', en: 'Gr. 7 · Simplifying Algebraic Terms' },
    teacherName: TEACHERS.morgana.name,
    teacherShop: TEACHERS.morgana.shop,
    basePower: 66,
    accentColor: '#c578ff',
    explanationCards: [
      {
        text: {
          de: 'Eine Variable wie x ist einfach ein Platzhalter (wie eine Zauberkiste). Gleichartige Terme darf man zusammenfassen: 4x − x = 3x!',
          en: 'A variable like x is just a mystery box. You can combine like terms: 4x − x = 3x!',
        },
      },
      {
        text: {
          de: 'Wichtig: x-Kisten und normale Zahlen bleiben getrennt! Beispiel: 4x + 3 − x + 5 = 3x + 8.',
          en: 'Important: keep x-terms and plain numbers separate! Example: 4x + 3 − x + 5 = 3x + 8.',
        },
      },
    ],
    fairyCheckNote: {
      de: 'Lumia nickt ernst: „Äpfel zu Äpfeln, x zu x, Zahlen zu Zahlen — niemals 3x + 8 zu 11x vermischen!“',
      en: 'Lumia nods wisely: "Combine x’s with x’s and plain numbers with plain numbers — never mix 3x + 8 into 11x!"',
    },
    generate(intensity: IntensityLevel): MathRiddle {
      if (intensity === -1) {
        const a = randInt(2, 6);
        const b = randInt(2, 6);
        return {
          prompt: { de: 'Fasse den Term zusammen:', en: 'Simplify the algebraic term:' },
          expression: `${a}x + ${b}x = ?`,
          expected: { kind: 'term', termExpr: `${a + b}x` },
          hint: {
            de: `Beide haben ein x: Addiere ${a} + ${b} vor dem x.`,
            en: `Both are x-terms: add ${a} + ${b} in front of x.`,
          },
          expectedSeconds: 10,
        };
      }
      if (intensity === 0) {
        const a = randInt(3, 8);
        const c = randInt(1, a - 1);
        const n1 = randInt(2, 7);
        const n2 = randInt(2, 8);
        return {
          prompt: { de: 'Fasse so weit wie möglich zusammen:', en: 'Combine like terms:' },
          expression: `${a}x + ${n1} − ${c}x + ${n2}`,
          expected: { kind: 'term', termExpr: `${a - c}x + ${n1 + n2}` },
          hint: {
            de: `Fasse erst ${a}x − ${c}x = ${a - c}x zusammen, dann ${n1} + ${n2} = ${n1 + n2}.`,
            en: `Combine ${a}x − ${c}x = ${a - c}x, and ${n1} + ${n2} = ${n1 + n2}.`,
          },
          expectedSeconds: 16,
        };
      }
      if (intensity === 1) {
        const k = randInt(2, 5);
        const a = randInt(2, 4);
        const b = randInt(2, 6);
        return {
          prompt: { de: 'Multipliziere die Klammer aus:', en: 'Expand the brackets:' },
          expression: `${k}(${a}x − ${b})`,
          expected: { kind: 'term', termExpr: `${k * a}x - ${k * b}` },
          hint: {
            de: `Multipliziere ${k} mit JEDEM Teil in der Klammer: ${k}·${a}x und ${k}·(−${b}).`,
            en: `Multiply ${k} by EVERY term inside: ${k}·${a}x and ${k}·(−${b}).`,
          },
          expectedSeconds: 18,
        };
      }
      const k1 = randInt(2, 4);
      const b1 = randInt(1, 5);
      const k2 = randInt(2, 4);
      const b2 = randInt(1, 4);
      return {
        prompt: { de: 'Ausmultiplizieren und zusammenfassen:', en: 'Expand and simplify:' },
        expression: `${k1}(x + ${b1}) + ${k2}(x − ${b2})`,
        expected: { kind: 'term', termExpr: `${k1 + k2}x + ${k1 * b1 - k2 * b2}` },
        hint: {
          de: `Erst ${k1}x + ${k1 * b1} und ${k2}x − ${k2 * b2}, dann gleichartige Terme zusammenfassen.`,
          en: `First expand to ${k1}x + ${k1 * b1} + ${k2}x − ${k2 * b2}, then combine like terms.`,
        },
        expectedSeconds: 24,
      };
    },
  },
  {
    id: 'g7-angles',
    grade: 7,
    branch: 'geometry',
    name: { de: 'Winkelprisma', en: 'Parallel Prism' },
    topic: { de: 'Jgst. 7 · Winkelsumme im Dreieck', en: 'Gr. 7 · Triangle Angle Sum' },
    teacherName: TEACHERS.rattles.name,
    teacherShop: TEACHERS.rattles.shop,
    basePower: 68,
    accentColor: '#72ffd0',
    explanationCards: [
      {
        text: {
          de: 'In JEDEM Dreieck der Welt ergeben alle drei Innenwinkel zusammen exakt 180° (genau eine gerade Linie!).',
          en: 'In EVERY triangle in the universe, all three interior angles add up to exactly 180° (a straight line!).',
        },
        diagram: { kind: 'angle-triangle', a: 50, b: 65, cLabel: 'γ = ?' },
      },
      {
        text: {
          de: 'Wenn α = 50° und β = 65° bekannt sind: Addiere 50° + 65° = 115°, dann ziehe von 180° ab → γ = 65°!',
          en: 'If α = 50° and β = 65°: add 50° + 65° = 115°, then subtract from 180° → γ = 65°!',
        },
        diagram: { kind: 'angle-triangle', a: 50, b: 65, cLabel: '65°' },
      },
    ],
    fairyCheckNote: {
      de: 'Lumia fliegt im Dreieck: „Egal ob spitz, stumpf oder schief — innen sind es IMMER 180°! Wunderschön!“',
      en: 'Lumia loops in a triangle: "No matter how pointy or wide — the three inside angles ALWAYS sum to 180°!"',
    },
    generate(intensity: IntensityLevel): MathRiddle {
      if (intensity === -1) {
        const a = randInt(4, 13) * 10;
        return {
          prompt: { de: 'Nebenwinkel auf einer Geraden (zusammen 180°):', en: 'Supplementary angle on a straight line (sum 180°):' },
          expression: `180° − ${a}° = ?`,
          expected: { kind: 'integer', numberValue: 180 - a, unit: '°' },
          hint: {
            de: `Ergänze ${a}° bis 180°.`,
            en: `How many degrees from ${a}° to 180°?`,
          },
          expectedSeconds: 9,
        };
      }
      const a = intensity === 2 ? randInt(28, 74) : randInt(3, 8) * 10;
      const b = intensity === 2 ? randInt(32, 78) : randInt(4, 8) * 10;
      const c = 180 - a - b;
      return {
        prompt: { de: 'Berechne den fehlenden Winkel γ im Dreieck:', en: 'Find the missing angle γ in the triangle:' },
        expression: `α = ${a}°,  β = ${b}°,  γ = ?`,
        expected: { kind: 'integer', numberValue: c, unit: '°' },
        hint: {
          de: `Alle drei Winkel ergeben 180°: 180° − (${a}° + ${b}°) = 180° − ${a + b}°.`,
          en: `All three sum to 180°: 180° − (${a}° + ${b}°) = 180° − ${a + b}°.`,
        },
        diagram: { kind: 'angle-triangle', a, b, cLabel: 'γ = ?' },
        expectedSeconds: 14,
      };
    },
  },
  {
    id: 'g7-equations',
    grade: 7,
    branch: 'logic',
    name: { de: 'Waage der Macht', en: 'Scales of Balance' },
    topic: { de: 'Jgst. 7 · Lineare Gleichungen', en: 'Gr. 7 · Linear Equations' },
    teacherName: TEACHERS.morgana.name,
    teacherShop: TEACHERS.morgana.shop,
    basePower: 76,
    accentColor: '#ff9f43',
    explanationCards: [
      {
        text: {
          de: 'Eine Gleichung ist wie eine magische Balkenwaage: Was du links tust, musst du auch rechts tun, damit sie im Gleichgewicht bleibt!',
          en: 'An equation is a magic balance scale: whatever you do to the left pan, you MUST do to the right pan!',
        },
        diagram: {
          kind: 'balance-scale',
          leftLabel: '3x − 5',
          rightLabel: '16',
          stepNote: { de: 'Auf beiden Seiten + 5 rechnen!', en: 'Add + 5 to BOTH sides!' },
        },
      },
      {
        text: {
          de: 'Bei 3x − 5 = 16: Erst + 5 auf beiden Seiten → 3x = 21. Dann durch 3 teilen → x = 7! Probe: 3·7 − 5 = 16 ✓',
          en: 'For 3x − 5 = 16: first + 5 on both sides → 3x = 21. Then divide by 3 → x = 7! Check: 3·7 − 5 = 16 ✓',
        },
        diagram: {
          kind: 'balance-scale',
          leftLabel: '3x',
          rightLabel: '21',
          stepNote: { de: 'Beide Seiten : 3 → x = 7', en: 'Divide both sides by 3 → x = 7' },
        },
      },
    ],
    fairyCheckNote: {
      de: 'Lumia jubelt: „Die Waage immer im Gleichgewicht halten — und am Ende kurz die Probe machen! Bereit für die Meisterprüfung!“',
      en: 'Lumia cheers: "Always keep the scale balanced — and plug x back in to double-check! I’m ready for my test!"',
    },
    lumiaMistake: {
      wrongAttempt: {
        de: '„Bei x − 5 = 20 habe ich 20 − 5 = 15 gerechnet… aber 15 − 5 ist ja nur 10! Was muss x sein?“',
        en: '"For x − 5 = 20 I tried 20 − 5 = 15… wait, 15 − 5 is only 10! What should x be?"',
      },
      expression: 'x − 5 = 20',
      expected: { kind: 'integer', numberValue: 25, prefix: 'x =' },
      hint: { de: 'Auf beiden Seiten + 5 rechnen: x = 20 + 5 = 25!', en: 'Add + 5 to BOTH sides: x = 20 + 5 = 25!' },
    },
    generate(intensity: IntensityLevel): MathRiddle {
      if (intensity === -1) {
        const x = randInt(3, 14);
        const b = randInt(4, 12);
        return {
          prompt: { de: 'Löse nach x auf:', en: 'Solve for x:' },
          expression: `x + ${b} = ${x + b}`,
          expected: { kind: 'integer', numberValue: x, prefix: 'x =', allowNegative: true },
          hint: {
            de: `Ziehe auf beiden Seiten ${b} ab.`,
            en: `Subtract ${b} from both sides.`,
          },
          diagram: { kind: 'balance-scale', leftLabel: `x + ${b}`, rightLabel: `${x + b}` },
          expectedSeconds: 10,
        };
      }
      if (intensity === 0) {
        const a = randInt(2, 6);
        const x = randInt(2, 9);
        const b = randInt(3, 11);
        const rhs = a * x - b;
        return {
          prompt: { de: 'Löse die Gleichung (Äquivalenzumformung):', en: 'Solve the linear equation:' },
          expression: `${a}x − ${b} = ${rhs}`,
          expected: { kind: 'integer', numberValue: x, prefix: 'x =', allowNegative: true },
          hint: {
            de: `Erst + ${b} auf beiden Seiten (${a}x = ${rhs + b}), dann durch ${a} teilen.`,
            en: `First add ${b} to both sides (${a}x = ${rhs + b}), then divide by ${a}.`,
          },
          diagram: { kind: 'balance-scale', leftLabel: `${a}x − ${b}`, rightLabel: `${rhs}` },
          expectedSeconds: 18,
        };
      }
      // Charged / Overcharged: x on both sides!
      const a = randInt(4, 8);
      const c = randInt(1, a - 2);
      const x = intensity === 2 ? randInt(-6, -1) : randInt(2, 8);
      const b = randInt(2, 9);
      const d = (a - c) * x - b;
      const rhsSign = d >= 0 ? `+ ${d}` : `− ${Math.abs(d)}`;
      return {
        prompt: { de: 'Bringe alle x auf eine Seite und löse:', en: 'Collect x on one side and solve:' },
        expression: `${a}x − ${b} = ${c}x ${rhsSign}`,
        expected: { kind: 'integer', numberValue: x, prefix: 'x =', allowNegative: true },
        hint: {
          de: `Erst − ${c}x auf beiden Seiten → ${a - c}x − ${b} = ${d}, dann + ${b} und : ${a - c}.`,
          en: `First subtract ${c}x from both sides → ${a - c}x − ${b} = ${d}, then + ${b} and ÷ ${a - c}.`,
        },
        diagram: { kind: 'balance-scale', leftLabel: `${a}x − ${b}`, rightLabel: `${c}x ${rhsSign}` },
        expectedSeconds: 24,
      };
    },
  },
];

export const CURRICULUM_SPELLS: readonly SpellDef[] = [
  ...CORE_SPELLS,
  ...EXTRA_CURRICULUM_SPELLS,
].sort((a, b) => a.grade - b.grade || a.basePower - b.basePower);
