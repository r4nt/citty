# Citty Math Curriculum — Bavarian *LehrplanPLUS* (Grades 1–7)

> Official Reference: **LehrplanPLUS Bayern — Fachlehrplan Mathematik**
> Grundschule (**M1/2**, **M3/4**) & Gymnasium (**M5**, **M6**, **M7**) — <https://www.lehrplanplus.bayern.de>

Every spell in Citty cites its official *LehrplanPLUS Bayern* *Lernbereich* (`lehrplanRef` and optional `lehrplanSecondaryRefs`), teaches the underlying logic step-by-step with visual diagrams, uses **structured math inputs** (never multiple choice), and supports **4 difficulty dials** (`−1 Calm`, `0 Standard`, `+1 Charged`, `+2 Overcharged`).

Automated unit tests in `src/math/__tests__/curriculum.test.ts` verify **100% coverage** of every *Lernbereich* registered in `src/math/curriculum/lehrplan.ts`.

---

## Modular Architecture

```
src/math/
├── types.ts                  # SpellDef, MathBranch, ExpectedAnswer, VisualDiagram
├── validator.ts              # Structured math & algebraic equivalence evaluator
├── pacing.ts                 # Multi-branch adaptive pacing & 4-card spell picker
├── scaling.ts                # Learned-spell-only monster, mini-boss & endboss scaling
├── curriculum.ts             # Clean public barrel re-export
├── curriculum/
│   ├── lehrplan.ts           # Official LehrplanPLUS Bayern M1/2–M7 registry (37 items)
│   ├── helpers.ts            # Shared math RNG, gcd & teacher metadata
│   ├── grade1.ts             # Grundschule M1/2 — Grade 1 (6 spells)
│   ├── grade2.ts             # Grundschule M1/2 — Grade 2 (6 spells)
│   ├── grade3.ts             # Grundschule M3/4 — Grade 3 (6 spells)
│   ├── grade4.ts             # Grundschule M3/4 — Grade 4 (6 spells)
│   ├── grade5.ts             # Gymnasium M5 — Grade 5 (7 spells)
│   ├── grade6.ts             # Gymnasium M6 — Grade 6 (8 spells)
│   ├── grade7.ts             # Gymnasium M7 — Grade 7 (8 spells)
│   └── index.ts              # Combines & sorts all 47 spells
└── __tests__/
    ├── curriculum.test.ts    # 100% LehrplanPLUS coverage + 47×4×15 riddle invariants
    ├── validator.test.ts     # All structured input types & algebraic equivalence
    ├── pacing.test.ts        # 4-tier spell picker, branch velocity, hats & persistence
    ├── scaling.test.ts       # Guarantees every monster/mini-boss/boss is winnable
    └── diagrams.test.ts      # SVG rendering tests for all 7 VisualDiagram types
```

---

## Complete LehrplanPLUS Coverage Matrix (47 Spells)

### Grundschule — Jahrgangsstufe 1 & 2 (`M1/2`)

| Spell ID | Grade | Branch | LehrplanPLUS Ref | Topic (DE / EN) | Base Power |
|---|---|---|---|---|---:|
| `g1-add-10` | 1 | `arithmetic` | **M1/2 LB 1.2** | Plusrechnen bis 10 / Addition within 10 | ⚡ 3 |
| `g1-sub-10` | 1 | `arithmetic` | **M1/2 LB 1.2** | Minusrechnen bis 10 / Subtraction within 10 | ⚡ 3 |
| `g1-compare` | 1 | `logic` | **M1/2 LB 1.1** | Zahlen vergleichen (`< = >`) | ⚡ 4 |
| `g1-shapes-patterns` | 1 | `geometry` | **M1/2 LB 2.2**, **2.4** | Geometrische Formen & Zahlenmuster / Shapes & Patterns | ⚡ 4 |
| `g1-bridge-10` | 1 | `arithmetic` | **M1/2 LB 1.2** | Zehnerübergang bis 20 / Bridging 10 | ⚡ 5 |
| `g1-double-half` | 1 | `arithmetic` | **M1/2 LB 1.1** | Verdoppeln & Halbieren / Doubling & Halving | ⚡ 5 |
| `g2-add-100` | 2 | `arithmetic` | **M1/2 LB 1.2** | Plus & Minus bis 100 / Add & Sub within 100 | ⚡ 7 |
| `g2-dice-tally` | 2 | `logic` | **M1/2 LB 4.1**, **4.2** | Strichlisten & Zufall / Tally Lists & Dice Chances | ⚡ 7 |
| `g2-mult` | 2 | `arithmetic` | **M1/2 LB 1.2** | Kleines Einmaleins (1×1) / Times Tables | ⚡ 8 |
| `g2-money` | 2 | `measures` | **M1/2 LB 3.3**, **1.3** | Rechnen mit Geld (€ & Cent) / Money & Change | ⚡ 8 |
| `g2-time` | 2 | `measures` | **M1/2 LB 3.2** | Uhrzeit & Zeitspannen / Clock & Time Spans | ⚡ 9 |
| `g2-div-rem` | 2 | `arithmetic` | **M1/2 LB 1.2** | Teilen mit Rest / Division with Remainder | ⚡ 10 |

### Grundschule — Jahrgangsstufe 3 & 4 (`M3/4`)

| Spell ID | Grade | Branch | LehrplanPLUS Ref | Topic (DE / EN) | Base Power |
|---|---|---|---|---|---:|
| `g3-round-place` | 3 | `logic` | **M3/4 LB 1.1** | Stellenwerte & Runden bis 1000 / Place Value & Rounding | ⚡ 11 |
| `g3-add-1000` | 3 | `arithmetic` | **M3/4 LB 1.2** | Addieren bis 1000 / Addition up to 1000 | ⚡ 13 |
| `g3-written-sub` | 3 | `arithmetic` | **M3/4 LB 1.2** | Schriftliches Subtrahieren / Written Subtraction | ⚡ 14 |
| `g3-units` | 3 | `measures` | **M3/4 LB 3.2** | Längen & Gewichte (m, cm, kg, g) / Metric Units | ⚡ 14 |
| `g3-symmetry-grid` | 3 | `geometry` | **M3/4 LB 2.3**, **2.1** | Symmetrieachsen & Gitterpläne / Symmetry & Grid Reflection | ⚡ 15 |
| `g3-semi-mult` | 3 | `arithmetic` | **M3/4 LB 1.2** | Halbschriftliches Multiplizieren / Split-Multiplication | ⚡ 16 |
| `g4-million-place` | 4 | `arithmetic` | **M3/4 LB 1.1** | Zahlen bis 1.000.000 / Numbers up to 1,000,000 | ⚡ 18 |
| `g4-area-perim` | 4 | `geometry` | **M3/4 LB 2.5** | Fläche & Umfang von Rechtecken / Area & Perimeter | ⚡ 20 |
| `g4-charts-chance` | 4 | `logic` | **M3/4 LB 4.1**, **4.2** | Diagramme, Tabellen & Glücksräder / Charts & Spinners | ⚡ 20 |
| `g4-scale-map` | 4 | `measures` | **M3/4 LB 3.3**, **1.3** | Maßstab (`1 : n`) / Map Scale & Word Problems | ⚡ 21 |
| `g4-big-div` | 4 | `arithmetic` | **M3/4 LB 1.2** | Schriftliches Dividieren / Multi-Digit Division | ⚡ 22 |
| `g4-divisibility` | 4 | `logic` | **M3/4 LB 1.1** | Teilbarkeitsregeln (`2, 3, 5, 9, 10`) / Divisibility Rules | ⚡ 22 |

### Gymnasium — Jahrgangsstufe 5 (`M5`)

| Spell ID | Grade | Branch | LehrplanPLUS Ref | Topic (DE / EN) | Base Power |
|---|---|---|---|---|---:|
| `g5-integers` | 5 | `logic` | **M5 LB 1.2**, **1.1** | Ganze Zahlen (+ / − unter Null) / Negative Integers | ⚡ 32 |
| `g5-powers` | 5 | `logic` | **M5 LB 3.1** | Potenzen & Quadratzahlen / Powers & Squares | ⚡ 34 |
| `g5-int-mult-div` | 5 | `logic` | **M5 LB 3.1** | Ganze Zahlen (· / :) / Signed Integer Multiplication & Division | ⚡ 35 |
| `g5-brackets` | 5 | `logic` | **M5 LB 3.2** | Punkt-vor-Strich & Klammern / Order of Operations | ⚡ 36 |
| `g5-primes-counting` | 5 | `logic` | **M5 LB 3.1** | Primfaktorzerlegung & Zählprinzip / Primes & Counting | ⚡ 36 |
| `g5-dreisatz` | 5 | `measures` | **M5 LB 4** | Schlussrechnung (Dreisatz) / Unit-Rate Proportions | ⚡ 38 |
| `g5-coords-geom` | 5 | `geometry` | **M5 LB 2**, **4** | Koordinatensystem & Quader-Oberfläche / Coords & Surface Area | ⚡ 38 |

### Gymnasium — Jahrgangsstufe 6 (`M6`)

| Spell ID | Grade | Branch | LehrplanPLUS Ref | Topic (DE / EN) | Base Power |
|---|---|---|---|---|---:|
| `g6-equiv-frac` | 6 | `fractions` | **M6 LB 1.1** | Brüche erweitern & kürzen / Equivalent & Simplified Fractions | ⚡ 42 |
| `g6-fractions` | 6 | `fractions` | **M6 LB 1.3** | Brüche addieren & subtrahieren / Adding & Subtracting Fractions | ⚡ 46 |
| `g6-decimals` | 6 | `fractions` | **M6 LB 1.2**, **1.3** | Dezimalbrüche / Decimal Arithmetic | ⚡ 46 |
| `g6-frac-mult-div` | 6 | `fractions` | **M6 LB 1.4** | Brüche multiplizieren & dividieren / Multiply & Divide Fractions | ⚡ 48 |
| `g6-area-tri-para` | 6 | `geometry` | **M6 LB 2.1** | Dreieck- & Parallelogrammfläche / Triangle & Parallelogram Area | ⚡ 48 |
| `g6-volume` | 6 | `geometry` | **M6 LB 2.2** | Volumen von Würfel & Quader / Cube & Cuboid Volume | ⚡ 48 |
| `g6-data-relfreq` | 6 | `logic` | **M6 LB 3** | Relative Häufigkeit & Daten / Relative Frequency | ⚡ 50 |
| `g6-percent` | 6 | `fractions` | **M6 LB 3** | Prozentrechnung Grundlagen / Basic Percentages | ⚡ 52 |

### Gymnasium — Jahrgangsstufe 7 (`M7`)

| Spell ID | Grade | Branch | LehrplanPLUS Ref | Topic (DE / EN) | Base Power |
|---|---|---|---|---|---:|
| `g7-terms` | 7 | `logic` | **M7 LB 1** | Terme zusammenfassen & ausmultiplizieren / Combining Terms | ⚡ 62 |
| `g7-expand-factor` | 7 | `logic` | **M7 LB 1** | Minusklammern & Termwerte / Minus-Brackets & Evaluation | ⚡ 66 |
| `g7-angles` | 7 | `geometry` | **M7 LB 2** | Winkelsumme im Dreieck & Geraden / Triangle Angles | ⚡ 66 |
| `g7-stats-median` | 7 | `logic` | **M7 LB 4** | Mittelwert, Median & Spannweite / Mean, Median & Range | ⚡ 68 |
| `g7-percent-applied` | 7 | `fractions` | **M7 LB 3** | Vertiefte Prozentrechnung (Rabatt & Grundwert) / Applied Percent | ⚡ 70 |
| `g7-congruence-thales` | 7 | `geometry` | **M7 LB 5** | Satz des Thales & besondere Dreiecke / Thales & Congruence | ⚡ 72 |
| `g7-equations` | 7 | `logic` | **M7 LB 3** | Lineare Gleichungen (Waage) / Solving Linear Equations | ⚡ 74 |
| `g7-word-equations` | 7 | `logic` | **M7 LB 3** | Zahlenrätsel mit Gleichungen / Modeling Word Equations | ⚡ 78 |
