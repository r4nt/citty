export type Lang = 'de' | 'en';

export interface BiText {
  de: string;
  en: string;
}

const STORAGE_KEY = 'citty_lang';

let currentLang: Lang = (() => {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved === 'de' || saved === 'en') return saved;
  } catch {
    // Ignore storage errors
  }
  return navigator.language.toLowerCase().startsWith('de') ? 'de' : 'en';
})();

const listeners = new Set<(lang: Lang) => void>();

export function getLang(): Lang {
  return currentLang;
}

export function setLang(lang: Lang): void {
  if (currentLang === lang) return;
  currentLang = lang;
  try {
    localStorage.setItem(STORAGE_KEY, lang);
  } catch {
    // Ignore
  }
  for (const fn of listeners) fn(lang);
}

export function toggleLang(): Lang {
  const next: Lang = currentLang === 'de' ? 'en' : 'de';
  setLang(next);
  return next;
}

export function onLangChange(fn: (lang: Lang) => void): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function pick(text: BiText, lang: Lang = currentLang): string {
  return text[lang];
}

export const UI_STRINGS = {
  grimoireBtn: { de: 'Zauberbuch', en: 'Spellbook' },
  previewTitle: { de: 'Mathe-Zauberbuch & Vorschau (Kl. 1–7)', en: 'Math Grimoire & Curriculum Preview (Grades 1–7)' },
  tabAdaptive: { de: 'Adaptiver Pfad', en: 'Adaptive Path' },
  tabBrowser: { de: 'Alle Zauber (Kl. 1–7)', en: 'All Spells (Gr. 1–7)' },
  tabBattle: { de: 'Kampf-Test', en: 'Battle Sandbox' },
  tabMap: { de: 'Stadtplan', en: 'Town Map' },
  tabGraph: { de: 'Wissensnetz', en: 'Skill Graph' },
  wordProblemBadge: { de: '📝 Sachaufgabe / Klassenarbeit', en: '📝 Exam Word Puzzle' },
  tryWordProblemBtn: { de: '📝 Textaufgabe üben', en: '📝 Try Word Puzzle' },
  chooseSpellPrompt: {
    de: 'Wähle einen neuen Zauber — von sanft bis extrem mächtig:',
    en: 'Choose a new spell — from gentle to super powerful:',
  },
  newStoryBtn: { de: 'Geschichte neu starten', en: 'Restart Story' },
  coachLumiaTitle: {
    de: 'Lumias Mathemagie-Übung! Hilf Lumia, ihren Fehler zu finden:',
    en: "Lumia's Mathmagic Study Session! Help Lumia fix her mistake:",
  },
  hatShopTitle: { de: 'Pips Mode-Boutique (Hüte, Kleidung, Schuhe & Gesicht)', en: "Pip's Style Boutique (Hats, Clothes, Shoes & Face)" },
  tabHats: { de: '🎩 Hüte', en: '🎩 Hats' },
  tabOutfits: { de: '🧥 Kleidung', en: '🧥 Clothes' },
  tabShoes: { de: '👟 Schuhe', en: '👟 Shoes' },
  tabFace: { de: '😺 Gesicht', en: '😺 Face' },
  chapter2StartBtn: { de: '▶ Kapitel 2 starten: Rettet Lumia!', en: '▶ Start Chapter 2: Rescue Lumia!' },
  codeBreakerTitle: { de: 'Runen-Code knacken!', en: 'Crack the Rune Code!' },
  gradeLabel: { de: 'Klasse', en: 'Grade' },
  powerLabel: { de: 'Zauberkraft', en: 'Spell Power' },
  teacherLabel: { de: 'Lehrer', en: 'Teacher' },
  stepOf: { de: 'Schritt', en: 'Step' },
  nextStep: { de: 'Weiter', en: 'Next' },
  prevStep: { de: 'Zurück', en: 'Back' },
  declineSpell: { de: 'Noch nicht verstanden (kleinere Schritte)', en: "Don't understand yet (smaller steps)" },
  tryOnDummy: { de: 'An der Übungspuppe testen!', en: 'Try on Training Dummy!' },
  dummyTitle: { de: 'Übungspuppe — Probiere den Zauber!', en: 'Training Dummy — Try the Spell!' },
  castSpell: { de: 'Zaubern!', en: 'Cast Spell!' },
  intensityLabel: { de: 'Stärke-Regler', en: 'Power Dial' },
  intensityNames: {
    '-1': { de: 'Sanft', en: 'Calm' },
    '0': { de: 'Normal', en: 'Standard' },
    '1': { de: 'Stark', en: 'Charged' },
    '2': { de: 'Überladen', en: 'Overcharged' },
  },
  dummySuccess: { de: 'Treffer auf die Übungspuppe!', en: 'Direct hit on the Training Dummy!' },
  fairyExplainTitle: { de: 'Lumia (Waldfee) lernt für ihre Mathemagie-Prüfung:', en: 'Lumia (Woodland Fairy) studies for her Mathmagic Test:' },
  ratePrompt: { de: 'Wie schwer war das für dich?', en: 'How hard did that feel?' },
  skull0: { de: '0 Schädel — Superleicht!', en: '0 Skulls — Super Easy!' },
  skull1: { de: '1 Schädel — Genau richtig', en: '1 Skull — Medium' },
  skull2: { de: '2 Schädel — Knifflig', en: '2 Skulls — Hard' },
  wrongTryAgain: { de: 'Der Zauber verpufft — probier es nochmal!', en: 'The spell fizzled — try again!' },
  hintLabel: { de: 'Tipp', en: 'Hint' },
  pacingStatus: { de: 'Adaptives Tempo', en: 'Adaptive Pace' },
  resetPace: { de: 'Pfad neu starten', en: 'Restart Path' },
  practiceAgain: { de: 'An der Puppe üben', en: 'Practice on Dummy' },
  learnSpell: { de: 'Zauber lernen', en: 'Learn Spell' },
  battleMonsterTab: { de: 'Normales Monster', en: 'Regular Monster' },
  battleBossTab: { de: 'Kapitel-Endboss', en: 'Chapter Endboss' },
  monsterLife: { de: 'Leben (Mindest-Kraft)', en: 'Life (Min. Power)' },
  bossHp: { de: 'Boss-LP', en: 'Boss HP' },
  turnsLeft: { de: 'Züge übrig', en: 'Turns Left' },
  mistakesLeft: { de: 'Fehler erlaubt', en: 'Mistakes Left' },
  tooWeak: { de: 'Zu schwach — dreh (+) hoch oder wähle stärkeren Zauber!', en: 'Too weak — dial (+) up or pick a stronger spell!' },
  overkillBanner: { de: 'ÜBERKRAFT-BONUS! +2 Sternenfunken!', en: 'OVERKILL BONUS! +2 Starlight Sparks!' },
  monsterDefeated: { de: 'Monster besiegt!', en: 'Monster defeated!' },
  bossDefeated: { de: 'Kapitel-Endboss besiegt! Zauber-Halsband steigt auf!', en: 'Chapter Endboss defeated! Magic Collar leveled up!' },
  bossFailedTurns: { de: 'Keine Züge mehr! Du brauchst stärkere Zauberkraft.', en: 'Out of turns! You need stronger Spell Power.' },
  bossFailedMistakes: { de: 'Zu viele Fehler — der Schatten-Schild schließt sich. Versuch es nochmal!', en: 'Too many mistakes — the shadow barrier reformed. Try again!' },
  newBattle: { de: 'Neuer Kampf', en: 'New Battle' },
  close: { de: 'Schließen', en: 'Close' },
  sparksLabel: { de: 'Sternenfunken', en: 'Starlight Sparks' },
  collarLabel: { de: 'Halsband', en: 'Collar' },
  numerator: { de: 'Zähler', en: 'Top' },
  denominator: { de: 'Nenner', en: 'Bottom' },
  quotient: { de: 'Ergebnis', en: 'Quotient' },
  remainder: { de: 'Rest', en: 'Rem.' },
  simplifyHint: { de: 'Richtig — und man kann sogar noch kürzen!', en: 'Correct — and you can even simplify it!' },
} as const;
