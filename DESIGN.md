# Citty — Spooky Math RPG Design Document

> **Vision:** A chapter-based, bilingual (**DE / EN**) 3D math adventure where a lost kitten in a dark, lantern-lit fantasy town befriends a Woodland Fairy studying for her **Fairy Mathmagic Test** (*Feen-Mathemagie-Prüfung*). Together they learn math-powered spells from Citty's spooky shopkeepers, townsfolk, and animals — and the kitten helps explain the math to the Fairy! Its signature feature is **player-controlled adaptive pacing** (starting at Grade 1 and smoothly accelerating to the child's true level via silent response timing + 0/1/2-skull ratings + zero-shame opt-outs), paired with **high-quality structured math input** (no multiple choice) aligned to the **Bavarian *LehrplanPLUS*** (*Grundschule* Grades 1–4 & *Gymnasium* Grades 5–7).

---

## 1. Story Premise & Chapter Structure

### Prologue — *The Lost Kitten, the Fairy & the Magic Collar*
1. The kitten wanders deep into the dark **Shadow Woods** and gets lost at night.
2. In a moonlit clearing, the kitten meets **Lumia, a young Woodland Fairy** who is nervous about her upcoming **Fairy Mathmagic Test** (*Feen-Mathemagie-Prüfung*).
3. Lumia enchants the kitten's red bell collar into a **Magic Collar (Level 1)** so they can become study partners: *"I know how to weave collar magic — if we learn math spells together from the shopkeepers, townsfolk, and animals of Citty, you can help explain them to me for my Fairy Mathmagic Test!"*
4. At the edge of the woods they meet **Ollie the Lantern Owl**, who teaches their very first spell (*Spark of Ten* — addition within `1–10`), lets them cast it once on a straw **Training Dummy**, lets the kitten explain the idea back to Lumia, and asks how hard it felt (`0 / 1 / 2 Skulls`).

### Chapter Flow
- Every player starts at **Grade 1** (`1–10` addition) so the **adaptive pacing engine** can prove itself — fast learners rocket upward via `0-Skull` leaps until they reach their genuine challenge zone, while younger or cautious learners advance in gentle, confidence-building increments.
- Each Chapter culminates in a **Chapter Endboss** that requires a certain level of **Spell Power** to beat within a fixed number of turns. Defeating the Endboss upgrades the **Magic Collar** and unlocks the next Chapter.

---

## 2. Core Mechanics

### 2.1 Spells = Procedural Math Riddle Types
- Every **Spell** represents a distinct mathematical concept/operation with a procedural generator, step-by-step logical explanation, visual diagram, and structured answer validator.
- **Sources of Spells:**
  1. **Taught by Shopkeepers, Townsfolk & Animals:** **Lumia the Fairy does NOT teach math** — she is the kitten's curious **study partner** preparing for her *Fairy Mathmagic Test*! Math spells are taught by Citty's spooky shopkeepers, townsfolk, and animals:
     - **Ollie the Lantern Owl (Woodland Animal):** Core arithmetic foundations & number sense (*Addition/Subtraktion*, *Schriftliche Division*).
     - **Barnaby (*The Black Cat Tavern*):** Doubling/halving, money (`€`/`ct`), multiplication & division.
     - **Grimelda (*Potion Apothecary*):** Fractions (*Brüche*), decimals, ratios & percentages (*Prozentrechnung*).
     - **Morgana (*Witch's Cottage*):** Place value, mental laws (*Rechengesetze*), variables, terms & equations (*Gleichungen*).
     - **Mr. Rattles (*Old Curiosity Shop*):** Geometry, shapes, symmetry, perimeter/area, angles & congruence.
     - **Capt. Barnacle (*Harbor Fishmonger*):** Units (`cm/m/km`, `g/kg/t`, `ml/l`), time, scale (*Maßstab*) & volume.
     - **Hollow Jack (*Caretaker's House*):** Negative numbers (*Ganze Zahlen*), coordinates, probability & statistics.
  2. **Monster Drops:** Defeating roaming monsters drops sealed Spell Scrolls — bring them to a shopkeeper or town animal to learn together with Lumia!

### 2.2 Learning, Dummy Practice & Explaining to the Fairy
```mermaid
flowchart TD
    A["Shopkeeper or Town Animal offers a Spell"] --> B["Bilingual step-by-step logical explanation (with visual aid)"]
    B --> C{"Understand it?"}
    C -- "Not yet (Decline)" --> D["Warm encouragement from teacher & Lumia, zero penalty"]
    D --> E["Adaptive engine shrinks step size & queues gentler stepping stone"]
    C -- "Yes — try it!" --> F["Single Trial Cast on Training Dummy"]
    F --> G["Solve 1 riddle via structured math input -> See Spell Power blast!"]
    G --> H["Explain / Demonstrate to Lumia (for her Fairy Mathmagic Test!)"]
    H --> I["Click Skull Rating: 0 (Super Easy) / 1 (Medium) / 2 (Hard)"]
    I --> J["Spell unlocked in Spellbook & pacing updated"]
```
- **Explaining to Lumia (Protégé Effect):** After trying a spell on the dummy, Lumia asks a playful, curious check-in question so the kitten helps her remember the logic for her **Fairy Mathmagic Test** (*Feen-Mathemagie-Prüfung*)!
- **Re-Practicing Anytime:** Players can return to any shopkeeper or town animal at any time to review the step-by-step explanation, practice the spell again on their **Training Dummy**, experiment with the **`−` / `+` Intensity Dial**, and update their Skull rating.

---

## 3. Adaptive Pacing Engine (Signature Mechanic)

The game avoids being "too easy" or "too hard" by combining **silent background solve time**, **accuracy**, **player Skull self-ratings**, and **spell declines**:

- **Silent Timing (Zero Stress):** There is **never a visible countdown timer**. The engine quietly records response duration relative to a per-riddle baseline `T_expected` purely to estimate fluency.
- **Skull Self-Rating (Player-Controlled Pace):**
  - **0 Skulls (`○○` — Super Easy / *Superleicht*):** Next offered spell leaps **significantly harder** (`+2` to `+3` curriculum steps, or jumps up a grade tier when combined with fast & accurate solves).
  - **1 Skull (`💀○` — Medium / *Genau richtig*):** **Good, steady progress** (`+1` step along the curriculum).
  - **2 Skulls (`💀💀` — Hard / *Knifflig*):** **Gentle consolidation** — stays nearby, offers a supportive variant or practice before stepping up.
  - **Declined Spell (*Noch nicht verstanden*):** **Smaller increments & slower progress** — narrows step velocity and breaks the next topic into smaller micro-steps.

| Player Signal | Background Fluency | Progression Delta | Pacing Velocity |
|---|---|---|---|
| **0 Skulls** (Super Easy) | Fast & first-try correct | **Big Leap** (`+2` to `+3` steps / grade skip) | Accelerates (`× 1.5`) |
| **0 Skulls** (Super Easy) | Slower or had retry | **Moderate Leap** (`+1.5` steps) | Slight boost (`× 1.15`) |
| **1 Skull** (Medium) | Accurate | **Steady Progress** (`+1` step) | Steady (`1.0`) |
| **2 Skulls** (Hard) | Any | **Reinforce** (`+0.5` / companion practice spell) | Gentler (`× 0.75`) |
| **Declined** | Opted out | **Micro-Steps** (smaller prerequisite step) | Slower (`× 0.55`) |

---

## 4. Tunable Spell Power (`−` / `+` Intensity Dial)

Every spell lets the player adjust its riddle difficulty on the fly to trade between **easier riddles** and **higher Spell Power**:

| Dial Level | Label (EN / DE) | Riddle Adjustment | Power Multiplier |
|---|---|---|---|
| **`-1`** | Calm / *Sanft* | Smaller numbers or visual scaffolding | `× 0.70` |
| **`0`** | Standard / *Normal* | Core curriculum riddle | `× 1.00` |
| **`+1`** | Charged / *Stark* | Harder numbers, missing operand, or extra step | `× 1.45` |
| **`+2`** | Overcharged / *Überladen* | Multi-step / mastery challenge | `× 2.00` |

- **Power Formula:** `SpellPower = round(BasePower × IntensityMultiplier)` (clean, transparent, predictable — players always know before casting whether their chosen spell meets a monster's Life or an Endboss's turn math!).

---

## 5. Combat Rules: Regular Monsters vs. Chapter Endbosses

### Core Principles
- **No countdown timer.**
- **No HP damage to the kitten.**
- **Spell Power is the primary gate**, keeping math mastery directly tied to progression.

### Regular Monsters (Single-Cast Power Gate + Overkill Bonus!)
- Each roaming monster has a visible **Life / Power Rating** (e.g., `Life 3`, `Life 8`, `Life 15`).
- **To defeat it:** Cast a spell whose **Spell Power ≥ Monster Life** (e.g., a `Life 3` monster requires a `Power 3+` spell). Spells below its Life are marked clearly as *"Too weak — overcharge (`+`) or pick a stronger spell!"*.
- **Mistakes:** Unlimited retries! On a wrong answer, the spell gently fizzles with a 1-line logical hint so the player can retry immediately (or dial down `−` if they still meet the Life threshold).
- **Overkill Bonus (Rewarding Stronger Spells!):**
  - If you defeat a monster using a spell **significantly stronger than its Life** (e.g., a `Power 5` spell on a `Life 3` monster, `SpellPower >= Life + 2` or `>= 1.5 × Life`), you trigger an **Overkill / Supercharge Bonus**:
    - Dramatic oversized magical visual burst + extra chime!
    - Awards **Starlight Sparks** (used to decorate/upgrade the kitten's collar aura or buy cosmetic hats/charms from shopkeepers!) **and** raises the chance of a **bonus Spell Scroll drop** or **Collar Resonance charge**!

### Chapter Endbosses (Multi-Turn, Step-Limited, Mistake-Limited!)
- Unlike regular monsters, **only Chapter Endbosses are multi-turn**:
  - **Step Limit (`3–5` casts max):** Prevents cheesing a `15 HP` Endboss with fifteen `Power 1` spells! For example, a `15 HP` boss with a **5-turn limit** can be beaten with `5 × Power 3`, `3 × Power 5`, or any smart mix totaling `≥ 15` within `5` casts!
  - **Mistake Limit (e.g. `2` or `3` mistakes max):** Making too many mistakes causes the Endboss's shadow barrier to reform and you must try the boss fight again (still zero permanent punishment — you can immediately retry or practice on a shopkeeper's dummy first!).
  - **Reward:** Defeating the Endboss upgrades the **Magic Collar** (`Lv. 1 → Lv. 2 → … → Lv. 7`) and unlocks the next Chapter.

---

## 6. High-Quality Structured Math Input (No Multiple Choice!)

Every riddle uses a tailored, touch- and keyboard-friendly **structured input widget** — never multiple choice:

| Problem Category | Structured Input Widget | Validation Intelligence |
|---|---|---|
| **Whole Numbers & Integers** | Crisp numpad (`0–9`, `±` sign toggle, Backspace, Cast) + keyboard typing | Exact integer match (`-7`, `42`) |
| **Decimals** | Numpad with localized separator (`,` in DE, `.` in EN; keyboard accepts both!) | Numeric equivalence (`0,5` == `0.50`) |
| **Division with Remainder** | Dual fields: `[ Quotient ] R [ Remainder ]` | Validates both quotient & remainder |
| **Comparisons** | Direct operator pad: `<` · `=` · `>` | Exact relational operator |
| **Fractions (*Brüche*)** | Stacked fraction box `[ Numerator ] / [ Denominator ]` (tap or `/` to switch) | Accepts mathematically equivalent fractions (with optional "simplify!" nudge when teaching *Kürzen*) |
| **Time / Units** | Structured `[ hh ] : [ mm ]` or `[ value ]` + target unit badge | Normalized unit comparison |
| **Algebraic Terms (*Terme*)** | Compact math keyboard (`0–9`, `+`, `−`, `x`, `a`, `b`, `(`, `)`) | **Algebraic equivalence evaluator** (accepts `3x + 8`, `8 + 3x`, `3*x + 8` equally!) |
| **Linear Equations** | `x = [ value / fraction ]` (with optional step scratchpad) | Accepts exact integer, decimal, or fraction solution |
| **Angles & Geometry** | Numeric input with `°` / `cm²` / `cm³` badge + crisp SVG figure diagram | Exact value match |

---

## 7. Decoupled Code Architecture (Map-Agnostic!)

Because we haven't decided yet whether all 7 chapters share **Midnight Citty** or load **separate chapter maps**, the codebase strictly separates **Math & Pedagogy** from **3D World & Story**:

```
src/
├── i18n/
│   └── strings.ts          # Bilingual DE / EN dictionary & language store
├── math/                   # PURE TypeScript — ZERO Three.js or DOM imports!
│   ├── types.ts            # SpellDef, Riddle, StructuredAnswer, TeachingCard, PacingState
│   ├── pacing.ts           # Adaptive pacing engine (skulls + silent timing + declines)
│   ├── validator.ts        # Structured validators (numbers, fractions, remainder, algebraic terms)
│   ├── curriculum/
│   │   ├── grade1.ts       # LehrplanPLUS Bayern Klasse 1 spells & generators
│   │   ├── grade2.ts       # Klasse 2
│   │   ├── grade3.ts       # Klasse 3
│   │   ├── grade4.ts       # Klasse 4
│   │   ├── grade5.ts       # Gymnasium Jgst. 5
│   │   ├── grade6.ts       # Gymnasium Jgst. 6
│   │   ├── grade7.ts       # Gymnasium Jgst. 7
│   │   └── index.ts        # Unified ordered curriculum graph (Grades 1–7)
├── ui/                     # Reusable DOM overlays (works over any 3D map OR standalone preview!)
│   ├── mathInput.ts        # High-quality structured math input widgets (touch + keyboard)
│   ├── diagrams.ts         # Crisp SVG visual aids (Ten-Frame, Number Line, Fraction Bars, Balance Scale, Angles)
│   ├── lessonModal.ts      # Step-by-step teacher dialogue + Decline + Dummy Trial + Skull Rating
│   ├── combatModal.ts      # Monster & Endboss encounter HUD (Power gate, −/+ Dial, Turn/Mistake counter)
│   └── curriculumPreview.ts# Interactive Grade 1–7 Curriculum Preview & Adaptive Pacing Tester
└── game/                   # 3D Three.js world, chapters, monsters, dummies, fairy, shopkeepers
    ├── ...                 # Plugs into src/math/ and src/ui/ via clean event callbacks
```

This guarantees we can later keep expanding **Midnight Citty** OR swap in **per-chapter 3D maps** without touching a single line of math puzzles, explanations, pacing, or UI!

---

## 8. Bavarian Curriculum Progression — Grades 1–7 (*LehrplanPLUS Bayern*)

### Chapter 1 — *The Whispering Woods* (Grundschule Klasse 1 · Collar Lv. 1)
*Endboss:* **Bramble Shade** — `15 HP`, `5` turns max, `2` mistakes max (beatable e.g. with `5 × Power 3` or `3 × Power 5`).

| Spell (EN / DE) | Curriculum Topic | Teacher | Calm (`-1`) | Standard (`0`) | Overcharged (`+1` / `+2`) | Base Power |
|---|---|---|---|---|---|---|
| **Spark of Ten** / *Zehnerfunke* | Addition bis 10 | Ollie (Owl) | `2 + 3` (dots) | `4 + 5` | `3 + ? = 9` / `2 + 4 + 3` | 3 |
| **Shadow Fade** / *Schattenhauch* | Subtraktion bis 10 | Ollie (Owl) | `6 - 2` (dots) | `9 - 4` | `10 - ? = 3` | 3 |
| **Moon Scale** / *Mondwaage* | Vergleichen (`<`, `=`, `>`) | Barnaby | `4 □ 7` | `3 + 5 □ 7` | `6 + 4 □ 12 - 3` | 4 |
| **Twin Gleam** / *Zwillingslicht* | Verdoppeln & Halbieren (bis 20) | Barnaby | Double `4` | Half of `14` | Double `9`, then `- 3` | 4 |
| **Lantern Bridge** / *Laternenbrücke* | Zehnerübergang (`+` bis 20) | Morgana | `8 + 2 + 3` | `8 + 5` | `7 + ? = 15` / `9 + 8` | 5 |
| **Misty Step Back** / *Nebelschritt* | Zehnerübergang (`-` bis 20) | Hollow Jack | `13 - 3 - 2` | `14 - 6` | `17 - 9` / `15 - ? = 7` | 5 |

### Chapter 2 — *Lanterns of North Hamlet* (Grundschule Klasse 2 · Collar Lv. 2)
*Endboss:* **Cobblestone Gremlin** — `32 HP`, `4` turns max, `2` mistakes max (`Power 8+` spells).

| Spell (EN / DE) | Curriculum Topic | Teacher | Calm (`-1`) | Standard (`0`) | Overcharged (`+1` / `+2`) | Base Power |
|---|---|---|---|---|---|---|
| **Hundred Hop** / *Hundertersprung* | `+`/`-` bis 100 (ohne Übergang) | Ollie (Owl) | `30 + 20` | `42 + 15` | `68 - 24` | 7 |
| **Alley Leap** / *Gassensatz* | `+`/`-` bis 100 (mit Übergang) | Morgana | `28 + 5` | `37 + 26` | `82 - 37` | 8 |
| **Echo Fang** / *Einmaleins-Kern* | Einmaleins (`1, 2, 5, 10`) | Barnaby | `2 × 4` (array) | `5 × 7` | `? × 5 = 45` | 8 |
| **Storm Chorus** / *Einmaleins-Sturm* | Einmaleins (`3, 4, 6, 7, 8, 9`) | Barnaby | `3 × 4` | `7 × 6` | `8 × 9` / `? × 7 = 56` | 10 |
| **Fair Share** / *Gerechte Beute* | Division (mit/ohne Rest) | Grimelda | `12 : 3` | `42 : 6` | `53 : 7 = ? R ?` | 10 |
| **Clocktower Chime** / *Turmuhrschlag* | Uhrzeit & Zeitspannen | Capt. Barnacle | `14:00 + 30 min` | `14:20 + 35 min` | `18:45` → `20:15` (`? min`) | 9 |

### Chapter 3 — *Fog of Whispering Docks* (Grundschule Klasse 3 · Collar Lv. 3)
*Endboss:* **Dredge-Claw Kraken** — `56 HP`, `4` turns max, `2` mistakes max (`Power 14+` spells).

| Spell (EN / DE) | Curriculum Topic | Teacher | Calm (`-1`) | Standard (`0`) | Overcharged (`+1` / `+2`) | Base Power |
|---|---|---|---|---|---|---|
| **Thousand Pillar** / *Tausendersäule* | Stellenwert & Runden bis 1.000 | Morgana | `300 + 40 + 5` | Round `468` to 10s | Round `749` to 100s | 12 |
| **Stacked Stones** / *Steinturm* | Addition/Subtraktion bis 1.000 | Ollie (Owl) | `231 + 145` | `478 + 365` | `702 - 268` | 15 |
| **Harbor Cargo** / *Hafenfracht* | Halbschriftliches Multiplizieren | Capt. Barnacle | `3 × 20` | `4 × 26` | `7 × 68` | 16 |
| **Split the Haul** / *Fang teilen* | Halbschriftliches Dividieren | Barnaby | `60 : 3` | `84 : 4` | `168 : 7` | 16 |
| **Anchor Weight** / *Ankergewicht* | Größen umrechnen (`m/cm`, `kg/g`, `l/ml`) | Capt. Barnacle | `2 m = ? cm` | `3 kg 400 g = ? g` | `2 m 75 cm + 45 cm = ? cm` | 14 |

### Chapter 4 — *Towers of the Citadel* (Grundschule Klasse 4 · Collar Lv. 4)
*Endboss:* **Iron Gargoyle Warden** — `90 HP`, `4` turns max, `2` mistakes max (`Power 23+` spells).

| Spell (EN / DE) | Curriculum Topic | Teacher | Calm (`-1`) | Standard (`0`) | Overcharged (`+1` / `+2`) | Base Power |
|---|---|---|---|---|---|---|
| **Starlight Million** / *Sternenmillion* | Zahlenraum bis 1.000.000 | Morgana | `40.000 + 5.200` | `250.000 + 75.000` | Round `384.612` to Tausender | 20 |
| **Forge Strike** / *Schmiedeschlag* | Schriftliche Multiplikation | Barnaby | `124 × 3` | `346 × 7` | `248 × 23` | 24 |
| **Cleaving Bolt** / *Spaltblitz* | Schriftliche Division | Ollie (Owl) | `486 : 2` | `735 : 5` | `2.856 : 7` | 25 |
| **Courtyard Frame** / *Burghof-Maß* | Umfang & Flächeninhalt (Rechteck) | Mr. Rattles | `A` of `4 × 3` | `U` & `A` of `6 × 4` | Missing side (`A = 42, a = 6`) | 23 |
| **Rune Keys** / *Teilbarkeitsrunen* | Teiler, Vielfache & Quersumme | Grimelda | Smallest multiple | Divisors of `24` | `kgV` of `6` and `8` | 22 |

### Chapter 5 — *Catacombs of the Old Graveyard* (Gymnasium Jgst. 5 · Collar Lv. 5)
*Endboss:* **Baron Sub-Zero** — `140 HP`, `4` turns max, `2` mistakes max (`Power 35+` spells).

| Spell (EN / DE) | Curriculum Topic | Teacher | Calm (`-1`) | Standard (`0`) | Overcharged (`+1` / `+2`) | Base Power |
|---|---|---|---|---|---|---|
| **Frost Below Zero** / *Frost unter Null* | Ganze Zahlen (`+` / `-`) | Hollow Jack | `-3 + 5` (number line) | `-12 + 7`, `4 - 11` | `-18 - (-9) + (-4)` | 32 |
| **Crypt Multiplier** / *Gruftprodukt* | Ganze Zahlen (`×` / `:`) | Hollow Jack | `(-3) × 4` | `(-6) × (-7)` | `(-72) : 9 × (-3)` | 35 |
| **Law of Brackets** / *Klammerbann* | Punkt-vor-Strich & Rechengesetze | Morgana | `3 + 4 × 5` | `(12 - 5) × 6 - 8` | `8 × 27 + 8 × 73` | 38 |
| **Power Surge** / *Potenzstoß* | Potenzen & Primfaktoren | Grimelda | `2³`, `5²` | `3⁴ - 2⁵` | `2³ × 3²` | 36 |
| **Merchant's Rule** / *Dreisatz-Pakt* | Dreisatz & Maßstab | Capt. Barnacle | `3` loaves = `6€` → `5`? | `4` potions = `14€` → `6`? | Scale `1:50.000` (`4 cm = ? km`) | 37 |

### Chapter 6 — *The Alchemist's Vault* (Gymnasium Jgst. 6 · Collar Lv. 6)
*Endboss:* **Shattered Alchemist-Golem** — `200 HP`, `4` turns max, `2` mistakes max (`Power 50+` spells).

| Spell (EN / DE) | Curriculum Topic | Teacher | Calm (`-1`) | Standard (`0`) | Overcharged (`+1` / `+2`) | Base Power |
|---|---|---|---|---|---|---|
| **Equivalent Vial** / *Bruch-Elixier* | Brüche kürzen & erweitern | Grimelda | Simplify `4/8` | Simplify `12/18` | Find `?` in `3/4 = ?/20` | 46 |
| **Potion Blend** / *Trankmischung* | Brüche addieren & subtrahieren | Grimelda | `2/7 + 3/7` | `1/3 + 1/4` | `5/6 - 1/4` | 52 |
| **Alchemist's Fold** / *Kehrwert-Zauber* | Brüche `×` & `:` | Grimelda | `1/2 × 3/5` | `4/9 × 3/8` | `(5/6) : (10/9)` | 55 |
| **Decimal Drift** / *Komma-Nebel* | Dezimalbrüche (`+`, `-`, `×`, `:`) | Barnaby | `1,4 + 2,3` | `0,6 × 0,4` | `4,8 : 0,12` | 50 |
| **Lunar Percent** / *Mondprozent* | Prozentrechnung (`G`, `W`, `p%`) | Grimelda | `50%` of `60` | `20%` of `85` | `24` is `?%` of `80` | 56 |
| **Slanted Roof** / *Dreiecksgiebel* | Flächeninhalt: Dreieck & Parallelogramm | Mr. Rattles | Parallelogram `6 × 4` | Triangle `½ · 8 · 5` | Find `h` (`A=24, g=8`) | 49 |
| **Cargo Hold** / *Laderaum* | Volumen & Oberfläche (Quader) | Capt. Barnacle | `V = 2 × 3 × 4` | `O` of `3 × 4 × 2` | Missing edge given `V` | 52 |

### Chapter 7 — *The Midnight Spire* (Gymnasium Jgst. 7 · Collar Lv. 7)
*Endboss:* **Archmage Umbra** — `280 HP`, `4` turns max, `2` mistakes max (`Power 70+` spells).

| Spell (EN / DE) | Curriculum Topic | Teacher | Calm (`-1`) | Standard (`0`) | Overcharged (`+1` / `+2`) | Base Power |
|---|---|---|---|---|---|---|
| **Sigil of X** / *Siegel des X* | Terme zusammenfassen | Morgana | `3x + 2x` | `4x + 3 - x + 5` | `3a - 2b - (a - 5b)` | 66 |
| **Arcane Expansion** / *Klammer-Auflösung* | Ausmultiplizieren | Morgana | `3(x + 4)` | `-2(3x - 5)` | `2(x + 3) + 3(x - 1)` | 72 |
| **Scales of Balance** / *Waage der Macht* | Lineare Gleichungen | Morgana | `x + 7 = 15` | `3x - 5 = 16` | `5x - 4 = 2x + 11` | 76 |
| **Parallel Prism** / *Winkelprisma* | Winkelsätze & Winkelsumme | Mr. Rattles | `180° - 65°` | Triangle `180° - 45° - 60°` | Parallel-line + triangle angle | 68 |
| **Crypt Median** / *Gruft-Median* | Median & Arithmetisches Mittel | Hollow Jack | Median of `3, 5, 9` | Median of `2, 7, 4, 10, 6` | Even-count median (`4, 9, 2, 7`) | 65 |

---

## 9. Next Build Step — Curriculum Preview Prototype

To test **understandability, structured inputs, visual diagrams, and the adaptive pacing feel** right away across Grades 1–7:
1. Build the decoupled **`src/i18n/`**, **`src/math/`**, and **`src/ui/`** modules first (completely independent of 3D map/story).
2. Add a **`DE / EN` toggle** and a **"Spell Grimoire / Curriculum Preview"** button right in Citty's HUD so you can:
   - Browse & test **representative spells from every single grade (Grades 1–7)** with step-by-step bilingual explanations + SVG visual diagrams!
   - Try out every **structured math input** (numpad, decimal, remainder, fraction box, algebraic term keypad, comparison operators)!
   - Cast spells on a **Training Dummy**, tune the **`−` / `+` Intensity Dial**, rate with **0 / 1 / 2 Skulls** (or **Decline**), and watch the **Adaptive Pacing Engine** recommend the next spell in real time!
   - Also test a **sample single-cast monster** (with Overkill bonus!) and a **sample step-limited Endboss**!
3. Once the math explanations, structured inputs, and adaptive pacing feel great from real testing, wire in the full **3D Prologue (Dark Woods Fairy + Magic Collar Lv. 1)**, **3D Training Dummies next to shopkeepers**, and **roaming 3D monsters & Endbosses**!
