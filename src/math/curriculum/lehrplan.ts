import type { BiText } from '../../i18n/strings';

export interface LehrplanItem {
  code: string;
  school: 'Grundschule' | 'Gymnasium';
  gradeBand: string;
  title: BiText;
}

/**
 * Complete registry of official LehrplanPLUS Bayern Mathematik Lernbereiche
 * for Grundschule (M1/2, M3/4) and Gymnasium (M5, M6, M7).
 * Source: https://www.lehrplanplus.bayern.de
 */
export const LEHRPLAN_ITEMS: readonly LehrplanItem[] = [
  // Grundschule Jahrgangsstufe 1/2 (Fachlehrplan M1/2)
  {
    code: 'M1/2 LB 1.1',
    school: 'Grundschule',
    gradeBand: '1/2',
    title: {
      de: 'Zahlen strukturiert darstellen und Zahlbeziehungen formulieren',
      en: 'Represent numbers structurally & formulate number relations',
    },
  },
  {
    code: 'M1/2 LB 1.2',
    school: 'Grundschule',
    gradeBand: '1/2',
    title: {
      de: 'Im Zahlenraum bis Hundert rechnen und Strukturen nutzen',
      en: 'Calculate up to 100 & use arithmetic structures',
    },
  },
  {
    code: 'M1/2 LB 1.3',
    school: 'Grundschule',
    gradeBand: '1/2',
    title: {
      de: 'Sachsituationen und Mathematik in Beziehung setzen',
      en: 'Connect everyday word situations with mathematics',
    },
  },
  {
    code: 'M1/2 LB 2.2',
    school: 'Grundschule',
    gradeBand: '1/2',
    title: {
      de: 'Geometrische Figuren benennen und darstellen',
      en: 'Name & represent geometric shapes and solids',
    },
  },
  {
    code: 'M1/2 LB 2.4',
    school: 'Grundschule',
    gradeBand: '1/2',
    title: {
      de: 'Geometrische Muster untersuchen und erstellen',
      en: 'Explore & continue geometric and number patterns',
    },
  },
  {
    code: 'M1/2 LB 2.5',
    school: 'Grundschule',
    gradeBand: '1/2',
    title: {
      de: 'Flächeninhalte durch Auslegen mit Einheitsquadraten bestimmen',
      en: 'Determine area informally by tiling unit squares',
    },
  },
  {
    code: 'M1/2 LB 3.2',
    school: 'Grundschule',
    gradeBand: '1/2',
    title: {
      de: 'Größen strukturieren und Größenvorstellungen nutzen (Geld, Länge, Zeit)',
      en: 'Structure quantities & magnitudes (money, length, time)',
    },
  },
  {
    code: 'M1/2 LB 3.3',
    school: 'Grundschule',
    gradeBand: '1/2',
    title: {
      de: 'Mit Größen in Sachsituationen umgehen',
      en: 'Use quantities in everyday situations (euros & cents)',
    },
  },
  {
    code: 'M1/2 LB 4.1',
    school: 'Grundschule',
    gradeBand: '1/2',
    title: {
      de: 'Daten erfassen und strukturiert darstellen (Strichlisten, Tabellen)',
      en: 'Collect & structure data (tally lists, simple tables)',
    },
  },
  {
    code: 'M1/2 LB 4.2',
    school: 'Grundschule',
    gradeBand: '1/2',
    title: {
      de: 'Zufallsexperimente durchführen und Wahrscheinlichkeiten vergleichen',
      en: 'Compare simple chance outcomes (dice & spinners)',
    },
  },

  // Grundschule Jahrgangsstufe 3/4 (Fachlehrplan M3/4)
  {
    code: 'M3/4 LB 1.1',
    school: 'Grundschule',
    gradeBand: '3/4',
    title: {
      de: 'Zahlen bis zur Million strukturiert darstellen & Zahlbeziehungen nutzen',
      en: 'Place value up to 1,000,000, rounding & divisibility',
    },
  },
  {
    code: 'M3/4 LB 1.2',
    school: 'Grundschule',
    gradeBand: '3/4',
    title: {
      de: 'Im Zahlenraum bis zur Million rechnen (halbschriftlich & schriftlich)',
      en: 'Calculate up to 1,000,000 (semi-written & written algorithms)',
    },
  },
  {
    code: 'M3/4 LB 1.3',
    school: 'Grundschule',
    gradeBand: '3/4',
    title: {
      de: 'Sachsituationen und Mathematik in Beziehung setzen (3/4)',
      en: 'Solve multi-step everyday math problems (Grades 3–4)',
    },
  },
  {
    code: 'M3/4 LB 2.1',
    school: 'Grundschule',
    gradeBand: '3/4',
    title: {
      de: 'Sich im Raum orientieren (Pläne lesen, Gitternetze)',
      en: 'Spatial orientation (reading grid maps & plans)',
    },
  },
  {
    code: 'M3/4 LB 2.2',
    school: 'Grundschule',
    gradeBand: '3/4',
    title: {
      de: 'Geometrische Figuren & Körper (Würfel, Quader, Pyramide, Zylinder, Kegel)',
      en: 'Geometric shapes & 3D solids (faces, edges, vertices)',
    },
  },
  {
    code: 'M3/4 LB 2.3',
    school: 'Grundschule',
    gradeBand: '3/4',
    title: {
      de: 'Geometrische Abbildungen erkennen (Symmetrie, Spiegeln, Verschieben)',
      en: 'Recognize symmetry, reflections & translations',
    },
  },
  {
    code: 'M3/4 LB 2.5',
    school: 'Grundschule',
    gradeBand: '3/4',
    title: {
      de: 'Flächeninhalte und Umfänge bestimmen und vergleichen',
      en: 'Determine & compare areas and perimeters of rectangles',
    },
  },
  {
    code: 'M3/4 LB 3.2',
    school: 'Grundschule',
    gradeBand: '3/4',
    title: {
      de: 'Größen strukturieren & Maßeinheiten umwandeln (Länge, Masse, Zeit)',
      en: 'Convert metric units of length, mass & time',
    },
  },
  {
    code: 'M3/4 LB 3.3',
    school: 'Grundschule',
    gradeBand: '3/4',
    title: {
      de: 'Mit Größen in Sachsituationen umgehen (inkl. Maßstab)',
      en: 'Work with quantities in real contexts including map scale',
    },
  },
  {
    code: 'M3/4 LB 4.1',
    school: 'Grundschule',
    gradeBand: '3/4',
    title: {
      de: 'Daten erfassen, Diagramme & Tabellen auswerten',
      en: 'Read & evaluate tables, diagrams & charts',
    },
  },
  {
    code: 'M3/4 LB 4.2',
    school: 'Grundschule',
    gradeBand: '3/4',
    title: {
      de: 'Zufallsexperimente & Gewinnchancen vergleichen',
      en: 'Compare frequencies and winning chances',
    },
  },

  // Gymnasium Jahrgangsstufe 5 (M5)
  {
    code: 'M5 LB 1.1',
    school: 'Gymnasium',
    gradeBand: '5',
    title: {
      de: 'Natürliche Zahlen und ihre Erweiterung zu den ganzen Zahlen',
      en: 'Natural numbers & extension to negative integers',
    },
  },
  {
    code: 'M5 LB 1.2',
    school: 'Gymnasium',
    gradeBand: '5',
    title: {
      de: 'Addition und Subtraktion ganzer Zahlen',
      en: 'Addition & subtraction of positive and negative integers',
    },
  },
  {
    code: 'M5 LB 2',
    school: 'Gymnasium',
    gradeBand: '5',
    title: {
      de: 'Geometrische Figuren und Lagebeziehungen (Koordinatensystem, Winkel, Symmetrie)',
      en: 'Geometric figures, 4-quadrant coordinates & spatial relations',
    },
  },
  {
    code: 'M5 LB 3.1',
    school: 'Gymnasium',
    gradeBand: '5',
    title: {
      de: 'Multiplikation & Division ganzer Zahlen, Potenzen, Primfaktorzerlegung & Zählprinzip',
      en: 'Integer multiplication/division, powers, prime factors & counting principle',
    },
  },
  {
    code: 'M5 LB 3.2',
    school: 'Gymnasium',
    gradeBand: '5',
    title: {
      de: 'Verbindung der Grundrechenarten (Klammern, Punkt-vor-Strich, Distributivgesetz)',
      en: 'Order of operations, parentheses & distributive law',
    },
  },
  {
    code: 'M5 LB 4',
    school: 'Gymnasium',
    gradeBand: '5',
    title: {
      de: 'Größen und ihre Einheiten (Schlussrechnung / Dreisatz, Oberflächeninhalt)',
      en: 'Quantities & units (unit-rate proportion / Dreisatz, surface area)',
    },
  },

  // Gymnasium Jahrgangsstufe 6 (M6)
  {
    code: 'M6 LB 1.1',
    school: 'Gymnasium',
    gradeBand: '6',
    title: {
      de: 'Bruchteile und Bruchzahlen (Erweitern, Kürzen, Vergleichen)',
      en: 'Fractions: expanding, simplifying & equivalence',
    },
  },
  {
    code: 'M6 LB 1.2',
    school: 'Gymnasium',
    gradeBand: '6',
    title: {
      de: 'Dezimalbrüche (Stellenwert, Umwandeln, Rechnen)',
      en: 'Decimal numbers & arithmetic',
    },
  },
  {
    code: 'M6 LB 1.3',
    school: 'Gymnasium',
    gradeBand: '6',
    title: {
      de: 'Addition und Subtraktion rationaler Zahlen (Brüche & Dezimalzahlen)',
      en: 'Addition & subtraction of rational numbers',
    },
  },
  {
    code: 'M6 LB 1.4',
    school: 'Gymnasium',
    gradeBand: '6',
    title: {
      de: 'Multiplikation und Division rationaler Zahlen (Brüche)',
      en: 'Multiplication & division of fractions',
    },
  },
  {
    code: 'M6 LB 2.1',
    school: 'Gymnasium',
    gradeBand: '6',
    title: {
      de: 'Flächeninhalt (Parallelogramm, Dreieck, Trapez)',
      en: 'Area of triangles & parallelograms',
    },
  },
  {
    code: 'M6 LB 2.2',
    school: 'Gymnasium',
    gradeBand: '6',
    title: {
      de: 'Volumen von Quader und Würfel',
      en: 'Volume of cuboids & cubes',
    },
  },
  {
    code: 'M6 LB 3',
    school: 'Gymnasium',
    gradeBand: '6',
    title: {
      de: 'Prozentrechnung, relative Häufigkeit, Daten und Diagramme',
      en: 'Percentages, relative frequency, data & charts',
    },
  },

  // Gymnasium Jahrgangsstufe 7 (M7)
  {
    code: 'M7 LB 1',
    school: 'Gymnasium',
    gradeBand: '7',
    title: {
      de: 'Terme mit Variablen (Aufstellen, Zusammenfassen, Ausmultiplizieren & Ausklammern)',
      en: 'Algebraic terms: simplifying, expanding & factoring',
    },
  },
  {
    code: 'M7 LB 2',
    school: 'Gymnasium',
    gradeBand: '7',
    title: {
      de: 'Geometrische Figuren: Symmetrie und Winkel (Winkelsumme, Scheitel-/Stufenwinkel)',
      en: 'Symmetry & angle sums in triangles and intersecting lines',
    },
  },
  {
    code: 'M7 LB 3',
    school: 'Gymnasium',
    gradeBand: '7',
    title: {
      de: 'Lineare Gleichungen und Vertiefung der Prozentrechnung',
      en: 'Linear equations (balance method) & applied percentages',
    },
  },
  {
    code: 'M7 LB 4',
    school: 'Gymnasium',
    gradeBand: '7',
    title: {
      de: 'Kenngrößen von Daten (Arithmetisches Mittel, Median, Spannweite)',
      en: 'Statistical measures: mean, median & range',
    },
  },
  {
    code: 'M7 LB 5',
    school: 'Gymnasium',
    gradeBand: '7',
    title: {
      de: 'Kongruenz, besondere Dreiecke und Satz des Thales',
      en: 'Congruence, special triangles & Thales’s theorem',
    },
  },
];

export const LEHRPLAN_BY_CODE = new Map<string, LehrplanItem>(
  LEHRPLAN_ITEMS.map((item) => [item.code, item]),
);
