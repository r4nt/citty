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
          de: 'Bei 37 + 25 rechnest du in sauberen Sprüngen: Erst die Zehner (37 + 20 = 57), dann die Einer über den Zehner (57 + 3 = 60, und noch + 2 = 62)!',
          en: 'For 37 + 25, make clean jumps: first the tens (37 + 20 = 57), then bridge the ones across 60 (57 + 3 = 60, plus 2 = 62)!',
        },
        example: {
          de: '37 + 25:  37 + 20 = 57   |   57 + 3 = 60,  60 + 2 = 62',
          en: '37 + 25:  37 + 20 = 57   |   57 + 3 = 60,  60 + 2 = 62',
        },
      },
      {
        text: {
          de: 'Bei Minus genauso: Für 63 − 28 erst die Zehner (63 − 20 = 43), dann die Einer über den Zehner zurück (43 − 3 = 40, und noch − 5 = 35)!',
          en: 'Same for subtraction: for 63 − 28, first the tens (63 − 20 = 43), then bridge the ones back across 40 (43 − 3 = 40, minus 5 = 35)!',
        },
        example: {
          de: '63 − 28:  63 − 20 = 43   |   43 − 3 = 40,  40 − 5 = 35',
          en: '63 − 28:  63 − 20 = 43   |   43 − 3 = 40,  40 − 5 = 35',
        },
      },
    ],
    fairyCheckNote: {
      de: 'Lumia nickt: „Erst Zehner, dann Einer — schon sind zweistellige Zahlen ganz leicht!“',
      en: 'Lumia nods: “Tens first, ones second — two-digit numbers become super easy!”',
    },
    generate(intensity: IntensityLevel) {
      const sub = intensity >= 1 && Math.random() < (intensity === 2 ? 0.55 : 0.45);
      if (sub) {
        let a: number;
        let b: number;
        if (intensity === 2) {
          // Harder +2: always bridges across a ten!
          const aTens = randInt(5, 9);
          const aOnes = randInt(1, 5);
          a = aTens * 10 + aOnes;
          const bTens = randInt(2, aTens - 2);
          const bOnes = randInt(aOnes + 1, 9);
          b = bTens * 10 + bOnes;
        } else {
          a = randInt(42, 85);
          b = randInt(12, Math.min(39, a - 12));
        }
        const tens = Math.floor(b / 10) * 10;
        const ones = b % 10;
        return {
          prompt: { de: 'Erst Zehner abziehen, dann Einer!', en: 'Subtract tens first, then ones!' },
          expression: `${a} − ${b} = ?`,
          expected: { kind: 'integer', numberValue: a - b },
          hint:
            ones === 0
              ? {
                  de: `${b} ist ein glatter Zehner: Ziehe einfach ${tens} ab!`,
                  en: `${b} is a round ten: just subtract ${tens}!`,
                }
              : {
                  de: `${a} − ${tens} = ${a - tens}, dann noch − ${ones}.`,
                  en: `${a} − ${tens} = ${a - tens}, then subtract ${ones}.`,
                },
          expectedSeconds: 13,
        };
      }
      let a: number;
      let b: number;
      if (intensity === -1) {
        a = randInt(12, 45);
        b = randInt(10, 30);
      } else if (intensity === 0) {
        a = randInt(23, 64);
        b = randInt(14, 99 - a);
      } else if (intensity === 1) {
        a = randInt(25, 62);
        b = randInt(15, 95 - a);
      } else {
        // Harder +2: always bridges across a ten while staying <= 99!
        const aTens = randInt(2, 5);
        const aOnes = randInt(5, 9);
        a = aTens * 10 + aOnes;
        const bTens = randInt(2, 8 - aTens);
        const bOnes = randInt(10 - aOnes, 9);
        b = bTens * 10 + bOnes;
      }
      const tens = Math.floor(b / 10) * 10;
      const ones = b % 10;
      return {
        prompt: { de: 'Rechne im Zahlenraum bis 100!', en: 'Add within 100!' },
        expression: `${a} + ${b} = ?`,
        expected: { kind: 'integer', numberValue: a + b },
        hint:
          ones === 0
            ? {
                de: `${b} ist ein glatter Zehner: Zähle einfach ${tens} dazu!`,
                en: `${b} is a round ten: just add ${tens}!`,
              }
            : {
                de: `${a} + ${tens} = ${a + tens}, dann noch + ${ones}.`,
                en: `${a} + ${tens} = ${a + tens}, then add ${ones}.`,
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
          de: 'Malnehmen ist schnelles Plusrechnen gleicher Gruppen! 3 · 4 heißt: 3 Reihen mit je 4 Kürbissen → 4 + 4 + 4 = 12. Das Ergebnis heißt Produkt!',
          en: 'Multiplication is fast adding of equal groups! 3 × 4 means 3 rows of 4 pumpkins → 4 + 4 + 4 = 12. The answer is called the product!',
        },
        example: {
          de: '3 · 4 = 4 + 4 + 4 = 12',
          en: '3 × 4 = 4 + 4 + 4 = 12',
        },
        diagram: { kind: 'array', rows: 3, cols: 4 },
      },
      {
        text: {
          de: 'Tausch-Zauber: 3 · 4 ist immer gleich wie 4 · 3! Und mit den Kernaufgaben (·2, ·5, ·10) knackst du jede Reihe: Für 7 · 4 rechnest du 5 · 4 + 2 · 4 = 20 + 8 = 28!',
          en: 'Swap magic: 3 × 4 is always the same as 4 × 3! Core facts (×2, ×5, ×10) unlock every table: for 7 × 4, compute 5 × 4 + 2 × 4 = 20 + 8 = 28!',
        },
        example: {
          de: '7 · 4 = 5 · 4 + 2 · 4 = 20 + 8 = 28',
          en: '7 × 4 = 5 × 4 + 2 × 4 = 20 + 8 = 28',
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
      expression: { de: '6 · 7 = ?', en: '6 × 7 = ?' },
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
        expression: { de: `${r} · ${c} = ?`, en: `${r} × ${c} = ?` },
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
          de: 'Dividieren heißt gerecht aufteilen! Geht es genau auf, bleibt kein Rest: 12 : 4 = 3 (weil 3 · 4 = 12). Die 4 heißt Teiler (Divisor), das Ergebnis 3 nennt man Quotient!',
          en: 'Division means sharing fairly! When it splits evenly, there is no remainder: 12 ÷ 4 = 3 (because 3 × 4 = 12). Here 4 is the divisor, and the answer 3 is the quotient!',
        },
        example: {
          de: '12 : 4 = 3   (genau aufgehend, kein Rest)',
          en: '12 ÷ 4 = 3   (exact division, no remainder)',
        },
        diagram: { kind: 'array', rows: 3, cols: 4 },
      },
      {
        text: {
          de: 'Bleibt etwas übrig? Zähle in der Reihe des Teilers bis zum größten passenden Vielfachen! Bei 14 : 4 passt 4, 8, 12 (16 ist zu groß!) → 3-mal, und 14 − 12 = 2 bleiben als Rest!',
          en: 'Not an exact fit? Find the largest multiple of the divisor that fits! For 14 ÷ 4, count 4, 8, 12 (16 is too big!) → 3 times, with 14 − 12 = 2 left as the remainder!',
        },
        example: {
          de: '14 : 4  →  4, 8, 12 (16 zu groß)  →  3 Rest 2',
          en: '14 ÷ 4  →  4, 8, 12 (16 too big)  →  3 R 2',
        },
      },
      {
        text: {
          de: 'Merke dir zwei Regeln: Der Rest ist immer kleiner als der Teiler (2 < 4)! Und mit der Mal-Probe prüfst du dein Ergebnis: 3 · 4 + 2 = 14.',
          en: 'Remember two rules: the remainder is always smaller than the divisor (2 < 4)! And check your quotient with multiplication: 3 × 4 + 2 = 14.',
        },
        example: {
          de: 'Rest 2 < Teiler 4   |   Probe: 3 · 4 + 2 = 14',
          en: 'Remainder 2 < Divisor 4   |   Check: 3 × 4 + 2 = 14',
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
          expression: { de: `${d * q} : ${d} = ?`, en: `${d * q} ÷ ${d} = ?` },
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
        expression: { de: `${dividend} : ${d} = ?`, en: `${dividend} ÷ ${d} = ?` },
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
    requires: ['g1-add-10'],
    name: { de: 'Mitternachts-Uhr', en: 'Midnight Clock' },
    topic: { de: 'Kl. 2 · Uhrzeit & Zeitspannen', en: 'Gr. 2 · Clock & Time Spans' },
    teacherName: TEACHERS.griselda.name,
    teacherShop: TEACHERS.griselda.shop,
    basePower: 9,
    accentColor: '#ffd25a',
    explanationCards: [
      {
        text: {
          de: 'Eine Stunde (kurz: h) hat genau 60 Minuten (min)! Also sind 1 h = 60 min, 2 h = 120 min und 3 h = 180 min. Eine halbe Stunde hat 30 min, eine Viertelstunde 15 min.',
          en: 'One hour (short: h) has exactly 60 minutes (min)! So 1 h = 60 min, 2 h = 120 min, and 3 h = 180 min. Half an hour is 30 min, and a quarter hour is 15 min.',
        },
        example: {
          de: '1 h = 60 min   |   2 h = 120 min   |   3 h = 180 min',
          en: '1 h = 60 min   |   2 h = 120 min   |   3 h = 180 min',
        },
      },
      {
        text: {
          de: 'Bleibt die Stunde gleich (z.B. 10:15 bis 10:35), ziehst du einfach ab: 35 − 15 = 20 min! Über die volle Stunde (14:40 bis 15:15) hüpfst du erst zu 15:00 (+20 min) und dann +15 min = 35 min!',
          en: 'In the same hour (like 10:15 to 10:35), just subtract: 35 − 15 = 20 min! Across a full hour (14:40 to 15:15), hop to 15:00 (+20 min), then +15 min = 35 min!',
        },
        example: {
          de: '10:15 → 10:35: 35 − 15 = 20 min   |   14:40 → 15:15: 20 + 15 = 35 min',
          en: '10:15 → 10:35: 35 − 15 = 20 min   |   14:40 → 15:15: 20 + 15 = 35 min',
        },
        diagram: { kind: 'clock-span', startH: 14, startM: 40, endH: 15, endM: 15 },
      },
      {
        text: {
          de: 'Bei längeren Zeitspannen über mehrere Stunden machst du 3 saubere Sprünge! Von 14:40 bis 16:30: Erst +20 min bis 15:00, dann +60 min bis 16:00, dann +30 min bis 16:30 → 20 + 60 + 30 = 110 min!',
          en: 'For multi-hour spans, make 3 clean hops! From 14:40 to 16:30: +20 min to 15:00, +60 min to 16:00, then +30 min to 16:30 → 20 + 60 + 30 = 110 min!',
        },
        example: {
          de: '14:40 → 15:00 (+20) → 16:00 (+60) → 16:30 (+30) = 110 min',
          en: '14:40 → 15:00 (+20) → 16:00 (+60) → 16:30 (+30) = 110 min',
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
          diagram: { kind: 'clock-span', startH: 12, startM: 0, hoursCount: hrs },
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
      const toNextHour = 60 - startM;
      const fullHoursBetween = Math.max(0, endH - startH - 1);
      let hint: { de: string; en: string };
      if (startH === endH) {
        hint = {
          de: `Beide Zeiten liegen in derselben Stunde: Rechne einfach ${endM} − ${startM} min!`,
          en: `Both times are in the same hour: just subtract ${endM} − ${startM} min!`,
        };
      } else if (fullHoursBetween > 0) {
        hint =
          endM === 0
            ? {
                de: `Erst +${toNextHour} min bis ${startH + 1}:00, dann +${fullHoursBetween * 60} min bis ${endH}:00!`,
                en: `First +${toNextHour} min to ${startH + 1}:00, then +${fullHoursBetween * 60} min to ${endH}:00!`,
              }
            : {
                de: `3 Sprünge: +${toNextHour} min bis ${startH + 1}:00, +${fullHoursBetween * 60} min bis ${endH}:00, dann +${endM} min!`,
                en: `3 hops: +${toNextHour} min to ${startH + 1}:00, +${fullHoursBetween * 60} min to ${endH}:00, then +${endM} min!`,
              };
      } else if (endM === 0) {
        hint = {
          de: `Von ${fmt(startH, startM)} bis ${endH}:00 fehlen genau 60 − ${startM} min!`,
          en: `From ${fmt(startH, startM)} to ${endH}:00 is simply 60 − ${startM} min!`,
        };
      } else {
        hint = {
          de: `Erst von ${fmt(startH, startM)} bis ${startH + 1}:00 sind es ${toNextHour} min, dann noch +${endM} min!`,
          en: `First from ${fmt(startH, startM)} to ${startH + 1}:00 is ${toNextHour} min, then +${endM} min!`,
        };
      }
      return {
        prompt: {
          de: 'Wie viele Minuten dauert der Zauber?',
          en: 'How many minutes does the spell last?',
        },
        expression: `${fmt(startH, startM)} → ${fmt(endH, endM)}`,
        expected: { kind: 'integer', numberValue: span, unit: 'min' },
        hint,
        diagram: { kind: 'clock-span', startH, startM, endH, endM },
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
        example: {
          de: '1 € = 100 ct   |   2 € = 200 ct   |   5 € = 500 ct',
          en: '1 € = 100 ct   |   2 € = 200 ct   |   5 € = 500 ct',
        },
      },
      {
        text: {
          de: 'Gemischte Beträge wandelst du in zwei Teilen um: 3 € 75 ct = 300 ct + 75 ct = 375 ct! Und beim Rückgeld zählst du einfach hoch: Kostet ein Trank 13 € und du gibst 20 €, ergänze 13 + 7 = 20 → 7 € Rückgeld!',
          en: 'Convert mixed amounts in two parts: 3 € 75 ct = 300 ct + 75 ct = 375 ct! For simple change, count up: if a potion costs 13 € and you pay 20 €, count 13 + 7 = 20 → 7 € change!',
        },
        example: {
          de: '3 € 75 ct = 300 ct + 75 ct = 375 ct   |   20 € − 13 € = 7 €',
          en: '3 € 75 ct = 300 ct + 75 ct = 375 ct   |   20 € − 13 € = 7 €',
        },
      },
      {
        text: {
          de: 'Rückgeld mit dreistelligen Cent-Beträgen klappt in 2 Sprüngen! Bei 500 ct − 175 ct hüpfst du erst +25 ct bis 200 ct, dann +300 ct bis 500 ct → zusammen 25 + 300 = 325 ct!',
          en: '3-digit cent change works in 2 clean jumps! For 500 ct − 175 ct, jump +25 ct to 200 ct, then +300 ct to 500 ct → 25 + 300 = 325 ct!',
        },
        example: {
          de: '500 ct − 175 ct:  +25 ct (→ 200 ct) + 300 ct (→ 500 ct) = 325 ct',
          en: '500 ct − 175 ct:  +25 ct (→ 200 ct) + 300 ct (→ 500 ct) = 325 ct',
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
    requires: ['g1-compare'],
    name: { de: 'Strichlisten-Rolle', en: 'Tally Scroll' },
    topic: { de: 'Kl. 2 · Strichlisten & Fünfer-Bündel', en: 'Gr. 2 · Tally Marks & Bundles of 5' },
    teacherName: TEACHERS.vander.name,
    teacherShop: TEACHERS.vander.shop,
    basePower: 7,
    accentColor: '#c578ff',
    explanationCards: [
      {
        text: {
          de: 'In einer Strichliste bündeln wir immer 5 Striche zu einem Päckchen: 4 Striche nebeneinander und der 5. Strich quer durch! So kannst du in blitzschnellen 5er-Sprüngen zählen.',
          en: 'In a tally list, every 5 marks form one neat bundle: 4 straight lines and the 5th line crossing through! That lets you skip-count by 5s super fast.',
        },
        example: {
          de: '3 Fünfer-Bündel + 2 Striche = 5, 10, 15 + 2 = 17',
          en: '3 bundles of 5 + 2 singles = 5, 10, 15 + 2 = 17',
        },
        diagram: { kind: 'tally-marks', count: 17 },
      },
      {
        text: {
          de: 'Wenn zu einer Strichliste noch neue Stimmen dazukommen, liest du erst die Bündel ab und addierst danach die neuen Stimmen einfach oben drauf!',
          en: 'When extra votes arrive on top of a tally chart, read the bundles first and then simply add the new votes!',
        },
        example: {
          de: '23 Stimmen + 6 neue Stimmen = 29',
          en: '23 votes + 6 new votes = 29',
        },
      },
    ],
    fairyCheckNote: {
      de: 'Lumia zählt 5er-Päckchen: „5, 10, 15, 20 ... Strichlisten sind blitzschnell zu lesen!“',
      en: 'Lumia counts bundles of 5: “5, 10, 15, 20 ... tally bundles are super fast to read!”',
    },
    generate(intensity: IntensityLevel) {
      if (intensity === -1) {
        const bundles = randInt(1, 3);
        const singles = randInt(1, 4);
        const total = bundles * 5 + singles;
        return {
          prompt: {
            de: 'Wie viele Stimmen zeigt die Strichliste?',
            en: 'How many votes are shown in this tally chart?',
          },
          expression: { de: 'Stimmen = ?', en: 'Votes = ?' },
          expected: { kind: 'integer', numberValue: total },
          hint: {
            de: `Jedes durchgestrichene Bündel zählt 5: Rechne ${bundles} · 5 + ${singles}.`,
            en: `Each crossed bundle equals 5: calculate ${bundles} × 5 + ${singles}.`,
          },
          diagram: { kind: 'tally-marks', count: total },
          expectedSeconds: 10,
        };
      }
      if (intensity === 0) {
        const bundles = randInt(3, 6);
        const singles = randInt(0, 4);
        const total = bundles * 5 + singles;
        return {
          prompt: {
            de: 'Zähle in 5er-Sprüngen: Wie viele Stimmen sind es?',
            en: 'Skip-count by 5s: how many votes are shown?',
          },
          expression: { de: 'Stimmen = ?', en: 'Votes = ?' },
          expected: { kind: 'integer', numberValue: total },
          hint: {
            de: `${bundles} Fünfer-Bündel = ${bundles * 5}${singles > 0 ? `, plus ${singles} einzelne Striche!` : '!'}`,
            en: `${bundles} bundles of 5 = ${bundles * 5}${singles > 0 ? `, plus ${singles} single marks!` : '!'}`,
          },
          diagram: { kind: 'tally-marks', count: total },
          expectedSeconds: 11,
        };
      }
      if (intensity === 1) {
        const bundles = randInt(5, 8);
        const singles = randInt(1, 4);
        const total = bundles * 5 + singles;
        return {
          prompt: {
            de: 'Große Strichliste! Wie viele Stimmen wurden gezählt?',
            en: 'Big tally chart! How many votes were counted?',
          },
          expression: { de: 'Stimmen = ?', en: 'Votes = ?' },
          expected: { kind: 'integer', numberValue: total },
          hint: {
            de: `${bundles} Fünfer-Bündel sind ${bundles * 5}, dann noch + ${singles}!`,
            en: `${bundles} bundles of 5 make ${bundles * 5}, then + ${singles}!`,
          },
          diagram: { kind: 'tally-marks', count: total },
          expectedSeconds: 12,
        };
      }
      // +2: Read tally chart + add newly arriving votes!
      const bundles = randInt(3, 6);
      const singles = randInt(1, 4);
      const base = bundles * 5 + singles;
      const extra = randInt(3, 9);
      return {
        prompt: {
          de: `Die Strichliste zeigt die bisherigen Stimmen — jetzt kommen noch ${extra} dazu! Wie viele sind es insgesamt?`,
          en: `The tally chart shows the current votes — now ${extra} more arrive! How many votes altogether?`,
        },
        expression: { de: `Strichliste + ${extra} = ?`, en: `Tally + ${extra} = ?` },
        expected: { kind: 'integer', numberValue: base + extra },
        hint: {
          de: `Erst die Strichliste lesen (${bundles} · 5 + ${singles} = ${base}), dann + ${extra}!`,
          en: `Read the tally first (${bundles} × 5 + ${singles} = ${base}), then add ${extra}!`,
        },
        diagram: { kind: 'tally-marks', count: base },
        expectedSeconds: 14,
      };
    },
  },
  {
    id: 'g2-marble-chance',
    grade: 2,
    branch: 'logic',
    lehrplanRef: 'M1/2 LB 4.2',
    requires: ['g2-dice-tally'],
    trains: ['g1-compare'],
    name: { de: 'Murmel-Orakel', en: 'Marble Oracle' },
    topic: { de: 'Kl. 2 · Zufall & Gewinnchancen vergleichen', en: 'Gr. 2 · Comparing Chances (<, =, >)' },
    teacherName: TEACHERS.vander.name,
    teacherShop: TEACHERS.vander.shop,
    basePower: 8,
    accentColor: '#c578ff',
    explanationCards: [
      {
        text: {
          de: 'Beim Zufall (wie Murmeln im Beutel) gilt: Von welcher Farbe MEHR Murmeln drin sind, die zieht man WAHRSCHEINLICHER! Vergleiche einfach die beiden Anzahlen mit <, = oder >.',
          en: 'For chance (like marbles in a bag): whichever color has MORE marbles is MORE LIKELY to be picked! Simply compare the two counts using <, =, or >.',
        },
        example: {
          de: 'Rot 7 > Blau 4   |   Rot 3 < Blau 6   |   Rot 5 = Blau 5',
          en: 'Red 7 > Blue 4   |   Red 3 < Blue 6   |   Red 5 = Blue 5',
        },
        diagram: { kind: 'marble-bag', red: 7, blue: 4 },
      },
      {
        text: {
          de: 'Beispiel: Bei 6 roten und 9 blauen Kugeln ist 6 < 9 — also ist die Chance für Rot kleiner (<) als für Blau! Bei gleich vielen (8 und 8) sind beide Chancen genau gleich (=).',
          en: 'Example: with 6 red and 9 blue marbles, 6 < 9 — so the chance of Red is smaller (<) than Blue! With equal counts (8 and 8), both chances are equal (=).',
        },
        example: {
          de: 'Chance(Rot 6) < Chance(Blau 9)   |   Chance(Rot 8) = Chance(Blau 8)',
          en: 'Chance(Red 6) < Chance(Blue 9)   |   Chance(Red 8) = Chance(Blue 8)',
        },
      },
    ],
    fairyCheckNote: {
      de: 'Lumia schüttelt den Beutel: „Mehr Murmeln einer Farbe heißt: höhere Gewinnchance!“',
      en: 'Lumia shakes the pouch: “More marbles of a color means a higher chance of picking it!”',
    },
    generate(intensity: IntensityLevel) {
      let red: number;
      let blue: number;
      if (intensity === -1) {
        red = randInt(2, 6);
        blue = Math.random() < 0.25 ? red : Math.max(1, red + pickOne([-3, -2, 2, 3]));
      } else if (intensity === 0) {
        red = randInt(2, 9);
        blue = Math.random() < 0.25 ? red : randInt(2, 9);
      } else if (intensity === 1) {
        red = randInt(9, 18);
        blue = Math.random() < 0.25 ? red : Math.max(6, red + pickOne([-4, -3, -2, -1, 1, 2, 3, 4]));
      } else {
        red = randInt(14, 28);
        blue = Math.random() < 0.25 ? red : Math.max(10, red + pickOne([-3, -2, -1, 1, 2, 3]));
      }
      const op = red < blue ? '<' : red > blue ? '>' : '=';
      return {
        prompt: {
          de: `Im Beutel sind ${red} rote und ${blue} blaue Kugeln. Vergleiche die Chance (Rot □ Blau)!`,
          en: `A bag has ${red} red and ${blue} blue marbles. Compare the chance (Red □ Blue)!`,
        },
        expression: {
          de: `Chance(Rot ${red})  □  Chance(Blau ${blue})`,
          en: `Chance(Red ${red})  □  Chance(Blue ${blue})`,
        },
        expected: { kind: 'compare', compareOp: op },
        hint: {
          de: 'Mehr Kugeln einer Farbe bedeutet größere Gewinnchance!',
          en: 'More marbles of a color means a greater chance!',
        },
        diagram: { kind: 'marble-bag', red, blue },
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
        example: {
          de: '5 · 3 Fliesen = 15 Quadrate',
          en: '5 × 3 tiles = 15 squares',
        },
        diagram: { kind: 'rectangle-area', width: 5, height: 3, unit: '□', ask: 'area' },
      },
      {
        text: {
          de: 'Wenn ein Raum eine ausgeschnittene Ecke hat, berechnest du erst das volle Rechteck und ziehst danach die fehlenden Fliesen ab!',
          en: 'If a room has a cutout corner, first count the full rectangle and then subtract the missing tiles!',
        },
        diagram: { kind: 'rectangle-area', width: 5, height: 4, unit: '□', ask: 'area', cutoutTiles: 2 },
      },
      {
        text: {
          de: 'Klammern bedeuten: „Rechne das zuerst!“ Bei (5 · 4) − 2 rechnest du erst das volle Rechteck (5 · 4 = 20) und ziehst dann 2 fehlende Fliesen ab → 20 − 2 = 18!',
          en: 'Parentheses mean “do this first!” For (5 × 4) − 2, first find the full rectangle (5 × 4 = 20), then subtract 2 missing tiles → 20 − 2 = 18!',
        },
        example: {
          de: '(5 · 4) − 2 = 20 − 2 = 18',
          en: '(5 × 4) − 2 = 20 − 2 = 18',
        },
      },
    ],
    fairyCheckNote: {
      de: 'Lumia zählt die Steinfliesen: „Reihen mal Spalten — viel schneller als einzeln zählen!“',
      en: 'Lumia counts floor tiles: “Rows times columns — way faster than counting one by one!”',
    },
    generate(intensity: IntensityLevel) {
      if (intensity >= 2) {
        const w2 = randInt(5, 8);
        const h2 = randInt(4, 7);
        const cut = randInt(1, Math.min(4, w2 - 1));
        return {
          prompt: {
            de: 'Rechteck mit ausgeschnittener Ecke — wie viele Einheits-Quadrate?',
            en: 'Rectangle with cutout corner — how many unit squares?',
          },
          expression: { de: `(${w2} · ${h2}) − ${cut} = ?`, en: `(${w2} × ${h2}) − ${cut} = ?` },
          expected: { kind: 'integer', numberValue: w2 * h2 - cut },
          hint: {
            de: `Volles Rechteck: ${w2} · ${h2} = ${w2 * h2}. Jetzt − ${cut}!`,
            en: `Full rectangle: ${w2} × ${h2} = ${w2 * h2}. Now subtract ${cut}!`,
          },
          diagram: { kind: 'rectangle-area', width: w2, height: h2, unit: '□', ask: 'area', cutoutTiles: cut },
          expectedSeconds: 13,
        };
      }
      const w = intensity === -1 ? randInt(2, 4) : intensity === 0 ? randInt(3, 5) : randInt(5, 8);
      const h = intensity === -1 ? randInt(2, 3) : intensity === 0 ? randInt(2, 4) : randInt(4, 6);
      return {
        prompt: {
          de: `Wie viele Einheits-Quadrate passen genau in das Rechteck (${w} · ${h})?`,
          en: `How many unit squares tile this ${w} × ${h} rectangle?`,
        },
        expression: { de: `${w} · ${h} Fliesen = ?`, en: `${w} × ${h} tiles = ?` },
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
