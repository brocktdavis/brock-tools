/** A dictionary entry, as read from its page. */
export interface WordEntry {
  korean: string;
  homonymNumber: number | null;
  /** Empty when the page has no English definitions, e.g. in the Korean-Korean dictionary. */
  english: string;
  origin: string;
  link: string;
}

/**
 * The line with the headword, homonym number and origin. Only entry pages have one.
 * Idioms use "entry_title--saying" where other entries use "entry_title".
 */
export const ENTRY_TITLE_SELECTOR = "[class*='entry_title']";

const ENTRY_WORD_SELECTOR = `${ENTRY_TITLE_SELECTOR} .word`;

const ORIGIN_SELECTOR = `${ENTRY_TITLE_SELECTOR} .addition`;

/** The first match is the headword; later ones are words within definitions and examples. */
const WORD_SPAN_SELECTOR = "span.u_word_dic";

// Scoped to the entry's own section; homonyms and related idioms have meanings elsewhere on the page
const ENGLISH_MEANING_SELECTOR = ".section_mean .mean[lang='en']";

const cleanText = (element: Element | null | undefined) =>
  element?.textContent?.replace(/\s+/g, " ").trim() ?? "";

const getHeadword = (doc: Document): string => {
  // Phrases have one span per word, so read their parent, minus the homonym number
  const entryWord = doc.querySelector(ENTRY_WORD_SELECTOR)?.cloneNode(true) as Element | undefined;
  entryWord?.querySelectorAll("sup").forEach((sup) => sup.remove());

  const word = cleanText(entryWord) || cleanText(doc.querySelector(WORD_SPAN_SELECTOR));
  if (!word) {
    throw new Error("Word could not be determined.");
  }
  return word;
};

const getHomonymNumber = (doc: Document): number | null => {
  const supString = cleanText(doc.querySelector(ENTRY_WORD_SELECTOR)?.querySelector("sup"));
  const supNumber = Number.parseInt(supString, 10);
  return isNaN(supNumber) ? null : supNumber;
}

const getEnglish = (doc: Document): string => {
  // Only entry pages: on a search page the meanings belong to many different words
  if (!doc.querySelector(ENTRY_WORD_SELECTOR)) return "";

  // Each sense can list several translations, and senses often share some
  const meanings = Array.from(doc.querySelectorAll(ENGLISH_MEANING_SELECTOR), cleanText)
    .flatMap((meaning) => meaning.split(";"))
    .map((translation) => translation.trim());
  return [...new Set(meanings.filter(Boolean))].join("; ");
};

const getOrigin = (doc: Document): string => cleanText(doc.querySelector(ORIGIN_SELECTOR));

export const getWordEntry = (doc: Document): WordEntry => ({
  korean: getHeadword(doc),
  homonymNumber: getHomonymNumber(doc),
  english: getEnglish(doc),
  origin: getOrigin(doc),
  link: doc.URL,
});
