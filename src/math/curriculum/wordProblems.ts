import type { IntensityLevel, MathRiddle, SpellDef } from '../types';
import { gcd, pickOne, randInt } from './helpers';

type WordGen = (intensity: IntensityLevel) => MathRiddle;

/**
 * Realistic Bavarian Probe (Grundschule) & Schulaufgabe (Gymnasium) text puzzles (Sachaufgaben)
 * spanning Grades 1–7, testing reading comprehension, modeling & multi-step reasoning!
 */
const WORD_PROBLEM_GENERATORS: Readonly<Record<string, WordGen>> = {
  // ===== GRADE 1 =====
  'g1-add-10': () => {
    const a = randInt(2, 6);
    const b = randInt(1, 10 - a);
    return {
      riddleStyle: 'word-problem',
      prompt: {
        de: `Im Garten leuchten ${a} gelbe Laternen. Ollie hängt noch ${b} grüne Laternen dazu. Wie viele Laternen leuchten jetzt zusammen?`,
        en: `There are ${a} yellow lanterns glowing in the garden. Ollie hangs ${b} more green lanterns. How many lanterns glow altogether?`,
      },
      expression: '',
      expected: { kind: 'integer', numberValue: a + b },
      hint: { de: `Zähle ab ${a} einfach ${b} Schritte weiter.`, en: `Start at ${a} and count ${b} steps forward.` },
      expectedSeconds: 12,
    };
  },
  'g1-sub-10': () => {
    const start = randInt(6, 10);
    const gone = randInt(2, start - 1);
    return {
      riddleStyle: 'word-problem',
      prompt: {
        de: `Auf dem Dach sitzen ${start} Eulen. Plötzlich fliegen ${gone} Eulen in den Wald. Wie viele Eulen sitzen noch auf dem Dach?`,
        en: `${start} owls sit on the roof. Suddenly ${gone} owls fly into the woods. How many owls are still on the roof?`,
      },
      expression: '',
      expected: { kind: 'integer', numberValue: start - gone },
      hint: { de: `Wegfliegen heißt Minus: ${start} − ${gone}.`, en: `Flying away means subtract: ${start} − ${gone}.` },
      expectedSeconds: 12,
    };
  },
  'g1-bridge-10': () => {
    const a = randInt(7, 9);
    const b = randInt(11 - a, 8);
    return {
      riddleStyle: 'word-problem',
      prompt: {
        de: `Im Zauberbus sitzen ${a} kleine Katzen. An der Haltestelle steigen ${b} neue Katzen ein. Wie viele Katzen fahren jetzt mit?`,
        en: `${a} kittens ride the magic bus. At the stop, ${b} more kittens climb aboard. How many kittens are on the bus now?`,
      },
      expression: '',
      expected: { kind: 'integer', numberValue: a + b },
      hint: { de: `Mach erst die 10 voll (${a} + ${10 - a} = 10), dann den Rest dazu!`, en: `Fill to 10 first (${a} + ${10 - a} = 10), then add the rest!` },
      expectedSeconds: 14,
    };
  },

  // ===== GRADE 2 =====
  'g2-tiling-area': (intensity) => {
    const w = intensity <= 0 ? randInt(3, 5) : randInt(4, 7);
    const h = intensity <= 0 ? randInt(2, 4) : randInt(3, 6);
    const cut = randInt(1, Math.min(4, w - 1));
    return {
      riddleStyle: 'word-problem',
      prompt: {
        de: `Ein Burghof hat ${h} Reihen mit je ${w} Steinfliesen — aber ${cut} Fliesen fehlen für ein Blumenbeet! Wie viele Fliesen liegen noch im Hof?`,
        en: `A courtyard has ${h} rows of ${w} stone tiles — minus ${cut} tiles removed for a flower bed! How many stone tiles remain?`,
      },
      expression: '',
      expected: { kind: 'integer', numberValue: w * h - cut },
      hint: {
        de: `Volles Rechteck: ${h} · ${w} = ${h * w}. Jetzt − ${cut}!`,
        en: `Full rectangle: ${h} × ${w} = ${h * w}. Now subtract ${cut}!`,
      },
      expectedSeconds: 15,
    };
  },
  'g2-add-100': () => {
    const start = randInt(24, 52);
    const off = randInt(6, 15);
    const on = randInt(5, 18);
    const ans = start - off + on;
    return {
      riddleStyle: 'word-problem',
      prompt: {
        de: `In der Straßenbahn sitzen ${start} Fahrgäste. Am Marktplatz steigen ${off} aus und ${on} neue Fahrgäste ein. Wie viele sitzen jetzt in der Bahn?`,
        en: `A tram carries ${start} passengers. At Market Square, ${off} get off and ${on} new passengers board. How many passengers are on the tram now?`,
      },
      expression: '',
      expected: { kind: 'integer', numberValue: ans },
      hint: { de: `Erst ${start} − ${off} = ${start - off}, dann + ${on}!`, en: `First ${start} − ${off} = ${start - off}, then + ${on}!` },
      expectedSeconds: 18,
    };
  },
  'g2-mult': () => {
    const packs = randInt(3, 8);
    const perPack = randInt(3, 7);
    return {
      riddleStyle: 'word-problem',
      prompt: {
        de: `Für das Laternenfest kauft Pip ${packs} Schachteln mit je ${perPack} Sternenkerzen. Wie viele Kerzen hat Pip insgesamt?`,
        en: `For the Lantern Festival, Pip buys ${packs} boxes with ${perPack} star candles each. How many candles does Pip have in total?`,
      },
      expression: '',
      expected: { kind: 'integer', numberValue: packs * perPack },
      hint: { de: `${packs} gleich große Schachteln → ${packs} · ${perPack}!`, en: `${packs} equal boxes → ${packs} × ${perPack}!` },
      expectedSeconds: 14,
    };
  },
  'g2-div-rem': () => {
    const kids = randInt(3, 6);
    const each = randInt(3, 7);
    const rem = randInt(1, kids - 1);
    const total = kids * each + rem;
    return {
      riddleStyle: 'word-problem',
      prompt: {
        de: `Barnabas verteilt ${total} Kekse gerecht an ${kids} Katzen. Wie viele Kekse bekommt jede Katze, und wie viele bleiben übrig?`,
        en: `Barnabas shares ${total} cookies equally among ${kids} kittens. How many does each kitten get, and how many are left over?`,
      },
      expression: '',
      expected: { kind: 'remainder', quotient: each, remainder: rem },
      hint: { de: `${each} · ${kids} = ${each * kids}. Wie viele fehlen bis ${total}?`, en: `${each} × ${kids} = ${each * kids}. How many left to ${total}?` },
      expectedSeconds: 17,
    };
  },
  'g2-money': () => {
    const c1 = randInt(3, 9);
    const c2 = randInt(2, 8);
    const paid = 20;
    const change = paid - (c1 + c2);
    return {
      riddleStyle: 'word-problem',
      prompt: {
        de: `Klassenarbeit-Aufgabe: Du kaufst ein Buch für ${c1} € und einen Zauberstift für ${c2} €. Du bezahlst mit einem 20-€-Schein. Wie viel Rückgeld bekommst du?`,
        en: `Exam Word Problem: You buy a book for ${c1} € and a magic pen for ${c2} €. You pay with a 20 € bill. How much change do you receive?`,
      },
      expression: '',
      expected: { kind: 'integer', numberValue: change, unit: '€' },
      hint: { de: `Erst zusammenzählen: ${c1} + ${c2} = ${c1 + c2} €. Dann von 20 € abziehen!`, en: `First add the cost: ${c1} + ${c2} = ${c1 + c2} €. Then subtract from 20 €!` },
      expectedSeconds: 16,
    };
  },

  // ===== GRADE 3 =====
  'g3-balance-intro': (intensity) => {
    const x = intensity <= 0 ? randInt(4, 12) : randInt(5, 16);
    const b = randInt(3, 9);
    const total = x + b;
    return {
      riddleStyle: 'word-problem',
      prompt: {
        de: `Geheimzahl-Rätsel: In einer Schatzkiste liegen x Goldmünzen. Ollie legt ${b} weitere Münzen hinein — jetzt sind es zusammen ${total} Münzen! Wie viele waren am Anfang drin?`,
        en: `Mystery Riddle: A treasure chest holds x gold coins. Ollie drops in ${b} more coins — now there are ${total} coins in total! How many were inside at first?`,
      },
      expression: '',
      expected: { kind: 'integer', numberValue: x },
      hint: {
        de: `Rechne rückwärts: ${total} − ${b} = ?`,
        en: `Work backwards: ${total} − ${b} = ?`,
      },
      expectedSeconds: 15,
    };
  },
  'g3-units': () => {
    const bags = randInt(3, 5);
    const bagG = 250;
    const extraG = pickOne([250, 500, 750]);
    const totalG = bags * bagG + extraG;
    return {
      riddleStyle: 'word-problem',
      prompt: {
        de: `Bäcker-Sachaufgabe: Im Korb liegen ${bags} Päckchen Mehl zu je ${bagG} g und noch ${extraG} g Zucker. Wie viele Gramm (g) wiegt der Inhalt zusammen?`,
        en: `Bakery Word Problem: A basket holds ${bags} packs of flour at ${bagG} g each plus ${extraG} g of sugar. How many grams (g) altogether?`,
      },
      expression: '',
      expected: { kind: 'integer', numberValue: totalG, unit: 'g' },
      hint: { de: `${bags} · 250 g = ${bags * bagG} g, dann + ${extraG} g!`, en: `${bags} × 250 g = ${bags * bagG} g, then + ${extraG} g!` },
      expectedSeconds: 18,
    };
  },
  'g3-written-sub': () => {
    const total = randInt(450, 820);
    const day1 = randInt(125, 240);
    const day2 = randInt(110, 195);
    return {
      riddleStyle: 'word-problem',
      prompt: {
        de: `Die Schulbücherei hat ${total} Bücher. Am Montag werden ${day1} ausgeliehen, am Dienstag ${day2}. Wie viele Bücher stehen noch im Regal?`,
        en: `The school library has ${total} books. ${day1} are borrowed Monday and ${day2} on Tuesday. How many books remain on the shelves?`,
      },
      expression: '',
      expected: { kind: 'integer', numberValue: total - day1 - day2 },
      hint: { de: `Addiere erst die ausgeliehenen Bücher (${day1 + day2}), dann von ${total} abziehen!`, en: `First add borrowed books (${day1 + day2}), then subtract from ${total}!` },
      expectedSeconds: 22,
    };
  },

  // ===== GRADE 4 =====
  'g4-charts-chance': () => {
    const mon = randInt(14, 28);
    const tue = randInt(16, 34);
    const wed = randInt(12, 26);
    return {
      riddleStyle: 'word-problem',
      prompt: {
        de: `Laternentabelle: Am Montag zündet Ollie ${mon} Laternen an, am Dienstag ${tue} und am Mittwoch ${wed}. Wie viele Laternen leuchteten an allen drei Tagen zusammen?`,
        en: `Lantern Log: Ollie lights ${mon} lanterns on Monday, ${tue} on Tuesday, and ${wed} on Wednesday. How many lanterns did Ollie light over all three days?`,
      },
      expression: '',
      expected: { kind: 'integer', numberValue: mon + tue + wed },
      hint: {
        de: `Addiere erst ${mon} + ${tue} = ${mon + tue}, dann + ${wed}!`,
        en: `Add ${mon} + ${tue} = ${mon + tue} first, then + ${wed}!`,
      },
      expectedSeconds: 18,
    };
  },
  'g4-area-perim': () => {
    // Classic Bavarian 4th-grade Probe: garden fence with a gate!
    const w = randInt(8, 15);
    const h = randInt(5, 11);
    const gate = pickOne([2, 3]);
    const fence = 2 * (w + h) - gate;
    return {
      riddleStyle: 'word-problem',
      prompt: {
        de: `Typische 4.-Klasse-Probe: Ein rechteckiger Garten ist ${w} m lang und ${h} m breit. Er bekommt rundherum einen Zaun — aber für das Gartentor bleiben ${gate} m frei! Wie viele Meter Zaun braucht man?`,
        en: `Classic Grade 4 Exam: A rectangular garden is ${w} m long and ${h} m wide. A fence goes all around it, leaving a ${gate} m opening for a gate! How many meters of fence are needed?`,
      },
      expression: '',
      expected: { kind: 'integer', numberValue: fence, unit: 'm' },
      hint: { de: `Erst voller Umfang: 2 · (${w} + ${h}) = ${2 * (w + h)} m. Dann ${gate} m fürs Tor abziehen!`, en: `Full perimeter first: 2 × (${w} + ${h}) = ${2 * (w + h)} m. Then subtract ${gate} m for the gate!` },
      expectedSeconds: 20,
    };
  },
  'g4-written-mult': () => {
    const classes = randInt(12, 22);
    const ticket = randInt(11, 18);
    return {
      riddleStyle: 'word-problem',
      prompt: {
        de: `Ausflug-Sachaufgabe: ${classes} Kinder fahren in den Tierpark. Jedes Kind bezahlt ${ticket} € für Bus und Eintritt. Wie viel Euro sammelt die Lehrerin insgesamt ein?`,
        en: `Field-Trip Word Problem: ${classes} students visit the zoo. Each ticket + bus costs ${ticket} €. How many euros does the teacher collect in total?`,
      },
      expression: '',
      expected: {
        kind: 'written-mult',
        writtenMultSpec: { a: classes, b: ticket, product: classes * ticket },
        unit: '€',
      },
      hint: { de: `Spalte ${ticket} = 10 + ${ticket - 10}: ${classes * 10} + ${classes * (ticket - 10)}!`, en: `Split ${ticket} = 10 + ${ticket - 10}: ${classes * 10} + ${classes * (ticket - 10)}!` },
      expectedSeconds: 22,
    };
  },
  'g4-big-div': () => {
    const perRow = randInt(4, 8);
    const rows = randInt(18, 42);
    const seats = perRow * rows;
    return {
      riddleStyle: 'word-problem',
      prompt: {
        de: `Im Zaubertheater stehen genau ${seats} Stühle in gleich langen Reihen mit je ${perRow} Stühlen. Wie viele Reihen gibt es?`,
        en: `A magic theater has ${seats} chairs arranged in equal rows of ${perRow} chairs each. How many rows are there?`,
      },
      expression: '',
      expected: {
        kind: 'written-div',
        writtenDivSpec: { dividend: seats, divisor: perRow, quotient: rows },
      },
      hint: { de: `Teile ${seats} schrittweise durch ${perRow}!`, en: `Divide ${seats} by ${perRow} chunk by chunk!` },
      expectedSeconds: 20,
    };
  },

  // ===== GRADE 5 =====
  'g5-written-div-multi': () => {
    const perBox = pickOne([12, 14, 15, 16, 18, 24]);
    const boxes = randInt(12, 26);
    const total = perBox * boxes;
    return {
      riddleStyle: 'word-problem',
      prompt: {
        de: `Lager-Aufgabe: In der Schmiede liegen ${total} Zaubersteine. Immer ${perBox} Steine passen in eine Kiste. Wie viele volle Kisten werden gebraucht?`,
        en: `Workshop Word Problem: The forge has ${total} magic stones. Exactly ${perBox} stones fit in each crate. How many crates are needed?`,
      },
      expression: '',
      expected: {
        kind: 'written-div',
        writtenDivSpec: { dividend: total, divisor: perBox, quotient: boxes },
      },
      hint: {
        de: `Teile ${total} schriftlich durch ${perBox}!`,
        en: `Divide ${total} by ${perBox} using long division!`,
      },
      expectedSeconds: 36,
    };
  },
  'g5-angles-circles': () => {
    const hours = pickOne([2, 3, 4, 5, 6, 7]);
    return {
      riddleStyle: 'word-problem',
      prompt: {
        de: `Turmuhr-Rätsel: Das Ziffernblatt einer Uhr teilt den Vollkreis (360°) in 12 gleich große Stunden. Welchen Winkel überstreicht der Stundenzeiger in ${hours} Stunden?`,
        en: `Clock-Tower Puzzle: A clock face splits a full 360° circle into 12 equal hours. How many degrees does the hour hand sweep in ${hours} hours?`,
      },
      expression: '',
      expected: { kind: 'integer', numberValue: hours * 30, unit: '°' },
      hint: {
        de: `1 Stunde = 360° : 12 = 30°. Rechne dann ${hours} · 30°!`,
        en: `1 hour = 360° ÷ 12 = 30°. Then multiply ${hours} × 30°!`,
      },
      expectedSeconds: 16,
    };
  },
  'g5-integers': () => {
    const start = -randInt(3, 9);
    const drop = randInt(3, 7);
    const rise = randInt(6, 14);
    const ans = start - drop + rise;
    return {
      riddleStyle: 'word-problem',
      prompt: {
        de: `Wetter-Aufgabe: Abends zeigt das Thermometer ${start} °C. In der Nacht fällt die Temperatur um ${drop} °C, und mittags steigt sie um ${rise} °C. Wie warm ist es mittags?`,
        en: `Weather Problem: In the evening the thermometer reads ${start} °C. Overnight it drops by ${drop} °C, then rises by ${rise} °C by noon. What is the noon temperature?`,
      },
      expression: '',
      expected: { kind: 'integer', numberValue: ans, unit: '°C', allowNegative: true },
      hint: { de: `Nachts: ${start} − ${drop} = ${start - drop} °C. Dann + ${rise} °C nach rechts!`, en: `Overnight: ${start} − ${drop} = ${start - drop} °C. Then + ${rise} °C right!` },
      expectedSeconds: 18,
    };
  },
  'g5-dreisatz': () => {
    const baseServ = pickOne([3, 4, 5]);
    const perServ = pickOne([40, 50, 60, 80]);
    const targetServ = pickOne([6, 7, 8, 9].filter((n) => n !== baseServ));
    return {
      riddleStyle: 'word-problem',
      prompt: {
        de: `Rezept-Dreisatz: Für ${baseServ} Pfannkuchen braucht man ${baseServ * perServ} g Mehl. Wie viel Gramm Mehl braucht man für ${targetServ} Pfannkuchen?`,
        en: `Recipe Proportion: ${baseServ} pancakes require ${baseServ * perServ} g of flour. How many grams of flour are needed for ${targetServ} pancakes?`,
      },
      expression: '',
      expected: { kind: 'integer', numberValue: targetServ * perServ, unit: 'g' },
      hint: { de: `Erst für 1 Pfannkuchen (${perServ} g), dann mal ${targetServ}!`, en: `First find 1 pancake (${perServ} g), then multiply by ${targetServ}!` },
      expectedSeconds: 18,
    };
  },
  'g5-area-units': () => {
    const wM = randInt(2, 5);
    const hM = randInt(2, 4);
    const areaDm2 = wM * hM * 100;
    return {
      riddleStyle: 'word-problem',
      prompt: {
        de: `Schulaufgabe: Ein rechteckiger Flur ist ${wM} m lang und ${hM} m breit. Er soll mit quadratischen Fliesen von je 1 dm² Fläche belegt werden. Wie viele Fliesen braucht man?`,
        en: `Exam Problem: A hallway is ${wM} m long and ${hM} m wide. It will be tiled with square tiles of area 1 dm² each. How many tiles are needed?`,
      },
      expression: '',
      expected: { kind: 'integer', numberValue: areaDm2, unit: 'dm²' },
      hint: { de: `Fläche = ${wM * hM} m². Da 1 m² = 100 dm² → mal 100!`, en: `Area = ${wM * hM} m². Since 1 m² = 100 dm² → multiply by 100!` },
      expectedSeconds: 18,
    };
  },

  // ===== GRADE 6 =====
  'g6-fractions': () => {
    const pairs: [number, number, number, number][] = [
      [1, 3, 1, 4],
      [1, 2, 1, 3],
      [1, 4, 2, 5],
      [1, 3, 1, 6],
    ];
    const [a, ad, b, bd] = pickOne(pairs);
    const lcm = (ad * bd) / gcd(ad, bd);
    const eaten = a * (lcm / ad) + b * (lcm / bd);
    const left = lcm - eaten;
    const g = gcd(left, lcm);
    return {
      riddleStyle: 'word-problem',
      prompt: {
        de: `Kuchen-Sachaufgabe: Pip isst ${a}/${ad} eines Kuchens, und Toby isst ${b}/${bd}. Welcher Bruchteil des Kuchens ist noch ÜBRIG?`,
        en: `Cake Word Problem: Pip eats ${a}/${ad} of a cake and Toby eats ${b}/${bd}. What fraction of the cake is LEFT OVER?`,
      },
      expression: '',
      expected: { kind: 'fraction', num: left / g, den: lcm / g },
      hint: {
        de: `Zusammen gegessen: ${eaten}/${lcm}. Vom ganzen Kuchen (${lcm}/${lcm}) bleiben ${left}/${lcm}!`,
        en: `Eaten together: ${eaten}/${lcm}. From the whole (${lcm}/${lcm}), ${left}/${lcm} remain!`,
      },
      expectedSeconds: 22,
    };
  },
  'g6-decimals': () => {
    const itemA = pickOne([2.4, 3.2, 4.5, 5.6]);
    const itemB = pickOne([1.5, 2.3, 3.4]);
    const paid = 10;
    const change = Math.round((paid - itemA - itemB) * 100) / 100;
    return {
      riddleStyle: 'word-problem',
      prompt: {
        de: `Einkauf: Im Laden kaufst du Saft für ${itemA.toFixed(2)} € und Äpfel für ${itemB.toFixed(2)} €. Du zahlst mit 10 €. Wie viel Rückgeld bekommst du?`,
        en: `Shopping: You buy juice for ${itemA.toFixed(2)} € and apples for ${itemB.toFixed(2)} €. You pay with 10 €. How much change do you get?`,
      },
      expression: '',
      expected: { kind: 'decimal', numberValue: change, unit: '€' },
      hint: { de: `Zusammen kosten beide ${(itemA + itemB).toFixed(2)} €. Ergänze bis 10,00 €!`, en: `Together they cost ${(itemA + itemB).toFixed(2)} €. Count up to 10.00 €!` },
      expectedSeconds: 18,
    };
  },
  'g6-area-tri-para': () => {
    const base = pickOne([6, 8, 10, 12]);
    const h = randInt(4, 9);
    return {
      riddleStyle: 'word-problem',
      prompt: {
        de: `Segelboot-Aufgabe: Ein dreieckiges Segel ist unten ${base} m breit und ${h} m hoch. Wie viele Quadratmeter (m²) Stoff braucht man?`,
        en: `Sailboat Problem: A triangular sail has base ${base} m and height ${h} m. How many square meters (m²) of cloth are needed?`,
      },
      expression: '',
      expected: { kind: 'integer', numberValue: (base * h) / 2, unit: 'm²' },
      hint: { de: `Dreiecksfläche = ½ · g · h = ½ · ${base * h}!`, en: `Triangle area = ½ × b × h = ½ × ${base * h}!` },
      expectedSeconds: 16,
    };
  },
  'g6-trapezoid-comp': () => {
    const bigW = randInt(8, 12);
    const bigH = randInt(6, 10);
    const cutW = randInt(2, 4);
    const cutH = randInt(2, 4);
    const area = bigW * bigH - cutW * cutH;
    return {
      riddleStyle: 'word-problem',
      prompt: {
        de: `L-förmiger Burghof: Ein großes Rechteck (${bigW} m lang, ${bigH} m breit) hat eine ausgeschnittene Ecke (${cutW} m mal ${cutH} m) für einen Teich. Wie groß ist die gepflasterte Fläche?`,
        en: `L-Shaped Courtyard: A large rectangle (${bigW} m by ${bigH} m) has a corner cutout (${cutW} m by ${cutH} m) for a pond. What is the remaining paved area?`,
      },
      expression: '',
      expected: { kind: 'integer', numberValue: area, unit: 'm²' },
      hint: {
        de: `Großes Rechteck = ${bigW * bigH} m², Teich-Ecke = ${cutW * cutH} m². Jetzt abziehen!`,
        en: `Full rectangle = ${bigW * bigH} m², pond cutout = ${cutW * cutH} m². Subtract!`,
      },
      expectedSeconds: 20,
    };
  },
  'g6-volume-units': () => {
    const lDm = randInt(3, 8);
    const wDm = randInt(2, 5);
    const hDm = randInt(2, 5);
    return {
      riddleStyle: 'word-problem',
      prompt: {
        de: `Aquarium-Aufgabe: Ein Aquarium ist ${lDm * 10} cm lang, ${wDm * 10} cm breit und ${hDm * 10} cm hoch. Wie viele Liter Wasser passen hinein?`,
        en: `Aquarium Problem: A fish tank is ${lDm * 10} cm long, ${wDm * 10} cm wide, and ${hDm * 10} cm tall. How many Liters of water fit inside?`,
      },
      expression: '',
      expected: { kind: 'integer', numberValue: lDm * wDm * hDm, unit: 'L' },
      hint: {
        de: `Wandle erst cm in dm um (${lDm} dm, ${wDm} dm, ${hDm} dm) — und 1 dm³ = 1 Liter!`,
        en: `Convert cm to dm first (${lDm} dm, ${wDm} dm, ${hDm} dm) — and 1 dm³ = 1 Liter!`,
      },
      expectedSeconds: 22,
    };
  },
  'g6-percent': () => {
    const total = pickOne([40, 60, 80, 100, 120, 200]);
    const pct = pickOne([10, 20, 25, 50]);
    return {
      riddleStyle: 'word-problem',
      prompt: {
        de: `Klassen-Umfrage: Von ${total} Schülerinnen und Schülern kommen ${pct} % mit dem Fahrrad zur Schule. Wie viele Kinder fahren mit dem Fahrrad?`,
        en: `School Survey: Out of ${total} students, ${pct}% ride their bicycle to school. How many students bike to school?`,
      },
      expression: '',
      expected: { kind: 'integer', numberValue: (total * pct) / 100 },
      hint: {
        de: `Berechne ${pct} % von ${total}!`,
        en: `Find ${pct}% of ${total}!`,
      },
      expectedSeconds: 16,
    };
  },

  // ===== GRADE 7 =====
  'g7-percent-applied': (intensity) => {
    if (intensity <= 0) {
      const orig = pickOne([40, 60, 80, 100, 120, 150, 200]);
      const disc = pickOne(intensity === -1 ? [10, 50] : [10, 20, 25]);
      const finalPrice = orig - (orig * disc) / 100;
      return {
        riddleStyle: 'word-problem',
        prompt: {
          de: `Boutique-Rabatt: Ein Zauberumhang kostet regulär ${orig} €, ist heute aber um ${disc} % reduziert. Wie viel Euro kostet er jetzt?`,
          en: `Boutique Sale: A magic cloak normally costs ${orig} €, but today it is ${disc}% off. What is the new sale price?`,
        },
        expression: '',
        expected: { kind: 'integer', numberValue: finalPrice, unit: '€' },
        hint: {
          de: `${disc} % von ${orig} € sind ${(orig * disc) / 100} €. Ziehe das von ${orig} € ab!`,
          en: `${disc}% of ${orig} € is ${(orig * disc) / 100} €. Subtract that from ${orig} €!`,
        },
        expectedSeconds: 18,
      };
    }
    const capital = pickOne([200, 300, 400, 500, 800, 1000]);
    const rate = pickOne([2, 3, 4, 5]);
    const interest = (capital * rate) / 100;
    return {
      riddleStyle: 'word-problem',
      prompt: {
        de: `Sparkonto-Aufgabe: Du legst ${capital} € für 1 Jahr zu ${rate} % Jahreszins auf der Bank an. Wie viel Euro Zinsen bekommst du nach einem Jahr?`,
        en: `Savings Problem: You deposit ${capital} € in a bank for 1 year at ${rate}% annual interest. How many euros of interest do you earn?`,
      },
      expression: '',
      expected: { kind: 'integer', numberValue: interest, unit: '€' },
      hint: {
        de: `1 % von ${capital} € sind ${capital / 100} €. Mal ${rate}!`,
        en: `1% of ${capital} € is ${capital / 100} €. Multiply by ${rate}!`,
      },
      expectedSeconds: 18,
    };
  },
  // Note: Grade 7 algebra word problems have their own dedicated 2-phase modeling node `g7-word-equations`
  // so plain `g7-equations` keeps a strictly monotonic difficulty curve!
  'g7-stats-median': () => {
    const mean = randInt(10, 16);
    const scores = [mean - 3, mean - 1, mean + 2];
    // What 4th score gives an exact average of `mean`? (4*mean - sum(3)) = mean + 2!
    const needed = 4 * mean - (scores[0] + scores[1] + scores[2]);
    return {
      riddleStyle: 'word-problem',
      prompt: {
        de: `Schulaufgabe: In 3 Mathe-Tests hat Mia ${scores[0]}, ${scores[1]} und ${scores[2]} Punkte erreicht. Wie viele Punkte braucht sie im 4. Test für einen Durchschnitt von genau ${mean} Punkten?`,
        en: `Exam Problem: On 3 math quizzes, Mia scored ${scores[0]}, ${scores[1]}, and ${scores[2]}. What score does she need on quiz #4 to average exactly ${mean}?`,
      },
      expression: '',
      expected: { kind: 'integer', numberValue: needed },
      hint: {
        de: `Für Ø ${mean} aus 4 Tests braucht sie insgesamt 4 · ${mean} = ${4 * mean} Punkte. Sie hat schon ${scores[0] + scores[1] + scores[2]}!`,
        en: `To average ${mean} over 4 quizzes she needs 4 × ${mean} = ${4 * mean} total points. She already has ${scores[0] + scores[1] + scores[2]}!`,
      },
      expectedSeconds: 24,
    };
  },
};

export function hasWordProblem(spellId: string): boolean {
  return Object.prototype.hasOwnProperty.call(WORD_PROBLEM_GENERATORS, spellId);
}

export function getWordProblemSpellIds(): readonly string[] {
  return Object.keys(WORD_PROBLEM_GENERATORS);
}

/**
 * Generates an exam-style text puzzle (Sachaufgabe) for a spell if available,
 * otherwise returns null so the caller falls back to the spell's standard generator.
 */
export function generateWordProblem(spellId: string, intensity: IntensityLevel): MathRiddle | null {
  const gen = WORD_PROBLEM_GENERATORS[spellId];
  return gen ? gen(intensity) : null;
}

/**
 * Wraps a spell's `generate` function so that at Charged/Overcharged intensities (+1/+2)
 * it naturally mixes real exam-style text puzzles (~42% chance) alongside quick riddles,
 * while keeping Calm (-1) and Standard (0) strictly calibrated to the base difficulty!
 */
export function withWordProblemMix(spell: SpellDef): SpellDef {
  if (!hasWordProblem(spell.id)) return spell;
  const origGenerate = spell.generate;
  return {
    ...spell,
    generate(intensity: IntensityLevel): MathRiddle {
      if (intensity >= 1 && Math.random() < 0.42) {
        const wp = generateWordProblem(spell.id, intensity);
        if (wp) return wp;
      }
      return origGenerate(intensity);
    },
  };
}
