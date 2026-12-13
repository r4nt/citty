import type { IntensityLevel, SpellDef } from '../types';
import { pickOne, randInt, TEACHERS } from './helpers';

export const GRADE2_SPELLS: readonly SpellDef[] = [
  {
    id: 'g2-add-100',
    grade: 2,
    branch: 'arithmetic',
    lehrplanRef: 'M1/2 LB 1.2',
    requires: ['g1-bridge-10', 'g1-sub-10'],
    trains: ['g1-bridge-10', 'g1-sub-10'],
    name: { de: 'Hunderter-Schritt', en: 'Hundred-Step' },
    topic: { de: 'Kl. 2 · Plus & Minus bis 100', en: 'Gr. 2 · Add & Subtract within 100' },
    teacherName: TEACHERS.barnabas.name,
    teacherShop: TEACHERS.barnabas.shop,
    basePower: 7,
    accentColor: '#7eb6ff',
    explanationCards: [
      {
        text: {
          de: 'Bei 37 + 25 rechnest du in zwei sauberen Sprüngen: Erst die Zehner (+20 → 57), dann die Einer (+5 → 62)!',
          en: 'For 37 + 25, make two clean jumps: first the tens (+20 → 57), then the ones (+5 → 62)!',
        },
      },
      {
        text: {
          de: 'Bei Minus genauso: 63 − 28 → erst −20 (= 43), dann −8 (= 35)!',
          en: 'Same for subtraction: 63 − 28 → first −20 (= 43), then −8 (= 35)!',
        },
      },
    ],
    fairyCheckNote: {
      de: 'Lumia nickt: „Erst Zehner, dann Einer — schon sind zweistellige Zahlen ganz leicht!“',
      en: 'Lumia nods: “Tens first, ones second — two-digit numbers become super easy!”',
    },
    generate(intensity: IntensityLevel) {
      const sub = intensity >= 1 && Math.random() < 0.45;
      if (sub) {
        const a = randInt(42, 95);
        const b = randInt(12, a - 10);
        return {
          prompt: { de: 'Erst Zehner abziehen, dann Einer!', en: 'Subtract tens first, then ones!' },
          expression: `${a} − ${b} = ?`,
          expected: { kind: 'integer', numberValue: a - b },
          hint: {
            de: `${a} − ${Math.floor(b / 10) * 10} = ${a - Math.floor(b / 10) * 10}, dann noch − ${b % 10}.`,
            en: `${a} − ${Math.floor(b / 10) * 10} = ${a - Math.floor(b / 10) * 10}, then subtract ${b % 10}.`,
          },
          expectedSeconds: 13,
        };
      }
      const a = intensity === -1 ? randInt(12, 45) : randInt(23, 64);
      const b = intensity === -1 ? randInt(10, 30) : randInt(14, 99 - a);
      return {
        prompt: { de: 'Rechne im Zahlenraum bis 100!', en: 'Add within 100!' },
        expression: `${a} + ${b} = ?`,
        expected: { kind: 'integer', numberValue: a + b },
        hint: {
          de: `${a} + ${Math.floor(b / 10) * 10} = ${a + Math.floor(b / 10) * 10}, dann noch + ${b % 10}.`,
          en: `${a} + ${Math.floor(b / 10) * 10} = ${a + Math.floor(b / 10) * 10}, then add ${b % 10}.`,
        },
        expectedSeconds: 12,
      };
    },
  },
  {
    id: 'g2-mult',
    grade: 2,
    branch: 'arithmetic',
    lehrplanRef: 'M1/2 LB 1.2',
    requires: ['g1-bridge-10'],
    trains: ['g1-double-half'],
    name: { de: 'Kürbis-Reihen', en: 'Pumpkin Rows' },
    topic: { de: 'Kl. 2 · Das kleine Einmaleins (1×1)', en: 'Gr. 2 · Times Tables (Groups)' },
    teacherName: TEACHERS.griselda.name,
    teacherShop: TEACHERS.griselda.shop,
    basePower: 8,
    accentColor: '#ff9f43',
    explanationCards: [
      {
        text: {
          de: 'Malnehmen ist schnelles Plusrechnen gleicher Gruppen! 3 · 4 heißt: 3 Reihen mit je 4 Kürbissen → 4 + 4 + 4 = 12.',
          en: 'Multiplication is fast adding of equal groups! 3 × 4 means 3 rows of 4 pumpkins → 4 + 4 + 4 = 12.',
        },
        diagram: { kind: 'array', rows: 3, cols: 4 },
      },
      {
        text: {
          de: 'Tausch-Zauber: 3 · 4 ist immer gleich wie 4 · 3! Und mit den Kernaufgaben (·2, ·5, ·10) knackst du jede Reihe.',
          en: 'Swap magic: 3 × 4 is always the same as 4 × 3! Core facts (×2, ×5, ×10) help unlock every table.',
        },
        diagram: { kind: 'array', rows: 4, cols: 3 },
      },
    ],
    fairyCheckNote: {
      de: 'Lumia zählt die Reihen: „Aha! 4 · 6 ist dasselbe wie 6 · 4 — und 5 · 6 minus 6!“',
      en: 'Lumia counts rows: “Aha! 4 × 6 equals 6 × 4 — and also 5 × 6 minus 6!”',
    },
    lumiaMistake: {
      wrongAttempt: {
        de: 'Lumia flüstert: „6 · 7 ... ich weiß 5 · 7 = 35, also ist 6 · 7 gleich 35 + 6 = 41?“ Hilf ihr!',
        en: 'Lumia whispers: “6 × 7 ... I know 5 × 7 = 35, so 6 × 7 is 35 + 6 = 41?” Fix her step!',
      },
      expression: '6 · 7 = ?',
      expected: { kind: 'integer', numberValue: 42 },
      hint: {
        de: 'Du nimmst eine 7er-Reihe dazu, nicht 6! Also 35 + 7.',
        en: 'You add one more group of 7, not 6! So 35 + 7.',
      },
    },
    generate(intensity: IntensityLevel) {
      let r: number;
      let c: number;
      if (intensity === -1) {
        r = pickOne([2, 5, 10]);
        c = randInt(2, 6);
      } else if (intensity === 0) {
        r = randInt(2, 6);
        c = randInt(2, 8);
      } else if (intensity === 1) {
        r = randInt(4, 9);
        c = randInt(4, 9);
      } else {
        r = randInt(6, 12);
        c = randInt(6, 9);
      }
      return {
        prompt: { de: 'Berechne das Produkt!', en: 'Calculate the product!' },
        expression: `${r} · ${c} = ?`,
        expected: { kind: 'integer', numberValue: r * c },
        hint: {
          de: `Denke an ${r} Gruppen mit je ${c} — oder nutze Nachbaraufgaben (z.B. 5 · ${c}).`,
          en: `Think of ${r} equal groups of ${c} — or use a nearby anchor like 5 × ${c}.`,
        },
        diagram: r <= 6 && c <= 8 ? { kind: 'array', rows: r, cols: c } : undefined,
        expectedSeconds: 10,
      };
    },
  },
  {
    id: 'g2-div-rem',
    grade: 2,
    branch: 'arithmetic',
    lehrplanRef: 'M1/2 LB 1.2',
    requires: ['g2-mult'],
    trains: ['g2-mult'],
    name: { de: 'Gerechte Beute', en: 'Fair Share' },
    topic: { de: 'Kl. 2 · Teilen mit Rest', en: 'Gr. 2 · Division (with Remainder)' },
    teacherName: TEACHERS.vander.name,
    teacherShop: TEACHERS.vander.shop,
    basePower: 10,
    accentColor: '#56f5a8',
    explanationCards: [
      {
        text: {
          de: 'Dividieren heißt gerecht aufteilen! 14 Goldmünzen auf 4 Piraten: Jeder bekommt 3 Münzen (3 · 4 = 12).',
          en: 'Division means sharing fairly! 14 gold coins among 4 pirates: each gets 3 coins (3 × 4 = 12).',
        },
        diagram: { kind: 'array', rows: 3, cols: 4 },
      },
      {
        text: {
          de: 'Von 14 bleiben 14 − 12 = 2 Münzen übrig — das ist der Rest! Also: 14 : 4 = 3 Rest 2. Der Rest ist immer kleiner als der Teiler!',
          en: 'Out of 14, 14 − 12 = 2 coins are left over — that’s the remainder! So 14 ÷ 4 = 3 R 2. The remainder is always smaller than the divisor!',
        },
      },
    ],
    fairyCheckNote: {
      de: 'Lumia prüft: „3 · 4 + 2 = 14! Und der Rest 2 ist kleiner als 4. Alles klar!“',
      en: 'Lumia checks: “3 × 4 + 2 = 14! And remainder 2 is less than 4. Got it!”',
    },
    generate(intensity: IntensityLevel) {
      if (intensity === -1) {
        const d = pickOne([2, 3, 4, 5]);
        const q = randInt(2, 6);
        return {
          prompt: { de: 'Teile gerecht auf (ohne Rest)!', en: 'Share equally (no remainder)!' },
          expression: `${d * q} : ${d} = ?`,
          expected: { kind: 'integer', numberValue: q },
          hint: {
            de: `Welche Zahl mal ${d} ergibt ${d * q}?`,
            en: `Which number times ${d} makes ${d * q}?`,
          },
          expectedSeconds: 10,
        };
      }
      const d = intensity === 0 ? randInt(3, 5) : intensity === 1 ? randInt(4, 8) : randInt(6, 9);
      const q = randInt(2, intensity === 2 ? 9 : 7);
      const rem = randInt(1, d - 1);
      const dividend = d * q + rem;
      return {
        prompt: { de: 'Bestimme Ergebnis und Rest!', en: 'Find the quotient and remainder!' },
        expression: `${dividend} : ${d} = ?`,
        expected: { kind: 'remainder', quotient: q, remainder: rem },
        hint: {
          de: `Wie oft passt ${d} ganz in ${dividend}? ${q} · ${d} = ${q * d}, wie viel fehlt bis ${dividend}?`,
          en: `How many full times does ${d} fit into ${dividend}? ${q} × ${d} = ${q * d}, how much is left?`,
        },
        expectedSeconds: 14,
      };
    },
  },
  {
    id: 'g2-time',
    grade: 2,
    branch: 'measures',
    lehrplanRef: 'M1/2 LB 3.2',
    name: { de: 'Mitternachts-Uhr', en: 'Midnight Clock' },
    topic: { de: 'Kl. 2 · Uhrzeit & Zeitspannen', en: 'Gr. 2 · Clock & Time Spans' },
    teacherName: TEACHERS.griselda.name,
    teacherShop: TEACHERS.griselda.shop,
    basePower: 9,
    accentColor: '#ffd25a',
    explanationCards: [
      {
        text: {
          de: 'Eine Stunde hat genau 60 Minuten! Eine halbe Stunde sind 30 Minuten, eine Viertelstunde 15 Minuten.',
          en: 'One hour has exactly 60 minutes! Half an hour is 30 minutes, a quarter hour is 15 minutes.',
        },
      },
      {
        text: {
          de: 'Für Zeitspannen hüpfst du erst zur vollen Stunde: Von 14:40 bis 15:15 → erst +20 min (15:00), dann +15 min = 35 Minuten!',
          en: 'For time spans, hop to the full hour first: from 14:40 to 15:15 → +20 min (15:00), then +15 min = 35 minutes!',
        },
      },
    ],
    fairyCheckNote: {
      de: 'Lumia schaut auf die Turmuhr: „Erst bis zur nächsten vollen Stunde zählen — 60 Minuten sind 1 Stunde!“',
      en: 'Lumia checks the clocktower: “Count to the next full hour first — 60 minutes make 1 hour!”',
    },
    generate(intensity: IntensityLevel) {
      if (intensity === -1) {
        const hrs = randInt(1, 3);
        return {
          prompt: { de: 'Wie viele Minuten sind das?', en: 'How many minutes is that?' },
          expression: `${hrs} h = ? min`,
          expected: { kind: 'integer', numberValue: hrs * 60, unit: 'min' },
          hint: { de: '1 Stunde = 60 Minuten.', en: '1 hour = 60 minutes.' },
          expectedSeconds: 10,
        };
      }
      const startH = randInt(8, 17);
      const startM = pickOne([15, 20, 30, 40, 45]);
      const span =
        intensity === 0
          ? pickOne([20, 30, 45])
          : intensity === 1
            ? pickOne([35, 45, 50, 75])
            : pickOne([65, 85, 95, 110]);
      const endTotal = startH * 60 + startM + span;
      const endH = Math.floor(endTotal / 60);
      const endM = endTotal % 60;
      const fmt = (h: number, m: number) => `${h}:${String(m).padStart(2, '0')}`;
      return {
        prompt: {
          de: 'Wie viele Minuten dauert der Zauber?',
          en: 'How many minutes does the spell last?',
        },
        expression: `${fmt(startH, startM)} → ${fmt(endH, endM)}`,
        expected: { kind: 'integer', numberValue: span, unit: 'min' },
        hint: {
          de: `Erst von ${fmt(startH, startM)} bis ${startH + 1}:00 sind es ${60 - startM} min!`,
          en: `First from ${fmt(startH, startM)} to ${startH + 1}:00 is ${60 - startM} min!`,
        },
        expectedSeconds: 14,
      };
    },
  },
  {
    id: 'g2-money',
    grade: 2,
    branch: 'measures',
    lehrplanRef: 'M1/2 LB 3.3',
    lehrplanSecondaryRefs: ['M1/2 LB 1.3'],
    requires: ['g2-add-100'],
    trains: ['g1-bridge-10'],
    name: { de: 'Münz-Wechsel', en: 'Coin Exchange' },
    topic: { de: 'Kl. 2 · Rechnen mit Geld (€ & Cent)', en: 'Gr. 2 · Money & Change (€ & Cents)' },
    teacherName: TEACHERS.barnabas.name,
    teacherShop: TEACHERS.barnabas.shop,
    basePower: 8,
    accentColor: '#ffd25a',
    explanationCards: [
      {
        text: {
          de: '1 Euro (€) ist genau gleich viel wert wie 100 Cent (ct)! Zwei 50-Cent-Münzen ergeben also 1 €.',
          en: '1 Euro (€) equals exactly 100 Cents (ct)! So two 50-cent coins make 1 €.',
        },
      },
      {
        text: {
          de: 'Rückgeld-Trick: Wenn ein Zaubertrank 13 € kostet und du mit 20 € bezahlst, ergänze bis 20: 13 + 7 = 20 → 7 € Rückgeld!',
          en: 'Change trick: if a potion costs 13 € and you pay with 20 €, count up to 20: 13 + 7 = 20 → 7 € change!',
        },
      },
    ],
    fairyCheckNote: {
      de: 'Lumia klimpert mit Münzen: „100 Cent = 1 Euro — und beim Rückgeld zähle ich einfach hoch!“',
      en: 'Lumia jingles coins: “100 cents = 1 euro — and for change I just count up!”',
    },
    generate(intensity: IntensityLevel) {
      if (intensity === -1) {
        const a = randInt(2, 8);
        const b = randInt(2, 7);
        return {
          prompt: {
            de: `Ein Hut kostet ${a} €, eine Laterne ${b} €. Wie viel zusammen?`,
            en: `A hat costs ${a} € and a lantern costs ${b} €. Total cost?`,
          },
          expression: `${a} € + ${b} € = ?`,
          expected: { kind: 'integer', numberValue: a + b, unit: '€' },
          hint: { de: `Addiere ${a} + ${b}.`, en: `Add ${a} + ${b}.` },
          expectedSeconds: 10,
        };
      }
      if (intensity === 0) {
        const paid = pickOne([10, 20]);
        const price = randInt(3, paid - 2);
        return {
          prompt: {
            de: `Du zahlst ${paid} € für einen Trank (${price} €). Wie viel Rückgeld bekommst du?`,
            en: `You pay ${paid} € for a potion (${price} €). How much change do you get back?`,
          },
          expression: `${paid} € − ${price} € = ?`,
          expected: { kind: 'integer', numberValue: paid - price, unit: '€' },
          hint: {
            de: `Ergänze von ${price} bis ${paid}!`,
            en: `Count up from ${price} to ${paid}!`,
          },
          expectedSeconds: 11,
        };
      }
      if (intensity === 1) {
        const eur = randInt(1, 4);
        const ct = pickOne([20, 35, 50, 75]);
        return {
          prompt: { de: 'Wandle alles in Cent um!', en: 'Convert the whole amount into cents!' },
          expression: `${eur} € ${ct} ct = ? ct`,
          expected: { kind: 'integer', numberValue: eur * 100 + ct, unit: 'ct' },
          hint: {
            de: `${eur} € sind ${eur * 100} ct — plus ${ct} ct!`,
            en: `${eur} € is ${eur * 100} ct — plus ${ct} ct!`,
          },
          expectedSeconds: 12,
        };
      }
      const priceCt = pickOne([65, 125, 140, 175, 230]);
      const paidEur = priceCt < 100 ? 2 : 5;
      const changeCt = paidEur * 100 - priceCt;
      return {
        prompt: {
          de: `Du bezahlst mit ${paidEur} € (= ${paidEur * 100} ct) für etwas zu ${priceCt} ct. Rückgeld in Cent?`,
          en: `You pay ${paidEur} € (= ${paidEur * 100} ct) for an item costing ${priceCt} ct. Change in cents?`,
        },
        expression: `${paidEur * 100} ct − ${priceCt} ct = ?`,
        expected: { kind: 'integer', numberValue: changeCt, unit: 'ct' },
        hint: {
          de: `Ergänze von ${priceCt} erst zum nächsten Hunderter, dann bis ${paidEur * 100}!`,
          en: `Count up from ${priceCt} to the next hundred, then to ${paidEur * 100}!`,
        },
        expectedSeconds: 15,
      };
    },
  },
  {
    id: 'g2-dice-tally',
    grade: 2,
    branch: 'logic',
    lehrplanRef: 'M1/2 LB 4.1',
    lehrplanSecondaryRefs: ['M1/2 LB 4.2'],
    name: { de: 'Würfel-Orakel', en: 'Dice Oracle' },
    topic: { de: 'Kl. 2 · Strichlisten & Würfel-Zufall', en: 'Gr. 2 · Tally Lists & Dice Chances' },
    teacherName: TEACHERS.vander.name,
    teacherShop: TEACHERS.vander.shop,
    basePower: 7,
    accentColor: '#c578ff',
    explanationCards: [
      {
        text: {
          de: 'In einer Strichliste bündeln wir immer 5 Striche zu einem Päckchen (|||| mit Querstrich = 5). 3 Päckchen + 2 einzelne Striche sind 3 · 5 + 2 = 17!',
          en: 'In a tally list, we bundle every 5 marks into a neat group of 5. 3 bundles + 2 single marks = 3 × 5 + 2 = 17!',
        },
      },
      {
        text: {
          de: 'Beim Zufall (z.B. Murmeln im Beutel) gilt: Von welcher Farbe MEHR Murmeln drin sind, die zieht man WAHRSCHEINLICHER!',
          en: 'For chance (like marbles in a bag): whichever color has MORE marbles is MORE LIKELY to be picked!',
        },
      },
    ],
    fairyCheckNote: {
      de: 'Lumia zählt 5er-Päckchen: „5, 10, 15 ... Strichlisten sind blitzschnell zu lesen!“',
      en: 'Lumia counts bundles of 5: “5, 10, 15 ... tally bundles are super fast to read!”',
    },
    generate(intensity: IntensityLevel) {
      if (intensity <= 0) {
        const bundles = randInt(1, intensity === -1 ? 3 : 6);
        const singles = randInt(0, 4);
        const total = bundles * 5 + singles;
        const tallyStr =
          Array(bundles).fill('卌').join(' ') + (singles > 0 ? ' ' + '|'.repeat(singles) : '');
        return {
          prompt: {
            de: `Wie viele Stimmen zeigt die Strichliste (${bundles} Fünfer-Bündel + ${singles} einzelne)?`,
            en: `How many votes are in this tally (${bundles} bundles of 5 + ${singles} singles)?`,
          },
          expression: `${tallyStr}  →  ?`,
          expected: { kind: 'integer', numberValue: total },
          hint: {
            de: `Rechne ${bundles} · 5 + ${singles}.`,
            en: `Calculate ${bundles} × 5 + ${singles}.`,
          },
          expectedSeconds: 10,
        };
      }
      const red = randInt(2, 9);
      const blue = randInt(2, 9);
      const op = red < blue ? '<' : red > blue ? '>' : '=';
      return {
        prompt: {
          de: `Im Beutel sind ${red} rote und ${blue} blaue Kugeln. Vergleiche die Chance (Rot □ Blau)!`,
          en: `A bag has ${red} red and ${blue} blue marbles. Compare the chance (Red □ Blue)!`,
        },
        expression: `Chance(Rot ${red})  □  Chance(Blau ${blue})`,
        expected: { kind: 'compare', compareOp: op },
        hint: {
          de: 'Mehr Kugeln einer Farbe bedeutet größere Gewinnchance!',
          en: 'More marbles of a color means a greater chance!',
        },
        expectedSeconds: 10,
      };
    },
  },
  {
    id: 'g2-tiling-area',
    grade: 2,
    branch: 'geometry',
    lehrplanRef: 'M1/2 LB 2.5',
    requires: ['g1-shapes-patterns'],
    name: { de: 'Fliesen-Zähler', en: 'Tile Counter' },
    topic: { de: 'Kl. 2 · Flächen durch Auslegen zählen', en: 'Gr. 2 · Counting Tiled Area Squares' },
    teacherName: TEACHERS.silas.name,
    teacherShop: TEACHERS.silas.shop,
    basePower: 8,
    accentColor: '#62ffd0',
    explanationCards: [
      {
        text: {
          de: 'Wie groß ist ein Boden oder Teppich? Lege ihn mit gleich großen Einheits-Quadraten (Fliesen) aus und zähle sie! 3 Reihen mit je 5 Fliesen = 15 Quadrate.',
          en: 'How big is a floor or rug? Tile it with equal unit squares and count them! 3 rows of 5 tiles = 15 squares.',
        },
        diagram: { kind: 'rectangle-area', width: 5, height: 3, unit: '□', ask: 'area' },
      },
      {
        text: {
          de: 'Wenn ein Raum eine Ecke weniger hat, zählst du einfach das volle Rechteck und ziehst die fehlenden Fliesen ab!',
          en: 'If a room is missing a corner, count the full rectangle and subtract the missing tiles!',
        },
      },
    ],
    fairyCheckNote: {
      de: 'Lumia zählt die Steinfliesen: „Reihen mal Spalten — viel schneller als einzeln zählen!“',
      en: 'Lumia counts floor tiles: “Rows times columns — way faster than counting one by one!”',
    },
    generate(intensity: IntensityLevel) {
      const w = intensity === -1 ? randInt(2, 4) : randInt(3, intensity === 2 ? 7 : 6);
      const h = intensity === -1 ? randInt(2, 3) : randInt(2, intensity === 2 ? 6 : 5);
      if (intensity >= 2) {
        const cut = randInt(1, Math.min(4, w - 1));
        return {
          prompt: {
            de: `Ein Hof hat ${h} Reihen mit je ${w} Steinfliesen — aber ${cut} Fliesen fehlen für ein Blumenbeet! Wie viele Fliesen liegen?`,
            en: `A courtyard has ${h} rows of ${w} stone tiles — minus ${cut} tiles removed for a flower bed! How many tiles remain?`,
          },
          expression: `${h} · ${w} − ${cut} = ?`,
          expected: { kind: 'integer', numberValue: w * h - cut },
          hint: {
            de: `Volles Rechteck: ${h} · ${w} = ${h * w}. Jetzt − ${cut}!`,
            en: `Full rectangle: ${h} × ${w} = ${h * w}. Now subtract ${cut}!`,
          },
          expectedSeconds: 13,
          riddleStyle: 'word-problem',
        };
      }
      return {
        prompt: {
          de: `Wie viele Einheits-Quadrate passen genau in das Rechteck (${w} × ${h})?`,
          en: `How many unit squares tile this ${w} × ${h} rectangle?`,
        },
        expression: `${w} × ${h} Fliesen = ?`,
        expected: { kind: 'integer', numberValue: w * h },
        hint: {
          de: `${h} Reihen mit je ${w} Quadraten!`,
          en: `${h} rows with ${w} squares each!`,
        },
        diagram: { kind: 'rectangle-area', width: w, height: h, unit: '□', ask: 'area' },
        expectedSeconds: 10,
      };
    },
  },
];
