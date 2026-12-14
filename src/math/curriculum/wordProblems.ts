import type { IntensityLevel, MathRiddle, SpellDef } from '../types';
import { gcd, pickOne, randInt } from './helpers';

type WordGen = (intensity: IntensityLevel) => MathRiddle;

/**
 * Story-integrated Bavarian LehrplanPLUS text puzzles (Sachaufgaben, Grades 1–7)
 * set natively in Citty's Shadow Woods & Moonlit Lantern Town — starring Ollie, Lumia,
 * Pip, Barnabas, Morganna, Griselda, Silas, Captain Vander, Mortimer, Mittens, Bramble & Toby!
 * Every puzzle is 100% spoiler-free (`expression: ''`) and grants +2 ⚡ Battle Power!
 */
const WORD_PROBLEM_GENERATORS: Readonly<Record<string, WordGen>> = {
  // ===== GRADE 1 =====
  'g1-add-10': () => {
    const a = randInt(2, 6);
    const b = randInt(1, 10 - a);
    return {
      riddleStyle: 'word-problem',
      prompt: {
        de: `In der Schattenwald-Lichtung leuchten schon ${a} goldene Laternen. Ollie die Eule hängt noch ${b} grüne Laternen an die Äste. Wie viele Laternen leuchten jetzt zusammen?`,
        en: `In the Shadow Woods clearing, ${a} golden lanterns are already glowing. Ollie the Owl hangs ${b} more green lanterns on the branches. How many lanterns glow altogether?`,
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
        de: `Auf dem Dach der Taverne „Zur Schwarzen Katze“ sitzen ${start} kleine Waldeulen. Plötzlich flattern ${gone} Eulen los zu Lumia. Wie viele Eulen sitzen noch auf dem Dach?`,
        en: `On the roof of The Black Cat Tavern, ${start} little owls are perched. Suddenly ${gone} owls flutter off to visit Lumia. How many owls remain on the roof?`,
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
        de: `Auf Kapitän Vanders Laternenboot sitzen ${a} kleine Katzen. An den Flüster-Docks klettern noch ${b} neugierige Kätzchen an Bord! Wie viele Katzen segeln jetzt mit?`,
        en: `Captain Vander’s lantern ferry already carries ${a} kittens. At the Whispering Docks, ${b} more curious kittens hop aboard! How many kittens are sailing now?`,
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
        de: `Auf dem Burgplatz rund um Tobys Brunnen liegen ${h} Reihen mit je ${w} Mondstein-Fliesen — aber ${cut} Fliesen wurden für leuchtende Waldblumen herausgenommen. Wie viele Fliesen liegen noch dort?`,
        en: `Around Toby’s fountain in Citadel Square, there are ${h} rows of ${w} moonstone tiles — except ${cut} tiles were removed to plant glowing forest flowers. How many tiles remain?`,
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
        de: `Auf der Geisterfähre über die Flüster-Docks reisen ${start} freundliche Nachtgeister. Am Hafen steigen ${off} Geister aus und ${on} neue Gäste steigen ein. Wie viele reisen jetzt weiter?`,
        en: `On the phantom ferry at Whispering Docks, ${start} friendly night-spirits are riding. At the pier, ${off} step ashore and ${on} new guests climb aboard. How many are on the ferry now?`,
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
        de: `Für das große Laternenfest packt Pip der Rotfuchs ${packs} Kisten mit je ${perPack} Sternenkerzen. Wie viele Sternenkerzen hat Pip insgesamt bereitgestellt?`,
        en: `For the Lantern Festival, Pip the Red Fox packs ${packs} boxes holding ${perPack} star-candles each. How many star-candles does Pip have altogether?`,
      },
      expression: '',
      expected: { kind: 'integer', numberValue: packs * perPack },
      hint: { de: `${packs} gleich große Kisten → ${packs} · ${perPack}!`, en: `${packs} equal boxes → ${packs} × ${perPack}!` },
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
        de: `In der Taverne „Zur Schwarzen Katze“ verteilt Barnabas ${total} warme Mondkekse gerecht an ${kids} hungrige Kätzchen. Wie viele Kekse bekommt jedes Kätzchen, und wie viele bleiben auf dem Teller übrig?`,
        en: `At The Black Cat Tavern, Barnabas shares ${total} warm moon-cookies equally among ${kids} hungry kittens. How many cookies does each kitten get, and how many are left on the plate?`,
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
        de: `In Pips Boutique kaufst du einen Sternenhut für ${c1} € und einen Mondschal für ${c2} €. Du bezahlst bei Pip mit einem 20-€-Schein. Wie viel Rückgeld bekommst du?`,
        en: `At Pip’s Boutique, you buy a Starlight Hat for ${c1} € and a Moon Scarf for ${c2} €. You hand Pip a 20 € note. How much change do you get back?`,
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
        de: `In einer geheimen Schatzkiste im Schattenwald funkeln x Sternenmünzen. Ollie legt ${b} weitere Münzen hinein — jetzt sind es zusammen genau ${total} Münzen! Wie viele lagen am Anfang darin?`,
        en: `Inside a hidden chest in the Shadow Woods, x star-coins are gleaming. Ollie drops in ${b} more coins — now there are exactly ${total} coins altogether! How many were inside at first?`,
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
        de: `In Morgannas Trank-Apotheke liegen ${bags} Beutel Mondkraut zu je ${bagG} g und noch ${extraG} g Glitzerstaub im Korb. Wie viele Gramm (g) wiegen alle Zauberzutaten zusammen?`,
        en: `In Morganna’s Potion Apothecary, her basket holds ${bags} pouches of moon-herbs at ${bagG} g each plus ${extraG} g of stardust. How many grams (g) do the potion ingredients weigh altogether?`,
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
        de: `In Ollies Laternen-Turm lagern ${total} alte Zauberrollen. Am Montag leihen sich die Waldeulen ${day1} Rollen aus, am Dienstag noch einmal ${day2}. Wie viele Zauberrollen liegen noch im Regal?`,
        en: `Ollie’s Lantern Tower holds ${total} ancient spell scrolls. Young owls borrow ${day1} scrolls on Monday and ${day2} more on Tuesday. How many scrolls are still on the shelves?`,
      },
      expression: '',
      expected: { kind: 'integer', numberValue: total - day1 - day2 },
      hint: { de: `Addiere erst die ausgeliehenen Rollen (${day1 + day2}), dann von ${total} abziehen!`, en: `First add borrowed scrolls (${day1 + day2}), then subtract from ${total}!` },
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
        de: `Ollies Laternen-Protokoll für die Altstadt: Am Montag entzündet er ${mon} Laternen, am Dienstag ${tue} und am Mittwoch ${wed}. Wie viele Laternen hat Ollie in diesen drei Nächten zusammen angezündet?`,
        en: `Ollie’s Old Town Lantern Log: he lights ${mon} lanterns on Monday, ${tue} on Tuesday, and ${wed} on Wednesday. How many lanterns did Ollie light across all three nights?`,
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
    const w = randInt(8, 15);
    const h = randInt(5, 11);
    const gate = pickOne([2, 3]);
    const fence = 2 * (w + h) - gate;
    return {
      riddleStyle: 'word-problem',
      prompt: {
        de: `Griseldas rechteckiges Kürbisfeld hinter der Hexenhütte ist ${w} m lang und ${h} m breit. Igel Brombeer baut rundherum einen Holzzaun — aber für das schiefe Gartentor bleiben ${gate} m frei! Wie viele Meter Zaun braucht er?`,
        en: `Griselda’s rectangular pumpkin patch behind the Witch’s Hut is ${w} m long and ${h} m wide. Bramble the Hedgehog builds a fence all around it, leaving a ${gate} m opening for the crooked wooden gate! How many meters of fence are needed?`,
      },
      expression: '',
      expected: { kind: 'integer', numberValue: fence, unit: 'm' },
      hint: { de: `Erst voller Umfang: 2 · (${w} + ${h}) = ${2 * (w + h)} m. Dann ${gate} m fürs Tor abziehen!`, en: `Full perimeter first: 2 × (${w} + ${h}) = ${2 * (w + h)} m. Then subtract ${gate} m for the gate!` },
      expectedSeconds: 20,
    };
  },
  'g4-written-mult': () => {
    const cats = randInt(12, 22);
    const ticket = randInt(11, 18);
    return {
      riddleStyle: 'word-problem',
      prompt: {
        de: `Nachtfahrt an den Flüster-Docks: ${cats} Stadtbewohner segeln mit Kapitän Vander zur Mondinsel. Jeder bezahlt ${ticket} € für Laternen-Pass und warme Fischsuppe. Wie viel Euro sammelt der Kapitän insgesamt ein?`,
        en: `Moonlight Voyage at Whispering Docks: ${cats} townsfolk sail with Captain Vander to Moon Island. Each pays ${ticket} € for a lantern pass and warm fish stew. How many euros does the Captain collect in total?`,
      },
      expression: '',
      expected: {
        kind: 'written-mult',
        writtenMultSpec: { a: cats, b: ticket, product: cats * ticket },
        unit: '€',
      },
      hint: { de: `Spalte ${ticket} = 10 + ${ticket - 10}: ${cats * 10} + ${cats * (ticket - 10)}!`, en: `Split ${ticket} = 10 + ${ticket - 10}: ${cats * 10} + ${cats * (ticket - 10)}!` },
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
        de: `Für Lumias große Feen-Mathemagie-Prüfung stehen genau ${seats} leuchtende Pilzhocker in gleich langen Reihen mit je ${perRow} Hockern bereit. Wie viele Reihen wurden aufgestellt?`,
        en: `For Lumia’s big Fairy Mathmagic Exam, exactly ${seats} glowing toadstool seats are arranged in equal rows of ${perRow} seats each. How many rows are set up?`,
      },
      expression: '',
      expected: {
        kind: 'written-div',
        writtenDivSpec: { dividend: seats, divisor: perRow, quotient: rows },
      },
      hint: { de: `Teile ${seats} schrittweise durch ${perRow}!`, en: `Divide ${seats} by ${perRow} step by step!` },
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
        de: `In Silas’ Alter Schmiede liegen ${total} geschmiedete Runensteine. Genau ${perBox} Runensteine passen in eine Eisenkiste für die Stadtmauer. Wie viele volle Kisten kann Silas packen?`,
        en: `In Silas’s Old Blacksmith, ${total} freshly forged rune-stones are stacked. Exactly ${perBox} rune-stones fit inside each iron crate for the town wall. How many full crates can Silas pack?`,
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
        de: `Die große Mond-Uhr über dem Burgplatz teilt den Vollkreis (360°) in 12 gleich große Stunden. Welchen Winkel überstreicht der goldene Stundenzeiger während einer ${hours}-stündigen Nachtwache?`,
        en: `The grand Moon-Clock above Citadel Square splits a full 360° circle into 12 equal hours. How many degrees does the golden hour hand sweep during a ${hours}-hour night watch?`,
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
        de: `Nachtfrost am Alten Friedhof: Abends liest Mortimer ${start} °C an seiner Laterne ab. Um Mitternacht fällt die Temperatur noch um ${drop} °C, aber mittags steigt sie um ${rise} °C. Wie warm ist es mittags?`,
        en: `Night Frost at the Old Graveyard: At dusk, Mortimer’s lantern thermometer reads ${start} °C. At midnight it drops by ${drop} °C, then rises by ${rise} °C by noon. What is the noon temperature?`,
      },
      expression: '',
      expected: { kind: 'integer', numberValue: ans, unit: '°C', allowNegative: true },
      hint: { de: `Um Mitternacht: ${start} − ${drop} = ${start - drop} °C. Dann + ${rise} °C nach rechts!`, en: `At midnight: ${start} − ${drop} = ${start - drop} °C. Then + ${rise} °C right!` },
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
        de: `In der Taverne „Zur Schwarzen Katze“ backt Barnabas Mond-Pfannkuchen: Für ${baseServ} Pfannkuchen braucht er ${baseServ * perServ} g Sternenmehl. Wie viel Gramm Mehl braucht er für ${targetServ} Pfannkuchen?`,
        en: `At The Black Cat Tavern, Barnabas flips moon-pancakes: ${baseServ} pancakes take ${baseServ * perServ} g of star-flour. How many grams of flour does he need for ${targetServ} pancakes?`,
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
        de: `Silas will den rechteckigen Boden seiner Alten Schmiede (${wM} m lang und ${hM} m breit) mit feuerfesten Runenfliesen von je 1 dm² auslegen. Wie viele Runenfliesen muss er schmieden?`,
        en: `Silas is tiling the rectangular floor of his Old Blacksmith (${wM} m long and ${hM} m wide) with fireproof rune tiles of area 1 dm² each. How many rune tiles must he forge?`,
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
        de: `Nach einem langen Abenteuer teilen sich Pip und Toby einen großen Kürbiskuchen von Griselda: Pip nascht ${a}/${ad} und Toby isst ${b}/${bd}. Welcher Bruchteil des Kuchens bleibt noch für dein Kätzchen ÜBRIG?`,
        en: `After a big quest, Pip and Toby share one of Griselda’s pumpkin pies: Pip eats ${a}/${ad} and Toby eats ${b}/${bd}. What fraction of the pie is LEFT OVER for your kitten?`,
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
        de: `Auf dem Mondmarkt holst du für Lumia einen Beeren-Zaubertrank für ${itemA.toFixed(2)} € und Leucht-Äpfel für ${itemB.toFixed(2)} €. Du zahlst mit einem 10-€-Schein. Wie viel Rückgeld bekommst du?`,
        en: `At the Moon Market, you pick up a berry potion for Lumia costing ${itemA.toFixed(2)} € and glow-apples for ${itemB.toFixed(2)} €. You pay with a 10 € note. How much change do you receive?`,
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
        de: `Kapitän Vanders Geisterschiff braucht ein neues dreieckiges Sternensegel! Es ist unten ${base} m breit und ${h} m hoch. Wie viele Quadratmeter (m²) Segelstoff muss Mittens zuschneiden?`,
        en: `Captain Vander’s phantom ship needs a new triangular starlight sail! Its base is ${base} m wide and its height is ${h} m. How many square meters (m²) of sailcloth must Mittens cut?`,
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
        de: `L-förmiger Burghof der Altstadt: Das große Rechteck ist ${bigW} m lang und ${bigH} m breit — aber eine Ecke (${cutW} m mal ${cutH} m) wurde für einen schimmernden Mondteich ausgespart. Wie groß ist die gepflasterte Fläche?`,
        en: `L-Shaped Old Town Courtyard: the main rectangle is ${bigW} m long and ${bigH} m wide, with a corner cutout (${cutW} m by ${cutH} m) carved out for a glowing moon-pond. What is the paved area?`,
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
        de: `Mittens die Hafenkatze hütet ein Kristall-Aquarium für Leuchtfische an den Flüster-Docks: Es ist ${lDm * 10} cm lang, ${wDm * 10} cm breit und ${hDm * 10} cm hoch. Wie viele Liter Wasser passen genau hinein?`,
        en: `Mittens the Dock Cat tends a crystal glow-fish tank at Whispering Docks: it is ${lDm * 10} cm long, ${wDm * 10} cm wide, and ${hDm * 10} cm tall. How many Liters of water fit inside?`,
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
        de: `Laternenstadt-Umfrage: Von den ${total} magischen Tieren in der Stadt tragen bereits ${pct} % einen Leuchthut aus Pips Boutique! Wie viele Tiere tragen schon einen Leuchthut?`,
        en: `Lantern Town Survey: Out of ${total} magical critters living in town, ${pct}% already wear a glowing hat from Pip’s Boutique! How many critters are wearing a glowing hat?`,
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
          de: `Mondlicht-Rabatt in Pips Boutique: Ein schimmernder Sternenumhang kostet regulär ${orig} €, aber zum Laternenfest gibt Pip ${disc} % Rabatt! Wie viel Euro kostet der Umhang jetzt?`,
          en: `Moonlight Sale at Pip’s Boutique: A shimmering Starlight Cloak normally costs ${orig} €, and for the Lantern Festival Pip takes ${disc}% off! What is the sale price?`,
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
        de: `Laternen-Schatzkammer: Die Altstadt legt ${capital} € für 1 Jahr zu ${rate} % Jahreszins an, um neue Laternen zu finanzieren. Wie viel Euro Zinsen kommen nach einem Jahr dazu?`,
        en: `Lantern Vault Savings: Old Town deposits ${capital} € for 1 year at ${rate}% annual interest to fund new street lanterns. How many euros of interest are earned after one year?`,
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
  // Note: Grade 7 algebra word problems also have their dedicated 2-phase modeling node `g7-word-equations`
  'g7-stats-median': () => {
    const mean = randInt(10, 16);
    const scores = [mean - 3, mean - 1, mean + 2];
    const needed = 4 * mean - (scores[0] + scores[1] + scores[2]);
    return {
      riddleStyle: 'word-problem',
      prompt: {
        de: `Lumias Feen-Mathemagie-Prüfung! In den ersten 3 Übungs-Prüfungen hat Lumia ${scores[0]}, ${scores[1]} und ${scores[2]} Punkte geholt. Wie viele Punkte braucht sie in der 4. Prüfung für einen Durchschnitt von genau ${mean} Punkten?`,
        en: `Lumia’s Fairy Mathmagic Test! On her first 3 practice trials, Lumia scored ${scores[0]}, ${scores[1]}, and ${scores[2]} points. What score does she need on trial #4 to average exactly ${mean} points?`,
      },
      expression: '',
      expected: { kind: 'integer', numberValue: needed },
      hint: {
        de: `Für Ø ${mean} aus 4 Prüfungen braucht Lumia insgesamt 4 · ${mean} = ${4 * mean} Punkte. Sie hat schon ${scores[0] + scores[1] + scores[2]}!`,
        en: `To average ${mean} over 4 trials Lumia needs 4 × ${mean} = ${4 * mean} total points. She already has ${scores[0] + scores[1] + scores[2]}!`,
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
 * Generates a story-integrated exam-style text puzzle (Sachaufgabe) for a spell if available,
 * otherwise returns null so the caller falls back to the spell's pure-math generator.
 */
export function generateWordProblem(spellId: string, intensity: IntensityLevel): MathRiddle | null {
  const gen = WORD_PROBLEM_GENERATORS[spellId];
  return gen ? gen(intensity) : null;
}

/**
 * Legacy helper kept for backward compatibility; no longer auto-wrapped onto CURRICULUM_SPELLS
 * because players explicitly toggle Pure Math <-> Story Puzzle (+2 ⚡) instead!
 */
export function withWordProblemMix(spell: SpellDef): SpellDef {
  return spell;
}
