import type { WordEntry } from "@/lib/naver";
import type { NoteTypePreference, WordEntryKey } from "@/lib/storage/preferences";

/** One part of a dictionary entry as text, or "" if there is nothing to show. */
const getWordEntryText = (entry: WordEntry, key: WordEntryKey | null): string =>
  key === null ? "" : String(entry[key] ?? "");

/** The plain text for each Anki field, keyed by field name. Edited text wins, even when it's "". */
export const createDraftFields = (
  entry: WordEntry,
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
const escapeHtml = (text: string): string =>
  text
    .replaceAll("&", "&amp;") // First, so it doesn't escape the ones added below
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll("\n", "<br>");

/** Converts draft text to the HTML that Anki expects. Empty fields stay "", as Anki rejects null. */
export const toAnkiFields = (draftFields: Record<string, string>): Record<string, string> =>
  Object.fromEntries(
    Object.entries(draftFields).map(([ ankiFieldName, text ]) => [ankiFieldName, escapeHtml(text)]),
  );
