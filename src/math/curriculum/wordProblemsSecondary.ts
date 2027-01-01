import { gcd, pickOne, randInt } from './helpers';
import type { WordGen } from './wordProblemsPrimary';

/**
 * Story-integrated Bavarian Gymnasium (Grades 5–7) text puzzles (Sachaufgaben)
 * covering ALL 32 Secondary spells × 4 intensities (-1, 0, +1, +2) = 128 difficulty combinations!
 * Every puzzle is set in Citty's Shadow Woods & Moonlit Lantern Town and is 100% spoiler-free.
 */
export const SECONDARY_WORD_PROBLEMS: Readonly<Record<string, WordGen>> = {
  // ==================== GRADE 5 (10 spells) ====================
  'g5-integers': (intensity) => {
    if (intensity === -1) {
      const start = -randInt(2, 6);
      const rise = randInt(4, 11);
      return {
        riddleStyle: 'word-problem',
        prompt: {
          de: `Morgengrauen am Alten Friedhof: Mortimers Laternen-Thermometer zeigt ${start} °C. Als die Sonne aufgeht, steigt die Temperatur um ${rise} °C. Wie warm ist es jetzt?`,
          en: `Dawn at the Old Graveyard: Mortimer’s lantern thermometer reads ${start} °C. When the sun rises, the temperature climbs by ${rise} °C. What is the temperature now?`,
        },
        expression: '',
        expected: { kind: 'integer', numberValue: start + rise, unit: '°C', allowNegative: true },
        hint: { de: `Starte bei ${start} °C und gehe ${rise} Schritte nach rechts!`, en: `Start at ${start} °C and step ${rise} units right!` },
        expectedSeconds: 13,
      };
    }
    if (intensity === 0) {
      const start = randInt(1, 5);
      const drop = randInt(6, 13);
      return {
        riddleStyle: 'word-problem',
        prompt: {
          de: `Nachmittags sind es im Schattenwald ${start} °C. Als ein eisiger Geisterwind aufzieht, fällt die Temperatur um ${drop} °C! Wie kalt ist es jetzt?`,
          en: `In the afternoon, Shadow Woods is ${start} °C. An icy phantom wind blows in and drops the temperature by ${drop} °C! What is the new temperature?`,
        },
        expression: '',
        expected: { kind: 'integer', numberValue: start - drop, unit: '°C', allowNegative: true },
        hint: { de: `Erst runter bis 0 °C (${start} Grad), dann den Rest weiter ins Minus!`, en: `Drop down to 0 °C first (${start} degrees), then continue into negative numbers!` },
        expectedSeconds: 15,
      };
    }
    const start = -randInt(3, intensity === 1 ? 8 : 14);
    const drop = randInt(3, intensity === 1 ? 7 : 11);
    const rise = randInt(6, intensity === 1 ? 14 : 22);
    return {
      riddleStyle: 'word-problem',
      prompt: {
        de: `Nachtfrost am Alten Friedhof: Abends liest Mortimer ${start} °C an seiner Laterne ab. Um Mitternacht fällt die Temperatur noch um ${drop} °C, aber mittags steigt sie um ${rise} °C. Wie warm ist es mittags?`,
        en: `Night Frost at the Old Graveyard: At dusk, Mortimer’s lantern thermometer reads ${start} °C. At midnight it drops by ${drop} °C, then rises by ${rise} °C by noon. What is the noon temperature?`,
      },
      expression: '',
      expected: { kind: 'integer', numberValue: start - drop + rise, unit: '°C', allowNegative: true },
      hint: { de: `Um Mitternacht: ${start} − ${drop} = ${start - drop} °C. Dann + ${rise} °C!`, en: `At midnight: ${start} − ${drop} = ${start - drop} °C. Then + ${rise} °C!` },
      expectedSeconds: 19,
    };
  },

  'g5-int-mult-div': (intensity) => {
    if (intensity <= 0) {
      const dropPerHr = randInt(2, intensity === -1 ? 4 : 6);
      const hrs = randInt(3, intensity === -1 ? 5 : 7);
      return {
        riddleStyle: 'word-problem',
        prompt: {
          de: `In einem kalten Nachtsturm sinkt die Temperatur an den Flüster-Docks jede Stunde um ${dropPerHr} °C (also −${dropPerHr} °C pro Stunde). Um wie viel Grad (mit Vorzeichen!) verändert sich die Temperatur in ${hrs} Stunden?`,
          en: `During a cold night storm at Whispering Docks, the temperature changes by −${dropPerHr} °C every hour. What is the total temperature change (with sign!) after ${hrs} hours?`,
        },
        expression: '',
        expected: { kind: 'integer', numberValue: -dropPerHr * hrs, unit: '°C', allowNegative: true },
        hint: { de: `${hrs} Stunden mal (−${dropPerHr} °C) ergibt eine negative Zahl!`, en: `${hrs} hours times (−${dropPerHr} °C) gives a negative change!` },
        expectedSeconds: 15,
      };
    }
    if (intensity === 1) {
      const steps = randInt(3, 6);
      const perStep = -randInt(3, 7);
      const total = steps * perStep;
      return {
        riddleStyle: 'word-problem',
        prompt: {
          de: `Mortimers Frost-Zauber senkt die Kesseltemperatur in ${steps} gleichmäßigen Schritten um insgesamt ${total} °C. Wie groß ist die Temperaturänderung pro Schritt (mit Vorzeichen)?`,
          en: `Mortimer’s frost charm lowers the cauldron temperature by ${total} °C across ${steps} equal steps. What is the temperature change per step (with sign)?`,
        },
        expression: '',
        expected: { kind: 'integer', numberValue: perStep, unit: '°C', allowNegative: true },
        hint: { de: `Teile ${total} durch ${steps}: Minus geteilt durch Plus ergibt Minus!`, en: `Divide ${total} by ${steps}: negative divided by positive is negative!` },
        expectedSeconds: 16,
      };
    }
    const perMistake = -randInt(3, 6);
    const erased = -randInt(2, 5);
    return {
      riddleStyle: 'word-problem',
      prompt: {
        de: `Bei Lumias Zauber-Duell zieht jeder Frost-Fluch ${Math.abs(perMistake)} Punkte ab (${perMistake}). Lumia hebt ${Math.abs(erased)} solcher Flüche rückgängig auf (also ${erased} · (${perMistake}))! Wie viele Punkte gewinnt sie dadurch zurück?`,
        en: `In Lumia’s spell duel, each frost hex subtracts ${Math.abs(perMistake)} points (${perMistake}). Lumia cancels ${Math.abs(erased)} hexes in reverse (${erased} × (${perMistake}))! How many points does she gain back?`,
      },
      expression: '',
      expected: { kind: 'integer', numberValue: erased * perMistake, allowNegative: true },
      hint: { de: `Minus mal Minus ergibt PLUS!`, en: `Negative times negative gives POSITIVE!` },
      expectedSeconds: 18,
    };
  },

  'g5-brackets': (intensity) => {
    if (intensity === -1) {
      const base = randInt(4, 12);
      const packs = randInt(2, 5);
      const perPack = randInt(3, 6);
      return {
        riddleStyle: 'word-problem',
        prompt: {
          de: `Pip hat schon ${base} Sternenknöpfe in seiner Schale und öffnet noch ${packs} Beutel mit je ${perPack} Knöpfen. Wie viele Knöpfe hat Pip jetzt insgesamt?`,
          en: `Pip already has ${base} star-buttons in his bowl and opens ${packs} more pouches of ${perPack} buttons each. How many buttons does Pip have altogether?`,
        },
        expression: '',
        expected: { kind: 'integer', numberValue: base + packs * perPack },
        hint: { de: `Punkt vor Strich: erst ${packs} · ${perPack}, dann + ${base}!`, en: `Multiply first (${packs} × ${perPack}), then add ${base}!` },
        expectedSeconds: 14,
      };
    }
    if (intensity === 0) {
      const hat = randInt(4, 8);
      const scarf = randInt(2, 6);
      const sets = randInt(3, 6);
      return {
        riddleStyle: 'word-problem',
        prompt: {
          de: `Für das Laternenfest näht Pip ${sets} komplette Sets: Jedes Set besteht aus einem Hut (${hat} €) und einem Schal (${scarf} €). Wie viel Euro kosten alle ${sets} Sets zusammen?`,
          en: `For the Lantern Festival, Pip sews ${sets} full outfits: each outfit has a hat (${hat} €) and a scarf (${scarf} €). How many euros do all ${sets} outfits cost together?`,
        },
        expression: '',
        expected: { kind: 'integer', numberValue: (hat + scarf) * sets, unit: '€' },
        hint: { de: `Erst ein Set zusammenrechnen (${hat} + ${scarf}), dann mal ${sets}!`, en: `Add one outfit first (${hat} + ${scarf}), then multiply by ${sets}!` },
        expectedSeconds: 15,
      };
    }
    const hat = randInt(5, 9);
    const boots = randInt(3, 7);
    const sets = randInt(3, 5);
    const disc = randInt(4, 10);
    return {
      riddleStyle: 'word-problem',
      prompt: {
        de:
          intensity === 1
            ? `Dein Kätzchen bestellt ${sets} Laternen-Sets (je ${hat} € für die Laterne plus ${boots} € für die Kette), und Pip zieht am Ende ${disc} € Freundschafts-Rabatt ab! Was kostet alles zusammen?`
            : `In der Zitadelle liegen ${disc} € in der Kasse. Dazu kommen ${sets} volle Zauberkisten, in denen jeweils ein Trank (${hat} €) und ein Kristall (${boots} €) stecken! Wie viel Euro sind insgesamt da?`,
        en:
          intensity === 1
            ? `Your kitten orders ${sets} lantern kits (each has a ${hat} € lantern plus a ${boots} € chain), and Pip takes off a ${disc} € friend discount at the end! What is the final cost?`
            : `The Citadel treasury starts with ${disc} €. On top of that arrive ${sets} magic crates, each holding a potion (${hat} €) and a crystal (${boots} €)! What is the total value in euros?`,
      },
      expression: '',
      expected: {
        kind: 'integer',
        numberValue: intensity === 1 ? sets * (hat + boots) - disc : disc + sets * (hat + boots),
        unit: '€',
      },
      hint: { de: `Erst den Preis pro Set (${hat + boots} €), dann mal ${sets}, dann ${intensity === 1 ? '−' : '+'} ${disc} €!`, en: `One kit first (${hat + boots} €), then × ${sets}, then ${intensity === 1 ? '−' : '+'} ${disc} €!` },
      expectedSeconds: 19,
    };
  },

  'g5-powers': (intensity) => {
    if (intensity === -1) {
      const side = randInt(3, 8);
      return {
        riddleStyle: 'word-problem',
        prompt: {
          de: `Morganna baut ein quadratisches Runenfeld mit ${side} Kacheln Länge und ${side} Kacheln Breite. Wie viele Kacheln braucht sie insgesamt?`,
          en: `Morganna lays out a square rune grid that is ${side} tiles long and ${side} tiles wide. How many tiles does she need in total?`,
        },
        expression: '',
        expected: { kind: 'integer', numberValue: side * side },
        hint: { de: `Quadratzahl: ${side}² = ${side} · ${side}!`, en: `Square number: ${side}² = ${side} × ${side}!` },
        expectedSeconds: 12,
      };
    }
    if (intensity === 0) {
      const hrs = pickOne([3, 4, 5]);
      return {
        riddleStyle: 'word-problem',
        prompt: {
          de: `Ein winziger Leuchtpilz im Schattenwald verdoppelt jede Stunde die Zahl seiner Sporen! Am Anfang ist es 1 Spore — wie viele Sporen leuchten nach ${hrs} Stunden?`,
          en: `A tiny glow-mushroom in Shadow Woods doubles its number of spores every hour! Starting with 1 spore, how many spores glow after ${hrs} hours?`,
        },
        expression: '',
        expected: { kind: 'integer', numberValue: 2 ** hrs },
        hint: { de: `Rechne 2 hoch ${hrs} (immer wieder mal 2)!`, en: `Compute 2 to the power of ${hrs} (multiply by 2 each hour)!` },
        expectedSeconds: 15,
      };
    }
    if (intensity === 1) {
      const base = pickOne([3, 4, 5]);
      return {
        riddleStyle: 'word-problem',
        prompt: {
          de: `In Griseldas Zauberregal stehen ${base} Kisten. In jeder Kiste liegen ${base} Beutel, und in jedem Beutel funkeln ${base} Kürbiskerne! Wie viele Kerne sind es insgesamt?`,
          en: `On Griselda’s shelf sit ${base} boxes. Inside each box are ${base} pouches, and inside each pouch gleam ${base} pumpkin seeds! How many seeds altogether?`,
        },
        expression: '',
        expected: { kind: 'integer', numberValue: base ** 3 },
        hint: { de: `Potenz ${base}³ = ${base} · ${base} · ${base}!`, en: `Power ${base}³ = ${base} × ${base} × ${base}!` },
        expectedSeconds: 16,
      };
    }
    const base = pickOne([2, 3, 4]);
    const exp = base === 2 ? 4 : 3;
    const extra = randInt(5, 15);
    return {
      riddleStyle: 'word-problem',
      prompt: {
        de: `Ein Magie-Turm vervielfacht 1 Sternenfunken ${exp}-mal hintereinander jeweils mal ${base} — und Lumia legt noch ${extra} Funken dazu! Wie viele Funken strahlen am Ende?`,
        en: `A magic spire multiplies 1 Starlight Spark by ${base} a total of ${exp} times in a row — and Lumia adds ${extra} more sparks! How many sparks shine at the end?`,
      },
      expression: '',
      expected: { kind: 'integer', numberValue: base ** exp + extra },
      hint: { de: `Erst die Potenz (${base}^${exp} = ${base ** exp}), dann + ${extra}!`, en: `Compute the power first (${base}^${exp} = ${base ** exp}), then + ${extra}!` },
      expectedSeconds: 18,
    };
  },

  'g5-primes-counting': (intensity) => {
    if (intensity <= 0) {
      const hats = intensity === -1 ? randInt(2, 4) : randInt(4, 7);
      const scarves = intensity === -1 ? randInt(2, 5) : randInt(3, 8);
      return {
        riddleStyle: 'word-problem',
        prompt: {
          de: `In Pips Boutique probiert dein Kätzchen ${hats} verschiedene Hüte und ${scarves} verschiedene Schals an. Wie viele unterschiedliche Hut-Schal-Kombinationen gibt es?`,
          en: `At Pip’s Boutique, your kitten tries on ${hats} different hats and ${scarves} different scarves. How many distinct hat-and-scarf outfits are possible?`,
        },
        expression: '',
        expected: { kind: 'integer', numberValue: hats * scarves },
        hint: { de: `Zählprinzip: ${hats} Hüte mal ${scarves} Schals!`, en: `Counting principle: ${hats} hats × ${scarves} scarves!` },
        expectedSeconds: 13,
      };
    }
    const hats = intensity === 1 ? randInt(2, 4) : randInt(3, 6);
    const coats = intensity === 1 ? randInt(2, 4) : randInt(3, 5);
    const boots = intensity === 1 ? randInt(2, 3) : randInt(2, 4);
    return {
      riddleStyle: 'word-problem',
      prompt: {
        de: `Für das Mondfest wählt dein Kätzchen bei Pip aus ${hats} Hüten, ${coats} Umhängen und ${boots} Paar Stiefeln ein komplettes Outfit aus. Wie viele verschiedene Outfits sind möglich?`,
        en: `For the Moon Festival, your kitten picks a complete outfit at Pip’s Boutique from ${hats} hats, ${coats} cloaks, and ${boots} pairs of boots. How many different outfits are possible?`,
      },
      expression: '',
      expected: { kind: 'integer', numberValue: hats * coats * boots },
      hint: { de: `Multipliziere alle Möglichkeiten: ${hats} · ${coats} · ${boots}!`, en: `Multiply all choices: ${hats} × ${coats} × ${boots}!` },
      expectedSeconds: 16,
    };
  },

  'g5-prime-factors': (intensity) => {
    if (intensity === -1) {
      const p1 = pickOne([2, 3, 5]);
      const p2 = pickOne(p1 === 5 ? [5, 7, 11] : [3, 5, 7, 11]);
      const total = p1 * p2;
      return {
        riddleStyle: 'word-problem',
        prompt: {
          de: `Mortimers kleines Runenschloss öffnet sich mit den zwei Primfaktoren von ${total}! Den ersten Primfaktor kennt Lumia schon: ${p1}. Wie lautet der zweite Primfaktor?`,
          en: `Mortimer’s small rune lock opens with the two prime factors of ${total}! Lumia already knows the first prime factor: ${p1}. What is the second prime factor?`,
        },
        expression: '',
        expected: { kind: 'integer', numberValue: p2 },
        hint: { de: `Teile ${total} durch ${p1}!`, en: `Divide ${total} by ${p1}!` },
        expectedSeconds: 13,
      };
    }
    if (intensity <= 1) {
      const p1 = pickOne([2, 3]);
      const p2 = pickOne([3, 5]);
      const p3 = pickOne(intensity === 0 ? [3, 5, 7] : [7, 11, 13]);
      const total = p1 * p2 * p3;
      return {
        riddleStyle: 'word-problem',
        prompt: {
          de: `Mortimers Runenschloss öffnet sich durch die Primfaktor-Zerlegung von ${total}! Zwei der drei Primfaktoren kennt Lumia schon: ${p1} und ${p2}. Wie lautet der dritte geheime Primfaktor?`,
          en: `Mortimer’s rune lock opens with the prime factorization of ${total}! Lumia already found two of the three prime factors: ${p1} and ${p2}. What is the third secret prime factor?`,
        },
        expression: '',
        expected: { kind: 'integer', numberValue: p3 },
        hint: { de: `${p1} · ${p2} = ${p1 * p2}. Teile ${total} durch ${p1 * p2}!`, en: `${p1} × ${p2} = ${p1 * p2}. Divide ${total} by ${p1 * p2}!` },
        expectedSeconds: 17,
      };
    }
    const [p1, p2, p3, p4] = pickOne<[number, number, number, number]>([
      [2, 2, 3, 5],
      [2, 2, 3, 7],
      [2, 2, 3, 11],
      [2, 3, 3, 5],
      [2, 3, 3, 7],
    ]);
    const prefix = p1 * p2 * p3;
    const total = prefix * p4;
    return {
      riddleStyle: 'word-problem',
      prompt: {
        de: `Das Schatzgewölbe verlangt alle vier Primfaktoren von ${total}! Drei davon hat Lumia schon geknackt: ${p1}, ${p2} und ${p3}. Wie lautet der vierte geheime Primfaktor?`,
        en: `The treasure vault requires all four prime factors of ${total}! Lumia already cracked three of them: ${p1}, ${p2}, and ${p3}. What is the fourth secret prime factor?`,
      },
      expression: '',
      expected: { kind: 'integer', numberValue: p4 },
      hint: { de: `${p1} · ${p2} · ${p3} = ${prefix}. Teile ${total} durch ${prefix}!`, en: `${p1} × ${p2} × ${p3} = ${prefix}. Divide ${total} by ${prefix}!` },
      expectedSeconds: 19,
    };
  },

  'g5-dreisatz': (intensity) => {
    const baseServ = intensity === -1 ? 2 : pickOne([3, 4, 5]);
    const perServ = intensity === -1 ? pickOne([20, 30, 40]) : pickOne([40, 50, 60, 80]);
    const targetServ =
      intensity === -1
        ? pickOne([4, 6])
        : intensity === 0
          ? pickOne([5, 6, 7].filter((n) => n !== baseServ))
          : pickOne([7, 8, 9, 11].filter((n) => n !== baseServ));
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

  'g5-coords-geom': (intensity) => {
    if (intensity <= 0) {
      const x1 = intensity === -1 ? randInt(1, 4) : -randInt(2, 6);
      const dist = randInt(4, 10);
      const x2 = x1 + dist;
      const y = randInt(1, 5);
      return {
        riddleStyle: 'word-problem',
        prompt: {
          de: `Auf der Zitadellen-Karte steht Ollie bei Punkt A(${x1} | ${y}) und Lumia schwebt genau waagerecht weiter bei Punkt B(${x2} | ${y}). Wie viele Einheiten sind beide voneinander entfernt?`,
          en: `On the Citadel map, Ollie perches at point A(${x1} | ${y}) and Lumia hovers straight across at B(${x2} | ${y}). How many units apart are they?`,
        },
        expression: '',
        expected: { kind: 'integer', numberValue: dist },
        hint: { de: `Beide haben dasselbe y — rechne den Abstand zwischen ${x1} und ${x2}!`, en: `Both share the same y — find the distance from ${x1} to ${x2}!` },
        diagram: { kind: 'coord-plane', x1, y1: y, x2, y2: y },
        expectedSeconds: 15,
      };
    }
    const x = intensity === 1 ? randInt(-3, 4) : -randInt(2, 5);
    const y1 = intensity === 1 ? -randInt(2, 5) : -randInt(6, 9);
    const y2 = intensity === 1 ? randInt(2, 6) : randInt(2, 5);
    return {
      riddleStyle: 'word-problem',
      prompt: {
        de: `Auf der Sternenkarte des Hafens ankert Kapitän Vander bei A(${x} | ${y1}), und der Leuchtturm steht genau senkrecht darüber bei B(${x} | ${y2}). Wie viele Einheiten liegt der Leuchtturm entfernt?`,
        en: `On the harbor star-map, Captain Vander anchors at A(${x} | ${y1}) and the lighthouse rises straight north at B(${x} | ${y2}). How many units away is the lighthouse?`,
      },
      expression: '',
      expected: { kind: 'integer', numberValue: y2 - y1 },
      hint: { de: `Beide haben dasselbe x — rechne ${y2} − (${y1}) = ${y2} + ${Math.abs(y1)}!`, en: `Both share the same x — compute ${y2} − (${y1}) = ${y2} + ${Math.abs(y1)}!` },
      diagram: { kind: 'coord-plane', x1: x, y1, x2: x, y2 },
      expectedSeconds: 16,
    };
  },

  'g5-surface-area': (intensity) => {
    if (intensity <= 0) {
      const a = intensity === -1 ? randInt(2, 4) : randInt(4, 7);
      return {
        riddleStyle: 'word-problem',
        prompt: {
          de: `Pip möchte eine würfelförmige Geschenk-Box (Kantenlänge ${a} cm) komplett rundherum mit Sternenpapier bekleben. Wie viele Quadratzentimeter (cm²) Papier braucht er für alle 6 Flächen?`,
          en: `Pip wants to wrap a cube-shaped gift box (edge length ${a} cm) completely in starlight paper. How many square centimeters (cm²) of paper does he need for all 6 faces?`,
        },
        expression: '',
        expected: { kind: 'integer', numberValue: 6 * a * a, unit: 'cm²' },
        hint: { de: `Eine Seite hat ${a} · ${a} = ${a * a} cm². Ein Würfel hat 6 gleiche Seiten!`, en: `One face is ${a} × ${a} = ${a * a} cm². A cube has 6 equal faces!` },
        diagram: { kind: 'solid-3d', solid: 'cube', dimA: `${a} cm` },
        expectedSeconds: 16,
      };
    }
    const a = intensity === 1 ? randInt(2, 4) : randInt(3, 6);
    const b = intensity === 1 ? randInt(2, 4) : randInt(2, 5);
    const c = intensity === 1 ? randInt(2, 3) : randInt(2, 5);
    const surf = 2 * (a * b + a * c + b * c);
    return {
      riddleStyle: 'word-problem',
      prompt: {
        de: `Silas baut eine quaderförmige Schatztruhe (${a} cm lang, ${b} cm breit, ${c} cm hoch) und überzieht sie rundherum mit Goldblech. Wie groß ist die gesamte Oberfläche (cm²)?`,
        en: `Silas builds a cuboid treasure chest (${a} cm long, ${b} cm wide, ${c} cm high) and plates every outside face in gold. What is the total surface area (cm²)?`,
      },
      expression: '',
      expected: { kind: 'integer', numberValue: surf, unit: 'cm²' },
      hint: { de: `Addiere die 3 Seitenpaare (${a * b} + ${a * c} + ${b * c}) und nimm das Ergebnis mal 2!`, en: `Add the 3 face pairs (${a * b} + ${a * c} + ${b * c}), then double it!` },
      diagram: { kind: 'solid-3d', solid: 'cuboid', dimA: `${a} cm`, dimB: `${b} cm`, dimC: `${c} cm` },
      expectedSeconds: 21,
    };
  },

  'g5-written-div-multi': (intensity) => {
    const perBox =
      intensity === -1
        ? pickOne([11, 12, 13, 14, 15])
        : intensity === 0
          ? pickOne([16, 18, 21, 24, 25])
          : intensity === 1
            ? pickOne([26, 32, 35, 42, 48])
            : pickOne([125, 142, 215, 251]);
    const boxes =
      intensity === -1
        ? randInt(11, 19)
        : intensity === 0
          ? randInt(15, 32)
          : intensity === 1
            ? randInt(22, 48)
            : randInt(5, 16);
    const rem = intensity === 2 ? randInt(12, Math.min(95, perBox - 1)) : 0;
    const total = perBox * boxes + rem;
    return {
      riddleStyle: 'word-problem',
      prompt: {
        de:
          rem > 0
            ? `In Silas’ Alter Schmiede liegen ${total} geschmiedete Runensteine. Genau ${perBox} Steine passen in eine große Eisenkiste für die Stadtmauer! Wie viele volle Kisten füllt Silas, und wie viele Steine bleiben als Rest übrig?`
            : `In Silas’ Alter Schmiede liegen ${total} geschmiedete Runensteine. Genau ${perBox} Runensteine passen in eine Eisenkiste für die Stadtmauer. Wie viele volle Kisten kann Silas packen?`,
        en:
          rem > 0
            ? `In Silas’s Old Blacksmith, ${total} forged rune-stones are stacked. Exactly ${perBox} stones fit into each iron crate for the town wall! How many full crates can Silas fill, and how many stones are left over?`
            : `In Silas’s Old Blacksmith, ${total} freshly forged rune-stones are stacked. Exactly ${perBox} rune-stones fit inside each iron crate for the town wall. How many full crates can Silas pack?`,
      },
      expression: '',
      expected: {
        kind: 'written-div',
        writtenDivSpec: { dividend: total, divisor: perBox, quotient: boxes, remainder: rem },
      },
      hint: { de: `Teile ${total} schriftlich durch ${perBox}!`, en: `Divide ${total} by ${perBox} using long division!` },
      expectedSeconds: intensity <= 0 ? 34 : 50,
    };
  },

  'g5-angles-circles': (intensity) => {
    if (intensity === -1 || intensity === 1) {
      const r = intensity === -1 ? randInt(4, 14) : randInt(16, 38);
      return {
        riddleStyle: 'word-problem',
        prompt: {
          de: `Der runde Brunnen am Burgplatz hat vom Mittelpunkt bis zum Rand genau ${r} m Radius. Wie breit ist der gesamte Durchmesser quer über den Brunnen?`,
          en: `The circular fountain in Citadel Square has a radius of ${r} m from center to rim. What is the full diameter straight across the fountain?`,
        },
        expression: '',
        expected: { kind: 'integer', numberValue: r * 2, unit: 'm' },
        hint: { de: `Durchmesser = zweimal Radius (${r} · 2)!`, en: `Diameter = twice the radius (${r} × 2)!` },
        diagram: { kind: 'circle-measure', show: 'radius', knownLabel: `r = ${r} m`, askLabel: 'd = ? m' },
        expectedSeconds: 12,
      };
    }
    const r = intensity === 0 ? randInt(5, 18) : randInt(24, 62);
    const d = r * 2;
    return {
      riddleStyle: 'word-problem',
      prompt: {
        de: `Kapitän Vanders rundes Steuerrad hat einen Durchmesser von ${d} cm. Wie lang ist eine einzelne Speiche vom Mittelpunkt bis zum Rand (der Radius)?`,
        en: `Captain Vander’s round ship wheel has a diameter of ${d} cm. How long is one spoke from the center hub to the rim (the radius)?`,
      },
      expression: '',
      expected: { kind: 'integer', numberValue: r, unit: 'cm' },
      hint: { de: `Der Radius ist genau die Hälfte des Durchmessers (${d} : 2)!`, en: `Radius is half the diameter (${d} ÷ 2)!` },
      diagram: { kind: 'circle-measure', show: 'diameter', knownLabel: `d = ${d} cm`, askLabel: 'r = ? cm' },
      expectedSeconds: 13,
    };
  },

  'g5-angle-arc': (intensity) => {
    if (intensity === -1) {
      const a = randInt(3, 14) * 5;
      return {
        riddleStyle: 'word-problem',
        prompt: {
          de: `In Silas’ Schmiede bildet ein Dachbalken einen exakten rechten Winkel (90°). Ein schräger Lichtstrahl teilt die Ecke bei ${a}° — wie viel Grad hat der restliche Winkel?`,
          en: `In Silas’s forge, a wooden corner beam forms an exact right angle (90°). A beam of lantern light splits it at ${a}° — how many degrees is the remaining angle?`,
        },
        expression: '',
        expected: { kind: 'integer', numberValue: 90 - a, unit: '°' },
        hint: { de: `Ein rechter Winkel hat 90° → 90° − ${a}°!`, en: `A right angle is 90° → 90° − ${a}°!` },
        diagram: { kind: 'angle-arc', total: 90, knownDeg: a },
        expectedSeconds: 13,
      };
    }
    if (intensity === 0) {
      const a = randInt(6, 29) * 5;
      return {
        riddleStyle: 'word-problem',
        prompt: {
          de: `Auf der geraden Steinbrücke am Hafen (gestreckter Winkel = 180°) zweigt ein kleiner Steg im Winkel von ${a}° ab. Wie groß ist der Nachbarwinkel auf der anderen Seite des Stegs?`,
          en: `Along the straight stone harbor bridge (straight angle = 180°), a wooden pier branches off at ${a}°. How many degrees is the neighboring angle on the other side?`,
        },
        expression: '',
        expected: { kind: 'integer', numberValue: 180 - a, unit: '°' },
        hint: { de: `Auf einer Geraden liegen 180° → 180° − ${a}°!`, en: `A straight line is 180° → 180° − ${a}°!` },
        diagram: { kind: 'angle-arc', total: 180, knownDeg: a },
        expectedSeconds: 14,
      };
    }
    const lit = intensity === 1 ? randInt(7, 25) * 10 : randInt(65, 255);
    return {
      riddleStyle: 'word-problem',
      prompt: {
        de: `Der Leuchtturm an den Flüster-Docks dreht seinen Lichtstrahl im vollen Kreis (360°). Über die offene See strahlt er einen Sektor von ${lit}° aus — wie viel Grad liegen auf der dunklen Landseite?`,
        en: `The lighthouse at Whispering Docks sweeps a full 360° circle. Over the sea it illuminates a ${lit}° sector — how many degrees face the dark land side?`,
      },
      expression: '',
      expected: { kind: 'integer', numberValue: 360 - lit, unit: '°' },
      hint: { de: `Ein Vollkreis hat 360° → 360° − ${lit}°!`, en: `A full circle is 360° → 360° − ${lit}°!` },
      diagram: { kind: 'angle-arc', total: 360, knownDeg: lit },
      expectedSeconds: 15,
    };
  },

  'g5-area-units': (intensity) => {
    if (intensity === -1) {
      const dm2 = randInt(2, 9);
      return {
        riddleStyle: 'word-problem',
        prompt: {
          de: `Pip schneidet ein samtenes Umhang-Stück von genau ${dm2} dm² Fläche zu. Wie viele Quadratzentimeter (cm²) Stoff sind das?`,
          en: `Pip cuts a velvet cloak patch measuring exactly ${dm2} dm². How many square centimeters (cm²) of velvet is that?`,
        },
        expression: '',
        expected: { kind: 'integer', numberValue: dm2 * 100, unit: 'cm²' },
        hint: { de: `Bei Flächeneinheiten gilt Faktor 100 pro Stufe: 1 dm² = 100 cm²!`, en: `Area units jump by ×100 per step: 1 dm² = 100 cm²!` },
        expectedSeconds: 13,
      };
    }
    if (intensity === 0) {
      const wM = randInt(2, 5);
      const hM = randInt(2, 4);
      return {
        riddleStyle: 'word-problem',
        prompt: {
          de: `Silas will den rechteckigen Boden seiner Alten Schmiede (${wM} m lang und ${hM} m breit) mit feuerfesten Runenfliesen von je 1 dm² auslegen. Wie viele Runenfliesen muss er schmieden?`,
          en: `Silas is tiling the rectangular floor of his Old Blacksmith (${wM} m long and ${hM} m wide) with fireproof rune tiles of area 1 dm² each. How many rune tiles must he forge?`,
        },
        expression: '',
        expected: { kind: 'integer', numberValue: wM * hM * 100, unit: 'dm²' },
        hint: { de: `Fläche = ${wM * hM} m². Da 1 m² = 100 dm² → mal 100!`, en: `Area = ${wM * hM} m². Since 1 m² = 100 dm² → multiply by 100!` },
        expectedSeconds: 18,
      };
    }
    if (intensity === 1) {
      const m2 = randInt(2, 7);
      const dm2 = pickOne([15, 25, 40, 50, 75]);
      return {
        riddleStyle: 'word-problem',
        prompt: {
          de: `Griselda misst ihren Kräuter-Teppich aus: Er ist genau ${m2} m² und ${dm2} dm² groß! Wie viele Quadratdezimeter (dm²) sind das insgesamt?`,
          en: `Griselda measures her herb-garden rug: it covers ${m2} m² and ${dm2} dm²! How many square decimeters (dm²) is that in total?`,
        },
        expression: '',
        expected: { kind: 'integer', numberValue: m2 * 100 + dm2, unit: 'dm²' },
        hint: { de: `${m2} m² = ${m2 * 100} dm², dann + ${dm2} dm²!`, en: `${m2} m² = ${m2 * 100} dm², then + ${dm2} dm²!` },
        expectedSeconds: 16,
      };
    }
    const ar = randInt(3, 9);
    return {
      riddleStyle: 'word-problem',
      prompt: {
        de: `Die große Schattenwald-Lichtung, auf der das Laternenfest stattfindet, misst genau ${ar} Ar (1 a = 100 m²). Wie viele Quadratmeter (m²) Platz gibt es dort?`,
        en: `The grand Shadow Woods clearing hosting the Lantern Festival covers exactly ${ar} Ar (1 a = 100 m²). How many square meters (m²) of space is that?`,
      },
      expression: '',
      expected: { kind: 'integer', numberValue: ar * 100, unit: 'm²' },
      hint: { de: `1 Ar = 100 m² → ${ar} · 100!`, en: `1 Ar = 100 m² → ${ar} × 100!` },
      expectedSeconds: 14,
    };
  },

  // ==================== GRADE 6 (11 spells) ====================
  'g6-equiv-frac': (intensity) => {
    if (intensity <= 0) {
      const baseDen = pickOne(intensity === -1 ? [2, 3, 4] : [3, 4, 5, 6]);
      const baseNum = randInt(1, baseDen - 1);
      const mult = intensity === -1 ? pickOne([2, 3]) : pickOne([3, 4, 5]);
      return {
        riddleStyle: 'word-problem',
        prompt: {
          de: `Barnabas schneidet eine runde Mondpizza zuerst in ${baseDen} Stücke, und dein Kätzchen bekommt ${baseNum}/${baseDen} davon. Dann teilt er die Pizza feiner in insgesamt ${baseDen * mult} gleich große Stücke! Wie viele dieser kleinen Stücke bekommt dein Kätzchen jetzt?`,
          en: `Barnabas first slices a moon-pizza into ${baseDen} pieces, giving your kitten ${baseNum}/${baseDen}. Then he slices the whole pizza finer into ${baseDen * mult} equal slices! How many smaller slices does your kitten get now?`,
        },
        expression: '',
        expected: { kind: 'integer', numberValue: baseNum * mult },
        hint: { de: `Erweitere ${baseNum}/${baseDen} mit ${mult}!`, en: `Scale up ${baseNum}/${baseDen} by factor ${mult}!` },
        expectedSeconds: 15,
      };
    }
    const pairs: [number, number][] = [
      [1, 2],
      [1, 3],
      [2, 3],
      [3, 4],
      [2, 5],
      [3, 5],
    ];
    const [n, d] = pickOne(pairs);
    const mult = intensity === 1 ? pickOne([2, 3, 4]) : pickOne([4, 5, 6, 7]);
    return {
      riddleStyle: 'word-problem',
      prompt: {
        de: `Morgannas Rezeptbuch verlangt ${n * mult}/${d * mult} Liter Mondtau — doch ihr Messbecher zeigt nur vollständig gekürzte Brüche! Wie lautet der fertig gekürzte Bruch?`,
        en: `Morganna’s recipe calls for ${n * mult}/${d * mult} Liters of moon-dew — but her measuring jug only shows fully simplified fractions! What is the simplified fraction?`,
      },
      expression: '',
      expected: { kind: 'fraction', num: n, den: d },
      hint: { de: `Kürze Zähler und Nenner durch ${mult}!`, en: `Divide numerator and denominator by ${mult}!` },
      expectedSeconds: 16,
    };
  },

  'g6-fractions': (intensity) => {
    if (intensity === -1) {
      const den = pickOne([5, 6, 8]);
      const a = randInt(1, Math.floor(den / 2));
      const b = randInt(1, den - a - 1);
      const g = gcd(a + b, den);
      return {
        riddleStyle: 'word-problem',
        prompt: {
          de: `Pip isst ${a}/${den} eines Kürbiskuchens und Toby isst ${b}/${den} davon. Welchen Bruchteil des Kuchens haben beide zusammen gegessen?`,
          en: `Pip eats ${a}/${den} of a pumpkin pie and Toby eats ${b}/${den} of it. What fraction of the pie did they eat altogether?`,
        },
        expression: '',
        expected: { kind: 'fraction', num: (a + b) / g, den: den / g },
        hint: { de: `Gleicher Nenner ${den}: addiere die Zähler ${a} + ${b}!`, en: `Same denominator ${den}: add numerators ${a} + ${b}!` },
        expectedSeconds: 14,
      };
    }
    const pairs: [number, number, number, number][] =
      intensity === 0
        ? [
            [1, 2, 1, 4],
            [1, 3, 1, 6],
            [1, 4, 1, 8],
          ]
        : [
            [1, 3, 1, 4],
            [1, 2, 1, 3],
            [1, 4, 2, 5],
            [1, 3, 1, 5],
          ];
    const [a, ad, b, bd] = pickOne(pairs);
    const lcm = (ad * bd) / gcd(ad, bd);
    const eaten = a * (lcm / ad) + b * (lcm / bd);
    if (intensity <= 1) {
      const g = gcd(eaten, lcm);
      return {
        riddleStyle: 'word-problem',
        prompt: {
          de: `Für einen Leuchttrank gießt Morganna erst ${a}/${ad} Liter Sternenwasser und dann noch ${b}/${bd} Liter Mondtau in den Kessel. Wie viel Liter (als Bruch) sind zusammen im Kessel?`,
          en: `For a glow-potion, Morganna pours ${a}/${ad} Liter of star-water and then ${b}/${bd} Liter of moon-dew into her cauldron. How many Liters (as a fraction) are in the cauldron altogether?`,
        },
        expression: '',
        expected: { kind: 'fraction', num: eaten / g, den: lcm / g },
        hint: { de: `Bring beide auf den Hauptnenner ${lcm} und addiere!`, en: `Convert both to common denominator ${lcm} and add!` },
        expectedSeconds: 20,
      };
    }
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
      hint: { de: `Zusammen gegessen: ${eaten}/${lcm}. Vom ganzen Kuchen (${lcm}/${lcm}) bleiben ${left}/${lcm}!`, en: `Eaten together: ${eaten}/${lcm}. From the whole (${lcm}/${lcm}), ${left}/${lcm} remain!` },
      expectedSeconds: 24,
    };
  },

  'g6-frac-mult-div': (intensity) => {
    if (intensity === -1) {
      const den = pickOne([3, 4, 5, 6]);
      const num = randInt(1, den - 1);
      const mult = pickOne([2, 3]);
      const g = gcd(num * mult, den);
      return {
        riddleStyle: 'word-problem',
        prompt: {
          de: `Für ein Kätzchen mischt Barnabas ${num}/${den} Liter Sternenmilch. Wie viel Liter (als Bruch) braucht er für ${mult} Kätzchen?`,
          en: `Barnabas pours ${num}/${den} Liter of star-milk for one kitten. How many Liters (as a fraction) does he need for ${mult} kittens?`,
        },
        expression: '',
        expected: { kind: 'fraction', num: (num * mult) / g, den: den / g },
        hint: { de: `Multipliziere den Zähler mit ${mult} (und kürze wenn möglich)!`, en: `Multiply the numerator by ${mult} (and simplify if possible)!` },
        expectedSeconds: 15,
      };
    }
    if (intensity === 0 || intensity === 1) {
      const pairs: [number, number, number, number][] =
        intensity === 0
          ? [
              [1, 2, 1, 3],
              [1, 2, 3, 4],
              [2, 3, 1, 4],
            ]
          : [
              [2, 3, 3, 5],
              [3, 4, 2, 5],
              [4, 5, 5, 6],
            ];
      const [a, ad, b, bd] = pickOne(pairs);
      const rn = a * b;
      const rd = ad * bd;
      const g = gcd(rn, rd);
      return {
        riddleStyle: 'word-problem',
        prompt: {
          de: `Auf dem Mondmarkt liegt noch ${a}/${ad} eines riesigen Käserads. Mittens die Hafenkatze kauft genau ${b}/${bd} von diesem Reststück! Welcher Bruchteil des ganzen Käserads gehört jetzt Mittens?`,
          en: `At the Moon Market, ${a}/${ad} of a giant cheese wheel remains. Mittens the Dock Cat buys ${b}/${bd} of that remaining piece! What fraction of the whole cheese wheel does Mittens have?`,
        },
        expression: '',
        expected: { kind: 'fraction', num: rn / g, den: rd / g },
        hint: { de: `„Bruchteil von einem Bruchteil“ heißt Malnehmen: Zähler · Zähler, Nenner · Nenner!`, en: `“A fraction of a fraction” means multiply: numerator × numerator, denominator × denominator!` },
        expectedSeconds: 19,
      };
    }
    const whole = pickOne([2, 3, 4]);
    const den = pickOne([3, 4, 5]);
    return {
      riddleStyle: 'word-problem',
      prompt: {
        de: `Morganna hat ${whole} volle Liter Mondtrank gebraut und füllt ihn in winzige Zauberfläschchen ab, die jeweils genau 1/${den} Liter fassen! Wie viele Fläschchen kann sie füllen?`,
        en: `Morganna brewed ${whole} full Liters of moon-potion and pours it into tiny vials holding exactly 1/${den} Liter each! How many vials can she fill?`,
      },
      expression: '',
      expected: { kind: 'integer', numberValue: whole * den },
      hint: { de: `Durch 1/${den} teilen heißt mit dem Kehrwert (${den}) malnehmen!`, en: `Dividing by 1/${den} means multiplying by its reciprocal (${den})!` },
      expectedSeconds: 18,
    };
  },

  'g6-decimals': (intensity) => {
    if (intensity === -1) {
      const a = pickOne([1.2, 2.3, 3.4, 4.1]);
      const b = pickOne([1.5, 2.4, 3.2]);
      const sum = Math.round((a + b) * 10) / 10;
      return {
        riddleStyle: 'word-problem',
        prompt: {
          de: `Auf dem Mondmarkt kaufst du bei Pip eine Glitzerfeder für ${a.toFixed(1)} € und ein Sternenband für ${b.toFixed(1)} €. Wie viel Euro bezahlst du insgesamt?`,
          en: `At the Moon Market, you buy a sparkle feather for ${a.toFixed(1)} € and a star ribbon for ${b.toFixed(1)} € from Pip. How much do you pay in total?`,
        },
        expression: '',
        expected: { kind: 'decimal', numberValue: sum, unit: '€' },
        hint: { de: `Komma unter Komma addieren: ${a.toFixed(1)} + ${b.toFixed(1)}!`, en: `Align the decimal points and add ${a.toFixed(1)} + ${b.toFixed(1)}!` },
        expectedSeconds: 14,
      };
    }
    if (intensity === 0 || intensity === 1) {
      const itemA = pickOne([2.4, 3.2, 4.5, 5.6]);
      const itemB = pickOne(intensity === 0 ? [1.5, 2.3] : [1.75, 2.35, 3.15]);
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
        expectedSeconds: 19,
      };
    }
    const price = pickOne([1.25, 1.5, 2.4, 2.75, 3.2]);
    const qty = pickOne([3, 4, 5]);
    const total = Math.round(price * qty * 100) / 100;
    return {
      riddleStyle: 'word-problem',
      prompt: {
        de: `Barnabas verkauft frische Sternen-Brezen für je ${price.toFixed(2)} €. Dein Kätzchen holt ${qty} Brezen für sich, Lumia und die Freunde! Wie viel Euro kosten alle zusammen?`,
        en: `Barnabas sells warm star-pretzels for ${price.toFixed(2)} € each. Your kitten buys ${qty} pretzels for Lumia and friends! How many euros do they cost altogether?`,
      },
      expression: '',
      expected: { kind: 'decimal', numberValue: total, unit: '€' },
      hint: { de: `Rechne erst ohne Komma (${Math.round(price * 100)} · ${qty}) und setze das Komma wieder richtig!`, en: `Multiply ignoring the decimal first, then place the decimal point back!` },
      expectedSeconds: 20,
    };
  },

  'g6-area-tri-para': (intensity) => {
    if (intensity <= 0) {
      const g = intensity === -1 ? randInt(4, 8) : randInt(6, 12);
      const h = intensity === -1 ? randInt(3, 6) : randInt(4, 9);
      return {
        riddleStyle: 'word-problem',
        prompt: {
          de: `Pip entwirft einen schrägen Parallelogramm-Wimpel für den Burgplatz: Grundseite ${g} cm und senkrechte Höhe ${h} cm. Wie groß ist die Fläche (cm²) des Wimpels?`,
          en: `Pip designs a slanted parallelogram banner for Citadel Square with base ${g} cm and perpendicular height ${h} cm. What is the banner’s area (cm²)?`,
        },
        expression: '',
        expected: { kind: 'integer', numberValue: g * h, unit: 'cm²' },
        hint: { de: `Parallelogramm-Fläche = Grundseite mal Höhe (${g} · ${h})!`, en: `Parallelogram area = base × height (${g} × ${h})!` },
        expectedSeconds: 14,
      };
    }
    const base = pickOne(intensity === 1 ? [6, 8, 10] : [10, 12, 14, 16]);
    const h = intensity === 1 ? randInt(4, 8) : randInt(6, 11);
    return {
      riddleStyle: 'word-problem',
      prompt: {
        de: `Kapitän Vanders Geisterschiff braucht ein neues dreieckiges Sternensegel! Es ist unten ${base} m breit und ${h} m hoch. Wie viele Quadratmeter (m²) Segelstoff muss Mittens zuschneiden?`,
        en: `Captain Vander’s phantom ship needs a new triangular starlight sail! Its base is ${base} m wide and its height is ${h} m. How many square meters (m²) of sailcloth must Mittens cut?`,
      },
      expression: '',
      expected: { kind: 'integer', numberValue: (base * h) / 2, unit: 'm²' },
      hint: { de: `Dreiecksfläche = ½ · g · h = ½ · ${base * h}!`, en: `Triangle area = ½ × b × h = ½ × ${base * h}!` },
      expectedSeconds: 17,
    };
  },

  'g6-volume': (intensity) => {
    if (intensity === -1) {
      const a = randInt(2, 5);
      return {
        riddleStyle: 'word-problem',
        prompt: {
          de: `Mortimer gießt eine würfelförmige Laternen-Form aus Glas mit ${a} cm Kantenlänge. Wie viele Kubikzentimeter (cm³) Volumen hat der Würfel?`,
          en: `Mortimer casts a cube-shaped glass lantern mold with ${a} cm edges. What is the cube’s volume in cubic centimeters (cm³)?`,
        },
        expression: '',
        expected: { kind: 'integer', numberValue: a * a * a, unit: 'cm³' },
        hint: { de: `Würfel-Volumen = ${a} · ${a} · ${a}!`, en: `Cube volume = ${a} × ${a} × ${a}!` },
        expectedSeconds: 13,
      };
    }
    const a = intensity === 0 ? randInt(3, 6) : intensity === 1 ? randInt(4, 8) : randInt(6, 10);
    const b = intensity === 0 ? randInt(2, 4) : intensity === 1 ? randInt(3, 6) : randInt(4, 7);
    const c = intensity === 0 ? randInt(2, 4) : intensity === 1 ? randInt(3, 5) : randInt(4, 6);
    return {
      riddleStyle: 'word-problem',
      prompt: {
        de: `Kapitän Vander verstaut Mondstein-Proviant in einer quaderförmigen Schiffskiste (${a} cm lang, ${b} cm breit, ${c} cm hoch). Wie viele Kubikzentimeter (cm³) passen hinein?`,
        en: `Captain Vander packs moonstone cargo into a rectangular ship crate (${a} cm long, ${b} cm wide, ${c} cm high). How many cubic centimeters (cm³) fit inside?`,
      },
      expression: '',
      expected: { kind: 'integer', numberValue: a * b * c, unit: 'cm³' },
      hint: { de: `Quader-Volumen = Länge · Breite · Höhe (${a} · ${b} · ${c})!`, en: `Cuboid volume = length × width × height (${a} × ${b} × ${c})!` },
      expectedSeconds: 17,
    };
  },

  'g6-percent': (intensity) => {
    if (intensity <= 1) {
      const total = pickOne(intensity === -1 ? [20, 40, 100] : intensity === 0 ? [40, 60, 80, 120] : [80, 120, 160, 200]);
      const pct = pickOne(intensity === -1 ? [10, 50] : intensity === 0 ? [20, 25, 50] : [15, 25, 35, 75]);
      return {
        riddleStyle: 'word-problem',
        prompt: {
          de: `Laternenstadt-Umfrage: Von den ${total} magischen Tieren in der Stadt tragen bereits ${pct} % einen Leuchthut aus Pips Boutique! Wie viele Tiere tragen schon einen Leuchthut?`,
          en: `Lantern Town Survey: Out of ${total} magical critters living in town, ${pct}% already wear a glowing hat from Pip’s Boutique! How many critters are wearing a glowing hat?`,
        },
        expression: '',
        expected: { kind: 'integer', numberValue: (total * pct) / 100 },
        hint: { de: `Berechne ${pct} % von ${total}!`, en: `Compute ${pct}% of ${total}!` },
        expectedSeconds: 16,
      };
    }
    const base = pickOne([20, 25, 40, 50]);
    const pct = pickOne([20, 40, 60, 80]);
    const part = (base * pct) / 100;
    return {
      riddleStyle: 'word-problem',
      prompt: {
        de: `Bei Lumias Trainings-Runde treffen ${part} von insgesamt ${base} Zauberfunken genau ins Ziel! Wie viel Prozent (%) der Funken haben getroffen?`,
        en: `During Lumia’s target practice, ${part} out of ${base} Starlight Sparks hit the bullseye! What percentage (%) of sparks hit the target?`,
      },
      expression: '',
      expected: { kind: 'integer', numberValue: pct, unit: '%' },
      hint: { de: `Erweitere ${part}/${base} auf Hundertstel (Nenner 100)!`, en: `Scale ${part}/${base} up to a denominator of 100!` },
      expectedSeconds: 18,
    };
  },

  'g6-data-relfreq': (intensity) => {
    if (intensity <= 0) {
      const total = intensity === -1 ? 10 : pickOne([20, 25, 50]);
      const hits = randInt(1, total - 1);
      const pct = (hits * 100) / total;
      return {
        riddleStyle: 'word-problem',
        prompt: {
          de: `Auf dem Laternenfest wirft dein Kätzchen ${total}-mal auf eine magische Zielscheibe und trifft ${hits}-mal! Wie hoch ist die relative Treffer-Häufigkeit in Prozent (%)?`,
          en: `At the Lantern Festival, your kitten casts ${total} spells at a magic target and hits ${hits} times! What is the relative hit frequency as a percentage (%)?`,
        },
        expression: '',
        expected: { kind: 'integer', numberValue: pct, unit: '%' },
        hint: { de: `${hits} von ${total} auf 100 erweitern!`, en: `Scale ${hits} out of ${total} up to 100!` },
        expectedSeconds: 15,
      };
    }
    const total = intensity === 1 ? pickOne([12, 16, 20]) : pickOne([24, 30, 36]);
    const hits = randInt(2, total - 2);
    const g = gcd(hits, total);
    return {
      riddleStyle: 'word-problem',
      prompt: {
        de: `Ollie beobachtet ${total} vorbeifliegende Glühkäfer — genau ${hits} davon leuchten in Gold! Gib die relative Häufigkeit der goldenen Käfer als gekürzten Bruch an.`,
        en: `Ollie observes ${total} passing glow-beetles — exactly ${hits} of them shine gold! Write the relative frequency of golden beetles as a simplified fraction.`,
      },
      expression: '',
      expected: { kind: 'fraction', num: hits / g, den: total / g },
      hint: { de: `Schreibe ${hits}/${total} und kürze durch ${g}!`, en: `Write ${hits}/${total} and simplify by dividing by ${g}!` },
      expectedSeconds: 18,
    };
  },

  'g6-frac-decimal': (intensity) => {
    const table: [string, number][] =
      intensity === -1
        ? [
            ['1/2', 0.5],
            ['1/4', 0.25],
            ['3/4', 0.75],
          ]
        : intensity === 0
          ? [
              ['1/5', 0.2],
              ['2/5', 0.4],
              ['3/5', 0.6],
              ['3/20', 0.15],
            ]
          : intensity === 1
            ? [
                ['1/8', 0.125],
                ['3/8', 0.375],
                ['5/8', 0.625],
                ['7/25', 0.28],
              ]
            : [
                ['5/4', 1.25],
                ['7/4', 1.75],
                ['6/5', 1.2],
                ['9/8', 1.125],
              ];
    const [frac, dec] = pickOne(table);
    return {
      riddleStyle: 'word-problem',
      prompt: {
        de: `Morgannas altes Trankbuch sagt „${frac} Liter Mondtau“, doch ihre neue digitale Waage zeigt Dezimalzahlen an! Welche Kommazahl muss Morganna abwiegen?`,
        en: `Morganna’s old spellbook calls for “${frac} Liter of moon-dew”, but her modern crystal scale reads decimals! What decimal amount should she pour?`,
      },
      expression: '',
      expected: { kind: 'decimal', numberValue: dec, unit: 'L' },
      hint: { de: `Wandle ${frac} in Zehntel, Hundertstel oder Tausendstel um!`, en: `Convert ${frac} into tenths, hundredths, or thousandths!` },
      expectedSeconds: intensity <= 0 ? 14 : 17,
    };
  },

  'g6-signed-decimals': (intensity) => {
    const fmtDe = (n: number) => String(n).replace('-', '−').replace('.', ',');
    const fmtEn = (n: number) => String(n).replace('-', '−');
    if (intensity <= 0) {
      const start = intensity === -1 ? -pickOne([0.5, 1.0, 1.5]) : -pickOne([0.75, 1.25, 1.5]);
      const rise = intensity === -1 ? pickOne([2.0, 2.5, 3.0]) : pickOne([2.0, 2.25, 2.75]);
      const end = Math.round((start + rise) * 100) / 100;
      return {
        riddleStyle: 'word-problem',
        prompt: {
          de: `In der Frostnacht zeigt Ollies Thermometer am Turm ${fmtDe(start)} °C an. Am Morgen erwärmt die Sonne die Altstadt um ${fmtDe(rise)} °C! Welche Temperatur zeigt das Thermometer jetzt?`,
          en: `During a frosty night, Ollie’s tower thermometer reads ${fmtEn(start)} °C. In the morning, sunlight warms Old Town by ${fmtEn(rise)} °C! What temperature does it show now?`,
        },
        expression: '',
        expected: { kind: 'decimal', numberValue: end, allowNegative: true, unit: '°C' },
        hint: { de: `Springe erst von ${fmtDe(start)} °C bis 0 °C, dann den Rest ins Plus!`, en: `Hop from ${fmtEn(start)} °C up to 0 °C first, then continue into positive degrees!` },
        expectedSeconds: 16,
      };
    }
    if (intensity === 1) {
      const start = -pickOne([2.25, 2.5, 3.25, 3.5]);
      const rise = pickOne([0.5, 0.75, 1.25, 1.5]);
      const end = Math.round((start + rise) * 100) / 100;
      return {
        riddleStyle: 'word-problem',
        prompt: {
          de: `Im Eiskeller unter der Hexenhütte herrschen frostige ${fmtDe(start)} °C. Griseldas Kessel erwärmt den Raum um ${fmtDe(rise)} °C — es bleibt aber unter Null! Welche Temperatur herrscht jetzt?`,
          en: `Down in the ice cellar under the Witch’s Hut it is a chilly ${fmtEn(start)} °C. Griselda’s cauldron warms the cellar by ${fmtEn(rise)} °C — still below zero! What is the temperature now?`,
        },
        expression: '',
        expected: { kind: 'decimal', numberValue: end, allowNegative: true, unit: '°C' },
        hint: { de: `Starte bei ${fmtDe(start)} und gehe ${fmtDe(rise)} nach rechts — du bleibst im Minus!`, en: `Start at ${fmtEn(start)} and move ${fmtEn(rise)} right — you stay negative!` },
        expectedSeconds: 17,
      };
    }
    const start = pickOne([-0.5, -1.25, 0.5, 0.75]);
    const drop = pickOne([1.25, 1.5, 2.25]);
    const end = Math.round((start - drop) * 100) / 100;
    return {
      riddleStyle: 'word-problem',
      prompt: {
        de: `Bei Sonnenuntergang misst Lumia im Schattenwald ${fmtDe(start)} °C. Ein eisiger Nachtwind lässt die Temperatur um ${fmtDe(drop)} °C fallen! Wie kalt ist es danach?`,
        en: `At sunset, Lumia measures ${fmtEn(start)} °C in Shadow Woods. An icy night wind drops the temperature by ${fmtEn(drop)} °C! How cold is it afterward?`,
      },
      expression: '',
      expected: { kind: 'decimal', numberValue: end, allowNegative: true, unit: '°C' },
      hint: { de: `Starte bei ${fmtDe(start)} und gehe ${fmtDe(drop)} nach links (Minus)!`, en: `Start at ${fmtEn(start)} and move ${fmtEn(drop)} to the left (minus)!` },
      expectedSeconds: 18,
    };
  },

  'g6-trapezoid-comp': (intensity) => {
    if (intensity <= 0) {
      const a = intensity === -1 ? randInt(4, 8) : randInt(6, 12);
      const c = a + pickOne([2, 4, 6]);
      const h = randInt(3, intensity === -1 ? 6 : 9);
      const area = ((a + c) / 2) * h;
      return {
        riddleStyle: 'word-problem',
        prompt: {
          de: `Silas schmiedet ein trapezförmiges Stadttor-Schild: Die obere Kante ist ${a} cm lang, die untere parallele Kante ${c} cm, und die Höhe beträgt ${h} cm. Wie groß ist die Fläche (cm²)?`,
          en: `Silas forges a trapezoid town-gate shield: the top parallel edge is ${a} cm, the bottom edge is ${c} cm, and its height is ${h} cm. What is its area (cm²)?`,
        },
        expression: '',
        expected: { kind: 'integer', numberValue: area, unit: 'cm²' },
        hint: { de: `Trapez-Fläche = ½ · (${a} + ${c}) · ${h}!`, en: `Trapezoid area = ½ × (${a} + ${c}) × ${h}!` },
        expectedSeconds: 18,
      };
    }
    const bigW = intensity === 1 ? randInt(7, 10) : randInt(10, 15);
    const bigH = intensity === 1 ? randInt(5, 8) : randInt(7, 11);
    const cutW = randInt(2, 4);
    const cutH = randInt(2, 4);
    return {
      riddleStyle: 'word-problem',
      prompt: {
        de: `L-förmiger Burghof der Altstadt: Das große Rechteck ist ${bigW} m lang und ${bigH} m breit — aber eine Ecke (${cutW} m mal ${cutH} m) wurde für einen schimmernden Mondteich ausgespart. Wie groß ist die gepflasterte Fläche?`,
        en: `L-Shaped Old Town Courtyard: the main rectangle is ${bigW} m long and ${bigH} m wide, with a corner cutout (${cutW} m by ${cutH} m) carved out for a glowing moon-pond. What is the paved area?`,
      },
      expression: '',
      expected: { kind: 'integer', numberValue: bigW * bigH - cutW * cutH, unit: 'm²' },
      hint: { de: `Großes Rechteck = ${bigW * bigH} m², Teich-Ecke = ${cutW * cutH} m². Jetzt abziehen!`, en: `Full rectangle = ${bigW * bigH} m², pond cutout = ${cutW * cutH} m². Subtract!` },
      expectedSeconds: 20,
    };
  },

  'g6-volume-units': (intensity) => {
    if (intensity === -1) {
      const l = randInt(2, 8);
      return {
        riddleStyle: 'word-problem',
        prompt: {
          de: `Morgannas großer Zauberkessel fasst genau ${l} Liter Mondwasser. Wie viele Milliliter (ml) sind das?`,
          en: `Morganna’s big cauldron holds exactly ${l} Liters of moon-water. How many milliliters (ml) is that?`,
        },
        expression: '',
        expected: { kind: 'integer', numberValue: l * 1000, unit: 'ml' },
        hint: { de: `1 Liter = 1000 ml (3 Nullen anhängen)!`, en: `1 Liter = 1000 ml (append 3 zeros)!` },
        expectedSeconds: 12,
      };
    }
    if (intensity === 0) {
      const m3 = randInt(2, 7);
      return {
        riddleStyle: 'word-problem',
        prompt: {
          de: `Das Regenwasser-Becken neben dem Burgplatz-Brunnen hat ein Volumen von ${m3} Kubikmetern (m³). Wie viele Liter Wasser passen hinein?`,
          en: `The cistern beside Citadel Square Fountain has a volume of ${m3} cubic meters (m³). How many Liters of water does it hold?`,
        },
        expression: '',
        expected: { kind: 'integer', numberValue: m3 * 1000, unit: 'L' },
        hint: { de: `1 m³ = 1000 dm³ = 1000 Liter!`, en: `1 m³ = 1000 dm³ = 1000 Liters!` },
        expectedSeconds: 13,
      };
    }
    const lDm = intensity === 1 ? randInt(3, 6) : randInt(5, 9);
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
      hint: { de: `Wandle erst cm in dm um (${lDm} dm, ${wDm} dm, ${hDm} dm) — und 1 dm³ = 1 Liter!`, en: `Convert cm to dm first (${lDm} dm, ${wDm} dm, ${hDm} dm) — and 1 dm³ = 1 Liter!` },
      expectedSeconds: 22,
    };
  },

  // ==================== GRADE 7 (11 spells) ====================
  'g7-terms': (intensity) => {
    if (intensity === -1) {
      const a = randInt(2, 6);
      const b = randInt(2, 6);
      return {
        riddleStyle: 'word-problem',
        prompt: {
          de: `In der Schattenwald-Lichtung sammelt dein Kätzchen ${a} Beutel mit jeweils x Funken, und Lumia bringt noch ${b} genau gleiche Beutel dazu! Schreibe die Gesamtmenge als vereinfachten Term mit x.`,
          en: `In Shadow Woods, your kitten gathers ${a} pouches holding x sparks each, and Lumia brings ${b} more identical pouches! Write the total as a simplified term in x.`,
        },
        expression: '',
        expected: { kind: 'term', termExpr: `${a + b}x` },
        hint: { de: `${a} Beutel x plus ${b} Beutel x = ${a + b}x!`, en: `${a} pouches of x plus ${b} pouches of x = ${a + b}x!` },
        expectedSeconds: 14,
      };
    }
    if (intensity === 0) {
      const a = randInt(2, 5);
      const c1 = randInt(2, 6);
      const b = randInt(2, 5);
      const c2 = randInt(1, 5);
      return {
        riddleStyle: 'word-problem',
        prompt: {
          de: `Pip packt ${a} Kisten (je x Kerzen) plus ${c1} lose Kerzen ein. Toby bringt noch ${b} gleiche Kisten und ${c2} lose Kerzen! Schreibe alles zusammen als vereinfachten Term mit x.`,
          en: `Pip packs ${a} boxes (x candles each) plus ${c1} loose candles. Toby brings ${b} more identical boxes and ${c2} loose candles! Write the combined total as a simplified term in x.`,
        },
        expression: '',
        expected: { kind: 'term', termExpr: `${a + b}x + ${c1 + c2}` },
        hint: { de: `Bündele erst alle x-Kisten (${a + b}x) und getrennt die losen Kerzen (${c1 + c2})!`, en: `Combine x-boxes (${a + b}x) separately from loose candles (${c1 + c2})!` },
        expectedSeconds: 18,
      };
    }
    if (intensity === 1) {
      const a = randInt(5, 9);
      const b = randInt(1, a - 2);
      const c1 = randInt(4, 9);
      const c2 = randInt(1, c1 - 1);
      return {
        riddleStyle: 'word-problem',
        prompt: {
          de: `In Barnabas’ Lager stehen ${a} Kisten (je x Kekse) und ${c1} lose Kekse. Für das Fest holt er ${b} volle Kisten und ${c2} lose Kekse heraus! Welcher vereinfachte Term beschreibt den Rest im Lager?`,
          en: `Barnabas’s pantry holds ${a} crates (x cookies each) and ${c1} loose cookies. For the festival he takes out ${b} full crates and ${c2} loose cookies! Write the simplified term for what remains.`,
        },
        expression: '',
        expected: { kind: 'term', termExpr: `${a - b}x + ${c1 - c2}` },
        hint: { de: `(${a} − ${b})x und (${c1} − ${c2}) getrennt berechnen!`, en: `Compute (${a} − ${b})x and (${c1} − ${c2}) separately!` },
        expectedSeconds: 19,
      };
    }
    const a = randInt(2, 5);
    const b = randInt(4, 12);
    const xVal = randInt(3, 8);
    return {
      riddleStyle: 'word-problem',
      prompt: {
        de: `Morgannas Kesselkraft folgt der Formel T(x) = ${a}x + ${b}, wobei x die Anzahl Mondkräuter ist. Wie groß ist die Kesselkraft, wenn Morganna genau ${xVal} Mondkräuter hineinwirft?`,
        en: `Morganna’s cauldron power follows T(x) = ${a}x + ${b}, where x is the number of moon-herbs added. What is the cauldron power when Morganna drops in ${xVal} moon-herbs?`,
      },
      expression: '',
      expected: { kind: 'integer', numberValue: a * xVal + b },
      hint: { de: `Setze x = ${xVal} ein: ${a} · ${xVal} + ${b}!`, en: `Plug in x = ${xVal}: ${a} × ${xVal} + ${b}!` },
      expectedSeconds: 16,
    };
  },

  'g7-expand-factor': (intensity) => {
    if (intensity === -1) {
      const k = randInt(2, 5);
      const b = randInt(2, 7);
      return {
        riddleStyle: 'word-problem',
        prompt: {
          de: `Griselda stellt ${k} identische Geschenkkörbe zusammen: In jedem Korb liegen 1 Beutel (x Funken) und ${b} extra Funken! Schreibe den gesamten Inhalt ausmultipliziert ohne Klammern.`,
          en: `Griselda prepares ${k} identical gift baskets: each basket holds 1 pouch (x sparks) and ${b} extra sparks! Write the total sparks expanded without brackets.`,
        },
        expression: '',
        expected: { kind: 'term', termExpr: `${k}x + ${k * b}` },
        hint: { de: `${k} · (x + ${b}) ausmultiplizieren → ${k}x + ${k * b}!`, en: `Expand ${k}(x + ${b}) → ${k}x + ${k * b}!` },
        expectedSeconds: 16,
      };
    }
    if (intensity === 0) {
      const a = randInt(5, 9);
      const b = randInt(2, a - 2);
      const c = randInt(2, 7);
      return {
        riddleStyle: 'word-problem',
        prompt: {
          de: `Dein Kätzchen hat ${a} Beutel (je x Funken), muss aber eine komplette Schatten-Steuer von (${b} Beuteln plus ${c} Funken) abgeben! Schreibe den verbleibenden Term vereinfacht auf.`,
          en: `Your kitten starts with ${a} pouches (x sparks each), and pays a full shadow-toll of (${b} pouches plus ${c} sparks)! Write the simplified remaining term.`,
        },
        expression: '',
        expected: { kind: 'term', termExpr: `${a - b}x - ${c}` },
        hint: { de: `Minusklammer dreht beide Zeichen um: ${a}x − ${b}x − ${c}!`, en: `Minus before a bracket flips both signs: ${a}x − ${b}x − ${c}!` },
        expectedSeconds: 19,
      };
    }
    if (intensity === 1) {
      const k = randInt(2, 4);
      const p = randInt(2, 5);
      const q = randInt(1, 5);
      return {
        riddleStyle: 'word-problem',
        prompt: {
          de: `In Silas’ Schmiede liegen ${k * p}x + ${k * q} Runensteine, die er auf genau ${k} identische Kisten aufteilen will! Welcher Term beschreibt den Inhalt EINER einzelnen Kiste?`,
          en: `Silas has ${k * p}x + ${k * q} rune-stones to split equally across ${k} identical crates! What algebraic term describes the contents of ONE crate?`,
        },
        expression: '',
        expected: { kind: 'term', termExpr: `${p}x + ${q}` },
        hint: { de: `Klammere ${k} aus (teile beide Summanden durch ${k})!`, en: `Factor out ${k} (divide both terms by ${k})!` },
        expectedSeconds: 19,
      };
    }
    const k1 = randInt(3, 5);
    const k2 = randInt(1, k1 - 1);
    const c1 = randInt(2, 5);
    const c2 = randInt(1, 4);
    return {
      riddleStyle: 'word-problem',
      prompt: {
        de: `Ollie baut ${k1} Laternen-Ketten (je x + ${c1} Lichter) auf, und ein Windstoß löscht genau ${k2} kleinere Ketten (je x + ${c2} Lichter) aus! Schreibe den vereinfachten Term für die leuchtenden Lichter.`,
        en: `Ollie hangs ${k1} lantern chains (x + ${c1} lights each), and a gust blows out ${k2} smaller chains (x + ${c2} lights each)! Write the simplified term for the lit lights.`,
      },
      expression: '',
      expected: { kind: 'term', termExpr: `${k1 - k2}x + ${k1 * c1 - k2 * c2}` },
      hint: { de: `Beide Klammern ausmultiplizieren und dann x-Terme & Zahlen zusammenfassen!`, en: `Expand both brackets, then combine x-terms and plain numbers!` },
      expectedSeconds: 24,
    };
  },

  'g7-angles': (intensity) => {
    if (intensity <= 0) {
      const a = intensity === -1 ? pickOne([40, 50, 60, 70]) : randInt(35, 80);
      const b = intensity === -1 ? pickOne([30, 40, 50, 60]) : randInt(30, 125 - a);
      return {
        riddleStyle: 'word-problem',
        prompt: {
          de: `Drei Laternen-Türme in der Altstadt bilden ein großes Dreieck! Zwei Innenwinkel misst Ollie mit ${a}° und ${b}°. Wie groß muss der dritte Winkel γ am Alten Friedhof sein?`,
          en: `Three lantern towers in Old Town form a giant triangle! Ollie measures two interior angles as ${a}° and ${b}°. How large must the third angle γ at the Old Graveyard be?`,
        },
        expression: '',
        expected: { kind: 'integer', numberValue: 180 - a - b, unit: '°' },
        hint: { de: `In jedem Dreieck sind alle drei Winkel zusammen genau 180°!`, en: `The three angles of every triangle always sum to 180°!` },
        expectedSeconds: 15,
      };
    }
    const base = randInt(35, 75);
    const top = 180 - 2 * base;
    if (intensity === 1) {
      return {
        riddleStyle: 'word-problem',
        prompt: {
          de: `Der Giebel von Griseldas Hexenhütte ist ein gleichschenkliges Dreieck: Beide gleichen Basiswinkel unten messen ${base}°. Wie spitz ist der Dachwinkel oben an der Spitze?`,
          en: `The gable of Griselda’s Witch’s Hut is an isosceles triangle: both equal base angles measure ${base}°. What is the angle at the top peak of the roof?`,
        },
        expression: '',
        expected: { kind: 'integer', numberValue: top, unit: '°' },
        hint: { de: `Zwei Basiswinkel sind zusammen ${2 * base}° — zieh das von 180° ab!`, en: `Two base angles total ${2 * base}° — subtract from 180°!` },
        expectedSeconds: 16,
      };
    }
    return {
      riddleStyle: 'word-problem',
      prompt: {
        de: `Kapitän Vanders gleichschenkliger Dreiecks-Wimpel hat oben an der Spitze genau ${top}°. Wie groß ist jeder der beiden gleichen Basiswinkel?`,
        en: `Captain Vander’s isosceles triangular pennant has a top angle of ${top}°. How large is each of the two equal base angles?`,
      },
      expression: '',
      expected: { kind: 'integer', numberValue: base, unit: '°' },
      hint: { de: `Erst 180° − ${top}° = ${180 - top}°, dann gerecht durch 2 teilen!`, en: `First 180° − ${top}° = ${180 - top}°, then divide evenly by 2!` },
      expectedSeconds: 18,
    };
  },

  'g7-parallel-angles': (intensity) => {
    const alpha = pickOne([42, 55, 64, 72, 108, 125]);
    if (intensity === -1) {
      return {
        riddleStyle: 'word-problem',
        prompt: {
          de: `Auf dem Burgplatz kreuzen sich zwei schnurgerade Laternen-Wege in einem Winkel von ${alpha}°. Wie groß ist der exakt gegenüberliegende Scheitelwinkel?`,
          en: `Two straight lantern paths cross in Citadel Square at an angle of ${alpha}°. How large is the directly opposite vertical angle?`,
        },
        expression: '',
        expected: { kind: 'integer', numberValue: alpha, unit: '°' },
        hint: { de: `Gegenüberliegende Scheitelwinkel sind immer genau gleich groß!`, en: `Opposite vertical angles are always equal!` },
        expectedSeconds: 11,
      };
    }
    if (intensity === 0) {
      return {
        riddleStyle: 'word-problem',
        prompt: {
          de: `Am Hafenkai stößt eine Holzbrücke auf die gerade Ufermauer und bildet auf einer Seite einen Winkel von ${alpha}°. Wie groß ist der Nebenwinkel auf der anderen Seite der Brücke?`,
          en: `At Whispering Docks, a wooden bridge meets the straight quay wall at ${alpha}° on one side. How big is its supplementary neighbor angle on the other side?`,
        },
        expression: '',
        expected: { kind: 'integer', numberValue: 180 - alpha, unit: '°' },
        hint: { de: `Nebenwinkel an einer Geraden ergeben zusammen genau 180°!`, en: `Supplementary angles on a straight line always add up to 180°!` },
        expectedSeconds: 13,
      };
    }
    if (intensity === 1) {
      return {
        riddleStyle: 'word-problem',
        prompt: {
          de: `Zwei schnurgerade, parallele Gassen in der Altstadt werden von einer diagonalen Brücke geschnitten. An der ersten Gasse misst der Stufenwinkel ${alpha}°. Wie groß ist sein Nebenwinkel an der parallelen Gasse?`,
          en: `Two straight parallel lanes in Old Town are crossed by a diagonal bridge. The corresponding angle at the first lane is ${alpha}°. How large is its supplementary neighbor at the parallel lane?`,
        },
        expression: '',
        expected: { kind: 'integer', numberValue: 180 - alpha, unit: '°' },
        hint: { de: `Der Stufenwinkel ist ebenfalls ${alpha}°, sein Nebenwinkel ist 180° − ${alpha}°!`, en: `The corresponding angle is also ${alpha}°, so its neighbor is 180° − ${alpha}°!` },
        expectedSeconds: 16,
      };
    }
    const a = randInt(75, 110);
    const b = randInt(70, 105);
    const c = randInt(65, 100);
    return {
      riddleStyle: 'word-problem',
      prompt: {
        de: `Die alte Stadtmauer bildet ein Viereck mit vier Ecktürmen! Drei Innenwinkel messen ${a}°, ${b}° und ${c}°. Wie groß ist der vierte Eckwinkel beim Hafen-Turm?`,
        en: `Old Town’s defensive wall forms a quadrilateral with four corner towers! Three interior angles measure ${a}°, ${b}°, and ${c}°. How large is the fourth angle at the Harbor Tower?`,
      },
      expression: '',
      expected: { kind: 'integer', numberValue: 360 - a - b - c, unit: '°' },
      hint: { de: `In jedem Viereck beträgt die Winkelsumme genau 360°!`, en: `Every quadrilateral’s interior angles sum to exactly 360°!` },
      expectedSeconds: 19,
    };
  },

  'g7-equations': (intensity) => {
    // Unified 2-phase Citty Equation Story Mode: ALWAYS Write the Equation First -> Solve on Balance Scale!
    // Merges all classic Grade 7 Bavarian Schulaufgabe modeling archetypes cleanly across -1..+2:
    if (intensity === -1) {
      if (Math.random() < 0.5) {
        const x = randInt(4, 15);
        const b = randInt(3, 10);
        const rhs = x + b;
        return {
          riddleStyle: 'word-problem',
          prompt: {
            de: `Mortimers Waage: In einer versiegelten Urne liegen x Funken. Du legst ${b} Funken dazu — jetzt zeigt die Waage ${rhs}! Schreibe die Gleichung auf und löse sie auf der Waage!`,
            en: `Mortimer’s Scale: A sealed urn holds x sparks. You add ${b} more sparks — now the scale balances at ${rhs}! Write the equation and solve it on the scale!`,
          },
          expression: '✍️  ? = ?   →   ⚖️  x = ?',
          expected: {
            kind: 'equation',
            equationSpec: {
              left: [
                { kind: 'x', coeff: 1 },
                { kind: 'const', value: b },
              ],
              right: [{ kind: 'const', value: rhs }],
              targetX: x,
              requireWriteFirst: true,
              sampleEquation: `x + ${b} = ${rhs}`,
            },
          },
          hint: { de: `Urne (x) plus ${b} ergibt ${rhs}: x + ${b} = ${rhs}!`, en: `Urn (x) plus ${b} equals ${rhs}: x + ${b} = ${rhs}!` },
          expectedSeconds: 26,
        };
      }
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
        hint: { de: `${a}x + ${b} = ${rhs}!`, en: `${a}x + ${b} = ${rhs}!` },
        expectedSeconds: 30,
      };
    }
    if (intensity === 0) {
      if (Math.random() < 0.5) {
        const a = randInt(2, 4);
        const x = randInt(3, 9);
        const b = randInt(3, 10);
        const rhs = a * x + b;
        return {
          riddleStyle: 'word-problem',
          prompt: {
            de: `Morgannas Kessel-Waage: ${a} gleiche Zauberbeutel (je x g) plus ein ${b}-g-Gewicht wiegen zusammen genau ${rhs} g! Stelle die Gleichung auf und löse sie auf der Waage!`,
            en: `Morganna’s Scale: ${a} identical herb pouches (x g each) plus a ${b} g weight balance at exactly ${rhs} g! Write the equation and solve it on the scale!`,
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
          hint: { de: `${a} Beutel (${a}x) plus ${b} ergibt ${rhs}: ${a}x + ${b} = ${rhs}!`, en: `${a} pouches (${a}x) plus ${b} equals ${rhs}: ${a}x + ${b} = ${rhs}!` },
          expectedSeconds: 32,
        };
      }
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
        hint: { de: `Toby (x) plus Lumia (x + ${d}) ergibt ${total}: x + x + ${d} = ${total}!`, en: `Toby (x) plus Lumia (x + ${d}) equals ${total}: x + x + ${d} = ${total}!` },
        expectedSeconds: 36,
      };
    }
    if (intensity === 1) {
      if (Math.random() < 0.5) {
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
          hint: { de: `Umfang = 2(x + 2x) = ${perim} (oder x + 2x + x + 2x = ${perim})!`, en: `Perimeter = 2(x + 2x) = ${perim} (or x + 2x + x + 2x = ${perim})!` },
          expectedSeconds: 42,
        };
      }
      const c = randInt(2, 3);
      const diff = randInt(2, 3);
      const a = c + diff;
      const x = randInt(3, 8);
      const b = randInt(2, 7);
      const d = diff * x + b;
      return {
        riddleStyle: 'word-problem',
        prompt: {
          de: `Silas’ Waage-Test: Links liegen ${a} Runenbarren (je x g) und ${b} g, rechts liegen ${c} gleiche Barren und ${d} g — beide Seiten sind im Gleichgewicht! Schreibe die Gleichung auf und löse nach x!`,
          en: `Silas’s Balance Test: Left pan holds ${a} rune-bars (x g each) and ${b} g; right pan holds ${c} identical bars and ${d} g — perfectly balanced! Write the equation and solve for x!`,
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
        hint: { de: `Beide Seiten gleichsetzen: ${a}x + ${b} = ${c}x + ${d}!`, en: `Set both pans equal: ${a}x + ${b} = ${c}x + ${d}!` },
        expectedSeconds: 40,
      };
    }
    if (Math.random() < 0.5) {
      const k = randInt(2, 4);
      const a = randInt(2, 6);
      const x = randInt(3, 8);
      const rhs = k * (x + a);
      return {
        riddleStyle: 'word-problem',
        prompt: {
          de: `Laternen-Lieferung: Pip packt ${k} identische Fest-Pakete — jedes enthält einen Hut (x €) und eine ${a}-€-Laterne. Alle ${k} Pakete kosten zusammen genau ${rhs} €! Stelle die Klammer-Gleichung auf und löse nach x!`,
          en: `Lantern Delivery: Pip packs ${k} identical festival bundles — each holds a hat (x €) and a ${a} € lantern. All ${k} bundles cost ${rhs} € together! Write the bracket equation and solve for x!`,
        },
        expression: '✍️  ? = ?   →   ⚖️  x = ?',
        expected: {
          kind: 'equation',
          equationSpec: {
            left: [{ kind: 'bracket', mult: k, xCoeff: 1, constVal: a }],
            right: [{ kind: 'const', value: rhs }],
            targetX: x,
            requireWriteFirst: true,
            sampleEquation: `${k}(x + ${a}) = ${rhs}`,
          },
        },
        hint: { de: `${k} Pakete zu je (x + ${a}) ergeben ${rhs}: ${k}(x + ${a}) = ${rhs}!`, en: `${k} bundles of (x + ${a}) equal ${rhs}: ${k}(x + ${a}) = ${rhs}!` },
        expectedSeconds: 42,
      };
    }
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
      hint: { de: `${a}x + ${b} = ${c}x + ${d}!`, en: `${a}x + ${b} = ${c}x + ${d}!` },
      expectedSeconds: 46,
    };
  },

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
        hint: { de: `${disc} % von ${orig} € sind ${(orig * disc) / 100} €. Ziehe das von ${orig} € ab!`, en: `${disc}% of ${orig} € is ${(orig * disc) / 100} €. Subtract that from ${orig} €!` },
        expectedSeconds: 18,
      };
    }
    if (intensity === 1) {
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
        hint: { de: `1 % von ${capital} € sind ${capital / 100} €. Mal ${rate}!`, en: `1% of ${capital} € is ${capital / 100} €. Multiply by ${rate}!` },
        expectedSeconds: 18,
      };
    }
    const pct = pickOne([20, 25, 50]);
    const mult = 100 / pct;
    const part = randInt(4, 16) * 2;
    return {
      riddleStyle: 'word-problem',
      prompt: {
        de: `Im Schattenwald wurden bereits ${part} Laternen angezündet — das sind genau ${pct} % aller Laternen der Stadt! Wie viele Laternen gibt es in der ganzen Stadt (100 %)?`,
        en: `In Shadow Woods, ${part} lanterns are already lit — that’s exactly ${pct}% of all lanterns in town! How many lanterns does the whole town have (100%)?`,
      },
      expression: '',
      expected: { kind: 'integer', numberValue: part * mult },
      hint: { de: `100 % ist ${mult}-mal so viel wie ${pct} % → ${part} · ${mult}!`, en: `100% is ${mult} times ${pct}% → ${part} × ${mult}!` },
      expectedSeconds: 19,
    };
  },

  'g7-stats-median': (intensity) => {
    if (intensity === -1) {
      const vals = [randInt(4, 9), randInt(10, 14), randInt(15, 19), randInt(20, 26)];
      return {
        riddleStyle: 'word-problem',
        prompt: {
          de: `Ollie misst an 4 Abenden, wie viele Glühkäfer über den Brunnen fliegen: ${vals.join(', ')}. Wie groß ist die Spannweite (Unterschied zwischen höchstem und niedrigstem Wert)?`,
          en: `Ollie counts how many glow-beetles fly past the fountain over 4 nights: ${vals.join(', ')}. What is the range (difference between highest and lowest)?`,
        },
        expression: '',
        expected: { kind: 'integer', numberValue: vals[3] - vals[0] },
        hint: { de: `Spannweite = Maximum (${vals[3]}) minus Minimum (${vals[0]})!`, en: `Range = max (${vals[3]}) minus min (${vals[0]})!` },
        expectedSeconds: 13,
      };
    }
    if (intensity === 0) {
      const s = [randInt(3, 6), randInt(7, 10), randInt(11, 15), randInt(16, 20), randInt(21, 26)];
      const shuffled = [s[3], s[0], s[4], s[2], s[1]];
      return {
        riddleStyle: 'word-problem',
        prompt: {
          de: `In 5 Nächten fängt dein Kätzchen ${shuffled.join(', ')} Sternenfunken. Sortiere die Zahlen der Größe nach und bestimme den Median (Zentralwert in der Mitte)!`,
          en: `Over 5 nights your kitten collects ${shuffled.join(', ')} Starlight Sparks. Sort the numbers in order and find the median (exact middle value)!`,
        },
        expression: '',
        expected: { kind: 'integer', numberValue: s[2] },
        hint: { de: `Sortiert: ${s.join(', ')} — die 3. Zahl liegt genau in der Mitte!`, en: `Sorted: ${s.join(', ')} — the 3rd value sits right in the middle!` },
        expectedSeconds: 16,
      };
    }
    if (intensity === 1) {
      const mean = randInt(8, 16);
      const data = [mean - 4, mean - 2, mean + 2, mean + 4];
      return {
        riddleStyle: 'word-problem',
        prompt: {
          de: `In 4 Runden auf dem Übungsplatz sammelt Lumia ${data.join(', ')} Zauberpunkte. Wie hoch ist ihr Durchschnitt (arithmetisches Mittel)?`,
          en: `Across 4 training rounds, Lumia scores ${data.join(', ')} magic points. What is her average (arithmetic mean)?`,
        },
        expression: '',
        expected: { kind: 'integer', numberValue: mean },
        hint: { de: `Alle 4 Werte zusammenzählen (${4 * mean}) und durch 4 teilen!`, en: `Add all 4 scores (${4 * mean}) and divide by 4!` },
        expectedSeconds: 17,
      };
    }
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
      hint: { de: `Für Ø ${mean} aus 4 Prüfungen braucht Lumia insgesamt 4 · ${mean} = ${4 * mean} Punkte. Sie hat schon ${scores[0] + scores[1] + scores[2]}!`, en: `To average ${mean} over 4 trials Lumia needs 4 × ${mean} = ${4 * mean} total points. She already has ${scores[0] + scores[1] + scores[2]}!` },
      expectedSeconds: 24,
    };
  },

  'g7-boxplots-mode': (intensity) => {
    if (intensity === -1) {
      const mode = randInt(4, 9);
      const o1 = mode + 2;
      const o2 = mode - 2;
      const list = [o1, mode, o2, mode, mode + 4, mode];
      return {
        riddleStyle: 'word-problem',
        prompt: {
          de: `In Pips Boutique notiert er die Hutgrößen der letzten 6 Kunden: ${list.join(', ')}. Welche Hutgröße ist der Modalwert (am häufigsten gekauft)?`,
          en: `At Pip’s Boutique, he logs the hat sizes of the last 6 customers: ${list.join(', ')}. Which hat size is the mode (most frequent)?`,
        },
        expression: '',
        expected: { kind: 'integer', numberValue: mode },
        hint: { de: `Welche Zahl taucht in der Liste am öftesten auf?`, en: `Which number appears most often in the list?` },
        expectedSeconds: 12,
      };
    }
    const base = randInt(4, 10);
    const sorted = [base, base + 2, base + 3, base + 6, base + 8, base + 11, base + 14];
    const q1 = sorted[1];
    const q3 = sorted[5];
    if (intensity <= 1) {
      const askQ3 = intensity === 1;
      return {
        riddleStyle: 'word-problem',
        prompt: {
          de: `Ollie sortiert die Zauber-Punktzahlen von 7 Waldeulen für einen Boxplot: ${sorted.join(', ')}. Bestimme das ${askQ3 ? 'obere Quartil Q₃ (Mitte der oberen Hälfte)' : 'untere Quartil Q₁ (Mitte der unteren Hälfte)'}!`,
          en: `Ollie sorts 7 woodland owls’ spell scores for a box plot: ${sorted.join(', ')}. Find the ${askQ3 ? 'upper quartile Q₃ (middle of the upper half)' : 'lower quartile Q₁ (middle of the lower half)'}!`,
        },
        expression: '',
        expected: { kind: 'integer', numberValue: askQ3 ? q3 : q1 },
        hint: { de: `Untere Hälfte: ${sorted.slice(0, 3).join(', ')}. Obere Hälfte: ${sorted.slice(4).join(', ')}!`, en: `Lower half: ${sorted.slice(0, 3).join(', ')}. Upper half: ${sorted.slice(4).join(', ')}!` },
        expectedSeconds: 17,
      };
    }
    return {
      riddleStyle: 'word-problem',
      prompt: {
        de: `Für einen Boxplot über 7 Fest-Abende notiert Barnabas die sortierten Gästezahlen: ${sorted.join(', ')}. Wie breit ist die Box (Quartilsabstand Q₃ − Q₁)?`,
        en: `For a box plot across 7 festival nights, Barnabas sorts the guest counts: ${sorted.join(', ')}. What is the box width (interquartile range Q₃ − Q₁)?`,
      },
      expression: '',
      expected: { kind: 'integer', numberValue: q3 - q1 },
      hint: { de: `Q₁ = ${q1} und Q₃ = ${q3}. Rechne Q₃ − Q₁!`, en: `Q₁ = ${q1} and Q₃ = ${q3}. Compute Q₃ − Q₁!` },
      expectedSeconds: 19,
    };
  },

  'g7-congruence-thales': (intensity) => {
    if (intensity <= 0) {
      const side = intensity === -1 ? randInt(4, 10) : randInt(7, 16);
      return {
        riddleStyle: 'word-problem',
        prompt: {
          de: `Silas schmiedet ein genau gleichseitiges Dreiecks-Amulett (alle drei Seiten sind gleich lang) mit einem Gesamt-Umfang von ${side * 3} cm! Wie lang ist eine Seite des Amuletts?`,
          en: `Silas forges a perfectly equilateral triangular amulet (all three sides equal) with a total perimeter of ${side * 3} cm! How long is one side of the amulet?`,
        },
        expression: '',
        expected: { kind: 'integer', numberValue: side, unit: 'cm' },
        hint: { de: `Alle 3 Seiten sind gleich lang → teile ${side * 3} durch 3!`, en: `All 3 sides match → divide ${side * 3} by 3!` },
        expectedSeconds: 13,
      };
    }
    const alpha = intensity === 1 ? pickOne([25, 30, 35, 40, 50, 60]) : randInt(22, 68);
    return {
      riddleStyle: 'word-problem',
      prompt: {
        de: `Thaleskreis am runden Burgplatz-Brunnen! Zwei Laternen stehen genau gegenüber am Durchmesser AB, und dein Kätzchen steht bei Punkt C auf dem Kreisrand. Bei Laterne A misst der Winkel ${alpha}°. Wie groß ist der Winkel bei Laterne B?`,
        en: `Thales Circle at Citadel Square Fountain! Two lanterns sit opposite each other on diameter AB, and your kitten stands at point C on the circular rim. The angle at lantern A is ${alpha}°. How big is the angle at lantern B?`,
      },
      expression: '',
      expected: { kind: 'integer', numberValue: 90 - alpha, unit: '°' },
      hint: { de: `Nach dem Satz des Thales ist der Winkel bei C genau 90°! Also bleiben 90° − ${alpha}° für B!`, en: `By Thales’ Theorem, the angle at C is exactly 90°! So B is 90° − ${alpha}°!` },
      expectedSeconds: 17,
    };
  },

  'g7-congruence-ineq': (intensity) => {
    if (intensity <= 0) {
      const a = intensity === -1 ? randInt(3, 6) : randInt(5, 11);
      const b = intensity === -1 ? randInt(3, 6) : randInt(4, 10);
      return {
        riddleStyle: 'word-problem',
        prompt: {
          de: `Igel Brombeer will ein dreieckiges Holzdach aus drei geraden Balken bauen: Zwei Balken sind ${a} m und ${b} m lang. Wie viele volle Meter darf der dritte Balken HÖCHSTENS lang sein, damit überhaupt ein Dreieck entsteht?`,
          en: `Bramble the Hedgehog builds a triangular timber roof from three straight beams: two beams are ${a} m and ${b} m long. What is the MAXIMUM whole-meter length for the third beam so a real triangle can close?`,
        },
        expression: '',
        expected: { kind: 'integer', numberValue: a + b - 1, unit: 'm' },
        hint: { de: `Dreiecksungleichung: Die dritte Seite muss echt kleiner sein als ${a} + ${b} = ${a + b}!`, en: `Triangle inequality: the third side must be strictly less than ${a} + ${b} = ${a + b}!` },
        expectedSeconds: 17,
      };
    }
    const b = randInt(4, 9);
    const diff = randInt(3, intensity === 1 ? 6 : 10);
    const a = b + diff;
    return {
      riddleStyle: 'word-problem',
      prompt: {
        de: `Kapitän Vander spannt drei Taue zu einem Segel-Dreieck: Zwei Taue sind ${a} m und ${b} m lang. Wie viele volle Meter muss das dritte Tau MINDESTENS lang sein, damit sich das Dreieck schließen lässt?`,
        en: `Captain Vander strings three ropes into a triangular sail frame: two ropes are ${a} m and ${b} m long. What is the MINIMUM whole-meter length for the third rope so the triangle can close?`,
      },
      expression: '',
      expected: { kind: 'integer', numberValue: diff + 1, unit: 'm' },
      hint: { de: `${b} + drittes Tau muss echt größer sein als ${a} → mindestens ${diff + 1} m!`, en: `${b} + third rope must be strictly greater than ${a} → at least ${diff + 1} m!` },
      expectedSeconds: 18,
    };
  },
};
