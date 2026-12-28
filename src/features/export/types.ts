/** A dictionary entry, as read from the page being exported. */
export interface WordEntry {
  korean: string;
  /** Empty when the page has no English definitions, e.g. in the Korean-Korean dictionary. */
  english: string;
  link: string;
}
