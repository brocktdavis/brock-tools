import type { WordEntry } from "@/lib/naver";
import type { NoteTypePreference, WordEntryKey } from "@/lib/storage/preferences";

/** The entry as it will be exported: with our own homonym index, and the tag that plays its audio. */
type ExportEntry = WordEntry & { audio: string };

/** One part of the entry as text, or "" if there is nothing to show. */
const getWordEntryText = (entry: ExportEntry, key: WordEntryKey | null): string =>
  key === null ? "" : String(entry[key] ?? "");

/** The name to save a word's audio as. Anki may change it if another file has the same name. */
export const getAudioFilename = (word: string): string =>
  `naver-${word.replace(/[^\p{L}\p{N}]+/gu, "-")}.mp3`;

/** The text that makes Anki play a file. */
export const toSoundTag = (filename: string): string => `[sound:${filename}]`;

/** The Anki field that an entry's value goes in, if one is mapped to it. */
export const findAnkiFieldName = (noteType: NoteTypePreference, key: WordEntryKey) =>
  noteType.fieldMappings.find(({ entryKey }) => entryKey === key)?.ankiFieldName;

/**
 * The index for a new note, given those of the notes with the same word. Null if there are none.
 * Counts notes without a number too, so a second note is 2 even if the first has no index.
 */
export const getNextHomonymIndex = (existing: string[]): number | null => {
  if (existing.length === 0) return null;
  const numbers = existing.map((index) => Number.parseInt(index, 10) || 0);
  return Math.max(existing.length, ...numbers) + 1;
};

/** The plain text for each Anki field, keyed by field name. Edited text wins, even when it's "". */
export const createDraftFields = (
  entry: ExportEntry,
  noteType: NoteTypePreference,
  editedFields: Record<string, string>,
): Record<string, string> =>
  Object.fromEntries(
    noteType.fieldMappings.map(({ ankiFieldName, entryKey }) => [
      ankiFieldName,
      editedFields[ankiFieldName] ?? getWordEntryText(entry, entryKey),
    ]),
  );

/** Escapes plain text for use in an Anki field, which is HTML. Line breaks become `<br>`. */
export const escapeHtml = (text: string): string =>
  text
    .replaceAll("&", "&amp;") // First, so it doesn't escape the ones added below
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll("\n", "<br>");

/** The text of an Anki field, on one line. */
export const htmlToText = (html: string): string => {
  const spaced = html.replace(/<(br|div|p|li)\b/gi, " $&"); // Keeps lines from running together
  const { body } = new DOMParser().parseFromString(spaced, "text/html");
  return body.textContent.replace(/\s+/g, " ").trim();
};

/** Converts draft text to the HTML that Anki expects. Empty fields stay "", as Anki rejects null. */
export const toAnkiFields = (draftFields: Record<string, string>): Record<string, string> =>
  Object.fromEntries(
    Object.entries(draftFields).map(([ ankiFieldName, text ]) => [ankiFieldName, escapeHtml(text)]),
  );
