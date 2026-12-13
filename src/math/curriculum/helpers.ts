import type { BiText } from '../../i18n/strings';

export function randInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

export function pickOne<T>(arr: readonly T[]): T {
  return arr[randInt(0, arr.length - 1)];
}

export function gcd(a: number, b: number): number {
  let x = Math.abs(Math.trunc(a));
  let y = Math.abs(Math.trunc(b));
  while (y !== 0) {
    const t = x % y;
    x = y;
    y = t;
  }
  return x || 1;
}

export const TEACHERS = {
  ollie: {
    name: { de: 'Ollie die Laterneneule', en: 'Ollie the Lantern Owl' } as BiText,
    shop: { de: 'Schattenwald-Lichtung', en: 'Shadow Woods Clearing' } as BiText,
  },
  barnabas: {
    name: { de: 'Barnabas (Geister-Wirt)', en: 'Barnabas (Spectral Barkeep)' } as BiText,
    shop: { de: 'Taverne Zur Schwarzen Katze', en: 'The Black Cat Tavern' } as BiText,
  },
  morganna: {
    name: { de: 'Morganna (Trank-Hexe)', en: 'Morganna (Potion Witch)' } as BiText,
    shop: { de: 'Trank-Apotheke', en: 'Potion Apothecary' } as BiText,
  },
  griselda: {
    name: { de: 'Griselda (Kürbis-Hexe)', en: 'Griselda (Pumpkin Witch)' } as BiText,
    shop: { de: 'Hexen-Hütte', en: "Witch's Hut" } as BiText,
  },
  silas: {
    name: { de: 'Silas (Skelett-Schmied)', en: 'Silas (Skeletal Blacksmith)' } as BiText,
    shop: { de: 'Alte Schmiede', en: 'Old Blacksmith' } as BiText,
  },
  vander: {
    name: { de: 'Kapitän Vander (Geister-Seemann)', en: 'Captain Vander (Phantom Sailor)' } as BiText,
    shop: { de: 'Hafen-Taverne', en: 'Harbor Tavern' } as BiText,
  },
  mortimer: {
    name: { de: 'Mortimer (Totengräber)', en: 'Mortimer (Gravekeeper)' } as BiText,
    shop: { de: 'Haus des Wächters', en: "Caretaker's Cottage" } as BiText,
  },
  mittens: {
    name: { de: 'Mittens die Hafenkatze', en: 'Mittens the Dock Cat' } as BiText,
    shop: { de: 'Flüster-Docks', en: 'Whispering Docks' } as BiText,
  },
  bramble: {
    name: { de: 'Igel Brombeer', en: 'Bramble the Hedgehog' } as BiText,
    shop: { de: 'Westliche Altstadt', en: 'West Old Town' } as BiText,
  },
} as const;
