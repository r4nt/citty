import type { IntensityLevel, MathRiddle } from '../types';
import { pickOne, randInt } from './helpers';

export type WordGen = (intensity: IntensityLevel) => MathRiddle;

/**
 * Story-integrated Bavarian Grundschule (Grades 1–4) text puzzles (Sachaufgaben)
 * covering ALL 28 Primary spells × 4 intensities (-1, 0, +1, +2) = 112 difficulty combinations!
 * Every puzzle is set in Citty's Shadow Woods & Moonlit Lantern Town and is 100% spoiler-free.
 */
export const PRIMARY_WORD_PROBLEMS: Readonly<Record<string, WordGen>> = {
  // ==================== GRADE 1 (6 spells) ====================
  'g1-add-10': (intensity) => {
    if (intensity === -1) {
      const a = randInt(1, 3);
      const b = randInt(1, 3);
      return {
        riddleStyle: 'word-problem',
        prompt: {
          de: `In der Schattenwald-Lichtung leuchten ${a} goldene Laternen. Ollie hängt noch ${b} dazu. Wie viele Laternen leuchten zusammen?`,
          en: `In the Shadow Woods clearing, ${a} golden lanterns are glowing. Ollie hangs ${b} more. How many lanterns glow altogether?`,
        },
        expression: '',
        expected: { kind: 'integer', numberValue: a + b },
        hint: { de: `Zähle ab ${a} einfach ${b} weiter!`, en: `Start at ${a} and count ${b} more!` },
        expectedSeconds: 10,
      };
    }
    if (intensity === 0) {
      const a = randInt(3, 6);
      const b = randInt(2, 10 - a);
      return {
        riddleStyle: 'word-problem',
        prompt: {
          de: `Ollie hängt ${a} gelbe Laternen und ${b} grüne Laternen an die alte Eiche. Wie viele Laternen hängen dort insgesamt?`,
          en: `Ollie hangs ${a} yellow lanterns and ${b} green lanterns on the old oak tree. How many lanterns hang there in total?`,
        },
        expression: '',
        expected: { kind: 'integer', numberValue: a + b },
        hint: { de: `Zähle ${a} und ${b} zusammen!`, en: `Add ${a} and ${b} together!` },
        expectedSeconds: 12,
      };
    }
    if (intensity === 1) {
      const a = randInt(2, 4);
      const b = randInt(2, 4);
      const c = randInt(1, 10 - a - b);
      return {
        riddleStyle: 'word-problem',
        prompt: {
          de: `Am Teich sammelt Lumia ${a} rote, ${b} blaue und ${c} goldene Glühwürmchen. Wie viele Glühwürmchen hat sie insgesamt?`,
          en: `By the pond, Lumia spots ${a} red, ${b} blue, and ${c} golden fireflies. How many fireflies does she count altogether?`,
        },
        expression: '',
        expected: { kind: 'integer', numberValue: a + b + c },
        hint: { de: `Rechne erst ${a} + ${b} = ${a + b}, dann + ${c}!`, en: `First ${a} + ${b} = ${a + b}, then + ${c}!` },
        expectedSeconds: 14,
      };
    }
    const total = randInt(7, 10);
    const known = randInt(2, total - 2);
    return {
      riddleStyle: 'word-problem',
      prompt: {
        de: `Ollie braucht genau ${total} Laternen für den Waldweg. ${known} Laternen hängen schon. Wie viele Laternen muss Ollie noch dazuhängen?`,
        en: `Ollie needs exactly ${total} lanterns along the forest path. ${known} lanterns are already hanging. How many more must Ollie hang?`,
      },
      expression: '',
      expected: { kind: 'integer', numberValue: total - known },
      hint: { de: `Wie viele fehlen von ${known} bis ${total}?`, en: `Count up from ${known} to ${total}!` },
      expectedSeconds: 15,
    };
  },

  'g1-sub-10': (intensity) => {
    if (intensity === -1) {
      const start = randInt(4, 6);
      const gone = randInt(1, 2);
      return {
        riddleStyle: 'word-problem',
        prompt: {
          de: `Auf dem Dach der Taverne sitzen ${start} kleine Eulen. ${gone} Eule(n) fliegen zu Lumia. Wie viele sitzen noch da?`,
          en: `${start} little owls sit on the tavern roof. ${gone} fly off to visit Lumia. How many owls are left on the roof?`,
        },
        expression: '',
        expected: { kind: 'integer', numberValue: start - gone },
        hint: { de: `Zähle ab ${start} einfach ${gone} zurück!`, en: `Count ${gone} steps back from ${start}!` },
        expectedSeconds: 10,
      };
    }
    if (intensity === 0) {
      const start = randInt(7, 10);
      const gone = randInt(2, start - 2);
      return {
        riddleStyle: 'word-problem',
        prompt: {
          de: `Auf Barnabas’ Teller liegen ${start} warme Mondkekse. Dein Kätzchen nascht ${gone} Kekse. Wie viele Kekse liegen noch auf dem Teller?`,
          en: `Barnabas sets out ${start} warm moon-cookies. Your kitten nibbles ${gone} of them. How many cookies are left on the plate?`,
        },
        expression: '',
        expected: { kind: 'integer', numberValue: start - gone },
        hint: { de: `Wegnaschen heißt abziehen: von ${start} genau ${gone} weg.`, en: `Nibbling means subtracting ${gone} from ${start}.` },
        expectedSeconds: 12,
      };
    }
    if (intensity === 1) {
      const start = randInt(8, 10);
      const g1 = randInt(2, 3);
      const g2 = randInt(1, start - g1 - 1);
      return {
        riddleStyle: 'word-problem',
        prompt: {
          de: `Griselda hat ${start} leuchtende Kürbisse vor ihrer Hütte. Erst holt Pip ${g1} Stück, dann holt Toby noch ${g2}. Wie viele Kürbisse bleiben übrig?`,
          en: `Griselda has ${start} glowing pumpkins outside her hut. First Pip takes ${g1}, then Toby takes ${g2}. How many pumpkins remain?`,
        },
        expression: '',
        expected: { kind: 'integer', numberValue: start - g1 - g2 },
        hint: { de: `Erst ${start} − ${g1} = ${start - g1}, dann nochmal − ${g2}!`, en: `First ${start} − ${g1} = ${start - g1}, then subtract ${g2}!` },
        expectedSeconds: 15,
      };
    }
    const start = randInt(8, 10);
    const left = randInt(2, start - 3);
    return {
      riddleStyle: 'word-problem',
      prompt: {
        de: `Morganna hatte ${start} Zaubertrank-Fläschchen im Regal. Nach dem Besuch der Katzen sind nur noch ${left} da! Wie viele Fläschchen wurden mitgenommen?`,
        en: `Morganna had ${start} potion bottles on her shelf. After the kittens visited, only ${left} are left! How many bottles were taken?`,
      },
      expression: '',
      expected: { kind: 'integer', numberValue: start - left },
      hint: { de: `Wie viel ist der Unterschied zwischen ${start} und ${left}?`, en: `Find the difference between ${start} and ${left}!` },
      expectedSeconds: 16,
    };
  },

  'g1-compare': (intensity) => {
    if (intensity === -1) {
      const a = randInt(2, 9);
      const b = randInt(2, 9);
      const op = a < b ? '<' : a > b ? '>' : '=';
      return {
        riddleStyle: 'word-problem',
        prompt: {
          de: `Pip hat ${a} Sternenfunken gesammelt, und Toby hat ${b} Sternenfunken. Vergleiche Pips Zahl mit Tobys Zahl (<, = oder >)!`,
          en: `Pip collected ${a} Starlight Sparks, and Toby collected ${b} Starlight Sparks. Compare Pip’s count to Toby’s (<, =, or >)!`,
        },
        expression: '',
        expected: { kind: 'compare', compareOp: op },
        hint: { de: `Ist ${a} kleiner (<), gleich (=) oder größer (>) als ${b}?`, en: `Is ${a} less (<), equal (=), or greater (>) than ${b}?` },
        expectedSeconds: 10,
      };
    }
    if (intensity === 0) {
      const a = randInt(8, 19);
      const b = randInt(8, 19);
      const op = a < b ? '<' : a > b ? '>' : '=';
      return {
        riddleStyle: 'word-problem',
        prompt: {
          de: `Auf der linken Dachseite der Taverne sitzen ${a} Eulen, auf der rechten Seite sitzen ${b} Eulen. Vergleiche links mit rechts (<, = oder >)!`,
          en: `On the left side of the tavern roof sit ${a} owls; on the right side sit ${b} owls. Compare left to right (<, =, or >)!`,
        },
        expression: '',
        expected: { kind: 'compare', compareOp: op },
        hint: { de: `Vergleiche ${a} mit ${b}!`, en: `Compare ${a} with ${b}!` },
        expectedSeconds: 11,
      };
    }
    const a1 = randInt(3, 8);
    const a2 = randInt(2, 7);
    const leftSum = a1 + a2;
    const right = intensity === 2 ? randInt(10, 18) : leftSum + pickOne([-2, -1, 0, 1, 2]);
    const op = leftSum < right ? '<' : leftSum > right ? '>' : '=';
    return {
      riddleStyle: 'word-problem',
      prompt: {
        de: `Dein Kätzchen findet erst ${a1} und dann noch ${a2} Mondsteine. Lumia findet ${right} Mondsteine. Vergleiche die Steine deines Kätzchens mit Lumias Steinen (<, = oder >)!`,
        en: `Your kitten finds ${a1} moonstones and then ${a2} more. Lumia finds ${right} moonstones. Compare your kitten’s total to Lumia’s (<, =, or >)!`,
      },
      expression: '',
      expected: { kind: 'compare', compareOp: op },
      hint: { de: `Rechne erst zusammen: ${a1} + ${a2} = ${leftSum}, dann vergleiche mit ${right}!`, en: `Add first: ${a1} + ${a2} = ${leftSum}, then compare with ${right}!` },
      expectedSeconds: 15,
    };
  },

  'g1-bridge-10': (intensity) => {
    if (intensity === -1) {
      const a = randInt(7, 9);
      const b = 10 - a + randInt(1, 3);
      return {
        riddleStyle: 'word-problem',
        prompt: {
          de: `Auf Kapitän Vanders Laternenboot sitzen ${a} kleine Katzen. An den Flüster-Docks hüpfen noch ${b} Kätzchen an Bord! Wie viele Katzen segeln jetzt mit?`,
          en: `Captain Vander’s lantern ferry carries ${a} kittens. At Whispering Docks, ${b} more kittens hop aboard! How many kittens are sailing now?`,
        },
        expression: '',
        expected: { kind: 'integer', numberValue: a + b },
        hint: { de: `Mach erst die 10 voll (${a} + ${10 - a} = 10), dann den Rest dazu!`, en: `Fill to 10 first (${a} + ${10 - a} = 10), then add the rest!` },
        expectedSeconds: 13,
      };
    }
    if (intensity === 0) {
      const a = randInt(6, 9);
      const b = randInt(11 - a, 9);
      return {
        riddleStyle: 'word-problem',
        prompt: {
          de: `Lumia sammelt ${a} violette Mondblumen im Wald und findet am Brunnen noch ${b} weitere! Wie viele Mondblumen trägt sie jetzt?`,
          en: `Lumia picks ${a} violet moonflowers in the woods and finds ${b} more by the fountain! How many moonflowers does she carry now?`,
        },
        expression: '',
        expected: { kind: 'integer', numberValue: a + b },
        hint: { de: `Über die 10 springen: ${a} + ${10 - a} = 10, dann noch ${b - (10 - a)} dazu!`, en: `Bridge through 10: ${a} + ${10 - a} = 10, then add ${b - (10 - a)} more!` },
        expectedSeconds: 14,
      };
    }
    if (intensity === 1) {
      const a = randInt(12, 16);
      const b = randInt(a - 9, 9);
      return {
        riddleStyle: 'word-problem',
        prompt: {
          de: `Auf dem Burgplatz schweben ${a} leuchtende Lampions. Ein Windstoß trägt ${b} Lampions in den Nachthimmel davon! Wie viele Lampions schweben noch am Platz?`,
          en: `${a} glowing lanterns float above Citadel Square. A gust of wind carries ${b} lanterns up into the night sky! How many lanterns remain?`,
        },
        expression: '',
        expected: { kind: 'integer', numberValue: a - b },
        hint: { de: `Erst runter bis 10 (${a} − ${a - 10} = 10), dann noch ${b - (a - 10)} abziehen!`, en: `Step down to 10 first (${a} − ${a - 10} = 10), then subtract ${b - (a - 10)} more!` },
        expectedSeconds: 15,
      };
    }
    const start = randInt(7, 9);
    const added = randInt(4, 7);
    const eaten = randInt(2, 5);
    return {
      riddleStyle: 'word-problem',
      prompt: {
        de: `Barnabas hat ${start} Sternenkekse gebacken, legt ${added} frische dazu, und Pip schnappt sich ${eaten} Kekse! Wie viele Kekse liegen jetzt in der Schale?`,
        en: `Barnabas baked ${start} star-cookies, adds ${added} fresh ones, and Pip grabs ${eaten} cookies! How many cookies are in the bowl now?`,
      },
      expression: '',
      expected: { kind: 'integer', numberValue: start + added - eaten },
      hint: { de: `Erst ${start} + ${added} = ${start + added}, dann − ${eaten}!`, en: `First ${start} + ${added} = ${start + added}, then subtract ${eaten}!` },
      expectedSeconds: 18,
    };
  },

  'g1-double-half': (intensity) => {
    if (intensity === -1) {
      const n = randInt(2, 5);
      return {
        riddleStyle: 'word-problem',
        prompt: {
          de: `Morgannas Spiegelzauber verdoppelt alles! Du legst ${n} Glitzersteine vor den Spiegel. Wie viele Steine sind es danach zusammen?`,
          en: `Morganna’s mirror charm doubles everything! You place ${n} sparkle-gems before the mirror. How many gems are there altogether?`,
        },
        expression: '',
        expected: { kind: 'integer', numberValue: n * 2 },
        hint: { de: `Verdoppeln heißt zweimal dieselbe Zahl: ${n} + ${n}!`, en: `Doubling means adding the number to itself: ${n} + ${n}!` },
        expectedSeconds: 10,
      };
    }
    if (intensity === 0) {
      const half = randInt(3, 8);
      const total = half * 2;
      return {
        riddleStyle: 'word-problem',
        prompt: {
          de: `Lumia und dein Kätzchen teilen ${total} funkelnde Waldbeeren genau in zwei gleich große Hälften! Wie viele Beeren bekommt jeder?`,
          en: `Lumia and your kitten split ${total} glowing forest berries into two exact halves! How many berries does each one get?`,
        },
        expression: '',
        expected: { kind: 'integer', numberValue: half },
        hint: { de: `Welche Zahl ergibt verdoppelt ${total}?`, en: `Which number doubled makes ${total}?` },
        expectedSeconds: 12,
      };
    }
    if (intensity === 1) {
      const n = randInt(6, 10);
      return {
        riddleStyle: 'word-problem',
        prompt: {
          de: `Pip findet ${n} Sternenknöpfe, und Bramble findet doppelt so viele! Wie viele Knöpfe hat Bramble?`,
          en: `Pip finds ${n} star-buttons, and Bramble finds twice as many! How many buttons does Bramble have?`,
        },
        expression: '',
        expected: { kind: 'integer', numberValue: n * 2 },
        hint: { de: `Das Doppelte von ${n} ist ${n} + ${n}!`, en: `Double ${n} is ${n} + ${n}!` },
        expectedSeconds: 12,
      };
    }
    const half = randInt(4, 9);
    const total = half * 2;
    const bonus = randInt(2, 4);
    return {
      riddleStyle: 'word-problem',
      prompt: {
        de: `Ollie halbiert einen Stapel aus ${total} Laternen und schenkt Lumia die eine Hälfte plus noch ${bonus} Extra-Laternen! Wie viele bekommt Lumia?`,
        en: `Ollie halves a stack of ${total} lanterns and gives Lumia one half plus ${bonus} extra lanterns! How many does Lumia receive?`,
      },
      expression: '',
      expected: { kind: 'integer', numberValue: half + bonus },
      hint: { de: `Erst die Hälfte von ${total} (= ${half}), dann + ${bonus}!`, en: `First half of ${total} (= ${half}), then + ${bonus}!` },
      expectedSeconds: 16,
    };
  },

  'g1-shapes-patterns': (intensity) => {
    if (intensity === -1) {
      const shapes = [
        { de: 'dreieckiges Runenschild', en: 'triangular rune shield', corners: 3, shape: 'triangle' as const },
        { de: 'quadratisches Laternenfenster', en: 'square lantern window', corners: 4, shape: 'square' as const },
      ];
      const sh = pickOne(shapes);
      return {
        riddleStyle: 'word-problem',
        prompt: {
          de: `Silas schmiedet ein ${sh.de} für dein Kätzchen. An jede Ecke setzt er einen Funkelstein. Wie viele Funkelsteine braucht Silas?`,
          en: `Silas forges a ${sh.en} for your kitten and sets one gem on every corner. How many gems does Silas need?`,
        },
        expression: '',
        expected: { kind: 'integer', numberValue: sh.corners },
        hint: { de: 'Zähle die Ecken dieser Form!', en: 'Count the corners of that shape!' },
        diagram: { kind: 'shape-2d', shape: sh.shape, highlightCorners: true },
        expectedSeconds: 10,
      };
    }
    if (intensity === 0) {
      const shapes = [
        { de: 'fünfeckiges Hexen-Amulett', en: 'pentagon witch amulet', corners: 5, shape: 'pentagon' as const },
        { de: 'sechseckiges Kristall-Fenster', en: 'hexagon crystal window', corners: 6, shape: 'hexagon' as const },
        { de: 'rechteckiges Buchschild', en: 'rectangular book plaque', corners: 4, shape: 'rectangle' as const },
      ];
      const sh = pickOne(shapes);
      return {
        riddleStyle: 'word-problem',
        prompt: {
          de: `Ollie bastelt ein ${sh.de} für den Laternen-Turm und klebt an jede Ecke einen kleinen Stern. Wie viele Sterne klebt Ollie?`,
          en: `Ollie crafts a ${sh.en} for the Lantern Tower and sticks one tiny star on each corner. How many stars does Ollie stick?`,
        },
        expression: '',
        expected: { kind: 'integer', numberValue: sh.corners },
        hint: { de: 'Zähle die leuchtenden Ecken der Figur!', en: 'Count the glowing corners on the shape!' },
        diagram: { kind: 'shape-2d', shape: sh.shape, highlightCorners: true },
        expectedSeconds: 11,
      };
    }
    if (intensity === 1) {
      const shapes = [
        { de: 'Fünfeck', en: 'pentagon', sides: 5, shape: 'pentagon' as const },
        { de: 'Sechseck', en: 'hexagon', sides: 6, shape: 'hexagon' as const },
        { de: 'Dreieck', en: 'triangle', sides: 3, shape: 'triangle' as const },
      ];
      const sh = pickOne(shapes);
      return {
        riddleStyle: 'word-problem',
        prompt: {
          de: `Lumia legt ein magisches ${sh.de} aus geraden Leuchtstäben auf den Burgplatz — für jede Seite genau einen Stab. Wie viele Stäbe braucht sie?`,
          en: `Lumia builds a glowing ${sh.en} out of straight light-rods in Citadel Square — one rod for each side. How many rods does she need?`,
        },
        expression: '',
        expected: { kind: 'integer', numberValue: sh.sides },
        hint: { de: 'Zähle alle geraden Seiten der Figur!', en: 'Count every straight side of the shape!' },
        diagram: { kind: 'shape-2d', shape: sh.shape, highlightCorners: false },
        expectedSeconds: 12,
      };
    }
    const triangles = randInt(2, 4);
    const squares = randInt(1, 3);
    return {
      riddleStyle: 'word-problem',
      prompt: {
        de: `Griselda malt ${triangles} Dreiecke und ${squares} Quadrate an die Hexenhütte. Wie viele Ecken haben alle diese Formen zusammen?`,
        en: `Griselda paints ${triangles} triangles and ${squares} squares on the Witch’s Hut. How many corners do all those shapes have altogether?`,
      },
      expression: '',
      expected: { kind: 'integer', numberValue: triangles * 3 + squares * 4 },
      hint: { de: `Jedes Dreieck hat 3 Ecken (${triangles * 3}), jedes Quadrat hat 4 Ecken (${squares * 4})!`, en: `Each triangle has 3 corners (${triangles * 3}), each square has 4 corners (${squares * 4})!` },
      expectedSeconds: 16,
    };
  },

  'g1-number-patterns': (intensity) => {
    if (intensity === -1) {
      const start = randInt(1, 5);
      const step = 2;
      const seq = [start, start + step, start + 2 * step, start + 3 * step];
      return {
        riddleStyle: 'word-problem',
        prompt: {
          de: `Entlang des Waldwegs leuchten Trittsteine mit einem Zaubermuster: ${seq.join(', ')} … Welche Zahl steht auf dem nächsten Trittstein?`,
          en: `Stepping stones along the forest path glow in a magic pattern: ${seq.join(', ')} … What number belongs on the next stone?`,
        },
        expression: '',
        expected: { kind: 'integer', numberValue: start + 4 * step },
        hint: { de: `Es wird jedes Mal +${step} größer!`, en: `Each stone grows by +${step}!` },
        expectedSeconds: 11,
      };
    }
    if (intensity === 0) {
      const start = randInt(2, 6);
      const step = pickOne([3, 5]);
      const seq = [start, start + step, start + 2 * step, start + 3 * step];
      return {
        riddleStyle: 'word-problem',
        prompt: {
          de: `Lumia entdeckt ein geheimes Zahlenmuster auf den Laternen der Altstadt: ${seq.join(', ')} … Welche Zahl leuchtet auf der nächsten Laterne?`,
          en: `Lumia spots a secret number pattern on Old Town’s lanterns: ${seq.join(', ')} … What number glows on the next lantern?`,
        },
        expression: '',
        expected: { kind: 'integer', numberValue: start + 4 * step },
        hint: { de: `Immer +${step} weiterzählen!`, en: `Keep adding +${step}!` },
        expectedSeconds: 12,
      };
    }
    if (intensity === 1) {
      const start = randInt(3, 9);
      const step = pickOne([4, 6]);
      const seq = [start, start + step, start + 2 * step, start + 3 * step];
      return {
        riddleStyle: 'word-problem',
        prompt: {
          de: `Am Hafen tragen die Holzpfähle magische Nummern in einer festen Reihe: ${seq.join(', ')} … Welche Nummer gehört auf den nächsten Pfahl?`,
          en: `Down at the harbor, wooden dock posts carry magic numbers in a steady sequence: ${seq.join(', ')} … What number goes on the next post?`,
        },
        expression: '',
        expected: { kind: 'integer', numberValue: start + 4 * step },
        hint: { de: `Finde den Sprung zwischen zwei Nachbarn: immer +${step}!`, en: `Find the jump between two neighbors: always +${step}!` },
        expectedSeconds: 14,
      };
    }
    const step = pickOne([2, 3]);
    const end = randInt(3, 9);
    const start = end + 4 * step;
    const seq = [start, start - step, start - 2 * step, start - 3 * step];
    return {
      riddleStyle: 'word-problem',
      prompt: {
        de: `Auf einer geheimen Steintreppe in den Keller zählen die Stufen rückwärts: ${seq.join(', ')} … Welche Zahl steht auf der nächsten Stufe?`,
        en: `On a secret stone staircase down into the cellar, the steps count backward: ${seq.join(', ')} … What number is carved on the next step?`,
      },
      expression: '',
      expected: { kind: 'integer', numberValue: end },
      hint: { de: `Die Zahlen werden immer um ${step} kleiner — rechne − ${step}!`, en: `Each step shrinks by ${step} — keep subtracting ${step}!` },
      expectedSeconds: 15,
    };
  },

  // ==================== GRADE 2 (7 spells) ====================
  'g2-add-100': (intensity) => {
    if (intensity === -1) {
      const a = randInt(2, 5) * 10;
      const b = randInt(1, 4) * 10;
      return {
        riddleStyle: 'word-problem',
        prompt: {
          de: `Ollie hat ${a} Laternen im Nordviertel und ${b} Laternen im Hafen gezählt. Wie viele Laternen sind das zusammen?`,
          en: `Ollie counted ${a} lanterns in the North District and ${b} lanterns down at the Harbor. How many lanterns is that altogether?`,
        },
        expression: '',
        expected: { kind: 'integer', numberValue: a + b },
        hint: { de: `Zähle die vollen Zehner zusammen: ${a / 10} + ${b / 10} Zehner!`, en: `Add the tens: ${a / 10} + ${b / 10} tens!` },
        expectedSeconds: 12,
      };
    }
    if (intensity === 0) {
      const start = randInt(25, 58);
      const more = randInt(12, 34);
      return {
        riddleStyle: 'word-problem',
        prompt: {
          de: `Toby sammelt ${start} Sternenfunken am Burgplatz, und Lumia findet im Schattenwald noch ${more} Funken dazu. Wie viele haben sie zusammen?`,
          en: `Toby gathers ${start} Starlight Sparks at Citadel Square, and Lumia finds ${more} more in Shadow Woods. How many do they have together?`,
        },
        expression: '',
        expected: { kind: 'integer', numberValue: start + more },
        hint: { de: `Erst die Zehner, dann die Einer zusammenrechnen!`, en: `Add the tens first, then the ones!` },
        expectedSeconds: 15,
      };
    }
    const start = intensity === 1 ? randInt(32, 56) : randInt(54, 88);
    const off = intensity === 1 ? randInt(6, 15) : randInt(16, 29);
    const on = intensity === 1 ? randInt(5, 16) : randInt(14, 28);
    return {
      riddleStyle: 'word-problem',
      prompt: {
        de: `Auf der Geisterfähre an den Flüster-Docks reisen ${start} freundliche Nachtgeister. Am Hafen steigen ${off} Geister aus und ${on} neue Gäste ein. Wie viele reisen jetzt weiter?`,
        en: `On the phantom ferry at Whispering Docks, ${start} friendly night-spirits are riding. At the pier, ${off} step ashore and ${on} new guests board. How many are on the ferry now?`,
      },
      expression: '',
      expected: { kind: 'integer', numberValue: start - off + on },
      hint: { de: `Erst ${start} − ${off} = ${start - off}, dann + ${on}!`, en: `First ${start} − ${off} = ${start - off}, then + ${on}!` },
      expectedSeconds: 18,
    };
  },

  'g2-mult': (intensity) => {
    if (intensity === -1) {
      const packs = randInt(2, 5);
      const perPack = pickOne([2, 5, 10]);
      return {
        riddleStyle: 'word-problem',
        prompt: {
          de: `Pip packt ${packs} kleine Beutel mit je ${perPack} Sternenkerzen für das Laternenfest. Wie viele Kerzen sind das insgesamt?`,
          en: `Pip packs ${packs} small pouches holding ${perPack} star-candles each for the Lantern Festival. How many candles in total?`,
        },
        expression: '',
        expected: { kind: 'integer', numberValue: packs * perPack },
        hint: { de: `${packs} Beutel mit je ${perPack} Kerzen!`, en: `${packs} pouches of ${perPack} candles each!` },
        expectedSeconds: 11,
      };
    }
    if (intensity === 0) {
      const packs = randInt(3, 7);
      const perPack = randInt(3, 6);
      return {
        riddleStyle: 'word-problem',
        prompt: {
          de: `Für das Laternenfest packt Pip ${packs} Kisten mit je ${perPack} Sternenkerzen. Wie viele Sternenkerzen hat Pip insgesamt?`,
          en: `For the Lantern Festival, Pip packs ${packs} boxes holding ${perPack} star-candles each. How many star-candles does Pip have altogether?`,
        },
        expression: '',
        expected: { kind: 'integer', numberValue: packs * perPack },
        hint: { de: `${packs} gleich große Kisten → ${packs} · ${perPack}!`, en: `${packs} equal boxes → ${packs} × ${perPack}!` },
        expectedSeconds: 13,
      };
    }
    if (intensity === 1) {
      const packs = randInt(6, 9);
      const perPack = randInt(6, 9);
      return {
        riddleStyle: 'word-problem',
        prompt: {
          de: `In Silas’ Schmiede stehen ${packs} Reihen mit je ${perPack} glühenden Hufeisen. Wie viele Hufeisen hat Silas geschmiedet?`,
          en: `In Silas’s forge sit ${packs} rows of ${perPack} glowing horseshoes each. How many horseshoes did Silas forge?`,
        },
        expression: '',
        expected: { kind: 'integer', numberValue: packs * perPack },
        hint: { de: `Rechne ${packs} · ${perPack}!`, en: `Multiply ${packs} × ${perPack}!` },
        expectedSeconds: 14,
      };
    }
    const packs = randInt(4, 8);
    const perPack = randInt(5, 9);
    const extra = randInt(3, 8);
    return {
      riddleStyle: 'word-problem',
      prompt: {
        de: `Barnabas trägt ${packs} Tabletts mit je ${perPack} Mondkeksen heraus — und trägt noch ${extra} extra Kekse für Lumia auf einem kleinen Teller! Wie viele Kekse sind es zusammen?`,
        en: `Barnabas carries out ${packs} trays with ${perPack} moon-cookies each — plus ${extra} extra cookies on a tiny plate for Lumia! How many cookies altogether?`,
      },
      expression: '',
      expected: { kind: 'integer', numberValue: packs * perPack + extra },
      hint: { de: `Erst die Tabletts (${packs} · ${perPack} = ${packs * perPack}), dann + ${extra}!`, en: `Trays first (${packs} × ${perPack} = ${packs * perPack}), then + ${extra}!` },
      expectedSeconds: 17,
    };
  },

  'g2-div-rem': (intensity) => {
    if (intensity === -1) {
      const kids = pickOne([2, 3, 4]);
      const each = randInt(3, 6);
      const total = kids * each;
      return {
        riddleStyle: 'word-problem',
        prompt: {
          de: `Barnabas verteilt ${total} Mondkekse genau gerecht an ${kids} Kätzchen (es bleibt nichts übrig). Wie viele Kekse bekommt jedes Kätzchen?`,
          en: `Barnabas shares ${total} moon-cookies evenly among ${kids} kittens (none left over). How many cookies does each kitten get?`,
        },
        expression: '',
        expected: { kind: 'integer', numberValue: each },
        hint: { de: `Welche Zahl mal ${kids} ergibt ${total}?`, en: `What number times ${kids} makes ${total}?` },
        expectedSeconds: 12,
      };
    }
    const kids = intensity === 0 ? randInt(3, 5) : intensity === 1 ? randInt(4, 7) : randInt(6, 9);
    const each = intensity === 0 ? randInt(3, 6) : intensity === 1 ? randInt(4, 8) : randInt(5, 9);
    const rem = randInt(1, kids - 1);
    const total = kids * each + rem;
    return {
      riddleStyle: 'word-problem',
      prompt: {
        de: `In der Taverne verteilt Barnabas ${total} warme Mondkekse gerecht an ${kids} hungrige Kätzchen. Wie viele Kekse bekommt jedes Kätzchen, und wie viele bleiben auf dem Teller übrig?`,
        en: `At The Black Cat Tavern, Barnabas shares ${total} warm moon-cookies equally among ${kids} hungry kittens. How many does each kitten get, and how many are left on the plate?`,
      },
      expression: '',
      expected: { kind: 'remainder', quotient: each, remainder: rem },
      hint: { de: `${each} · ${kids} = ${each * kids}. Wie viele fehlen bis ${total}?`, en: `${each} × ${kids} = ${each * kids}. How many left to ${total}?` },
      expectedSeconds: 17,
    };
  },

  'g2-time': (intensity) => {
    if (intensity === -1) {
      const hrs = randInt(1, 3);
      return {
        riddleStyle: 'word-problem',
        prompt: {
          de: `Ollies Nachtwache im Schattenwald dauert genau ${hrs} volle Stunde(n). Wie viele Minuten sind das?`,
          en: `Ollie’s night watch in the Shadow Woods lasts exactly ${hrs} full hour(s). How many minutes is that?`,
        },
        expression: '',
        expected: { kind: 'integer', numberValue: hrs * 60, unit: 'min' },
        hint: { de: `1 Stunde hat 60 Minuten → ${hrs} · 60!`, en: `1 hour has 60 minutes → ${hrs} × 60!` },
        expectedSeconds: 11,
      };
    }
    if (intensity === 0) {
      const startH = randInt(18, 21);
      const startM = pickOne([0, 15, 30]);
      const dur = pickOne([15, 30, 45]);
      const endTotal = startH * 60 + startM + dur;
      const fmt = (t: number) => `${String(Math.floor(t / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`;
      return {
        riddleStyle: 'word-problem',
        prompt: {
          de: `Morganna setzt um ${fmt(startH * 60 + startM)} Uhr einen Leuchttrank auf. Um ${fmt(endTotal)} Uhr ist der Trank fertig! Wie viele Minuten hat er gebrodelt?`,
          en: `Morganna starts brewing a glow-potion at ${fmt(startH * 60 + startM)}. By ${fmt(endTotal)}, the potion is ready! How many minutes did it bubble?`,
        },
        expression: '',
        expected: { kind: 'integer', numberValue: dur, unit: 'min' },
        hint: { de: `Zähle die Minuten von ${fmt(startH * 60 + startM)} bis ${fmt(endTotal)}!`, en: `Count the minutes from ${fmt(startH * 60 + startM)} to ${fmt(endTotal)}!` },
        expectedSeconds: 14,
      };
    }
    const hrs = intensity === 1 ? 1 : 2;
    const extraMin = pickOne([15, 20, 30, 45]);
    return {
      riddleStyle: 'word-problem',
      prompt: {
        de: `Kapitän Vanders Mondfahrt über die Flüster-Docks dauert ${hrs} Stunde(n) und ${extraMin} Minuten. Wie viele Minuten dauert die Fahrt insgesamt?`,
        en: `Captain Vander’s moonlit voyage across Whispering Docks takes ${hrs} hour(s) and ${extraMin} minutes. How many minutes is the whole trip?`,
      },
      expression: '',
      expected: { kind: 'integer', numberValue: hrs * 60 + extraMin, unit: 'min' },
      hint: { de: `${hrs} h = ${hrs * 60} min, dann + ${extraMin} min!`, en: `${hrs} h = ${hrs * 60} min, then + ${extraMin} min!` },
      expectedSeconds: 15,
    };
  },

  'g2-money': (intensity) => {
    if (intensity === -1) {
      const c1 = randInt(3, 8);
      const c2 = randInt(2, 7);
      return {
        riddleStyle: 'word-problem',
        prompt: {
          de: `In Pips Boutique kostet ein Sternenhut ${c1} € und eine Mondschleife ${c2} €. Wie viel kosten beide zusammen?`,
          en: `At Pip’s Boutique, a Starlight Hat costs ${c1} € and a Moon Bow costs ${c2} €. How much do both cost together?`,
        },
        expression: '',
        expected: { kind: 'integer', numberValue: c1 + c2, unit: '€' },
        hint: { de: `Zähle beide Preise zusammen: ${c1} + ${c2}!`, en: `Add both prices: ${c1} + ${c2}!` },
        expectedSeconds: 11,
      };
    }
    if (intensity === 0) {
      const c1 = randInt(4, 9);
      const c2 = randInt(3, 8);
      return {
        riddleStyle: 'word-problem',
        prompt: {
          de: `In Pips Boutique kaufst du einen Sternenhut für ${c1} € und einen Mondschal für ${c2} €. Du bezahlst bei Pip mit einem 20-€-Schein. Wie viel Rückgeld bekommst du?`,
          en: `At Pip’s Boutique, you buy a Starlight Hat for ${c1} € and a Moon Scarf for ${c2} €. You hand Pip a 20 € note. How much change do you get back?`,
        },
        expression: '',
        expected: { kind: 'integer', numberValue: 20 - c1 - c2, unit: '€' },
        hint: { de: `Erst zusammenzählen (${c1 + c2} €), dann von 20 € abziehen!`, en: `Add the items (${c1 + c2} €), then subtract from 20 €!` },
        expectedSeconds: 16,
      };
    }
    if (intensity === 1) {
      const eur = randInt(2, 6);
      const ct = pickOne([15, 25, 40, 50, 75, 85]);
      return {
        riddleStyle: 'word-problem',
        prompt: {
          de: `Ein kleines Glitzer-Elixier bei Morganna kostet ${eur} € und ${ct} Cent. Wie viele Cent sind das insgesamt?`,
          en: `A tiny sparkle elixir at Morganna’s shop costs ${eur} € and ${ct} cents. How many cents is that in total?`,
        },
        expression: '',
        expected: { kind: 'integer', numberValue: eur * 100 + ct, unit: 'ct' },
        hint: { de: `1 € = 100 ct → ${eur * 100} + ${ct}!`, en: `1 € = 100 ct → ${eur * 100} + ${ct}!` },
        expectedSeconds: 14,
      };
    }
    const priceCt = pickOne([125, 140, 165, 235, 270]);
    const paidEur = priceCt < 200 ? 2 : 3;
    return {
      riddleStyle: 'word-problem',
      prompt: {
        de: `Du kaufst bei Barnabas eine Tasse Sternenmilch für ${priceCt} Cent und zahlst mit ${paidEur} €. Wie viele Cent Rückgeld bekommst du?`,
        en: `You buy a mug of star-milk from Barnabas for ${priceCt} cents and pay with ${paidEur} €. How many cents change do you get back?`,
      },
      expression: '',
      expected: { kind: 'integer', numberValue: paidEur * 100 - priceCt, unit: 'ct' },
      hint: { de: `${paidEur} € = ${paidEur * 100} ct. Ziehe ${priceCt} ct ab!`, en: `${paidEur} € = ${paidEur * 100} ct. Subtract ${priceCt} ct!` },
      expectedSeconds: 18,
    };
  },

  'g2-dice-tally': (intensity) => {
    if (intensity <= 0) {
      const bundles = intensity === -1 ? randInt(2, 4) : randInt(4, 7);
      const extra = randInt(1, 4);
      const total = bundles * 5 + extra;
      return {
        riddleStyle: 'word-problem',
        prompt: {
          de: `Toby führt am Brunnen eine Strichliste für alle vorbeilaufenden Katzen: Er hat schon ${bundles} volle Fünfer-Bündel und ${extra} einzelne Striche! Wie viele Katzen waren da?`,
          en: `Toby keeps a tally by the fountain of every cat walking past: he already has ${bundles} full bundles of 5 and ${extra} single marks! How many cats walked by?`,
        },
        expression: '',
        expected: { kind: 'integer', numberValue: total },
        hint: { de: `${bundles} Fünfer-Bündel sind ${bundles * 5}, dann + ${extra}!`, en: `${bundles} bundles of 5 make ${bundles * 5}, then + ${extra}!` },
        diagram: { kind: 'tally-marks', count: total },
        expectedSeconds: 13,
      };
    }
    const b1 = intensity === 1 ? randInt(2, 4) : randInt(4, 7);
    const e1 = randInt(1, 4);
    const b2 = intensity === 1 ? randInt(1, 3) : randInt(3, 6);
    const e2 = randInt(1, 4);
    const total = b1 * 5 + e1 + b2 * 5 + e2;
    return {
      riddleStyle: 'word-problem',
      prompt: {
        de: `Auf dem Laternenfest zählt Lumia Besucher: Am Nordtor sind es ${b1} Fünfer-Bündel plus ${e1} Striche, am Hafen ${b2} Fünfer-Bündel plus ${e2} Striche. Wie viele Gäste sind insgesamt da?`,
        en: `At the Lantern Festival, Lumia tallies guests: ${b1} bundles of 5 plus ${e1} marks at the North Gate, and ${b2} bundles of 5 plus ${e2} marks at the Harbor. How many guests altogether?`,
      },
      expression: '',
      expected: { kind: 'integer', numberValue: total },
      hint: { de: `Nordtor = ${b1 * 5 + e1}, Hafen = ${b2 * 5 + e2}. Zähle beide zusammen!`, en: `North Gate = ${b1 * 5 + e1}, Harbor = ${b2 * 5 + e2}. Add both!` },
      expectedSeconds: 18,
    };
  },

  'g2-marble-chance': (intensity) => {
    const red =
      intensity === -1
        ? randInt(2, 6)
        : intensity === 0
          ? randInt(3, 9)
          : intensity === 1
            ? randInt(10, 18)
            : randInt(16, 28);
    const blue =
      Math.random() < 0.25
        ? red
        : intensity === -1
          ? Math.max(1, red + pickOne([-3, -2, 2, 3]))
          : intensity === 0
            ? randInt(2, 9)
            : Math.max(6, red + pickOne([-4, -3, -2, -1, 1, 2, 3, 4]));
    const op = red > blue ? '>' : red < blue ? '<' : '=';
    return {
      riddleStyle: 'word-problem',
      prompt: {
        de: `In Griseldas Zauberbeutel liegen ${red} rote und ${blue} blaue Glasmurmeln. Vergleiche die Chance auf Rot mit der Chance auf Blau (<, = oder >)!`,
        en: `Inside Griselda’s magic pouch are ${red} red and ${blue} blue glass marbles. Compare the chance of picking Red vs. Blue (<, =, or >)!`,
      },
      expression: '',
      expected: { kind: 'compare', compareOp: op },
      hint: { de: `Mehr Murmeln einer Farbe = größere Chance! Vergleiche ${red} mit ${blue}.`, en: `More marbles of a color = higher chance! Compare ${red} and ${blue}.` },
      diagram: { kind: 'marble-bag', red, blue },
      expectedSeconds: 12,
    };
  },

  'g2-tiling-area': (intensity) => {
    if (intensity === -1) {
      const w = randInt(2, 4);
      const h = randInt(2, 4);
      return {
        riddleStyle: 'word-problem',
        prompt: {
          de: `Vor Tobys Brunnen liegen ${h} ordentliche Reihen mit je ${w} kleinen Mondstein-Fliesen. Wie viele Fliesen sind es insgesamt?`,
          en: `In front of Toby’s fountain sit ${h} neat rows of ${w} small moonstone tiles each. How many tiles are there altogether?`,
        },
        expression: '',
        expected: { kind: 'integer', numberValue: w * h },
        hint: { de: `${h} Reihen mal ${w} Fliesen!`, en: `${h} rows times ${w} tiles!` },
        expectedSeconds: 11,
      };
    }
    const w = intensity === 0 ? randInt(3, 5) : intensity === 1 ? randInt(4, 6) : randInt(5, 8);
    const h = intensity === 0 ? randInt(2, 4) : intensity === 1 ? randInt(3, 5) : randInt(4, 6);
    const cut = intensity === 0 ? randInt(1, 2) : randInt(2, Math.min(5, w - 1));
    return {
      riddleStyle: 'word-problem',
      prompt: {
        de: `Auf dem Burgplatz rund um Tobys Brunnen liegen ${h} Reihen mit je ${w} Mondstein-Fliesen — aber ${cut} Fliesen wurden für leuchtende Waldblumen herausgenommen. Wie viele Fliesen liegen noch dort?`,
        en: `Around Toby’s fountain in Citadel Square, there are ${h} rows of ${w} moonstone tiles — except ${cut} tiles were removed to plant glowing forest flowers. How many tiles remain?`,
      },
      expression: '',
      expected: { kind: 'integer', numberValue: w * h - cut },
      hint: { de: `Volles Rechteck: ${h} · ${w} = ${h * w}. Jetzt − ${cut}!`, en: `Full rectangle: ${h} × ${w} = ${h * w}. Now subtract ${cut}!` },
      expectedSeconds: 16,
    };
  },

  // ==================== GRADE 3 (8 spells) ====================
  'g3-round-place': (intensity) => {
    if (intensity === -1) {
      const h = randInt(2, 8);
      const t = randInt(1, 8);
      const o = randInt(1, 9);
      return {
        riddleStyle: 'word-problem',
        prompt: {
          de: `In Mortimers Schatztruhe liegen ${h} Hunderter-Säcke, ${t} Zehner-Beutel und ${o} einzelne Sternenmünzen. Wie viele Münzen sind das zusammen?`,
          en: `Inside Mortimer’s chest are ${h} sacks of 100 coins, ${t} pouches of 10, and ${o} loose star-coins. How many coins altogether?`,
        },
        expression: '',
        expected: { kind: 'integer', numberValue: h * 100 + t * 10 + o },
        hint: { de: `Setze Hunderter, Zehner und Einer zusammen: ${h * 100} + ${t * 10} + ${o}!`, en: `Combine hundreds, tens, and ones: ${h * 100} + ${t * 10} + ${o}!` },
        expectedSeconds: 12,
      };
    }
    if (intensity === 0) {
      const n = randInt(22, 97);
      const rounded = Math.round(n / 10) * 10;
      return {
        riddleStyle: 'word-problem',
        prompt: {
          de: `Ollie hat genau ${n} Glühkäfer gezählt, aber für sein Laternenbuch rundet er auf volle Zehner! Welche Zahl schreibt Ollie auf?`,
          en: `Ollie counted exactly ${n} glow-beetles, and rounds to the nearest ten for his Lantern Log! What number does Ollie write down?`,
        },
        expression: '',
        expected: { kind: 'integer', numberValue: rounded },
        hint: { de: `Schau auf die Einerziffer ${n % 10}: ab 5 aufrunden, sonst abrunden!`, en: `Check the ones digit ${n % 10}: 5 or up rounds up, 0–4 rounds down!` },
        expectedSeconds: 12,
      };
    }
    const n = intensity === 1 ? randInt(125, 685) : randInt(315, 949);
    const rounded = Math.round(n / 100) * 100;
    return {
      riddleStyle: 'word-problem',
      prompt: {
        de: `Zum großen Mondfest kamen genau ${n} Besucher in die Altstadt! Der Stadtschreiber rundet die Besucherzahl auf volle Hunderter. Was schreibt er auf das Plakat?`,
        en: `Exactly ${n} visitors came to Old Town for the Moon Festival! The town crier rounds the crowd to the nearest hundred. What number goes on the poster?`,
      },
      expression: '',
      expected: { kind: 'integer', numberValue: rounded },
      hint: { de: `Schau auf die Zehnerziffer ${Math.floor((n % 100) / 10)}: ab 5 aufrunden!`, en: `Look at the tens digit ${Math.floor((n % 100) / 10)}: 5+ rounds up!` },
      expectedSeconds: 14,
    };
  },

  'g3-add-1000': (intensity) => {
    const a =
      intensity === -1
        ? randInt(1, 4) * 100 + randInt(1, 4) * 10
        : intensity === 0
          ? randInt(14, 45) * 10
          : intensity === 1
            ? randInt(165, 480)
            : randInt(285, 595);
    const b =
      intensity === -1
        ? randInt(1, 3) * 100 + randInt(1, 4) * 10
        : intensity === 0
          ? randInt(12, 42) * 10
          : intensity === 1
            ? randInt(135, 390)
            : randInt(248, 395);
    return {
      riddleStyle: 'word-problem',
      prompt: {
        de: `Für die Reparatur der Mondlaterne sammelt Morganna ${a} Funkenstaub-Körnchen und Griselda bringt noch ${b} Körnchen aus der Hexenhütte! Wie viele Körnchen sind es insgesamt?`,
        en: `To repair the Moon-Lantern, Morganna gathers ${a} grains of spark-dust and Griselda brings ${b} more grains from the Witch’s Hut! How many grains altogether?`,
      },
      expression: '',
      expected: { kind: 'integer', numberValue: a + b },
      hint: { de: `Addiere erst die Hunderter, dann die Zehner, dann die Einer!`, en: `Add hundreds first, then tens, then ones!` },
      expectedSeconds: 17,
    };
  },

  'g3-written-sub': (intensity) => {
    if (intensity <= 0) {
      const total = intensity === -1 ? randInt(320, 650) : randInt(480, 860);
      const borrowed = intensity === -1 ? randInt(110, 210) : randInt(145, 340);
      return {
        riddleStyle: 'word-problem',
        prompt: {
          de: `In Ollies Laternen-Turm lagern ${total} alte Zauberrollen. Die Waldeulen leihen sich ${borrowed} Rollen zum Üben aus. Wie viele Zauberrollen liegen noch im Turm?`,
          en: `Ollie’s Lantern Tower holds ${total} ancient spell scrolls. The woodland owls borrow ${borrowed} scrolls for practice. How many scrolls remain in the tower?`,
        },
        expression: '',
        expected: { kind: 'integer', numberValue: total - borrowed },
        hint: { de: `Ziehe ${borrowed} schrittweise oder schriftlich von ${total} ab!`, en: `Subtract ${borrowed} from ${total} step by step!` },
        expectedSeconds: 18,
      };
    }
    const total = intensity === 1 ? randInt(520, 820) : randInt(720, 980);
    const day1 = intensity === 1 ? randInt(125, 220) : randInt(185, 315);
    const day2 = intensity === 1 ? randInt(110, 195) : randInt(165, 295);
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

  'g3-semi-mult': (intensity) => {
    const f =
      intensity === -1
        ? pickOne([2, 3, 4])
        : intensity === 0
          ? randInt(3, 6)
          : intensity === 1
            ? randInt(4, 8)
            : randInt(6, 9);
    const n =
      intensity === -1
        ? randInt(12, 24)
        : intensity === 0
          ? randInt(23, 48)
          : intensity === 1
            ? randInt(34, 78)
            : randInt(115, 245);
    return {
      riddleStyle: 'word-problem',
      prompt: {
        de: `Für die Stadtbeleuchtung liefert Silas ${f} Kisten mit je ${n} funkelnden Laternen-Haken! Wie viele Haken hat Silas insgesamt geschmiedet?`,
        en: `For the town lanterns, Silas delivers ${f} crates holding ${n} iron lantern-hooks each! How many hooks did Silas forge altogether?`,
      },
      expression: '',
      expected: { kind: 'integer', numberValue: f * n },
      hint: { de: `Zerlege ${n} nach Stellenwerten und rechne Stück für Stück mal ${f}!`, en: `Split ${n} by place value and multiply each part by ${f}!` },
      expectedSeconds: 18,
    };
  },

  'g3-units': (intensity) => {
    if (intensity === -1) {
      const m = randInt(2, 6);
      const cm = pickOne([10, 25, 40, 50, 75]);
      return {
        riddleStyle: 'word-problem',
        prompt: {
          de: `Pip misst ein glitzerndes Zauberband ab: Es ist ${m} m und ${cm} cm lang. Wie viele Zentimeter (cm) sind das insgesamt?`,
          en: `Pip measures a sparkling magic ribbon: it is ${m} m and ${cm} cm long. How many centimeters (cm) is that altogether?`,
        },
        expression: '',
        expected: { kind: 'integer', numberValue: m * 100 + cm, unit: 'cm' },
        hint: { de: `1 m = 100 cm → ${m * 100} + ${cm}!`, en: `1 m = 100 cm → ${m * 100} + ${cm}!` },
        expectedSeconds: 13,
      };
    }
    if (intensity === 0) {
      const bags = randInt(2, 4);
      const bagG = 250;
      const extraG = pickOne([250, 500]);
      return {
        riddleStyle: 'word-problem',
        prompt: {
          de: `In Morgannas Trank-Apotheke liegen ${bags} Beutel Mondkraut zu je ${bagG} g und noch ${extraG} g Glitzerstaub im Korb. Wie viele Gramm (g) wiegen alle Zutaten zusammen?`,
          en: `In Morganna’s Potion Apothecary, her basket holds ${bags} pouches of moon-herbs at ${bagG} g each plus ${extraG} g of stardust. How many grams (g) altogether?`,
        },
        expression: '',
        expected: { kind: 'integer', numberValue: bags * bagG + extraG, unit: 'g' },
        hint: { de: `${bags} · 250 g = ${bags * bagG} g, dann + ${extraG} g!`, en: `${bags} × 250 g = ${bags * bagG} g, then + ${extraG} g!` },
        expectedSeconds: 17,
      };
    }
    const kg = intensity === 1 ? randInt(1, 3) : randInt(2, 5);
    const g = pickOne([150, 250, 350, 450, 750]);
    const extra = intensity === 2 ? pickOne([200, 300, 500]) : 0;
    return {
      riddleStyle: 'word-problem',
      prompt: {
        de:
          extra > 0
            ? `Griseldas Riesenkürbis wiegt ${kg} kg ${g} g, und der kleine Nachbarkürbis wiegt ${extra} g. Wie viele Gramm (g) wiegen beide zusammen?`
            : `Griseldas Leuchtkürbis wiegt genau ${kg} kg und ${g} g! Wie viele Gramm (g) zeigt die Waage an?`,
        en:
          extra > 0
            ? `Griselda’s giant pumpkin weighs ${kg} kg ${g} g, and the smaller pumpkin next to it weighs ${extra} g. How many grams (g) do both weigh together?`
            : `Griselda’s glowing pumpkin weighs exactly ${kg} kg and ${g} g! How many grams (g) does the scale show?`,
      },
      expression: '',
      expected: { kind: 'integer', numberValue: kg * 1000 + g + extra, unit: 'g' },
      hint: { de: `1 kg = 1000 g → ${kg * 1000} g + ${g} g${extra ? ` + ${extra} g` : ''}!`, en: `1 kg = 1000 g → ${kg * 1000} g + ${g} g${extra ? ` + ${extra} g` : ''}!` },
      expectedSeconds: 18,
    };
  },

  'g3-symmetry-grid': (intensity) => {
    if (intensity <= 0) {
      const shapes =
        intensity === -1
          ? [
              { de: 'gleichschenkligen Dreieck-Wimpel', en: 'isosceles triangle banner', axes: 1 },
              { de: 'rechteckigen Gasthaus-Schild', en: 'rectangular tavern sign', axes: 2 },
            ]
          : [
              { de: 'gleichseitigen Dreieck-Amulett', en: 'equilateral triangle amulet', axes: 3 },
              { de: 'quadratischen Mondfenster', en: 'square moon-window', axes: 4 },
            ];
      const sh = pickOne(shapes);
      return {
        riddleStyle: 'word-problem',
        prompt: {
          de: `Lumia faltet Papier-Vorlagen für Pips ${sh.de}. Wie viele Spiegelachsen hat diese Figur?`,
          en: `Lumia folds paper templates for Pip’s ${sh.en}. How many lines of symmetry does that shape have?`,
        },
        expression: '',
        expected: { kind: 'integer', numberValue: sh.axes },
        hint: { de: `Überlege, auf wie viele Arten du die Figur genau deckungsgleich falten kannst!`, en: `Think how many ways you can fold the shape so both halves match exactly!` },
        expectedSeconds: 13,
      };
    }
    const mirror = intensity === 1 ? 5 : pickOne([6, 7, 8]);
    const dist = randInt(1, mirror - 1);
    const px = intensity === 1 ? mirror - dist : mirror + dist;
    const ans = 2 * mirror - px;
    return {
      riddleStyle: 'word-problem',
      prompt: {
        de: `Am spiegelglatten Brunnenwasser verläuft die Spiegelachse genau bei Spalte ${mirror}. Dein Kätzchen entdeckt eine funkelnde Rune bei Spalte ${px}. In welcher Spalte erscheint ihr Spiegelbild?`,
        en: `Across the glassy fountain water, the mirror line runs straight along column ${mirror}. Your kitten spots a glowing rune at column ${px}. Which column holds its reflection?`,
      },
      expression: '',
      expected: { kind: 'integer', numberValue: ans },
      hint: { de: `Der Abstand zur Spiegelachse (${mirror}) ist ${dist} — geh genauso weit auf die andere Seite!`, en: `Distance to the mirror line (${mirror}) is ${dist} — step the same distance to the other side!` },
      expectedSeconds: 16,
    };
  },

  'g3-solids-3d': (intensity) => {
    const items: Record<IntensityLevel, { de: string; en: string; ans: number; hintDe: string; hintEn: string }> = {
      '-1': {
        de: 'Mortimer poliert einen großen magischen Würfel-Altar. Wie viele quadratische Flächen hat ein Würfel insgesamt?',
        en: 'Mortimer polishes a grand magic cube pedestal. How many square faces does a cube have in total?',
        ans: 6,
        hintDe: 'Oben, unten und vier Seiten rundherum!',
        hintEn: 'Top, bottom, and four sides all around!',
      },
      '0': {
        de: 'Silas verziert jede Ecke einer würfelförmigen Schatzkiste mit einem kleinen Goldnagel. Wie viele Ecken hat ein Würfel?',
        en: 'Silas decorates every corner of a cube-shaped treasure chest with a tiny gold stud. How many vertices (corners) does a cube have?',
        ans: 8,
        hintDe: '4 Ecken oben und 4 Ecken unten!',
        hintEn: '4 corners on top and 4 corners on the bottom!',
      },
      '1': {
        de: 'Pip klebt ein goldenes Leuchtband auf jede einzelne Kante einer quaderförmigen Hut-Schachtel! Wie viele Kanten hat ein Quader?',
        en: 'Pip glues glowing gold ribbon along every single edge of a rectangular hat-box! How many edges does a cuboid have?',
        ans: 12,
        hintDe: '4 Kanten oben, 4 unten und 4 senkrecht an den Seiten!',
        hintEn: '4 edges on top, 4 on the bottom, and 4 vertical edges!',
      },
      '2': {
        de: 'Im Alten Friedhof steht eine quadratische Stein-Pyramide. Wie viele Kanten laufen an dieser Pyramide insgesamt entlang (Grundfläche plus schräge Seiten)?',
        en: 'In the Old Graveyard stands a square-based stone pyramid. How many edges does this pyramid have in total (base plus slanted sides)?',
        ans: 8,
        hintDe: '4 Kanten am quadratischen Boden plus 4 schräge Kanten hinauf zur Spitze!',
        hintEn: '4 edges around the square base plus 4 slanted edges up to the apex!',
      },
    };
    const item = items[intensity];
    return {
      riddleStyle: 'word-problem',
      prompt: { de: item.de, en: item.en },
      expression: '',
      expected: { kind: 'integer', numberValue: item.ans },
      hint: { de: item.hintDe, en: item.hintEn },
      expectedSeconds: 13,
    };
  },

  'g3-balance-intro': (intensity) => {
    if (intensity === -1) {
      const x = randInt(4, 11);
      const b = randInt(2, 7);
      const total = x + b;
      return {
        riddleStyle: 'word-problem',
        prompt: {
          de: `In einer geheimen Schatzkiste im Schattenwald funkeln x Sternenmünzen. Ollie legt ${b} weitere Münzen hinein — jetzt sind es genau ${total}! Schreibe zuerst die Gleichung auf und löse sie dann auf der Waage!`,
          en: `Inside a hidden chest in Shadow Woods, x star-coins are gleaming. Ollie drops in ${b} more coins — now there are exactly ${total}! Write the equation first, then solve it on the scale!`,
        },
        expression: '✍️  ? = ?   →   ⚖️  x = ?',
        expected: {
          kind: 'equation',
          equationSpec: {
            left: [
              { kind: 'x', coeff: 1 },
              { kind: 'const', value: b },
            ],
            right: [{ kind: 'const', value: total }],
            targetX: x,
            autoGuided: true,
            requireWriteFirst: true,
            sampleEquation: `x + ${b} = ${total}`,
          },
        },
        hint: {
          de: `Kiste (x) plus ${b} ergibt ${total}: x + ${b} = ${total}!`,
          en: `Chest (x) plus ${b} equals ${total}: x + ${b} = ${total}!`,
        },
        expectedSeconds: 24,
      };
    }
    if (intensity === 0) {
      const x = randInt(8, 18);
      const b = randInt(3, 7);
      const left = x - b;
      return {
        riddleStyle: 'word-problem',
        prompt: {
          de: `Lumia hatte x Zauberbeeren im Körbchen. Sie verschenkt ${b} Beeren an Bramble und hat noch genau ${left} Beeren übrig! Schreibe die Gleichung auf und löse sie auf der Waage!`,
          en: `Lumia had x magic berries in her basket. She shares ${b} berries with Bramble and has exactly ${left} berries left! Write the equation and solve it on the scale!`,
        },
        expression: '✍️  ? = ?   →   ⚖️  x = ?',
        expected: {
          kind: 'equation',
          equationSpec: {
            left: [
              { kind: 'x', coeff: 1 },
              { kind: 'const', value: -b },
            ],
            right: [{ kind: 'const', value: left }],
            targetX: x,
            autoGuided: true,
            requireWriteFirst: true,
            sampleEquation: `x - ${b} = ${left}`,
          },
        },
        hint: {
          de: `Anfangs (x) minus ${b} ergibt ${left}: x − ${b} = ${left}!`,
          en: `Start (x) minus ${b} equals ${left}: x − ${b} = ${left}!`,
        },
        expectedSeconds: 26,
      };
    }
    if (intensity === 1) {
      const a = randInt(3, 6);
      const x = randInt(3, 9);
      const total = a * x;
      return {
        riddleStyle: 'word-problem',
        prompt: {
          de: `Barnabas füllt ${a} identische Zauber-Beutel mit jeweils x Mondkeksen — zusammen sind es genau ${total} Kekse! Schreibe die Gleichung auf und löse sie auf der Waage!`,
          en: `Barnabas fills ${a} identical magic bags with x moon-cookies each — making ${total} cookies in total! Write the equation and solve it on the scale!`,
        },
        expression: '✍️  ? = ?   →   ⚖️  x = ?',
        expected: {
          kind: 'equation',
          equationSpec: {
            left: [{ kind: 'x', coeff: a }],
            right: [{ kind: 'const', value: total }],
            targetX: x,
            requireWriteFirst: true,
            sampleEquation: `${a}x = ${total}`,
          },
        },
        hint: {
          de: `${a} Beutel mal x ergibt ${total}: ${a}x = ${total}!`,
          en: `${a} bags times x equals ${total}: ${a}x = ${total}!`,
        },
        expectedSeconds: 26,
      };
    }
    const a = randInt(2, 4);
    const x = randInt(4, 10);
    const b = randInt(3, 8);
    const rhs = a * x - b;
    return {
      riddleStyle: 'word-problem',
      prompt: {
        de: `Morganna nimmt ${a} gleich schwere Fläschchen (je x g) und schüttet ${b} g davon wieder aus — die Waage zeigt danach genau ${rhs} g! Schreibe die Gleichung auf und löse sie auf der Waage!`,
        en: `Morganna places ${a} identical potion vials (x g each) on her scale, then pours out ${b} g — leaving exactly ${rhs} g! Write the equation and solve it on the scale!`,
      },
      expression: '✍️  ? = ?   →   ⚖️  x = ?',
      expected: {
        kind: 'equation',
        equationSpec: {
          left: [
            { kind: 'x', coeff: a },
            { kind: 'const', value: -b },
          ],
          right: [{ kind: 'const', value: rhs }],
          targetX: x,
          requireWriteFirst: true,
          sampleEquation: `${a}x - ${b} = ${rhs}`,
        },
      },
      hint: {
        de: `${a} Fläschchen (${a}x) minus ${b} ergibt ${rhs}: ${a}x − ${b} = ${rhs}!`,
        en: `${a} vials (${a}x) minus ${b} equals ${rhs}: ${a}x − ${b} = ${rhs}!`,
      },
      expectedSeconds: 30,
    };
  },

  // ==================== GRADE 4 (7 spells) ====================
  'g4-million-place': (intensity) => {
    if (intensity === -1) {
      const a = randInt(2, 6) * 1000;
      const b = randInt(2, 5) * 1000;
      return {
        riddleStyle: 'word-problem',
        prompt: {
          de: `In der oberen Schatzkammer der Zitadelle funkeln ${a} Sternenfunken, und in der unteren noch ${b} Funken. Wie viele Sternenfunken liegen insgesamt dort?`,
          en: `In the Citadel’s upper vault gleam ${a} Starlight Sparks, and ${b} more in the lower vault. How many Starlight Sparks altogether?`,
        },
        expression: '',
        expected: { kind: 'integer', numberValue: a + b },
        hint: { de: `Rechne ${a / 1000} + ${b / 1000} Tausend!`, en: `Add ${a / 1000} + ${b / 1000} thousand!` },
        expectedSeconds: 13,
      };
    }
    if (intensity === 0) {
      const a = randInt(15, 45) * 1000;
      const b = randInt(12, 38) * 1000;
      return {
        riddleStyle: 'word-problem',
        prompt: {
          de: `Die große Laternen-Kette von den Flüster-Docks bis zur Altstadt zählt ${a} Lichtpunkte, und der Schattenwald trägt ${b} Lichtpunkte bei. Wie viele Lichtpunkte leuchten insgesamt?`,
          en: `The lantern chain from Whispering Docks to Old Town holds ${a} glowing lights, and Shadow Woods adds ${b} more. How many lights glow in total?`,
        },
        expression: '',
        expected: { kind: 'integer', numberValue: a + b },
        hint: { de: `${a / 1000} Tausend + ${b / 1000} Tausend!`, en: `${a / 1000} thousand + ${b / 1000} thousand!` },
        expectedSeconds: 15,
      };
    }
    const target = intensity === 1 ? 100000 : 1000000;
    const step = intensity === 1 ? 5000 : 50000;
    const part = randInt(2, target / step - 2) * step;
    return {
      riddleStyle: 'word-problem',
      prompt: {
        de: `Um den großen Schutzschild der Stadt voll aufzuladen, braucht Lumia genau ${target === 100000 ? '100.000' : '1.000.000'} Mondfunken. ${part} Funken leuchten schon! Wie viele fehlen noch?`,
        en: `To fully charge Old Town’s protective shield, Lumia needs exactly ${target.toLocaleString('en-US')} moon-sparks. ${part.toLocaleString('en-US')} are already glowing! How many more are needed?`,
      },
      expression: '',
      expected: { kind: 'integer', numberValue: target - part },
      hint: { de: `Wie viele Tausend fehlen von ${part / 1000} Tausend bis ${target / 1000} Tausend?`, en: `How many thousands from ${part / 1000}k up to ${target / 1000}k?` },
      expectedSeconds: 16,
    };
  },

  'g4-area-perim': (intensity) => {
    if (intensity === -1) {
      const w = randInt(4, 9);
      const h = randInt(3, 7);
      return {
        riddleStyle: 'word-problem',
        prompt: {
          de: `Griseldas kleines Kräuterbeet ist ${w} m lang und ${h} m breit. Wie viele Quadratmeter (m²) Fläche hat das Beet?`,
          en: `Griselda’s little herb patch is ${w} m long and ${h} m wide. How many square meters (m²) is its area?`,
        },
        expression: '',
        expected: { kind: 'integer', numberValue: w * h, unit: 'm²' },
        hint: { de: `Fläche = Länge mal Breite (${w} · ${h})!`, en: `Area = length × width (${w} × ${h})!` },
        expectedSeconds: 13,
      };
    }
    if (intensity === 0) {
      const w = randInt(6, 12);
      const h = randInt(4, 9);
      return {
        riddleStyle: 'word-problem',
        prompt: {
          de: `Igel Brombeer spannt eine leuchtende Lichterkette einmal komplett rund um den rechteckigen Garten (${w} m lang, ${h} m breit). Wie viele Meter Lichterkette braucht er?`,
          en: `Bramble the Hedgehog strings glowing fairy lights all the way around a rectangular garden (${w} m long, ${h} m wide). How many meters of lights does he need?`,
        },
        expression: '',
        expected: { kind: 'integer', numberValue: 2 * (w + h), unit: 'm' },
        hint: { de: `Umfang einmal rundherum: 2 · (${w} + ${h})!`, en: `Perimeter all around: 2 × (${w} + ${h})!` },
        expectedSeconds: 15,
      };
    }
    const w = intensity === 1 ? randInt(8, 13) : randInt(11, 18);
    const h = intensity === 1 ? randInt(5, 9) : randInt(7, 13);
    const gate = pickOne([2, 3, 4]);
    return {
      riddleStyle: 'word-problem',
      prompt: {
        de: `Griseldas rechteckiges Kürbisfeld hinter der Hexenhütte ist ${w} m lang und ${h} m breit. Igel Brombeer baut rundherum einen Holzzaun — aber für das schiefe Gartentor bleiben ${gate} m frei! Wie viele Meter Zaun braucht er?`,
        en: `Griselda’s rectangular pumpkin patch behind the Witch’s Hut is ${w} m long and ${h} m wide. Bramble builds a fence all around it, leaving a ${gate} m opening for the crooked wooden gate! How many meters of fence are needed?`,
      },
      expression: '',
      expected: { kind: 'integer', numberValue: 2 * (w + h) - gate, unit: 'm' },
      hint: { de: `Erst voller Umfang: 2 · (${w} + ${h}) = ${2 * (w + h)} m. Dann ${gate} m fürs Tor abziehen!`, en: `Full perimeter first: 2 × (${w} + ${h}) = ${2 * (w + h)} m. Then subtract ${gate} m for the gate!` },
      expectedSeconds: 20,
    };
  },

  'g4-big-div': (intensity) => {
    const perRow =
      intensity === -1
        ? pickOne([2, 3, 4])
        : intensity === 0
          ? randInt(3, 6)
          : intensity === 1
            ? randInt(4, 8)
            : randInt(5, 9);
    const rows =
      intensity === -1
        ? randInt(13, 28)
        : intensity === 0
          ? randInt(34, 86)
          : intensity === 1
            ? randInt(112, 228)
            : randInt(234, 520);
    const rem = intensity === 2 ? randInt(1, perRow - 1) : 0;
    const seats = perRow * rows + rem;
    return {
      riddleStyle: 'word-problem',
      prompt: {
        de:
          rem > 0
            ? `Für Lumias große Feen-Mathemagie-Prüfung stehen ${seats} leuchtende Pilzhocker bereit — immer ${perRow} Hocker pro Reihe! Wie viele volle Reihen entstehen, und wie viele Hocker bleiben als Rest übrig?`
            : `Für Lumias große Feen-Mathemagie-Prüfung stehen genau ${seats} leuchtende Pilzhocker in gleich langen Reihen mit je ${perRow} Hockern bereit. Wie viele Reihen wurden aufgestellt?`,
        en:
          rem > 0
            ? `For Lumia’s Fairy Mathmagic Exam, ${seats} glowing toadstool seats are set out — ${perRow} seats per row! How many full rows are formed, and how many seats are left over?`
            : `For Lumia’s big Fairy Mathmagic Exam, exactly ${seats} glowing toadstool seats are arranged in equal rows of ${perRow} seats each. How many rows are set up?`,
      },
      expression: '',
      expected: {
        kind: 'written-div',
        writtenDivSpec: { dividend: seats, divisor: perRow, quotient: rows, remainder: rem },
      },
      hint: { de: `Teile ${seats} schriftlich durch ${perRow}!`, en: `Divide ${seats} by ${perRow} step by step!` },
      expectedSeconds: intensity <= 0 ? 28 : 42,
    };
  },

  'g4-divisibility': (intensity) => {
    if (intensity === -1) {
      const d1 = randInt(1, 5);
      const d2 = randInt(1, 5);
      const d3 = randInt(1, 5);
      const num = d1 * 100 + d2 * 10 + d3;
      return {
        riddleStyle: 'word-problem',
        prompt: {
          de: `Um Kapitän Vanders Geheimtruhe zu öffnen, braucht dein Kätzchen die Quersumme der magischen Schlosszahl ${num}! Wie groß ist die Quersumme?`,
          en: `To unlock Captain Vander’s secret chest, your kitten needs the digit sum of the magic lock number ${num}! What is its digit sum?`,
        },
        expression: '',
        expected: { kind: 'integer', numberValue: d1 + d2 + d3 },
        hint: { de: `Addiere einfach alle einzelnen Ziffern: ${d1} + ${d2} + ${d3}!`, en: `Just add all the digits together: ${d1} + ${d2} + ${d3}!` },
        expectedSeconds: 12,
      };
    }
    if (intensity === 0) {
      const div = 3;
      const d1 = randInt(1, 6);
      const d2 = randInt(1, 6);
      const validDigits = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].filter((d) => (d1 + d2 + d) % div === 0);
      return {
        riddleStyle: 'word-problem',
        prompt: {
          de: `Auf einer alten Laternen-Rune steht die dreistellige Zahl „${d1}${d2}_“ — die letzte Ziffer ist verwischt! Die Zahl ist durch 3 teilbar. Welche Ziffer (0–9) passt in die Lücke?`,
          en: `An old lantern rune shows the 3-digit code “${d1}${d2}_” with its last digit smudged! The number is divisible by 3. Which digit (0–9) fits the blank?`,
        },
        expression: '',
        expected: { kind: 'integer', numberValue: validDigits[0], acceptedNumbers: validDigits },
        hint: {
          de: `Die Quersumme (${d1} + ${d2} + ?) muss durch 3 teilbar sein — es passt: ${validDigits.join(' oder ')}!`,
          en: `The digit sum (${d1} + ${d2} + ?) must be divisible by 3 — try: ${validDigits.join(' or ')}!`,
        },
        expectedSeconds: 16,
      };
    }
    const div = 9;
    const d1 = randInt(1, 7);
    const d2 = randInt(1, 7);
    if (intensity === 2) {
      const d3 = randInt(1, 7);
      const validDigits = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].filter(
        (d) => (d1 + d2 + d3 + d) % div === 0,
      );
      return {
        riddleStyle: 'word-problem',
        prompt: {
          de: `Kapitän Vanders geheimer Tresorcode „${d1}${d2}${d3}_“ öffnet das Tor nur, wenn die vierstellige Zahl durch ${div} teilbar ist! Welche Ziffer (0–9) gehört in die Lücke?`,
          en: `Captain Vander’s secret vault code “${d1}${d2}${d3}_” only unlocks if the 4-digit number is divisible by ${div}! Which digit (0–9) belongs in the blank?`,
        },
        expression: '',
        expected: { kind: 'integer', numberValue: validDigits[0], acceptedNumbers: validDigits },
        hint: {
          de: `Die Quersumme ${d1} + ${d2} + ${d3} + ? muss durch 9 teilbar sein — es passt: ${validDigits.join(' oder ')}!`,
          en: `The digit sum ${d1} + ${d2} + ${d3} + ? must be divisible by 9 — try: ${validDigits.join(' or ')}!`,
        },
        expectedSeconds: 20,
      };
    }
    const validDigits = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].filter((d) => (d1 + d2 + d) % div === 0);
    return {
      riddleStyle: 'word-problem',
      prompt: {
        de: `Kapitän Vanders Hafencode „${d1}${d2}_“ öffnet das Tor nur, wenn die Zahl durch ${div} teilbar ist! Welche Ziffer (0–9) gehört in die Lücke?`,
        en: `Captain Vander’s harbor code “${d1}${d2}_” only unlocks if the number is divisible by ${div}! Which digit (0–9) belongs in the blank?`,
      },
      expression: '',
      expected: { kind: 'integer', numberValue: validDigits[0], acceptedNumbers: validDigits },
      hint: {
        de: `Die Quersumme ${d1} + ${d2} + ? muss durch 9 teilbar sein — es passt: ${validDigits.join(' oder ')}!`,
        en: `The digit sum ${d1} + ${d2} + ? must be divisible by 9 — try: ${validDigits.join(' or ')}!`,
      },
      expectedSeconds: 18,
    };
  },

  'g4-scale-map': (intensity) => {
    if (intensity <= 0) {
      const scaleM = intensity === -1 ? 10 : pickOne([20, 50]);
      const mapCm = randInt(3, 9);
      return {
        riddleStyle: 'word-problem',
        prompt: {
          de: `Auf Ollies Schatzkarte (Maßstab 1 : ${scaleM * 100}, also 1 cm = ${scaleM} m) ist der Weg von der Taverne zum Brunnen genau ${mapCm} cm lang. Wie viele Meter (m) sind das in Wirklichkeit?`,
          en: `On Ollie’s treasure map (scale 1 : ${scaleM * 100}, so 1 cm = ${scaleM} m), the path from the Tavern to the Fountain is ${mapCm} cm long. How many meters (m) is that in real life?`,
        },
        expression: '',
        expected: { kind: 'integer', numberValue: mapCm * scaleM, unit: 'm' },
        hint: { de: `Jeder Zentimeter steht für ${scaleM} m → ${mapCm} · ${scaleM}!`, en: `Each centimeter equals ${scaleM} m → ${mapCm} × ${scaleM}!` },
        expectedSeconds: 15,
      };
    }
    const scaleM = intensity === 1 ? 50 : 100;
    const mapCm = randInt(3, 9);
    const realM = mapCm * scaleM;
    return {
      riddleStyle: 'word-problem',
      prompt: {
        de: `Der Weg von den Flüster-Docks bis zum Alten Friedhof ist in Wirklichkeit ${realM} m lang. Wie viele Zentimeter (cm) lang zeichnet Ollie ihn auf seine Karte im Maßstab 1 : ${scaleM * 100} (1 cm = ${scaleM} m)?`,
        en: `The road from Whispering Docks to the Old Graveyard is ${realM} m long in real life. How many centimeters (cm) long does Ollie draw it on his 1 : ${scaleM * 100} map (1 cm = ${scaleM} m)?`,
      },
      expression: '',
      expected: { kind: 'integer', numberValue: mapCm, unit: 'cm' },
      hint: { de: `Teile ${realM} m durch ${scaleM} m pro cm!`, en: `Divide ${realM} m by ${scaleM} m per cm!` },
      expectedSeconds: 16,
    };
  },

  'g4-charts-chance': (intensity) => {
    if (intensity <= 0) {
      const a = randInt(12, 24);
      const b = randInt(15, 29);
      const diff = Math.abs(a - b) || 4;
      const big = Math.max(a, b);
      const small = big - diff;
      const wed = randInt(14, 26);
      const thu = randInt(16, 28);
      if (intensity === -1) {
        return {
          riddleStyle: 'word-problem',
          prompt: {
            de: `Ollies Laternen-Protokoll für die Altstadt steht in der Tabelle. Wie viele Laternen leuchteten am Montag und am Mittwoch zusammen?`,
            en: `Ollie’s Old Town Lantern Log is in the table. How many lanterns glowed on Monday and Wednesday altogether?`,
          },
          expression: '',
          expected: { kind: 'integer', numberValue: big + wed },
          hint: { de: `Lies Montag (${big}) und Mittwoch (${wed}) aus der Tabelle ab und addiere!`, en: `Read Monday (${big}) and Wednesday (${wed}) from the table, then add!` },
          diagram: {
            kind: 'data-table',
            title: { de: 'Ollies Laternen-Protokoll', en: 'Ollie’s Lantern Log' },
            colHeaders: [
              { de: 'Tag', en: 'Day' },
              { de: 'Laternen', en: 'Lanterns' },
            ],
            rows: [
              { label: { de: 'Montag', en: 'Monday' }, value: big },
              { label: { de: 'Dienstag', en: 'Tuesday' }, value: small },
              { label: { de: 'Mittwoch', en: 'Wednesday' }, value: wed },
              { label: { de: 'Donnerstag', en: 'Thursday' }, value: thu },
            ],
            showBars: true,
          },
          expectedSeconds: 15,
        };
      }
      return {
        riddleStyle: 'word-problem',
        prompt: {
          de: `Ollies Laternen-Protokoll für die Altstadt steht in der Tabelle. Wie viele Laternen leuchteten am Montag mehr als am Dienstag?`,
          en: `Ollie’s Old Town Lantern Log is in the table. How many more lanterns glowed on Monday than on Tuesday?`,
        },
        expression: '',
        expected: { kind: 'integer', numberValue: diff },
        hint: { de: `Lies Montag (${big}) und Dienstag (${small}) ab und ziehe die kleinere Zahl von der größeren ab!`, en: `Read Monday (${big}) and Tuesday (${small}) from the table, then subtract!` },
        diagram: {
          kind: 'data-table',
          title: { de: 'Ollies Laternen-Protokoll', en: 'Ollie’s Lantern Log' },
          colHeaders: [
            { de: 'Tag', en: 'Day' },
            { de: 'Laternen', en: 'Lanterns' },
          ],
          rows: [
            { label: { de: 'Montag', en: 'Monday' }, value: big },
            { label: { de: 'Dienstag', en: 'Tuesday' }, value: small },
            { label: { de: 'Mittwoch', en: 'Wednesday' }, value: wed },
            { label: { de: 'Donnerstag', en: 'Thursday' }, value: thu },
          ],
          showBars: true,
        },
        expectedSeconds: 15,
      };
    }
    const mon = randInt(14, 28);
    const tue = randInt(16, 36);
    const wed = randInt(12, 26);
    const thu = randInt(15, 34);
    const fri = randInt(18, 42);
    if (intensity === 1) {
      return {
        riddleStyle: 'word-problem',
        prompt: {
          de: `Ollies Laternen-Protokoll zeigt fünf Nächte in der Altstadt. Wie viele Laternen hat Ollie von Montag bis Mittwoch (3 Nächte) zusammen angezündet?`,
          en: `Ollie’s Old Town Lantern Log shows five nights. How many lanterns did Ollie light from Monday through Wednesday (3 nights) altogether?`,
        },
        expression: '',
        expected: { kind: 'integer', numberValue: mon + tue + wed },
        hint: { de: `Lies Mo (${mon}), Di (${tue}) und Mi (${wed}) ab: ${mon} + ${tue} + ${wed}!`, en: `Read Mon (${mon}), Tue (${tue}), and Wed (${wed}): ${mon} + ${tue} + ${wed}!` },
        diagram: {
          kind: 'data-table',
          title: { de: 'Ollies Laternen-Protokoll', en: 'Ollie’s Lantern Log' },
          colHeaders: [
            { de: 'Tag', en: 'Day' },
            { de: 'Laternen', en: 'Lanterns' },
          ],
          rows: [
            { label: { de: 'Montag', en: 'Monday' }, value: mon },
            { label: { de: 'Dienstag', en: 'Tuesday' }, value: tue },
            { label: { de: 'Mittwoch', en: 'Wednesday' }, value: wed },
            { label: { de: 'Donnerstag', en: 'Thursday' }, value: thu },
            { label: { de: 'Freitag', en: 'Friday' }, value: fri },
          ],
          showBars: true,
        },
        expectedSeconds: 18,
      };
    }
    const vals = [mon, tue, wed, thu, fri];
    const hi = Math.max(...vals);
    const lo = Math.min(...vals);
    return {
      riddleStyle: 'word-problem',
      prompt: {
        de: `Ollie prüft sein Laternen-Protokoll der ganzen Woche: Wie groß ist der Unterschied zwischen der hellsten Nacht (höchster Wert) und der dunkelsten Nacht (niedrigster Wert)?`,
        en: `Ollie reviews his whole week’s Lantern Log: what is the difference between the brightest night (highest value) and the dimmest night (lowest value)?`,
      },
      expression: '',
      expected: { kind: 'integer', numberValue: hi - lo },
      hint: { de: `Höchster Wert = ${hi}, niedrigster Wert = ${lo} → ${hi} − ${lo}!`, en: `Highest value = ${hi}, lowest value = ${lo} → ${hi} − ${lo}!` },
      diagram: {
        kind: 'data-table',
        title: { de: 'Ollies Laternen-Protokoll', en: 'Ollie’s Lantern Log' },
        colHeaders: [
          { de: 'Tag', en: 'Day' },
          { de: 'Laternen', en: 'Lanterns' },
        ],
        rows: [
          { label: { de: 'Montag', en: 'Monday' }, value: mon },
          { label: { de: 'Dienstag', en: 'Tuesday' }, value: tue },
          { label: { de: 'Mittwoch', en: 'Wednesday' }, value: wed },
          { label: { de: 'Donnerstag', en: 'Thursday' }, value: thu },
          { label: { de: 'Freitag', en: 'Friday' }, value: fri },
        ],
        showBars: true,
      },
      expectedSeconds: 18,
    };
  },

  'g4-spinner-chance': (intensity) => {
    if (intensity <= 0) {
      const total = pickOne(intensity === -1 ? [4, 6] : [6, 8, 10]);
      const good = randInt(1, total - 1);
      return {
        riddleStyle: 'word-problem',
        prompt: {
          de: `Auf dem Laternenfest dreht Pip dieses Glücksrad mit gleich großen Feldern — alle goldenen Felder gewinnen einen Sternenpreis! Wie groß ist die Gewinnchance als Bruch?`,
          en: `At the Lantern Festival, Pip spins this wheel with equal slices — every gold slice wins a starlight prize! What is the winning chance as a fraction?`,
        },
        expression: '',
        expected: { kind: 'fraction', num: good, den: total },
        hint: { de: `Zähler = goldene Felder (${good}), Nenner = alle Felder (${total})!`, en: `Numerator = gold slices (${good}), denominator = all slices (${total})!` },
        diagram: { kind: 'spinner-wheel', total, gold: good },
        expectedSeconds: 14,
      };
    }
    const total = pickOne(intensity === 1 ? [8, 10] : [10, 12]);
    const gold = randInt(1, Math.floor(total / 2) - 1);
    const silver = randInt(1, Math.floor(total / 2) - 1);
    const good = gold + silver;
    return {
      riddleStyle: 'word-problem',
      prompt: {
        de: `Auf dem Mondmarkt dreht Lumia das große Preisrad: Sowohl goldene als auch silberne Felder gewinnen einen Zauberkeks! Wie groß ist ihre Gewinnchance als Bruch?`,
        en: `At the Moon Market, Lumia spins the grand prize wheel: both Gold and Silver slices win a magic cookie! What is her winning chance as a fraction?`,
      },
      expression: '',
      expected: { kind: 'fraction', num: good, den: total },
      hint: { de: `Addiere Gold (${gold}) + Silber (${silver}) = ${good} von ${total} Feldern!`, en: `Add Gold (${gold}) + Silver (${silver}) = ${good} out of ${total} slices!` },
      diagram: { kind: 'spinner-wheel', total, gold, silver },
      expectedSeconds: 16,
    };
  },

  'g4-written-mult': (intensity) => {
    const cats =
      intensity === -1
        ? randInt(12, 21)
        : intensity === 0
          ? randInt(22, 42)
          : intensity === 1
            ? randInt(34, 78)
            : randInt(124, 245);
    const ticket =
      intensity === -1
        ? randInt(11, 14)
        : intensity === 0
          ? randInt(12, 24)
          : intensity === 1
            ? randInt(23, 46)
            : randInt(24, 53);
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
      hint: { de: `Multipliziere ${cats} schriftlich mit ${ticket}!`, en: `Multiply ${cats} by ${ticket} using column multiplication!` },
      expectedSeconds: intensity <= 0 ? 28 : 42,
    };
  },
};
