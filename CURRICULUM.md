# Citty Math Curriculum — Bavarian *LehrplanPLUS* Skill Graph (Grades 1–7)

> Official Reference: **LehrplanPLUS Bayern — Fachlehrplan Mathematik**
> Grundschule (**M1/2**, **M3/4**) & Gymnasium (**M5**, **M6**, **M7**) — <https://www.lehrplanplus.bayern.de>

Citty models all **60 non-duplicative spells** (covering **100% of all 39 official *LehrplanPLUS* Lernbereiche** across M1/2–M7) as a **Directed Acyclic Skill Graph (DAG)** with two edge types:
1. **`requires`** — conceptual prerequisites.
2. **`trains`** — lower-level skills automatically trained and implicitly proven whenever a higher skill is mastered confidently (`0` or `1` skull). For example, mastering **Multi-Digit Division (`g4-big-div`)** implicitly trains multiplication, addition, and subtraction — while keeping orthogonal clusters like **Fractions**, **Decimals**, **Area/Volume Units**, **Angles**, and **Statistics** clearly distinct!

Every spell also mixes in **exam-style bilingual text puzzles (*Sachaufgaben / Proben & Schulaufgaben*)** via `src/math/curriculum/wordProblems.ts`, and automated tests in `src/math/__tests__/` verify DAG acyclicity, 100% *LehrplanPLUS* coverage, implicit training propagation, and 3,400+ randomized riddles.

---

## High-Level Skill Graph Clusters

```mermaid
flowchart LR
  subgraph ARITH["➕ Numbers & Written Algorithms"]
    g1add["g1-add-10"] --> g1br["g1-bridge-10"] --> g2add["g2-add-100"]
    g2add --> g3add["g3-add-1000"] --> g4mil["g4-million-place"]
    g2add --> g3sub["g3-written-sub"]
    g1br --> g2mul["g2-mult"] --> g2div["g2-div-rem"]
    g2mul --> g3mul["g3-semi-mult"] --> g4mul["g4-written-mult"]
    g2div --> g4div["g4-big-div (trains mult/add/sub)"] --> g5div["g5-written-div-multi (2- & 3-digit divisors)"]
    g4mul --> g5div
    g3sub --> g4div
  end

  subgraph FRAC["🍕 Fractions, Decimals & Percent"]
    g6eq["g6-equiv-frac"] --> g6fr["g6-fractions"]
    g6eq --> g6fmd["g6-frac-mult-div"]
    g6eq --> g6pct["g6-percent"] --> g7pct["g7-percent-applied (+Zins)"]
    g6dec["g6-decimals"] --> g6fd["g6-frac-decimal"]
    g6eq --> g6fd
  end

  subgraph LOGIC["🔮 Integers, Algebra & Data"]
    g5int["g5-integers"] --> g5imd["g5-int-mult-div"]
    g5int --> g7trm["g7-terms"] --> g7exp["g7-expand-factor"]
    g3bal["g3-balance-intro (Mystery Scale)"] -.-> g7equ["g7-equations (Interactive Balance)"] --> g7weq["g7-word-equations (Write & Solve)"]
    g7trm["g7-terms"] --> g7equ
    g2dic["g2-dice-tally"] --> g4ch["g4-charts-chance"] --> g6rf["g6-data-relfreq"] --> g7st["g7-stats-median"] --> g7bp["g7-boxplots-mode"]
  end

  subgraph GEOM["📐 Geometry, Angles, Area & Volume"]
    g1sh["g1-shapes-patterns"] --> g2til["g2-tiling-area"] --> g4ap["g4-area-perim"]
    g4ap --> g6tri["g6-area-tri-para"] --> g6trp["g6-trapezoid-comp"]
    g4ap --> g6vol["g6-volume"]
    g1sh --> g3sym["g3-symmetry-grid"] --> g5ac["g5-angles-circles"]
    g5ac --> g7ang["g7-angles"] --> g7th["g7-congruence-thales"]
    g7ang --> g7in["g7-congruence-ineq"]
    g5ac --> g7par["g7-parallel-angles"]
  end

  subgraph MEAS["⏰ Measures, Units & Scale"]
    g2tim["g2-time"]
    g2mon["g2-money"]
    g3un["g3-units"] --> g4sc["g4-scale-map"]
    g3un --> g5au["g5-area-units (×100)"] --> g6vu["g6-volume-units (×1000/L)"]
    g5dr["g5-dreisatz"]
  end
```

---

## Complete Coverage Summary (60 Spells across Grades 1–7)

- **Grade 1 (`grade1.ts`, 6 spells):** `g1-add-10`, `g1-sub-10`, `g1-compare`, `g1-shapes-patterns`, `g1-bridge-10`, `g1-double-half`
- **Grade 2 (`grade2.ts`, 7 spells):** `g2-add-100`, `g2-dice-tally`, `g2-mult`, `g2-money`, `g2-tiling-area`, `g2-time`, `g2-div-rem`
- **Grade 3 (`grade3.ts`, 8 spells):** `g3-round-place`, `g3-add-1000`, `g3-written-sub`, `g3-units`, `g3-symmetry-grid`, `g3-solids-3d`, `g3-semi-mult`, `g3-balance-intro`
- **Grade 4 (`grade4.ts`, 7 spells):** `g4-million-place`, `g4-area-perim`, `g4-charts-chance`, `g4-scale-map`, `g4-big-div`, `g4-divisibility`, `g4-written-mult`
- **Grade 5 (`grade5.ts`, 10 spells):** `g5-integers`, `g5-powers`, `g5-angles-circles`, `g5-int-mult-div`, `g5-brackets`, `g5-primes-counting`, `g5-area-units`, `g5-dreisatz`, `g5-coords-geom`, `g5-written-div-multi`
- **Grade 6 (`grade6.ts`, 11 spells):** `g6-equiv-frac`, `g6-fractions`, `g6-decimals`, `g6-frac-mult-div`, `g6-area-tri-para`, `g6-volume`, `g6-frac-decimal`, `g6-data-relfreq`, `g6-volume-units`, `g6-trapezoid-comp`, `g6-percent`
- **Grade 7 (`grade7.ts`, 11 spells):** `g7-terms`, `g7-angles`, `g7-expand-factor`, `g7-parallel-angles`, `g7-stats-median`, `g7-boxplots-mode`, `g7-percent-applied`, `g7-congruence-thales`, `g7-congruence-ineq`, `g7-equations`, `g7-word-equations`
