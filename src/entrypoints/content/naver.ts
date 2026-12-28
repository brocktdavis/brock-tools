import type { WordEntry } from "@/features/export/types";

/** The first match is the headword; later ones are words within definitions and examples. */
export const WORD_SPAN_SELECTOR = "span.u_word_dic";

// Idioms use "entry_title--saying" where other entries use "entry_title"
const ENTRY_WORD_SELECTOR = "[class*='entry_title'] .word";
// Scoped to the entry's own section; homonyms and related idioms have meanings elsewhere on the page
const ENGLISH_MEANING_SELECTOR = ".section_mean .mean[lang='en']";

const cleanText = (element: Element | null | undefined) =>
  element?.textContent?.replace(/\s+/g, " ").trim() ?? "";

export const getHeadword = (): string => {
  // Phrases have one span per word, so read their parent, minus the homonym number
  const entryWord = document.querySelector(ENTRY_WORD_SELECTOR)?.cloneNode(true) as Element | undefined;
  entryWord?.querySelectorAll("sup").forEach((sup) => sup.remove());

  const word = cleanText(entryWord) || cleanText(document.querySelector(WORD_SPAN_SELECTOR));
  if (!word) {
    throw new Error("Word could not be determined.");
  }
  return word;
};

const getEnglish = (): string => {
  // Only entry pages: on a search page the meanings belong to many different words
  if (!document.querySelector(ENTRY_WORD_SELECTOR)) return "";

  // Each sense can list several translations, and senses often share some
  const meanings = Array.from(document.querySelectorAll(ENGLISH_MEANING_SELECTOR), cleanText)
    .flatMap((meaning) => meaning.split(";"))
    .map((translation) => translation.trim());
  return [...new Set(meanings.filter(Boolean))].join("; ");
};

export const getWordEntry = (): WordEntry => ({
  korean: getHeadword(),
  english: getEnglish(),
  link: window.location.href,
});
